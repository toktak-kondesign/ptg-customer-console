const env = process.env.NEXT_PUBLIC_ENV;
const isProd = env === "production";

const getPtgPmsBaseUrl = () => {
  if (process.env.PTGPMS_API_BASE_URL) return process.env.PTGPMS_API_BASE_URL;
  return isProd
    ? process.env.NEXT_PUBLIC_API_PTGPMSAPI_PROD || "https://www.ptg.co.th/ptgpmsapi"
    : process.env.NEXT_PUBLIC_API_PTGPMSAPI_DEV || "https://depwn2021.ptg.co.th/ptgpmsapi";
};

const getPtgPmsToken = () => {
  if (process.env.PTGPMS_AUTH_TOKEN) return process.env.PTGPMS_AUTH_TOKEN;
  return isProd
    ? process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_PROD || ""
    : process.env.NEXT_PUBLIC_API_TOKEN_PTGPMSAPI_DEV || "";
};

const getApprovalBaseUrl = () => {
  if (process.env.PTG_APPROVAL_API_BASE) return process.env.PTG_APPROVAL_API_BASE;
  return isProd
    ? process.env.NEXT_PUBLIC_API_APPROVALAPIEX_PROD || "https://www.ptg.co.th/approvalapiex"
    : process.env.NEXT_PUBLIC_API_APPROVALAPIEX || "https://depwn2021.ptg.co.th/approvalapiex";
};

const getPtgLoginUrl = () => {
  if (process.env.NEXT_PUBLIC_PTG_LOGIN_URL) return process.env.NEXT_PUBLIC_PTG_LOGIN_URL;
  return isProd
    ? "https://www.ptg.co.th/ptghome24/home"
    : "https://depwn2021.ptg.co.th/ptghome24/home";
};

export const API_CONFIG = {
  PTGPMS: {
    BASE_URL: getPtgPmsBaseUrl(),
    AUTH_TOKEN: getPtgPmsToken(),
  },
  APPROVAL: {
    BASE_URL: getApprovalBaseUrl(),
  },
  PTG_LOGIN_URL: getPtgLoginUrl(),
};

const getScaleCheckBaseUrl = () => {
  if (process.env.SCALE_CHECK_API_BASE_URL) return process.env.SCALE_CHECK_API_BASE_URL;
  const env = process.env.NEXT_PUBLIC_ENV;
    if (env === "production") return "https://po.ptg.co.th/api";
    //if (env === "production") return "https://deppo.ptg.co.th/api";
    if (env === "development") return "https://deppo.ptg.co.th/api";
  return "http://localhost:3001/api";
};

export const SCALE_CHECK = {
  BASE_URL: getScaleCheckBaseUrl(),
  TOKEN: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJUb2siLCJqdGkiOiJmNDU2NDc0Ny1lODA3LTQxOGUtOWY1My0xZDRkMTkxOWQyYWMiLCJTeXN0ZW1OYW1lIjoiUFRHUE8iLCJUb2tlbkdyb3VwIjoiUE9TWVNURU0iLCJleHAiOjIwNzAxMjc1MjUsImlzcyI6Imh0dHBzOi8vd3d3LnB0Zy5jby50aCIsImF1ZCI6IlRPS0Nvbm5lY3QifQ.Hh6GOL58yvF1LzQ4TgfWp4olcMZl0_ATVZGjc5cMetU",
};

export const getApiUrl = {
  validateLogin: (username: string, timestamp: number) =>
    `${API_CONFIG.PTGPMS.BASE_URL}/v1/auth/validateLogin/${encodeURIComponent(username)}/${timestamp}`,
  employeeLogin: (encryptedUsername: string) =>
    `${API_CONFIG.APPROVAL.BASE_URL}/v1/auth/employee/encuserlogin/${encodeURIComponent(encryptedUsername)}`,
  employeeGenToken: (encryptedUsername: string) =>
    `${API_CONFIG.APPROVAL.BASE_URL}/v1/auth/employee/gentoken/${encodeURIComponent(encryptedUsername)}`,
};
