import React, { useEffect, useState } from 'react';
import { attendanceApi } from '../../api/client';
import Badge from '../../components/common/Badge';
import { formatDate, formatTime } from '../../utils/formatters';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Coffee,
  RotateCw,
} from 'lucide-react';

const DriverAttendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const [attRes, sumRes] = await Promise.all([
        attendanceApi.getAll(),
        attendanceApi.getSummary(),
      ]);
      setAttendance(attRes.data.attendance || []);
      setSummary(sumRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Attendance History</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Your recorded shift presence, check-in timestamps, and availability logs
        </p>
      </div>

      {/* Monthly Summary Cards Strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Present Shifts</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-emerald-950">{summary.present}</div>
            <p className="text-[11px] text-emerald-700/80 mt-0.5">Full duty shifts logged</p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase">
              <Clock className="h-4 w-4 text-amber-600" />
              <span>Half Day Shifts</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-amber-950">{summary.half_day}</div>
            <p className="text-[11px] text-amber-700/80 mt-0.5">Partial duty shifts</p>
          </div>

          <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800 uppercase">
              <XCircle className="h-4 w-4 text-rose-600" />
              <span>Absent Shifts</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-rose-950">{summary.absent}</div>
            <p className="text-[11px] text-rose-700/80 mt-0.5">Off duty</p>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-800 uppercase">
              <Coffee className="h-4 w-4 text-purple-600" />
              <span>Approved Leave</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-purple-950">{summary.leave}</div>
            <p className="text-[11px] text-purple-700/80 mt-0.5">Personal leave</p>
          </div>
        </div>
      )}

      {/* Attendance Log Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Check-In</th>
                <th className="py-3 px-3">Check-Out</th>
                <th className="py-3 px-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    <RotateCw className="h-5 w-5 animate-spin mx-auto text-blue-600 mb-2" />
                    <span>Loading attendance records...</span>
                  </td>
                </tr>
              ) : attendance.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No attendance records found for your driver profile.
                  </td>
                </tr>
              ) : (
                attendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-900">{formatDate(rec.date)}</td>
                    <td className="py-3 px-3 text-center">
                      <Badge status={rec.status} />
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-800">{formatTime(rec.check_in_time)}</td>
                    <td className="py-3 px-3 font-bold text-slate-800">{formatTime(rec.check_out_time)}</td>
                    <td className="py-3 px-3 text-slate-500">{rec.notes || '—'}</td>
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

export default DriverAttendance;
