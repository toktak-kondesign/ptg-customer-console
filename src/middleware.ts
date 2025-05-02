import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// ฟังก์ชันสำหรับการพิมพ์ข้อความดีบั๊ก (อาจต้องดูที่ server logs)
function debug(message: string, ...args: unknown[]) {
  console.log(`[MIDDLEWARE DEBUG] ${message}`, ...args);
}

// รายการ path ที่ไม่ต้องตรวจสอบการล็อกอิน
const publicPaths = [
  'login',        // หน้าล็อกอิน (ไม่มี / นำหน้าเพื่อรองรับกรณีไม่มี root path)
  '/login',       // หน้าล็อกอิน
  '/_next',       // ไฟล์ Next.js
  '/api',         // API routes
  '/images',      // รูปภาพ
  '/favicon.ico'  // ไอคอน
];

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const { pathname, search } = url;
  const fullPath = `${pathname}${search}`;
  
  debug(`Processing request: ${fullPath}`);

  // 1. ตรวจสอบว่าเป็นเส้นทางที่ไม่ต้องล็อกอิน
  
  // ตรวจสอบว่าเป็นเส้นทาง login หรือไม่ - ด้วยวิธีที่ยืดหยุ่นมากขึ้น
  // แก้ไขโดยใช้ includes เพื่อตรวจสอบว่า pathname มี 'login' อยู่หรือไม่ ไม่ว่าจะอยู่ตำแหน่งใด
  if (pathname.includes('login')) {
    debug(`Login related path detected: ${pathname}. Allowing access.`);
    return NextResponse.next();
  }
  
  // เช็คเส้นทางสาธารณะอื่นๆ โดยตรวจสอบว่า pathname มีคำใดคำหนึ่งใน publicPaths หรือไม่
  for (const publicPath of publicPaths) {
    if (publicPath !== 'login' && publicPath !== '/login' && pathname.includes(publicPath.replace('/', ''))) {
      debug(`Public path detected: ${publicPath} in ${pathname}. Allowing access.`);
      return NextResponse.next();
    }
  }

  // 2. ตรวจสอบการล็อกอิน (ถ้าไม่ใช่เส้นทางสาธารณะ)
  const userCookie = request.cookies.get('user');
  debug(`Checking authentication for protected path: ${pathname}`);
  debug(`Cookie present: ${!!userCookie}`);

  // ตรวจสอบว่ามี cookie หรือไม่
  if (!userCookie?.value) {
    debug('No user cookie found. Redirecting to login.');
    return redirectToLogin(request);
  }

  // ตรวจสอบว่า cookie มีรูปแบบที่ถูกต้องหรือไม่
  try {
    const userData = JSON.parse(userCookie.value);
    if (!userData || typeof userData !== 'object' || !userData.username) {
      debug('Invalid user data in cookie. Redirecting to login.');
      return redirectToLogin(request);
    }
    
    // ตรวจสอบกรณีล็อกอินแล้ว แต่อยู่ที่หน้าหลัก (ให้ redirect ไปหน้าแดชบอร์ด)
    if (pathname === '/') {
      debug(`User logged in at root path. Redirecting to dashboard.`);
      return NextResponse.redirect(new URL('/dashboard', url.origin));
    }
    
    debug(`Authenticated as: ${userData.username}. Allowing access.`);
    return NextResponse.next();
  } catch (error) {
    debug('Error parsing user cookie:', error);
    return redirectToLogin(request);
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
  
  debug(`Redirecting to: ${loginUrl.toString()}`);
  return NextResponse.redirect(loginUrl);
}

// กำหนดให้ middleware ทำงานกับทุกหน้าที่ไม่ใช่ไฟล์สถิติ
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * 1. /api routes
     * 2. /_next (Next.js internals)
     * 3. /_static (inside /public)
     * 4. /images (static images)
     * 5. all root files inside /public (e.g. /favicon.ico)
     */
    '/((?!api|_next|_static|_vercel|images|[\\w-]+\\.\\w+).*)',
  ],
};
