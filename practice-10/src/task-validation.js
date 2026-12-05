import { ApiError } from './errors.js';

const ALLOWED_CREATE_FIELDS = new Set([
  'title',
  'priority',
  'categoryId',
]);

const ALLOWED_PATCH_FIELDS = new Set([
  ...ALLOWED_CREATE_FIELDS,
  'completed',
]);

export function validateTaskInput(
  value,
  { partial = false, categoryIds = new Set() } = {}
) {
  const details = Object.create(null);

  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Тело запроса должно быть JSON-объектом.',
      { body: 'Ожидается объект.' }
    );
  }

  const allowedFields = partial
    ? ALLOWED_PATCH_FIELDS
    : ALLOWED_CREATE_FIELDS;

  for (const key of Object.keys(value)) {
    if (!allowedFields.has(key)) {
      details[key] = `Поле ${key} не поддерживается.`;
    }
  }

  if (!partial || Object.hasOwn(value, 'title')) {
    if (typeof value.title !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const title = value.title.trim();

      if (title.length < 1 || title.length > 100) {
        details.title = 'Название должно содержать от 1 до 100 символов.';
      }
    }
  }

  if (!partial || Object.hasOwn(value, 'priority')) {
    if (!['low', 'medium', 'high'].includes(value.priority)) {
      details.priority = 'Приоритет должен быть low, medium или high.';
    }
  }

  if (!partial || Object.hasOwn(value, 'categoryId')) {
    if (
      !Number.isSafeInteger(value.categoryId) ||
      value.categoryId <= 0
    ) {
      details.categoryId = 'Категория должна быть положительным целым числом.';
    } else if (!categoryIds.has(value.categoryId)) {
      details.categoryId = 'Указанная категория не существует.';
    }
  }

  if (partial && Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') {
      details.completed = 'Статус должен иметь логическое значение.';
    }
  }

  if (partial && Object.keys(value).length === 0) {
    details.body = 'PATCH должен содержать хотя бы одно поле.';
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Данные не прошли проверку.',
      details
    );
  }

  const normalized = {};

  if (Object.hasOwn(value, 'title')) {
    normalized.title = value.title.trim();
  }

  if (Object.hasOwn(value, 'priority')) {
    normalized.priority = value.priority;
  }

  if (Object.hasOwn(value, 'categoryId')) {
    normalized.categoryId = value.categoryId;
  }

  if (partial && Object.hasOwn(value, 'completed')) {
    normalized.completed = value.completed;
  }

  return normalized;
}