/** Composition-root environment defaults for live deployment verification scripts. */

export const DEFAULT_LIVE_ORIGIN_URL = 'https://openwebclient.github.io/openwebclient';
export const DEFAULT_POLL_ATTEMPTS = 12;
export const DEFAULT_POLL_INTERVAL_MS = 5000;

/** Reads the expected commit SHA from environment variables for live-origin verification. */
export const readExpectedSha = (env: NodeJS.ProcessEnv = process.env): string => {
  return env['EXPECTED_SHA'] ?? '';
};

/** Resolves ordered Chromium/Chrome binary candidates including any `CHROME_PATH` override. */
export const resolveChromeCandidates = (env: NodeJS.ProcessEnv = process.env): ReadonlyArray<string> => {
  return [
    env['CHROME_PATH'],
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter((candidate): candidate is string => Boolean(candidate));
};
