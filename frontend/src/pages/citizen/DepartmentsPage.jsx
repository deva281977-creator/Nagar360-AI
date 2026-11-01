import React, { useState, useEffect } from 'react';
import {
  Building2,
  Zap,
  Trash2,
  Droplets,
  Waves,
  Construction,
  TrafficCone,
  HeartPulse,
  Dog,
  Trees,
  ShieldAlert,
  GraduationCap,
  Clock,
  Phone,
  Mail,
  Search,
} from 'lucide-react';
import { departmentsApi } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';

export const DepartmentsPage = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { language } = useLanguage();

  useEffect(() => {
    const fetchDepts = async () => {
      try {
        const res = await departmentsApi.getAll({ stats: true });
        setDepartments(res.data.departments || []);
      } catch (e) {
        console.error('Error fetching departments', e);
      } finally {
        setLoading(false);
      }
    };
    fetchDepts();
  }, []);

  const departmentIcons = {
    ELEC: Zap,
    SANI: Trash2,
    WATR: Droplets,
    DRAN: Waves,
    ROAD: Construction,
    TRFF: TrafficCone,
    PUBH: HeartPulse,
    ANIM: Dog,
    PARK: Trees,
    TOWN: Building2,
    REV: ShieldAlert,
    EDUC: GraduationCap,
  };

  const filtered = departments.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.name_ta.includes(search) ||
    d.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Municipal Departments
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Departments, SLA standards, and contacts.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search department..."
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading department directory...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((d) => {
            const Icon = departmentIcons[d.code] || Building2;

            return (
              <div
                key={d.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-sm transition-all space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {d.sla_hours}h SLA
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-slate-900">{d.name}</h3>
                  <div className="text-xs font-semibold text-teal-700 mt-0.5">{d.name_ta}</div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                    {d.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Total Issues:</span>
                    <span className="font-mono font-bold text-slate-800">{d.total_complaints || 0}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Resolved:</span>
                    <span className="font-mono font-bold text-emerald-600">{d.resolved_complaints || 0}</span>
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-slate-500 space-y-1">
                  {d.contact_phone && (
                    <div className="flex items-center gap-1.5 text-slate-600 font-mono">
                      <Phone className="w-3 h-3 text-teal-600" />
                      <span>{d.contact_phone}</span>
                    </div>
                  )}
                  {d.contact_email && (
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Mail className="w-3 h-3 text-teal-600" />
                      <span className="truncate">{d.contact_email}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
