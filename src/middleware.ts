/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// หน้าที่ไม่จำเป็นต้องล็อกอิน
const publicPages = ['/login', '/_next', '/api', '/images', '/favicon.ico'];

export function middleware(request: NextRequest) {
  // ดึง URL ปัจจุบัน
  const { pathname } = request.nextUrl;
  
  // แก้ไขการตรวจสอบ path ให้รองรับ /login ที่มี parameters
  // ตรวจสอบว่าเป็น path หลักเป็น /login หรือเริ่มต้นด้วย paths ในรายการ publicPages ที่ไม่ใช่ /login
  if (pathname === '/login' || publicPages.some(page => page !== '/login' && pathname.startsWith(page))) {
    return NextResponse.next();
  }
  
  // ปรับปรุงการตรวจสอบ cookie ให้รัดกุมมากขึ้น
  const userCookie = request.cookies.get('user');
  let isAuthenticated = false;
  
  if (userCookie?.value) {
    try {
      // พยายามแปลง cookie เป็น JSON และตรวจสอบว่ามีโครงสร้างข้อมูลที่ถูกต้องหรือไม่
      const userData = JSON.parse(userCookie.value);
      isAuthenticated = !!userData && typeof userData === 'object' && 'username' in userData;
    } catch (e) {
      // กรณีพบข้อผิดพลาดในการแปลง JSON
      isAuthenticated = false;
    }
  }
  
  // ถ้าไม่ได้ล็อกอินและไม่ได้อยู่ในหน้าสาธารณะ ให้ redirect ไปหน้า login
  if (!isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    // เก็บ pathname เดิมเพื่อกลับมาหลังจากล็อกอิน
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
