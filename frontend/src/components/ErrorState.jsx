function ErrorState({ message, onRetry }) {
  return (
    <div className="state-message error-message" role="alert">
      <p>{message || "Something went wrong."}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
export default ErrorState;