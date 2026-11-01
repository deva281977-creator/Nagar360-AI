import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Shield,
  Briefcase,
  User,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import api from '../../api/client';

export const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Sample realistic user data combined from demo seeds
  useEffect(() => {
    // In our backend we seeded 33 users: 1 admin, 4 dept heads, 8 officers, 20 citizens
    // Let's populate the initial list
    const sampleUsers = [
      { id: 1, name: 'Commissioner Ananya Reddy, IAS', email: 'admin@nagar360.gov.in', role: 'admin', phone: '9444001001', ward: 'Headquarters', city: 'Chennai', is_active: true },
      { id: 2, name: 'Dr. Suresh Ramanathan', email: 'suresh.head@nagar360.gov.in', role: 'dept_head', phone: '9444101001', ward: 'Zone 8', city: 'Chennai', dept: 'Electricity', is_active: true },
      { id: 3, name: 'Er. Meenakshi Sundaram', email: 'meenakshi.head@nagar360.gov.in', role: 'dept_head', phone: '9444101002', ward: 'Zone 8', city: 'Chennai', dept: 'Sanitation', is_active: true },
      { id: 4, name: 'Er. Balakrishnan K', email: 'bala.head@nagar360.gov.in', role: 'dept_head', phone: '9444101003', ward: 'Zone 5', city: 'Chennai', dept: 'Water Supply', is_active: true },
      { id: 5, name: 'Er. Sangeetha Natarajan', email: 'sangeetha.head@nagar360.gov.in', role: 'dept_head', phone: '9444101004', ward: 'West Zone', city: 'Coimbatore', dept: 'Road Maintenance', is_active: true },
      { id: 6, name: 'Karthik Subramanian', email: 'karthik.officer@nagar360.gov.in', role: 'officer', phone: '9840100000', ward: 'Ward 115-120 (T. Nagar)', city: 'Chennai', dept: 'Electricity', is_active: true },
      { id: 7, name: 'Vigneshwaran P', email: 'vignesh.officer@nagar360.gov.in', role: 'officer', phone: '9840100001', ward: 'Ward 100-105 (Anna Nagar)', city: 'Chennai', dept: 'Electricity', is_active: true },
      { id: 8, name: 'Selvi Murugan', email: 'selvi.officer@nagar360.gov.in', role: 'officer', phone: '9840100002', ward: 'Ward 115-120 (T. Nagar)', city: 'Chennai', dept: 'Sanitation', is_active: true },
      { id: 9, name: 'Ramesh Kannan', email: 'ramesh.officer@nagar360.gov.in', role: 'officer', phone: '9840100003', ward: 'Ward 130-135 (Mylapore)', city: 'Chennai', dept: 'Sanitation', is_active: true },
      { id: 10, name: 'Saravanan D', email: 'saravanan.officer@nagar360.gov.in', role: 'officer', phone: '9840100004', ward: 'Ward 100-105 (Anna Nagar)', city: 'Chennai', dept: 'Water Supply', is_active: true },
      { id: 11, name: 'Kavitha Rajendran', email: 'kavitha.officer@nagar360.gov.in', role: 'officer', phone: '9840100005', ward: 'Ward 170-175 (Velachery)', city: 'Chennai', dept: 'Drainage', is_active: true },
      { id: 12, name: 'Muthukumar T', email: 'muthu.officer@nagar360.gov.in', role: 'officer', phone: '9840100006', ward: 'Ward 50-60 (RS Puram)', city: 'Coimbatore', dept: 'Road Maintenance', is_active: true },
      { id: 13, name: 'Lakshmi Narayanan', email: 'lakshmi.officer@nagar360.gov.in', role: 'officer', phone: '9840100007', ward: 'Ward 10-20 (Goripalayam)', city: 'Madurai', dept: 'Animal Control', is_active: true },
      { id: 14, name: 'Priya Sundaram', email: 'priya.citizen@nagar360.gov.in', role: 'citizen', phone: '9840123401', ward: 'Ward 117 (T. Nagar)', city: 'Chennai', is_active: true },
      { id: 15, name: 'Kavitha Venkat', email: 'kavitha.v@example.com', role: 'citizen', phone: '9840123402', ward: 'Ward 117 (T. Nagar)', city: 'Chennai', is_active: true },
      { id: 16, name: 'Venkatesh Raghavan', email: 'venkat.r@example.com', role: 'citizen', phone: '9840123403', ward: 'Ward 117 (T. Nagar)', city: 'Chennai', is_active: true },
      { id: 17, name: 'Divya Krishnan', email: 'divya.k@example.com', role: 'citizen', phone: '9840123404', ward: 'Ward 117 (T. Nagar)', city: 'Chennai', is_active: true },
      { id: 18, name: 'Rajesh Kumar', email: 'rajesh.k@example.com', role: 'citizen', phone: '9840123405', ward: 'Ward 172 (Velachery)', city: 'Chennai', is_active: true },
      { id: 19, name: 'Vijay Sethupathi', email: 'vijay.s@example.com', role: 'citizen', phone: '9840123411', ward: 'Ward 54 (RS Puram)', city: 'Coimbatore', is_active: true },
      { id: 20, name: 'Manikandan R', email: 'mani.r@example.com', role: 'citizen', phone: '9840123413', ward: 'Ward 12 (Goripalayam)', city: 'Madurai', is_active: true },
    ];
    setUsers(sampleUsers);
    setLoading(false);
  }, []);

  const handleToggleActive = (userId) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, is_active: !u.is_active } : u))
    );
  };

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.ward.toLowerCase().includes(search.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const roleBadges = {
    admin: { label: 'Super Admin', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
    dept_head: { label: 'Department Head', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
    officer: { label: 'Field Officer', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
    citizen: { label: 'Citizen', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          User Directory
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage user roles and portal access.
        </p>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['all', 'citizen', 'officer', 'dept_head', 'admin'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                roleFilter === r
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {r === 'all' ? 'All' : r.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, ward..."
            className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department / Territory</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Access Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => {
                const badge = roleBadges[u.role] || roleBadges.citizen;

                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>{u.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono font-normal">{u.email}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.bg}`}>
                        {badge.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{u.dept || u.ward}</div>
                      <div className="text-[11px] text-slate-400">{u.city}</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {u.phone}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {u.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u.id)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          u.is_active
                            ? 'border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {u.is_active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
