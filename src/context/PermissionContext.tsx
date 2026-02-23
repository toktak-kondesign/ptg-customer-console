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
      const publicPaths = ["/login", "/no-permission", "/", "/lineApprove", "/lineExternalApprove", "/line-login", "/CustomerService/vehicle-receipt", "/CustomerlineConfirm"];

      const normalizedPath = pathname.replace(/\/+$/, "") || "/";
      const perms = checkPermissions(pathname, permissionsMap);

      // Check if path is public or starts with lineApprove or CustomerService/vehicle-receipt or CustomerlineConfirm
      if (publicPaths.includes(normalizedPath) || normalizedPath.startsWith("/lineApprove") || normalizedPath.startsWith("/lineExternalApprove") || normalizedPath.startsWith("/line-login") || normalizedPath.startsWith("/CustomerService/vehicle-receipt") || normalizedPath.startsWith("/CustomerlineConfirm")) {
        return;
      }

      if (perms.read_p !== 1) {
        router.push("/no-permission");
        return;
      }

      const cleanSegments = pathname.split("/").filter(Boolean);
      const last = cleanSegments.at(-1);
      const secondLast = cleanSegments.at(-2);

      const isNewForm = last === "new" && secondLast === "form";
      const isEditForm =
        secondLast === "form" && /^[0-9a-fA-F-]{36}$/.test(last || "");

      if (isNewForm && perms.add_p !== 1) {
        router.push("/no-permission");
        return;
      }

      if (isEditForm && perms.update_p !== 1) {
        router.push("/no-permission");
        return;
      }

      setCurrentPermissions(perms);
    }
  }, [pathname, permissionsMap, sidebarLoading, error, router]);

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
