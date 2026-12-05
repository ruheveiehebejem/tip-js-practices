// Фильтрация задач
export function selectTasks(tasks, filters) {
  const query = filters.q.toLocaleLowerCase('ru-RU');

  return tasks.filter(task => {
    // Фильтр статуса
    if (
      filters.completed !== null &&
      task.completed !== filters.completed
    ) {
      return false;
    }

    // Фильтр приоритета
    if (
      filters.priority !== null &&
      task.priority !== filters.priority
    ) {
      return false;
    }

    // Фильтр категории
    if (
      filters.categoryId !== null &&
      task.categoryId !== filters.categoryId
    ) {
      return false;
    }

    // Поиск по названию
    if (
      query &&
      !task.title.toLocaleLowerCase('ru-RU').includes(query)
    ) {
      return false;
    }

    return true;
  });
}

// Поиск задачи по ID
export function findTask(tasks, id) {
  const task = tasks.find(item => item.id === id);

  return task ?? null;
}