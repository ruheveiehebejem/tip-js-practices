import TaskItem from './TaskItem.jsx';

export default function TaskList({
  tasks,
  categories,
  onToggle,
  onEdit,
  onDelete,
}) {
  function getCategoryName(categoryId) {
    const category = categories.find(
      item => item.id === categoryId
    );

    return category ? category.name : 'Неизвестная категория';
  }

  return (
    <section aria-label="Список задач">
      <h2>Список задач</h2>

      <p className="task-count" role="status">
        Найдено задач: {tasks.length}
      </p>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <h3>Задачи не найдены</h3>

          <p>
            Попробуйте изменить параметры поиска
            или сбросить фильтры.
          </p>
        </div>
      ) : (
        <ul className="task-list">
          {tasks.map(task => (
            <TaskItem
              key={task.id}
              task={task}
              categoryName={getCategoryName(task.categoryId)}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}