// components/SidebarMenuItems.tsx
import React from "react";
import Link from "next/link";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import { ChevronRightIcon } from "../../icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCaretRight } from "@fortawesome/free-solid-svg-icons";
import { NavItem } from "../../utils/menuTransformer";

interface SidebarMenuItemsProps {
  navItems: NavItem[];
  menuType: string;
  isExpanded: boolean;
  isMobileOpen: boolean;
  isHovered: boolean;
  openSubmenu: { type: string; index: number } | null;
  subMenuRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  subMenuHeight: Record<string, number>;
  isActive: (path: string) => boolean;
  handleSubmenuToggle: (index: number, menuType: string) => void;
}

export const SidebarMenuItems: React.FC<SidebarMenuItemsProps> = ({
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
}) => {
  return (
    <ul className="flex flex-col gap-2">
      {navItems.map((nav, index) => (
        <li key={nav.name} className="text-overflow-ellipsis text-nowrap">
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              disabled={nav.disabled}
              className={`menu-item group  ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
              } ${nav.disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <span
                className={` ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <Tooltip content={nav.name}>
                  <span
                    className={`menu-item-text whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px]`}
                  >
                    {nav.name}
                  </span>
                </Tooltip>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronRightIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 absolute -right-[3px] ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "rotate-90 text-brand-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                } ${nav.disabled ? "opacity-50 pointer-events-none" : ""}`}
              >
                <span
                  className={`${
                    isActive(nav.path)
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <Tooltip content={nav.name}>
                    <span
                      className={`menu-item-text whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px]`}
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
                    : "0px",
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
                            <span className="whitespace-nowrap overflow-hidden text-ellipsis max-w-[185px] inline-block">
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
                                    ? "menu-dropdown-item-active"
                                    : "menu-dropdown-item-inactive"
                                } ${
                                  nestedItem.disabled
                                    ? "opacity-50 pointer-events-none"
                                    : ""
                                }`}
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
                                          ? "menu-dropdown-badge-active"
                                          : "menu-dropdown-badge-inactive"
                                      } menu-dropdown-badge`}
                                    >
                                      new
                                    </span>
                                  )}
                                  {nestedItem.pro && (
                                    <span
                                      className={`ml-auto ${
                                        isActive(nestedItem.path)
                                          ? "menu-dropdown-badge-active"
                                          : "menu-dropdown-badge-inactive"
                                      } menu-dropdown-badge`}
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
                              ? "menu-dropdown-item-active"
                              : "menu-dropdown-item-inactive"
                          } ${
                            subItem.disabled
                              ? "opacity-50 pointer-events-none"
                              : ""
                          }`}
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
                                    ? "menu-dropdown-badge-active"
                                    : "menu-dropdown-badge-inactive"
                                } menu-dropdown-badge`}
                              >
                                new
                              </span>
                            )}
                            {subItem.pro && (
                              <span
                                className={`ml-auto ${
                                  isActive(subItem.path)
                                    ? "menu-dropdown-badge-active"
                                    : "menu-dropdown-badge-inactive"
                                } menu-dropdown-badge`}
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
};
