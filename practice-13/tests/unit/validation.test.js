import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });

  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );

  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = {
    title: '  Новая задача  ',
    priority: 'medium',
    categoryId: 2,
  };

  const result = validateTaskInput(source, { categoryIds: categories });

  assert.deepEqual(result, {
    title: 'Новая задача',
    priority: 'medium',
    categoryId: 2,
  });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput(
      { completed: false },
      { partial: true, categoryIds: categories },
    ),
    { completed: false },
  );
});

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const value of [null, [], 'строка', 123]) {
    assert.throws(
      () => validateTaskInput(value, { categoryIds: categories }),
      (error) => error instanceof ApiError
        && error.status === 400
        && error.code === 'VALIDATION_ERROR',
    );
  }
});

test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  const missing = assert.throws(
    () => validateTaskInput({}, { categoryIds: categories }),
    (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR',
  );

  assert.ok(missing.details.title);
  assert.ok(missing.details.priority);
  assert.ok(missing.details.categoryId);

  const unknown = assert.throws(
    () => validateTaskInput(
      {
        title: 'Задача',
        priority: 'high',
        categoryId: 2,
        role: 'admin',
      },
      { categoryIds: categories },
    ),
    (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR',
  );

  assert.ok(unknown.details.role);
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  const emptyPatch = assert.throws(
    () => validateTaskInput(
      {},
      { partial: true, categoryIds: categories },
    ),
    (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR',
  );

  assert.ok(emptyPatch.details.body);

  const missingCategory = assert.throws(
    () => validateTaskInput(
      { categoryId: 999 },
      { partial: true, categoryIds: categories },
    ),
    (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR',
  );

  assert.ok(missingCategory.details.categoryId);
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  const valid = validateTaskInput(
    {
      title: 'А'.repeat(100),
      priority: 'high',
      completed: false,
      categoryId: 2,
    },
    { partial: true, categoryIds: categories },
  );

  assert.equal(valid.title.length, 100);
  assert.equal(valid.completed, false);

  const invalidCases = [
    { title: 'А'.repeat(101) },
    { title: '   ' },
    { priority: 'urgent' },
    { priority: 10 },
    { completed: 'false' },
    { categoryId: 0 },
    { categoryId: 1.5 },
    { categoryId: '2' },
    { categoryId: 2147483648 },
  ];

  for (const value of invalidCases) {
    assert.throws(
      () => validateTaskInput(
        value,
        { partial: true, categoryIds: categories },
      ),
      (error) => error instanceof ApiError && error.code === 'VALIDATION_ERROR',
      JSON.stringify(value),
    );
  }
});