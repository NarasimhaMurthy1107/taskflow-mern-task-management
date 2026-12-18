import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, Calendar, Menu, Plus, Search } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import * as taskService from '../services/taskService';
import { formatDate } from '../utils/formatDate';

const Navbar = ({ pageTitle, onOpenSidebar, onQuickAdd }) => {
  const { user, refreshTick } = useAuth();
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState({ overdue: [], upcoming: [] });
  const notifRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const data = await taskService.getTaskStats();
        if (active && data.stats) {
          setAlerts({
            overdue: data.stats.overdueList || [],
            upcoming: data.stats.upcomingDeadlines || [],
          });
        }
      } catch (err) {
        // Ignore transient fetch issues in navbar alerts
      }
    };
    loadNotifications();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (trimmed) {
      navigate(`/tasks?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/tasks');
    }
  };

  const getInitials = (name = '') => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  const totalAlerts = alerts.overdue.length + alerts.upcoming.length;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* Global search */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search tasks..."
            className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 transition focus:w-64 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </form>

        {/* Quick add button */}
        <button
          type="button"
          onClick={onQuickAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Task</span>
        </button>

        {/* Notification popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {alerts.overdue.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-rose-500" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-sm font-semibold text-slate-900">
                  Deadlines & Alerts
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {totalAlerts}
                </span>
              </div>

              <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto">
                {totalAlerts === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    All caught up! No overdue or upcoming deadlines.
                  </p>
                ) : (
                  <>
                    {alerts.overdue.map((item) => (
                      <Link
                        key={item._id}
                        to={`/tasks/${item._id}`}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-2.5 rounded-lg bg-rose-50/70 p-2.5 transition hover:bg-rose-50"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-rose-600">
                            Overdue · Due {formatDate(item.dueDate)}
                          </p>
                        </div>
                      </Link>
                    ))}

                    {alerts.upcoming.map((item) => (
                      <Link
                        key={item._id}
                        to={`/tasks/${item._id}`}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-2.5 transition hover:bg-slate-100"
                      >
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Due {formatDate(item.dueDate)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User profile badge */}
        <Link
          to="/settings"
          className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition hover:bg-slate-100"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
            {getInitials(user?.name)}
          </div>
          <div className="hidden text-left sm:block">
            <p className="max-w-[130px] truncate text-sm font-medium text-slate-800">
              {user?.name || 'User'}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
