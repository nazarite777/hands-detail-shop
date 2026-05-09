#!/usr/bin/env node
const admin = require('firebase-admin');

function parseArgs(argv) {
  const options = {
    paymentId: '',
    amountCents: 3000,
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    customerVehicle: '',
    customerAddress: '',
    customerNotes: '',
    serviceType: '',
    servicePrice: '',
    appointmentDate: '',
    appointmentTime: '',
    status: 'confirmed',
    source: 'square-reconcile',
    dryRun: false,
    json: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    switch (token) {
      case '--payment-id':
        options.paymentId = argv[index + 1] || '';
        index += 1;
        break;
      case '--amount-cents': {
        const parsed = Number.parseInt(argv[index + 1] || '', 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          options.amountCents = parsed;
        }
        index += 1;
        break;
      }
      case '--name':
        options.customerName = argv[index + 1] || '';
        index += 1;
        break;
      case '--email':
        options.customerEmail = argv[index + 1] || '';
        index += 1;
        break;
      case '--phone':
        options.customerPhone = argv[index + 1] || '';
        index += 1;
        break;
      case '--vehicle':
        options.customerVehicle = argv[index + 1] || '';
        index += 1;
        break;
      case '--address':
        options.customerAddress = argv[index + 1] || '';
        index += 1;
        break;
      case '--notes':
        options.customerNotes = argv[index + 1] || '';
        index += 1;
        break;
      case '--service':
        options.serviceType = argv[index + 1] || '';
        index += 1;
        break;
      case '--service-price':
        options.servicePrice = argv[index + 1] || '';
        index += 1;
        break;
      case '--date':
        options.appointmentDate = argv[index + 1] || '';
        index += 1;
        break;
      case '--time':
        options.appointmentTime = argv[index + 1] || '';
        index += 1;
        break;
      case '--status':
        options.status = argv[index + 1] || 'confirmed';
        index += 1;
        break;
      case '--source':
        options.source = argv[index + 1] || 'square-reconcile';
        index += 1;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--json':
        options.json = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        break;
    }
  }

  return options;
}

function printHelp() {
  console.log(`Create a missing Firestore booking for an already-paid Square deposit.

Usage:
  node reconcile-square-booking.js [options]

Required:
  --payment-id <value>   Square payment ID that already succeeded
  --name <value>         Customer full name
  --phone <value>        Customer phone
  --service <value>      Service type (e.g. EXECUTIVE DETAIL)
  --date <YYYY-MM-DD>    Appointment date
  --time <HH:MM>         Appointment time (24-hour)

Optional:
  --email <value>        Customer email
  --vehicle <value>      Vehicle description
  --address <value>      Service address
  --notes <value>        Internal/customer notes
  --amount-cents <n>     Deposit cents (default: 3000)
  --service-price <txt>  Display service price (e.g. $165)
  --status <value>       Booking status (default: confirmed)
  --source <value>       Source tag (default: square-reconcile)
  --dry-run              Validate and show intended write only
  --json                 Output machine-readable JSON
  --help, -h             Show this help

Examples:
  node reconcile-square-booking.js \
    --payment-id sq0idp-abc123 \
    --name "Kristofer Walker" \
    --phone "4127528684" \
    --service "EXECUTIVE DETAIL" \
    --date 2026-05-06 \
    --time 09:00 \
    --email "kristofer@example.com" \
    --vehicle "2023 Ford F-150" \
    --address "Pittsburgh, PA" \
    --service-price "$165"

Credentials:
  Requires Firebase Admin credentials via GOOGLE_APPLICATION_CREDENTIALS
  or FIREBASE_SERVICE_ACCOUNT_JSON.
`);
}

function toDuration(serviceType) {
  const serviceDurations = {
    'ESSENTIAL DETAIL': 2.5,
    'EXECUTIVE DETAIL': 4.5,
    'SIGNATURE PRESTIGE': 6.5,
    'PRESIDENTIAL ELITE': 9,
    'ULTIMATE ARMOR': 13,
  };
  return (
    serviceDurations[
      String(serviceType || '')
        .trim()
        .toUpperCase()
    ] || 4
  );
}

