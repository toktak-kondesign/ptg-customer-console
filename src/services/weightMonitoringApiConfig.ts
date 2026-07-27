export const API_CONFIG = {
  PTGPMS: {
    BASE_URL: process.env.PTGPMS_API_BASE_URL || "https://depwn2021.ptg.co.th/ptgpmsapi",
    AUTH_TOKEN: process.env.PTGPMS_AUTH_TOKEN || process.env.NEXT_PUBLIC_PTGPMS_AUTH_TOKEN || "",
  },
  APPROVAL: {
    BASE_URL: process.env.PTG_APPROVAL_API_BASE || "https://depwn2021.ptg.co.th/approvalapiex",
  },
  PTG_LOGIN_URL:
    process.env.NEXT_PUBLIC_PTG_LOGIN_URL || "https://depwn2021.ptg.co.th/Site/Authentication/login",
};

const getScaleCheckBaseUrl = () => {
  const env = process.env.NEXT_PUBLIC_ENV;
  // if (env === "production") return "https://po.ptg.co.th/api";
  if (env === "production") return "https://deppo.ptg.co.th/api";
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
