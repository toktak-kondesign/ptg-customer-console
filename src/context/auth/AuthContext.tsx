'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { setAccessToken, setRefreshToken, clearAllTokens, getAccessToken } from '@/services/authStorage';
import callApi, { API_BASE_URL } from '@/services/api';
import Cookies from 'js-cookie';


type User = {
  running_no?: number;
  username: string;
  name: string;
  role: string;
  user_id: string;
  email: string;
  user_name: string;
  group_id: string;
  group_name: string;
  department_id: any;
  department_name: any;
  company_id: string;
  company_name: string;
  is_admin: number;
  profile_image?: string;
};

type AuthContextType = {
  user: User | null;
  login: (credentials: { email: string; password: string }) => Promise<boolean>;
  loginAD: (credentials: { username: string; password: string }) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
  updateUser: (updatedData: Partial<User>) => void;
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

interface ADCredentials {
  username: string;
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
  is_admin: number;
  department_name: any;
  company_id: string;
  company_name: string;
  profile_image?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Ensure this runs only on the client side
    if (typeof window === 'undefined') return;
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser && typeof parsedUser === 'object') {
          setUser(parsedUser);
        }
      } catch (error) {
        console.error('Failed to parse user from localStorage:', error);
        localStorage.removeItem('user'); // Optional: clear corrupted data
      }
    }
    setLoading(false);
  }, []);

  const login = async (credentials: Credentials): Promise<boolean> => {
    console.log('Using API_BASE_URL for login:', API_BASE_URL);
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

      const domain = window.location.hostname;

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
      Cookies.set('user', JSON.stringify(userData), {
        expires: 7,
        domain: domain === 'localhost' ? undefined : domain
      });
      // Set access token in cookie for middleware validation
      Cookies.set('accessToken', data.access_token, {
        expires: 7,
        domain: domain === 'localhost' ? undefined : domain
      });
      Cookies.set('refreshToken', data.refresh_token, {
        expires: 7,
        domain: domain === 'localhost' ? undefined : domain
      });
      setUser(userData);
      return true;
    } catch (error) {
      console.error('An error occurred during login:', error);
      return false;
    }
  };

  const loginAD = async (credentials: ADCredentials): Promise<boolean> => {
    const loginEndpoint = `${API_BASE_URL}/v1/auth/login-ad`;
    const verifyEndpoint = `${API_BASE_URL}/v1/auth/verify`;

    try {
      const response = await fetch(loginEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error(`AD Login failed with status: ${response.status}`, responseData);

        // Return a specific error code for the SignInForm component to handle
        if (responseData.code === 'USER_NOT_FOUND' || response.status === 404) {
          throw new Error('USER_NOT_FOUND');
        }

        return false;
      }

      const data: LoginResponse = responseData;
      console.log('AD Login successful. Data:', data);

      const domain = window.location.hostname;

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
        username: credentials.username,
        name: verifyResponse.user.user_name,
        role: 'admin',
        ...verifyResponse.user,
      };

      localStorage.setItem('user', JSON.stringify(userData));
      Cookies.set('user', JSON.stringify(userData), {
        expires: 7,
        domain: domain === 'localhost' ? undefined : domain
      });
      // Set access token in cookie for middleware validation
      Cookies.set('accessToken', data.access_token, {
        expires: 7,
        domain: domain === 'localhost' ? undefined : domain
      });
      Cookies.set('refreshToken', data.refresh_token, {
        expires: 7,
        domain: domain === 'localhost' ? undefined : domain
      });
      setUser(userData);
      return true;
    } catch (error) {
      console.error('An error occurred during AD login:', error);
      return false;
    }
  };

  const logout = () => {
    clearAllTokens();
    setUser(null);
    localStorage.removeItem('user');
    Cookies.remove('user');
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    if (typeof window !== 'undefined') {
      // Clear all localStorage (be careful - this clears everything)
      // Alternatively, you can clear specific keys if you know them
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.includes('auth') || key.includes('user') || key.includes('session'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));

      // Clear sessionStorage as well
      sessionStorage.clear();

      // Force a complete page reload to clear all browser cache and component states
      window.location.href = '/login';
    }
  };

  const checkTokenExpiration = useCallback(() => {
    const token = getAccessToken();
    if (!token) return false;

    try {
      // ถ้าใช้ JWT สามารถตรวจสอบ expiration ได้โดยไม่ต้องเรียก API
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp > Date.now() / 1000;
    } catch (error) {
      console.error('Failed to check token expiration:', error);
      return false;
    }
  }, []);

  // เพิ่มการเรียกใช้ใน useEffect
  useEffect(() => {
    // เช็คทุก 5 นาที
    const intervalId = setInterval(() => {
      if (!checkTokenExpiration()) {
        clearAllTokens();
        setUser(null);
        // สามารถเพิ่ม redirect ที่นี่ได้ถ้าต้องการ
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [checkTokenExpiration]);
  // const updateUser = (updatedData: Partial<User>) => {
  //   if (user) {
  //     // Create updated user object
  //     const updatedUser = { ...user, ...updatedData };

  //     // Update localStorage and cookies
  //     localStorage.setItem("user", JSON.stringify(updatedUser));
  //     Cookies.set("user", JSON.stringify(updatedUser), { expires: 7 });

  //     // Update state
  //     setUser(updatedUser);
  //   }
  // };

  const updateUser = (updatedData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updatedData };
      console.log('update user in context :::', updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      Cookies.set('user', JSON.stringify(updatedUser), { expires: 7 });
      setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, loginAD, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
