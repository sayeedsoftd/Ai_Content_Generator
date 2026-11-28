import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse, GoogleAuthPayload, UpdateProfilePayload } from '../types';
import { authApi } from '../api/auth';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: { email: string; password: string }) => Promise<User>;
  register: (data: { email: string; password: string; name?: string }) => Promise<User>;
  loginWithGoogle: (payload: GoogleAuthPayload) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  deductCredit: () => void;
  updateUserProfile: (payload: UpdateProfilePayload) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('omni_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize auth state on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('omni_token');
      if (storedToken) {
        try {
          const userData = await authApi.getMe();
          setUser(userData);
        } catch (error) {
          console.warn('Session verification failed or expired:', error);
          localStorage.removeItem('omni_token');
          setToken(null);
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const handleAuthSuccess = (res: AuthResponse, welcomeMessage?: string) => {
    setToken(res.access_token);
    setUser(res.user);
    localStorage.setItem('omni_token', res.access_token);
    const displayName = res.user.name || res.user.email.split('@')[0];
    toast.success(welcomeMessage || `Welcome, ${displayName}!`);
  };

  const login = async (data: { email: string; password: string }): Promise<User> => {
    try {
      const res = await authApi.login(data);
      handleAuthSuccess(res, `Welcome back, ${res.user.name || 'Creator'}!`);
      return res.user;
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Login failed. Please check your credentials.';
      toast.error(msg);
      throw error;
    }
  };

  const register = async (data: { email: string; password: string; name?: string }): Promise<User> => {
    try {
      const res = await authApi.register(data);
      handleAuthSuccess(res, 'Account created! 50 free credits allocated.');
      return res.user;
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Registration failed. Please try again.';
      toast.error(msg);
      throw error;
    }
  };

  const loginWithGoogle = async (payload: GoogleAuthPayload): Promise<User> => {
    try {
      const res = await authApi.googleAuth(payload);
      handleAuthSuccess(res, `Signed in with Google as ${res.user.name || res.user.email}`);
      return res.user;
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Google sign-in failed. Please try again.';
      toast.error(msg);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('omni_token');
    setToken(null);
    setUser(null);
    toast.success('Logged out successfully');
  };

  const refreshUser = async () => {
    try {
      if (token) {
        const updated = await authApi.getMe();
        setUser(updated);
      }
    } catch (e) {
      console.error('Error refreshing user details:', e);
    }
  };

  const deductCredit = () => {
    // Admin users enjoy unlimited AI credits; balance never decreases!
    if (!user || user.role === 'admin') return;
    if (user.credits > 0) {
      setUser({ ...user, credits: user.credits - 1 });
    }
  };

  const updateUserProfile = async (payload: UpdateProfilePayload): Promise<User> => {
    try {
      const updated = await authApi.updateProfile(payload);
      setUser(updated);
      return updated;
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Failed to update profile settings.';
      toast.error(msg);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshUser,
        deductCredit,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
