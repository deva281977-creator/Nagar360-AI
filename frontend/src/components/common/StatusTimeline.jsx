import React from 'react';
import { CheckCircle2, Clock, ShieldCheck, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const StatusTimeline = ({ history = [], currentStatus = 'submitted' }) => {
  const { t } = useLanguage();

  const stages = [
    { key: 'submitted', label: 'Submitted' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolution_submitted', label: 'Resolution Submitted' },
    { key: 'verification_pending', label: 'Verification Pending' },
    { key: 'resolved', label: 'Resolved' },
  ];

  const getStageIndex = (st) => {
    const s = (st || '').toLowerCase();
    if (s === 'submitted' || s === 'under_ai_analysis') return 0;
    if (s === 'assigned' || s === 'accepted') return 1;
    if (s === 'in_progress') return 2;
    if (s === 'resolution_submitted') return 3;
    if (s === 'verification_pending') return 4;
    if (s === 'resolved') return 5;
    return 0;
  };

  const currentIndex = getStageIndex(currentStatus);

  return (
    <div className="py-4">
      {/* Step Indicators */}
      <div className="relative flex items-center justify-between mb-8 overflow-x-auto pb-2">
        <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 -z-0" />
        <div
          className="absolute left-4 top-1/2 -translate-y-1/2 h-0.5 bg-teal-600 transition-all duration-500 -z-0"
          style={{ width: `${Math.min(100, (currentIndex / (stages.length - 1)) * 100)}%` }}
        />

        {stages.map((stage, idx) => {
          const isDone = idx <= currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <div key={stage.key} className="flex flex-col items-center relative z-10 px-2 min-w-[90px]">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isDone
                    ? 'bg-teal-600 text-white shadow-sm ring-4 ring-teal-50'
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                } ${isCurrent ? 'scale-110 ring-4 ring-teal-200' : ''}`}
              >
                {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
              </div>
              <span
                className={`mt-2 text-[11px] font-medium text-center whitespace-nowrap ${
                  isCurrent ? 'text-teal-900 font-semibold' : isDone ? 'text-slate-700' : 'text-slate-400'
                }`}
              >
                {t(stage.key, stage.label)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Audit Log Timeline */}
      {history.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Milestone History & Updates
          </h4>
          <div className="space-y-4">
            {history.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-xs">
                <div className="mt-1 p-1 rounded-full bg-slate-100 text-slate-600">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between text-slate-700 mb-1">
                    <span className="font-semibold text-slate-900">
                      {item.new_status ? item.new_status.replace(/_/g, ' ').toUpperCase() : 'UPDATE'}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="text-slate-600 text-xs leading-relaxed">{item.notes}</p>
                  {item.changed_by_name && (
                    <div className="mt-1 text-[11px] text-slate-500">
                      Updated by: <span className="font-medium text-slate-700">{item.changed_by_name}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
