'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import axios from 'axios';

type User = {
  username: string;
  name: string;
  role: string;
};

type AuthContextType = {
  user: User | null;
  login: (credentials: { email: string; password: string }) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
};

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user data exists in localStorage on initial load
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
      setLoading(false);
    }
  }, []);

  const login = async (credentials: { email: string; password: string }): Promise<boolean> => {
    // For this example, we're using hardcoded credentials
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
      console.log('API BASE URL', API_BASE_URL);
      const response = await fetch(`${API_BASE_URL}/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // Explicitly set content type for JSON body
        },
        body: JSON.stringify(credentials),
      });
      console.log('RESPONSE :: ', response);

      if (!response.ok) {
        // Handle login failure (e.g., display error message)
        console.error('Login failed:', response.status);
        return false;
      }

      const data: LoginResponse = await response.json();

      console.log(data);

      const userData = {
        username: credentials.email,
        name: 'PTG Admin',
        role: 'admin',
      };
      // Store user data in localStorage
      localStorage.setItem('user', JSON.stringify(userData));
      // Store user data in cookies for middleware
      Cookies.set('user', JSON.stringify(userData), { expires: 7 });
      setUser(userData);
      return true;

      // if (credentials.email === 'adminptg' && credentials.password === '1234') {
      //   const userData = {
      //     username: credentials.email,
      //     name: 'PTG Admin',
      //     role: 'admin',
      //   };

      //   // Store user data in localStorage
      //   localStorage.setItem('user', JSON.stringify(userData));
      //   // Store user data in cookies for middleware
      //   Cookies.set('user', JSON.stringify(userData), { expires: 7 });
      //   setUser(userData);
      //   return true;
      // } else {
      //   return false;
      // }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    // Remove from cookies too
    Cookies.remove('user');
    setUser(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>{children}</AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
