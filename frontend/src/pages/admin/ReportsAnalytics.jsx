import React, { useEffect, useState } from 'react';
import { reportsApi, driversApi } from '../../api/client';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDistance, formatDate, formatTime } from '../../utils/formatters';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  Users,
  Car,
  DollarSign,
  TrendingUp,
  RotateCw,
  AlertTriangle,
  FileSpreadsheet,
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
} from 'recharts';

const ReportsAnalytics = () => {
  const [activeTab, setActiveTab] = useState('driver_performance'); // 'driver_performance', 'daily', 'monthly', 'cancelled'
  const [driverReports, setDriverReports] = useState([]);
  const [dailyReport, setDailyReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [cancelledReport, setCancelledReport] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchActiveReport = async () => {
    try {
      setLoading(true);
      if (activeTab === 'driver_performance') {
        const res = await reportsApi.getDrivers({ start_date: startDate, end_date: endDate });
        setDriverReports(res.data.driver_performance || []);
      } else if (activeTab === 'daily') {
        const res = await reportsApi.getDaily({ date: selectedDate });
        setDailyReport(res.data);
      } else if (activeTab === 'monthly') {
        const now = new Date();
        const res = await reportsApi.getMonthly({ year: now.getFullYear(), month: now.getMonth() + 1 });
        setMonthlyReport(res.data);
      } else if (activeTab === 'cancelled') {
        const res = await reportsApi.getCancelled({ start_date: startDate, end_date: endDate });
        setCancelledReport(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveReport();
  }, [activeTab, startDate, endDate, selectedDate]);

  const handleDownloadCsv = (type) => {
    const url = reportsApi.getExportUrl(type, startDate, endDate);
    const token = localStorage.getItem('taxitrack_token');
    
    // Download via link with bearer token query or direct window fetch
    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.blob())
      .then((blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `taxitrack_${type}_report_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch((e) => alert('Failed to download CSV export'));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports & Fleet Analytics</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Comprehensive audit reports, driver mileage statistics, revenue analysis, and spreadsheet exports
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleDownloadCsv(activeTab === 'driver_performance' ? 'drivers' : 'trips')}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-slate-800 transition-all"
          >
            <Printer className="h-4 w-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold print:hidden">
        <button
          onClick={() => setActiveTab('driver_performance')}
          className={`pb-3 transition-colors ${
            activeTab === 'driver_performance'
              ? 'border-b-2 border-blue-900 text-blue-900'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Driver-Wise Performance
        </button>
        <button
          onClick={() => setActiveTab('daily')}
          className={`pb-3 transition-colors ${
            activeTab === 'daily'
              ? 'border-b-2 border-blue-900 text-blue-900'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Daily Audit Report
        </button>
        <button
          onClick={() => setActiveTab('monthly')}
          className={`pb-3 transition-colors ${
            activeTab === 'monthly'
              ? 'border-b-2 border-blue-900 text-blue-900'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Monthly Summary
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`pb-3 transition-colors ${
            activeTab === 'cancelled'
              ? 'border-b-2 border-blue-900 text-blue-900'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Cancelled Trips Audit
        </button>
      </div>

      {/* Driver-Wise Performance Tab */}
      {activeTab === 'driver_performance' && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Driver Distance & Revenue Report</h3>
              <p className="text-xs text-slate-500">Summary of billable completed mileage and total fares per driver</p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3">Driver ID</th>
                  <th className="py-3 px-3">Driver Name</th>
                  <th className="py-3 px-3">Taxi Reg No</th>
                  <th className="py-3 px-3">Vehicle</th>
                  <th className="py-3 px-3 text-center">Completed Trips</th>
                  <th className="py-3 px-3 text-right">Total Distance (km)</th>
                  <th className="py-3 px-3 text-right">Total Fare (INR)</th>
                  <th className="py-3 px-3 text-right">Avg Fare/Trip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {driverReports.map((row) => (
                  <tr key={row.driver_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-blue-900">{row.driver_code}</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{row.full_name}</td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{row.taxi_reg_number}</td>
                    <td className="py-3 px-3 text-slate-600">{row.vehicle_type}</td>
                    <td className="py-3 px-3 text-center font-bold text-blue-900">{row.completed_trips}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">{formatDistance(row.total_distance_km)}</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">{formatCurrency(row.total_fare)}</td>
                    <td className="py-3 px-3 text-right text-slate-600">{formatCurrency(row.avg_fare_per_trip)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Daily Audit Report Tab */}
      {activeTab === 'daily' && dailyReport && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Daily Operations Audit for {formatDate(dailyReport.date)}
              </h3>
              <p className="text-xs text-slate-500">Official fleet logs, distance totals, and ride reconciliation</p>
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs print:hidden"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-bold text-slate-500 uppercase">Total Scheduled</span>
              <p className="text-2xl font-black text-slate-900 mt-1">{dailyReport.total_trips}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <span className="text-xs font-bold text-emerald-700 uppercase">Completed Rides</span>
              <p className="text-2xl font-black text-emerald-950 mt-1">{dailyReport.completed_trips}</p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <span className="text-xs font-bold text-blue-700 uppercase">Total Distance</span>
              <p className="text-2xl font-black text-blue-950 mt-1">{formatDistance(dailyReport.total_distance_km)}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <span className="text-xs font-bold text-emerald-700 uppercase">Total Revenue</span>
              <p className="text-2xl font-black text-emerald-950 mt-1">{formatCurrency(dailyReport.total_fare)}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3">Trip ID</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Driver</th>
                  <th className="py-3 px-3">Taxi Reg</th>
                  <th className="py-3 px-3">Route</th>
                  <th className="py-3 px-3 text-right">Distance</th>
                  <th className="py-3 px-3 text-right">Fare</th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dailyReport.trips?.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-blue-900">{t.trip_code}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{t.customer_name}</td>
                    <td className="py-3 px-3 text-slate-700">{t.driver_name || 'Unassigned'}</td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{t.taxi_reg_number}</td>
                    <td className="py-3 px-3 text-slate-600 truncate max-w-[200px]">{t.pickup_address} → {t.drop_address}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">{formatDistance(t.actual_distance_km || t.distance_km)}</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">{formatCurrency(t.final_fare)}</td>
                    <td className="py-3 px-3 text-center"><Badge status={t.trip_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Monthly Summary Tab with Chart */}
      {activeTab === 'monthly' && monthlyReport && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Monthly Operations Breakdown ({monthlyReport.month}/{monthlyReport.year})
            </h3>
            <p className="text-xs text-slate-500">Day-by-day fleet mileage and cumulative revenue analysis</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-bold text-slate-500 uppercase">Monthly Rides</span>
              <p className="text-2xl font-black text-slate-900 mt-1">{monthlyReport.total_trips}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <span className="text-xs font-bold text-emerald-700 uppercase">Completed Rides</span>
              <p className="text-2xl font-black text-emerald-950 mt-1">{monthlyReport.completed_trips}</p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <span className="text-xs font-bold text-blue-700 uppercase">Monthly Distance</span>
              <p className="text-2xl font-black text-blue-950 mt-1">{formatDistance(monthlyReport.total_distance_km)}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <span className="text-xs font-bold text-emerald-700 uppercase">Monthly Revenue</span>
              <p className="text-2xl font-black text-emerald-950 mt-1">{formatCurrency(monthlyReport.total_fare)}</p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyReport.daily_series || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="monthDistGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value, name) => [name === 'fare' ? formatCurrency(value) : `${value} km`, name === 'fare' ? 'Fare Revenue' : 'Distance']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Area type="monotone" dataKey="distance_km" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#monthDistGrad)" name="Distance" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Cancelled Trips Audit Tab */}
      {activeTab === 'cancelled' && cancelledReport && (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 card-shadow space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Cancelled Trips Audit Log</h3>
              <p className="text-xs text-slate-500">
                Cancelled trips are excluded from completed distance and fare statistics
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2 text-right">
              <span className="text-[10px] font-bold text-rose-700 uppercase block">Estimated Revenue Lost</span>
              <span className="text-lg font-black text-rose-950">{formatCurrency(cancelledReport.estimated_lost_revenue)}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-rose-50/60 text-slate-700 uppercase font-semibold border-b border-rose-100">
                <tr>
                  <th className="py-3 px-3">Trip ID</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Driver</th>
                  <th className="py-3 px-3">Taxi Reg</th>
                  <th className="py-3 px-3">Cancellation Notes</th>
                  <th className="py-3 px-3 text-right">Potential Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {cancelledReport.cancelled_trips?.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      No cancelled trips on record.
                    </td>
                  </tr>
                ) : (
                  cancelledReport.cancelled_trips?.map((t) => (
                    <tr key={t.id} className="hover:bg-rose-50/40 transition-colors">
                      <td className="py-3 px-3 font-bold text-blue-900">{t.trip_code}</td>
                      <td className="py-3 px-3 text-slate-600">{formatDate(t.trip_date)}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{t.customer_name}</td>
                      <td className="py-3 px-3 text-slate-700">{t.driver_name || 'Unassigned'}</td>
                      <td className="py-3 px-3 font-semibold text-slate-700">{t.taxi_reg_number}</td>
                      <td className="py-3 px-3 text-rose-700 max-w-[200px] truncate">{t.notes || 'Cancelled'}</td>
                      <td className="py-3 px-3 text-right font-bold text-slate-600">{formatCurrency(t.final_fare)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsAnalytics;
