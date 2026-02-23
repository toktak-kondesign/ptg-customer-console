import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/company/line/settings
 * 
 * ดึงข้อมูลการตั้งค่า LINE OA ของบริษัท
 * company_id ดึงจาก session/token (ห้ามรับจาก frontend)
 * 
 * Response:
 * {
 *   data: {
 *     company_id: string;
 *     company_name: string;
 *     line_status: 'connected' | 'not_connected';
 *     channel_access_token_masked: string;
 *     liff_id: string;
 *     liff_url: string;
 *     updated_at: string;
 *   }
 * }
 */
export async function GET(request: NextRequest) {
  // TODO: Implement actual API call to backend
  // company_id should come from the authenticated session
  
  const mockData = {
    data: {
      company_id: 'COMP001',
      company_name: 'บริษัท ตัวอย่าง จำกัด',
      line_status: 'connected',
      channel_access_token_masked: 'xxxx...xxxx7f3a',
      liff_id: '1234567890-abcdefgh',
      liff_url: 'https://liff.line.me/1234567890-abcdefgh',
      updated_at: new Date().toISOString(),
    },
  };

  return NextResponse.json(mockData);
}
