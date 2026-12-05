import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const base = {
  DATABASE_URL: 'postgresql://tip_app:password@127.0.0.1:5432/tip_tasks',
};

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  const config = readConfig({
    ...base,
    API_HOST: '0.0.0.0',
  });

  assert.equal(config.host, '0.0.0.0');

  for (const host of ['', '   ', 'bad host', 'a'.repeat(256)]) {
    assert.throws(
      () => readConfig({ ...base, API_HOST: host }),
      /API_HOST/,
    );
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const defaults = readConfig(base);

  assert.equal(defaults.host, '127.0.0.1');
  assert.equal(defaults.environment, 'development');
  assert.equal(defaults.logLevel, 'info');
  assert.equal(defaults.releaseVersion, '0.0.0-local');
  assert.equal(defaults.maxJsonBodyBytes, 16384);

  const configured = readConfig({
    ...base,
    NODE_ENV: 'production',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0-rc.1',
    MAX_JSON_BODY_BYTES: '4096',
  });

  assert.equal(configured.environment, 'production');
  assert.equal(configured.logLevel, 'warn');
  assert.equal(configured.releaseVersion, '1.0.0-rc.1');
  assert.equal(configured.maxJsonBodyBytes, 4096);
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(
    () => readConfig({ ...base, NODE_ENV: 'staging' }),
    /NODE_ENV/,
  );

  assert.throws(
    () => readConfig({ ...base, LOG_LEVEL: 'trace' }),
    /LOG_LEVEL/,
  );

  for (const version of ['', 'bad version', '1.0.0/../../', 'a'.repeat(65)]) {
    assert.throws(
      () => readConfig({ ...base, RELEASE_VERSION: version }),
      /RELEASE_VERSION/,
    );
  }

  for (const limit of ['0', 'abc', '1048577']) {
    assert.throws(
      () => readConfig({ ...base, MAX_JSON_BODY_BYTES: limit }),
      /MAX_JSON_BODY_BYTES/,
    );
  }
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () => readConfig({
      ...base,
      NODE_ENV: 'production',
      ENABLE_DEBUG_RESET: 'true',
    }),
    /production/,
  );

  assert.equal(
    readConfig({
      ...base,
      NODE_ENV: 'production',
      ENABLE_DEBUG_RESET: 'false',
    }).enableDebugReset,
    false,
  );
});