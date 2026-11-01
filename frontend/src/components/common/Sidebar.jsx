import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Car,
  Scale,
  CalendarCheck,
  Receipt,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Navigation,
} from 'lucide-react';

const Sidebar = ({ isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile }) => {
  const { isAdmin } = useAuth();

  const adminNavItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Driver Management', path: '/admin/drivers', icon: Users },
    { name: 'Trip Management', path: '/admin/trips', icon: Car },
    { name: 'Work Allocation', path: '/admin/allocation', icon: Scale },
    { name: 'Attendance', path: '/admin/attendance', icon: CalendarCheck },
    { name: 'Fare Rules', path: '/admin/fare-settings', icon: Receipt },
    { name: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3 },
  ];

  const driverNavItems = [
    { name: 'Driver Cockpit', path: '/driver/dashboard', icon: LayoutDashboard },
    { name: 'My Assigned Trips', path: '/driver/trips', icon: Navigation },
    { name: 'My Attendance', path: '/driver/attendance', icon: CalendarCheck },
  ];

  const navItems = isAdmin ? adminNavItems : driverNavItems;

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 lg:static lg:z-0 ${
          isMobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        {/* Collapse toggle header for desktop */}
        <div className="hidden lg:flex h-14 items-center justify-between border-b border-slate-100 px-4">
          {!isCollapsed && (
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isAdmin ? 'Fleet Operations' : 'Driver Console'}
            </span>
          )}
          <button
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 ml-auto"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-900 text-white shadow-sm shadow-blue-950/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  } ${isCollapsed ? 'lg:justify-center lg:px-2' : ''}`
                }
                title={isCollapsed ? item.name : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {(!isCollapsed || isMobileOpen) && <span className="truncate">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* System Notice footer */}
        {(!isCollapsed || isMobileOpen) && (
          <div className="p-3 border-t border-slate-100">
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
                <ShieldAlert className="h-3.5 w-3.5 text-blue-600" />
                <span>Equal Work Mode</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Workload balanced via target distance optimization algorithm.
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
