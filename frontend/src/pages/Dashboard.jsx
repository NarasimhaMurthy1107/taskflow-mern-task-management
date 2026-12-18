import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ListTodo,
  Loader,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppLayout from '../components/AppLayout';
import StatCard from '../components/StatCard';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import { TaskModal } from '../components/TaskModal';
import { PRIORITY_STYLES, STATUS_STYLES } from '../components/TaskCard';
import { useAuth } from '../hooks/useAuth';
import * as taskService from '../services/taskService';
import { getApiErrorMessage } from '../services/api';
import { formatDate, isTaskOverdue } from '../utils/formatDate';

const STATUS_COLORS = {
  Pending: '#94a3b8',
  'In Progress': '#3b82f6',
  Completed: '#10b981',
};

const PRIORITY_COLORS = {
  High: '#f43f5e',
  Medium: '#f59e0b',
  Low: '#64748b',
};

const Dashboard = () => {
  const { user, refreshTick, notifyTasksChanged, showToast } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await taskService.getTaskStats();
      setStats(data.stats);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats, refreshTick]);

  const handleQuickCreate = async (payload) => {
    try {
      setSubmitting(true);
      setModalError('');
      await taskService.createTask(payload);
      setModalOpen(false);
      showToast('Task created successfully.');
      notifyTasksChanged();
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Failed to create task.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusToggle = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await taskService.updateTaskStatus(task._id, nextStatus);
      showToast(`Task marked as ${nextStatus}.`);
      notifyTasksChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update task status.'), 'error');
    }
  };

  return (
    <AppLayout pageTitle="Dashboard">
      {/* Welcome Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Here is your live task overview and weekly productivity summary.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/tasks"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            View All Tasks
          </Link>
          <button
            type="button"
            onClick={() => {
              setModalError('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Quick Add Task
          </button>
        </div>
      </div>

      {loading ? (
        <Loading message="Loading dashboard statistics..." />
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        stats && (
          <div className="space-y-6">
            {/* Key Metric Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
              <StatCard
                title="Total Tasks"
                value={stats.totalTasks}
                icon={ListTodo}
                tone="indigo"
                onClick={() => navigate('/tasks')}
              />
              <StatCard
                title="Pending"
                value={stats.pendingTasks}
                icon={Clock}
                tone="slate"
                onClick={() => navigate('/tasks?status=Pending')}
              />
              <StatCard
                title="In Progress"
                value={stats.inProgressTasks}
                icon={Loader}
                tone="blue"
                onClick={() => navigate('/tasks?status=In%20Progress')}
              />
              <StatCard
                title="Completed"
                value={stats.completedTasks}
                icon={CheckCircle2}
                tone="emerald"
                onClick={() => navigate('/tasks?status=Completed')}
              />
              <StatCard
                title="Overdue"
                value={stats.overdueTasks}
                icon={AlertTriangle}
                tone="rose"
                onClick={() => navigate('/tasks?overdue=true')}
              />
              <StatCard
                title="Completion"
                value={`${stats.completionPercentage}%`}
                subtitle={`${stats.completedTasks} of ${stats.totalTasks} done`}
                icon={TrendingUp}
                tone="amber"
              />
            </div>

            {/* Completion Progress Bar */}
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">Overall Completion Rate</span>
                <span className="font-semibold text-indigo-600">
                  {stats.completionPercentage}%
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${stats.completionPercentage}%` }}
                />
              </div>
            </div>

            {/* Recharts Analytics Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* 1. Task Status Distribution */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">
                  Task Status Distribution
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">Breakdown by workflow stage</p>
                <div className="mt-4 h-64">
                  {stats.totalTasks === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Create tasks to view status distribution
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.statusDistribution}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={52}
                          outerRadius={78}
                          paddingAngle={3}
                        >
                          {stats.statusDistribution.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={STATUS_COLORS[entry.name] || '#6366f1'}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={32} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* 2. Weekly Productivity Chart */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">
                  Weekly Productivity
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tasks created vs completed (last 7 days)
                </p>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.weeklyCompletion}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="day" interval={0} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={32} />
                      <Bar dataKey="created" name="Created" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      <Bar
                        dataKey="completed"
                        name="Completed"
                        fill="#4f46e5"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 3. Priority Distribution */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">
                  Priority Breakdown
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">Tasks grouped by urgency</p>
                <div className="mt-4 h-64">
                  {stats.totalTasks === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Create tasks to view priority distribution
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.priorityDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip />
                        <Bar dataKey="value" name="Tasks" radius={[6, 6, 0, 0]}>
                          {stats.priorityDistribution.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={PRIORITY_COLORS[entry.name] || '#6366f1'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Two-Column Section: Recent Tasks & Deadlines */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Recent Tasks */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Recent Tasks</h3>
                    <p className="text-xs text-slate-500">Your latest created tasks</p>
                  </div>
                  <Link
                    to="/tasks"
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    See all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {stats.recentTasks.length === 0 ? (
                  <EmptyState
                    title="No tasks yet"
                    description="Create your first task to start tracking progress."
                    actionLabel="Create Task"
                    onAction={() => setModalOpen(true)}
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {stats.recentTasks.map((task) => {
                      const done = task.status === 'Completed';
                      return (
                        <div
                          key={task._id}
                          className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleQuickStatusToggle(task)}
                              className={`h-4 w-4 shrink-0 rounded border transition ${
                                done
                                  ? 'border-emerald-600 bg-emerald-600'
                                  : 'border-slate-300 hover:border-indigo-500'
                              }`}
                              title={done ? 'Mark as pending' : 'Mark as completed'}
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/tasks/${task._id}`}
                                className={`block truncate text-sm font-medium hover:text-indigo-600 ${
                                  done ? 'text-slate-400 line-through' : 'text-slate-900'
                                }`}
                              >
                                {task.title}
                              </Link>
                              <p className="text-xs text-slate-500">
                                {task.category} · {formatDate(task.dueDate)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                              }`}
                            >
                              {task.priority}
                            </span>
                            <span
                              className={`hidden rounded-md border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${
                                STATUS_STYLES[task.status] || STATUS_STYLES.Pending
                              }`}
                            >
                              {task.status}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Upcoming Deadlines & Overdue Tasks */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Deadlines & Overdue
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tasks requiring immediate attention
                    </p>
                  </div>
                  <Calendar className="h-4 w-4 text-slate-400" />
                </div>

                {stats.overdueList.length === 0 && stats.upcomingDeadlines.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title="No upcoming deadlines"
                    description="Tasks with due dates will appear here."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {stats.overdueList.map((task) => (
                      <Link
                        key={task._id}
                        to={`/tasks/${task._id}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50/60 px-3.5 py-2.5 transition hover:bg-rose-50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {task.title}
                          </p>
                          <p className="text-xs font-medium text-rose-600">
                            Overdue · Was due {formatDate(task.dueDate)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                          {task.priority}
                        </span>
                      </Link>
                    ))}

                    {stats.upcomingDeadlines.map((task) => {
                      const overdue = isTaskOverdue(task.dueDate, task.status);
                      return (
                        <Link
                          key={task._id}
                          to={`/tasks/${task._id}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/30"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {task.title}
                            </p>
                            <p
                              className={`text-xs ${
                                overdue ? 'text-rose-600' : 'text-slate-500'
                              }`}
                            >
                              Due {formatDate(task.dueDate)} · {task.status}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                            }`}
                          >
                            {task.priority}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleQuickCreate}
        submitting={submitting}
        serverError={modalError}
      />
    </AppLayout>
  );
};

export default Dashboard;
