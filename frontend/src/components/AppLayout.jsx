import React, { useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { TaskModal } from './TaskModal';
import { useAuth } from '../hooks/useAuth';
import * as taskService from '../services/taskService';
import { getApiErrorMessage } from '../services/api';

const ToastContainer = () => {
  const { toasts, dismissToast } = useAuth();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';

        return (
          <div
            key={toast.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              isError
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : isInfo
                ? 'border-slate-200 bg-white text-slate-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {isError ? (
              <XCircle className="h-4.5 w-4.5 shrink-0 text-rose-600" />
            ) : isInfo ? (
              <Info className="h-4.5 w-4.5 shrink-0 text-indigo-600" />
            ) : (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="ml-2 rounded p-0.5 opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

const AppLayout = ({ pageTitle, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const { showToast, notifyTasksChanged } = useAuth();

  const handleQuickCreate = async (payload) => {
    try {
      setSubmitting(true);
      setModalError('');
      await taskService.createTask(payload);
      setQuickModalOpen(false);
      showToast('Task created successfully.');
      notifyTasksChanged();
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Failed to create task.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          pageTitle={pageTitle}
          onOpenSidebar={() => setSidebarOpen(true)}
          onQuickAdd={() => {
            setModalError('');
            setQuickModalOpen(true);
          }}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <TaskModal
        isOpen={quickModalOpen}
        onClose={() => setQuickModalOpen(false)}
        onSubmit={handleQuickCreate}
        submitting={submitting}
        serverError={modalError}
      />

      <ToastContainer />
    </div>
  );
};

export default AppLayout;
