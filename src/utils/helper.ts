export const decodeHtmlEntities = (text: string): string => {
    if (!text) return '';

    // Check if we're in browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        // Fallback for server-side: use simple string replacement
        return text
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&#39;/g, "'")
            .replace(/&nbsp;/g, ' ');
    }

    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
};

export const getImageUrl = (imagePath: string): string => {
    if (!imagePath || imagePath.trim() === '') return '';
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }

    // Get API base URL
    const getApiBaseUrl = () => {
        if (typeof window !== 'undefined') {
            const hostname = window.location.hostname;
            const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || 'kdsdev.ptgpms.com';
            const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || 'ptgpms.com';
            if (hostname === 'localhost' || hostname.includes('127.0.0.1')) {
                return `https://www.${DOMAIN_DEV}/api/`;
            } else if (hostname.includes(DOMAIN_DEV)) {
                return `https://www.${DOMAIN_DEV}/api/`;
            } else {
                return `https://www.${DOMAIN_PROD}/api/`;
            }
        }
        return process.env.NEXT_PUBLIC_ENV === 'development'
            ? `https://www.${process.env.NEXT_PUBLIC_DOMAIN_DEV || 'kdsdev.ptgpms.com'}/api/`
            : `https://www.${process.env.NEXT_PUBLIC_DOMAIN_PROD || 'ptgpms.com'}/api/`;
    };

    const baseUrl = getApiBaseUrl();
    const cleanBaseUrl = baseUrl.endsWith('/api/') ? baseUrl : baseUrl.replace(/\/$/, '') + '/api/';

    // ดึงชื่อไฟล์จาก path
    const fileName = imagePath.split('/').pop() || imagePath;

    // ใช้ path /api/uploads/PmPlan/ ตามด้วยชื่อภาพ
    return `${cleanBaseUrl}uploads/PmPlan/${fileName}`;
};

// Helper function to get access token
export const getAccessToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
};

export const urlToFile = async (url: string, fileName: string): Promise<File | null> => {
    try {
        const accessToken = getAccessToken();
        const headers: HeadersInit = {};
        if (accessToken) {
            headers['Authorization'] = `Bearer ${accessToken}`;
        }

        const response = await fetch(url, { headers });
        if (!response.ok) return null;

        const blob = await response.blob();
        return new File([blob], fileName, { type: blob.type });
    } catch (error) {
        console.error('Error converting URL to File:', error);
        return null;
    }
};

export const processImageToFile = async (imageUrl: string, index: number): Promise<File | null> => {
    if (imageUrl.startsWith('data:')) {
        // If it's a data URL (base64), convert to File
        try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            // Extract file extension from data URL or default to jpg
            const mimeMatch = imageUrl.match(/data:([^;]+);/);
            const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
            const extension = mimeType.split('/')[1] || 'jpg';
            const fileName = `image_${index}_${Date.now()}.${extension}`;
            return new File([blob], fileName, { type: mimeType });
        } catch (error) {
            console.error(
                `[บันทึก] Error converting data URL to file for item ${index + 1}:`,
                error,
            );
            return null;
        }
    } else if (imageUrl.startsWith('blob:')) {
        // If it's a blob URL, fetch it
        try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            const fileName = `image_${index}_${Date.now()}.${blob.type.split('/')[1] || 'jpg'}`;
            return new File([blob], fileName, { type: blob.type });
        } catch (error) {
            console.error(
                `[บันทึก] Error converting blob URL to file for item ${index + 1}:`,
                error,
            );
            return null;
        }
    } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
        // If it's a URL, convert to File
        const fileName = imageUrl.split('/').pop() || `image_${index}_${Date.now()}.jpg`;
        return await urlToFile(imageUrl, fileName);
    }
    return null;
};
