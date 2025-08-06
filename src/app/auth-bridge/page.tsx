'use client';
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function AuthBridge() {
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        try {
            const data = searchParams.get('data');
            const redirectPath = searchParams.get('redirect') || '/dashboard';

            if (data) {
                // Decode and parse the data
                const userData = JSON.parse(atob(data));

                // Set data in localStorage
                localStorage.setItem('user', JSON.stringify({
                    username: userData.username,
                    name: userData.name,
                    role: userData.role,
                }));

                localStorage.setItem('access_token', userData.access_token);
                localStorage.setItem('refresh_token', userData.refresh_token);
            }

            // Redirect to the final destination
            window.location.href = redirectPath;
        } catch (error) {
            console.error('Error processing authentication data:', error);
            window.location.href = '/login';
        }
    }, [searchParams]);

    return (
        <div className="flex justify-center items-center h-screen">
            <p className="text-lg">Authenticating, please wait...</p>
        </div>
    );
}