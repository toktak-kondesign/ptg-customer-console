'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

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

                // Set data in localStorage with all user properties
                localStorage.setItem('user', JSON.stringify({
                    username: userData.username,
                    name: userData.name,
                    role: userData.role,
                    user_id: userData.user_id || '',
                    email: userData.email || '',
                    user_name: userData.user_name || '',
                    group_id: userData.group_id || '',
                    group_name: userData.group_name || '',
                    is_admin: userData.is_admin || 0,
                    department_id: userData.department_id || '',
                    department_name: userData.department_name || '',
                    company_id: userData.company_id || '',
                    part_id: userData.part_id || '',
                    company_name: userData.company_name || '',
                    running_no: userData.running_no || 0,
                    profile_image: userData.profile_image || ''
                }));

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
