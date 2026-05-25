export function ProgressBar({ value, label }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className="progress">
      <div className="progress__meta">
        <span>{label}</span>
        <strong>{safeValue}%</strong>
      </div>
      <div className="progress__track" aria-hidden="true">
        <div className="progress__value" style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}

