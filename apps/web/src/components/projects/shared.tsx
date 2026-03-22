export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: 'bg-yellow-50 text-yellow-700',
    running: 'bg-blue-50 text-blue-700',
    completed: 'bg-green-50 text-green-700',
    failed: 'bg-red-50 text-red-700',
    discovered: 'bg-gray-100 text-gray-600',
    crawled: 'bg-blue-50 text-blue-700',
    analyzed: 'bg-green-50 text-green-700',
    error: 'bg-red-50 text-red-700',
    active: 'bg-green-50 text-green-700',
    generated: 'bg-green-50 text-green-700',
    generating: 'bg-blue-50 text-blue-700',
    draft: 'bg-gray-100 text-gray-600',
  };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  );
}

export type FeedbackMsg = { type: 'success' | 'error'; text: string } | null;

export function FeedbackMessage({ message }: { message: FeedbackMsg }) {
  if (!message) return null;
  return (
    <div className={`mt-2 rounded-md border p-3 text-sm ${
      message.type === 'success'
        ? 'border-green-200 bg-green-50 text-green-700'
        : 'border-red-200 bg-red-50 text-red-700'
    }`}>
      {message.text}
    </div>
  );
}

export function Pagination({ current, total, onNavigate }: { current: number; total: number; onNavigate: (page: number) => void }) {
  if (total <= 1) return null;
  return (
    <div className="mt-3 flex items-center gap-2 text-sm">
      <button onClick={() => onNavigate(current - 1)} disabled={current <= 1} className="rounded border border-gray-300 px-3 py-1 text-gray-600 hover:bg-gray-50 disabled:opacity-30">
        Previous
      </button>
      <span className="text-gray-500">Page {current} of {total}</span>
      <button onClick={() => onNavigate(current + 1)} disabled={current >= total} className="rounded border border-gray-300 px-3 py-1 text-gray-600 hover:bg-gray-50 disabled:opacity-30">
        Next
      </button>
    </div>
  );
}
