// src/app/login/page.tsx
"use client";

import SignInForm from "@/components/auth/SignInForm";
import { clearAllTokens } from "@/services/authStorage";
import { useEffect } from "react";

export default function LoginPage() {
  // เพิ่ม class 'loginPage' ให้กับ body เมื่อเข้าหน้า login
  useEffect(() => {
    clearAllTokens();
    // เพิ่ม class เมื่อ component mount
    document.body.classList.add("loginPage");
    // cleanup function: ลบ class เมื่อ component unmount
    return () => {
      document.body.classList.remove("loginPage");
    };
  }, []);

  return <SignInForm />;
}
