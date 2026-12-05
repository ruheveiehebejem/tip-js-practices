export default function TaskFilters({
  filters,
  categories,
  onChange,
}) {
  function handleChange(event) {
    const { name, value } = event.target;

    onChange({
      ...filters,
      [name]: value,
    });
  }

  function handleReset() {
    onChange({
      q: '',
      completed: '',
      priority: '',
      categoryId: '',
    });
  }

  return (
    <section aria-label="Фильтры">
      <h2>Поиск и фильтрация</h2>

      <div className="filters-grid">
        <div className="form-group">
          <label htmlFor="filter-search">
            Поиск по названию
          </label>

          <input
            id="filter-search"
            name="q"
            type="search"
            value={filters.q}
            onChange={handleChange}
            placeholder="Введите название..."
          />
        </div>

        <div className="form-group">
          <label htmlFor="filter-status">
            Статус
          </label>

          <select
            id="filter-status"
            name="completed"
            value={filters.completed}
            onChange={handleChange}
          >
            <option value="">Все задачи</option>
            <option value="false">В работе</option>
            <option value="true">Выполненные</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-priority">
            Приоритет
          </label>

          <select
            id="filter-priority"
            name="priority"
            value={filters.priority}
            onChange={handleChange}
          >
            <option value="">Любой</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-category">
            Категория
          </label>

          <select
            id="filter-category"
            name="categoryId"
            value={filters.categoryId}
            onChange={handleChange}
          >
            <option value="">Все категории</option>

            {categories.map(category => (
              <option
                key={category.id}
                value={String(category.id)}
              >
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={handleReset}
        className="secondary-button"
      >
        Сбросить фильтры
      </button>
    </section>
  );
}