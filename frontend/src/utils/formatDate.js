/**
 * Format an ISO date string into a clean human-readable date (e.g., "Dec 17, 2026").
 */
export const formatDate = (dateValue) => {
  if (!dateValue) return 'No due date';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

/**
 * Format a full timestamp with date and time for audit/detail views.
 */
export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Convert an ISO date string into YYYY-MM-DD for HTML <input type="date" />.
 */
export const toInputDate = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

/**
 * Determine whether a task is overdue relative to UTC start of today.
 */
export const isTaskOverdue = (dueDate, status) => {
  if (!dueDate || status === 'Completed') return false;
  const now = new Date();
  const startOfTodayUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  return new Date(dueDate).getTime() < startOfTodayUTC;
};
