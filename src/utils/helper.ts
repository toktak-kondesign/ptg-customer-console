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