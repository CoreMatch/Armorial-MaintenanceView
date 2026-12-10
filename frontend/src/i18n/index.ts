// Central UI message catalog (i18n).
//
// English is the source and the only locale; adding a language means adding
// one catalog object with the same shape as `en` and extending `Locale`.
// Components must read user-visible strings through `t()`.

export type Locale = 'en';

const en = {
  app: {
    title: 'Armorial Maintenance — Service Credential Workbench',
  },
  nav: {
    workbench: 'Workbench',
    history: 'History',
    config: 'Config',
  },

  workbench: {
    title: 'Endpoint Workbench',
    subtitle:
      'Raw requests against the Armorial-Core service-credential admin API. HTTP errors are shown as-is, never swallowed.',
    template: 'Endpoint template',
    templateNone: 'Free-form request',
    method: 'Method',
    path: 'Path',
    body: 'Request body (raw JSON)',
    send: 'Send',
    sending: 'Sending…',
    response: 'Response',
    noResponse: 'No response yet. Pick a template or type a request, then Send.',
    status: 'Status',
    duration: 'Duration',
    requestId: 'request_id',
    transportError: 'Transport error',
    responseBody: 'Body',
    responseHeaders: 'Headers',
    pretty: 'Pretty',
    raw: 'Raw',
    secretWarning:
      'This response contains a client_secret shown ONCE. Copy it now — the server cannot show it again.',
    copySecret: 'Copy secret',
    copyCurl: 'Copy as curl',
    copied: 'Copied to clipboard',
    copyFailed: 'Clipboard unavailable',
    curlFailed: 'Could not build curl command',
    invalidJsonHint: 'Body is not valid JSON — it will be sent verbatim.',
  },

  history: {
    title: 'Request History',
    subtitle: 'Last 100 requests, newest first. Replay into the workbench or export as curl.',
    refresh: 'Refresh',
    clear: 'Clear history',
    clearConfirm: 'Drop all recorded requests?',
    empty: 'No requests recorded yet.',
    time: 'Time',
    method: 'Method',
    path: 'Path',
    status: 'Status',
    duration: 'ms',
    auth: 'Auth',
    replay: 'Replay',
    copyCurl: 'Copy curl',
    requestBody: 'Request body',
    responseBody: 'Response body',
    responseHeaders: 'Response headers',
    none: '(none)',
    copied: 'Copied to clipboard',
    copyFailed: 'Clipboard unavailable',
  },

  config: {
    title: 'Config & Probes',
    upstreamUrl: 'Upstream URL',
    superClientId: 'Super Client ID',
    superClientSecret: 'Super Client Secret',
    save: 'Save config',
    saved: 'Config saved (previous version backed up)',
    saveFailed: 'Failed to save config',
    probes: 'Probes',
    probeHealth: 'Probe /health',
    probeAuth: 'Probe Super Client auth',
    probeHealthHint: 'Unauthenticated liveness check.',
    probeAuthHint:
      'Side-effect-free credential check: empty body to create-client must return 400 (auth OK) vs 401 (bad credentials).',
    probing: 'Probing…',
    historyTitle: 'Config backup history',
    restore: 'Restore',
    restored: 'Config restored',
    restoreFailed: 'Failed to restore config',
    noBackups: 'No backups yet.',
    version: 'Version',
    filename: 'Filename',
  },
};

const catalogs: Record<Locale, typeof en> = { en };

let locale: Locale = 'en';

export function setLocale(l: Locale) {
  locale = l;
}

export function t(): typeof en {
  return catalogs[locale];
}