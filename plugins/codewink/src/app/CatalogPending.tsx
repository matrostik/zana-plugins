/**
 * Shown in a model picker while the provider catalog is not available: either a request is still
 * running, or it failed and its error was dismissed, in which case Refresh models is the way back.
 */
export function CatalogPending({ loading, label = 'models' }: { loading: boolean; label?: string }) {
  if (loading) return <p className="cn-muted">Loading {label}…</p>;
  return <p className="cn-muted">Models are not loaded. Use Refresh models to try again.</p>;
}
