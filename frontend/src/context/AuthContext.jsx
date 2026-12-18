import React, { createContext, useCallback, useEffect, useState } from 'react';
import * as authService from '../services/authService';
import { getApiErrorMessage } from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const notifyTasksChanged = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      setLoading(true);
      const data = await authService.getCurrentUser();
      setUser(data.user || null);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const register = async (formData) => {
    const data = await authService.register(formData);
    setUser(data.user);
    showToast(`Welcome to TaskFlow, ${data.user.name}!`);
    return data;
  };

  const login = async (formData) => {
    const data = await authService.login(formData);
    setUser(data.user);
    showToast(`Welcome back, ${data.user.name}!`);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
      setUser(null);
      showToast('Signed out successfully.', 'info');
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Failed to sign out'), 'error');
    }
  };

  const updateUserProfile = async (payload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    showToast('Account settings updated.');
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        updateUserProfile,
        refreshUser: fetchCurrentUser,
        toasts,
        showToast,
        dismissToast,
        refreshTick,
        notifyTasksChanged,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
