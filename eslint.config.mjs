import js from '@eslint/js';
import globals from 'globals';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  eslintConfigPrettier,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'prefer-const': 'warn',
      'no-var': 'error',
      eqeqeq: ['error', 'always'],
      curly: 'off',
      'no-useless-escape': 'off',
      'no-control-regex': 'off',
      'no-prototype-builtins': 'off',
      'no-alert': 'warn',
    },
  },
  {
    files: ['__tests__/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.jest,
        ...globals.node,
      },
    },
    rules: {
      curly: 'off',
      'no-useless-escape': 'off',
    },
  },
  {
    files: [
      'scripts/**/*.js',
      'functions/**/*.js',
      'add-bookings-manual.js',
      'set-function-iam.js',
      'set-run-iam.js',
      'test-functions.js',
      'fix-site-v3.js',
      'fix-encoding.js',
    ],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
      'no-empty': 'off',
      'prefer-const': 'off',
      // Ignore unused variables in catch clauses (e.g. `catch (e) {}`)
      'no-unused-vars': ['warn', { caughtErrors: 'none', argsIgnorePattern: '^_' }],
    },
  },
  {
    // Firebase browser-side scripts — functions are public API consumed by HTML pages
    files: ['firebase-auth.js', 'firebase-bookings.js', 'firebase-config.js'],
    languageOptions: {
      globals: {
        firebase: 'readonly',
        auth: 'readonly',
        db: 'readonly',
      },
    },
    rules: {
      'no-console': 'off',
      'no-unused-vars': 'off',
    },
  },
  {
    // main.js is a non-module browser script; alerts and console logs are intentional
    files: ['main.js'],
    languageOptions: {
      globals: {
        // Expose CommonJS globals for the conditional test export at bottom of file
        module: 'readonly',
        require: 'readonly',
      },
    },
    rules: {
      'no-alert': 'off',
      'no-console': 'off',
    },
  },
  {
    files: ['chat-widget.js'],
    rules: {
      'no-var': 'off',
      curly: 'off',
    },
  },
  {
    // Service workers and PWA installers run outside the page — console.log is fine
    files: ['pwa-installer.js', 'service-worker.js'],
    languageOptions: {
      globals: {
        gtag: 'readonly',
      },
    },
    rules: {
      'no-console': 'off',
    },
  },
  {
    ignores: ['node_modules/**', 'dist/**', '*.min.js'],
  },
];
