import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  MapPin,
  Building2,
  Users,
  CheckSquare,
  BarChart3,
  GitMerge,
  ShieldAlert,
  ClipboardList,
  Sparkles,
  User,
  Bell,
  Clock,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const Sidebar = () => {
  const { role, user } = useAuth();
  const { t } = useLanguage();

  const getLinks = () => {
    switch (role) {
      case 'citizen':
        return [
          { to: '/citizen/dashboard', label: t('dashboard', 'Dashboard'), icon: LayoutDashboard },
          { to: '/citizen/report', label: t('reportIssue', 'Report Issue'), icon: PlusCircle, highlight: true },
          { to: '/citizen/my-complaints', label: t('myComplaints', 'My Issues'), icon: FileText },
          { to: '/citizen/nearby', label: t('nearbyIssues', 'Nearby Issues'), icon: MapPin },
          { to: '/citizen/departments', label: t('departments', 'Departments'), icon: Building2 },
          { to: '/citizen/notifications', label: t('notifications', 'Notifications'), icon: Bell },
          { to: '/citizen/profile', label: 'Profile', icon: User },
        ];
      case 'officer':
        return [
          { to: '/officer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/officer/complaints', label: 'Assigned', icon: ClipboardList },
          { to: '/officer/progress', label: 'Progress', icon: Clock },
          { to: '/officer/resolutions', label: 'Resolutions', icon: CheckSquare },
          { to: '/citizen/nearby', label: 'Ward Map', icon: MapPin },
        ];
      case 'dept_head':
        return [
          { to: '/dept-head/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/dept-head/complaints', label: 'All Issues', icon: ClipboardList },
          { to: '/dept-head/verifications', label: 'Verifications', icon: CheckSquare, badge: 'Review' },
          { to: '/dept-head/master-issues', label: 'Consolidation', icon: GitMerge },
          { to: '/dept-head/officers', label: 'Officers', icon: Users },
          { to: '/dept-head/reports', label: 'Reports', icon: FileText },
          { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
        ];
      case 'admin':
        return [
          { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/admin/complaints', label: 'All Issues', icon: ClipboardList },
          { to: '/admin/departments', label: 'Departments', icon: Building2 },
          { to: '/admin/users', label: 'Users', icon: Users },
          { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
          { to: '/dept-head/master-issues', label: 'Consolidation', icon: GitMerge },
          { to: '/admin/settings', label: 'Settings', icon: Settings },
        ];
      default:
        return [
          { to: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/citizen/report', label: 'Report Issue', icon: PlusCircle },
        ];
    }
  };

  const links = getLinks();

  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col justify-between shrink-0 hidden md:flex min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-6">
        {/* User Context Header */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-600/10 border border-teal-500/20 text-teal-700 flex items-center justify-center font-bold text-xs">
            {role ? role.slice(0, 2).toUpperCase() : 'UR'}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {user?.name || 'Authorized User'}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {user?.ward || user?.city || 'Tamil Nadu Municipal Portal'}
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Navigation
          </div>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-teal-50 text-teal-700 border border-teal-200/80 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  } ${link.highlight ? 'text-teal-700' : ''}`
                }
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </div>
                {link.badge && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold">
                    {link.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer System Info */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-medium text-slate-700">AI Duplicate Engine</span>
          <span className="font-mono text-[10px] text-slate-400 ml-auto">v1.0</span>
        </div>
        <p className="text-[10px] text-slate-400 mt-1">
          AI Duplicate Engine Active
        </p>
      </div>
    </aside>
  );
};
