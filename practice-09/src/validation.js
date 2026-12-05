import { ApiError } from './errors.js';

// Проверка положительного безопасного целого числа
export function parsePositiveId(raw) {
  if (typeof raw !== 'string') {
    return null;
  }

  if (!/^[1-9]\d*$/.test(raw)) {
    return null;
  }

  const value = Number(raw);

  if (!Number.isSafeInteger(value)) {
    return null;
  }

  return value;
}

// Проверка и обработка query-параметров
export function parseFilters(searchParams) {
  const allowedParams = new Set([
    'completed',
    'priority',
    'categoryId',
    'q',
  ]);

  // Проверка неизвестных параметров
  for (const name of searchParams.keys()) {
    if (!allowedParams.has(name)) {
      throw new ApiError(
        400,
        'INVALID_QUERY',
        `Неизвестный параметр: ${name}`
      );
    }
  }

  // Проверка повторяющихся параметров
  for (const name of allowedParams) {
    if (searchParams.getAll(name).length > 1) {
      throw new ApiError(
        400,
        'INVALID_QUERY',
        `Параметр ${name} не должен повторяться.`
      );
    }
  }

  // Статус
  const rawCompleted = searchParams.get('completed');

  let completed = null;

  if (rawCompleted !== null) {
    if (
      rawCompleted !== 'true' &&
      rawCompleted !== 'false'
    ) {
      throw new ApiError(
        400,
        'INVALID_QUERY',
        'completed должен быть true или false.'
      );
    }

    completed = rawCompleted === 'true';
  }

  // Приоритет
  const rawPriority = searchParams.get('priority');

  let priority = null;

  if (rawPriority !== null) {
    if (!['low', 'medium', 'high'].includes(rawPriority)) {
      throw new ApiError(
        400,
        'INVALID_QUERY',
        'Некорректный приоритет.'
      );
    }

    priority = rawPriority;
  }

  // Категория
  const rawCategoryId = searchParams.get('categoryId');

  let categoryId = null;

  if (rawCategoryId !== null) {
    categoryId = parsePositiveId(rawCategoryId);

    if (categoryId === null) {
      throw new ApiError(
        400,
        'INVALID_QUERY',
        'categoryId должен быть положительным целым числом.'
      );
    }
  }

  // Поиск
  const q = (searchParams.get('q') ?? '').trim();

  if (q.length > 100) {
    throw new ApiError(
      400,
      'INVALID_QUERY',
      'Поисковый запрос не должен превышать 100 символов.'
    );
  }

  return {
    completed,
    priority,
    categoryId,
    q,
  };
}