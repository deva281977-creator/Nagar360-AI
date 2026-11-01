import React, { useState, useEffect } from 'react';
import {
  Building2,
  Clock,
  Mail,
  Phone,
  Edit2,
  CheckCircle2,
  Zap,
  Trash2,
  Droplets,
  Waves,
  Construction,
  TrafficCone,
  HeartPulse,
  Dog,
  Trees,
  ShieldAlert,
  GraduationCap,
} from 'lucide-react';
import { departmentsApi } from '../../api/client';
import { Modal } from '../../components/common/Modal';

export const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Edit modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [slaHours, setSlaHours] = useState(48);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [successToast, setSuccessToast] = useState('');

  const fetchDepts = async () => {
    setLoading(true);
    try {
      const res = await departmentsApi.getAll({ stats: true });
      setDepartments(res.data.departments || []);
    } catch (e) {
      console.error('Error fetching departments', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepts();
  }, []);

  const handleOpenEdit = (dept) => {
    setSelectedDept(dept);
    setSlaHours(dept.sla_hours || 48);
    setContactEmail(dept.contact_email || '');
    setContactPhone(dept.contact_phone || '');
    setDescription(dept.description || '');
    setEditModalOpen(true);
  };

  const handleSaveSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDept) return;
    setSaving(true);
    try {
      await departmentsApi.update(selectedDept.id, {
        sla_hours: parseInt(slaHours),
        contact_email: contactEmail,
        contact_phone: contactPhone,
        description: description,
      });
      setSuccessToast(`✓ Updated SLA & contacts for ${selectedDept.name}`);
      setEditModalOpen(false);
      fetchDepts();
    } catch (err) {
      console.error('Error updating department', err);
    } finally {
      setSaving(false);
    }
  };

  const departmentIcons = {
    ELEC: Zap,
    SANI: Trash2,
    WATR: Droplets,
    DRAN: Waves,
    ROAD: Construction,
    TRFF: TrafficCone,
    PUBH: HeartPulse,
    ANIM: Dog,
    PARK: Trees,
    TOWN: Building2,
    REV: ShieldAlert,
    EDUC: GraduationCap,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Departments & SLA
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure SLA hours and contacts across all 12 departments.
        </p>
      </div>

      {successToast && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between">
          <span>{successToast}</span>
          <button onClick={() => setSuccessToast('')} className="text-teal-600 hover:text-teal-900">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          Loading department parameters...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((d) => {
            const Icon = departmentIcons[d.code] || Building2;

            return (
              <div
                key={d.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                      {d.sla_hours}h SLA
                    </span>
                  </div>

                  <div className="mt-3">
                    <h3 className="font-bold text-sm text-slate-900">{d.name}</h3>
                    <div className="text-xs font-semibold text-teal-700">{d.name_ta}</div>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{d.description}</p>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs space-y-1 text-slate-600">
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <Phone className="w-3.5 h-3.5 text-teal-600" />
                      <span>{d.contact_phone || '044-25619200'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] truncate">
                      <Mail className="w-3.5 h-3.5 text-teal-600" />
                      <span className="truncate">{d.contact_email || 'dept@nagar360.gov.in'}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-medium">
                    {d.total_complaints || 0} Total • {d.officer_count || 0} Officers
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(d)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs"
                  >
                    <Edit2 className="w-3 h-3 text-teal-600" />
                    <span>Configure</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Department Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={`Configure Department: ${selectedDept?.name}`}
        maxWidth="max-w-md"
      >
        {selectedDept && (
          <form onSubmit={handleSaveSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Official Resolution SLA (Hours) *
              </label>
              <input
                type="number"
                required
                min="6"
                max="168"
                value={slaHours}
                onChange={(e) => setSlaHours(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono"
              />
              <span className="text-[11px] text-slate-400">Target hours before ticket turns overdue and escalates</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Public Escalation Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Direct Helpdesk Phone
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mandate & Scope Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-xs disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Department Configuration'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
