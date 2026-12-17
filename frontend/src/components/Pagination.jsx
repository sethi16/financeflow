export default function Pagination({ page, count, pageSize = 15, onChange }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages === 1) return null;
  return (
    <div className="flex items-center justify-between text-sm">
      <span>Page {page} of {pages} ({count} transactions)</span>
      <div className="flex gap-2">
        <button className="btn-quiet" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <button className="btn-quiet" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}
