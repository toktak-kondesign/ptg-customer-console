// src/components/auth/SignInForm.tsx (แก้ไข)
"use client";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { useAuth } from "@/context/auth/AuthContext";
import { EyeCloseIcon, EyeIcon } from "@/icons";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

export default function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [isPtgEmployee, setIsPtgEmployee] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { login, loginAD } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (!email || !password) {
      setError("กรุณากรอกอีเมลและรหัสผ่าน");
      setIsLoading(false);
      return;
    }

    // เลือกวิธีการ login ตามการตั้งค่า checkbox
    try {
      let success;
      if (isPtgEmployee) {
        // ใช้ Active Directory login สำหรับพนักงาน PTG
        success = await loginAD({ username: email, password });
      } else {
        // ใช้การ login ปกติ
        success = await login({ email, password });
      }

      if (success) {
        const storedUser = localStorage.getItem("user");
        const userData = storedUser ? JSON.parse(storedUser) : null;
        const redirectPath =
          userData?.hasSuperAdminAccess === true ||
          userData?.group_id === "14A86C63-D71C-F011-B84B-B17262ACD1DC"
            ? "/statistic/equipment-dashboard/"
            : "/dashboard";
        router.push(redirectPath);
        // Don't set isLoading to false here because we're redirecting
      } else {
        setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
        setIsLoading(false);
      }
    } catch (error: unknown) {
      const errorObj = error as Error;
      console.error('Login error:', errorObj);

      if (errorObj.message === 'USER_NOT_FOUND') {
        // Import SweetAlert dynamically to avoid server-side rendering issues
        import('sweetalert2').then((Swal) => {
          Swal.default.fire({
            title: 'ไม่พบข้อมูลผู้ใช้งาน',
            text: 'ไม่พบข้อมูลผู้ใช้งานในระบบ กรุณาติดต่อผู้ดูแลระบบ',
            icon: 'error',
            confirmButtonText: 'ตกลง'
          });
        });
        setIsLoading(false);
      } else {
        setError("เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="block sm:flex min-h-screen w-full md:items-center sm:justify-end p-4 sm:p-6 md:p-10 lg:justify-center">
      <div className="flex flex-col rounded-xl bg-white/9 border-white/10 border backdrop-blur-sm shadow-lg p-8 max-w-md w-full me-20 lg:ms-140">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-white text-title-sm dark:text-white sm:text-title-md">
              เข้าสู่ระบบ
            </h1>
            <p className="text-sm text-white dark:text-gray-400">
              กรอกชื่อผู้ใช้งานและรหัสผ่านเพื่อเข้าสู่ระบบ!
            </p>
          </div>

          {/* ... ส่วน social login buttons ... */}

          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {error && (
                <div className="p-3 mb-4 text-sm text-red-500 bg-red-100 rounded-md">
                  {error}
                </div>
              )}

              <div>
                <Label className="text-white dark:text-gray-400">
                  ชื่อผู้ใช้งาน <span className="text-error-500">*</span>{" "}
                </Label>
                <Input
                  className="text-white dark:text-gray-400"
                  placeholder="รหัสผู้ใช้งาน"
                  type="text"
                  defaultValue={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                />
              </div>

              <div>
                <Label className="text-white dark:text-gray-400">
                  รหัสผ่าน <span className="text-error-500">*</span>{" "}
                </Label>
                <div className="relative">
                  <Input
                    className="text-white dark:text-gray-400"
                    type={showPassword ? "text" : "password"}
                    placeholder="กรอกรหัสผ่านของคุณ"
                    defaultValue={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                  />
                  <span
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                  >
                    {showPassword ? (
                      <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                    ) : (
                      <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                    )}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-5">
                <div className="flex flex-col">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="ptgEmployee"
                      checked={isPtgEmployee}
                      onChange={(e) => setIsPtgEmployee(e.target.checked)}
                      disabled={isLoading}
                      className="w-4 h-4 border-gray-300 rounded text-primary-600 focus:ring-primary-500"
                    />
                    <label htmlFor="ptgEmployee" className="block ml-2 text-sm text-white">
                      สำหรับพนักงาน บริษัท ผาทองและบริษัทในเครือ
                    </label>
                  </div>
                  {
                    isPtgEmployee && (
                      <p className="text-xs mt-2 text-black rounded-lg p-2 border border-amber-100 bg-amber-100">
                        ใช้ชื่อผู้ใช้งานและรหัสผ่านของคุณที่ใช้ในการ login เข้าเครื่องของบริษัท
                      </p>
                    )
                  }
                </div>
              </div>

              <div>
                <Button
                  type="submit"
                  className="w-full"
                  size="sm"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <svg className="w-5 h-5 mr-2 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      กำลังดำเนินการ...
                    </>
                  ) : (
                    'เข้าสู่ระบบ'
                  )}
                </Button>
              </div>
            </div>
          </form>

          {/* ... ส่วน sign up ... */}
        </div>
      </div>
    </div>
  );
}
