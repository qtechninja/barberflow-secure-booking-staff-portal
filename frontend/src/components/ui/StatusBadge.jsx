export default function StatusBadge({ status }) {
  const map = {
    scheduled: 'badge-warning',
    confirmed: 'badge-primary',
    completed: 'badge-success',
    cancelled: 'badge-danger',
    active: 'badge-success',
    inactive: 'badge-danger',
  };
  return (
    <span className={map[status] || 'badge bg-gray-100 text-gray-600'}>
      {status?.charAt(0).toUpperCase() + status?.slice(1)}
    </span>
  );
}
