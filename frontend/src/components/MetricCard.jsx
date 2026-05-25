export function MetricCard({ icon: Icon, label, value, helper }) {
  return (
    <article className="metric">
      {Icon ? (
        <span className="metric__icon">
          <Icon size={20} />
        </span>
      ) : null}
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {helper ? <span>{helper}</span> : null}
      </div>
    </article>
  );
}

