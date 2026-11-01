import React, { useEffect, useState } from 'react';
import { tripsApi } from '../../api/client';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import RouteMap from '../../components/map/RouteMap';
import Alert from '../../components/common/Alert';
import { formatCurrency, formatDistance, formatDate, formatTime } from '../../utils/formatters';
import {
  Navigation,
  Search,
  Filter,
  Calendar,
  Eye,
  RotateCw,
} from 'lucide-react';

const DriverTrips = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [alert, setAlert] = useState(null);

  const fetchMyTrips = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;
      const res = await tripsApi.getAll(params);
      setTrips(res.data.trips || []);
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to load trip history' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyTrips();
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Assigned Trips History</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Your personal ride ledger, schedules, pickup locations, and completed fares
          </p>
        </div>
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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search code, customer, pickup..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 bg-white focus:border-blue-600 focus:outline-hidden"
            >
              <option value="">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <button
              onClick={fetchMyTrips}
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
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Schedule</th>
                <th className="py-3 px-3">Passenger</th>
                <th className="py-3 px-3">Pickup & Drop</th>
                <th className="py-3 px-3 text-right">Distance</th>
                <th className="py-3 px-3 text-right">Fare Recorded</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    <RotateCw className="h-5 w-5 animate-spin mx-auto text-blue-600 mb-2" />
                    <span>Loading trips...</span>
                  </td>
                </tr>
              ) : trips.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No trips found in your account history.
                  </td>
                </tr>
              ) : (
                trips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-blue-900">{t.trip_code}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{formatDate(t.trip_date)}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {formatTime(t.start_time)} - {formatTime(t.end_time)}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{t.customer_name}</td>
                    <td className="py-3 px-3 max-w-[200px]">
                      <div className="truncate text-slate-800 font-medium">{t.pickup_address}</div>
                      <div className="truncate text-slate-400 text-[11px]">→ {t.drop_address}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {formatDistance(t.actual_distance_km || t.distance_km)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {formatCurrency(t.final_fare)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge status={t.trip_status} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTrip(t);
                          setIsModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Trip: ${selectedTrip?.trip_code}`}
        maxWidth="max-w-2xl"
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
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span>Rider:</span>
                <span className="font-bold text-slate-900">{selectedTrip.customer_name} ({selectedTrip.customer_phone || 'No phone'})</span>
              </div>
              <div className="flex justify-between">
                <span>Pickup:</span>
                <span className="text-slate-800">{selectedTrip.pickup_address}</span>
              </div>
              <div className="flex justify-between">
                <span>Drop:</span>
                <span className="text-slate-800">{selectedTrip.drop_address}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-emerald-800">
                <span>Recorded Fare:</span>
                <span>{formatCurrency(selectedTrip.final_fare)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DriverTrips;
