import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/company/customers
 * 
 * ดึงรายชื่อลูกค้าของบริษัท พร้อมสถานะ LINE
 * company_id ดึงจาก session/token (ห้ามรับจาก frontend)
 * 
 * Query params:
 * - page: number
 * - per_page: number  
 * - search: string (name / phone)
 * - status: 'all' | 'linked' | 'not_linked'
 * 
 * Response:
 * {
 *   data: Customer[];
 *   total: number;
 *   stats: { total_customers, linked, not_linked, last_sync }
 * }
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const page = parseInt(searchParams.get('page') || '1');
  const perPage = parseInt(searchParams.get('per_page') || '10');
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || 'all';

  // TODO: Implement actual API call to backend
  // company_id should come from the authenticated session

  const allCustomers = [
    { id: 1, name: 'สมชาย ทองดี', phone: '081-234-5678', plate: 'กก 1234', line_user_id: 'U1234567890a', verified_at: '2026-02-20T10:00:00Z' },
    { id: 2, name: 'สมหญิง รักสวย', phone: '082-345-6789', plate: 'ขข 5678', line_user_id: null, verified_at: null },
    { id: 3, name: 'วิชัย ใจดี', phone: '083-456-7890', plate: 'คค 9012', line_user_id: 'U1234567890b', verified_at: '2026-02-18T09:15:00Z' },
    { id: 4, name: 'ปราณี ศรีสุข', phone: '084-567-8901', plate: 'งง 3456', line_user_id: null, verified_at: null },
    { id: 5, name: 'สุรศักดิ์ มั่นคง', phone: '085-678-9012', plate: 'จจ 7890', line_user_id: 'U1234567890c', verified_at: '2026-02-15T08:30:00Z' },
  ];

  let filtered = [...allCustomers];

  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(
      (c) => c.name.toLowerCase().includes(s) || c.phone.replace(/-/g, '').includes(s.replace(/-/g, ''))
    );
  }

  if (status === 'linked') {
    filtered = filtered.filter((c) => c.line_user_id !== null);
  } else if (status === 'not_linked') {
    filtered = filtered.filter((c) => c.line_user_id === null);
  }

  const total = filtered.length;
  const start = (page - 1) * perPage;
  const data = filtered.slice(start, start + perPage);

  const linked = allCustomers.filter((c) => c.line_user_id !== null).length;

  return NextResponse.json({
    data,
    total,
    stats: {
      total_customers: allCustomers.length,
      linked,
      not_linked: allCustomers.length - linked,
      last_sync: new Date().toISOString(),
    },
  });
}
