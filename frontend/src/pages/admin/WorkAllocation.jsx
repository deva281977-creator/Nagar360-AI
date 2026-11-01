import React, { useEffect, useState } from 'react';
import { allocationApi, tripsApi, driversApi } from '../../api/client';
import Badge from '../../components/common/Badge';
import Alert from '../../components/common/Alert';
import { formatCurrency, formatDistance, formatDate, formatTime } from '../../utils/formatters';
import {
  Scale,
  Users,
  Compass,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  RotateCw,
  Sparkles,
  Sliders,
  Car,
  Clock,
  Layers,
} from 'lucide-react';

const WorkAllocation = () => {
  const [unassignedTrips, setUnassignedTrips] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [selectedDriverIds, setSelectedDriverIds] = useState([]);
  const [metric, setMetric] = useState('distance'); // 'distance' or 'trip_count'
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);

  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);

  const [previewResult, setPreviewResult] = useState(null);
  const [alert, setAlert] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tripsRes, driversRes] = await Promise.all([
        tripsApi.getAll({ status: 'Pending Assignment', date: targetDate }),
        driversApi.getAll({ status: 'Available' }),
      ]);
      setUnassignedTrips(tripsRes.data.trips || []);
      const drvs = driversRes.data.drivers || [];
      setAvailableDrivers(drvs);
      setSelectedDriverIds(drvs.map((d) => d.id));
      setPreviewResult(null);
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to load allocation data' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [targetDate]);

  const handleToggleDriver = (driverId) => {
    if (selectedDriverIds.includes(driverId)) {
      setSelectedDriverIds(selectedDriverIds.filter((id) => id !== driverId));
    } else {
      setSelectedDriverIds([...selectedDriverIds, driverId]);
    }
  };

  const handleSelectAllDrivers = () => {
    if (selectedDriverIds.length === availableDrivers.length) {
      setSelectedDriverIds([]);
    } else {
      setSelectedDriverIds(availableDrivers.map((d) => d.id));
    }
  };

  const handleRunAlgorithm = async () => {
    if (unassignedTrips.length === 0) {
      setAlert({ type: 'info', message: 'No unassigned trips found for the selected date.' });
      return;
    }
    if (selectedDriverIds.length === 0) {
      setAlert({ type: 'error', message: 'Please select at least one available driver.' });
      return;
    }

    try {
      setPreviewLoading(true);
      const res = await allocationApi.preview({
        target_date: targetDate,
        driver_ids: selectedDriverIds,
        metric: metric,
      });
      setPreviewResult(res.data);
      if (res.data.unassignable_trips_count > 0) {
        setAlert({
          type: 'info',
          message: `${res.data.allocated_trips_count} trips assigned. ${res.data.unassignable_trips_count} trips unassignable due to schedule overlap conflicts.`,
        });
      } else {
        setAlert({
          type: 'success',
          message: `Work distribution calculated! Review the proposals and confirm below.`,
        });
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to calculate work distribution.',
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmAssignments = async () => {
    if (!previewResult || !previewResult.proposals || previewResult.proposals.length === 0) return;

    try {
      setApplyLoading(true);
      const res = await allocationApi.apply({
        proposals: previewResult.proposals,
      });
      setAlert({
        type: 'success',
        message: `Successfully confirmed and dispatched ${res.data.assigned_count} trips!`,
      });
      setPreviewResult(null);
      fetchData();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to commit assignments to database.' });
    } finally {
      setApplyLoading(false);
    }
  };

  const totalDistanceToAllocate = unassignedTrips.reduce(
    (acc, t) => acc + (Number(t.distance_km) || 0),
    0
  );

  const targetPerDriver =
    selectedDriverIds.length > 0
      ? (totalDistanceToAllocate / selectedDriverIds.length).toFixed(1)
      : 0;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Equal Work Distribution</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Fair fleet dispatch algorithm: balances mileage and trip count while eliminating schedule conflicts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-hidden"
          />
          <button
            onClick={fetchData}
            title="Refresh"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <RotateCw className="h-4 w-4" />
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

      {/* Algorithm Control Panel */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow space-y-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
              Target Distance Optimization Formula
            </span>
            <div className="mt-2 text-sm text-slate-700 font-medium leading-relaxed">
              <span className="font-mono bg-slate-100 px-2 py-0.5 rounded-md text-slate-900">
                Target Distance per Driver = Total Planned Distance ({totalDistanceToAllocate.toFixed(1)} km) ÷ Available Drivers ({selectedDriverIds.length}) = <strong>{targetPerDriver} km</strong>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Trips are allocated whole without splitting to minimise variance and maintain fair compensation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-xs">
              <span className="text-slate-500 font-semibold px-2">Balancing Criterion:</span>
              <button
                type="button"
                onClick={() => setMetric('distance')}
                className={`rounded-lg px-3 py-1 font-bold transition-all ${
                  metric === 'distance'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Planned Distance (km)
              </button>
              <button
                type="button"
                onClick={() => setMetric('trip_count')}
                className={`rounded-lg px-3 py-1 font-bold transition-all ${
                  metric === 'trip_count'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trip Count
              </button>
            </div>

            <button
              onClick={handleRunAlgorithm}
              disabled={previewLoading || unassignedTrips.length === 0}
              className="flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800 transition-all disabled:opacity-50"
            >
              {previewLoading ? (
                <>
                  <RotateCw className="h-4 w-4 animate-spin" />
                  <span>Calculating Balance...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>Preview Fair Distribution</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Driver Selection Grid */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Select Drivers to Include ({selectedDriverIds.length} of {availableDrivers.length} Selected)
            </span>
            <button
              type="button"
              onClick={handleSelectAllDrivers}
              className="text-xs font-bold text-blue-600 hover:text-blue-800"
            >
              {selectedDriverIds.length === availableDrivers.length ? 'Deselect All' : 'Select All Available'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {availableDrivers.map((drv) => {
              const isSelected = selectedDriverIds.includes(drv.id);
              return (
                <div
                  key={drv.id}
                  onClick={() => handleToggleDriver(drv.id)}
                  className={`cursor-pointer rounded-xl border p-3 transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/50 shadow-xs ring-1 ring-blue-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 truncate">{drv.full_name}</span>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="h-3.5 w-3.5 rounded text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-mono text-blue-700">{drv.driver_code}</span>
                    <span>{drv.taxi_reg_number}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Proposed Workload Balance Comparison Table */}
      {previewResult && (
        <div className="rounded-2xl border border-blue-200 bg-white p-6 card-shadow space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Workload Balance Comparison Table</h3>
              <p className="text-xs text-slate-500">
                Evaluation of planned workload equity across all participating fleet drivers
              </p>
            </div>
            <button
              onClick={handleConfirmAssignments}
              disabled={applyLoading || previewResult.proposals.length === 0}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition-all disabled:opacity-50"
            >
              <CheckCircle className="h-4 w-4" />
              <span>{applyLoading ? 'Committing...' : `Confirm & Commit ${previewResult.proposals.length} Assignments`}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3">Driver Name</th>
                  <th className="py-3 px-3">Taxi Reg No</th>
                  <th className="py-3 px-3 text-center">Newly Assigned Trips</th>
                  <th className="py-3 px-3 text-right">Newly Assigned km</th>
                  <th className="py-3 px-3 text-right">Prev Completed km</th>
                  <th className="py-3 px-3 text-right">Total Planned km</th>
                  <th className="py-3 px-3 text-right">Variance from Target</th>
                  <th className="py-3 px-3 text-center">Workload Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewResult.summary.map((row) => (
                  <tr key={row.driver_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{row.driver_name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{row.driver_code}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{row.taxi_reg_number}</td>
                    <td className="py-3 px-3 text-center font-bold text-blue-900">
                      {row.newly_assigned_trips}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {formatDistance(row.newly_assigned_km)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-500">
                      {formatDistance(row.completed_km)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-blue-900">
                      {formatDistance(row.total_planned_km)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {row.difference_from_target_km > 0 ? (
                        <span className="text-amber-600 font-bold">+{row.difference_from_target_km} km</span>
                      ) : (
                        <span className="text-emerald-600 font-bold">{row.difference_from_target_km} km</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          row.workload_balance === 'Balanced'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {row.workload_balance}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Assigned Proposals List */}
          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
              Proposed Trip-to-Driver Assignments ({previewResult.proposals.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {previewResult.proposals.map((p) => (
                <div key={p.trip_id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-blue-900">{p.trip_code}</span>
                    <span className="text-emerald-700">{formatDistance(p.distance_km)}</span>
                  </div>
                  <p className="text-slate-700 mt-1 font-medium truncate">
                    {p.pickup_address} → {p.drop_address}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-slate-500 pt-2 border-t border-slate-200/60">
                    <span>Time: {p.start_time} - {p.end_time}</span>
                    <span className="font-bold text-slate-800">
                      Assigned: {p.assigned_driver_name} ({p.taxi_reg_number})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Unassigned Trips Awaiting Allocation List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Unassigned Trips Queue</h3>
            <p className="text-xs text-slate-500">
              {unassignedTrips.length} rides pending work allocation on {formatDate(targetDate)}
            </p>
          </div>
        </div>

        {unassignedTrips.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-80" />
            <p className="text-sm font-semibold text-slate-700">All trips for this date are allocated!</p>
            <p className="text-xs text-slate-400 mt-1">Select a different date or schedule new rides to run allocation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3">Trip ID</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Pickup Address</th>
                  <th className="py-3 px-3">Drop Address</th>
                  <th className="py-3 px-3">Schedule</th>
                  <th className="py-3 px-3 text-right">Distance</th>
                  <th className="py-3 px-3 text-right">Estimated Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unassignedTrips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-blue-900">{t.trip_code}</td>
                    <td className="py-3 px-3 text-slate-800 font-medium">{t.customer_name}</td>
                    <td className="py-3 px-3 text-slate-600 max-w-[200px] truncate">{t.pickup_address}</td>
                    <td className="py-3 px-3 text-slate-600 max-w-[200px] truncate">{t.drop_address}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {formatTime(t.start_time)} - {formatTime(t.end_time)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {formatDistance(t.distance_km)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {formatCurrency(t.final_fare)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkAllocation;
