import { useState } from 'react';

import { api, apiBaseUrl } from './config.js';
import { createInitialFilters } from './variant.js';
import { useTaskData } from './hooks/useTaskData.js';

import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';

export default function App() {
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingTask, setEditingTask] = useState(null);
  const [notice, setNotice] = useState('');

  const data = useTaskData({
    api,
    filters,
  });

  const { tasks, categories, meta } = data.snapshot;

  const disabled =
    data.pending || data.status !== 'ready';

  // Создание и редактирование
  async function save(value) {
    setNotice('');

    const saved = await data.saveTask(
      editingTask?.id ?? null,
      value
    );

    if (saved) {
      setEditingTask(null);
      setNotice(
        'Изменения успешно сохранены на сервере.'
      );
    }

    return saved;
  }

  // Изменение статуса
  async function toggle(task) {
    setNotice('');

    const saved = await data.toggleTask(task);

    if (saved) {
      setNotice('Статус задачи сохранён на сервере.');
    }
  }

  // Удаление
  async function remove(task) {
    const confirmed = window.confirm(
      `Удалить задачу «${task.title}»?`
    );

    if (!confirmed) {
      return;
    }

    setNotice('');

    const deleted = await data.deleteTask(task.id);

    if (deleted) {
      if (editingTask?.id === task.id) {
        setEditingTask(null);
      }

      setNotice('Задача удалена.');
    }
  }

  // Восстановление исходных данных
  async function reset() {
    const confirmed = window.confirm(
      'Восстановить исходный набор задач? Все изменения будут потеряны.'
    );

    if (!confirmed) {
      return;
    }

    setNotice('');

    const restored = await data.resetData();

    if (restored) {
      setEditingTask(null);
      setNotice('Исходный набор восстановлен.');
    }
  }

  return (
    <main>
      <header className="page-header">
        <h1>Менеджер задач</h1>

        <p>
          Практическая работа № 8.
          React и взаимодействие с API.
        </p>

        <p className="description">
          Адрес API: {apiBaseUrl}
        </p>

        <p className="description">
          Изменения хранятся на сервере до его перезапуска
          или восстановления исходного набора.
        </p>
      </header>

      <TaskFilters
        filters={filters}
        categories={categories}
        onChange={setFilters}
      />

      <section>
        <div className="actions">
          <button
            type="button"
            onClick={data.refresh}
            disabled={data.pending}
          >
            Обновить список
          </button>

          <button
            type="button"
            onClick={reset}
            disabled={disabled}
            className="danger-button"
          >
            Восстановить исходный набор
          </button>
        </div>

        <p role="status">
          {data.pending
            ? 'Сохранение изменений...'
            : notice}
        </p>

        {data.mutationError && (
          <p role="alert" className="error">
            Не удалось изменить данные:
            {' '}
            {data.mutationError.message}
            .
            При сетевой ошибке сначала обновите список.
          </p>
        )}
      </section>

      {categories.length > 0 && (
        <TaskForm
          key={editingTask?.id ?? 'new'}
          categories={categories}
          initialTask={editingTask}
          onSave={save}
          onCancel={() => setEditingTask(null)}
          disabled={disabled}
        />
      )}

      <section
        aria-busy={data.status === 'loading'}
      >
        <h2>Список задач</h2>

        {data.status === 'loading' && (
          <p>Загрузка данных...</p>
        )}

        {data.status === 'error' && (
          <div role="alert" className="error">
            <p>
              Не удалось загрузить список:
              {' '}
              {data.error?.message}
            </p>

            <button
              type="button"
              onClick={data.refresh}
            >
              Повторить загрузку
            </button>
          </div>
        )}

        {data.status === 'ready' && (
          <>
            <p>
              Задач в полученной выборке:
              {' '}
              {meta.total}
            </p>

            <p>
              Выполнено:
              {' '}
              {tasks.filter(task => task.completed).length}
            </p>

            {tasks.length === 0 && (
              <div className="empty-state">
                <h3>Задачи не найдены</h3>

                <p>
                  Измените фильтры или создайте новую задачу.
                </p>
              </div>
            )}

            <TaskList
              tasks={tasks}
              categories={categories}
              disabled={disabled}
              onEdit={setEditingTask}
              onToggle={toggle}
              onDelete={remove}
            />
          </>
        )}

        {data.status === 'loading' && tasks.length > 0 && (
          <p>
            Отображаются данные последней успешной загрузки.
          </p>
        )}
      </section>
    </main>
  );
}