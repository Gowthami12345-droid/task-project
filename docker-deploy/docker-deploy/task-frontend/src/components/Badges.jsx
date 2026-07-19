const STATUS_LABEL = {
  pending: "Pending",
  "in-progress": "In progress",
  completed: "Completed",
};

const PRIORITY_LABEL = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export function StatusBadge({ status }) {
  return <span className={`badge badge--status-${status}`}>{STATUS_LABEL[status] || status}</span>;
}

export function PriorityTag({ priority }) {
  return (
    <span className={`priority-tag priority-tag--${priority}`}>
      <span className="priority-tag__dot" aria-hidden="true" />
      {PRIORITY_LABEL[priority] || priority}
    </span>
  );
}
