export function createShutdown({
  server,
  pool,
  logger,
  timeoutMs = 10000,
} = {}) {
  if (!server || typeof server.close !== 'function') {
    throw new TypeError('Для shutdown требуется HTTP-сервер.');
  }

  if (!pool || typeof pool.end !== 'function') {
    throw new TypeError('Для shutdown требуется pool.');
  }

  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('Для shutdown требуется logger.');
  }

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError('timeoutMs должен быть положительным числом.');
  }

  let shutdownPromise;

  return function shutdown(signal) {
    if (shutdownPromise) {
      return shutdownPromise;
    }

    shutdownPromise = (async () => {
      let timer;

      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Shutdown timeout after ${timeoutMs} ms.`));
        }, timeoutMs);

        timer.unref?.();
      });

      const closeResources = async () => {
        await new Promise((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        });

        await pool.end();

        logger.info('shutdown_complete', {
          signal,
        });
      };

      try {
        await Promise.race([
          closeResources(),
          timeout,
        ]);
      } finally {
        clearTimeout(timer);
      }
    })();

    return shutdownPromise;
  };
}