
export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-title">{title}</span>
        <div className={`stat-icon ${accent}`}>
          <Icon size={19} />
        </div>
      </div>

      <h2 className="stat-value">{value}</h2>
      <p className="stat-description">{description}</p>
    </div>
  );
}
