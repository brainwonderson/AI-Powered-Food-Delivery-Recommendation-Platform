import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [loading, setLoading] = useState(true);

  // Check auth status on mount
  useEffect(() => {
    const fetchCurrentUser = async () => {
      if (token) {
        try {
          const response = await api.get('/user');
          if (response.data.status === 'success') {
            setUser(response.data.data);
            localStorage.setItem('user', JSON.stringify(response.data.data));
          } else {
            // Unexpected response structure
            logout();
          }
        } catch (error) {
          console.error("Failed to fetch user:", error);
          logout();
        }
      } else {
        logout();
      }
      setLoading(false);
    };

    fetchCurrentUser();
  }, [token]);

  // Regular register
  const register = async (name, email, password, password_confirmation, role = 'customer', restaurant_name = '', restaurant_category = '') => {
    try {
      const response = await api.post('/register', {
        name,
        email,
        password,
        password_confirmation,
        role,
        restaurant_name,
        restaurant_category,
      });

      if (response.data.status === 'success') {
        const { user: registeredUser, token: authToken } = response.data.data;
        localStorage.setItem('auth_token', authToken);
        localStorage.setItem('user', JSON.stringify(registeredUser));
        setToken(authToken);
        setUser(registeredUser);
        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed',
        errors: error.response?.data?.errors || null,
      };
    }
  };

  // Regular login
  const login = async (email, password) => {
    try {
      const response = await api.post('/login', { email, password });
      if (response.data.status === 'success') {
        const { user: loggedInUser, token: authToken } = response.data.data;
        localStorage.setItem('auth_token', authToken);
        localStorage.setItem('user', JSON.stringify(loggedInUser));
        setToken(authToken);
        setUser(loggedInUser);
        return { success: true };
      }
    } catch (error) {
      const status = error.response?.status;
      let message;

      if (status === 401) {
        message = 'Email atau kata sandi tidak cocok. Periksa kembali data Anda, atau buat akun jika belum mendaftar.';
      } else if (status === 422) {
        message = 'Mohon periksa kembali format email dan data yang Anda masukkan.';
      } else if (!error.response) {
        message = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
      } else {
        message = 'Login belum dapat diproses saat ini. Silakan coba lagi beberapa saat.';
      }

      return {
        success: false,
        message,
        errors: error.response?.data?.errors || null,
      };
    }
  };

  // Google OAuth Login (sending credential/id_token to backend)
  const googleLogin = async (idToken) => {
    try {
      const response = await api.post('/auth/google', { id_token: idToken });
      if (response.data.status === 'success') {
        const { user: loggedInUser, token: authToken } = response.data.data;
        localStorage.setItem('auth_token', authToken);
        localStorage.setItem('user', JSON.stringify(loggedInUser));
        setToken(authToken);
        setUser(loggedInUser);
        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Google Sign-In failed',
        errors: error.response?.data?.errors || null,
      };
    }
  };

  // Update profile details and avatar file
  const updateProfile = async (formData) => {
    try {
      const response = await api.post('/user/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.status === 'success') {
        const updatedUser = response.data.data;
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Profile update failed',
        errors: error.response?.data?.errors || null,
      };
    }
  };

  // Logout
  const logout = async () => {
    if (token) {
      try {
        await api.post('/logout');
      } catch (error) {
        console.error("Error during server logout:", error);
      }
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setLoading(false);
  };

  const value = {
    user,
    setUser,
    token,
    loading,
    register,
    login,
    googleLogin,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
