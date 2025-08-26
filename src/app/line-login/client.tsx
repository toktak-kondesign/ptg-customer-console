"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
import callApi, { API_BASE_URL } from '@/services/api';

// Define types for our state objects
type RequestParams = {
  method: 'direct' | 'liff.state';
  params?: {
    empCode: string;
    hashcode: string;
    serviceReqId: string;
    timestamp?: string | null;
    repairMode?: string;
  };
  raw?: string;
  decoded?: string;
};

// User type definition
type User = {
  id?: number;
  email?: string;
  username?: string;
  user_name?: string;
  name?: string;
  role?: string;
  permissions?: string[];
  // Add other possible user properties
  [key: string]: unknown;
};

type VerifyResponse = {
  valid: boolean;
  user: User;
  // Other verification response properties
  [key: string]: unknown;
};

type ResponseData = {
  access_token?: string;
  refresh_token?: string;
  user?: User;
  verification?: VerifyResponse;
  verificationError?: string;
  message?: string;
  // Other possible response properties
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
        const directRepairMode = searchParams.get('repairMode');

        let empCode: string | null = null;
        let hashcode: string | null = null;
        let serviceReqId: string | null = null;
        let usedMethod: 'direct' | 'liff.state' = 'direct';
        let repairMode: string | null = null;

        // Store the parameters for debugging
        const allParams = Object.fromEntries(searchParams.entries());
        console.log('All URL parameters:', allParams);

        // If direct parameters exist, use them
        if (directEmpCode && directHashcode && directServiceReqId && directRepairMode == 'normal') {
          empCode = directEmpCode;
          hashcode = directHashcode;
          serviceReqId = directServiceReqId;
          repairMode = directRepairMode;

          setRequestParams({
            method: usedMethod,
            params: { empCode, hashcode, serviceReqId, timestamp: directTimestamp, repairMode }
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
          const repairModeMatch = decodedState.match(/repairMode=([^&]+)/);

          empCode = empCodeMatch ? empCodeMatch[1] : null;
          hashcode = hashcodeMatch ? hashcodeMatch[1] : null;
          serviceReqId = serviceReqIdMatch ? serviceReqIdMatch[1] : null;
          repairMode = repairModeMatch ? repairModeMatch[1] : null;
        }

        if (!empCode || !hashcode || !serviceReqId) {
          setError('Missing required parameters');
          console.error('Missing parameters:', { empCode, hashcode, serviceReqId });
          return;
        }

        console.log('Extracted parameters:', { empCode, hashcode, serviceReqId });

        // Prepare the API request
        //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

        // Create the endpoint URL based on the method used
        let loginEndpoint;
        if (usedMethod === 'direct') {
          loginEndpoint = `${API_BASE_URL}v1/auth/login-line?empCode=${empCode}&hashcode=${hashcode}&serviceReq_id=${serviceReqId}&repairMode=${repairMode}`;
          if (directTimestamp) {
            console.log('Adding timestamp to login endpoint block1:', loginEndpoint);
            loginEndpoint += `&timestamp=${directTimestamp}`;
          }
        } else {
          const liffState = searchParams.get('liff.state');
          loginEndpoint = `${API_BASE_URL}v1/auth/login-line?liff.state=${encodeURIComponent(liffState!)}`;
          console.log('Adding timestamp to login endpoint block2:', loginEndpoint);
        }

        setApiUrl(loginEndpoint);
        console.log('Calling API endpoint using callApi:', loginEndpoint);

        try {
          // Use callApi for login
          console.log('Calling API with callApi function');
          const data = await callApi<ResponseData>(loginEndpoint, 'GET', null, {
            'Content-Type': 'application/json'
          });

          console.log('API response data:', data);
          setResponseData(data);

          if (data.access_token && data.refresh_token) {
            // Following the AuthContext implementation for token handling
            const domain = window.location.hostname;

            // Store tokens using the same key names as defined in authStorage.ts
            localStorage.setItem('accessToken', data.access_token);
            localStorage.setItem('refreshToken', data.refresh_token);

            // Now verify the token
            //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
            const verifyEndpoint = `${API_BASE_URL}v1/auth/verify`;

            console.log('Verifying token with endpoint:', verifyEndpoint);
            try {
              const verifyResponse = await callApi<VerifyResponse>(verifyEndpoint, 'GET', null, {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${data.access_token}`
              });

              console.log('Token verification result:', verifyResponse);

              if (verifyResponse.valid) {
                // Create a user object following the same structure as AuthContext
                const userData = {
                  // Using the actual username if available, or a default
                  username: empCode || 'line-user',
                  // Use user_name from verification or try to get from other fields
                  name: verifyResponse.user.user_name || verifyResponse.user.empName || empCode || 'User',
                  // Set role based on verification data or default to user
                  role: verifyResponse.user.role || 'user',
                  // Include all user properties from the verification
                  ...verifyResponse.user,
                  // Add tokens to user object to match expected structure
                  token: data.access_token,
                  access_token: data.access_token,
                  refresh_token: data.refresh_token
                };

                //{ "username": "kooptikorn", "name": "นายคุปติกร ดำเนิน", "role": "admin", "user_id": "4F5842F4-9E26-F011-B84B-B17262ACD1DC", "email": "adminptg@dev", "user_name": "นายคุปติกร ดำเนิน", "group_id": "14A86C63-D71C-F011-B84B-B17262ACD1DC", "group_name": "ผู้ดูแลระบบ (Super Admin)", "is_admin": 1, "department_id": "F983F6EE-6232-F011-B84C-DC208118931A", "department_name": "แผนก IT Development", "company_id": "41C600EA-08E2-4FB2-8710-BAE6FEDF2F67", "part_id": "110ADC0A-6032-F011-B84C-DC208118931A", "company_name": "บริษัท ผาทองทุ่งสง จำกัด", "running_no": 7, "profile_image": "20250629181057-Screen Shot 2568-06-29 at 17.59.28.png" }
                // Store user data in localStorage as done in AuthContext
                localStorage.setItem('user', JSON.stringify(userData));

                // Set cookies the same way as AuthContext
                Cookies.set('user', JSON.stringify(userData), {
                  expires: 7,
                  domain: domain === 'localhost' ? undefined : domain
                });

                // Still showing debug information
                setResponseData({
                  ...data,
                  verification: verifyResponse,
                  userData: userData
                });

                // Add a small delay before redirecting to ensure localStorage is set
                setTimeout(() => {
                  console.log('Redirecting to approval page with localStorage:', {
                    user: localStorage.getItem('user'),
                    accessToken: localStorage.getItem('accessToken'),
                    refreshToken: localStorage.getItem('refreshToken'),
                    serviceReqId
                  });
                  // Redirect to the approval page with serviceReqId
                  if (repairMode === 'normal') {
                    router.push(`/lineApprove/${serviceReqId}`);
                  } else if (repairMode === 'external') {
                    router.push(`/lineExternalApprove/${serviceReqId}`);
                  }
                }, 500);
              } else {
                console.error('Token verification failed - not valid');
                setResponseData({
                  ...data,
                  verification: verifyResponse,
                  verificationError: 'Token verification returned not valid'
                });
              }
            } catch (verifyError) {
              console.error('Token verification failed:', verifyError);
              setResponseData({
                ...data,
                verificationError: 'Token verification failed'
              });
            }
          }
        } catch (error) {
          console.error('Login failed:', error);

          // Type assertion to use our ApiError interface
          const apiError = error as ApiError;

          // Try to get status and error message from the error object
          const status = apiError.response?.status || 'Unknown';
          const errorMessage = apiError.response?.data?.message || apiError.message || '';

          setError(`เข้าสู่ระบบไม่สำเร็จ: ${status} ${errorMessage}`);
          return;
        }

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
    <>
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
        <div className="flex justify-center flex-col items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mb-2"></div>
          <p className="text-gray-600">กำลังตรวจสอบข้อมูล กรุณารอสักครู่...</p>
        </div>
      </div>
      {/* // <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
    //   <div className="bg-white shadow-lg rounded-lg p-8 max-w-xl w-full">
    //     <div className="flex flex-col items-center">
    //       <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
    //       <p className="text-gray-600">กำลังตรวจสอบข้อมูล กรุณารอสักครู่...</p>

    //       <p className="font-medium mt-4">Request Parameters:</p>
    //       {requestParams && (
    //         <pre className="bg-gray-100 p-3 mt-2 rounded text-xs overflow-auto max-h-40 w-full">
    //           {JSON.stringify(requestParams, null, 2)}
    //         </pre>
    //       )}
 */}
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

      {/*
    //     </div>
    //   </div>
              // </div> */}
    </>
  );
}
