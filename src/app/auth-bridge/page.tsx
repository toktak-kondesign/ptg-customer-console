'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

export default function AuthBridge() {
    const searchParams = useSearchParams();
    // State not needed as we're just showing a static message
    
    // Only run on the client side
    useEffect(() => {
        try {
            const data = searchParams.get('data');
            const redirectPath = searchParams.get('redirect') || '/dashboard';
            
            if (data) {
                // Decode and parse the data
                const userData = JSON.parse(atob(data));
                
                // Safely access localStorage only in the browser
                if (typeof window !== 'undefined') {
                    // Set data in localStorage
                    localStorage.setItem('user', JSON.stringify({
                        username: userData.username,
                        name: userData.name,
                        role: userData.role,
                    }));
                    
                    localStorage.setItem('access_token', userData.access_token);
                    localStorage.setItem('refresh_token', userData.refresh_token);
                    
                    // Redirect to the final destination after a short delay
                    setTimeout(() => {
                        window.location.href = redirectPath;
                    }, 100);
                }
            } else {
                if (typeof window !== 'undefined') {
                    // No data provided, redirect to login
                    setTimeout(() => {
                        window.location.href = '/login';
                    }, 100);
                }
            }
        } catch (error) {
            console.error('Error processing authentication data:', error);
            if (typeof window !== 'undefined') {
                setTimeout(() => {
                    window.location.href = '/login';
                }, 100);
            }
            // Error has been logged to console
        }
    }, [searchParams]);
    
    return (
        <div className="flex justify-center items-center h-screen">
            <p className="text-lg">Authenticating, please wait...</p>
        </div>
    );
}