import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// รายการเส้นทางที่ไม่ต้องล็อกอิน
const publicPaths = [
  '/login',
  '/_next',
  '/api',
  '/images',
  '/favicon.ico',
  '/lineApprove',
  '/lineExternalApprove',
  '/auth-bridge',
  '/line-login',
];

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const { pathname } = url;
  
  // ตรวจสอบเส้นทาง login
  if (pathname.startsWith('/login')) {
    return NextResponse.next();
  }
  
  // ตรวจสอบเส้นทางสาธารณะอื่นๆ
  for (const publicPath of publicPaths) {
    if (publicPath !== '/login' && pathname.startsWith(publicPath)) {
      return NextResponse.next();
    }
  }

  // ตรวจสอบการล็อกอิน
  const userCookie = request.cookies.get('user');

  // ถ้าไม่มี cookie หรือ cookie ไม่ถูกต้อง
  if (!userCookie?.value) {
    return redirectToLogin(request);
  }

  try {
    // พยายามแปลงค่าจาก cookie
    const userData = JSON.parse(userCookie.value);
    
    // ถ้าข้อมูลไม่ถูกต้อง
    if (!userData || typeof userData !== 'object' || !userData.username) {
      return redirectToLogin(request);
    }
    
    // ตรวจสอบกรณีล็อกอินแล้ว แต่อยู่ที่หน้าหลัก (ให้ redirect ไปหน้าแดชบอร์ด)
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/dashboard', url.origin));
    }
    
    return NextResponse.next();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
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
  
  return NextResponse.redirect(loginUrl);
}

// กำหนดการตรวจสอบกับทุกเส้นทางยกเว้นไฟล์สถิติ
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
