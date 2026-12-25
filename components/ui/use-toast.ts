import type { ReactNode } from 'react';
import { create } from 'zustand';
import type { ToastActionElement } from '@/components/ui/toast';

interface ToastOptions {
  title: ReactNode;
  description?: ReactNode;
  action?: ToastActionElement;
  variant?: 'default' | 'destructive';
  duration?: number;
}

interface ToastState {
  current: (ToastOptions & { id: number; isOpen: boolean }) | null;
}

export const useToastStore = create<ToastState>(() => ({ current: null }));

let nextId = 0;

export const toast = (options: ToastOptions): void =>
  useToastStore.setState({ current: { ...options, id: ++nextId, isOpen: true } });

export const dismissToast = (id: number): void =>
  useToastStore.setState(({ current }) =>
    current?.id === id ? { current: { ...current, isOpen: false } } : { current }
  );
