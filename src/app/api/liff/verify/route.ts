import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/liff/verify
 * 
 * LIFF Flow: ลูกค้ายืนยันตัวตนผ่าน LINE
 * 
 * Request body:
 * {
 *   line_user_id: string;  // จาก LIFF SDK
 *   phone: string;         // กรอกจากลูกค้า
 *   company_id: string;    // จาก query param ของ LIFF URL
 * }
 * 
 * Flow:
 * 1. ลูกค้าเปิด LIFF URL
 * 2. LIFF SDK ดึง userId
 * 3. ลูกค้ากรอกเบอร์โทร
 * 4. Backend match company_id + phone
 * 5. Update line_user_id + verified_at
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { line_user_id, phone, company_id } = body;

    if (!line_user_id || !phone || !company_id) {
      return NextResponse.json(
        { success: false, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    // TODO: Implement actual verification logic
    // 1. Find customer by company_id + phone
    // 2. Update line_user_id
    // 3. Update verified_at = NOW()

    return NextResponse.json({
      success: true,
      message: 'ยืนยันตัวตนสำเร็จ เชื่อมต่อ LINE เรียบร้อยแล้ว',
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง' },
      { status: 500 }
    );
  }
}
