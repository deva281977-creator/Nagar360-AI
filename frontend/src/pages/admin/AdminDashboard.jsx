import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../../api/client';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDistance, formatDate, formatTime } from '../../utils/formatters';
import {
  Users,
  Car,
  Compass,
  DollarSign,
  TrendingUp,
  UserCheck,
  UserX,
  ArrowRight,
  Clock,
  CheckCircle,
  AlertTriangle,
  RotateCw,
  Search,
  Filter,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await dashboardApi.getSummary();
      setData(res.data);
    } catch (err) {
      setError('Failed to load dashboard metrics from backend database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500 font-medium">
          <RotateCw className="h-6 w-6 animate-spin text-blue-600" />
          <span>Loading live fleet metrics...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm font-semibold text-rose-700">{error || 'Unable to retrieve metrics'}</p>
        <button
          onClick={fetchDashboardData}
          className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { metrics, recent_trips = [], unassigned_trips = [], driver_performance = [] } = data;
  const statusCounts = metrics?.status_counts || {};

  // Filter recent trips by search
  const filteredRecentTrips = recent_trips.filter((trip) => {
    const q = searchTerm.toLowerCase();
    return (
      trip.trip_code.toLowerCase().includes(q) ||
      trip.customer_name.toLowerCase().includes(q) ||
      trip.taxi_reg_number.toLowerCase().includes(q) ||
      (trip.driver_name && trip.driver_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header and Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Fleet Command Center</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real-time live operations, work distribution analytics, and fare accounting
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Refresh Metrics</span>
          </button>
          <Link
            to="/admin/allocation"
            className="flex items-center gap-2 rounded-xl bg-blue-900 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-blue-800 transition-all"
          >
            <span>Run Work Allocation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 8 Essential Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Drivers"
          value={metrics.total_drivers}
          icon={Users}
          color="blue"
          subtext="Total fleet drivers on roster"
        />
        <StatCard
          title="Available Today"
          value={metrics.available_today}
          icon={UserCheck}
          color="emerald"
          subtext="Ready for dispatch and on-duty"
        />
        <StatCard
          title="Absent Today"
          value={metrics.absent_today}
          icon={UserX}
          color="rose"
          subtext="Excluded from auto work allocation"
        />
        <StatCard
          title="Trips Scheduled Today"
          value={metrics.total_trips_today}
          icon={Car}
          color="indigo"
          subtext={`${statusCounts.completed || 0} completed, ${statusCounts.in_progress || 0} active`}
        />

        <StatCard
          title="Kilometres Today"
          value={formatDistance(metrics.km_today)}
          icon={Compass}
          color="blue"
          subtext="Completed billable distance"
        />
        <StatCard
          title="Fare Collected Today"
          value={formatCurrency(metrics.fare_today)}
          icon={DollarSign}
          color="emerald"
          subtext="Revenue from completed trips"
        />
        <StatCard
          title="Monthly Distance"
          value={formatDistance(metrics.monthly_km)}
          icon={TrendingUp}
          color="amber"
          subtext="Month-to-date total mileage"
        />
        <StatCard
          title="Monthly Fare"
          value={formatCurrency(metrics.monthly_fare)}
          icon={DollarSign}
          color="indigo"
          subtext="Month-to-date total fleet revenue"
        />
      </div>

      {/* Trip Status Breakdown Strip */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 card-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Today's Trip Pipeline:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-1.5 border border-sky-100">
              <span className="text-xs font-semibold text-sky-800">Pending Assignment:</span>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-sky-900 shadow-xs">
                {statusCounts.pending || 0}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-1.5 border border-blue-100">
              <span className="text-xs font-semibold text-blue-800">Assigned:</span>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-blue-900 shadow-xs">
                {statusCounts.assigned || 0}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 border border-amber-100">
              <span className="text-xs font-semibold text-amber-800">In Progress:</span>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-amber-900 shadow-xs">
                {statusCounts.in_progress || 0}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 border border-emerald-100">
              <span className="text-xs font-semibold text-emerald-800">Completed:</span>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-emerald-900 shadow-xs">
                {statusCounts.completed || 0}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 border border-rose-100">
              <span className="text-xs font-semibold text-rose-800">Cancelled:</span>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-rose-900 shadow-xs">
                {statusCounts.cancelled || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Analytics Charts: Daily Distance & Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distance Covered Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7-Day Distance Covered Trend</h3>
              <p className="text-xs text-slate-500">Completed trip kilometres per day</p>
            </div>
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              Kilometres (km)
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.daily_trends || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="distGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value) => [`${value} km`, 'Distance']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="distance_km" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#distGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fare Collection Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7-Day Fare Revenue Trend</h3>
              <p className="text-xs text-slate-500">Total billable revenue collected</p>
            </div>
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
              Revenue (INR)
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.daily_trends || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Fare Revenue']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="fare" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Trips Awaiting Work Allocation Section */}
      {unassigned_trips.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6 card-shadow">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 font-bold">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {unassigned_trips.length} Trips Awaiting Work Allocation
                </h3>
                <p className="text-xs text-slate-600">
                  Ready to be distributed fairly among available drivers using target mileage balancing
                </p>
              </div>
            </div>
            <Link
              to="/admin/allocation"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 transition-colors"
            >
              <span>Distribute Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-amber-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-amber-100/50 text-slate-700 uppercase font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Trip Code</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Pickup Address</th>
                  <th className="py-2.5 px-3">Drop Address</th>
                  <th className="py-2.5 px-3">Schedule</th>
                  <th className="py-2.5 px-3 text-right">Distance</th>
                  <th className="py-2.5 px-3 text-right">Est. Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100">
                {unassigned_trips.map((t) => (
                  <tr key={t.id} className="hover:bg-amber-50/40">
                    <td className="py-2.5 px-3 font-bold text-blue-900">{t.trip_code}</td>
                    <td className="py-2.5 px-3 text-slate-800 font-medium">{t.customer_name}</td>
                    <td className="py-2.5 px-3 text-slate-600 truncate max-w-[150px]">{t.pickup_address}</td>
                    <td className="py-2.5 px-3 text-slate-600 truncate max-w-[150px]">{t.drop_address}</td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {formatTime(t.start_time)} - {formatTime(t.end_time)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                      {formatDistance(t.distance_km)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                      {formatCurrency(t.final_fare)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Driver-wise Performance Leaderboard Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Driver Workload & Performance Leaderboard</h3>
            <p className="text-xs text-slate-500">Live aggregated distance, completed trips, and fare earnings</p>
          </div>
          <Link
            to="/admin/drivers"
            className="text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1"
          >
            <span>Manage All Drivers</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Driver</th>
                <th className="py-3 px-3">Taxi Reg No</th>
                <th className="py-3 px-3">Vehicle</th>
                <th className="py-3 px-3 text-center">Completed Trips</th>
                <th className="py-3 px-3 text-right">Total Distance</th>
                <th className="py-3 px-3 text-right">Total Revenue</th>
                <th className="py-3 px-3 text-right">Avg Fare/Trip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {driver_performance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400">
                    No completed trips recorded yet.
                  </td>
                </tr>
              ) : (
                driver_performance.map((d) => (
                  <tr key={d.driver_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{d.full_name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{d.driver_code}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{d.taxi_reg_number}</td>
                    <td className="py-3 px-3 text-slate-600">{d.vehicle_type}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-800">
                        {d.completed_trips}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {formatDistance(d.total_distance_km)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {formatCurrency(d.total_fare)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600">
                      {formatCurrency(d.avg_fare_per_trip)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Trips Table with Search and Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Fleet Trips</h3>
            <p className="text-xs text-slate-500">Latest dispatched, in-progress, and completed rides</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search trip code, rider, taxi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>
            <Link
              to="/admin/trips"
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
            >
              View All Trips
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Trip ID</th>
                <th className="py-3 px-3">Date & Time</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Assigned Driver</th>
                <th className="py-3 px-3">Taxi Reg</th>
                <th className="py-3 px-3">Route</th>
                <th className="py-3 px-3 text-right">Distance</th>
                <th className="py-3 px-3 text-right">Fare</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecentTrips.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-6 text-center text-slate-400">
                    No matching recent trips found.
                  </td>
                </tr>
              ) : (
                filteredRecentTrips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 font-bold text-blue-900">{t.trip_code}</td>
                    <td className="py-3 px-3 text-slate-600">
                      <div>{formatDate(t.trip_date)}</div>
                      <div className="text-[10px] text-slate-400">{formatTime(t.start_time)}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">{t.customer_name}</td>
                    <td className="py-3 px-3">
                      {t.driver_name ? (
                        <div>
                          <div className="font-semibold text-slate-900">{t.driver_name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{t.driver_code}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{t.taxi_reg_number}</td>
                    <td className="py-3 px-3 max-w-[200px]">
                      <div className="truncate text-slate-800 font-medium" title={t.pickup_address}>
                        From: {t.pickup_address}
                      </div>
                      <div className="truncate text-slate-500" title={t.drop_address}>
                        To: {t.drop_address}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-900">
                      {formatDistance(t.actual_distance_km || t.distance_km)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {formatCurrency(t.final_fare)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge status={t.trip_status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
