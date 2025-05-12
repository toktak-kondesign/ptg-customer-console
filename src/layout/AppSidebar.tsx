'use client';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSidebar } from '../context/SidebarContext';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import {
  BoxCubeIcon,
  CalenderIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  PieChartIcon,
  PlugInIcon,
  TableIcon,
  UserCircleIcon,
  TaskIcon,
  ChevronRightIcon,
} from '../icons/index';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBusinessTime,
  faListCheck,
  faScrewdriverWrench,
  faPeopleGroup,
  faUserGear,
  faPeopleRoof,
  faPeopleCarryBox,
  faPersonShelter,
  faClockRotateLeft,
  faBuildingUser,
  faPenToSquare,
  faObjectGroup,
  faWrench,
  faKeyboard,
  faShapes,
  faNewspaper,
  faWallet,
  faTruckFast,
  faChartLine,
  faClock,
  faBuildingCircleCheck,
  faSwatchbook,
  faGrip,
  faCaretRight,
} from '@fortawesome/free-solid-svg-icons';
import callApi from '@/services/api';
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  clearAllTokens,
} from '@/services/authStorage';
// Import sidebar menu data
// import sidebarMenuData from '../data/sidebar-menu.json';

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

// Transform string icon names to React components
const getIconComponent = (iconName: string | undefined): React.ReactNode => {
  if (!iconName) return <HorizontaLDots />;

  switch (iconName) {
    case 'GridIcon':
      return <GridIcon />;
    case 'CalenderIcon':
      return <CalenderIcon />;
    case 'UserCircleIcon':
      return <UserCircleIcon />;
    case 'ListIcon':
      return <ListIcon />;
    case 'TableIcon':
      return <TableIcon />;
    case 'PageIcon':
      return <PageIcon />;
    case 'PieChartIcon':
      return <PieChartIcon />;
    case 'BoxCubeIcon':
      return <BoxCubeIcon />;
    case 'PlugInIcon':
      return <PlugInIcon />;
    case 'HorizontaLDots':
      return <HorizontaLDots />;
    case 'TaskIcon':
      return <TaskIcon />;
    case 'faBusinessTime':
      return <FontAwesomeIcon icon={faBusinessTime} />;
    case 'faListCheck':
      return <FontAwesomeIcon icon={faListCheck} />;
    case 'faScrewdriverWrench':
      return <FontAwesomeIcon icon={faScrewdriverWrench} />;
    case 'faPeopleGroup':
      return <FontAwesomeIcon icon={faPeopleGroup} />;
    case 'faUserGear':
      return <FontAwesomeIcon icon={faUserGear} />;
    case 'faPeopleRoof':
      return <FontAwesomeIcon icon={faPeopleRoof} />;
    case 'faPeopleCarryBox':
      return <FontAwesomeIcon icon={faPeopleCarryBox} />;
    case 'faPersonShelter':
      return <FontAwesomeIcon icon={faPersonShelter} />;
    case 'faClockRotateLeft':
      return <FontAwesomeIcon icon={faClockRotateLeft} />;
    case 'faBuildingUser':
      return <FontAwesomeIcon icon={faBuildingUser} />;
    case 'faPenToSquare':
      return <FontAwesomeIcon icon={faPenToSquare} />;
    case 'faObjectGroup':
      return <FontAwesomeIcon icon={faObjectGroup} />;
    case 'faWrench':
      return <FontAwesomeIcon icon={faWrench} />;
    case 'faKeyboard':
      return <FontAwesomeIcon icon={faKeyboard} />;
    case 'faShapes':
      return <FontAwesomeIcon icon={faShapes} />;
    case 'faNewspaper':
      return <FontAwesomeIcon icon={faNewspaper} />;
    case 'faWallet':
      return <FontAwesomeIcon icon={faWallet} />;
    case 'faTruckFast':
      return <FontAwesomeIcon icon={faTruckFast} />;
    case 'faChartLine':
      return <FontAwesomeIcon icon={faChartLine} />;
    case 'faClock':
      return <FontAwesomeIcon icon={faClock} />;
    case 'faBuildingCircleCheck':
      return <FontAwesomeIcon icon={faBuildingCircleCheck} />;
    case 'faSwatchbook':
      return <FontAwesomeIcon icon={faSwatchbook} />;
    case 'faGrip':
      return <FontAwesomeIcon icon={faGrip} />;
    default:
      return <HorizontaLDots />;
  }
};

