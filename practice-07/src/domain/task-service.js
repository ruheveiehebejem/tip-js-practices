// Проверка и нормализация данных формы
export function validateTaskDraft(draft, categories) {
  const errors = {};

  const title =
    typeof draft?.title === 'string'
      ? draft.title.trim()
      : '';

  const priority = draft?.priority;

  const rawCategoryId = draft?.categoryId;

  let categoryId = NaN;

  if (
    typeof rawCategoryId === 'number' &&
    Number.isInteger(rawCategoryId)
  ) {
    categoryId = rawCategoryId;
  } else if (
    typeof rawCategoryId === 'string' &&
    /^\d+$/.test(rawCategoryId.trim())
  ) {
    categoryId = Number(rawCategoryId.trim());
  }

  if (title.length === 0) {
    errors.title = 'Введите название задачи.';
  } else if (title.length > 100) {
    errors.title = 'Название не должно превышать 100 символов.';
  }

  const allowedPriorities = ['low', 'medium', 'high'];

  if (!allowedPriorities.includes(priority)) {
    errors.priority = 'Выберите корректный приоритет.';
  }

  const categoryExists = categories.some(
    category => category.id === categoryId
  );

  if (!categoryExists) {
    errors.categoryId = 'Выберите существующую категорию.';
  }

  const valid = Object.keys(errors).length === 0;

  return {
    valid,
    value: valid
      ? {
          title,
          priority,
          categoryId,
        }
      : null,
    errors,
  };
}

// Поиск и фильтрация задач
export function selectTasks(tasks, filters) {
  const query = String(filters.q || '')
    .trim()
    .toLowerCase();

  return tasks.filter(task => {
    if (
      query &&
      !task.title.toLowerCase().includes(query)
    ) {
      return false;
    }

    if (
      filters.completed === 'true' &&
      task.completed !== true
    ) {
      return false;
    }

    if (
      filters.completed === 'false' &&
      task.completed !== false
    ) {
      return false;
    }

    if (
      filters.priority &&
      task.priority !== filters.priority
    ) {
      return false;
    }

    if (
      filters.categoryId &&
      task.categoryId !== Number(filters.categoryId)
    ) {
      return false;
    }

    return true;
  });
}

// Статистика по всем задачам
export function getTaskStats(tasks) {
  const total = tasks.length;

  const completed = tasks.filter(
    task => task.completed
  ).length;

  const active = total - completed;

  return {
    total,
    completed,
    active,
  };
}

// Добавление задачи
export function addTask(tasks, value, id) {
  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    tasks.some(task => task.id === id)
  ) {
    throw new Error('Некорректный или занятый ID задачи.');
  }

  const newTask = {
    id,
    title: value.title,
    priority: value.priority,
    categoryId: value.categoryId,
    completed: false,
  };

  return [...tasks, newTask];
}

// Редактирование задачи
export function updateTask(tasks, id, value) {
  const taskExists = tasks.some(task => task.id === id);

  if (!taskExists) {
    return tasks;
  }

  return tasks.map(task => {
    if (task.id !== id) {
      return task;
    }

    return {
      ...task,
      title: value.title,
      priority: value.priority,
      categoryId: value.categoryId,
    };
  });
}

// Переключение статуса задачи
export function toggleTask(tasks, id) {
  const taskExists = tasks.some(task => task.id === id);

  if (!taskExists) {
    return tasks;
  }

  return tasks.map(task => {
    if (task.id !== id) {
      return task;
    }

    return {
      ...task,
      completed: !task.completed,
    };
  });
}

// Удаление задачи
export function removeTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}