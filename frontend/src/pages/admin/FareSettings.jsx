import React, { useEffect, useState } from 'react';
import { fareSettingsApi } from '../../api/client';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import { formatCurrency, formatDistance } from '../../utils/formatters';
import {
  Receipt,
  PlusCircle,
  CheckCircle,
  Sliders,
  Calculator,
  RotateCw,
  Sparkles,
  Info,
} from 'lucide-react';

const FareSettings = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  // New Rule Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formRule, setFormRule] = useState({
    name: '',
    rule_type: 'base_plus_km',
    base_fare: 50.0,
    rate_per_km: 15.0,
    min_fare: 80.0,
    waiting_charge_per_min: 2.0,
    toll_default: 0.0,
    is_active: false,
  });

  // Simulator Calculator State
  const [simDistance, setSimDistance] = useState(15.0);
  const [simWaiting, setSimWaiting] = useState(10);
  const [simToll, setSimToll] = useState(40.0);
  const [simDiscount, setSimDiscount] = useState(0.0);
  const [simResult, setSimResult] = useState(null);

  const fetchRules = async () => {
    try {
      setLoading(true);
      const res = await fareSettingsApi.getAll();
      setRules(res.data.fare_settings || []);
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to load fare settings' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleRunSimulation = async () => {
    try {
      const res = await fareSettingsApi.calculate({
        distance_km: Number(simDistance) || 0,
        waiting_minutes: Number(simWaiting) || 0,
        toll_charges: Number(simToll) || 0,
        discount: Number(simDiscount) || 0,
      });
      setSimResult(res.data);
    } catch (err) {
      setAlert({ type: 'error', message: 'Calculation failed' });
    }
  };

  useEffect(() => {
    handleRunSimulation();
  }, [simDistance, simWaiting, simToll, simDiscount, rules]);

  const handleActivateRule = async (ruleId) => {
    try {
      await fareSettingsApi.activate(ruleId);
      setAlert({ type: 'success', message: 'Fare rule activated as fleet default.' });
      fetchRules();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to activate fare rule' });
    }
  };

  const handleSaveNewRule = async (e) => {
    e.preventDefault();
    try {
      await fareSettingsApi.create(formRule);
      setAlert({ type: 'success', message: 'New company fare rule created' });
      setIsModalOpen(false);
      fetchRules();
    } catch (err) {
      setAlert({ type: 'error', message: 'Failed to create rule' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Fare Rules & Tariff Configuration</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Define fleet pricing formulas, base rates, waiting fees, and preview test fare calculations
          </p>
        </div>
        <button
          onClick={() => {
            setFormRule({
              name: '',
              rule_type: 'base_plus_km',
              base_fare: 50.0,
              rate_per_km: 15.0,
              min_fare: 80.0,
              waiting_charge_per_min: 2.0,
              toll_default: 0.0,
              is_active: false,
            });
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-800 transition-all"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add Custom Fare Rule</span>
        </button>
      </div>

      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      {/* Snapshot Integrity Notice */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 card-shadow">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-900 leading-relaxed">
            <span className="font-bold">Historical Snapshot Integrity:</span> Whenever a ride completes, TaxiTrack
            freezes an immutable JSON snapshot of the active fare rules into the database record. Updating or activating new
            pricing rates will apply only to new rides and will never alter historical financial records or audited revenue.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active & Available Fare Rules List (2 columns on lg) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Company Pricing Rules ({rules.length})
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-2xl border p-5 transition-all card-shadow ${
                  rule.is_active
                    ? 'border-emerald-300 bg-white ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">{rule.name}</h4>
                  {rule.is_active ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-500/20">
                      <CheckCircle className="h-3 w-3" /> Active Default
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleActivateRule(rule.id)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      Make Active
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Type</span>
                    <span className="font-semibold text-slate-800">
                      {rule.rule_type === 'base_plus_km' ? 'Base Fare + KM' : 'Pure Per KM'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Per KM Charge</span>
                    <span className="font-bold text-blue-900">₹{rule.rate_per_km}/km</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Base Fare</span>
                    <span className="font-semibold text-slate-800">₹{rule.base_fare}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Minimum Fare</span>
                    <span className="font-semibold text-slate-800">₹{rule.min_fare}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Waiting Charge</span>
                    <span className="font-semibold text-slate-800">₹{rule.waiting_charge_per_min}/min</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Default Toll</span>
                    <span className="font-semibold text-slate-800">₹{rule.toll_default}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Fare Simulator (1 column on lg) */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 card-shadow space-y-5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-900 font-bold">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Live Fare Simulator</h3>
              <p className="text-[11px] text-slate-500">Test pricing outcomes against current rule</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700">Distance (km)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={simDistance}
                onChange={(e) => setSimDistance(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700">Waiting Time (minutes)</label>
              <input
                type="number"
                min="0"
                value={simWaiting}
                onChange={(e) => setSimWaiting(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700">Toll Fees (INR)</label>
              <input
                type="number"
                min="0"
                value={simToll}
                onChange={(e) => setSimToll(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700">Discount (INR)</label>
              <input
                type="number"
                min="0"
                value={simDiscount}
                onChange={(e) => setSimDiscount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Breakdown Output */}
          {simResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-emerald-900">
                <span>Distance Charge:</span>
                <span className="font-bold">{formatCurrency(simResult.snapshot?.distance_charge)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-emerald-900">
                <span>Base Fare:</span>
                <span>{formatCurrency(simResult.base_fare)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-emerald-900">
                <span>Waiting Charges:</span>
                <span>{formatCurrency(simResult.waiting_charges)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-emerald-900">
                <span>Toll Charges:</span>
                <span>{formatCurrency(simResult.toll_charges)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-rose-700">
                <span>Discount Applied:</span>
                <span>-{formatCurrency(simResult.discount)}</span>
              </div>

              <div className="border-t border-emerald-200 pt-2 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-950 uppercase">Calculated Final Fare:</span>
                <span className="text-xl font-black text-emerald-950">
                  {formatCurrency(simResult.final_fare)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create New Fare Rule Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Company Fare Rule"
      >
        <form onSubmit={handleSaveNewRule} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-700">Rule Name *</label>
            <input
              type="text"
              required
              value={formRule.name}
              onChange={(e) => setFormRule({ ...formRule, name: e.target.value })}
              placeholder="e.g. Peak Hours Surge Tariff"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Rule Type</label>
              <select
                value={formRule.rule_type}
                onChange={(e) => setFormRule({ ...formRule, rule_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden bg-white"
              >
                <option value="base_plus_km">Base Fare + Per KM</option>
                <option value="per_km">Pure Fixed Per KM</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Rate Per KM (INR) *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={formRule.rate_per_km}
                onChange={(e) => setFormRule({ ...formRule, rate_per_km: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Base Fare (INR)</label>
              <input
                type="number"
                step="1"
                min="0"
                value={formRule.base_fare}
                onChange={(e) => setFormRule({ ...formRule, base_fare: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Minimum Fare (INR) *</label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={formRule.min_fare}
                onChange={(e) => setFormRule({ ...formRule, min_fare: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Waiting Fee / min (INR)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={formRule.waiting_charge_per_min}
                onChange={(e) => setFormRule({ ...formRule, waiting_charge_per_min: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">Default Toll Fee (INR)</label>
              <input
                type="number"
                step="1"
                min="0"
                value={formRule.toll_default}
                onChange={(e) => setFormRule({ ...formRule, toll_default: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="make_active"
              checked={formRule.is_active}
              onChange={(e) => setFormRule({ ...formRule, is_active: e.target.checked })}
              className="h-4 w-4 rounded text-blue-600"
            />
            <label htmlFor="make_active" className="text-xs font-semibold text-slate-700">
              Set this rule as company default active immediately
            </label>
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
              Save Fare Rule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FareSettings;
