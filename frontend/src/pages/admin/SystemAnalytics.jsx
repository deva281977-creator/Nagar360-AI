import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  PieChart as PieIcon,
  ShieldCheck,
  Building2,
  Users,
  GitMerge,
  Star,
  MapPin,
} from 'lucide-react';
import { analyticsApi } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { MapComponent } from '../../components/common/MapComponent';

export const SystemAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await analyticsApi.getDashboard();
        setData(res.data);
      } catch (e) {
        console.error('Error fetching analytics', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const COLORS = ['#ef4444', '#f97316', '#eab308', '#10b981'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          System Analytics
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Monthly trends, department distribution, and resolution performance.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Resolved Issues"
          value={data?.summary?.resolved_complaints || 8}
          icon={ShieldCheck}
          color="emerald"
          subtitle="Verified & closed"
        />
        <StatCard
          title="Duplicate Rate"
          value={`${data?.summary?.consolidation_ratio || 83.3}%`}
          icon={GitMerge}
          color="teal"
          subtitle={`${data?.summary?.consolidated_duplicate_reports || 25} duplicates merged`}
        />
        <StatCard
          title="Avg Resolution"
          value={`${data?.summary?.avg_resolution_hours || 31.4}h`}
          icon={TrendingUp}
          color="blue"
          subtitle="Target: 48h"
        />
        <StatCard
          title="SLA Compliance"
          value={`${data?.summary?.sla_compliance_rate || 94.2}%`}
          icon={BarChart3}
          color="purple"
          subtitle="Within timeframe"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Trend Area Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Monthly Trends
              </h3>
              <p className="text-[11px] text-slate-400">Reported issues vs resolutions.</p>
            </div>
          </div>

          <div className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthly_trends || []}>
                <defs>
                  <linearGradient id="colorSub" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Area type="monotone" dataKey="submitted" name="Submitted" stroke="#0d9488" strokeWidth={2} fillOpacity={1} fill="url(#colorSub)" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorRes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Breakdown Pie Chart */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Priority Distribution
              </h3>
              <p className="text-[11px] text-slate-400">Dynamic hazard & confirmation levels</p>
            </div>
          </div>

          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.priority_breakdown || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(data?.priority_breakdown || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department-wise Bar Chart */}
        <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Department-Wise Complaint Distribution (12 Municipal Wings)
              </h3>
              <p className="text-[11px] text-slate-400">Total vs. Resolved vs. Critical Complaints across Tamil Nadu departments</p>
            </div>
          </div>

          <div className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.department_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="code" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="total" name="Total Issues" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="critical" name="Critical Alert" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Officer Performance Leaderboard */}
        <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Officer Performance & Resolution Efficiency Leaderboard
              </h3>
              <p className="text-[11px] text-slate-400">Based on verified resolutions, citizen feedback ratings, and SLA compliance</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Officer Name</th>
                  <th className="py-3 px-4">Department & Designation</th>
                  <th className="py-3 px-4">Territory</th>
                  <th className="py-3 px-4">Citizen Rating</th>
                  <th className="py-3 px-4">Active / Resolved</th>
                  <th className="py-3 px-4 text-right">Efficiency Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.officer_performance || []).map((op, idx) => (
                  <tr key={op.id || idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {op.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{op.designation}</div>
                      <div className="text-[10px] text-teal-700 font-medium">{op.department}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 truncate max-w-xs">
                      {op.ward}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-500">
                      <span className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {op.rating}★
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-mono">
                      <span className="text-teal-700 font-semibold">{op.resolved_cases} resolved</span>
                      <span className="text-slate-400 text-[11px]"> / {op.active_cases} active</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600">
                      {op.efficiency_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
