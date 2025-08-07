"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
// Using direct fetch instead of callApi to prevent unwanted redirects
// import callApi from '@/services/api';

// Define types for our state objects
type RequestParams = {
  method: 'direct' | 'liff.state';
  params?: {
    empCode: string;
    hashcode: string;
    serviceReqId: string;
    timestamp?: string | null;
  };
  raw?: string;
  decoded?: string;
};

type ResponseData = {
  access_token?: string;
  refresh_token?: string;
  user?: {
    id: number;
    email?: string;
    name?: string;
    [key: string]: unknown;
  };
  message?: string;
  [key: string]: unknown;
};

// Define API error type
interface ApiError extends Error {
  response?: {
    status: number;
    data?: {
      message?: string;
      [key: string]: unknown;
    };
  };
}

export default function LineLoginClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [responseData, setResponseData] = useState<ResponseData | null>(null);
  const [requestParams, setRequestParams] = useState<RequestParams | null>(null);
  const [apiUrl, setApiUrl] = useState<string>("");

  useEffect(() => {
    const processLineLogin = async () => {
      try {

        //https://www.ptgpms.com/api/v1/auth/login-line?liff.state=%3FempCode%3D000833%26hashcode%3DPTG%25401634%26serviceReq_id%3D8AC862C4-2F11-4BB8-8FC3-06DF4317723B
        // Check for direct parameters first
        const directEmpCode = searchParams.get('empCode');
        const directHashcode = searchParams.get('hashcode');
        const directServiceReqId = searchParams.get('serviceReq_id');
        const directTimestamp = searchParams.get('timestamp');

        let empCode: string | null = null;
        let hashcode: string | null = null;
        let serviceReqId: string | null = null;
        let usedMethod: 'direct' | 'liff.state' = 'direct';

        // Store the parameters for debugging
        const allParams = Object.fromEntries(searchParams.entries());
        console.log('All URL parameters:', allParams);

        // If direct parameters exist, use them
        if (directEmpCode && directHashcode && directServiceReqId) {
          empCode = directEmpCode;
          hashcode = directHashcode;
          serviceReqId = directServiceReqId;

          setRequestParams({
            method: usedMethod,
            params: { empCode, hashcode, serviceReqId, timestamp: directTimestamp }
          });
        }
        // Otherwise try to use liff.state if it exists
        else {
          const liffState = searchParams.get('liff.state');

          if (!liffState) {
            setError('Invalid URL parameters: No direct parameters or liff.state found');
            return;
          }

          usedMethod = 'liff.state';
          // Decode the liff.state parameter
          const decodedState = decodeURIComponent(liffState);
          setRequestParams({
            method: usedMethod,
            raw: liffState,
            decoded: decodedState
          });

          // Extract parameters from the decoded state
          const empCodeMatch = decodedState.match(/empCode=([^&]+)/);
          const hashcodeMatch = decodedState.match(/hashcode=([^&]+)/);
          const serviceReqIdMatch = decodedState.match(/serviceReq_id=([^&]+)/);

          empCode = empCodeMatch ? empCodeMatch[1] : null;
          hashcode = hashcodeMatch ? hashcodeMatch[1] : null;
          serviceReqId = serviceReqIdMatch ? serviceReqIdMatch[1] : null;
        }

        if (!empCode || !hashcode || !serviceReqId) {
          setError('Missing required parameters');
          console.error('Missing parameters:', { empCode, hashcode, serviceReqId });
          return;
        }

        console.log('Extracted parameters:', { empCode, hashcode, serviceReqId });

        // Prepare the API request
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

        // Create the endpoint URL based on the method used
        let loginEndpoint;
        if (usedMethod === 'direct') {
          loginEndpoint = `${API_BASE_URL}/v1/auth/login-line?empCode=${empCode}&hashcode=${hashcode}&serviceReq_id=${serviceReqId}`;
          if (directTimestamp) {
            loginEndpoint += `&timestamp=${directTimestamp}`;
          }
        } else {
          const liffState = searchParams.get('liff.state');
          loginEndpoint = `${API_BASE_URL}/v1/auth/login-line?liff.state=${encodeURIComponent(liffState!)}`;
        }

        setApiUrl(loginEndpoint);
        console.log('Calling API endpoint using callApi:', loginEndpoint);

        try {
          // Using direct fetch instead of callApi to prevent unwanted redirects
          const response = await fetch(loginEndpoint, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            }
          });

          console.log('Response status:', response.status);
          console.log('Response headers:', Object.fromEntries(response.headers.entries()));

          const data = await response.json();
          console.log('API response data:', data);
          setResponseData(data);

          // No need to check response.ok here, we just want to see the response
        } catch (error) {
          console.error('Login failed:', error);
          return false;

          // Type assertion to use our ApiError interface
          const apiError = error as ApiError;

          // Try to get status and error message from the error object
          const status = apiError.response?.status || 'Unknown';
          const errorMessage = apiError.response?.data?.message || apiError.message || '';

          setError(`เข้าสู่ระบบไม่สำเร็จ: ${status} ${errorMessage}`);
          return;
        }

        // Stop here for debugging - don't redirect
        return false;

        /* 
        // This section is commented out for debugging purposes
        // When you want to re-enable redirection after debugging, uncomment this
        
        // Store authentication data
        if (data.access_token && data.refresh_token) {
          // Set cookies for auth
          const domain = window.location.hostname;

          // Store user data if available
          if (data.user) {
            const userForStorage = {
              ...data.user,
              token: data.access_token
            };

            localStorage.setItem('user', JSON.stringify(userForStorage));

            Cookies.set('user', JSON.stringify(userForStorage), {
              expires: 7,
              domain: domain === 'localhost' ? undefined : domain
            });
          }
          
          localStorage.setItem('access_token', data.access_token);
          localStorage.setItem('refresh_token', data.refresh_token);

          // Redirect to the approval page
          router.push(`/lineApprove/${serviceReqId}`);
        } else {
          setError('ไม่พบข้อมูลการยืนยันตัวตน');
        }
        */
      } catch (error) {
        console.error('Error processing Line login:', error);
        setError('เกิดข้อผิดพลาดในการประมวลผล');
      }
    };

    // Prevent redirection by capturing it in a local function
    processLineLogin().catch(err => {
      console.error('Error in processLineLogin:', err);
      setError(`เกิดข้อผิดพลาดในการประมวลผล: ${err.message || 'Unknown error'}`);
    });

    // Cleanup function to prevent any redirects
    return () => {
      // This is a cleanup function that runs when the component unmounts
      // or when the dependencies change
    };
  }, [searchParams, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white shadow-lg rounded-lg p-8 max-w-xl w-full">
        <h1 className="text-2xl font-bold text-center mb-6">Debug Line Login</h1>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            <p className="font-medium">เกิดข้อผิดพลาด</p>
            <p className="text-sm">{error}</p>
            <button
              className="mt-4 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded"
              onClick={() => window.location.href = '/login'}
            >
              กลับสู่หน้าเข้าสู่ระบบ
            </button>
          </div>
        ) : responseData ? (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
            <p className="font-medium">API Response Data:</p>
            <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto max-h-60">
              {JSON.stringify(responseData, null, 2)}
            </pre>

            <p className="font-medium mt-4">Request Parameters:</p>
            <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto max-h-40">
              {JSON.stringify(requestParams, null, 2)}
            </pre>

            <p className="font-medium mt-4">API URL:</p>
            <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto">
              {apiUrl}
            </pre>
            <p className="font-medium mt-4">RESPONSE DATA:</p>
            <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto">
              {JSON.stringify(responseData, null, 2)}
            </pre>

            <button
              className="mt-4 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded"
              onClick={() => window.location.href = '/login'}
            >
              กลับสู่หน้าเข้าสู่ระบบ
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-gray-600">กำลังตรวจสอบข้อมูล กรุณารอสักครู่...</p>

            <p className="font-medium mt-4">Request Parameters:</p>
            {requestParams && (
              <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto max-h-40 w-full">
                {JSON.stringify(requestParams, null, 2)}
              </pre>
            )}

            {apiUrl && (
              <>
                <p className="font-medium mt-4">API URL:</p>
                <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto w-full">
                  {apiUrl}
                </pre>
              </>
            )}
            {responseData && (
              <>
                <p className="font-medium mt-4">Response Data:</p>
                <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto w-full">
                  {JSON.stringify(responseData, null, 2)}
                </pre>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
