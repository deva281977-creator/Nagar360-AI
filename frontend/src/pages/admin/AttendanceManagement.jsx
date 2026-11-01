import React, { useEffect, useState } from 'react';
import { attendanceApi, driversApi } from '../../api/client';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import { formatDate, formatTime } from '../../utils/formatters';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Coffee,
  PlusCircle,
  Search,
  Filter,
  Calendar,
  RotateCw,
  Edit2,
} from 'lucide-react';

const AttendanceManagement = () => {
  const [attendanceList, setAttendanceList] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('');
  const [alert, setAlert] = useState(null);

  // Mark/Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({
    driver_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Present',
    check_in_time: '08:30',
    check_out_time: '18:00',
    notes: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (targetDate) params.date = targetDate;
      if (statusFilter) params.status = statusFilter;

      const [attRes, drvRes, sumRes] = await Promise.all([
        attendanceApi.getAll(params),
        driversApi.getAll(),
        attendanceApi.getSummary(),
      ]);

      setAttendanceList(attRes.data.attendance || []);
      setDrivers(drvRes.data.drivers || []);
      setSummary(sumRes.data);
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to load attendance records' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [targetDate, statusFilter]);

  const handleOpenMarkModal = (driver = null) => {
    setModalForm({
      driver_id: driver ? driver.id : (drivers[0]?.id || ''),
      date: targetDate,
      status: 'Present',
      check_in_time: '08:30',
      check_out_time: '18:00',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    try {
      await attendanceApi.record(modalForm);
      setAlert({ type: 'success', message: 'Attendance recorded successfully' });
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to record attendance',
      });
    }
  };

  const handleQuickStatus = async (driverId, newStatus) => {
    try {
      await attendanceApi.record({
        driver_id: driverId,
        date: targetDate,
        status: newStatus,
        check_in_time: newStatus !== 'Absent' ? '08:30' : null,
        notes: `Quick mark ${newStatus}`,
      });
      setAlert({ type: 'success', message: `Marked as ${newStatus}` });
      fetchData();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to update attendance' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Attendance Management</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Log driver daily roll call, check-in times, and regulate dispatch eligibility
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenMarkModal()}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800 transition-all"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Record Attendance</span>
          </button>
        </div>
      </div>

      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      {/* Monthly Summary Cards Strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Present Shifts</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-emerald-950">{summary.present}</div>
            <p className="text-[11px] text-emerald-700/80 mt-0.5">Eligible for full dispatch</p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase">
              <Clock className="h-4 w-4 text-amber-600" />
              <span>Half Day Shifts</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-amber-950">{summary.half_day}</div>
            <p className="text-[11px] text-amber-700/80 mt-0.5">Reduced workload target</p>
          </div>

          <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800 uppercase">
              <XCircle className="h-4 w-4 text-rose-600" />
              <span>Absent Shifts</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-rose-950">{summary.absent}</div>
            <p className="text-[11px] text-rose-700/80 mt-0.5">Excluded from allocation</p>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 card-shadow">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-800 uppercase">
              <Coffee className="h-4 w-4 text-purple-600" />
              <span>Approved Leave</span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-purple-950">{summary.leave}</div>
            <p className="text-[11px] text-purple-700/80 mt-0.5">Authorized personal leave</p>
          </div>
        </div>
      )}

      {/* Date and Filter Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 card-shadow">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Date:</span>
            </div>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Status:</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-hidden"
            >
              <option value="">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Half Day">Half Day</option>
              <option value="Absent">Absent</option>
              <option value="Leave">Leave</option>
            </select>

            <button
              onClick={fetchData}
              title="Refresh"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Driver Info</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Check-In Time</th>
                <th className="py-3 px-3">Check-Out Time</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-3 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    <RotateCw className="h-5 w-5 animate-spin mx-auto text-blue-600 mb-2" />
                    <span>Loading attendance records...</span>
                  </td>
                </tr>
              ) : attendanceList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No attendance records logged for {formatDate(targetDate)}.
                  </td>
                </tr>
              ) : (
                attendanceList.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{rec.driver_name}</div>
                      <div className="text-[10px] text-blue-700 font-mono font-bold">{rec.driver_code}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700">{formatDate(rec.date)}</td>
                    <td className="py-3 px-3 text-center">
                      <Badge status={rec.status} />
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {formatTime(rec.check_in_time)}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {formatTime(rec.check_out_time)}
                    </td>
                    <td className="py-3 px-3 text-slate-500 max-w-[200px] truncate">
                      {rec.notes || '—'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(rec.driver_id, 'Present')}
                          title="Mark Present"
                          className="rounded-lg px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[10px]"
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(rec.driver_id, 'Half Day')}
                          title="Mark Half Day"
                          className="rounded-lg px-2 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold text-[10px]"
                        >
                          Half Day
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(rec.driver_id, 'Absent')}
                          title="Mark Absent"
                          className="rounded-lg px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[10px]"
                        >
                          Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Attendance Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Driver Attendance"
      >
        <form onSubmit={handleSaveAttendance} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Driver *</label>
              <select
                required
                value={modalForm.driver_id}
                onChange={(e) => setModalForm({ ...modalForm, driver_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden bg-white"
              >
                <option value="">Select a driver</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} ({d.driver_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Date *</label>
              <input
                type="date"
                required
                value={modalForm.date}
                onChange={(e) => setModalForm({ ...modalForm, date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Attendance Status *</label>
              <select
                value={modalForm.status}
                onChange={(e) => setModalForm({ ...modalForm, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Present">Present</option>
                <option value="Half Day">Half Day</option>
                <option value="Absent">Absent</option>
                <option value="Leave">Leave</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Check-in Time</label>
              <input
                type="time"
                value={modalForm.check_in_time}
                onChange={(e) => setModalForm({ ...modalForm, check_in_time: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Check-out Time</label>
              <input
                type="time"
                value={modalForm.check_out_time}
                onChange={(e) => setModalForm({ ...modalForm, check_out_time: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Notes</label>
              <input
                type="text"
                value={modalForm.notes}
                onChange={(e) => setModalForm({ ...modalForm, notes: e.target.value })}
                placeholder="Optional notes"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-900 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              Save Attendance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AttendanceManagement;
