import { ApiError } from './errors.js';

export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// Экранирование специальных символов шаблона LIKE/ILIKE.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }

  if (filters.priority !== null) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }

  if (filters.categoryId !== null) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }

  if (filters.q !== '') {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  return {
    text: `
      SELECT ${taskColumns}
      FROM public.tasks
      ${where}
      ORDER BY id
    `,
    values,
  };
}

export function buildUpdateTaskQuery(id, changes) {
  const allowedFields = [
    ['title', 'title'],
    ['completed', 'completed'],
    ['priority', 'priority'],
    ['categoryId', 'category_id'],
  ];

  const keys = Object.keys(changes);

  if (keys.length === 0) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'PATCH должен содержать хотя бы одно поле.'
    );
  }

  for (const key of keys) {
    if (!allowedFields.some(([apiName]) => apiName === key)) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        `Поле ${key} не поддерживается.`,
        { [key]: 'Неизвестное поле.' }
      );
    }
  }

  const values = [];
  const assignments = [];

  for (const [apiName, columnName] of allowedFields) {
    if (Object.hasOwn(changes, apiName)) {
      values.push(changes[apiName]);
      assignments.push(`${columnName} = $${values.length}`);
    }
  }

  values.push(id);

  return {
    text: `
      UPDATE public.tasks
      SET ${assignments.join(', ')}
      WHERE id = $${values.length}
      RETURNING ${taskColumns}
    `,
    values,
  };
}