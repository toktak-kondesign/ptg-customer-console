"use client";
import React, { useEffect, useState } from "react";
import { getAccessToken, getRefreshToken } from "@/services/authStorage";

export default function TokenCheckPage() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);

  // ตรวจสอบโดเมนแทน environment variable
  const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || 'kdsdev.ptgpms.com';
  const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || 'ptgpms.com';

  const liffId_DEV = process.env.NEXT_PUBLIC_LIFF_ID_DEV || '1657442827-Gn0xNNqq';
  const liffId_PROD = process.env.NEXT_PUBLIC_LIFF_ID_PROD || '1657602140-AKmXkNYr';

  const getApiBaseUrl = () => {
    // ตรวจสอบว่าอยู่ใน client-side หรือไม่
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;

      if (hostname === 'localhost' || hostname.includes('127.0.0.1')) {
        return `https://www.${DOMAIN_DEV}/api/`;
      } else if (hostname.includes(DOMAIN_DEV)) {
        return `https://www.${DOMAIN_DEV}/api/`;
      } else {
        return `https://www.${DOMAIN_PROD}/api/`;
      }
    } else {
      // กรณีอยู่ใน server-side


      // ใช้งาน
      logger.log('is dev', process.env.NEXT_PUBLIC_ENV);

      return process.env.NEXT_PUBLIC_ENV === 'development'
        ? `https://www.${DOMAIN_DEV}/api/`
        : `https://www.${DOMAIN_PROD}/api/`;
    }
  };

  // ใช้งาน
  // const API_BASE_URL: string = getApiBaseUrl();

  // เลือก LIFF ID ตาม domain
  const getLiffId = () => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;

      if (hostname === 'localhost' || hostname.includes('127.0.0.1') || hostname.includes(DOMAIN_DEV)) {
        return liffId_DEV;
      } else {
        return liffId_PROD;
      }
    } else {
      // กรณี server-side
      return process.env.NEXT_PUBLIC_ENV === 'development' ? liffId_DEV : liffId_PROD;
    }
  };

  const liffId = getLiffId();

  /* init line liff */
  useEffect(() => {
    // Define async function inside
    const initLiff = async () => {
      const liff = (await import('@line/liff')).default
      try {
        await liff.init({ liffId });
      } catch (error) {
        console.error('liff init error', error instanceof Error ? error.message : 'Unknown error occurred');
      }
      if (!liff.isLoggedIn()) {
        liff.login();
      }
    }

    // Call the async function
    initLiff();
  }, [liffId]) // Add empty dependency array to run only once
  /* init line liff */

  useEffect(() => {
    // Get tokens from localStorage
    const access = getAccessToken();
    const refresh = getRefreshToken();

    setAccessToken(access);
    setRefreshToken(refresh);

    // Log tokens to console for debugging
    console.log("Access Token:", access);
    console.log("Refresh Token:", refresh);
  }, []);

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold mb-6">Token Verification Page</h1>

        <div className="space-y-6">
          <div className="border p-4 rounded-md">
            <h2 className="text-lg font-medium mb-2">Access Token:</h2>
            <div className="bg-gray-100 p-3 rounded overflow-auto max-h-48">
              <code className="text-sm break-all whitespace-pre-wrap">{accessToken || "No access token found"}</code>
            </div>
          </div>

          <div className="border p-4 rounded-md">
            <h2 className="text-lg font-medium mb-2">Refresh Token:</h2>
            <div className="bg-gray-100 p-3 rounded overflow-auto max-h-48">
              <code className="text-sm break-all whitespace-pre-wrap">{refreshToken || "No refresh token found"}</code>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-md">
            <h2 className="text-lg font-medium text-yellow-700 mb-2">Debug Information:</h2>
            <p className="text-yellow-600">
              The page has stopped execution after displaying tokens. Check the browser console for more details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
