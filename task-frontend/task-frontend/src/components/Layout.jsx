import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ConnectionStatus } from "./ConnectionStatus";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar__brand">
          <span className="sidebar__mark" aria-hidden="true">
            &#9670;
          </span>
          <div>
            <p className="sidebar__title">Task Board</p>
            <p className="sidebar__subtitle">Ledger view</p>
          </div>
        </div>

        <nav className="sidebar__nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
            All tasks
          </NavLink>
          <NavLink to="/tasks/new" className={({ isActive }) => (isActive ? "active" : "")}>
            New task
          </NavLink>
        </nav>

        <div className="sidebar__footer">
          {user && (
            <div className="user-card">
              <p className="user-card__name">{user.name}</p>
              <p className="user-card__email">{user.email}</p>
              <button type="button" className="btn btn--ghost btn--tiny" onClick={handleLogout}>
                Log out
              </button>
            </div>
          )}
          <ConnectionStatus />
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
