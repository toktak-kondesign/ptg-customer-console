"use client";
import React, { useEffect, useState } from "react";
import { getAccessToken, getRefreshToken } from "@/services/authStorage";

export default function TokenCheckPage() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID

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
