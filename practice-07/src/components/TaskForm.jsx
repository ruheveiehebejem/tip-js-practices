import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

// Начальные значения формы
function createEmptyDraft(categories) {
  return {
    title: '',
    priority: 'medium',
    categoryId: categories.length
      ? String(categories[0].id)
      : '',
  };
}

export default function TaskForm({
  categories,
  initialTask = null,
  onSave,
  onCancel,
}) {
  const [draft, setDraft] = useState(() => {
    if (initialTask) {
      return {
        title: initialTask.title,
        priority: initialTask.priority,
        categoryId: String(initialTask.categoryId),
      };
    }

    return createEmptyDraft(categories);
  });

  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState('');

  // Изменение полей
  function handleChange(event) {
    const { name, value } = event.target;

    setDraft(previous => ({
      ...previous,
      [name]: value,
    }));

    setErrors(previous => {
      const next = { ...previous };
      delete next[name];
      return next;
    });

    setFormMessage('');
  }

  // Отправка формы
  function handleSubmit(event) {
    event.preventDefault();

    setFormMessage('');

    const result = validateTaskDraft(
      draft,
      categories
    );

    setErrors(result.errors);

    if (!result.valid) {
      setFormMessage(
        'Пожалуйста, исправьте ошибки в форме.'
      );

      return;
    }

    const saved = onSave(result.value);

    if (!saved) {
      setFormMessage(
        'Не удалось сохранить задачу. Возможно, она уже удалена.'
      );

      return;
    }

    setDraft(createEmptyDraft(categories));
    setErrors({});

    setFormMessage(
      initialTask
        ? 'Изменения сохранены.'
        : 'Задача добавлена.'
    );
  }

  return (
    <section aria-label="Форма задачи">
      <h2>
        {initialTask
          ? 'Редактирование задачи'
          : 'Создание задачи'}
      </h2>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="task-title">
            Название задачи
          </label>

          <input
            id="task-title"
            name="title"
            type="text"
            value={draft.title}
            onChange={handleChange}
            placeholder="Введите название задачи"
            aria-invalid={Boolean(errors.title)}
            aria-describedby="title-error"
          />

          {errors.title && (
            <p
              className="error"
              id="title-error"
            >
              {errors.title}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="task-priority">
            Приоритет
          </label>

          <select
            id="task-priority"
            name="priority"
            value={draft.priority}
            onChange={handleChange}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby="priority-error"
          >
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>

          {errors.priority && (
            <p
              className="error"
              id="priority-error"
            >
              {errors.priority}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="task-category">
            Категория
          </label>

          <select
            id="task-category"
            name="categoryId"
            value={draft.categoryId}
            onChange={handleChange}
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby="category-error"
          >
            {categories.map(category => (
              <option
                key={category.id}
                value={String(category.id)}
              >
                {category.name}
              </option>
            ))}
          </select>

          {errors.categoryId && (
            <p
              className="error"
              id="category-error"
            >
              {errors.categoryId}
            </p>
          )}
        </div>

        {formMessage && (
          <p
            className="form-message"
            role="status"
          >
            {formMessage}
          </p>
        )}

        <div className="actions">
          <button type="submit" className="primary-button">
            {initialTask
              ? 'Сохранить изменения'
              : 'Добавить задачу'}
          </button>

          {initialTask && (
            <button
              type="button"
              onClick={onCancel}
              className="secondary-button"
            >
              Отмена
            </button>
          )}
        </div>
      </form>
    </section>
  );
}