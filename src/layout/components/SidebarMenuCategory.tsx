// components/SidebarMenuCategory.tsx
"use client";
import React from "react";
import { useSidebar } from "../context/SidebarContext";
import { SidebarMenuItems } from "./SidebarMenuItems";
import { HorizontaLDots } from "./HorizontaLDots"; // สมมติว่ามี Component นี้อยู่

interface SidebarMenuCategoryProps {
  category: {
    id: string;
    title: string;
    items: any[]; // หรือระบุ Type ที่ชัดเจน
  };
  menuType: string;
  openSubmenu: { type: string; index: number } | null;
  subMenuRefs: React.RefObject<Record<string, HTMLDivElement | null>>;
  subMenuHeight: Record<string, number>;
  isActive: (path: string) => boolean;
  handleSubmenuToggle: (index: number, menuType: string) => void;
}

const SidebarMenuCategory: React.FC<SidebarMenuCategoryProps> = ({
  category,
  menuType,
  openSubmenu,
  subMenuRefs,
  subMenuHeight,
  isActive,
  handleSubmenuToggle,
}) => {
  const { isExpanded, isMobileOpen, isHovered } = useSidebar();
  const navItems = category.items; // Assuming transformMenuItems is done in AppSidebar

  return (
    <div>
      <h2 className="mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white">
        {isExpanded || isHovered || isMobileOpen ? (
          category.title || ""
        ) : (
          <HorizontaLDots />
        )}
      </h2>
      <SidebarMenuItems
        {...{
          navItems,
          menuType,
          isExpanded,
          isMobileOpen,
          isHovered,
          openSubmenu,
          subMenuRefs,
          subMenuHeight,
          isActive,
          handleSubmenuToggle,
        }}
      />
    </div>
  );
};

export default SidebarMenuCategory;