function ensureValid(options) {
  const missing = [];

  if (!options.paymentId) missing.push('--payment-id');
  if (!options.customerName) missing.push('--name');
  if (!options.customerPhone) missing.push('--phone');
  if (!options.serviceType) missing.push('--service');
  if (!options.appointmentDate) missing.push('--date');
  if (!options.appointmentTime) missing.push('--time');

  if (missing.length > 0) {
    throw new Error(`Missing required arguments: ${missing.join(', ')}`);
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.appointmentDate)) {
    throw new Error('Invalid --date format. Expected YYYY-MM-DD.');
  }

  if (!/^\d{2}:\d{2}$/.test(options.appointmentTime)) {
    throw new Error('Invalid --time format. Expected HH:MM (24-hour).');
  }
}

function createCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    return admin.credential.cert(parsed);
  }
  return admin.credential.applicationDefault();
}

async function run() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  try {
    ensureValid(options);
  } catch (error) {
    console.error(error.message);
    console.error('Run with --help for usage.');
    process.exitCode = 1;
    return;
  }

  try {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: createCredential(),
        projectId: process.env.FIREBASE_PROJECT_ID || 'hands-detail',
      });
    }
  } catch (error) {
    console.error('Failed to initialize Firebase Admin.');
    console.error(error.message);
    console.error('Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON and retry.');
    process.exitCode = 1;
    return;
  }

  const firestore = admin.firestore();
  const duration = toDuration(options.serviceType);

  try {
    const duplicateQuery = await firestore
      .collection('bookings')
      .where('paymentId', '==', options.paymentId)
      .limit(1)
      .get();

    if (!duplicateQuery.empty) {
      const existing = duplicateQuery.docs[0];
      const payload = {
        status: 'duplicate-payment-id',
        bookingId: existing.id,
        booking: existing.data(),
      };

      if (options.json) {
        console.log(JSON.stringify(payload, null, 2));
      } else {
        console.log('Booking already exists for this paymentId. No changes made.');
        console.log(`Existing bookingId: ${existing.id}`);
      }
      return;
    }

    const bookingRef = firestore.collection('bookings').doc();
    const cityOnly = options.customerAddress
      ? options.customerAddress.split(',').slice(-2).join(',').trim()
      : '';

    const bookingRecord = {
      id: bookingRef.id,
      customerName: options.customerName,
      customerEmail: options.customerEmail,
      customerPhone: options.customerPhone,
      customerVehicle: options.customerVehicle,
      customerAddress: options.customerAddress,
      customerNotes: options.customerNotes,
      serviceType: options.serviceType,
      servicePrice: options.servicePrice,
      appointmentDate: options.appointmentDate,
      appointmentTime: options.appointmentTime,
      duration,
      paymentId: options.paymentId,
      amountCents: options.amountCents,
      status: options.status,
      source: options.source,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const publicScheduleRecord = {
      service: options.serviceType,
      date: options.appointmentDate,
      time: options.appointmentTime,
      city: cityOnly,
      duration,
      status: 'booked',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      source: options.source,
    };

    if (options.dryRun) {
      const preview = {
        status: 'dry-run',
        bookingId: bookingRef.id,
        bookingRecord: {
          ...bookingRecord,
          createdAt: '<serverTimestamp>',
        },
        publicScheduleRecord: {
          ...publicScheduleRecord,
          createdAt: '<serverTimestamp>',
        },
      };

      if (options.json) {
        console.log(JSON.stringify(preview, null, 2));
      } else {
        console.log('Dry run only. No writes performed.');
        console.log(`Would create bookingId: ${bookingRef.id}`);
      }
      return;
    }

    await bookingRef.set(bookingRecord);
    await firestore.collection('public_schedule').add(publicScheduleRecord);

    const result = {
      status: 'created',
      bookingId: bookingRef.id,
      paymentId: options.paymentId,
      appointmentDate: options.appointmentDate,
      appointmentTime: options.appointmentTime,
    };

    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log('Reconciled successfully. Booking created in Firestore.');
      console.log(`bookingId: ${bookingRef.id}`);
      console.log(`paymentId: ${options.paymentId}`);
    }
  } catch (error) {
    console.error('Reconciliation failed.');
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (admin.apps.length) {
      await Promise.all(admin.apps.map((app) => app.delete().catch(() => undefined)));
    }
  }
}

run();
