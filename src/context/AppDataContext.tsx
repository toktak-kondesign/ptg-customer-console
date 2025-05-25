"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/auth/AuthContext";
import callApi, { API_BASE_URL } from "@/services/api";
import { ApiResponse } from "@/types/permissions";

type AppDataContextType = {
  sidebar: ApiResponse | null;
  loading: boolean;
};

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export const AppDataProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user, loading: authLoading } = useAuth();
  const [sidebar, setSidebar] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSidebarData = async () => {
      if (!user) return;
      try {
        const data = await callApi<ApiResponse>(
          `${API_BASE_URL}/v1/menuPermission`,
          "GET"
        );
        setSidebar(data);
      } catch (err) {
        console.error("Failed to fetch sidebar data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user && sidebar === null) {
      fetchSidebarData();
    }
  }, [user, authLoading]);

  return (
    <AppDataContext.Provider value={{ sidebar, loading }}>
      {children}
    </AppDataContext.Provider>
  );
};

export const useAppData = (): AppDataContextType => {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within an AppDataProvider");
  }
  return context;
};
