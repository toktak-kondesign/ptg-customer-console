// context/PermissionContext.tsx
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
} from "@/utils/menuPermissions"; // Adjust path
import callApi, { API_BASE_URL } from "@/services/api";

import {
  ApiResponse,
  Permissions,
  PermissionContextValue,
} from "@/types/permissions"; // Adjust path

// Initialize context with a default value that matches PermissionContextValue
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
  const [apiResponse, setApiResponse] = useState<ApiResponse | null>(null);
  const [permissionsMap, setPermissionsMap] = useState<{
    [key: string]: Permissions;
  }>({});
  const [currentPermissions, setCurrentPermissions] =
    useState<Permissions>(defaultPermissions);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  // Effect to fetch data from API
  useEffect(() => {
    const fetchPermissions = async () => {
      setLoading(true);
      setError(null);
      try {
        // callApi<PermissionCategory[]> implies the root level is an array of categories
        const data = await callApi<ApiResponse>(
          `${API_BASE_URL}/v1/menuPermission`,
          "GET"
        );
        // Wrap the fetched array into the ApiResponse structure
        setApiResponse(data);
      } catch (err: any) {
        console.error("Failed to fetch menu permissions:", err);
        setError(err.message || "Failed to load permissions.");
        setApiResponse(null); // Clear data on error
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, []); // Empty dependency array means this runs once on mount

  // Effect to process API response into permissionsMap
  useEffect(() => {
    if (apiResponse) {
      setPermissionsMap(getFlattenedPermissions(apiResponse));
    }
  }, [apiResponse]); // Depends on apiResponse being set

  //   // Effect to check current route permissions when router is ready or permissionsMap changes
  //   useEffect(() => {
  //     // In App Router, usePathname is directly available, no need for router.isReady
  //     if (pathname && Object.keys(permissionsMap).length > 0) {
  //       const perms = checkPermissions(pathname, permissionsMap); // Use pathname directly
  //       setCurrentPermissions(perms);
  //     }
  //   }, [pathname, permissionsMap]);

  // Effect to check current route permissions and redirect if needed
  useEffect(() => {
    // Only proceed if permissions are loaded and pathname is available
    if (
      !loading &&
      !error &&
      pathname &&
      Object.keys(permissionsMap).length > 0
    ) {
      const perms = checkPermissions(pathname, permissionsMap);

      // Define paths that are publicly accessible or don't require specific read permission
      const publicPaths = ["/login", "/no-permission", "/"]; // Add any other routes like registration, home without auth

      // If the current path is NOT a public path AND user does not have read permission
      if (!publicPaths.includes(pathname) && perms.read_p !== 1) {
        // Redirect to the no-permission page
        router.push("/no-permission");
      } else {
        // Update current permissions if access is granted or it's a public page
        setCurrentPermissions(perms);
      }
    }
  }, [pathname, permissionsMap, loading, error, router]);

  const contextValue: PermissionContextValue = {
    ...currentPermissions,
    loading,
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
  if (context === undefined) {
    throw new Error("usePermissions must be used within a PermissionProvider");
  }
  return context;
}
