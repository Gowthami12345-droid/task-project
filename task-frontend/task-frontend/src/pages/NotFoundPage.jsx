import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="page empty-state">
      <p className="empty-state__title">This page isn&rsquo;t on the ledger.</p>
      <p className="empty-state__body">The task or route you're looking for doesn't exist.</p>
      <Link to="/" className="btn btn--primary">
        Back to all tasks
      </Link>
    </div>
  );
}
