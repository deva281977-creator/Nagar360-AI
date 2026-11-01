import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User, Bell, Car, Shield, Sparkles } from 'lucide-react';

const Header = ({ onToggleSidebar, isSidebarCollapsed }) => {
  const { user, logout, isAdmin } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle Sidebar"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-900 text-white shadow-sm ring-2 ring-blue-900/10">
            <Car className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 tracking-tight text-lg">Taxi<span className="text-blue-600">Track</span></span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-500/20">
                <Sparkles className="h-3 w-3" /> Demo Mode
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-500 font-medium">Fleet Work Allocation & Fare Management</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Role Pill */}
        <div className="hidden md:flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-slate-200 bg-slate-50">
          {isAdmin ? (
            <>
              <Shield className="h-3.5 w-3.5 text-blue-600" />
              <span className="text-slate-700">Fleet Administrator</span>
            </>
          ) : (
            <>
              <Car className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-slate-700">Driver Portal</span>
            </>
          )}
        </div>

        {/* Notifications mock icon */}
        <button 
          title="Notifications"
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600"></span>
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-900 font-bold text-sm">
            {user?.username?.substring(0, 2).toUpperCase() || <User className="h-4 w-4" />}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-semibold text-slate-900 leading-tight">
              {user?.driver_profile?.full_name || user?.username || 'User'}
            </p>
            <p className="text-[11px] text-slate-500 leading-tight truncate max-w-[120px]">
              {user?.email}
            </p>
          </div>

          <button
            onClick={logout}
            title="Sign Out"
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
