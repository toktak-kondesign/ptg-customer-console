// services/api.ts
import axios, {
  AxiosInstance,
  AxiosResponse,
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  setRefreshToken,
  clearAllTokens,
} from "@/services/authStorage";
import Cookies from "js-cookie";

//export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// ตรวจสอบโดเมนแทน environment variable
const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || "kdsdev.ptgpms.com";

const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || "ptgpms.com";

const logger = {
  log: (message: string, ...args: any[]) => {
    // ตรวจสอบว่าเป็น production หรือไม่ แล้วจึงแสดง log
    if (
      process.env.NODE_ENV !== "production" ||
      process.env.NEXT_PUBLIC_DEBUG === "true"
    ) {
      console.log(message, ...args);
    }
  },
};
const getApiBaseUrl = () => {
  // ตรวจสอบว่าอยู่ใน client-side หรือไม่
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;

    if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
      return `https://${DOMAIN_DEV}/api/`;
    } else if (hostname.includes(DOMAIN_DEV)) {
      return `https://${DOMAIN_DEV}/api/`;
    } else {
      return `https://www.${DOMAIN_PROD}/api/`;
    }
  } else {
    // กรณีอยู่ใน server-side

    // Removed problematic logger call
    return process.env.NEXT_PUBLIC_ENV === "development"
      ? `https://${DOMAIN_DEV}/api/`
      : `https://${DOMAIN_PROD}/api/`;
  }
};

const getPtgPmsApiBaseUrl = () => {
  // ตรวจสอบว่าอยู่ใน client-side หรือไม่
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;

    if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
      return process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV;
    } else if (hostname.includes(DOMAIN_DEV)) {
      return process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV;
    } else {
      return process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD;
    }
  } else {
    // กรณีอยู่ใน server-side

    // ใช้งาน
    logger.log("is dev", process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV);

    return process.env.NEXT_PUBLIC_ENV === "development"
      ? process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV
      : process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD;
  }
};

const getPtgPmsApproveapix = () => {
  // ตรวจสอบว่าอยู่ใน client-side หรือไม่
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;

    if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
      return process.env.NEXT_PUBLIC_API_APPROVALAPIEX;
    } else if (hostname.includes(DOMAIN_DEV)) {
      return process.env.NEXT_PUBLIC_API_APPROVALAPIEX;
    } else {
      return process.env.NEXT_PUBLIC_API_APPROVALAPIEX_PROD;
    }
  } else {
    // กรณีอยู่ใน server-side

    // ใช้งาน
    logger.log("is dev", process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV);

    return process.env.NEXT_PUBLIC_ENV === "development"
      ? process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV
      : process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD;
  }
};

const getPtgPmsToken = () => {
  // ตรวจสอบว่าอยู่ใน client-side หรือไม่
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;

    if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
      return process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_DEV;
    } else if (hostname.includes(DOMAIN_DEV)) {
      return process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_DEV;
    } else {
      return process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_PROD;
    }
  } else {
    // กรณีอยู่ใน server-side

    // ใช้งาน
    logger.log("is dev", process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV);

    return process.env.NEXT_PUBLIC_ENV === "development"
      ? process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_DEV
      : process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_PROD;
  }
};
const getPTGSiteURL = () => {
  // ตรวจสอบว่าอยู่ใน client-side หรือไม่
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;

    if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
      return process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV?.replace(/\/ptgpmsapi$/, "");
    } else if (hostname.includes(DOMAIN_DEV)) {
      return process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV?.replace(/\/ptgpmsapi$/, "");
    } else {
      return process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD?.replace(/\/ptgpmsapi$/, "");
    }
  } else {
    // กรณีอยู่ใน server-side

    // ใช้งาน
    logger.log("is dev", process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV);

    return process.env.NEXT_PUBLIC_ENV === "development"
      ? process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV?.replace(/\/ptgpmsapi$/, "")
      : process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD?.replace(/\/ptgpmsapi$/, "")
  }
};

export const API_PTG_PMS_API_TOKEN: string | undefined = getPtgPmsToken();

