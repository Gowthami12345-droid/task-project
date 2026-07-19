import { useState } from "react";

const EMPTY = {
  title: "",
  description: "",
  status: "pending",
  priority: "medium",
  dueDate: "",
  tags: "",
};

function toFormValues(task) {
  if (!task) return EMPTY;
  return {
    title: task.title || "",
    description: task.description || "",
    status: task.status || "pending",
    priority: task.priority || "medium",
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
    tags: (task.tags || []).join(", "),
  };
}

function toPayload(values) {
  const payload = {
    title: values.title.trim(),
    description: values.description.trim(),
    status: values.status,
    priority: values.priority,
    tags: values.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
  if (values.dueDate) payload.dueDate = values.dueDate;
  return payload;
}

export function TaskForm({ initialTask, submitLabel = "Save task", onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initialTask));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  function set(field) {
    return (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (values.title.trim().length < 3) {
      setFormError("Title needs to be at least 3 characters.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onSubmit(toPayload(values));
    } catch (err) {
      setFormError(err.message || "Something went wrong saving this task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      {formError && <p className="task-form__error">{formError}</p>}

      <label className="field">
        <span className="field__label">Title</span>
        <input
          type="text"
          value={values.title}
          onChange={set("title")}
          placeholder="Write the release notes"
          required
          minLength={3}
          maxLength={120}
        />
      </label>

      <label className="field">
        <span className="field__label">Description</span>
        <textarea
          value={values.description}
          onChange={set("description")}
          placeholder="Add any useful context&hellip;"
          rows={4}
          maxLength={1000}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span className="field__label">Status</span>
          <select value={values.status} onChange={set("status")}>
            <option value="pending">Pending</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>

        <label className="field">
          <span className="field__label">Priority</span>
          <select value={values.priority} onChange={set("priority")}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>

        <label className="field">
          <span className="field__label">Due date</span>
          <input type="date" value={values.dueDate} onChange={set("dueDate")} />
        </label>
      </div>

      <label className="field">
        <span className="field__label">Tags</span>
        <input
          type="text"
          value={values.tags}
          onChange={set("tags")}
          placeholder="docs, backend, urgent"
        />
        <span className="field__hint">Comma-separated</span>
      </label>

      <div className="task-form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? "Saving\u2026" : submitLabel}
        </button>
      </div>
    </form>
  );
}
