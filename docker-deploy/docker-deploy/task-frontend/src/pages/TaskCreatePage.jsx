import { useNavigate } from "react-router-dom";
import { tasksApi } from "../api/tasksApi";
import { TaskForm } from "../components/TaskForm";

export function TaskCreatePage() {
  const navigate = useNavigate();

  async function handleSubmit(payload) {
    const res = await tasksApi.create(payload);
    navigate(`/tasks/${res.data.id}`);
  }

  return (
    <div className="page page--narrow">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">New entry</p>
          <h1>Create a task</h1>
        </div>
      </header>
      <TaskForm submitLabel="Create task" onSubmit={handleSubmit} onCancel={() => navigate(-1)} />
    </div>
  );
}
