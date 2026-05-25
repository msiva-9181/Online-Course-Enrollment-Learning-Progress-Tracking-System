import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="page not-found">
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p>The route you opened does not exist in LearnTrack.</p>
      <Link className="primary-button" to="/dashboard">Return to Dashboard</Link>
    </main>
  );
}

