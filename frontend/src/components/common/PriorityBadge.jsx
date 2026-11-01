import React from 'react';
import { AlertTriangle, AlertCircle, Clock, ShieldCheck } from 'lucide-react';

export const PriorityBadge = ({ level = 'medium', score = null, showScore = false, className = '' }) => {
  const normLevel = (level || 'medium').toLowerCase();

  const configs = {
    critical: {
      bg: 'bg-rose-50 border-rose-200 text-rose-700',
      dot: 'bg-rose-500',
      icon: AlertTriangle,
      label: 'Critical',
    },
    high: {
      bg: 'bg-amber-50 border-amber-200 text-amber-700',
      dot: 'bg-amber-500',
      icon: AlertCircle,
      label: 'High',
    },
    medium: {
      bg: 'bg-blue-50 border-blue-200 text-blue-700',
      dot: 'bg-blue-500',
      icon: Clock,
      label: 'Medium',
    },
    low: {
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      dot: 'bg-emerald-500',
      icon: ShieldCheck,
      label: 'Low',
    },
  };

  const current = configs[normLevel] || configs.medium;
  const Icon = current.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${current.bg} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot} animate-pulse`} />
      <Icon className="w-3.5 h-3.5" />
      <span>{current.label}</span>
      {showScore && score !== null && (
        <span className="ml-1 px-1.5 py-0.2 bg-white/70 rounded text-[11px] font-mono">
          {score}
        </span>
      )}
    </span>
  );
};
