import React, { useState, useEffect } from 'react';
import {
  Users,
  Star,
  CheckCircle2,
  XCircle,
  Phone,
  Shield,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { officersApi } from '../../api/client';

export const OfficerWorkloads = () => {
  const { user } = useAuth();
  const deptId = user?.department_id;

  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOfficers = async () => {
    setLoading(true);
    try {
      const res = await officersApi.getAll({
        department_id: deptId || undefined,
      });
      setOfficers(res.data.officers || []);
    } catch (e) {
      console.error('Error fetching officers', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOfficers();
  }, [deptId]);

  const handleToggleAvailability = async (officerId, currentVal) => {
    try {
      await officersApi.toggleAvailability(officerId, !currentVal);
      setOfficers((prev) =>
        prev.map((o) => (o.id === officerId ? { ...o, is_available: !currentVal } : o))
      );
    } catch (e) {
      console.error('Error toggling availability', e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Officer Workloads
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Workload distribution, ratings, and active availability.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-12 text-center text-xs text-slate-400">Loading officer records...</div>
        ) : (
          officers.map((off) => {
            const maxCases = off.max_active_cases || 15;
            const currentCases = off.active_cases_count || 0;
            const pct = Math.min(100, Math.round((currentCases / maxCases) * 100));

            return (
              <div
                key={off.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{off.user?.name || 'Officer'}</h3>
                    <div className="text-xs text-slate-500">{off.designation}</div>
                    <div className="text-[10px] text-teal-700 font-mono mt-0.5">{off.employee_id}</div>
                  </div>
                  <div className="flex items-center gap-1 font-mono font-bold text-amber-500 text-xs bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{off.rating || 4.8}★</span>
                  </div>
                </div>

                {/* Caseload Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                    <span>Caseload: {currentCases} / {maxCases} active cases</span>
                    <span className="font-mono font-bold">{pct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        pct >= 85 ? 'bg-rose-500' : pct >= 50 ? 'bg-amber-500' : 'bg-teal-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 text-xs space-y-1 text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">Territory:</span>
                    <span className="font-medium text-slate-800 truncate max-w-[170px]">{off.ward_coverage}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">Contact:</span>
                    <span className="font-mono text-[11px]">{off.user?.phone || '044-25619200'}</span>
                  </div>
                </div>

                {/* Availability Toggle */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Auto-Dispatch Status:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(off.id, off.is_available)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      off.is_available
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {off.is_available ? '● Available' : '○ On Leave'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
