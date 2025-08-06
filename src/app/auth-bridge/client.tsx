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

                // Set data in localStorage
                localStorage.setItem('user', JSON.stringify({
                    username: userData.username,
                    name: userData.name,
                    role: userData.role,
                }));

                localStorage.setItem('access_token', userData.access_token);
                localStorage.setItem('refresh_token', userData.refresh_token);

                console.log('Auth data stored, redirecting to:', redirectPath);

                // Redirect to the final destination after a short delay
                // setTimeout(() => {
                //     window.location.href = redirectPath;
                // }, 100);
            } else {
                console.log('No auth data found, redirecting to login');
                // setTimeout(() => {
                //     window.location.href = '/login';
                // }, 100);
            }
        } catch (error) {
            console.error('Error processing authentication data:', error);
            // setTimeout(() => {
            //     window.location.href = '/login';
            // }, 100);
        }
    }, [searchParams]);

    return (
        <p className="text-lg">Authenticating, please wait...</p>
    );
}
