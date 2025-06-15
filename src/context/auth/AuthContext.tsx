"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  setAccessToken,
  setRefreshToken,
  clearAllTokens,
} from "@/services/authStorage";
import callApi from "@/services/api";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";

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
  is_admin: number;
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
    // Ensure this runs only on the client side
    if (typeof window === "undefined") return;
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser && typeof parsedUser === "object") {
          setUser(parsedUser);
        }
      } catch (error) {
        console.error("Failed to parse user from localStorage:", error);
        localStorage.removeItem("user"); // Optional: clear corrupted data
      }
    }
    setLoading(false);
  }, []);

  const login = async (credentials: Credentials): Promise<boolean> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
    const loginEndpoint = `${API_BASE_URL}/v1/auth/login`;
    const verifyEndpoint = `${API_BASE_URL}/v1/auth/verify`;

    try {
      const response = await fetch(loginEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        console.error(`Login failed with status: ${response.status}`);
        return false;
      }

      const data: LoginResponse = await response.json();
      console.log("Login successful. Data:", data);

      setAccessToken(data.access_token);
      setRefreshToken(data.refresh_token);

      const verifyResponse: VerifyResponse = await callApi(
        verifyEndpoint,
        "GET",
        null,
        {
          "Content-Type": "application/json",
        }
      );

      console.log("Verification data:", verifyResponse);
      if (!verifyResponse.valid) {
        console.error("Token verification failed.");
        return false;
      }

      const userData: User = {
        username: credentials.email,
        name: verifyResponse.user.user_name,
        role: "admin",
        ...verifyResponse.user,
      };

      localStorage.setItem("user", JSON.stringify(userData));
      Cookies.set("user", JSON.stringify(userData), { expires: 7 });
      setUser(userData);
      return true;
    } catch (error) {
      console.error("An error occurred during login:", error);
      return false;
    }
  };

  const logout = () => {
    clearAllTokens();
    setUser(null);
    Cookies.remove("user");
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
