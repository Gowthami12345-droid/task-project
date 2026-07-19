import { useState } from "react";
import { Link } from "react-router-dom";
import { useTasks } from "../hooks/useTasks";
import { TaskCard, nextStatus } from "../components/TaskCard";
import { Loader } from "../components/Loader";
import { ErrorBanner } from "../components/ErrorBanner";
import { ConfirmDialog } from "../components/ConfirmDialog";

const STATUS_COLUMNS = [
  { key: "pending", label: "Pending" },
  { key: "in-progress", label: "In progress" },
  { key: "completed", label: "Completed" },
];

export function TaskListPage() {
  const { tasks, loading, error, filters, setFilters, refresh, updateTask, deleteTask } =
    useTasks();
  const [pendingDelete, setPendingDelete] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function handleAdvance(task) {
    setActionError(null);
    try {
      await updateTask(task.id, { status: nextStatus(task.status) });
    } catch (err) {
      setActionError(err);
    }
  }

  async function confirmDelete() {
    setActionError(null);
    try {
      await deleteTask(pendingDelete.id);
    } catch (err) {
      setActionError(err);
    } finally {
      setPendingDelete(null);
    }
  }

  const grouped = STATUS_COLUMNS.map((col) => ({
    ...col,
    items: tasks.filter((t) => t.status === col.key),
  }));

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Ledger &middot; {tasks.length} entries</p>
          <h1>All tasks</h1>
        </div>
        <Link to="/tasks/new" className="btn btn--primary">
          + New task
        </Link>
      </header>

      <div className="filter-bar">
        <label>
          Priority
          <select
            value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
          >
            <option value="">Any</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <button type="button" className="btn btn--ghost btn--tiny" onClick={refresh}>
          Refresh
        </button>
      </div>

      <ErrorBanner error={error || actionError} onRetry={refresh} />

      {loading ? (
        <Loader label="Loading tasks" />
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">No tasks pinned yet.</p>
          <p className="empty-state__body">
            Create your first task to see it appear here, straight from your API.
          </p>
          <Link to="/tasks/new" className="btn btn--primary">
            Create a task
          </Link>
        </div>
      ) : (
        <div className="board">
          {grouped.map((col) => (
            <section className="board__column" key={col.key}>
              <h2 className="board__column-title">
                {col.label} <span>{col.items.length}</span>
              </h2>
              <div className="board__column-body">
                {col.items.length === 0 ? (
                  <p className="board__column-empty">Nothing here.</p>
                ) : (
                  col.items.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onAdvanceStatus={handleAdvance}
                      onDelete={setPendingDelete}
                    />
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this task?"
        body={pendingDelete ? `"${pendingDelete.title}" will be permanently removed.` : ""}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
