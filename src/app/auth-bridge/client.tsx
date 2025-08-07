'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

// Function to decode JWT token
function decodeJwtToken(token: string) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));

        return JSON.parse(jsonPayload);
    } catch (error) {
        console.error('Error decoding token:', error);
        return null;
    }
}

export default function ClientAuthBridge() {
    const searchParams = useSearchParams();

    useEffect(() => {
        try {
            const data = searchParams.get('data');
            const redirectPath = searchParams.get('redirect') || '/dashboard';

            if (data) {
                // Decode and parse the data
                const userData = JSON.parse(atob(data));
                console.log('Auth data received:', userData);

                // Decode the JWT token to extract user information
                const tokenData = decodeJwtToken(userData.access_token);
                console.log('Decoded token data:', tokenData);

                // Set data in localStorage matching exactly the User type from AuthContext
                const userForStorage = {
                    username: userData.username || '',
                    name: userData.user_name || tokenData?.user_name || '',
                    role: userData.role || '',
                    user_id: userData.user_id || tokenData?.uid || '',
                    email: userData.email || tokenData?.email || '',
                    user_name: userData.user_name || tokenData?.user_name || '',
                    group_id: userData.group_id || tokenData?.group_id || '',
                    group_name: userData.group_name || tokenData?.group_name || '',
                    department_id: userData.department_id || tokenData?.department_id || null,
                    department_name: userData.department_name || tokenData?.department_name || null,
                    company_id: userData.company_id || tokenData?.company_id || '',
                    company_name: userData.company_name || tokenData?.company_name || '',
                    is_admin: userData.is_admin || tokenData?.is_admin || 0,
                    profile_image: userData.profile_image || tokenData?.profile_image || '',
                    running_no: userData.running_no || tokenData?.user_running_no || 0
                };

                console.log('Storing user data:', userForStorage);
                localStorage.setItem('user', JSON.stringify(userForStorage));

                // Set the cookie in the format that middleware expects
                // Using js-cookie would be better but this direct approach should work
                // The key thing is to NOT use encodeURIComponent for the whole JSON string
                // as the middleware can't decode it properly
                document.cookie = `user=${JSON.stringify(userForStorage)}; path=/; max-age=${60 * 60 * 24 * 7}`; // 7 days expiry

                localStorage.setItem('access_token', userData.access_token);
                localStorage.setItem('refresh_token', userData.refresh_token);

                console.log('Auth data stored, redirecting to:', redirectPath);

                // Redirect to the final destination after a short delay
                // setTimeout(() => {
                //     window.location.href = redirectPath;
                // }, 500);
            } else {
                console.log('No auth data found, redirecting to login');
                // setTimeout(() => {
                //     window.location.href = '/login';
                // }, 500);
            }
        } catch (error) {
            console.error('Error processing authentication data:', error);
            // setTimeout(() => {
            //     window.location.href = '/login';
            // }, 500);
        }
    }, [searchParams]);

    return (
        <p className="text-lg">Authenticating, please wait...</p>
    );
}
