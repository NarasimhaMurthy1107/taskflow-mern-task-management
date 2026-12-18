import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Edit2,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { formatDate, isTaskOverdue } from '../utils/formatDate';

export const PRIORITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const STATUS_STYLES = {
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const TaskCard = ({ task, onEdit, onDelete, onStatusChange }) => {
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const isCompleted = task.status === 'Completed';

  const handleToggleComplete = () => {
    const nextStatus = isCompleted ? 'Pending' : 'Completed';
    onStatusChange(task._id, nextStatus);
  };

  return (
    <div className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <button
              type="button"
              onClick={handleToggleComplete}
              title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
              className="mt-0.5 text-slate-400 transition hover:text-indigo-600"
            >
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <Circle className="h-5 w-5" />
              )}
            </button>
            <Link
              to={`/tasks/${task._id}`}
              className={`text-sm font-semibold leading-snug transition hover:text-indigo-600 ${
                isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'
              }`}
            >
              {task.title}
            </Link>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
            }`}
          >
            {task.priority}
          </span>
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {task.description || 'No description provided.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
            {task.category}
          </span>

          <select
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            onChange={(e) => onStatusChange(task._id, e.target.value)}
            className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium focus:outline-none ${
              STATUS_STYLES[task.status] || STATUS_STYLES.Pending
            }`}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          {overdue && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
              <Clock className="h-3 w-3" />
              Overdue
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
        <div className={`flex items-center gap-1.5 ${overdue ? 'font-medium text-rose-600' : ''}`}>
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatDate(task.dueDate)}</span>
        </div>

        <div className="flex items-center gap-1">
          <Link
            to={`/tasks/${task._id}`}
            title="View task details"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Edit task"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            title="Delete task"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
