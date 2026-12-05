import { useRef, useState } from 'react';
import { validateTaskDraft } from '../form-validation.js';

export default function TaskForm({
  categories,
  initialTask = null,
  onSave,
  onCancel,
  disabled,
}) {
  const emptyDraft = () => ({
    title: '',
    priority: 'medium',
    categoryId: String(categories[0]?.id ?? ''),
  });

  const [draft, setDraft] = useState(() =>
    initialTask
      ? {
          title: initialTask.title,
          priority: initialTask.priority,
          categoryId: String(initialTask.categoryId),
        }
      : emptyDraft()
  );

  const [errors, setErrors] = useState({});

  const submitting = useRef(false);

  function change(event) {
    const { name, value } = event.target;

    setDraft(previous => ({
      ...previous,
      [name]: value,
    }));

    setErrors(previous => {
      const next = { ...previous };
      delete next[name];
      delete next.submit;
      return next;
    });
  }

  async function submit(event) {
    event.preventDefault();

    if (disabled || submitting.current) {
      return;
    }

    const result = validateTaskDraft(
      draft,
      categories
    );

    setErrors(result.errors);

    if (!result.valid) {
      return;
    }

    submitting.current = true;

    try {
      const saved = await onSave(result.value);

      if (saved && !initialTask) {
        setDraft(emptyDraft());
        setErrors({});
      }
    } catch (error) {
      setErrors({
        submit: error.message || 'Ошибка сохранения.',
      });
    } finally {
      submitting.current = false;
    }
  }

  return (
    <section>
      <h2>
        {initialTask
          ? 'Редактирование задачи'
          : 'Новая задача'}
      </h2>

      <form onSubmit={submit} noValidate>
        <fieldset disabled={disabled}>
          <legend>Данные задачи</legend>

          <div className="form-group">
            <label htmlFor="title">
              Название
            </label>

            <input
              id="title"
              name="title"
              type="text"
              value={draft.title}
              onChange={change}
              aria-invalid={Boolean(errors.title)}
              aria-describedby="title-error"
            />

            {errors.title && (
              <p
                id="title-error"
                className="error"
              >
                {errors.title}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="priority">
              Приоритет
            </label>

            <select
              id="priority"
              name="priority"
              value={draft.priority}
              onChange={change}
              aria-invalid={Boolean(errors.priority)}
              aria-describedby="priority-error"
            >
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
            </select>

            {errors.priority && (
              <p
                id="priority-error"
                className="error"
              >
                {errors.priority}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="categoryId">
              Категория
            </label>

            <select
              id="categoryId"
              name="categoryId"
              value={draft.categoryId}
              onChange={change}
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
                id="category-error"
                className="error"
              >
                {errors.categoryId}
              </p>
            )}
          </div>

          <div className="actions">
            <button
              type="submit"
              className="primary-button"
            >
              {initialTask
                ? 'Сохранить изменения'
                : 'Добавить задачу'}
            </button>

            {initialTask && (
              <button
                type="button"
                onClick={onCancel}
              >
                Отмена
              </button>
            )}
          </div>
        </fieldset>

        {errors.submit && (
          <p role="alert" className="error">
            {errors.submit}
          </p>
        )}
      </form>
    </section>
  );
}