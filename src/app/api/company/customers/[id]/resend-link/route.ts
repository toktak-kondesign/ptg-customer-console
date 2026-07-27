import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/company/customers/[id]/resend-link
 * 
 * ส่งลิงก์ LIFF ซ้ำให้ลูกค้า
 * company_id ดึงจาก session/token
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // TODO: Implement actual resend logic
  // 1. Validate company_id from session
  // 2. Find customer by id + company_id
  // 3. Send LINE message or SMS with LIFF link

  return NextResponse.json({
    success: true,
    message: `ส่งลิงก์ให้ลูกค้า ID ${id} สำเร็จ`,
  });
}
