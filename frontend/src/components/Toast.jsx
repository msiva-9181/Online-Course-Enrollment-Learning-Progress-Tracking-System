export function Toast({ type = 'success', message }) {
  return <div className={`toast toast--${type}`}>{message}</div>;
}

