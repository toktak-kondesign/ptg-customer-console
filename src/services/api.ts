// services/api.ts
import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError,
  InternalAxiosRequestConfig,
  AxiosHeaders,
} from "axios";
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  setRefreshToken,
  clearAllTokens,
} from "@/services/authStorage";

//export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
let API_BASE_URL: string;

// ตรวจสอบโดเมนแทน environment variable
const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || 'www.kdsdev.ptgpms.com';
const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || 'www.ptgpms.com';

if (typeof window !== 'undefined') {
  // ทำงานเฉพาะบน client side
  const hostname = window.location.hostname;
  
   if (hostname.includes(DOMAIN_DEV)) {
    API_BASE_URL = `https://www.${DOMAIN_DEV}/api`;  // URL ของ dev
  } else {
    API_BASE_URL = `https://www.${DOMAIN_PROD}/api`;  // URL ของ production
  }
} else {
  // กรณีรันบน server side หรือระหว่าง build
  if (process.env.NEXT_PUBLIC_ENV === 'development') {
    API_BASE_URL = `https://www.${DOMAIN_DEV}/api`;  // URL ของ dev
  } else {
    API_BASE_URL = `https://www.${DOMAIN_PROD}/api`;  // URL ของ production
  }
}


export { API_BASE_URL };
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
});

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  // ใช้ InternalAxiosRequestConfig
  _retry?: boolean;
}

// Request Interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    // กำหนด Type เป็น InternalAxiosRequestConfig
    const accessToken = getAccessToken();
    if (accessToken && config.headers) {
      // ตรวจสอบว่า config.headers มีอยู่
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

    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;

      const refreshToken = getRefreshToken();

      if (refreshToken) {
        try {
          const refreshResponse = await axios.post<{
            access_token: string;
            refresh_token: string;
          }>(`${API_BASE_URL}/v1/auth/refresh`, {
            refresh_token: refreshToken,
          });

          const newAccessToken = refreshResponse.data.access_token;
          const newRefreshToken = refreshResponse.data.refresh_token;
          setAccessToken(newAccessToken);
          setRefreshToken(newRefreshToken);

          if (originalRequest.headers) {
            // ตรวจสอบว่า headers มีอยู่ก่อนที่จะกำหนดค่า
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
          return api(originalRequest);
        } catch (refreshError: any) {
          clearAllTokens();
          if (typeof window !== "undefined") {
            window.location.href = "/login";
          }
          return Promise.reject(refreshError);
        }
      } else {
        clearAllTokens();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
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

export default callApi;
