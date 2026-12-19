import { Spinner, Button } from "@/components/ui";

// Shows a spinner while loading, an error box with "Try again" on failure,
// and the children when the data is ready.
//   <LoadState loading={x.loading} error={x.error} onRetry={x.reload}> ... </LoadState>
export default function LoadState({ loading, error, onRetry, children }) {
  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-center" role="alert">
        <p className="text-sm text-danger">{error.message}</p>
        {onRetry && <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>Try again</Button>}
      </div>
    );
  }
  if (loading) {
    return (
      <div className="flex justify-center p-10">
        <Spinner className="text-accent" size={28} />
      </div>
    );
  }
  return children;
}
