import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, IS_AWS_MODE } from '../services/apiClient';
import {
  clearCognitoSession,
  cognitoConfirmForgotPassword,
  cognitoForgotPassword,
  cognitoLogin,
  cognitoLogout,
  cognitoRegister,
  getValidCognitoIdToken
} from '../services/cognitoAuth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (IS_AWS_MODE && !getValidCognitoIdToken()) {
      setLoading(false);
      return;
    }

    apiRequest('/auth/me')
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {
        if (IS_AWS_MODE) clearCognitoSession();
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = async (email, password) => {
    if (IS_AWS_MODE) {
      await cognitoLogin(email, password);
      const me = await apiRequest('/auth/me');
      setUser(me.user);
      return me.user;
    }

    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    if (IS_AWS_MODE) {
      await cognitoRegister(payload);
      throw new Error('Registration submitted. Please verify your email and sign in.');
    }

    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (IS_AWS_MODE) {
        await cognitoLogout();
      } else {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } finally {
      setUser(null);
    }
  };

  const forgotPassword = async (email) => {
    if (IS_AWS_MODE) {
      return cognitoForgotPassword(email);
    }
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  };

  const resetPassword = async (payload) => {
    if (IS_AWS_MODE) {
      return cognitoConfirmForgotPassword(payload);
    }
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  };

  const updateProfile = (updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
