import { create } from 'zustand';

type ToastTone = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface UiState {
  sidebarOpen: boolean;
  paletteOpen: boolean;
  toast: ToastItem | null;
  setSidebar: (open: boolean) => void;
  setPalette: (open: boolean) => void;
  notify: (message: string, tone?: ToastTone) => void;
  clearToast: () => void;
}

let toastId = 0;

export const useUi = create<UiState>((set) => ({
  sidebarOpen: false,
  paletteOpen: false,
  toast: null,
  setSidebar: (open) => set({ sidebarOpen: open }),
  setPalette: (open) => set({ paletteOpen: open }),
  notify: (message, tone = 'info') => set({ toast: { id: ++toastId, message, tone } }),
  clearToast: () => set({ toast: null }),
}));
