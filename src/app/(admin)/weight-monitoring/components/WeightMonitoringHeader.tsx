"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PTG_SITE_URL } from "@/services/api";
import {
  clearWeightMonitoringAuth,
  getPtgLoginUrl,
  getWeightMonitoringUser,
  type WeightMonitoringUser,
} from "@/services/weightMonitoringAuth";

export default function WeightMonitoringHeader() {
  const [user, setUser] = useState<WeightMonitoringUser | null>(null);
  const [imageError, setImageError] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(getWeightMonitoringUser());
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showMenu]);

  const handleLogout = () => {
    clearWeightMonitoringAuth();
    window.location.href = getPtgLoginUrl();
  };

  const displayName =
    typeof user?.personName === "string"
      ? user.personName
      : typeof user?.username === "string"
        ? user.username
        : "User";

  const displayCode =
    typeof user?.positionName === "string" ? user.positionName : "";

  const personImage =
    typeof user?.personCode === "string"
      ? `https://wn2013.ptg.co.th/Upload/Employee/${user.personCode}.jpg`
      : "";

  return (
    <header className="w-full">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200 dark:border-gray-700">
        <div className="mx-8 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo + Title */}
            <div className="flex items-center gap-3">
              <Image
                src="/images/logo/logo.svg"
                alt="PTG Logo"
                width={120}
                height={30}
                className="h-6 max-w-none"
                onError={() => setImageError(true)}
              />
              {/* <span className="text-gray-900 dark:text-white font-semibold text-lg hidden md:inline">
                Weight Monitoring
              </span> */}
            </div>

            {/* Contact Info + User */}
            <div className="flex items-center gap-12 lg:gap-12">
              {/* Contact info hidden on mobile/tablet */}
              <div className="hidden lg:flex items-center gap-12 text-sm text-center">
                <div>
                  <div className="text-gray-600 mb-1">Call Us</div>
                  <div className="font-semibold">
                    <a className="text-gray-900 dark:text-white" href="tel:1634">
                      1634
                    </a>
                  </div>
                </div>
                <div>
                  <div className="text-gray-600 mb-1">Email Us</div>
                  <div className="font-semibold">
                    <a className="text-gray-900 dark:text-white" href="mailto:cs@ptg.co.th">
                      cs@ptg.co.th
                    </a>
                  </div>
                </div>
                <div>
                  <div className="text-gray-600 mb-1">Global Certificate</div>
                  <div className="font-semibold text-gray-900 dark:text-white">
                    ISO 14001:2015
                  </div>
                </div>
              </div>

              {user && (
                <div
                  className="flex items-center gap-2 relative"
                  ref={menuRef}
                >
                  <div
                    className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center overflow-hidden border-2 border-[#c49d70] cursor-pointer"
                    onClick={() => setShowMenu(!showMenu)}
                  >
                    {personImage && !imageError ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={personImage}
                        alt={displayName}
                        className="w-full h-full object-cover"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <span className="text-white text-lg">👤</span>
                    )}
                  </div>
                  <div
                    className="cursor-pointer hidden sm:block"
                    onClick={() => setShowMenu(!showMenu)}
                  >
                    <div className="text-xs text-gray-900 dark:text-white">
                      {displayName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {displayCode}
                    </div>
                  </div>

                  {showMenu && (
                    <ul
                      className="absolute top-full right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-[150px] z-50 text-sm"
                      style={{ userSelect: "none" }}
                    >
                      <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer whitespace-nowrap">
                        <Link
                          href={`https://www.ptg.co.th/PTGWeb/home`}
                          className="block text-gray-700"
                        >
                          หน้าพนักงาน
                        </Link>
                      </li>
                      <li
                        className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer whitespace-nowrap text-red-600 dark:text-red-400"
                        onClick={handleLogout}
                      >
                        ออกจากระบบ
                      </li>
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Bar */}
      <nav className="bg-[#070625] text-white">
        <div className="container-header mx-auto">
          <ul className="flex items-center ml-4 gap-8 py-4 text-sm">
            <li>
              <a target="_blank" className="hover:text-yellow-400 transition-colors" href="https://www.ptg.co.th/Site/main">หน้าหลัก</a>
            </li>
            <li>
              <a className="hover:text-yellow-400 transition-colors" href="https://www.ptg.co.th/Site/product?l=RWqcGc9">สินค้าของเรา</a>
            </li>
            <li>
              <a className="hover:text-yellow-400 transition-colors" href="https://www.ptg.co.th/Site/AboutUs?l=380f7b35-5c00-438a-bff2-002d123ffbd8">เกี่ยวกับเรา</a>
            </li>
            <li>
              <a className="hover:text-yellow-400 transition-colors" href="https://www.ptg.co.th/Site/contact?l=3f9d9095-32e6-4065-85e8-49e78fa4293e">ติดต่อเรา</a>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
}
