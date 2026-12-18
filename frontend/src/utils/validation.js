export const TASK_CATEGORIES = ['Work', 'Personal', 'Study', 'Projects', 'Other'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High'];
export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];

export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const validateRegisterForm = ({ name, email, password, confirmPassword }) => {
  const errors = {};

  if (!name || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }

  if (!email || !isValidEmail(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
};

export const validateLoginForm = ({ email, password }) => {
  const errors = {};

  if (!email || !isValidEmail(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
};

export const validateTaskForm = ({ title, category, priority, status, dueDate }) => {
  const errors = {};

  if (!title || !title.trim()) {
    errors.title = 'Task title is required.';
  } else if (title.trim().length > 140) {
    errors.title = 'Task title cannot exceed 140 characters.';
  }

  if (category && !TASK_CATEGORIES.includes(category)) {
    errors.category = 'Please select a valid category.';
  }

  if (priority && !TASK_PRIORITIES.includes(priority)) {
    errors.priority = 'Please select a valid priority.';
  }

  if (status && !TASK_STATUSES.includes(status)) {
    errors.status = 'Please select a valid status.';
  }

  if (dueDate) {
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.dueDate = 'Please provide a valid due date.';
    }
  }

  return errors;
};
