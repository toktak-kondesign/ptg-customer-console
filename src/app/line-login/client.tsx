"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';

export default function LineLoginClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const processLineLogin = async () => {
      try {
        // Get the original URL parameters
        const liffState = searchParams.get('liff.state');
        
        if (!liffState) {
          setError('Invalid URL parameters');
          return;
        }
        
        // Decode the liff.state parameter
        const decodedState = decodeURIComponent(liffState);
        
        // Extract parameters from the decoded state
        const empCodeMatch = decodedState.match(/empCode=([^&]+)/);
        const hashcodeMatch = decodedState.match(/hashcode=([^&]+)/);
        const serviceReqIdMatch = decodedState.match(/serviceReq_id=([^&]+)/);
        
        const empCode = empCodeMatch ? empCodeMatch[1] : null;
        const hashcode = hashcodeMatch ? hashcodeMatch[1] : null;
        const serviceReqId = serviceReqIdMatch ? serviceReqIdMatch[1] : null;
        
        if (!empCode || !hashcode || !serviceReqId) {
          setError('Missing required parameters');
          console.error('Missing parameters:', { empCode, hashcode, serviceReqId });
          return;
        }
        
        console.log('Extracted parameters:', { empCode, hashcode, serviceReqId });
        
        // Since the API expects a GET request with these parameters in the URL,
        // we'll forward directly to the backend
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
        const loginEndpoint = `${API_BASE_URL}/v1/auth/login-line?liff.state=${encodeURIComponent(liffState)}`;
        
        console.log('Redirecting to API endpoint:', loginEndpoint);
        
        const response = await fetch(loginEndpoint);
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('Login failed:', response.status, errorData);
          setError(`เข้าสู่ระบบไม่สำเร็จ: ${response.status}`);
          return;
        }
        
        const data = await response.json();
        console.log('Login successful, response:', data);
        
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
      } catch (error) {
        console.error('Error processing Line login:', error);
        setError('เกิดข้อผิดพลาดในการประมวลผล');
      }
    };
    
    processLineLogin();
  }, [searchParams, router]);
  
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white shadow-lg rounded-lg p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold text-center mb-6">กำลังประมวลผลการเข้าสู่ระบบ</h1>
        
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
        ) : (
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-gray-600">กำลังตรวจสอบข้อมูล กรุณารอสักครู่...</p>
          </div>
        )}
      </div>
    </div>
  );
}
