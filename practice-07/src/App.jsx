import { useState } from 'react';

import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';

import {
  addTask,
  updateTask,
  toggleTask,
  removeTask,
  selectTasks,
  getTaskStats,
} from './domain/task-service.js';

import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() =>
    initialTasks.map(task => ({ ...task }))
  );

  const [filters, setFilters] = useState(createInitialFilters);

  const [editingId, setEditingId] = useState(null);

  const [notice, setNotice] = useState('');

  // Вычисляемые данные
  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);

  const editingTask =
    tasks.find(task => task.id === editingId) || null;

  // Создание или редактирование
  function handleSave(value) {
    if (editingId !== null) {
      const exists = tasks.some(
        task => task.id === editingId
      );

      if (!exists) {
        return false;
      }

      setTasks(previous =>
        updateTask(previous, editingId, value)
      );

      setEditingId(null);
      setNotice('Изменения успешно сохранены.');

      return true;
    }

    setTasks(previous => {
      const nextId =
        previous.reduce(
          (max, task) => Math.max(max, task.id),
          0
        ) + 1;

      return addTask(previous, value, nextId);
    });

    setNotice('Новая задача успешно создана.');

    return true;
  }

  // Изменение статуса
  function handleToggle(id) {
    setTasks(previous => toggleTask(previous, id));

    setNotice('Статус задачи изменён.');
  }

  // Начало редактирования
  function handleEdit(id) {
    setEditingId(id);
    setNotice('');
  }

  // Удаление задачи
  function handleDelete(id) {
    const confirmed = window.confirm(
      'Вы действительно хотите удалить эту задачу?'
    );

    if (!confirmed) {
      return;
    }

    setTasks(previous => removeTask(previous, id));

    if (editingId === id) {
      setEditingId(null);
    }

    setNotice('Задача удалена.');
  }

  // Отмена редактирования
  function handleCancel() {
    setEditingId(null);
    setNotice('Редактирование отменено.');
  }

  return (
    <main>
      <header className="page-header">
        <h1>Менеджер задач</h1>

        <p>
          Практическая работа № 7.
          Приложение на React.
        </p>

        <p className="description">
          Данные хранятся в памяти страницы.
          После перезагрузки восстанавливается
          исходный набор задач.
        </p>
      </header>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      <TaskStats stats={stats} />

      <TaskFilters
        filters={filters}
        categories={categories}
        onChange={setFilters}
      />

      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={handleSave}
        onCancel={handleCancel}
      />

      <TaskList
        tasks={visibleTasks}
        categories={categories}
        onToggle={handleToggle}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </main>
  );
}