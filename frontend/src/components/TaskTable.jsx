import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Edit2, Eye, Trash2 } from 'lucide-react';
import { formatDate, isTaskOverdue } from '../utils/formatDate';
import { PRIORITY_STYLES, STATUS_STYLES } from './TaskCard';

const TaskTable = ({ tasks, onEdit, onDelete, onStatusChange }) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3.5">
                Task
              </th>
              <th scope="col" className="px-3 py-3.5">
                Category
              </th>
              <th scope="col" className="px-3 py-3.5">
                Priority
              </th>
              <th scope="col" className="px-3 py-3.5">
                Status
              </th>
              <th scope="col" className="px-3 py-3.5">
                Due Date
              </th>
              <th scope="col" className="hidden px-3 py-3.5 2xl:table-cell">
                Created
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {tasks.map((task) => {
              const isCompleted = task.status === 'Completed';
              const overdue = isTaskOverdue(task.dueDate, task.status);

              return (
                <tr key={task._id} className="transition hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onStatusChange(task._id, isCompleted ? 'Pending' : 'Completed')
                        }
                        title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                        className="mt-0.5 shrink-0 text-slate-400 transition hover:text-indigo-600"
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>
                      <div className="min-w-0 max-w-[230px]">
                        <Link
                          to={`/tasks/${task._id}`}
                          className={`block truncate font-medium transition hover:text-indigo-600 ${
                            isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </Link>
                        {task.description && (
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                      {task.category}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                      }`}
                    >
                      {task.priority}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      onChange={(e) => onStatusChange(task._id, e.target.value)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium focus:outline-none ${
                        STATUS_STYLES[task.status] || STATUS_STYLES.Pending
                      }`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 text-xs">
                    <span className={overdue ? 'font-semibold text-rose-600' : 'text-slate-600'}>
                      {formatDate(task.dueDate)}
                    </span>
                    {overdue && (
                      <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">
                        Overdue
                      </span>
                    )}
                  </td>

                  <td className="hidden whitespace-nowrap px-3 py-3.5 text-xs text-slate-500 2xl:table-cell">
                    {formatDate(task.createdAt)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/tasks/${task._id}`}
                        title="View details"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                      >
                        <Eye className="h-4 w-4" />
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TaskTable;
