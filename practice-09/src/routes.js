import { Router } from 'express';

import { ApiError } from './errors.js';
import {
  parsePositiveId,
  parseFilters,
} from './validation.js';

export function createRouter(store) {
  const router = Router({
    caseSensitive: true,
  });

  // Проверка состояния сервера
  router.get('/health', (req, res) => {
    return res.status(200).json({
      data: {
        status: 'ok',
      },
    });
  });

  // Получение категорий
  router.get('/categories', (req, res) => {
    const categories = store.listCategories();

    return res.status(200).json({
      data: categories,
      meta: {
        total: categories.length,
      },
    });
  });

  // Получение списка задач с фильтрами
  router.get('/tasks', (req, res) => {
    const url = new URL(
      req.originalUrl,
      'http://localhost'
    );

    const filters = parseFilters(url.searchParams);

    const tasks = store.listTasks(filters);

    return res.status(200).json({
      data: tasks,
      meta: {
        total: tasks.length,
        filters,
      },
    });
  });

  // Получение отдельной задачи
  router.get('/tasks/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);

    if (id === null) {
      throw new ApiError(
        400,
        'INVALID_ID',
        'Идентификатор задачи имеет неверный формат.'
      );
    }

    const task = store.getTask(id);

    if (!task) {
      throw new ApiError(
        404,
        'TASK_NOT_FOUND',
        `Задача с id ${id} не найдена.`,
        { id }
      );
    }

    return res.status(200).json({
      data: task,
    });
  });

  // Неподдерживаемые HTTP-методы
  router.all(
    [
      '/health',
      '/categories',
      '/tasks',
      '/tasks/:id',
    ],
    (req, res, next) => {
      res.set('Allow', 'GET, HEAD, OPTIONS');

      next(
        new ApiError(
          405,
          'METHOD_NOT_ALLOWED',
          'Для данного маршрута доступен только GET, HEAD и OPTIONS.'
        )
      );
    }
  );

  return router;
}