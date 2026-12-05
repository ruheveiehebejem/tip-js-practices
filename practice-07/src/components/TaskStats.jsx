export default function TaskStats({ stats }) {
  return (
    <section aria-label="Статистика">
      <h2>Статистика задач</h2>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-number">
            {stats.total}
          </span>

          <span>Всего задач</span>
        </div>

        <div className="stat-card">
          <span className="stat-number">
            {stats.completed}
          </span>

          <span>Выполнено</span>
        </div>

        <div className="stat-card">
          <span className="stat-number">
            {stats.active}
          </span>

          <span>В работе</span>
        </div>
      </div>
    </section>
  );
}