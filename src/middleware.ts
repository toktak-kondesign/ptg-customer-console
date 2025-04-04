import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// หน้าที่ไม่จำเป็นต้องล็อกอิน
const publicPages = ['/login', '/_next', '/api', '/images', '/favicon.ico'];

export function middleware(request: NextRequest) {
  // ดึง URL ปัจจุบัน
  const { pathname } = request.nextUrl;
  
  // ตรวจสอบว่าเป็น path ที่ควรข้ามการตรวจสอบหรือไม่
  if (publicPages.some(page => pathname.startsWith(page))) {
    return NextResponse.next();
  }
  
  // Check if the cookie exists and has a valid value
  const userCookie = request.cookies.get('user');
  const isAuthenticated = userCookie?.value && userCookie.value !== 'undefined' && userCookie.value !== '';
  
  // ถ้าไม่ได้ล็อกอินและไม่ได้อยู่ในหน้าสาธารณะ ให้ redirect ไปหน้า login
  if (!isAuthenticated && !publicPages.includes(pathname)) {
    const loginUrl = new URL('/login', request.url);
    // เพิ่ม redirect_url เพื่อหลีกเลี่ยง loop
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }
  
  // ถ้าล็อกอินแล้วและอยู่ในหน้า login ให้ redirect ไปหน้าแดชบอร์ด
  if (isAuthenticated && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  // ถ้าล็อกอินแล้วและอยู่ที่หน้าหลัก (/) ให้ redirect ไปที่แดชบอร์ด
  if (isAuthenticated && pathname === '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  return NextResponse.next();
}

// กำหนดให้ middleware ทำงานกับทุกหน้า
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
