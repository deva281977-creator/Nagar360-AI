import React, { useEffect, useState } from 'react';
import { tripsApi, driversApi, routingApi, fareSettingsApi } from '../../api/client';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import RouteMap from '../../components/map/RouteMap';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Alert from '../../components/common/Alert';
import { formatCurrency, formatDistance, formatDate, formatTime } from '../../utils/formatters';
import {
  Car,
  PlusCircle,
  Search,
  Filter,
  MapPin,
  Calendar,
  Clock,
  Compass,
  CheckCircle,
  Play,
  XCircle,
  UserCheck,
  RotateCw,
  Eye,
  Info,
} from 'lucide-react';

const TripManagement = () => {
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [alert, setAlert] = useState(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState(null);

  // Create form state
  const [newTrip, setNewTrip] = useState({
    customer_name: '',
    customer_phone: '',
    trip_date: new Date().toISOString().split('T')[0],
    start_time: '10:00',
    end_time: '11:00',
    pickup_address: '',
    drop_address: '',
    pickup_lat: 28.6315,
    pickup_lng: 77.2167,
    drop_lat: 28.5562,
    drop_lng: 77.1000,
    distance_km: 18.5,
    distance_source: 'manual',
    driver_id: '',
    taxi_reg_number: '',
    notes: '',
  });

  // Complete form state
  const [completionData, setCompletionData] = useState({
    actual_distance_km: 0,
    waiting_minutes: 0,
    toll_charges: 0,
    additional_fees: 0,
    discount: 0,
    payment_status: 'Paid',
    notes: '',
  });

  // Cancel form state
  const [cancelReason, setCancelReason] = useState('');

  // Estimated fare preview in modal
  const [farePreview, setFarePreview] = useState(null);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (dateFilter) params.date = dateFilter;
      if (searchTerm) params.search = searchTerm;
      const res = await tripsApi.getAll(params);
      setTrips(res.data.trips || []);
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to load trips' });
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const res = await driversApi.getAll({ status: 'Available' });
      setDrivers(res.data.drivers || []);
    } catch {}
  };

  useEffect(() => {
    fetchTrips();
    fetchDrivers();
  }, [statusFilter, dateFilter]);

  // Recalculate fare preview whenever distance changes
  const updateFarePreview = async (distance) => {
    try {
      const res = await fareSettingsApi.calculate({ distance_km: Number(distance) || 0 });
      setFarePreview(res.data);
    } catch {}
  };

  useEffect(() => {
    if (isCreateModalOpen) {
      updateFarePreview(newTrip.distance_km);
    }
  }, [newTrip.distance_km, isCreateModalOpen]);

  // Routing API calculation
  const handleCalculateRoute = async () => {
    if (newTrip.pickup_lat && newTrip.pickup_lng && newTrip.drop_lat && newTrip.drop_lng) {
      try {
        const res = await routingApi.calculateRoute({
          pickup: [Number(newTrip.pickup_lat), Number(newTrip.pickup_lng)],
          drop: [Number(newTrip.drop_lat), Number(newTrip.drop_lng)],
        });
        if (res.data?.distance_km) {
          setNewTrip((prev) => ({
            ...prev,
            distance_km: res.data.distance_km,
            distance_source: res.data.source || 'routing_api',
          }));
          setAlert({
            type: 'success',
            message: `Route calculated via ${res.data.provider || 'Routing API'}: ${res.data.distance_km} km`,
          });
        }
      } catch (err) {
        setAlert({
          type: 'info',
          message: 'Routing service unavailable. You may enter distance manually.',
        });
      }
    }
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    try {
      await tripsApi.create(newTrip);
      setAlert({ type: 'success', message: 'Trip successfully created and scheduled' });
      setIsCreateModalOpen(false);
      fetchTrips();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to create trip',
      });
    }
  };

  const handleStartTrip = async (tripId) => {
    try {
      await tripsApi.start(tripId);
      setAlert({ type: 'success', message: 'Trip status updated to In Progress' });
      fetchTrips();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to start trip' });
    }
  };

  const handleOpenComplete = (trip) => {
    setSelectedTrip(trip);
    setCompletionData({
      actual_distance_km: trip.distance_km,
      waiting_minutes: 0,
      toll_charges: trip.toll_charges || 0,
      additional_fees: trip.additional_fees || 0,
      discount: trip.discount || 0,
      payment_status: 'Paid',
      notes: '',
    });
    setIsCompleteModalOpen(true);
  };

  const handleSaveComplete = async (e) => {
    e.preventDefault();
    try {
      await tripsApi.complete(selectedTrip.id, completionData);
      setAlert({
        type: 'success',
        message: 'Trip completed! Fare snapshot permanently recorded.',
      });
      setIsCompleteModalOpen(false);
      fetchTrips();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to complete trip' });
    }
  };

  const handleOpenCancel = (trip) => {
    setSelectedTrip(trip);
    setCancelReason('');
    setIsCancelModalOpen(true);
  };

  const handleSaveCancel = async (e) => {
    e.preventDefault();
    try {
      await tripsApi.cancel(selectedTrip.id, { reason: cancelReason });
      setAlert({ type: 'success', message: 'Trip has been cancelled.' });
      setIsCancelModalOpen(false);
      fetchTrips();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to cancel trip' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Create Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Trip Management</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Create, schedule, track routes, verify overlaps, and manage trip life cycles
          </p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800 transition-all"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Create New Trip</span>
        </button>
      </div>

      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 card-shadow">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search code, customer, pickup, taxi..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 bg-white focus:border-blue-600 focus:outline-hidden"
            >
              <option value="">All Statuses</option>
              <option value="Pending Assignment">Pending Assignment</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <button
              onClick={fetchTrips}
              title="Refresh"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Trips Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Trip ID</th>
                <th className="py-3 px-3">Date & Time</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Pickup & Drop</th>
                <th className="py-3 px-3">Assigned Driver</th>
                <th className="py-3 px-3">Taxi Reg</th>
                <th className="py-3 px-3 text-right">Distance</th>
                <th className="py-3 px-3 text-right">Fare</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    <RotateCw className="h-5 w-5 animate-spin mx-auto text-blue-600 mb-2" />
                    <span>Loading trips from database...</span>
                  </td>
                </tr>
              ) : trips.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No trips match the specified filters.
                  </td>
                </tr>
              ) : (
                trips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-blue-900">{t.trip_code}</td>
                    <td className="py-3 px-3 text-slate-600">
                      <div className="font-medium text-slate-800">{formatDate(t.trip_date)}</div>
                      <div className="text-[10px] text-slate-400">
                        {formatTime(t.start_time)} - {formatTime(t.end_time)}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{t.customer_name}</div>
                      {t.customer_phone && (
                        <div className="text-[10px] text-slate-400">{t.customer_phone}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 max-w-[200px]">
                      <div className="truncate text-slate-800 font-medium" title={t.pickup_address}>
                        {t.pickup_address}
                      </div>
                      <div className="truncate text-slate-400 text-[11px]" title={t.drop_address}>
                        → {t.drop_address}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      {t.driver_name ? (
                        <div>
                          <div className="font-semibold text-slate-900">{t.driver_name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{t.driver_code}</div>
                        </div>
                      ) : (
                        <span className="text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded-md text-[11px]">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{t.taxi_reg_number}</td>
                    <td className="py-3 px-3 text-right">
                      <div className="font-bold text-slate-900">
                        {formatDistance(t.actual_distance_km || t.distance_km)}
                      </div>
                      <div className="text-[10px] text-slate-400 uppercase">{t.distance_source}</div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="font-bold text-emerald-700">{formatCurrency(t.final_fare)}</div>
                      <div className="text-[10px] text-slate-400">{t.payment_status}</div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge status={t.trip_status} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTrip(t);
                            setIsDetailsModalOpen(true);
                          }}
                          title="View Details & Map"
                          className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {t.trip_status === 'Assigned' && (
                          <button
                            type="button"
                            onClick={() => handleStartTrip(t.id)}
                            title="Start Trip"
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                          >
                            <Play className="h-4 w-4" />
                          </button>
                        )}

                        {t.trip_status === 'In Progress' && (
                          <button
                            type="button"
                            onClick={() => handleOpenComplete(t)}
                            title="Complete Trip & Record Fare"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}

                        {['Pending Assignment', 'Assigned', 'In Progress'].includes(t.trip_status) && (
                          <button
                            type="button"
                            onClick={() => handleOpenCancel(t)}
                            title="Cancel Trip"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Trip Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Schedule New Taxi Trip"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreateTrip} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Customer Name *</label>
              <input
                type="text"
                required
                value={newTrip.customer_name}
                onChange={(e) => setNewTrip({ ...newTrip, customer_name: e.target.value })}
                placeholder="Rider name"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Customer Contact</label>
              <input
                type="text"
                value={newTrip.customer_phone}
                onChange={(e) => setNewTrip({ ...newTrip, customer_phone: e.target.value })}
                placeholder="+91 9876543210"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Trip Date *</label>
              <input
                type="date"
                required
                value={newTrip.trip_date}
                onChange={(e) => setNewTrip({ ...newTrip, trip_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700">Start Time *</label>
                <input
                  type="time"
                  required
                  value={newTrip.start_time}
                  onChange={(e) => setNewTrip({ ...newTrip, start_time: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700">End Time *</label>
                <input
                  type="time"
                  required
                  value={newTrip.end_time}
                  onChange={(e) => setNewTrip({ ...newTrip, end_time: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Pickup Address *</label>
              <input
                type="text"
                required
                value={newTrip.pickup_address}
                onChange={(e) => setNewTrip({ ...newTrip, pickup_address: e.target.value })}
                placeholder="Pickup street address or landmark"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Drop Address *</label>
              <input
                type="text"
                required
                value={newTrip.drop_address}
                onChange={(e) => setNewTrip({ ...newTrip, drop_address: e.target.value })}
                placeholder="Destination address or airport"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase text-slate-700">Distance (km) *</label>
                <button
                  type="button"
                  onClick={handleCalculateRoute}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-800"
                >
                  Estimate via Routing API
                </button>
              </div>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={newTrip.distance_km}
                onChange={(e) => setNewTrip({ ...newTrip, distance_km: e.target.value, distance_source: 'manual' })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Assign Driver (Optional)</label>
              <select
                value={newTrip.driver_id}
                onChange={(e) => {
                  const drvId = e.target.value;
                  const selected = drivers.find((d) => d.id === Number(drvId));
                  setNewTrip({
                    ...newTrip,
                    driver_id: drvId,
                    taxi_reg_number: selected ? selected.taxi_reg_number : '',
                  });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden bg-white"
              >
                <option value="">Leave Unassigned (Allocate later)</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} ({d.driver_code}) — {d.taxi_reg_number}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fare Rule Calculator Breakdown Box */}
          {farePreview && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-blue-900 mb-2">
                <span>Calculated Fare Breakdown ({farePreview.snapshot?.rule_name})</span>
                <span className="text-base font-extrabold text-blue-950">
                  {formatCurrency(farePreview.final_fare)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] text-blue-800">
                <div>Base Fare: {formatCurrency(farePreview.base_fare)}</div>
                <div>Per km Rate: ₹{farePreview.fare_rate}/km</div>
                <div>Distance Charge: {formatCurrency(farePreview.snapshot?.distance_charge)}</div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-900 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              Confirm and Schedule Trip
            </button>
          </div>
        </form>
      </Modal>

      {/* Trip Details & Route Map Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={`Trip Details: ${selectedTrip?.trip_code}`}
        maxWidth="max-w-3xl"
      >
        {selectedTrip && (
          <div className="space-y-4">
            <div className="h-64 w-full">
              <RouteMap
                pickupCoords={selectedTrip.pickup_lat ? [selectedTrip.pickup_lat, selectedTrip.pickup_lng] : null}
                dropCoords={selectedTrip.drop_lat ? [selectedTrip.drop_lat, selectedTrip.drop_lng] : null}
                pickupAddress={selectedTrip.pickup_address}
                dropAddress={selectedTrip.drop_address}
                height="250px"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Rider</span>
                <span className="font-bold text-slate-900">{selectedTrip.customer_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Driver</span>
                <span className="font-bold text-slate-900">{selectedTrip.driver_name || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Taxi Reg</span>
                <span className="font-bold text-slate-900">{selectedTrip.taxi_reg_number}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                <Badge status={selectedTrip.trip_status} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-bold text-slate-800 mb-1">Route & Schedule</p>
                <p className="text-slate-600"><strong>Pickup:</strong> {selectedTrip.pickup_address}</p>
                <p className="text-slate-600 mt-1"><strong>Drop:</strong> {selectedTrip.drop_address}</p>
                <p className="text-slate-500 mt-2">
                  {formatDate(selectedTrip.trip_date)} ({formatTime(selectedTrip.start_time)} - {formatTime(selectedTrip.end_time)})
                </p>
                <p className="text-slate-500 mt-1">Distance Source: {selectedTrip.distance_source}</p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-emerald-50/50">
                <p className="font-bold text-emerald-900 mb-1">Fare Breakdown</p>
                <div className="space-y-1 text-slate-700">
                  <div className="flex justify-between">
                    <span>Base Fare:</span>
                    <span>{formatCurrency(selectedTrip.base_fare)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Distance ({selectedTrip.actual_distance_km || selectedTrip.distance_km} km):</span>
                    <span>₹{selectedTrip.fare_rate}/km</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Waiting Charges:</span>
                    <span>{formatCurrency(selectedTrip.waiting_charges)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tolls & Additional:</span>
                    <span>{formatCurrency(Number(selectedTrip.toll_charges) + Number(selectedTrip.additional_fees))}</span>
                  </div>
                  <div className="flex justify-between border-t border-emerald-200 pt-1 font-bold text-emerald-950">
                    <span>Final Fare:</span>
                    <span>{formatCurrency(selectedTrip.final_fare)}</span>
                  </div>
                </div>
              </div>
            </div>

            {selectedTrip.notes && (
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200">
                <strong>Notes / Audit:</strong> {selectedTrip.notes}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Complete Trip Modal */}
      <Modal
        isOpen={isCompleteModalOpen}
        onClose={() => setIsCompleteModalOpen(false)}
        title={`Complete Trip: ${selectedTrip?.trip_code}`}
      >
        <form onSubmit={handleSaveComplete} className="space-y-4">
          <p className="text-xs text-slate-600">
            Record actual travelled distance, waiting times, and tolls. The backend will compute the final fare and permanently preserve the snapshot.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Actual Distance Travelled (km) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={completionData.actual_distance_km}
                onChange={(e) => setCompletionData({ ...completionData, actual_distance_km: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Waiting Minutes</label>
              <input
                type="number"
                min="0"
                value={completionData.waiting_minutes}
                onChange={(e) => setCompletionData({ ...completionData, waiting_minutes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Toll Charges (INR)</label>
              <input
                type="number"
                min="0"
                value={completionData.toll_charges}
                onChange={(e) => setCompletionData({ ...completionData, toll_charges: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Discount (INR)</label>
              <input
                type="number"
                min="0"
                value={completionData.discount}
                onChange={(e) => setCompletionData({ ...completionData, discount: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Payment Status</label>
              <select
                value={completionData.payment_status}
                onChange={(e) => setCompletionData({ ...completionData, payment_status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Completion Notes</label>
              <input
                type="text"
                value={completionData.notes}
                onChange={(e) => setCompletionData({ ...completionData, notes: e.target.value })}
                placeholder="e.g. Route diverted due to roadwork"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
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
              Finalize Trip & Save Fare
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Trip Modal */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title={`Cancel Trip: ${selectedTrip?.trip_code}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveCancel} className="space-y-4">
          <p className="text-xs text-slate-600">
            Please enter a reason for cancelling this trip. Cancelled trips are permanently logged and excluded from billable distance totals.
          </p>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700">Cancellation Reason *</label>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Passenger no-show, client requested cancellation"
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              Confirm Cancellation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TripManagement;
