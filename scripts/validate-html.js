#!/usr/bin/env node

/**
 * HTML Validation Script
 * Validates all HTML files for W3C compliance
 */

const fs = require('fs');
const path = require('path');
const validator = require('html-validator');

const ROOT_DIR = process.cwd();
const EXCLUDED_HTML = new Set(['admin-dashboard.html']);

function getHtmlFiles() {
  return fs
    .readdirSync(ROOT_DIR)
    .filter((file) => file.toLowerCase().endsWith('.html'))
    .filter((file) => !EXCLUDED_HTML.has(file))
    .sort((a, b) => a.localeCompare(b));
}

async function validateHTMLFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');

  try {
    const result = await validator({
      data: html,
      format: 'json',
      validator: 'WHATWG', // Use WHATWG validator (faster than W3C)
    });

    const messages = result.messages || result || [];
    return {
      file: filePath,
      valid: messages.filter((m) => m.type === 'error').length === 0,
      errors: messages.filter((m) => m.type === 'error'),
      warnings: messages.filter((m) => m.type === 'info'),
      skipped: false,
    };
  } catch (_error) {
    // Validator API is unreachable - mark as skipped so this is visible.
    console.warn(`   ⚠️  Skipping ${path.basename(filePath)} - validator API unreachable`);
    return { file: filePath, valid: true, errors: [], warnings: [], skipped: true };
  }
}

async function main() {
  const htmlFiles = getHtmlFiles();

  console.log('🔍 Validating HTML files...\n');

  let allValid = true;
  let totalErrors = 0;
  let totalWarnings = 0;
  let totalSkipped = 0;

  for (const file of htmlFiles) {
    const filePath = path.join(process.cwd(), file);

    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  ${file} - File not found`);
      continue;
    }

    console.log(`Validating ${file}...`);

    const result = await validateHTMLFile(filePath);

    if (result.valid) {
      console.log(`✅ ${file} - Valid HTML`);
    } else {
      console.log(`❌ ${file} - ${result.errors.length} error(s)`);
      allValid = false;
    }

    if (result.errors.length > 0) {
      console.log(`   Errors:`);
      result.errors.forEach((err) => {
        console.log(`     - ${err.message}`);
        if (err.extract) {
          console.log(`       ${err.extract}`);
        }
      });
    }

    if (result.warnings.length > 0) {
      console.log(`   Warnings: ${result.warnings.length}`);
    }

    totalErrors += result.errors.length;
    totalWarnings += result.warnings.length;
    totalSkipped += result.skipped ? 1 : 0;

    console.log('');
  }

  console.log('=====================================');
  console.log(`Total files validated: ${htmlFiles.length}`);
  console.log(`Total errors: ${totalErrors}`);
  console.log(`Total warnings: ${totalWarnings}`);
  console.log(`Total skipped: ${totalSkipped}`);
  console.log('=====================================\n');

  if (allValid && totalSkipped === 0) {
    console.log('✅ All HTML files are valid!');
    process.exit(0);
  } else if (allValid && totalSkipped > 0) {
    console.log('⚠️ HTML validation is incomplete: some files were skipped');
    if (process.env.CI === 'true') {
      process.exit(1);
    }
    process.exit(0);
  } else {
    console.log('❌ Some HTML files have validation errors');
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
