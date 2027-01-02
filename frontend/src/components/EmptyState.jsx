function EmptyState({
  title = "Nothing here yet",
  message,
  action,
}) {
  return (
    <div className="state-message empty-message">
      <h3>{title}</h3>

      {message && <p>{message}</p>}

      {action}
    </div>
  );
}
export default EmptyState;