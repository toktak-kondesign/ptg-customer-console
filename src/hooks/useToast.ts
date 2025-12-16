// src/hooks/useToast.ts
'use client';
import { useState, useCallback } from 'react';
import { ToastType } from '@/components/ui/toast/Toast';

export interface ToastState {
  show: boolean;
  message: string;
  type: ToastType;
}

export const useToast = () => {
  const [toast, setToast] = useState<ToastState>({
    show: false,
    message: '',
    type: 'info',
  });

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({
      show: true,
      message,
      type,
    });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({
      ...prev,
      show: false,
    }));
  }, []);

  const success = useCallback(
    (message: string) => {
      showToast(message, 'success');
    },
    [showToast],
  );

  const error = useCallback(
    (message: string) => {
      showToast(message, 'error');
    },
    [showToast],
  );

  const warning = useCallback(
    (message: string) => {
      showToast(message, 'warning');
    },
    [showToast],
  );

  const info = useCallback(
    (message: string) => {
      showToast(message, 'info');
    },
    [showToast],
  );

  return {
    toast,
    showToast,
    hideToast,
    success,
    error,
    warning,
    info,
  };
};
