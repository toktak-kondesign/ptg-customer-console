"use client";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getFlattenedPermissions,
  checkPermissions,
} from "@/utils/menuPermissions";
import { Permissions, PermissionContextValue } from "@/types/permissions";
import { useAppData } from "@/context/AppDataContext";

const defaultPermissions: Permissions = {
  read_p: 0,
  add_p: 0,
  update_p: 0,
  delete_p: 0,
};

const defaultContextValue: PermissionContextValue = {
  ...defaultPermissions,
  loading: true,
  error: null,
};

const PermissionContext =
  createContext<PermissionContextValue>(defaultContextValue);

interface PermissionProviderProps {
  children: ReactNode;
}

export function PermissionProvider({ children }: PermissionProviderProps) {
  const { sidebar, loading: sidebarLoading } = useAppData();
  const [permissionsMap, setPermissionsMap] = useState<{
    [key: string]: Permissions;
  }>({});
  const [currentPermissions, setCurrentPermissions] =
    useState<Permissions>(defaultPermissions);
  const [error, setError] = useState<string | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  // Flatten permissions from sidebar data once available
  useEffect(() => {
    if (sidebar) {
      try {
        const map = getFlattenedPermissions(sidebar); // Adjusted if your function expects ApiResponse
        setPermissionsMap(map);
        setError(null);
      } catch (err: any) {
        console.error("Error processing permissions:", err);
        setPermissionsMap({});
        setError("Failed to parse permissions.");
      }
    }
  }, [sidebar]);

  useEffect(() => {
    if (
      !sidebarLoading &&
      !error &&
      pathname &&
      Object.keys(permissionsMap).length > 0
    ) {
      // 1. จัดการ Public Paths ให้ตรวจสอบง่ายขึ้น
      const publicPaths = [
        "/login",
        "/no-permission",
        "/",
        "/line-login",
        "/home",
        "/mobile/login",
      ];
      const publicPrefixes = [
        "/mobile/daily-work-record",
        "/lineApprove",
        "/lineExternalApprove",
        "/CustomerService/vehicle-receipt",
        "/CustomerlineConfirm",
      ];

      const normalizedPath = pathname.replace(/\/+$/, "") || "/";

      const isPublic =
        publicPaths.includes(normalizedPath) ||
        publicPrefixes.some((prefix) => normalizedPath.startsWith(prefix));

      if (isPublic) return;

      // 2. ดึง Permissions
      const perms = checkPermissions(pathname, permissionsMap);

      if (perms.read_p !== 1) {
        router.push("/no-permission");
        return;
      }

      // 3. วิเคราะห์ URL Segments
      const cleanSegments = pathname.split("/").filter(Boolean);
      const last = cleanSegments.at(-1);
      const secondLast = cleanSegments.at(-2);

      // เช็กว่าเป็น Module พิเศษ "daily-work-record" หรือไม่
      const isDailyWorkRecord = pathname.includes("daily-work-record");

      const isNewForm = last === "new" && secondLast === "form";
      const isEditForm =
        secondLast === "form" && /^[0-9a-fA-F-]{36}$/.test(last || "");

      // 4. ตรวจสอบสิทธิ์แบบมีเงื่อนไขพิเศษ
      if (isNewForm) {
        if (perms.add_p !== 1) {
          router.push("/no-permission");
          return;
        }
      }

      if (isEditForm) {
        // เงื่อนไขพิเศษ: ถ้าเป็น daily-work-record ให้ใช้สิทธิ์ add_p
        // แต่ถ้าเป็นหน้าอื่นทั่วไปให้ใช้สิทธิ์ update_p ตามปกติ
        const requiredPermission = isDailyWorkRecord
          ? perms.add_p
          : perms.update_p;

        if (requiredPermission !== 1) {
          router.push("/no-permission");
          return;
        }
      }

      setCurrentPermissions(perms);
    }
  }, [pathname, permissionsMap, sidebarLoading, error, router]);

  // useEffect(() => {
  //   if (
  //     !sidebarLoading &&
  //     !error &&
  //     pathname &&
  //     Object.keys(permissionsMap).length > 0
  //   ) {
  //     const publicPaths = ["/login", "/no-permission", "/", "/lineApprove", "/lineExternalApprove", "/line-login", "/CustomerService/vehicle-receipt", "/CustomerlineConfirm"];

  //     const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  //     const perms = checkPermissions(pathname, permissionsMap);

  //     // Check if path is public or starts with lineApprove or CustomerService/vehicle-receipt or CustomerlineConfirm
  //     if (publicPaths.includes(normalizedPath) || normalizedPath.startsWith("/lineApprove") || normalizedPath.startsWith("/lineExternalApprove") || normalizedPath.startsWith("/line-login") || normalizedPath.startsWith("/CustomerService/vehicle-receipt") || normalizedPath.startsWith("/CustomerlineConfirm")) {
  //       return;
  //     }

  //     if (perms.read_p !== 1) {
  //       router.push("/no-permission");
  //       return;
  //     }

  //     const cleanSegments = pathname.split("/").filter(Boolean);
  //     const last = cleanSegments.at(-1);
  //     const secondLast = cleanSegments.at(-2);

  //     const isNewForm = last === "new" && secondLast === "form";
  //     const isEditForm =
  //       secondLast === "form" && /^[0-9a-fA-F-]{36}$/.test(last || "");

  //     if (isNewForm && perms.add_p !== 1) {
  //       router.push("/no-permission");
  //       return;
  //     }

  //     if (isEditForm && perms.update_p !== 1) {
  //       router.push("/no-permission");
  //       return;
  //     }

  //     setCurrentPermissions(perms);
  //   }
  // }, [pathname, permissionsMap, sidebarLoading, error, router]);

  const contextValue: PermissionContextValue = {
    ...currentPermissions,
    loading: sidebarLoading,
    error,
  };

  return (
    <PermissionContext.Provider value={contextValue}>
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermissions(): PermissionContextValue {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error("usePermissions must be used within a PermissionProvider");
  }
  return context;
}
