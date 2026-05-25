export function Loader({ label = 'Loading...' }) {
  return (
    <div className="loader-state">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

