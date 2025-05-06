'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { setAccessToken, setRefreshToken } from '@/services/authStorage';
import callApi from '@/services/api';

import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';

type User = {
  username: string
  name: string
  role: string
  user_id: string
  email: string
  user_name: string
  group_id: string
  group_name: string
  department_id: any
  department_name: any
  company_id: string
  company_name: string
}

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

interface Credentials {
  email: string;
  password: string;
}
interface VerifyResponse {
  valid: boolean;
  user: UserData;
}
interface UserData {
  user_id: string;
  email: string;
  user_name: string;
  group_id: string;
  group_name: string;
  department_id: any;
  department_name: any;
  company_id: string;
  company_name: string;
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

  // const login = async (credentials: { email: string; password: string }): Promise<boolean> => {
  //   // For this example, we're using hardcoded credentials
  //   try {
  //     const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  //     const response = await fetch(`${API_BASE_URL}/v1/auth/login`, {
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json', // Explicitly set content type for JSON body
  //       },
  //       body: JSON.stringify(credentials),
  //     });
  //     if (!response.ok) {
  //       return false;
  //     }

  //     const data: LoginResponse = await response.json();

  //     console.log('DATA ::: ', data);

  //     setAccessToken(data.access_token);
  //     setRefreshToken(data.refresh_token);

  //     const verifyData = await callApi(`${API_BASE_URL}/v1/auth/verify`, 'GET', null, {
  //       'Content-Type': 'application/json',
  //     });

  //     console.log('VERIFY DATA ::: ', verifyData);
  //     if (!verifyData.valid) {
  //       return false;
  //     }

  //     const userData = {
  //       username: credentials.email,
  //       name: 'PTG Admin',
  //       role: 'admin',
  //     };

  //     // Store user data in localStorage
  //     localStorage.setItem('user', JSON.stringify(userData));
  //     // Store user data in cookies for middleware
  //     Cookies.set('user', JSON.stringify(userData), { expires: 7 });
  //     setUser(userData);
  //     return true;

  //   } catch (error) {
  //     console.error('Login error:', error);
  //     return false;
  //   }
  // };

  const login = async (credentials: Credentials): Promise<boolean> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
    const loginEndpoint = `${API_BASE_URL}/v1/auth/login`;
    const verifyEndpoint = `${API_BASE_URL}/v1/auth/verify`;

    try {
      const response = await fetch(loginEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        console.error(`Login failed with status: ${response.status}`);
        return false;
      }

      const data: LoginResponse = await response.json();
      console.log('Login successful. Data:', data);

      setAccessToken(data.access_token);
      setRefreshToken(data.refresh_token);

      const verifyResponse: VerifyResponse = await callApi(verifyEndpoint, 'GET', null, {
        'Content-Type': 'application/json',
      });

      console.log('Verification data:', verifyResponse);
      if (!verifyResponse.valid) {
        console.error('Token verification failed.');
        return false;
      }

      const userData: User = {
        username: credentials.email,
        name: verifyResponse.user.user_name,
        role: 'admin',
        ...verifyResponse.user,
      };

      localStorage.setItem('user', JSON.stringify(userData));
      Cookies.set('user', JSON.stringify(userData), { expires: 7 });
      setUser(userData);
      return true;
    } catch (error) {
      console.error('An error occurred during login:', error);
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
