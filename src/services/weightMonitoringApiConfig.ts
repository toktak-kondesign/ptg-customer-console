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

export const getApiUrl = {
  validateLogin: (username: string, timestamp: number) =>
    `${API_CONFIG.PTGPMS.BASE_URL}/v1/auth/validateLogin/${encodeURIComponent(username)}/${timestamp}`,
  employeeLogin: (encryptedUsername: string) =>
    `${API_CONFIG.APPROVAL.BASE_URL}/v1/auth/employee/encuserlogin/${encodeURIComponent(encryptedUsername)}`,
  employeeGenToken: (encryptedUsername: string) =>
    `${API_CONFIG.APPROVAL.BASE_URL}/v1/auth/employee/gentoken/${encodeURIComponent(encryptedUsername)}`,
};
