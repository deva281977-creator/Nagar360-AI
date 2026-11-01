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
  ClipboardList,
  User,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const MobileBottomNav = () => {
  const { role } = useAuth();
  const { t } = useLanguage();

  const getLinks = () => {
    switch (role) {
      case 'citizen':
        return [
          { to: '/citizen/dashboard', label: t('dashboard', 'Home'), icon: LayoutDashboard },
          { to: '/citizen/my-complaints', label: t('myComplaints', 'My Issues'), icon: FileText },
          { to: '/citizen/report', label: t('reportIssue', 'Report'), icon: PlusCircle, isPrimary: true },
          { to: '/citizen/nearby', label: t('nearbyIssues', 'Map'), icon: MapPin },
          { to: '/citizen/profile', label: 'Profile', icon: User },
        ];
      case 'officer':
        return [
          { to: '/officer/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/officer/complaints', label: 'Assigned', icon: ClipboardList },
          { to: '/officer/progress', label: 'Progress', icon: Clock },
          { to: '/officer/resolutions', label: 'Resolutions', icon: CheckSquare },
          { to: '/citizen/nearby', label: 'Map', icon: MapPin },
        ];
      case 'dept_head':
        return [
          { to: '/dept-head/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/dept-head/complaints', label: 'Issues', icon: ClipboardList },
          { to: '/dept-head/verifications', label: 'Verify', icon: CheckSquare },
          { to: '/dept-head/master-issues', label: 'Consolidate', icon: GitMerge },
          { to: '/dept-head/officers', label: 'Officers', icon: Users },
        ];
      case 'admin':
        return [
          { to: '/admin/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/admin/complaints', label: 'Issues', icon: ClipboardList },
          { to: '/admin/departments', label: 'Depts', icon: Building2 },
          { to: '/admin/users', label: 'Users', icon: Users },
          { to: '/admin/analytics', label: 'Stats', icon: BarChart3 },
        ];
      default:
        return [
          { to: '/citizen/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/citizen/report', label: 'Report', icon: PlusCircle, isPrimary: true },
        ];
    }
  };

  const links = getLinks();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-lg px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {links.map((link) => {
          const Icon = link.icon;
          if (link.isPrimary) {
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center -mt-4 transition-transform active:scale-95 ${
                    isActive ? 'scale-105' : ''
                  }`
                }
              >
                <div className="w-12 h-12 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-600/30 border-2 border-white">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold text-teal-700 mt-0.5">
                  {link.label}
                </span>
              </NavLink>
            );
          }

          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-colors ${
                  isActive
                    ? 'text-teal-700 font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[10px] tracking-tight mt-0.5 truncate max-w-[60px]">
                {link.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
