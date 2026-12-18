import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  Folder,
  Trash2,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Loading from '../components/Loading';
import { ConfirmDeleteModal, TaskModal } from '../components/TaskModal';
import { PRIORITY_STYLES, STATUS_STYLES } from '../components/TaskCard';
import { useAuth } from '../hooks/useAuth';
import * as taskService from '../services/taskService';
import { getApiErrorMessage } from '../services/api';
import { formatDate, formatDateTime, isTaskOverdue } from '../utils/formatDate';
import { TASK_STATUSES } from '../utils/validation';

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast, notifyTasksChanged, refreshTick } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchTask = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await taskService.getTaskById(id);
      setTask(data.task);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load task details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTask();
  }, [fetchTask, refreshTick]);

  const handleStatusChange = async (nextStatus) => {
    try {
      const data = await taskService.updateTaskStatus(id, nextStatus);
      setTask(data.task);
      showToast(`Status updated to ${nextStatus}.`);
      notifyTasksChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status.'), 'error');
    }
  };

  const handleUpdate = async (payload) => {
    try {
      setSubmitting(true);
      setModalError('');
      const data = await taskService.updateTask(id, payload);
      setTask(data.task);
      setEditOpen(false);
      showToast('Task updated successfully.');
      notifyTasksChanged();
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Failed to update task.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await taskService.deleteTask(id);
      showToast('Task deleted.');
      notifyTasksChanged();
      navigate('/tasks', { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete task.'), 'error');
      setDeleting(false);
    }
  };

  const overdue = task ? isTaskOverdue(task.dueDate, task.status) : false;

  return (
    <AppLayout pageTitle="Task Details">
      <div className="mb-5">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Tasks
        </Link>
      </div>

      {loading ? (
        <Loading message="Loading task details..." />
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        task && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Main Details Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                      }`}
                    >
                      {task.priority} Priority
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_STYLES[task.status] || STATUS_STYLES.Pending
                      }`}
                    >
                      {task.status}
                    </span>
                    {overdue && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                        <Clock className="h-3.5 w-3.5" />
                        Overdue
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
                    {task.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setEditOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Edit2 className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Description
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {task.description || 'No description was added for this task.'}
                </p>
              </div>

              <div className="mt-8 border-t border-slate-100 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Quick Status Update
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {TASK_STATUSES.map((statusOption) => {
                    const active = task.status === statusOption;
                    return (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => handleStatusChange(statusOption)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {statusOption === 'Completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {statusOption}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Metadata Sidebar Card */}
            <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900">Task Information</h3>

              <dl className="space-y-4 text-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <dt className="flex items-center gap-2 text-slate-500">
                    <Folder className="h-4 w-4" />
                    Category
                  </dt>
                  <dd className="font-medium text-slate-900">{task.category}</dd>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <dt className="flex items-center gap-2 text-slate-500">
                    <Calendar className="h-4 w-4" />
                    Due Date
                  </dt>
                  <dd className={`font-medium ${overdue ? 'text-rose-600' : 'text-slate-900'}`}>
                    {formatDate(task.dueDate)}
                  </dd>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <dt className="text-slate-500">Created</dt>
                  <dd className="text-xs font-medium text-slate-700">
                    {formatDateTime(task.createdAt)}
                  </dd>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <dt className="text-slate-500">Last Updated</dt>
                  <dd className="text-xs font-medium text-slate-700">
                    {formatDateTime(task.updatedAt)}
                  </dd>
                </div>

                {task.completedAt && (
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Completed At</dt>
                    <dd className="text-xs font-medium text-emerald-700">
                      {formatDateTime(task.completedAt)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        )
      )}

      <TaskModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialTask={task}
        onSubmit={handleUpdate}
        submitting={submitting}
        serverError={modalError}
      />

      <ConfirmDeleteModal
        isOpen={deleteOpen}
        taskTitle={task?.title || ''}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
        deleting={deleting}
      />
    </AppLayout>
  );
};

export default TaskDetails;
