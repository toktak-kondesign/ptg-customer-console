import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Function to check if JWT token is expired
function isTokenExpired(token: string): boolean {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return true;
    
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    
    const payload = JSON.parse(jsonPayload);
    const exp = payload.exp;
    
    if (!exp) return true;
    
    // Check if token is expired (no buffer)
    const currentTime = Math.floor(Date.now() / 1000);
    return currentTime >= exp;
  } catch {
    return true; // If can't parse, consider it expired
  }
}

// รายการเส้นทางที่ไม่ต้องล็อกอิน
const publicPaths = [
  '/login',
  '/_next',
  '/api',
  '/nextapi/weight-monitoring/auth',
  '/nextapi/emp',
  '/nextapi/scale-check',
  '/nextapi/active-drivers',
  '/web-api/mobile',
  '/images',
  '/icons',
  '/favicon.ico',
  '/home',
  '/weight-monitoring/home',
  '/lineApprove',
  '/lineExternalApprove',
  '/auth-bridge',
  '/line-login',
  '/mobile/login',
  '/mobile/unsupported-device',
  '/CustomerService',
  '/CustomerService/CS_historys',
  '/CustomerService/vehicle-receipt/',
  '/CustomerService/vehicle-receipt/form',
  '/CustomerService/vehicle-receipt/view',
  '/CustomerlineConfirm',
];

function getPtgLoginUrl(request: NextRequest): string {
  const hostname = request.nextUrl.hostname;
  if (hostname.includes('www.ptg.co.th')) {
    return 'https://www.ptg.co.th/Site/Authentication/login';
  }
  return process.env.NEXT_PUBLIC_PTG_LOGIN_URL || 'https://depwn2021.ptg.co.th/Site/Authentication/login';
}

