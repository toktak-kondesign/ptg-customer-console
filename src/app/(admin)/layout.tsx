"use client";

import { usePathname } from "next/navigation";
import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import WeightMonitoringHeader from "./weight-monitoring/components/WeightMonitoringHeader";
import WeightMonitoringFooter from "./weight-monitoring/components/WeightMonitoringFooter";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const pathname = usePathname() ?? "";
  const isWeightMonitoring =
    pathname.startsWith("/weight-monitoring") &&
    !pathname.startsWith("/weight-monitoring/home");

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
      ? "lg:ml-[290px]"
      : "lg:ml-[90px]";

  const mainContentWidth = isExpanded || isHovered
    ? "w-[calc(100vw-10px)] lg:w-[calc(100vw-290px)]"
    : "w-[calc(100vw-10px)] lg:w-[calc(100vw-90px)]";

  if (isWeightMonitoring) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
        <WeightMonitoringHeader />
        <main className="flex-1">{children}</main>
        <WeightMonitoringFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen xl:flex">
      {/* Sidebar and Backdrop */}
      <AppSidebar />
      <Backdrop />
      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all  duration-300 ease-in-out ${mainContentMargin}`}
      >
        {/* Header */}
        <AppHeader />
        {/* Page Content */}
        <div className={`p-2 md:p-4 mx-auto ${mainContentWidth}`}>{children}</div>
      </div>
    </div>
  );
}
