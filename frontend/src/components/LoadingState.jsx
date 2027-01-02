function LoadingState({ message = "Loading..." }) {
  return (
    <div className="state-message" role="status">
      <p>{message}</p>
    </div>
  );
}
export default LoadingState;