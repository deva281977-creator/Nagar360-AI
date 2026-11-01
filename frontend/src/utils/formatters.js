export const formatCurrency = (amount) => {
  const val = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(val);
};

export const formatDistance = (km) => {
  const val = Number(km) || 0;
  return `${val.toFixed(1)} km`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatTime = (timeStr) => {
  if (!timeStr) return '—';
  const parts = timeStr.split(':');
  if (parts.length >= 2) {
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  }
  return timeStr;
};

export const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Completed':
    case 'Present':
    case 'Available':
    case 'Active':
    case 'Paid':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20';
    case 'In Progress':
    case 'On Trip':
    case 'Half Day':
      return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20';
    case 'Assigned':
      return 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-500/20';
    case 'Pending Assignment':
    case 'Pending':
      return 'bg-sky-50 text-sky-700 border-sky-200 ring-sky-500/20';
    case 'Cancelled':
    case 'Absent':
    case 'Inactive':
    case 'Failed':
      return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/20';
    case 'Leave':
      return 'bg-purple-50 text-purple-700 border-purple-200 ring-purple-500/20';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-500/20';
  }
};
