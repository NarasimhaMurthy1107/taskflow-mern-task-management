import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Filter,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import TaskCard from '../components/TaskCard';
import TaskTable from '../components/TaskTable';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import { ConfirmDeleteModal, TaskModal } from '../components/TaskModal';
import { useTasks } from '../hooks/useTasks';
import { getApiErrorMessage } from '../services/api';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../utils/validation';

const Tasks = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('table');

  const urlStatus = searchParams.get('status') || 'All';
  const urlSearch = searchParams.get('search') || '';
  const urlOverdue = searchParams.get('overdue') === 'true';

  const {
    tasks,
    loading,
    error,
    filters,
    setFilters,
    resetFilters,
    addTask,
    editTask,
    changeStatus,
    removeTask,
  } = useTasks({
    status: urlStatus,
    search: urlSearch,
    overdue: urlOverdue,
  });

  // Sync URL query params (from Sidebar status links or Navbar search) into filters
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      status: urlStatus,
      search: urlSearch,
      overdue: urlOverdue,
    }));
  }, [urlStatus, urlSearch, urlOverdue, setFilters]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const pageTitle =
    filters.overdue
      ? 'Overdue Tasks'
      : filters.status !== 'All'
      ? `${filters.status} Tasks`
      : 'My Tasks';

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.status !== 'All' ||
    filters.priority !== 'All' ||
    filters.category !== 'All' ||
    filters.overdue ||
    filters.sort !== 'newest';

  const handleOpenCreate = () => {
    setEditingTask(null);
    setModalError('');
    setModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setModalError('');
    setModalOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    try {
      setSubmitting(true);
      setModalError('');
      if (editingTask) {
        await editTask(editingTask._id, payload);
      } else {
        await addTask(payload);
      }
      setModalOpen(false);
      setEditingTask(null);
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Could not save task.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await removeTask(deleteTarget._id);
      setDeleteTarget(null);
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Could not delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleClearAll = () => {
    setSearchParams({});
    resetFilters();
  };

  return (
    <AppLayout pageTitle={pageTitle}>
      {/* Header action bar */}
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">
            Showing <span className="font-semibold text-slate-800">{tasks.length}</span>{' '}
            {tasks.length === 1 ? 'task' : 'tasks'}
            {filters.search ? ` matching "${filters.search}"` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === 'grid'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="mb-6 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2 lg:grid-cols-12">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              placeholder="Search by title or description..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Status Filter */}
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => {
              const value = e.target.value;
              setFilters((prev) => ({ ...prev, status: value, overdue: false }));
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 lg:col-span-2"
          >
            <option value="All">All Statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, priority: e.target.value }))
            }
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 lg:col-span-2"
          >
            <option value="All">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, category: e.target.value }))
            }
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 lg:col-span-2"
          >
            <option value="All">All Categories</option>
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Sort */}
          <select
            aria-label="Sort tasks"
            value={filters.sort}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sort: e.target.value }))
            }
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 lg:col-span-2"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="dueDate_asc">Due: Earliest</option>
            <option value="dueDate_desc">Due: Latest</option>
            <option value="priority">High Priority</option>
          </select>
        </div>

        {/* Active filter bar */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Filter className="h-3.5 w-3.5 text-indigo-600" />
              <span>Active filters applied</span>
              {filters.overdue && (
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-medium text-rose-700">
                  Overdue only
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Task Content */}
      {loading ? (
        <Loading message="Fetching your tasks..." />
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : tasks.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={Search}
            title="No matching tasks found"
            description="Try adjusting your search query or clearing active filters."
            actionLabel="Clear Filters"
            onAction={handleClearAll}
          />
        ) : (
          <EmptyState
            title="No tasks yet"
            description="Create your first task to organize deadlines, priorities, and progress."
            actionLabel="Create Your First Task"
            onAction={handleOpenCreate}
          />
        )
      ) : viewMode === 'table' ? (
        <TaskTable
          tasks={tasks}
          onEdit={handleOpenEdit}
          onDelete={(task) => setDeleteTarget(task)}
          onStatusChange={changeStatus}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={handleOpenEdit}
              onDelete={(item) => setDeleteTarget(item)}
              onStatusChange={changeStatus}
            />
          ))}
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        initialTask={editingTask}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        serverError={modalError}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        taskTitle={deleteTarget?.title || ''}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        deleting={deleting}
      />
    </AppLayout>
  );
};

export default Tasks;
