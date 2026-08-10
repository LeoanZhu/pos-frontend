import { create } from 'zustand';
import { syncQueuedActions } from '../offline/sync.js';

export const useConnectionStore = create((set) => ({
  isOnline: navigator.onLine,
  setOnline: (status) => set({ isOnline: status }),
}));

window.addEventListener('online', () => {
  useConnectionStore.getState().setOnline(true);
  syncQueuedActions();
});

window.addEventListener('offline', () => useConnectionStore.getState().setOnline(false));