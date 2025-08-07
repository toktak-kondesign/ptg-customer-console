// This is a server component
import { Suspense } from 'react';
import ClientAuthBridge from './client';

export default function AuthBridge() {
    return (
        <div className="flex justify-center items-center h-screen">
            <Suspense fallback={<p className="text-lg">Loading authentication...</p>}>
                <ClientAuthBridge />
            </Suspense>
        </div>
    );
}