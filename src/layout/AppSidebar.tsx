// Refactored AppSidebar.tsx
'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSidebar } from '@/context/SidebarContext';
import { transformMenuItems } from '@/utils/menuTransformer';
import { SidebarMenuItems } from './components/SidebarMenuItems';
import LoadingScreen from '@/components/common/LoadingScreen';
import { HorizontaLDots } from '../icons';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/auth/AuthContext';

// Define types for menu items from JSON
type MenuItem = {
  title: string;
  icon?: string;
  link?: string;
  items?: SubMenuItem[];
  disabled?: boolean;
};

type SubMenuItem = {
  title: string;
  link?: string;
  badge?: string;
  disabled?: boolean;
  items?: SubMenuItem[];
};

type MenuCategory = {
  system_id: number;
  id: string;
  title: string;
  items: MenuItem[];
};

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  disabled?: boolean;
  subItems?: {
    name: string;
    path: string;
    pro?: boolean;
    new?: boolean;
    disabled?: boolean;
    subItems?: {
      name: string;
      path: string;
      pro?: boolean;
      new?: boolean;
      disabled?: boolean;
    }[];
  }[];
};

const AppSidebar: React.FC = () => {
  const { user } = useAuth();
  const [logoUrl, setLogoUrl] = useState<string>('/images/logo/logo.png');
  const { sidebar, loading: sidebarLoading } = useAppData(); // Already contains menuPermission data
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [openSubmenu, setOpenSubmenu] = useState<{
    type: string;
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Set categories from context once loaded
  useEffect(() => {
    if (!sidebarLoading && sidebar?.categories) {
      setMenuCategories(sidebar.categories);
    }
  }, [sidebar, sidebarLoading]);
  useEffect(() => {
    setLogoUrl(user?.logo || '/images/logo/logo.png');
  }, [user]);

  // Check if path is active (exact match or child routes)
  const isActive = useCallback(
    (path: string) => {
      if (path === pathname) return true; // Exact match

      // For parent routes with child pages, check if current path starts with menu path
      // Only match if path is a parent path (not just any prefix)
      if (path !== '/' && pathname.startsWith(path + '/')) {
        return true;
      }

      return false;
    },
    [pathname],
  );
  useEffect(() => {
    // Check if the current path matches any submenu item
    let submenuMatched = false;
    const menuTypes = ['main', 'configurations', 'permissions'];

    menuTypes.forEach((menuType) => {
      let items: NavItem[];
      switch (menuType) {
        case 'main':
          items = navItems;
          break;
        case 'configurations':
          items = configurationItems;
          break;
        case 'permissions':
          items = permissionItems;
          break;
        default:
          items = [];
      }

      items.forEach((nav, index) => {
        if (nav.subItems) {
          // Check for direct submenu items
          for (const subItem of nav.subItems) {
            // Check the link of this subitem
            if (subItem.path && isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType,
                index,
              });
              submenuMatched = true;
              break;
            }

            // Check nested subitems if they exist
            if (subItem.subItems) {
              for (const nestedItem of subItem.subItems) {
                if (isActive(nestedItem.path)) {
                  setOpenSubmenu({
                    type: menuType,
                    index,
                  });
                  submenuMatched = true;
                  break;
                }
              }
              if (submenuMatched) break;
            }
          }
        }
      });
    });

    // If no submenu item matches, close the open submenu
    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isActive]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prev) => ({
          ...prev,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: string) => {
    setOpenSubmenu((prev) =>
      prev?.type === menuType && prev.index === index ? null : { type: menuType, index },
    );
  };

  // Split menu categories
  const navItems = transformMenuItems(menuCategories.find((c) => c.id === 'main')?.items || []);
  const configurationItems = transformMenuItems(
    menuCategories.find((c) => c.id === 'configurations')?.items || [],
  );
  const permissionItems = transformMenuItems(
    menuCategories.find((c) => c.id === 'permissions')?.items || [],
  );
  const reportsItems = transformMenuItems(
    menuCategories.find((c) => c.id === 'reports')?.items || [],
  );
  const reportsConstructionItems = transformMenuItems(
    menuCategories.find((c) => c.id === 'reportsConstruct')?.items || [],
  );

  if (sidebarLoading) {
    return <LoadingScreen />;
  }

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200
        ${isExpanded || isMobileOpen ? 'w-[290px]' : isHovered ? 'w-[290px]' : 'w-[90px]'}
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex ${!isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'}`}
      >
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <Image
                className="dark:hidden"
                src={logoUrl}
                // src="/images/logo/logo.svg"
                alt="Logo"
                width={150}
                height={40}
                priority
                style={{ height: 'auto' }}
              />
              <Image
                className="hidden dark:block"
                src={logoUrl}
                // src="/images/logo/logo-dark.svg"
                alt="Logo"
                width={150}
                height={40}
                priority
                style={{ height: 'auto' }}
              />
            </>
          ) : (
            <Image
              src={logoUrl}
              // src="/images/logo/logo-icon.svg"
              alt="Logo"
              width={32}
              height={32}
              priority
              style={{ height: 'auto' }}
            />
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-2">
            {/* Main Menu */}
            {menuCategories.length > 0 && (
              <div>
                <h2 className="mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white">
                  {isExpanded || isHovered || isMobileOpen ? (
                    menuCategories.find((cat) => cat.id === 'main')?.title || 'เมนูหลัก'
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                <SidebarMenuItems
                  {...{
                    navItems,
                    menuType: 'main',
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
            )}

            {/* Configuration Menu */}
            {configurationItems.length > 0 && (
              <div>
                <h2 className="mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white">
                  {isExpanded || isHovered || isMobileOpen ? (
                    menuCategories.find((cat) => cat.id === 'configurations')?.title ||
                    'ตั้งค่าข้อมูลพื้นฐาน'
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                <SidebarMenuItems
                  {...{
                    navItems: configurationItems,
                    menuType: 'configurations',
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
            )}

            {/* Reports Menu */}
            {reportsItems.length > 0 && (
              <div>
                <h2 className="mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white">
                  {isExpanded || isHovered || isMobileOpen ? (
                    menuCategories.find((cat) => cat.id === 'reports')?.title || 'รายงาน'
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                <SidebarMenuItems
                  {...{
                    navItems: reportsItems,
                    menuType: 'reports',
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
            )}
            {reportsConstructionItems.length > 0 && (
              <div>
                <h2 className="mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white">
                  {isExpanded || isHovered || isMobileOpen ? (
                    menuCategories.find((cat) => cat.id === 'reportsConstructionItems')?.title ||
                    'รายงานงานอาคารและก่อสร้าง'
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                <SidebarMenuItems
                  {...{
                    navItems: reportsConstructionItems,
                    menuType: 'reports',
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
            )}

            {/* Permissions Menu */}
            {permissionItems.length > 0 && (
              <div>
                <h2 className="mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white">
                  {isExpanded || isHovered || isMobileOpen ? (
                    menuCategories.find((cat) => cat.id === 'permissions')?.title ||
                    'จัดการผู้ใช้งาน'
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                <SidebarMenuItems
                  {...{
                    navItems: permissionItems,
                    menuType: 'permissions',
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
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
