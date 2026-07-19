import { Link } from "react-router-dom";

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;

  return (
    <div className="error-banner" role="alert">
      <div className="error-banner__mark" aria-hidden="true">
        !
      </div>
      <div className="error-banner__body">
        <p className="error-banner__title">{error.message}</p>
        {error.details && Array.isArray(error.details) && (
          <ul className="error-banner__details">
            {error.details.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        )}
        {error.status === 0 && (
          <p className="error-banner__hint">
            Check that your API is running (<code>npm start</code>) and that VITE_API_BASE_URL in
            .env matches its address.
          </p>
        )}
        {error.status === 401 && (
          <p className="error-banner__hint">
            Your session may have expired. <Link to="/login">Log in again</Link>.
          </p>
        )}
      </div>
      {onRetry && (
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
