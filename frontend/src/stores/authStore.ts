import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';
import { api } from '../services/api';
import { socketService } from '../services/socket';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  clearError: () => void;
  initializeSocket: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const { user, token } = await api.login(email, password);
          localStorage.setItem('token', token);
          set({ user, token, isAuthenticated: true, isLoading: false });
          
          // Connect socket after login
          socketService.connect(token);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Login failed';
          set({ error: message, isLoading: false });
          throw error;
        }
      },

      register: async (email: string, password: string, name: string) => {
        set({ isLoading: true, error: null });
        try {
          const { user, token } = await api.register(email, password, name);
          localStorage.setItem('token', token);
          set({ user, token, isAuthenticated: true, isLoading: false });
          
          // Connect socket after registration
          socketService.connect(token);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Registration failed';
          set({ error: message, isLoading: false });
          throw error;
        }
      },

      logout: () => {
        localStorage.removeItem('token');
        socketService.disconnect();
        set({ user: null, token: null, isAuthenticated: false, error: null });
      },

      refreshProfile: async () => {
        try {
          const user = await api.getProfile();
          set({ user });
        } catch (error) {
          console.error('Failed to refresh profile:', error);
        }
      },

      updateProfile: async (name: string) => {
        set({ isLoading: true, error: null });
        try {
          const user = await api.updateProfile(name);
          set({ user, isLoading: false });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to update profile';
          set({ error: message, isLoading: false });
          throw error;
        }
      },

      changePassword: async (currentPassword: string, newPassword: string) => {
        set({ isLoading: true, error: null });
        try {
          await api.changePassword(currentPassword, newPassword);
          set({ isLoading: false });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to change password';
          set({ error: message, isLoading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      initializeSocket: () => {
        const { token, isAuthenticated } = get();
        if (isAuthenticated && token) {
          socketService.connect(token);
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      }),
      onRehydrateStorage: () => (state) => {
        // Reconnect socket on page refresh if authenticated
        if (state?.isAuthenticated && state?.token) {
          socketService.connect(state.token);
        }
      }
    }
  )
);
