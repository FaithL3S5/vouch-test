interface RequestStatusProps {
  errorMessage: string | null;
  onRetry: () => void;
}

export function RequestStatus({ errorMessage, onRetry }: RequestStatusProps) {
  if (errorMessage === null) {
    return (
      <p className="notice" role="status">
        Preparing the handover. The first request for a morning can take up to a minute.
      </p>
    );
  }
  return (
    <div className="notice notice-error" role="alert">
      <p>
        <strong>No handover to show.</strong> {errorMessage}
      </p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
