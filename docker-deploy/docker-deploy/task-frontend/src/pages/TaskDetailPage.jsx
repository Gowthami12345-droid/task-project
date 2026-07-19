import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { tasksApi } from "../api/tasksApi";
import { Loader } from "../components/Loader";
import { ErrorBanner } from "../components/ErrorBanner";
import { PriorityTag, StatusBadge } from "../components/Badges";
import { ConfirmDialog } from "../components/ConfirmDialog";

function formatDateTime(iso) {
  if (!iso) return "\u2014";
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    tasksApi
      .get(id)
      .then((res) => {
        if (!cancelled) setTask(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleDelete() {
    try {
      await tasksApi.remove(id);
      navigate("/");
    } catch (err) {
      setError(err);
      setConfirmOpen(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <Loader label="Loading task" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <ErrorBanner error={error} />
        <Link to="/" className="btn btn--ghost">
          Back to all tasks
        </Link>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="page page--narrow">
      <Link to="/" className="breadcrumb">
        &larr; All tasks
      </Link>

      <header className="detail__header">
        <div className="detail__badges">
          <PriorityTag priority={task.priority} />
          <StatusBadge status={task.status} />
        </div>
        <h1>{task.title}</h1>
      </header>

      {task.description && <p className="detail__description">{task.description}</p>}

      {task.tags?.length > 0 && (
        <ul className="task-card__tags">
          {task.tags.map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
      )}

      <dl className="detail__meta">
        <div>
          <dt>Due date</dt>
          <dd>{task.dueDate ? formatDateTime(task.dueDate) : "No due date set"}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{formatDateTime(task.createdAt)}</dd>
        </div>
        <div>
          <dt>Last updated</dt>
          <dd>{formatDateTime(task.updatedAt)}</dd>
        </div>
        <div>
          <dt>Task ID</dt>
          <dd className="detail__id">{task.id}</dd>
        </div>
      </dl>

      <div className="detail__actions">
        <Link to={`/tasks/${task.id}/edit`} className="btn btn--primary">
          Edit task
        </Link>
        <button type="button" className="btn btn--danger" onClick={() => setConfirmOpen(true)}>
          Delete task
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this task?"
        body={`"${task.title}" will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
