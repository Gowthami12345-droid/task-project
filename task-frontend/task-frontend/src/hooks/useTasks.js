import { useCallback, useEffect, useState } from "react";
import { tasksApi } from "../api/tasksApi";

/**
 * Owns the task list: fetching, loading/error state, and mutation helpers
 * that keep local state in sync with the API after create/update/delete.
 */
export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ status: "", priority: "" });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tasksApi.list({ ...filters, limit: 100, sort: "-createdAt" });
      setTasks(res.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function createTask(payload) {
    const res = await tasksApi.create(payload);
    setTasks((prev) => [res.data, ...prev]);
    return res.data;
  }

  async function updateTask(id, payload) {
    const res = await tasksApi.update(id, payload);
    setTasks((prev) => prev.map((t) => (t.id === id ? res.data : t)));
    return res.data;
  }

  async function deleteTask(id) {
    await tasksApi.remove(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  return {
    tasks,
    loading,
    error,
    filters,
    setFilters,
    refresh,
    createTask,
    updateTask,
    deleteTask,
  };
}
