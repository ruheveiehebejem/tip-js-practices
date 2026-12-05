import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';

let pool;
let server;

try {
  const config = readConfig();

  const logger = createLogger({
    level: config.logLevel,
  });

  pool = createPool(config.connectionString);

  const store = createPostgresStore(pool);
  await store.ping();

  const app = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
    logger,
    maxJsonBodyBytes: config.maxJsonBodyBytes,
  });

  server = await new Promise((resolve, reject) => {
    const instance = app.listen(config.port, config.host, () => {
      resolve(instance);
    });

    instance.once('error', reject);
  });

  logger.info('server_started', {
    host: config.host,
    port: config.port,
    version: config.releaseVersion,
    environment: config.environment,
  });

  const shutdown = createShutdown({
    server,
    pool,
    logger,
    timeoutMs: 10000,
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch((error) => {
          logger.error('shutdown_failed', {
            signal,
            message: error.message,
          });
          process.exitCode = 1;
        });
    });
  }
} catch (error) {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'error',
    event: 'startup_failed',
    message: error.message,
  }));

  if (pool) {
    await pool.end().catch(() => {});
  }

  process.exitCode = 1;
}