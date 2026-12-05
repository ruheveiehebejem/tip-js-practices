export default function TaskItem({
  task,
  categoryName,
  onToggle,
  onEdit,
  onDelete,
}) {
  const priorityNames = {
    low: 'Низкий',
    medium: 'Средний',
    high: 'Высокий',
  };

  return (
    <li className="task-card">
      <div className="task-info">
        <h3 className={task.completed ? 'completed-title' : ''}>
          {task.title}
        </h3>

        <p>
          Статус:{' '}
          <strong>
            {task.completed ? 'Выполнена' : 'В работе'}
          </strong>
        </p>

        <p>
          Приоритет:{' '}
          <strong>
            {priorityNames[task.priority]}
          </strong>
        </p>

        <p>
          Категория:{' '}
          <strong>{categoryName}</strong>
        </p>

        <p className="task-id">
          ID: {task.id}
        </p>
      </div>

      <div className="actions">
        <button
          type="button"
          onClick={() => onToggle(task.id)}
        >
          {task.completed
            ? 'Вернуть в работу'
            : 'Выполнить'}
        </button>

        <button
          type="button"
          onClick={() => onEdit(task.id)}
        >
          Редактировать
        </button>

        <button
          type="button"
          onClick={() => onDelete(task.id)}
          className="danger-button"
        >
          Удалить
        </button>
      </div>
    </li>
  );
}