import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  LayoutDashboard,
  ListTodo,
  Loader,
  LogOut,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const currentStatus = searchParams.get('status');

  const navItems = [
    {
      label: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
      active: location.pathname === '/dashboard',
    },
    {
      label: 'My Tasks',
      to: '/tasks',
      icon: ListTodo,
      active: location.pathname === '/tasks' && !currentStatus,
    },
    {
      label: 'Pending',
      to: '/tasks?status=Pending',
      icon: Clock,
      active: location.pathname === '/tasks' && currentStatus === 'Pending',
    },
    {
      label: 'In Progress',
      to: '/tasks?status=In%20Progress',
      icon: Loader,
      active: location.pathname === '/tasks' && currentStatus === 'In Progress',
    },
    {
      label: 'Completed',
      to: '/tasks?status=Completed',
      icon: CheckCircle2,
      active: location.pathname === '/tasks' && currentStatus === 'Completed',
    },
    {
      label: 'Settings',
      to: '/settings',
      icon: Settings,
      active: location.pathname === '/settings',
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:static lg:flex ${
          isOpen ? 'fixed inset-y-0 left-0 z-40 flex shadow-xl' : 'hidden'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                TaskFlow
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                Workspace
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  item.active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 ${
                    item.active ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom logout section */}
        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
