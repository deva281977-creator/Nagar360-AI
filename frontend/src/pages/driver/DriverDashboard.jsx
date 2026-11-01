import React, { useEffect, useState } from 'react';
import { dashboardApi, tripsApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import RouteMap from '../../components/map/RouteMap';
import Alert from '../../components/common/Alert';
import { formatCurrency, formatDistance, formatDate, formatTime } from '../../utils/formatters';
import {
  Car,
  Compass,
  DollarSign,
  Play,
  CheckCircle,
  CalendarCheck,
  MapPin,
  Clock,
  RotateCw,
  Navigation,
  Eye,
  AlertCircle,
} from 'lucide-react';

const DriverDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  // Modals
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);

  // Complete Form
  const [completionForm, setCompletionForm] = useState({
    actual_distance_km: 0,
    waiting_minutes: 0,
    toll_charges: 0,
    additional_fees: 0,
    discount: 0,
    payment_status: 'Paid',
    notes: '',
  });

  const fetchDriverData = async () => {
    try {
      setLoading(true);
      const res = await dashboardApi.getSummary();
      setDashboardData(res.data);
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to load driver dashboard' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverData();
  }, []);

  const handleStartTrip = async (tripId) => {
    try {
      await tripsApi.start(tripId);
      setAlert({ type: 'success', message: 'Trip started! Safe driving.' });
      fetchDriverData();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to start trip' });
    }
  };

  const handleOpenComplete = (trip) => {
    setSelectedTrip(trip);
    setCompletionForm({
      actual_distance_km: trip.distance_km,
      waiting_minutes: 0,
      toll_charges: trip.toll_charges || 0,
      additional_fees: 0,
      discount: 0,
      payment_status: 'Paid',
      notes: '',
    });
    setIsCompleteModalOpen(true);
  };

  const handleSaveComplete = async (e) => {
    e.preventDefault();
    try {
      await tripsApi.complete(selectedTrip.id, completionForm);
      setAlert({ type: 'success', message: 'Trip completed! Fare successfully recorded.' });
      setIsCompleteModalOpen(false);
      fetchDriverData();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to complete trip' });
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500 font-medium">
          <RotateCw className="h-6 w-6 animate-spin text-blue-600" />
          <span>Loading your driver cockpit...</span>
        </div>
      </div>
    );
  }

  const summary = dashboardData?.summary || {};
  const driverProfile = summary.driver || user?.driver_profile || {};
  const todayTrips = dashboardData?.today_trips || [];

  return (
    <div className="space-y-6">
      {/* Driver Identity Card */}
      <div className="rounded-3xl border border-blue-900 bg-gradient-to-r from-blue-950 via-slate-900 to-blue-900 p-6 text-white shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/30 border border-blue-400/30 text-amber-400 font-black text-xl shadow-inner">
              <Car className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight">{driverProfile.full_name}</h1>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
                  {driverProfile.status || 'Active'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-3">
                <span>Driver ID: <strong className="font-mono text-white">{driverProfile.driver_code}</strong></span>
                <span>Taxi: <strong className="text-white">{driverProfile.taxi_reg_number}</strong></span>
                <span>Vehicle: <strong className="text-white">{driverProfile.vehicle_type}</strong></span>
              </p>
            </div>
          </div>

          <button
            onClick={fetchDriverData}
            className="flex items-center gap-2 self-start sm:self-auto rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-bold transition-colors"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Refresh Cockpit</span>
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

      {/* Driver Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today's Distance"
          value={formatDistance(summary.today_completed_km)}
          icon={Compass}
          color="blue"
          subtext="Completed billable km today"
        />
        <StatCard
          title="Today's Recorded Fare"
          value={formatCurrency(summary.today_recorded_fare)}
          icon={DollarSign}
          color="emerald"
          subtext="Fare generated today"
        />
        <StatCard
          title="Monthly Distance"
          value={formatDistance(summary.monthly_completed_km)}
          icon={Compass}
          color="amber"
          subtext="Total kilometres this month"
        />
        <StatCard
          title="Monthly Recorded Fare"
          value={formatCurrency(summary.monthly_recorded_fare)}
          icon={DollarSign}
          color="indigo"
          subtext="Total revenue generated"
        />
      </div>

      {/* Today's Assigned Trips Queue */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Today's Assigned Trips</h3>
            <p className="text-xs text-slate-500">Your scheduled pickup and drop-off duties for today</p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-900 border border-blue-100">
            {todayTrips.length} Rides Assigned
          </span>
        </div>

        {todayTrips.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <CheckCircle className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No trips assigned for today yet.</p>
            <p className="text-xs text-slate-400 mt-1">Check back shortly after dispatch distributes workloads.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todayTrips.map((trip) => (
              <div
                key={trip.id}
                className="rounded-2xl border border-slate-200 p-5 hover:border-blue-300 transition-all card-shadow bg-white flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-sm text-blue-900">{trip.trip_code}</span>
                    <Badge status={trip.trip_status} />
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Pickup</span>
                        <span className="font-semibold text-slate-800">{trip.pickup_address}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <div className="h-2 w-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Drop</span>
                        <span className="font-semibold text-slate-800">{trip.drop_address}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-slate-600">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Rider</span>
                        <span className="font-bold text-slate-900">{trip.customer_name}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Schedule</span>
                        <span className="font-medium text-slate-800">
                          {formatTime(trip.start_time)} - {formatTime(trip.end_time)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Distance</span>
                        <span className="font-bold text-blue-900">
                          {formatDistance(trip.actual_distance_km || trip.distance_km)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Driver Action Buttons */}
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTrip(trip);
                      setIsMapModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5 text-blue-600" />
                    <span>View Route</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {trip.trip_status === 'Assigned' && (
                      <button
                        type="button"
                        onClick={() => handleStartTrip(trip.id)}
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Start Trip</span>
                      </button>
                    )}

                    {trip.trip_status === 'In Progress' && (
                      <button
                        type="button"
                        onClick={() => handleOpenComplete(trip)}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        <span>Complete Trip</span>
                      </button>
                    )}

                    {trip.trip_status === 'Completed' && (
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle className="h-4 w-4" /> Fare: {formatCurrency(trip.final_fare)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Route Map Modal */}
      <Modal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        title={`Trip Navigation: ${selectedTrip?.trip_code}`}
        maxWidth="max-w-2xl"
      >
        {selectedTrip && (
          <div className="space-y-4">
            <div className="h-72 w-full">
              <RouteMap
                pickupCoords={selectedTrip.pickup_lat ? [selectedTrip.pickup_lat, selectedTrip.pickup_lng] : null}
                dropCoords={selectedTrip.drop_lat ? [selectedTrip.drop_lat, selectedTrip.drop_lng] : null}
                pickupAddress={selectedTrip.pickup_address}
                dropAddress={selectedTrip.drop_address}
                height="280px"
              />
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs">
              <p><strong>Customer:</strong> {selectedTrip.customer_name} ({selectedTrip.customer_phone || 'No phone provided'})</p>
              <p className="mt-1"><strong>Pickup:</strong> {selectedTrip.pickup_address}</p>
              <p className="mt-1"><strong>Drop:</strong> {selectedTrip.drop_address}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Complete Trip Modal */}
      <Modal
        isOpen={isCompleteModalOpen}
        onClose={() => setIsCompleteModalOpen(false)}
        title={`Finalize Trip: ${selectedTrip?.trip_code}`}
      >
        <form onSubmit={handleSaveComplete} className="space-y-4">
          <p className="text-xs text-slate-600">
            Enter the odometer reading or actual distance travelled. The system will compute and save the final fare.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Actual Distance (km) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={completionForm.actual_distance_km}
                onChange={(e) => setCompletionForm({ ...completionForm, actual_distance_km: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Waiting Time (minutes)</label>
              <input
                type="number"
                min="0"
                value={completionForm.waiting_minutes}
                onChange={(e) => setCompletionForm({ ...completionForm, waiting_minutes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Tolls Paid (INR)</label>
              <input
                type="number"
                min="0"
                value={completionForm.toll_charges}
                onChange={(e) => setCompletionForm({ ...completionForm, toll_charges: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Payment Status</label>
              <select
                value={completionForm.payment_status}
                onChange={(e) => setCompletionForm({ ...completionForm, payment_status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Paid">Paid by Customer</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCompleteModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Submit & Complete Ride
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DriverDashboard;
