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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    // แปลงอีเมลเป็น username สำหรับตัวอย่างนี้
    const username = email.split('@')[0];

    const success = login({ username, password });
    if (success) {
      router.push('/admin');
    } else {
      setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    }
  };

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full">
      {/* ... ส่วนหัวไม่เปลี่ยนแปลง ... */}

      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              เข้าสู่ระบบ
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              กรอกอีเมลและรหัสผ่านเพื่อเข้าสู่ระบบ!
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
                <Label>
                  อีเมล <span className="text-error-500">*</span>{" "}
                </Label>
                <Input
                  placeholder="adminptg@example.com"
                  type="email"
                  defaultValue={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <Label>
                  รหัสผ่าน <span className="text-error-500">*</span>{" "}
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="กรอกรหัสผ่านของคุณ"
                    defaultValue={password}
                    onChange={(e) => setPassword(e.target.value)}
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

              {/* ... ส่วน checkbox และ forgot password ... */}

              <div>
                <Button className="w-full" size="sm">
                  เข้าสู่ระบบ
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