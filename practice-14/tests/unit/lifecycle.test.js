import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function deferred() {
  let resolve;

  const promise = new Promise((done) => {
    resolve = done;
  });

  return { promise, resolve };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const calls = [];

  const server = {
    close(callback) {
      calls.push('server.close');
      callback();
    },
  };

  const pool = {
    async end() {
      calls.push('pool.end');
    },
  };

  const logger = {
    info(event, fields) {
      calls.push({ event, fields });
    },
  };

  const shutdown = createShutdown({
    server,
    pool,
    logger,
  });

  await shutdown('SIGTERM');

  assert.equal(calls[0], 'server.close');
  assert.equal(calls[1], 'pool.end');
  assert.deepEqual(calls[2], {
    event: 'shutdown_complete',
    fields: { signal: 'SIGTERM' },
  });
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  const gate = deferred();
  let closeCount = 0;
  let endCount = 0;

  const server = {
    close(callback) {
      closeCount += 1;
      gate.promise.then(() => callback());
    },
  };

  const pool = {
    async end() {
      endCount += 1;
    },
  };

  const shutdown = createShutdown({
    server,
    pool,
    logger: { info() {} },
  });

  const first = shutdown('SIGINT');
  const second = shutdown('SIGTERM');

  assert.equal(first, second);

  gate.resolve();

  await first;

  assert.equal(closeCount, 1);
  assert.equal(endCount, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = {
    close() {
      // Соединение намеренно не закрывается.
    },
  };

  const pool = {
    async end() {},
  };

  const shutdown = createShutdown({
    server,
    pool,
    logger: { info() {} },
    timeoutMs: 20,
  });

  await assert.rejects(
    () => shutdown('SIGTERM'),
    /Shutdown timeout/,
  );
});