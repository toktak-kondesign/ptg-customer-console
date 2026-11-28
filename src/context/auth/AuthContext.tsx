"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import {
  setAccessToken,
  setRefreshToken,
  clearAllTokens,
  getAccessToken,
  getRefreshToken,
} from "@/services/authStorage";
import callApi, { API_BASE_URL } from "@/services/api";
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
  group_level: number;
  group_name: string;
  department_id: any;
  department_name: any;
  company_id: string;
  company_name: string;
  is_admin: number;
  hasSuperAdminAccess: boolean;
  profile_image?: string;
  is_CompanyByPTG?: string;
  logo?: string;
  company_code: string;
  part_id: string;
  pos_memberCode?: string;
  is_posMaterial?: string;
  positionCode?: string;
  positions?: string;
};

type AuthContextType = {
  user: User | null;
  login: (credentials: { email: string; password: string }) => Promise<boolean>;
  loginAD: (credentials: {
    username: string;
    password: string;
  }) => Promise<boolean>;
  loginSSO: (credentials: { id: string; systemid: string }) => Promise<boolean>;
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

interface SSOCredentials {
  id: string;
  systemid: string;
}
interface VerifyResponse {
  valid: boolean;
  user: UserData;
}
interface UserData {
  user_id: string;
  running_no?: number;
  email: string;
  user_name: string;
  group_id: string;
  group_level: number;
  group_name: string;
  department_id: any;
  is_admin: number;
  hasSuperAdminAccess: boolean;
  department_name: any;
  company_id: string;
  company_code: string;
  company_name: string;
  profile_image?: string;
  part_id: string;
  pos_memberCode?: string;
  is_posMaterial?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const isRefreshingRef = React.useRef<boolean>(false);

  // Function to check if token is expired
  const isTokenExpired = useCallback((token: string): boolean => {
    try {
      const base64Url = token.split(".")[1];
      if (!base64Url) return true;

      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );

      const payload = JSON.parse(jsonPayload);
      const exp = payload.exp;

      if (!exp) return true;

      // Check if token is expired (no buffer to prevent infinite refresh)
      const currentTime = Math.floor(Date.now() / 1000);
      return currentTime >= exp;
    } catch {
      return true;
    }
  }, []);

  // Function to handle token expiration (try to refresh first)
  const handleTokenExpired = useCallback(async () => {
    // Prevent concurrent refresh attempts
    if (isRefreshingRef.current) {
      // console.log('Already refreshing token, skipping...');
      return;
    }

    isRefreshingRef.current = true;
    // console.warn('Token expired, attempting to refresh...');

    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      // No refresh token, logout immediately
      // console.warn('No refresh token available, logging out...');
      isRefreshingRef.current = false;
      clearAllTokens();
      setUser(null);
      localStorage.removeItem("user");
      Cookies.remove("user");
      Cookies.remove("accessToken");
      Cookies.remove("refreshToken");

      if (typeof window !== "undefined") {
        window.location.href = "/login?session_expired=true";
      }
      return;
    }

    try {
      // Try to refresh the token with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refresh_token: refreshToken,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Refresh token failed with status: ${response.status}`);
      }

      const data = await response.json();
      const newAccessToken = data.access_token;
      const newRefreshToken = data.refresh_token;

      if (!newAccessToken || !newRefreshToken) {
        throw new Error("Invalid refresh response: missing tokens");
      }

      // Update tokens
      setAccessToken(newAccessToken);
      setRefreshToken(newRefreshToken);

      // Update cookies
      if (typeof window !== "undefined") {
        const domain = window.location.hostname;
        Cookies.set("accessToken", newAccessToken, {
          expires: 7,
          domain: domain === "localhost" ? undefined : domain,
        });
        Cookies.set("refreshToken", newRefreshToken, {
          expires: 7,
          domain: domain === "localhost" ? undefined : domain,
        });
      }

      // console.log('Token refreshed successfully');
      isRefreshingRef.current = false;
    } catch (error) {
      // Refresh failed, logout
      console.error("Failed to refresh token:", error);
      isRefreshingRef.current = false;
      clearAllTokens();
      setUser(null);
      localStorage.removeItem("user");
      Cookies.remove("user");
      Cookies.remove("accessToken");
      Cookies.remove("refreshToken");

      if (typeof window !== "undefined") {
        window.location.href = "/login?session_expired=true";
      }
    }
  }, []);

  // Check token expiration periodically and on visibility change
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Skip token check on public pages
    const publicPaths = [
      "/login",
      "/home",
      "/auth-bridge",
      "/line-login",
      "/mobile",
      "/mobile/login",
      "/lineApprove",
      "/lineExternalApprove",
      "/CustomerlineConfirm",
      "/CustomerService",
      "/weight-monitoring",
    ];
    const currentPath = window.location.pathname;
    const isPublicPath = publicPaths.some((path) =>
      currentPath.startsWith(path)
    );

    if (isPublicPath) {
      // console.log('[AuthContext] Public path, skipping token check');
      return;
    }

    const checkTokenExpiration = async () => {
      const accessToken = getAccessToken();
      const refreshToken = getRefreshToken();

      // console.log('[AuthContext] Checking token expiration...', {
      //   hasAccessToken: !!accessToken,
      //   hasRefreshToken: !!refreshToken,
      //   path: currentPath,
      // });

      // If no token at all, redirect to login
      if (!accessToken && !refreshToken) {
        console.warn("[AuthContext] No tokens found, redirecting to login...");
        clearAllTokens();
        setUser(null);
        localStorage.removeItem("user");
        Cookies.remove("user");
        window.location.href = "/login";
        return;
      }

      if (accessToken && isTokenExpired(accessToken)) {
        // console.log('[AuthContext] Token expired, handling...');
        await handleTokenExpired();
      } else {
        // console.log('[AuthContext] Token is valid');
      }
    };

    // Check immediately
    // console.log('[AuthContext] Starting token expiration monitoring');
    checkTokenExpiration();

    // Check every minute
    const interval = setInterval(() => {
      checkTokenExpiration();
    }, 60000);

    // Check when user returns to the tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // console.log('[AuthContext] Tab visible, checking token...');
        checkTokenExpiration();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isTokenExpired, handleTokenExpired]);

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
    // console.log('Using API_BASE_URL for login:', API_BASE_URL);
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
      // console.log('Login successful. Data:', data);

      const domain = window.location.hostname;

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

      // console.log('Verification data:', verifyResponse);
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
      Cookies.set("user", JSON.stringify(userData), {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      // Set access token in cookie for middleware validation
      Cookies.set("accessToken", data.access_token, {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      Cookies.set("refreshToken", data.refresh_token, {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      setUser(userData);
      return true;
    } catch (error) {
      console.error("An error occurred during login:", error);
      return false;
    }
  };

  const loginSSO = async (credentials: SSOCredentials): Promise<boolean> => {
    const loginEndpoint = `${API_BASE_URL}v1/auth/login-sso`;
    const verifyEndpoint = `${API_BASE_URL}v1/auth/verify`;

    try {
      const response = await fetch(loginEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error(`SSO Login failed with status: ${response.status}`, responseData);

        const code = responseData.code ?? responseData.messages?.code;

        if (code === "SSO_LINK_EXPIRED" || response.status === 410) {
          throw new Error("SSO_LINK_EXPIRED");
        }

        if (code === "SSO_ID_NOT_FOUND") {
          throw new Error("SSO_ID_NOT_FOUND");
        }

        if (code === "USER_NOT_FOUND" || response.status === 404) {
          throw new Error("USER_NOT_FOUND");
        }

        return false;
      }

      const data: LoginResponse = responseData;

      const domain = window.location.hostname;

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

      if (!verifyResponse.valid) {
        console.error("Token verification failed.");
        return false;
      }

      const userData: User = {
        username: verifyResponse.user.user_name,
        name: verifyResponse.user.user_name,
        role: "admin",
        ...verifyResponse.user,
      };

      localStorage.setItem("user", JSON.stringify(userData));
      Cookies.set("user", JSON.stringify(userData), {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      Cookies.set("accessToken", data.access_token, {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      Cookies.set("refreshToken", data.refresh_token, {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      setUser(userData);
      return true;
    } catch (error) {
      console.error("An error occurred during SSO login:", error);
      throw error;
    }
  };

  const loginAD = async (credentials: ADCredentials): Promise<boolean> => {
    const loginEndpoint = `${API_BASE_URL}/v1/auth/login-ad`;
    const verifyEndpoint = `${API_BASE_URL}/v1/auth/verify`;

    try {
      const response = await fetch(loginEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error(
          `AD Login failed with status: ${response.status}`,
          responseData
        );

        // Return a specific error code for the SignInForm component to handle
        if (responseData.code === "USER_NOT_FOUND" || response.status === 404) {
          throw new Error("USER_NOT_FOUND");
        }

        return false;
      }

      const data: LoginResponse = responseData;
      // console.log('AD Login successful. Data:', data);

      const domain = window.location.hostname;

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

      // console.log('Verification data:', verifyResponse);
      if (!verifyResponse.valid) {
        console.error("Token verification failed.");
        return false;
      }

      const userData: User = {
        username: credentials.username,
        name: verifyResponse.user.user_name,
        role: "admin",
        ...verifyResponse.user,
      };

      localStorage.setItem("user", JSON.stringify(userData));
      Cookies.set("user", JSON.stringify(userData), {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      // Set access token in cookie for middleware validation
      Cookies.set("accessToken", data.access_token, {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      Cookies.set("refreshToken", data.refresh_token, {
        expires: 7,
        domain: domain === "localhost" ? undefined : domain,
      });
      setUser(userData);
      return true;
    } catch (error) {
      console.error("An error occurred during AD login:", error);
      return false;
    }
  };

  const logout = () => {
    clearAllTokens();
    setUser(null);
    localStorage.removeItem("user");
    Cookies.remove("user");
    Cookies.remove("accessToken");
    Cookies.remove("refreshToken");
    if (typeof window !== "undefined") {
      // Clear all localStorage (be careful - this clears everything)
      // Alternatively, you can clear specific keys if you know them
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.includes("auth") ||
            key.includes("user") ||
            key.includes("session"))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));

      // Clear sessionStorage as well
      sessionStorage.clear();

      // Force a complete page reload to clear all browser cache and component states
      window.location.href = "/login";
    }
  };

  const checkTokenExpiration = useCallback(() => {
    const token = getAccessToken();
    if (!token) return false;

    try {
      // ถ้าใช้ JWT สามารถตรวจสอบ expiration ได้โดยไม่ต้องเรียก API
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload.exp > Date.now() / 1000;
    } catch (error) {
      console.error("Failed to check token expiration:", error);
      return false;
    }
  }, []);

  // เพิ่มการเรียกใช้ใน useEffect
  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentPath = window.location.pathname;
    if (currentPath.startsWith("/weight-monitoring")) return;

    // เช็คทุก 5 นาที
    const intervalId = setInterval(() => {
      const accessToken = getAccessToken();
      // ถ้าไม่มี token แสดงว่าไม่ได้ login อยู่ ไม่ต้องทำอะไร
      if (!accessToken) return;

      if (!checkTokenExpiration()) {
        clearAllTokens();
        setUser(null);
        localStorage.removeItem("user");
        Cookies.remove("user");
        Cookies.remove("accessToken");
        Cookies.remove("refreshToken");
        if (typeof window !== "undefined") {
          window.location.href = "/login?session_expired=true";
        }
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
      // console.log('update user in context :::', updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      Cookies.set("user", JSON.stringify(updatedUser), { expires: 7 });
      setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, login, loginAD, loginSSO, logout, loading, updateUser }}
    >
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
