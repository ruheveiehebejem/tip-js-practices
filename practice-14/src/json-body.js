import express from 'express';
import { ApiError } from './errors.js';

export function createJsonBody({ maxBytes = 16 * 1024 } = {}) {
  if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 1024 * 1024) {
    throw new Error('maxBytes должен быть целым числом от 1 до 1048576.');
  }

  const parse = express.json({
    limit: maxBytes,
    strict: false,
    inflate: false,
    verify(req, res, buffer) {
      req.jsonBodyBytes = buffer.length;
    },
  });

  return [
    (req, res, next) => {
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
        return next(
          new ApiError(
            415,
            'UNSUPPORTED_MEDIA_TYPE',
            'Нужен Content-Type application/json.',
          ),
        );
      }

      next();
    },
    parse,
    (req, res, next) => {
      if (!req.jsonBodyBytes) {
        return next(
          new ApiError(400, 'INVALID_JSON', 'Пустое тело запроса.'),
        );
      }

      next();
    },
  ];
}

export const jsonBody = createJsonBody();