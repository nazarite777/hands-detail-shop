#!/usr/bin/env node
const admin = require('firebase-admin');

function parseArgs(argv) {
  const options = {
    terms: [],
    name: '',
    email: '',
    phone: '',
    paymentId: '',
    bookingId: '',
    limit: 25,
    json: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    switch (token) {
      case '--name':
        options.name = argv[index + 1] || '';
        index += 1;
        break;
      case '--email':
        options.email = argv[index + 1] || '';
        index += 1;
        break;
      case '--phone':
        options.phone = argv[index + 1] || '';
        index += 1;
        break;
      case '--payment-id':
        options.paymentId = argv[index + 1] || '';
        index += 1;
        break;
      case '--booking-id':
        options.bookingId = argv[index + 1] || '';
        index += 1;
        break;
      case '--limit': {
        const parsedLimit = Number.parseInt(argv[index + 1] || '', 10);
        if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
          options.limit = parsedLimit;
        }
        index += 1;
        break;
      }
      case '--json':
        options.json = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        options.terms.push(token);
        break;
    }
  }

  return options;
}

function printHelp() {
  console.log(`Search Firestore bookings with admin credentials.

Usage:
  node search-bookings-admin.js [search terms] [options]

Examples:
  node search-bookings-admin.js "Kristofer Walker"
  node search-bookings-admin.js --phone 4125551212
  node search-bookings-admin.js --payment-id abc123 --json
  node search-bookings-admin.js Kristofer --email example.com --limit 10

Options:
  --name <value>        Match customer name
  --email <value>       Match customer email
  --phone <value>       Match customer phone
  --payment-id <value>  Match Square payment ID
  --booking-id <value>  Match Firestore booking document ID
  --limit <number>      Max results to print (default: 25)
  --json                Print raw JSON output
  --help, -h            Show this help message

Credentials:
  This script needs Google credentials that can read Firestore.
  Preferred: set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON path.
  Alternate: set FIREBASE_SERVICE_ACCOUNT_JSON to the full JSON content.
`);
}

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

