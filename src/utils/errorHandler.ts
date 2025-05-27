// utils/errorHandler.ts
import Swal, { SweetAlertIcon } from "sweetalert2";

/**
 * Handles API errors by displaying a SweetAlert2 notification.
 * It parses the error object to provide specific messages for network issues,
 * duplicate entries, validation errors, and other API responses.
 *
 * @param error The error object caught from an API call (e.g., Axios error).
 * @param customMessages Optional: An object to override default error messages.
 * Example: { network: "Custom network error message" }
 */
export const showApiErrorAlert = (
  error: any,
  customMessages?: {
    network?: string;
    duplicate?: string;
    validation?: string;
    genericApi?: string;
    unknown?: string;
  }
) => {
  let errorMessage: string =
    customMessages?.unknown || "เกิดข้อผิดพลาดที่ไม่รู้จัก";
  let errorTitle: string = "เกิดข้อผิดพลาด";
  let icon: SweetAlertIcon = "error";

  if (error.response) {
    const apiResponse = error.response.data; // The JSON object from your CI4 API

    // --- NEW CONDITION: Handle legacy 400 with message.error "Duplicate" ---
    if (
      error.response.status === 400 &&
      apiResponse.message &&
      typeof apiResponse.message === "object" &&
      apiResponse.message.error === "Duplicate"
    ) {
      errorMessage = customMessages?.duplicate || "มีข้อมูลอยู่แล้วในระบบ";
      errorTitle = "ข้อมูลซ้ำซ้อน";
      icon = "warning";
    }
    // --- END NEW CONDITION ---
    else if (
      error.response.status === 409 &&
      apiResponse.code === "DUPLICATE_ENTRY"
    ) {
      // Handle modern 409 Conflict with DUPLICATE_ENTRY code
      errorMessage =
        customMessages?.duplicate ||
        apiResponse.thai_message ||
        apiResponse.message ||
        "มีข้อมูลนี้อยู่แล้วในระบบ";
      errorTitle = "ข้อมูลซ้ำซ้อน";
      icon = "warning";
    } else if (error.response.status === 400 && apiResponse.messages) {
      // Handle CodeIgniter 4 validation errors (from failValidationErrors)
      const validationErrors = Object.values(apiResponse.messages).join("\n");
      errorMessage =
        customMessages?.validation || `ข้อมูลไม่ถูกต้อง:\n${validationErrors}`;
      errorTitle = "ข้อมูลไม่ถูกต้อง";
      icon = "warning";
    } else if (apiResponse.thai_message) {
      // Prefer Thai message if available for other API errors
      errorMessage = customMessages?.genericApi || apiResponse.thai_message;
      errorTitle = "เกิดข้อผิดพลาด";
    } else if (apiResponse.message) {
      // Fallback to English message if Thai is not available
      errorMessage = customMessages?.genericApi || apiResponse.message;
      errorTitle = "เกิดข้อผิดพลาด";
    } else {
      // Generic HTTP error from server (e.g., 500, 404, etc. without custom body)
      errorMessage = `ข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.response.status} ${
        error.response.statusText || ""
      }`;
      if (error.response.data && typeof error.response.data === "object") {
        errorMessage += `\n${JSON.stringify(error.response.data, null, 2)}`;
      }
    }
  } else if (
    error.code === "ERR_NETWORK" ||
    error.message === "Network Error"
  ) {
    // Handle network errors
    errorMessage =
      customMessages?.network ||
      "ไม่สามารถเชื่อมต่อเครือข่ายได้ โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ตของคุณ";
    errorTitle = "ข้อผิดพลาดเครือข่าย";
    icon = "warning";
  } else if (error instanceof Error) {
    // Catch generic JavaScript errors
    errorMessage = `เกิดข้อผิดพลาด: ${error.message}`;
  } else {
    // Fallback for any other unexpected error type
    errorMessage = `เกิดข้อผิดพลาดที่ไม่รู้จัก: ${JSON.stringify(error)}`;
  }

  Swal.fire({
    title: errorTitle,
    text: errorMessage,
    icon: icon,
  });
};
