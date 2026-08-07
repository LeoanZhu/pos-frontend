import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      restaurant: null,

      login: (token, restaurant) => set({ token, restaurant }),
      logout: () => set({ token: null, restaurant: null }),
    }),
    {
      name: 'pos-auth',
    }
  )
);