function toIsoLikeDate(value) {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (value && typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function normalizeBooking(doc) {
  const raw = doc.data();
  return {
    id: doc.id,
    customerName: raw.customerName || raw.userName || '',
    customerEmail: raw.customerEmail || raw.userEmail || '',
    customerPhone: raw.customerPhone || raw.userPhone || '',
    customerVehicle:
      raw.customerVehicle ||
      [
        raw.vehicle && raw.vehicle.year,
        raw.vehicle && raw.vehicle.make,
        raw.vehicle && raw.vehicle.model,
      ]
        .filter(Boolean)
        .join(' '),
    customerAddress: raw.customerAddress || raw.address || '',
    serviceType: raw.serviceType || raw.service || '',
    appointmentDate: raw.appointmentDate || raw.date || '',
    appointmentTime: raw.appointmentTime || raw.time || '',
    paymentId: raw.paymentId || '',
    amountCents: raw.amountCents || 0,
    status: raw.status || '',
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
    raw,
  };
}

function matchesFilters(booking, options) {
  const searchableText = [
    booking.id,
    booking.customerName,
    booking.customerEmail,
    booking.customerPhone,
    booking.customerVehicle,
    booking.customerAddress,
    booking.serviceType,
    booking.paymentId,
  ]
    .map(normalizeText)
    .join(' ');

  const termMatches = options.terms.every((term) => searchableText.includes(normalizeText(term)));
  if (!termMatches) {
    return false;
  }

  if (options.name && !normalizeText(booking.customerName).includes(normalizeText(options.name))) {
    return false;
  }

  if (
    options.email &&
    !normalizeText(booking.customerEmail).includes(normalizeText(options.email))
  ) {
    return false;
  }

  if (options.phone) {
    const bookingPhone = digitsOnly(booking.customerPhone);
    const searchPhone = digitsOnly(options.phone);
    if (!bookingPhone.includes(searchPhone)) {
      return false;
    }
  }

  if (
    options.paymentId &&
    !normalizeText(booking.paymentId).includes(normalizeText(options.paymentId))
  ) {
    return false;
  }

  if (options.bookingId && !normalizeText(booking.id).includes(normalizeText(options.bookingId))) {
    return false;
  }

  return true;
}

function sortBookingsDescending(bookings) {
  return bookings.sort((left, right) => {
    const leftValue =
      left.createdAt && typeof left.createdAt.toMillis === 'function'
        ? left.createdAt.toMillis()
        : new Date(left.createdAt || 0).getTime() || 0;
    const rightValue =
      right.createdAt && typeof right.createdAt.toMillis === 'function'
        ? right.createdAt.toMillis()
        : new Date(right.createdAt || 0).getTime() || 0;

    return rightValue - leftValue;
  });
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

  if (
    options.terms.length === 0 &&
    !options.name &&
    !options.email &&
    !options.phone &&
    !options.paymentId &&
    !options.bookingId
  ) {
    printHelp();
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
    console.error(
      'Set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON file or FIREBASE_SERVICE_ACCOUNT_JSON to the JSON content.'
    );
    process.exitCode = 1;
    return;
  }

  try {
    const snapshot = await admin.firestore().collection('bookings').get();
    const allBookings = snapshot.docs.map(normalizeBooking);
    const matches = sortBookingsDescending(allBookings)
      .filter((booking) => matchesFilters(booking, options))
      .slice(0, options.limit);

    if (options.json) {
      const serializable = matches.map((booking) => ({
        id: booking.id,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone,
        customerVehicle: booking.customerVehicle,
        customerAddress: booking.customerAddress,
        serviceType: booking.serviceType,
        appointmentDate: booking.appointmentDate,
        appointmentTime: booking.appointmentTime,
        paymentId: booking.paymentId,
        amountCents: booking.amountCents,
        status: booking.status,
        createdAt: toIsoLikeDate(booking.createdAt),
        updatedAt: toIsoLikeDate(booking.updatedAt),
      }));
      console.log(JSON.stringify({ count: serializable.length, results: serializable }, null, 2));
      return;
    }

    console.log(`Scanned ${allBookings.length} bookings. Found ${matches.length} match(es).`);

    if (matches.length === 0) {
      return;
    }

    matches.forEach((booking, index) => {
      console.log('');
      console.log(`#${index + 1}`);
      console.log(`Booking ID: ${booking.id}`);
      console.log(`Customer: ${booking.customerName || 'N/A'}`);
      console.log(`Phone: ${booking.customerPhone || 'N/A'}`);
      console.log(`Email: ${booking.customerEmail || 'N/A'}`);
      console.log(`Vehicle: ${booking.customerVehicle || 'N/A'}`);
      console.log(`Address: ${booking.customerAddress || 'N/A'}`);
      console.log(`Service: ${booking.serviceType || 'N/A'}`);
      console.log(
        `Appointment: ${booking.appointmentDate || 'N/A'} ${booking.appointmentTime || ''}`.trim()
      );
      console.log(`Status: ${booking.status || 'N/A'}`);
      console.log(`Payment ID: ${booking.paymentId || 'N/A'}`);
      console.log(`Deposit: $${(Number(booking.amountCents || 0) / 100).toFixed(2)}`);
      console.log(`Created: ${toIsoLikeDate(booking.createdAt) || 'N/A'}`);
    });
  } catch (error) {
    console.error('Search failed.');
    console.error(error.message);
    if (/Could not load the default credentials/i.test(error.message)) {
      console.error('This machine does not currently have Firestore admin credentials loaded.');
      console.error(
        'Set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON file and rerun the command.'
      );
    }
    process.exitCode = 1;
  } finally {
    if (admin.apps.length) {
      await Promise.all(admin.apps.map((app) => app.delete().catch(() => undefined)));
    }
  }
}

run();
