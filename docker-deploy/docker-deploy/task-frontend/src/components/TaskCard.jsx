import { Link } from "react-router-dom";
import { PriorityTag, StatusBadge } from "./Badges";

const STATUS_ORDER = ["pending", "in-progress", "completed"];

function nextStatus(status) {
  const idx = STATUS_ORDER.indexOf(status);
  return STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];
}

function formatDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function TaskCard({ task, onAdvanceStatus, onDelete }) {
  const due = formatDate(task.dueDate);

  return (
    <article className="task-card">
      <header className="task-card__header">
        <PriorityTag priority={task.priority} />
        <StatusBadge status={task.status} />
      </header>

      <h3 className="task-card__title">
        <Link to={`/tasks/${task.id}`}>{task.title}</Link>
      </h3>

      {task.description && <p className="task-card__desc">{task.description}</p>}

      {task.tags?.length > 0 && (
        <ul className="task-card__tags">
          {task.tags.map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
      )}

      <footer className="task-card__footer">
        <span className="task-card__meta">{due ? `Due ${due}` : "No due date"}</span>
        <div className="task-card__actions">
          <button
            type="button"
            className="btn btn--tiny"
            onClick={() => onAdvanceStatus(task)}
            title={`Move to ${nextStatus(task.status)}`}
          >
            Advance
          </button>
          <Link to={`/tasks/${task.id}/edit`} className="btn btn--tiny btn--ghost">
            Edit
          </Link>
          <button
            type="button"
            className="btn btn--tiny btn--danger"
            onClick={() => onDelete(task)}
          >
            Delete
          </button>
        </div>
      </footer>
    </article>
  );
}

export { nextStatus };
