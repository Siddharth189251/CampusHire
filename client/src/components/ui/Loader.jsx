/**
 * Accessible loading indicator supporting both inline spinner and skeleton variants.
 */
function Loader({
  label = 'Loading content...',
  variant = 'spinner',
  rows = 3,
  className = '',
}) {
  if (variant === 'skeleton') {
    return (
      <div
        role="status"
        aria-label={label}
        className={`space-y-3 ${className}`}
      >
        <span className="sr-only">{label}</span>
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="h-4 w-2/5 rounded bg-slate-800" />
            <div className="mt-3 h-3 w-4/5 rounded bg-slate-800/80" />
            <div className="mt-2 h-3 w-3/5 rounded bg-slate-800/60" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      className={`flex items-center justify-center gap-3 py-6 text-slate-300 ${className}`}
    >
      <svg
        className="h-5 w-5 animate-spin text-sky-400"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export default Loader;
