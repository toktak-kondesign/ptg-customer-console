// สร้างไฟล์ที่ /Users/itoktak/kondesign_dev/KDS_project/PTG_GROUP/pms_service/src/app/dashboard/layout.tsx
'use client';

import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import React from "react";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isExpanded, isHovered, isMobileOpen } = useSidebar();

    // Dynamic class for main content margin based on sidebar state
    const mainContentMargin = isMobileOpen
        ? "ml-0"
        : isExpanded || isHovered
            ? "lg:ml-[290px]"
            : "lg:ml-[90px]";

    const mainContentWidth = isMobileOpen
        ? "ml-0"
        : isExpanded || isHovered
            ? "md:w-[calc(100vw-290px)] lg:w-[calc(100vw-290px)]"
            : "md:w-[calc(100vw-90px)] lg:w-[calc(100vw-90px)]";

    return (
        <div className="min-h-screen xl:flex">
            {/* Sidebar and Backdrop */}
            <AppSidebar />
            <Backdrop />
            {/* Main Content Area */}
            <div
                className={`flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
            >
                {/* Header */}
                <AppHeader />
                {/* Page Content */}
                <div className={`p-2 md:p-4 mx-auto ${mainContentWidth}`}>{children}</div>
            </div>
        </div>
    );
}