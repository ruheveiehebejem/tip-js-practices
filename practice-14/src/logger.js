import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEYS = new Set([
  'password',
  'authorization',
  'cookie',
  'connectionstring',
]);

function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  const result = {};

  for (const [key, nestedValue] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = redact(nestedValue);
    }
  }

  return result;
}

export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(`${line}\n`),
  clock = () => new Date(),
} = {}) {
  if (!Object.hasOwn(LEVELS, level)) {
    throw new Error('Неизвестный уровень логирования.');
  }

  if (typeof output !== 'function' || typeof clock !== 'function') {
    throw new TypeError('output и clock должны быть функциями.');
  }

  function write(eventLevel, event, fields = {}) {
    if (!Object.hasOwn(LEVELS, eventLevel)) {
      throw new Error('Неизвестный уровень события.');
    }

    if (LEVELS[eventLevel] < LEVELS[level]) {
      return;
    }

    const record = redact({
      timestamp: clock().toISOString(),
      level: eventLevel,
      event,
      ...fields,
    });

    output(JSON.stringify(record));
  }

  return {
    debug(event, fields) {
      write('debug', event, fields);
    },

    info(event, fields) {
      write('info', event, fields);
    },

    warn(event, fields) {
      write('warn', event, fields);
    },

    error(event, fields) {
      write('error', event, fields);
    },
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
} = {}) {
  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('Для requestLogger требуется logger.');
  }

  return (req, res, next) => {
    const requestId = createRequestId();
    const startedAt = clock();

    res.setHeader('X-Request-Id', requestId);

    res.once('finish', () => {
      const durationMs = Math.max(0, clock() - startedAt);

      logger.info('http_request', {
        requestId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
      });
    });

    next();
  };
}