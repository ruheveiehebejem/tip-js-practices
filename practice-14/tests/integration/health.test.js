import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

async function withApi(store, run) {
  const app = createApp({
    store,
    releaseVersion: '1.0.0-test',
  });

  const running = await startServer(app);

  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const store = {
    async ping() {
      throw new Error('База не должна вызываться из liveness.');
    },
  };

  await withApi(store, async (origin) => {
    const answer = await request(origin, '/health/live');

    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  const store = {
    async ping() {
      return true;
    },
  };

  await withApi(store, async (origin) => {
    const answer = await request(origin, '/health/ready');

    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, {
      status: 'ready',
      version: '1.0.0-test',
    });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = {
    async ping() {
      throw Object.assign(
        new Error('postgres://user:password@server'),
        { code: '08006' },
      );
    },
  };

  await withApi(store, async (origin) => {
    const answer = await request(origin, '/health/ready');

    assert.equal(answer.response.status, 503);
    assert.deepEqual(answer.body, {
      status: 'not_ready',
      version: '1.0.0-test',
    });

    assert.doesNotMatch(
      JSON.stringify(answer.body),
      /password|08006|postgres/,
    );
  });
});

test('вариант 8: JSON body превышающий настроенный лимит возвращает 413', async () => {
  const store = {
    async ping() {
      return true;
    },
    async listCategories() {
      return [{ id: 1, name: 'Учёба' }];
    },
    async createTask() {
      throw new Error('Запрос не должен дойти до store.');
    },
  };

  const app = createApp({
    store,
    maxJsonBodyBytes: 64,
  });

  const running = await startServer(app);

  try {
    const response = await fetch(`${running.origin}/api/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'X'.repeat(200),
        priority: 'high',
        categoryId: 1,
      }),
    });

    const body = await response.json();

    assert.equal(response.status, 413);
    assert.equal(body.error.code, 'PAYLOAD_TOO_LARGE');
  } finally {
    await running.close();
  }
});