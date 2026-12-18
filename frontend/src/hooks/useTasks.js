import { useCallback, useEffect, useState } from 'react';
import * as taskService from '../services/taskService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from './useAuth';

export const useTasks = (initialFilters = {}) => {
  const { refreshTick, notifyTasksChanged, showToast } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    status: 'All',
    priority: 'All',
    category: 'All',
    overdue: false,
    sort: 'newest',
    ...initialFilters,
  });

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const queryParams = {
        search: filters.search,
        status: filters.status === 'All' ? undefined : filters.status,
        priority: filters.priority === 'All' ? undefined : filters.priority,
        category: filters.category === 'All' ? undefined : filters.category,
        overdue: filters.overdue ? 'true' : undefined,
        sort: filters.sort,
      };
      const data = await taskService.getTasks(queryParams);
      setTasks(data.tasks || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks, refreshTick]);

  const addTask = async (payload) => {
    const data = await taskService.createTask(payload);
    showToast('Task created successfully.');
    notifyTasksChanged();
    return data.task;
  };

  const editTask = async (id, payload) => {
    const data = await taskService.updateTask(id, payload);
    showToast('Task updated successfully.');
    notifyTasksChanged();
    return data.task;
  };

  const changeStatus = async (id, status) => {
    const data = await taskService.updateTaskStatus(id, status);
    showToast(`Task marked as ${status}.`);
    notifyTasksChanged();
    return data.task;
  };

  const removeTask = async (id) => {
    await taskService.deleteTask(id);
    showToast('Task deleted.');
    notifyTasksChanged();
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      status: 'All',
      priority: 'All',
      category: 'All',
      overdue: false,
      sort: 'newest',
    });
  };

  return {
    tasks,
    loading,
    error,
    filters,
    setFilters,
    resetFilters,
    refetch: fetchTasks,
    addTask,
    editTask,
    changeStatus,
    removeTask,
  };
};

export default useTasks;
