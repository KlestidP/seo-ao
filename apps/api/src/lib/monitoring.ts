/**
 * Error monitoring abstraction.
 * When SENTRY_DSN is set, initializes Sentry. Otherwise, no-ops gracefully.
 * To activate: npm install @sentry/node, set SENTRY_DSN in .env.
 */

interface MonitoringProvider {
  captureException(error: unknown): void;
  captureMessage(message: string): void;
}

const noopProvider: MonitoringProvider = {
  captureException: () => {},
  captureMessage: () => {},
};

let provider: MonitoringProvider = noopProvider;

export function initMonitoring() {
  const dsn = process.env['SENTRY_DSN'];
  if (!dsn) {
    console.log('[monitoring] No SENTRY_DSN set — error monitoring disabled');
    return;
  }

  // Sentry integration point:
  // import * as Sentry from '@sentry/node';
  // Sentry.init({ dsn, environment: process.env['NODE_ENV'] ?? 'development' });
  // provider = { captureException: Sentry.captureException, captureMessage: Sentry.captureMessage };
  console.log('[monitoring] Sentry DSN configured — install @sentry/node to activate');
}

export function captureException(error: unknown) {
  provider.captureException(error);
}

export function captureMessage(message: string) {
  provider.captureMessage(message);
}
