import React from 'react';
import { getStatusBadgeStyle } from '../../utils/formatters';

const Badge = ({ status, className = '' }) => {
  const badgeStyle = getStatusBadgeStyle(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border ring-1 transition-colors ${badgeStyle} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70"></span>
      {status}
    </span>
  );
};

export default Badge;