export const API_PTG_PMS_API_BASE_URL: string | undefined =
  getPtgPmsApiBaseUrl();

// ใช้งาน

const PTG_SITE_URL: string = getPTGSiteURL() ?? "";
export { PTG_SITE_URL };

const API_BASE_URL: string = getApiBaseUrl();
export { API_BASE_URL };

const API_APPROVE_APIX_URL: string | undefined = getPtgPmsApproveapix();
export { API_APPROVE_APIX_URL };
export { GetTokenApproval, GetApprovalToken, useAuthApproval } from "@/services/approvalAuth";
export {
  getParts,
  fetchPartsList,
  getWarehouseListAll,
  fetchWarehouseListAll,
  getSubWarehouseAll,
  fetchSubWarehouseListAll,
  getPartClass,
  fetchPartClassList,
  erpService,
} from "@/services/erpService";
export type { PartClassOptionItem } from "@/services/erpService";
export {
  getSupplierActive,
  fetchSupplierActiveList,
  supplierService,
} from "@/services/supplierService";

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout
});

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  // ใช้ InternalAxiosRequestConfig
  _retry?: boolean;
}

// Prevent concurrent refresh attempts
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];
let refreshFailureCallbacks: Array<() => void> = [];

function onRefreshSuccess(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
  refreshFailureCallbacks = [];
}

function onRefreshFailure() {
  refreshFailureCallbacks.forEach((cb) => cb());
  refreshSubscribers = [];
  refreshFailureCallbacks = [];
}

function clearSessionAndRedirect(expired = false) {
  clearAllTokens();
  if (typeof window !== "undefined") {
    Cookies.remove("user");
    Cookies.remove("accessToken");
    Cookies.remove("refreshToken");
    window.location.href = expired ? "/login?session_expired=true" : "/login";
  }
}

// Request Interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const accessToken = getAccessToken();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as CustomAxiosRequestConfig;

    // Handle timeout errors
    if (error.code === "ECONNABORTED" || error.message.includes("timeout")) {
      console.error("Request timeout:", error.config?.url);
      return Promise.reject(
        new Error("การเชื่อมต่อหมดเวลา กรุณาลองใหม่อีกครั้ง")
      );
    }

    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;

      // Queue concurrent requests while refresh is in progress
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push((token: string) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(api(originalRequest));
          });
          refreshFailureCallbacks.push(() => reject(error));
        });
      }

      isRefreshing = true;
      const refreshToken = getRefreshToken();

      console.log("Access token invalid, attempting refresh...");

      if (refreshToken) {
        try {
          const refreshResponse = await axios.post<{
            access_token: string;
            refresh_token: string;
          }>(
            `${API_BASE_URL}/v1/auth/refresh`,
            {
              refresh_token: refreshToken,
            },
            {
              timeout: 10000,
            }
          );

          const newAccessToken = refreshResponse.data.access_token;
          const newRefreshToken = refreshResponse.data.refresh_token;

          if (!newAccessToken || !newRefreshToken) {
            throw new Error("Invalid refresh response");
          }

          setAccessToken(newAccessToken);
          setRefreshToken(newRefreshToken);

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

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }

          console.log("Token refreshed successfully via interceptor");
          isRefreshing = false;
          onRefreshSuccess(newAccessToken);
          return api(originalRequest);
        } catch (refreshError: any) {
          console.error("Refresh failed in interceptor:", refreshError);
          isRefreshing = false;
          onRefreshFailure();
          clearSessionAndRedirect(true);
          return Promise.reject(refreshError);
        }
      } else {
        isRefreshing = false;
        onRefreshFailure();
        clearSessionAndRedirect(false);
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

// Function สำหรับ Call API ทั่วไป พร้อม Generic Type สำหรับ Response Data
const callApi = async <T>(
  url: string,
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" = "GET",
  data: any = null,
  headers: Record<string, string> = {}
): Promise<T> => {
  try {
    const response: AxiosResponse<T> = await api({
      method,
      url,
      data,
      headers,
    });
    return response.data;
  } catch (error: any) {
    throw error;
  }
};

export { api };
export default callApi;
