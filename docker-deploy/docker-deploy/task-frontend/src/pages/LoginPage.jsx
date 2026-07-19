import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Could not log in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="page__eyebrow">Task Board</p>
        <h1>Log in</h1>
        <p className="auth-card__hint">Use the account you created, or sign up below.</p>

        {error && <p className="task-form__error">{error}</p>}

        <form onSubmit={handleSubmit} className="task-form">
          <label className="field">
            <span className="field__label">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </label>

          <label className="field">
            <span className="field__label">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              required
              autoComplete="current-password"
            />
          </label>

          <div className="task-form__actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? "Logging in\u2026" : "Log in"}
            </button>
          </div>
        </form>

        <p className="auth-card__switch">
          Don&rsquo;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