// Transform JSON menu data to the format needed for the sidebar
const transformMenuItems = (menuItems: MenuItem[]): NavItem[] => {
  return menuItems.map((item) => {
    const navItem: NavItem = {
      name: item.title,
      icon: getIconComponent(item.icon),
      disabled: item.disabled,
    };

    if (item.link) {
      navItem.path = item.link;
    }

    if (item.items && item.items.length > 0) {
      navItem.subItems = item.items.map((subItem) => {
        const transformedSubItem: {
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
        } = {
          name: subItem.title,
          path: subItem.link || '',
          disabled: subItem.disabled,
        };

        if (subItem.badge === 'pro') {
          transformedSubItem.pro = true;
        }

        if (subItem.badge === 'new') {
          transformedSubItem.new = true;
        }

        if (subItem.items && subItem.items.length > 0) {
          transformedSubItem.subItems = subItem.items.map((nestedSubItem) => ({
            name: nestedSubItem.title,
            path: nestedSubItem.link || '',
            pro: nestedSubItem.badge === 'pro',
            new: nestedSubItem.badge === 'new',
            disabled: nestedSubItem.disabled,
          }));
        }

        return transformedSubItem;
      });
    }

    return navItem;
  });
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
// Get menu items from JSON data
let menuCategories: MenuCategory[] = [];

if (getAccessToken()) {
  const sidebarMenuData = await callApi<any>(`${API_BASE_URL}/v1/menuPermission`, 'GET');
  menuCategories = sidebarMenuData.categories;
}

console.log('menuCategories', menuCategories);

// Map to store transformed menu items by category ID
const menuItemsByCategory: Record<string, NavItem[]> = {};

// Transform all categories
menuCategories.forEach((category) => {
  menuItemsByCategory[category.id] = transformMenuItems(category.items);
});

// Get main menu items and other categories
const navItems = menuItemsByCategory['main'] || [];
const configurationItems = menuItemsByCategory['configurations'] || [];
const permissionItems = menuItemsByCategory['permissions'] || [];
const reportsItems = menuItemsByCategory['reports'] || [];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const renderMenuItems = (navItems: NavItem[], menuType: string) => (
    <ul className="flex flex-col gap-2">
      {navItems.map((nav, index) => (
        <li key={nav.name} className="text-overflow-ellipsis text-nowrap">
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              disabled={nav.disabled}
              className={`menu-item group  ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? 'menu-item-active'
                  : 'menu-item-inactive'
              } cursor-pointer ${
                !isExpanded && !isHovered ? 'lg:justify-center' : 'lg:justify-start'
              } ${nav.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={` ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? 'menu-item-icon-active'
                    : 'menu-item-icon-inactive'
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <Tooltip content={nav.name}>
                  <span
                    className={`menu-item-text whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px]`}
                    // title={nav.name}
                  >
                    {nav.name}
                  </span>
                </Tooltip>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronRightIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 absolute -right-[3px] ${
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? 'rotate-90 text-brand-500'
                      : ''
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? 'menu-item-active' : 'menu-item-inactive'
                } ${nav.disabled ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <span
                  className={`${
                    isActive(nav.path) ? 'menu-item-icon-active' : 'menu-item-icon-inactive'
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <Tooltip content={nav.name}>
                    <span
                      className={`menu-item-text whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px]`}
                      // title={nav.name}
                    >
                      {nav.name}
                    </span>
                  </Tooltip>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : '0px',
              }}
            >
              <ul className="mt-2 space-y-1 ml-6">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    {subItem.subItems ? (
                      <div className="mb-2">
                        <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">
                          <FontAwesomeIcon
                            icon={faCaretRight}
                            className="text-gray-500 dark:text-gray-400 mr-0"
                            width={12}
                            height={12}
                          />
                          <Tooltip content={subItem.name}>
                            <span
                              className="whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px] inline-block"
                              // title={subItem.name}
                            >
                              {subItem.name}
                            </span>
                          </Tooltip>
                        </span>
                        <ul className="space-y-1 ml-1">
                          {subItem.subItems.map((nestedItem) => (
                            <li key={nestedItem.name}>
                              <FontAwesomeIcon
                                icon={faCaretRight}
                                className="text-gray-500 dark:text-gray-400 mr-0"
                                width={12}
                                height={12}
                              />
                              <Link
                                href={nestedItem.path}
                                className={`menu-dropdown-item ${
                                  isActive(nestedItem.path)
                                    ? 'menu-dropdown-item-active'
                                    : 'menu-dropdown-item-inactive'
                                } ${nestedItem.disabled ? 'opacity-50 pointer-events-none' : ''}`}
                              >
                                <Tooltip content={nestedItem.name}>
                                  <span
                                    className="whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px] inline-block"
                                    title={nestedItem.name}
                                  >
                                    {nestedItem.name}
                                  </span>
                                </Tooltip>
                                <span className="flex items-center gap-1 ml-auto">
                                  {nestedItem.new && (
                                    <span
                                      className={`ml-auto ${
                                        isActive(nestedItem.path)
                                          ? 'menu-dropdown-badge-active'
                                          : 'menu-dropdown-badge-inactive'
                                      } menu-dropdown-badge `}
                                    >
                                      new
                                    </span>
                                  )}
                                  {nestedItem.pro && (
                                    <span
                                      className={`ml-auto ${
                                        isActive(nestedItem.path)
                                          ? 'menu-dropdown-badge-active'
                                          : 'menu-dropdown-badge-inactive'
                                      } menu-dropdown-badge `}
                                    >
                                      pro
                                    </span>
                                  )}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <Tooltip content={subItem.name} side="top">
                        <Link
                          href={subItem.path}
                          className={`menu-dropdown-item flex items-center w-full ${
                            isActive(subItem.path)
                              ? 'menu-dropdown-item-active'
                              : 'menu-dropdown-item-inactive'
                          } ${subItem.disabled ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          <FontAwesomeIcon
                            icon={faCaretRight}
                            className="text-gray-500 dark:text-gray-400 mr-0 flex-shrink-0"
                            width={12}
                            height={12}
                          />
                          <span className="inline-block whitespace-nowrap overflow-hidden text-ellipsis max-w-[180px] pl-2">
                            {subItem.name}
                          </span>
                          <span className="flex items-center gap-1 ml-auto flex-shrink-0">
                            {subItem.new && (
                              <span
                                className={`ml-auto ${
                                  isActive(subItem.path)
                                    ? 'menu-dropdown-badge-active'
                                    : 'menu-dropdown-badge-inactive'
                                } menu-dropdown-badge `}
                              >
                                new
                              </span>
                            )}
                            {subItem.pro && (
                              <span
                                className={`ml-auto ${
                                  isActive(subItem.path)
                                    ? 'menu-dropdown-badge-active'
                                    : 'menu-dropdown-badge-inactive'
                                } menu-dropdown-badge `}
                              >
                                pro
                              </span>
                            )}
                          </span>
                        </Link>
                      </Tooltip>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: string;
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // const isActive = (path: string) => path === pathname;
  const isActive = useCallback((path: string) => path === pathname, [pathname]);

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
    // Set the height of the submenu items when the submenu is opened
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: string) => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (prevOpenSubmenu && prevOpenSubmenu.type === menuType && prevOpenSubmenu.index === index) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  // return (
  //   <aside
  //     className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200
  //       ${isExpanded || isMobileOpen ? 'w-[290px]' : isHovered ? 'w-[290px]' : 'w-[90px]'}
  //       ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
  //       lg:translate-x-0`}
  //     onMouseEnter={() => !isExpanded && setIsHovered(true)}
  //     onMouseLeave={() => setIsHovered(false)}
  //   >
  //     <div
  //       className={`py-8 flex  ${
  //         !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
  //       }`}
  //     >
  //       <Link href="/">
  //         {isExpanded || isHovered || isMobileOpen ? (
  //           <>
  //             <Image
  //               className="dark:hidden"
  //               src="/images/logo/logo.svg"
  //               alt="Logo"
  //               width={150}
  //               height={40}
  //               priority
  //               style={{ height: 'auto' }}
  //             />
  //             <Image
  //               className="hidden dark:block"
  //               src="/images/logo/logo-dark.svg"
  //               alt="Logo"
  //               width={150}
  //               height={40}
  //               priority
  //               style={{ height: 'auto' }}
  //             />
  //           </>
  //         ) : (
  //           <Image
  //             src="/images/logo/logo-icon.svg"
  //             alt="Logo"
  //             width={32}
  //             height={32}
  //             priority
  //             style={{ height: 'auto' }}
  //           />
  //         )}
  //       </Link>
  //     </div>
  //     <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
  //       <nav className="mb-6">
  //         <div className="flex flex-col gap-">
  //           {/* Main Menu */}
  //           <div>
  //             <h2
  //               className={`mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white ${
  //                 !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
  //               }`}
  //             >
  //               {isExpanded || isHovered || isMobileOpen ? (
  //                 menuCategories.find((cat) => cat.id === 'main')?.title || 'เมนูหลัก'
  //               ) : (
  //                 <HorizontaLDots />
  //               )}
  //             </h2>
  //             {renderMenuItems(navItems, 'main')}
  //           </div>

  //           {/* Configuration Menu */}
  //           {configurationItems.length > 0 && (
  //             <div>
  //               <h2
  //                 className={`mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white hover: text-r-400 ${
  //                   !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
  //                 }`}
  //               >
  //                 {isExpanded || isHovered || isMobileOpen ? (
  //                   menuCategories.find((cat) => cat.id === 'configurations')?.title ||
  //                   'ตั้งค่าข้อมูลพื้นฐาน'
  //                 ) : (
  //                   <HorizontaLDots />
  //                 )}
  //               </h2>
  //               {renderMenuItems(configurationItems, 'configurations')}
  //             </div>
  //           )}
  //           {/* Reports Menu */}
  //           {reportsItems.length > 0 && (
  //             <div>
  //               <h2
  //                 className={`mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white hover: text-r-400 ${
  //                   !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
  //                 }`}
  //               >
  //                 {isExpanded || isHovered || isMobileOpen ? (
  //                   menuCategories.find((cat) => cat.id === 'reports')?.title || 'รายงาน'
  //                 ) : (
  //                   <HorizontaLDots />
  //                 )}
  //               </h2>
  //               {renderMenuItems(reportsItems, 'reports')}
  //             </div>
  //           )}

  //           {/* Permissions Menu */}
  //           {permissionItems.length > 0 && (
  //             <div>
  //               <h2
  //                 className={`mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white ${
  //                   !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
  //                 }`}
  //               >
  //                 {isExpanded || isHovered || isMobileOpen ? (
  //                   menuCategories.find((cat) => cat.id === 'permissions')?.title ||
  //                   'จัดการผู้ใช้งาน'
  //                 ) : (
  //                   <HorizontaLDots />
  //                 )}
  //               </h2>
  //               {renderMenuItems(permissionItems, 'permissions')}
  //             </div>
  //           )}
  //         </div>
  //       </nav>
  //     </div>
  //   </aside>
  // );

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
                src="/images/logo/logo.svg"
                alt="Logo"
                width={150}
                height={40}
                priority
                style={{ height: 'auto' }}
              />
              <Image
                className="hidden dark:block"
                src="/images/logo/logo-dark.svg"
                alt="Logo"
                width={150}
                height={40}
                priority
                style={{ height: 'auto' }}
              />
            </>
          ) : (
            <Image
              src="/images/logo/logo-icon.svg"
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
            <div>
              <h2
                className={`mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white ${
                  !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
                }`}
              >
                {menuCategories.find((cat) => cat.id === 'main')?.title || 'เมนูหลัก'}
              </h2>
              {renderMenuItems(navItems, 'main')}
            </div>

            {/* Configuration Menu */}
            {configurationItems.length > 0 && (
              <div>
                <h2
                  className={`mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white hover: text-r-400 ${
                    !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
                  }`}
                >
                  {menuCategories.find((cat) => cat.id === 'configurations')?.title ||
                    'ตั้งค่าข้อมูลพื้นฐาน'}
                </h2>
                {renderMenuItems(configurationItems, 'configurations')}
              </div>
            )}

            {/* Reports Menu */}
            {reportsItems.length > 0 && (
              <div>
                <h2
                  className={`mb-4 mt-2 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white hover: text-r-400 ${
                    !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
                  }`}
                >
                  {menuCategories.find((cat) => cat.id === 'reports')?.title || 'รายงาน'}
                </h2>
                {renderMenuItems(reportsItems, 'reports')}
              </div>
            )}

            {/* Permissions Menu */}
            {permissionItems.length > 0 && (
              <div>
                <h2
                  className={`mb-4 mt-4 text-sm uppercase flex leading-[20px] bg-gray-500 rounded-lg px-4 py-2 text-white ${
                    !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
                  }`}
                >
                  {menuCategories.find((cat) => cat.id === 'permissions')?.title ||
                    'จัดการผู้ใช้งาน'}
                </h2>
                {renderMenuItems(permissionItems, 'permissions')}
              </div>
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
