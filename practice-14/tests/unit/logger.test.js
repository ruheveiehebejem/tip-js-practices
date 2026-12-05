import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { createLogger, requestLogger } from '../../src/logger.js';

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const lines = [];

  const logger = createLogger({
    level: 'debug',
    output: (line) => lines.push(line),
    clock: () => new Date('2026-12-05T12:00:00.000Z'),
  });

  logger.info('test_event', {
    requestId: 'test-123',
    status: 200,
  });

  assert.equal(lines.length, 1);

  const record = JSON.parse(lines[0]);

  assert.deepEqual(record, {
    timestamp: '2026-12-05T12:00:00.000Z',
    level: 'info',
    event: 'test_event',
    requestId: 'test-123',
    status: 200,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const lines = [];

  const logger = createLogger({
    level: 'warn',
    output: (line) => lines.push(line),
  });

  logger.debug('debug_event');
  logger.info('info_event');
  logger.warn('warning_event');
  logger.error('error_event');

  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[0]).level, 'warn');
  assert.equal(JSON.parse(lines[1]).level, 'error');
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const lines = [];

  const logger = createLogger({
    output: (line) => lines.push(line),
  });

  logger.info('sensitive_event', {
    password: 'secret',
    Authorization: 'Bearer token',
    cookie: 'session=secret',
    nested: {
      connectionString: 'postgresql://secret',
    },
  });

  const text = lines[0];
  const record = JSON.parse(text);

  assert.equal(record.password, '[REDACTED]');
  assert.equal(record.Authorization, '[REDACTED]');
  assert.equal(record.cookie, '[REDACTED]');
  assert.equal(record.nested.connectionString, '[REDACTED]');

  assert.doesNotMatch(text, /secret|Bearer token|postgresql:\/\//);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const records = [];
  let tick = 100;

  const logger = {
    info(event, fields) {
      records.push({ event, ...fields });
    },
  };

  const middleware = requestLogger({
    logger,
    createRequestId: () => 'request-123',
    clock: () => {
      tick += 4;
      return tick;
    },
  });

  const req = {
    method: 'GET',
    path: '/api/tasks',
  };

  const headers = {};
  const res = new EventEmitter();

  res.statusCode = 200;
  res.setHeader = (name, value) => {
    headers[name] = value;
  };

  let nextCalled = false;

  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(headers['X-Request-Id'], 'request-123');

  res.emit('finish');

  assert.equal(records.length, 1);
  assert.deepEqual(records[0], {
    event: 'http_request',
    requestId: 'request-123',
    method: 'GET',
    path: '/api/tasks',
    status: 200,
    durationMs: 4,
  });
});