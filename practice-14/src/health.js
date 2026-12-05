import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion } = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health router требуется store с методом ping.');
  }

  if (typeof releaseVersion !== 'string') {
    throw new TypeError('Не указана версия релиза.');
  }

  const router = Router();

  router.get('/live', (req, res) => {
    res.status(200).json({
      status: 'ok',
    });
  });

  router.get('/ready', async (req, res) => {
    try {
      const connected = await store.ping();

      if (!connected) {
        return res.status(503).json({
          status: 'not_ready',
          version: releaseVersion,
        });
      }

      return res.status(200).json({
        status: 'ready',
        version: releaseVersion,
      });
    } catch {
      return res.status(503).json({
        status: 'not_ready',
        version: releaseVersion,
      });
    }
  });

  return router;
}