function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }

  const port = Number(raw);

  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }

  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }

  if (raw === 'true') {
    return true;
  }

  if (raw === 'false') {
    return false;
  }

  throw new Error(`${name} должен быть true или false.`);
}

function parseHost(raw) {
  if (
    typeof raw !== 'string' ||
    raw.length < 1 ||
    raw.length > 255 ||
    /\s/.test(raw)
  ) {
    throw new Error(
      'API_HOST должен быть непустой строкой без пробелов длиной до 255 символов.',
    );
  }

  return raw;
}

function parseBodyLimit(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('MAX_JSON_BODY_BYTES должен быть целым числом.');
  }

  const value = Number(raw);

  if (!Number.isInteger(value) || value < 1 || value > 1024 * 1024) {
    throw new Error('MAX_JSON_BODY_BYTES должен быть от 1 до 1048576.');
  }

  return value;
}

function parseReleaseVersion(raw) {
  if (
    typeof raw !== 'string' ||
    raw.length < 1 ||
    raw.length > 64 ||
    !/^[a-zA-Z0-9._-]+$/.test(raw)
  ) {
    throw new Error('RELEASE_VERSION имеет недопустимый формат.');
  }

  return raw;
}

const ENVIRONMENTS = new Set([
  'development',
  'test',
  'production',
]);

const LOG_LEVELS = new Set([
  'debug',
  'info',
  'warn',
  'error',
]);

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error(
      'Не задан DATABASE_URL. Создайте .env по образцу .env.example.',
    );
  }

  const host = parseHost(env.API_HOST ?? '127.0.0.1');
  const port = parsePort(env.API_PORT ?? '5505');

  const enableDebugReset = parseBoolean(
    env.ENABLE_DEBUG_RESET,
    'ENABLE_DEBUG_RESET',
  );

  const environment = env.NODE_ENV ?? 'development';

  if (!ENVIRONMENTS.has(environment)) {
    throw new Error(
      'NODE_ENV должен быть development, test или production.',
    );
  }

  const logLevel = env.LOG_LEVEL ?? 'info';

  if (!LOG_LEVELS.has(logLevel)) {
    throw new Error(
      'LOG_LEVEL должен быть debug, info, warn или error.',
    );
  }

  const releaseVersion = parseReleaseVersion(
    env.RELEASE_VERSION ?? '0.0.0-local',
  );

  const maxJsonBodyBytes = parseBodyLimit(
    env.MAX_JSON_BODY_BYTES ?? String(16 * 1024),
  );

  if (environment === 'production' && enableDebugReset) {
    throw new Error(
      'ENABLE_DEBUG_RESET нельзя включать в production.',
    );
  }

  return {
    host,
    port,
    connectionString,
    enableDebugReset,
    environment,
    logLevel,
    releaseVersion,
    maxJsonBodyBytes,
  };
}