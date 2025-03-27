import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// หน้าที่ไม่จำเป็นต้องล็อกอิน
const publicPages = ['/login'];

export function middleware(request: NextRequest) {
  // ดึง URL ปัจจุบัน
  const { pathname } = request.nextUrl;
  
  // ดึงสถานะล็อกอินจาก cookies
  const isAuthenticated = request.cookies.has('user');
  
  // ถ้าไม่ได้ล็อกอินและไม่ได้อยู่ในหน้าสาธารณะ ให้ redirect ไปหน้า login
  if (!isAuthenticated && !publicPages.includes(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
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