function isMobileOrTablet(request: NextRequest) {
  const userAgent = request.headers.get('user-agent') || '';
  // iPadOS Safari identifies itself as Macintosh but retains `Mobile` in its
  // user agent. Android tablets include `Android` even without `Mobile`.
  return /Android|iPhone|iPad|iPod|Mobile|Tablet|Kindle|Silk|PlayBook|webOS|BlackBerry|Opera Mini|IEMobile/i.test(userAgent);
}

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const { pathname } = url;
  
  console.log('[Middleware] Processing request:', pathname);

  if (
    (pathname.startsWith('/mobile/login') || pathname.startsWith('/mobile/daily-work-record')) &&
    !isMobileOrTablet(request)
  ) {
    return NextResponse.redirect(new URL('/mobile/unsupported-device', url.origin));
  }

  if (pathname.startsWith('/mobile/daily-work-record')) {
    if (
      !request.cookies.get('accessToken')?.value ||
      !request.cookies.get('mobileDailyWorkContext')?.value
    ) {
      const loginUrl = new URL('/mobile/login', url.origin);
      const repairId = url.searchParams.get('repairId');
      const repairCode = url.searchParams.get('repairCode');
      const workId = url.searchParams.get('workId');
      if (repairId) loginUrl.searchParams.set('repairId', repairId);
      if (repairCode) loginUrl.searchParams.set('repairCode', repairCode);
      if (workId) loginUrl.searchParams.set('workId', workId);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }
  
  // ตรวจสอบเส้นทาง login
  if (pathname.startsWith('/login')) {
    console.log('[Middleware] Login path, allowing...');
    return NextResponse.next();
  }
  
  // ตรวจสอบเส้นทางสาธารณะอื่นๆ
  for (const publicPath of publicPaths) {
    if (publicPath !== '/login' && pathname.startsWith(publicPath)) {
      console.log('[Middleware] Public path, allowing...');
      return NextResponse.next();
    }
  }

  // ตรวจสอบเส้นทาง weight-monitoring ด้วย token แยก
  if (pathname.startsWith('/weight-monitoring') && !pathname.startsWith('/weight-monitoring/home')) {
    const weightMonitoringToken = request.cookies.get('weightMonitoringToken');
    if (!weightMonitoringToken?.value || weightMonitoringToken.value === 'undefined' || isTokenExpired(weightMonitoringToken.value)) {
      console.log('[Middleware] Weight monitoring token missing or expired');
      const response = NextResponse.redirect(new URL(getPtgLoginUrl(request)));
      response.cookies.delete('weightMonitoringToken');
      response.cookies.delete('weightMonitoringUser');
      return response;
    }
    console.log('[Middleware] Weight monitoring token valid');
    return NextResponse.next();
  }

  // ตรวจสอบการล็อกอิน
  const userCookie = request.cookies.get('user');
  const accessTokenCookie = request.cookies.get('accessToken');
  
  console.log('[Middleware] Auth check:', { 
    hasUser: !!userCookie?.value, 
    hasToken: !!accessTokenCookie?.value 
  });

  // ถ้าไม่มี user cookie หรือ cookie ไม่ถูกต้อง
  if (!userCookie?.value) {
    return redirectToLogin(request);
  }

  // ตรวจสอบว่าต้องมี access token
  if (!accessTokenCookie?.value || accessTokenCookie.value === 'undefined') {
    // ไม่มี token หรือเป็น undefined - ให้ clear cookies และ redirect
    const response = redirectToLogin(request);
    response.cookies.delete('user');
    response.cookies.delete('accessToken');
    response.cookies.delete('refreshToken');
    return response;
  }

  // ตรวจสอบว่า access token หมดอายุหรือไม่
  if (isTokenExpired(accessTokenCookie.value)) {
    console.log('[Middleware] Access token expired');
    const refreshTokenCookie = request.cookies.get('refreshToken');
    
    // ตรวจสอบว่ามี refresh token และยังไม่หมดอายุ
    if (refreshTokenCookie?.value && refreshTokenCookie.value !== 'undefined') {
      const isRefreshTokenExpired = isTokenExpired(refreshTokenCookie.value);
      
      console.log('[Middleware] Refresh token status:', {
        exists: true,
        expired: isRefreshTokenExpired
      });
      
      // ถ้า refresh token ยังไม่หมดอายุ ให้ส่งต่อไป (ปล่อยให้ AuthContext จัดการ refresh)
      if (!isRefreshTokenExpired) {
        console.log('[Middleware] Refresh token valid, allowing client to refresh access token...');
        return NextResponse.next();
      }
      
      // Refresh token หมดอายุแล้ว
      console.log('[Middleware] Both tokens expired, clearing cookies and redirecting to login...');
    } else {
      console.log('[Middleware] No refresh token found, redirecting to login...');
    }
    
    // ไม่มี refresh token หรือหมดอายุแล้ว - ให้ clear cookies และ redirect
    const response = redirectToLogin(request);
    response.cookies.delete('user');
    response.cookies.delete('accessToken');
    response.cookies.delete('refreshToken');
    return response;
  }

  try {
    // พยายามแปลงค่าจาก cookie
    const userData = JSON.parse(userCookie.value);
    
    // ถ้าข้อมูลไม่ถูกต้อง
    if (!userData || typeof userData !== 'object' || !userData.username) {
      console.log('[Middleware] Invalid user data, redirecting to login...');
      return redirectToLogin(request);
    }
    
    // ตรวจสอบกรณีล็อกอินแล้ว แต่อยู่ที่หน้าหลัก (ให้ redirect ไปหน้าแดชบอร์ด)
    if (pathname === '/') {
      console.log('[Middleware] Root path, redirecting to dashboard...');
      return NextResponse.redirect(new URL('/dashboard', url.origin));
    }
    
    console.log('[Middleware] Auth passed, allowing access to:', pathname);
    return NextResponse.next();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    console.error('[Middleware] Error parsing user cookie:', error);
    const response = redirectToLogin(request);
    response.cookies.delete('user');
    response.cookies.delete('accessToken');
    response.cookies.delete('refreshToken');
    return response;
  }
}

// ฟังก์ชันสำหรับ redirect ไปยังหน้าล็อกอิน
function redirectToLogin(request: NextRequest) {
  const url = request.nextUrl.clone();
  const loginUrl = new URL('/login', url.origin);
  
  // บันทึกหน้าที่ต้องการเข้าถึงเพื่อกลับมาหลังจากล็อกอิน
  if (url.pathname !== '/' && !url.pathname.startsWith('/login')) {
    loginUrl.searchParams.set('redirect', url.pathname);
  }
  
  return NextResponse.redirect(loginUrl);
}

// กำหนดการตรวจสอบกับทุกเส้นทางยกเว้นไฟล์สถิติ
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
