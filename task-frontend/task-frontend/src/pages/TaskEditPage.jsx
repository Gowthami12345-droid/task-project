import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { tasksApi } from "../api/tasksApi";
import { TaskForm } from "../components/TaskForm";
import { Loader } from "../components/Loader";
import { ErrorBanner } from "../components/ErrorBanner";

export function TaskEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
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

  async function handleSubmit(payload) {
    await tasksApi.update(id, payload);
    navigate(`/tasks/${id}`);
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
      </div>
    );
  }

  return (
    <div className="page page--narrow">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Editing</p>
          <h1>{task.title}</h1>
        </div>
      </header>
      <TaskForm
        initialTask={task}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/tasks/${id}`)}
      />
    </div>
  );
}
