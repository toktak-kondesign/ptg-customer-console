'use client';

import React, { useState, useMemo } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import Image from 'next/image';

// ─── Types ───────────────────────────────────────────────────────────────────
type RepairStatus = 'pending' | 'inprog';

interface RepairRecord {
  id: number;
  repairNo: string;
  repairDate: string; // YYYY-MM-DD
  repairTime: string;
  requesterName: string;
  requesterRole: string;
  equipLabel: string;
  equipCode: string;
  equipGroup: string;
  equipGroupCode: string;
  detail: string;
  status: RepairStatus;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const ALL_RECORDS: RepairRecord[] = [
  // EQ19 รถปูนผง (3 รายการ)
  { id: 1,  repairNo: 'JR6906020059', repairDate: '2026-06-02', repairTime: '13:16', requesterName: 'นายภัทรวุธ คะหะวงศ์', requesterRole: 'พนักงานขับรถหินวิ่งนอก\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '83-0391 | C2-1', equipCode: 'รถปูนผง', equipGroup: 'ยานพาหนะ ยานยนต์ · รถปูนผง', equipGroupCode: 'EQ19', detail: 'อัดจาระบี', status: 'pending' },
  { id: 2,  repairNo: 'JR6906020060', repairDate: '2026-06-02', repairTime: '13:20', requesterName: 'นายภัทรวุธ คะหะวงศ์', requesterRole: 'พนักงานขับรถบรรทุกปูนผง\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '83-0391 | C2-1', equipCode: 'รถปูนผง', equipGroup: 'ยานพาหนะ ยานยนต์ · รถปูนผง', equipGroupCode: 'EQ19', detail: 'เปลี่ยนน้ำมันเครื่อง', status: 'pending' },
  { id: 3,  repairNo: 'JR6906020061', repairDate: '2026-06-02', repairTime: '14:05', requesterName: 'นายภัทรวุธ คะหะวงศ์', requesterRole: 'พนักงานขับรถบรรทุกปูนผง\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '83-0391 | C2-1', equipCode: 'รถปูนผง', equipGroup: 'ยานพาหนะ ยานยนต์ · รถปูนผง', equipGroupCode: 'EQ19', detail: 'ตรวจเช็คเบรก', status: 'inprog' },
  // EQ23 รถสิบล้อปากโม่ (2 รายการ)
  { id: 4,  repairNo: 'JR6906020054', repairDate: '2026-06-02', repairTime: '13:03', requesterName: 'นายบุญรัตน์ เกษรินทร์', requesterRole: 'พนักงานขับรถสิบล้อปากโม่กะที่ 1\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '83-1211 | A2-31', equipCode: 'รถสิบล้อปากโม่', equipGroup: 'ยานพาหนะ ยานยนต์ · รถสิบล้อปากโม่', equipGroupCode: 'EQ23', detail: 'เปลี่ยนยางล้อหลัง 8 เส้น', status: 'inprog' },
  { id: 5,  repairNo: 'JR6906020055', repairDate: '2026-06-02', repairTime: '13:45', requesterName: 'นายบุญรัตน์ เกษรินทร์', requesterRole: 'พนักงานขับรถสิบล้อปากโม่กะที่ 1\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '83-1211 | A2-31', equipCode: 'รถสิบล้อปากโม่', equipGroup: 'ยานพาหนะ ยานยนต์ · รถสิบล้อปากโม่', equipGroupCode: 'EQ23', detail: 'ตรวจระบบไฟฟ้า', status: 'inprog' },
  // EQ01 รถหินวิ่งนอก (2 รายการ)
  { id: 6,  repairNo: 'JR6906020049', repairDate: '2026-06-02', repairTime: '11:32', requesterName: 'นายสมศักดิ์ รัตนคช', requesterRole: 'พนักงานขับรถหินวิ่งนอก\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '70-4463 นศ | B1-39/1', equipCode: 'หางหินวิ่งนอก', equipGroup: 'ยานพาหนะ ยานยนต์ · รถหินวิ่งนอก', equipGroupCode: 'EQ01', detail: 'ติดตั้งไฟถอยหาง', status: 'pending' },
  { id: 7,  repairNo: 'JR6906020050', repairDate: '2026-06-02', repairTime: '11:50', requesterName: 'นายสมศักดิ์ รัตนคช', requesterRole: 'พนักงานขับรถหินวิ่งนอก\nแผนก แผนกยานพาหนะ\nโทร. 098-8355147', equipLabel: '70-4463 นศ | B1-39/1', equipCode: 'หางหินวิ่งนอก', equipGroup: 'ยานพาหนะ ยานยนต์ · รถหินวิ่งนอก', equipGroupCode: 'EQ01', detail: 'เปลี่ยนสายพาน', status: 'pending' },
  // EQ05 รถโฟล์คลิฟต์ (2 รายการ)
  { id: 8,  repairNo: 'JR6906020042', repairDate: '2026-06-01', repairTime: '09:10', requesterName: 'นายวีระชัย สุขสม', requesterRole: 'พนักงานขับรถโฟล์คลิฟต์\nแผนก แผนกคลังสินค้า\nโทร. 098-8355147', equipLabel: 'FL-0012 | D3-5', equipCode: 'รถโฟล์คลิฟต์', equipGroup: 'ยานพาหนะ เครื่องจักร · รถโฟล์คลิฟต์', equipGroupCode: 'EQ05', detail: 'ซ่อมระบบไฮดรอลิก', status: 'inprog' },
  { id: 9,  repairNo: 'JR6906020043', repairDate: '2026-06-01', repairTime: '10:30', requesterName: 'นายวีระชัย สุขสม', requesterRole: 'พนักงานขับรถโฟล์คลิฟต์ · แผนกคลังสินค้า', equipLabel: 'FL-0012 | D3-5', equipCode: 'รถโฟล์คลิฟต์', equipGroup: 'ยานพาหนะ เครื่องจักร · รถโฟล์คลิฟต์', equipGroupCode: 'EQ05', detail: 'เปลี่ยนแบตเตอรี่', status: 'pending' },
  // EQ07 เครน (1 รายการ)
  { id: 10, repairNo: 'JR6906020038', repairDate: '2026-06-01', repairTime: '08:00', requesterName: 'นายประสิทธิ์ มีชัย', requesterRole: 'ช่างควบคุมเครน · แผนกโรงงาน', equipLabel: 'CR-0003 | E1-2', equipCode: 'เครน 10 ตัน', equipGroup: 'เครื่องจักร · เครน', equipGroupCode: 'EQ07', detail: 'ตรวจสอบสลิงและตะขอ', status: 'inprog' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function groupByEquipCode(records: RepairRecord[]) {
  const map = new Map<string, { group: string; code: string; items: RepairRecord[] }>();
  records.forEach((r) => {
    if (!map.has(r.equipGroupCode)) {
      map.set(r.equipGroupCode, { group: r.equipGroup, code: r.equipGroupCode, items: [] });
    }
    map.get(r.equipGroupCode)!.items.push(r);
  });
  return Array.from(map.values());
}

function computeBarData(records: RepairRecord[]) {
  const map = new Map<string, { code: string; name: string; count: number }>();
  records.forEach((r) => {
    if (!map.has(r.equipGroupCode)) {
      map.set(r.equipGroupCode, { code: r.equipGroupCode, name: r.equipCode, count: 0 });
    }
    map.get(r.equipGroupCode)!.count += 1;
  });
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

function computeJobData(records: RepairRecord[]) {
  const map = new Map<string, number>();
  records.forEach((r) => {
    map.set(r.detail, (map.get(r.detail) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

const BAR_COLORS = ['#2170C4', '#1D9E75', '#EF9F27', '#9A9890', '#5C5B57'];

const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();

// ─── Sub-components ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: RepairStatus }) {
  if (status === 'pending') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 500, padding: '4px 9px', borderRadius: 99, background: '#FAEEDA', color: '#854F0B', whiteSpace: 'nowrap' }}>
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#EF9F27', flexShrink: 0 }} />
        รอมอบหมายงานช่าง
      </span>
    );
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 500, padding: '4px 9px', borderRadius: 99, background: '#E1F5EE', color: '#085041', whiteSpace: 'nowrap' }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#1D9E75', flexShrink: 0 }} />
      อยู่ระหว่างดำเนินการ
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EquipmentDashboardPage() {
  const [filters, setFilters] = useState<{ startDate: string; endDate: string }>({ startDate: '', endDate: '' });
  const [tableFilter, setTableFilter] = useState<'all' | 'pending' | 'inprog'>('all');

  // Client-side filter by date
  const filteredRecords = useMemo(() => {
    return ALL_RECORDS.filter((r) => {
      if (filters.startDate && r.repairDate < filters.startDate) return false;
      if (filters.endDate && r.repairDate > filters.endDate) return false;
      return true;
    });
  }, [filters]);

  const totalCount = filteredRecords.length;
  const pendingCount = filteredRecords.filter((r) => r.status === 'pending').length;
  const inprogCount = filteredRecords.filter((r) => r.status === 'inprog').length;

  const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0;
  const inprogPct = totalCount > 0 ? Math.round((inprogCount / totalCount) * 100) : 0;

  // Donut circumference for r=54: 2*π*54 ≈ 339.3
  const CIRC = 339.3;
  const inprogArc = totalCount > 0 ? (inprogCount / totalCount) * CIRC : 0;
  const pendingArc = totalCount > 0 ? (pendingCount / totalCount) * CIRC : 0;

  const tableRecords = tableFilter === 'all'
    ? filteredRecords
    : filteredRecords.filter((r) => r.status === tableFilter);

  const groupedRows = groupByEquipCode(tableRecords);
  const barData = computeBarData(filteredRecords);
  const jobData = computeJobData(filteredRecords);
  const maxBarCount = barData.length > 0 ? barData[0].count : 1;
  const maxJobCount = jobData.length > 0 ? jobData[0].count : 1;

  // Aging buckets (days since repairDate)
  const agingBuckets = useMemo(() => {
    const b = { d1_7: 0, d8_15: 0, d16_30: 0, d30p: 0 };
    filteredRecords.forEach((r) => {
      const diff = Math.floor((TODAY.getTime() - new Date(r.repairDate).getTime()) / 86400000);
      if (diff <= 7) b.d1_7++;
      else if (diff <= 15) b.d8_15++;
      else if (diff <= 30) b.d16_30++;
      else b.d30p++;
    });
    return b;
  }, [filteredRecords]);

  // Date label for header
  const now = new Date();
  const thDay = now.getDate().toString().padStart(2, '0');
  const thMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const thMonth = thMonths[now.getMonth()];
  const thYear = now.getFullYear() + 543;
  const dateLabel = `${thDay} ${thMonth} ${thYear}`;

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="สรุปรายการแจ้งซ่อม (อยู่ระหว่างดำเนินการ)"
        pageName={['รายงาน', 'สรุปรายการแจ้งซ่อม (อยู่ระหว่างดำเนินการ)']}
        paths={['', '']}
      />

      {/* ── Card wrapper ── */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* ── SearchForm ── */}
        <SearchForm onSearch={setFilters} />

        {/* ── Charts + KPI Row: 2 col (Donut ซ้าย | KPI ขวา) ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, marginBottom: 16 }}>

          {/* Donut Card */}
          <div className='shadow-xl' style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#333', marginBottom: '1.25rem' }}>
              สัดส่วนสถานะ
            </div>
            <div style={{ display: 'flex', alignItems: 'center'}} className='flex flex-col'>
              <svg width="60%" height="60%" viewBox="0 0 160 160" role="img" aria-label="แผนภูมิวงกลมสัดส่วนสถานะ" style={{ flexShrink: 0 }}>
                {/* track */}
                <circle cx="80" cy="80" r="54" fill="none" stroke="#E4E2DC" strokeWidth="22" />
                {/* inprog arc (teal) */}
                <circle
                  cx="80" cy="80" r="54" fill="none"
                  stroke="#2ed9ff" strokeWidth="22"
                  strokeDasharray={`${inprogArc} ${CIRC}`}
                  strokeDashoffset={0}
                  transform="rotate(-90 80 80)"
                />
                {/* pending arc (amber) */}
                <circle
                  cx="80" cy="80" r="54" fill="none"
                  stroke="#ff71f3" strokeWidth="22"
                  strokeDasharray={`${pendingArc} ${CIRC}`}
                  strokeDashoffset={-inprogArc}
                  transform="rotate(-90 80 80)"
                />
                {/* center text */}
                <text x="80" y="74" textAnchor="middle" fontFamily="'IBM Plex Sans Thai', sans-serif" fontSize="30" fontWeight="600" fill="#1A1918">{totalCount}</text>
                <text x="80" y="93" textAnchor="middle" fontFamily="'IBM Plex Sans Thai', sans-serif" fontSize="12" fill="#9A9890">รายการ</text>
              </svg>
              <div style={{ display: 'flex', flexDirection: 'row', gap: 14, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#1D9E75', flexShrink: 0 }} />
                  <span style={{ flex: 1, color: '#5C5B57' }}>อยู่ระหว่างดำเนินการ</span>
                  <span style={{ fontWeight: 600, color: '#2E2D2A' }}>{inprogCount}</span>
                  <span style={{ fontSize: 12, color: '#9A9890', marginLeft: 2 }}>{inprogPct}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#EF9F27', flexShrink: 0 }} />
                  <span style={{ flex: 1, color: '#5C5B57' }}>รอมอบหมายงานช่าง</span>
                  <span style={{ fontWeight: 600, color: '#2E2D2A' }}>{pendingCount}</span>
                  <span style={{ fontSize: 12, color: '#9A9890', marginLeft: 2 }}>{pendingPct}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Cards (flex-col) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 } }>

            {/* Total */}
            <div className='shadow-xl' style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1rem 1.25rem', position: 'relative', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.06)', flex: 1 }}>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 3, background: '#2170C4' }} />
              <div style={{ position: 'absolute', top: '1rem', right: '1.25rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Image src="/icons/repair_all.svg" alt="total" width={56} height={56} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 500, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#333333' }}>รายการทั้งหมด</div>
              <div style={{ fontSize: 52, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1, color: '#2170C4', marginBottom: 4 }}>{totalCount}</div>
              <div style={{ fontSize: 12, color: '#333333' }}>รายการแจ้งซ่อม ณ วันนี้</div>
            </div>

            {/* Pending */}
            <div className='shadow-xl' style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1rem 1.25rem', position: 'relative', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.06)', flex: 1 }}>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 3, background: '#EF9F27' }} />
              <div style={{ position: 'absolute', top: '1rem', right: '1.25rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Image src="/icons/repair_man.svg" alt="total" width={56} height={56} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 500, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#333333', marginBottom: 6 }}>รอมอบหมายงานช่าง</div>
              <div style={{ fontSize: 52, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1, color: '#854F0B', marginBottom: 4 }}>{pendingCount}</div>
              <div style={{ fontSize: 12, color: '#333333' }}>ยังไม่ได้มอบหมายช่าง</div>
              <span style={{ position: 'absolute', bottom: '1rem', right: '1.25rem', fontSize: 11, fontWeight: 500, padding: '3px 8px', borderRadius: 99, background: '#FAEEDA', color: '#854F0B' }}>
                {pendingPct}%
              </span>
            </div>

            {/* Inprog */}
            <div className='shadow-xl' style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1rem 1.25rem', position: 'relative', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.06)', flex: 1 }}>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 3, background: '#1D9E75' }} />
              <div style={{ position: 'absolute', top: '1rem', right: '1.25rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Image src="/icons/repair_process.svg" alt="total" width={56} height={56} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 500, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#333333', marginBottom: 6 }}>อยู่ระหว่างดำเนินการ</div>
              <div style={{ fontSize: 52, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1, color: '#1D9E75', marginBottom: 4 }}>{inprogCount}</div>
              <div style={{ fontSize: 12, color: '#333333' }}>ช่างรับงานแล้ว</div>
              <span style={{ position: 'absolute', bottom: '1rem', right: '1.25rem', fontSize: 11, fontWeight: 500, padding: '3px 8px', borderRadius: 99, background: '#E1F5EE', color: '#085041' }}>
                {inprogPct}%
              </span>
            </div>

          </div>
        </div>

        
        {/* ── Aging Quick Cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
          {[
            {
              label: '1 – 7 วัน',
              sublabel: 'ค้างซ่อมระยะสั้น',
              count: agingBuckets.d1_7,
              accent: '#2170C4',
              bg: 'linear-gradient(135deg, #f0f7ff 0%, #e0eeff 100%)',
              pill: '#dbeafe',
              pillText: '#1e40af',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2170C4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
              ),
            },
            {
              label: '8 – 15 วัน',
              sublabel: 'ค้างซ่อมระยะกลาง',
              count: agingBuckets.d8_15,
              accent: '#1D9E75',
              bg: 'linear-gradient(135deg, #f0fdf9 0%, #d1fae9 100%)',
              pill: '#d1fae5',
              pillText: '#065f46',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1D9E75" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
              ),
            },
            {
              label: '16 – 30 วัน',
              sublabel: 'ค้างซ่อมเริ่มนาน',
              count: agingBuckets.d16_30,
              accent: '#EF9F27',
              bg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
              pill: '#fde68a',
              pillText: '#92400e',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF9F27" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              ),
            },
            {
              label: '> 30 วัน',
              sublabel: 'ค้างซ่อมนานเกิน',
              count: agingBuckets.d30p,
              accent: '#dc2626',
              bg: 'linear-gradient(135deg, #fff5f5 0%, #fee2e2 100%)',
              pill: '#fecaca',
              pillText: '#991b1b',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              ),
            },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                background: card.bg,
                borderRadius: 14,
                padding: '1.1rem 1.25rem',
                position: 'relative',
                overflow: 'hidden',
                border: `1px solid ${card.accent}22`,
              }}
            >
              {/* top-left accent line */}
              <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: card.accent, borderRadius: '14px 0 0 14px' }} />
              {/* header row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: card.accent, background: card.pill, padding: '3px 8px', borderRadius: 99, border: `1px solid ${card.accent}33` }}>
                  {card.label}
                </span>
                <span style={{ opacity: 0.55 }}>{card.icon}</span>
              </div>
              {/* big number */}
              <div style={{ fontSize: 46, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.04em', color: card.accent, marginBottom: 6 }}>
                {card.count}
                <span style={{ fontSize: 13, fontWeight: 400, color: '#9A9890', marginLeft: 5, letterSpacing: 0 }}>รายการ</span>
              </div>
              {/* sublabel */}
              <div style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 400 }}>{card.sublabel}</div>
              {/* percentage bar */}
              {totalCount > 0 && (
                <div style={{ marginTop: 10, height: 3, background: `${card.accent}22`, borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.round((card.count / totalCount) * 100)}%`, background: card.accent, borderRadius: 99, transition: 'width .6s cubic-bezier(.4,0,.2,1)' }} />
                </div>
              )}
              {totalCount > 0 && (
                <div style={{ textAlign: 'right', fontSize: 10, color: card.accent, marginTop: 3, fontWeight: 600 }}>
                  {Math.round((card.count / totalCount) * 100)}%
                </div>
              )}
            </div>
          ))}
        </div>
        {/* ── Detail Table ── */}
        <div style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,.06)', marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#333333' }}>
              รายละเอียดรายการแจ้งซ่อมทั้งหมด
            </div>
            {/* Filter tabs */}
            <div style={{ display: 'flex', gap: 6 }}>
              {([['all', `ทั้งหมด (${filteredRecords.length})`], ['pending', `รอมอบหมาย (${pendingCount})`], ['inprog', `ดำเนินการ (${inprogCount})`]] as const).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setTableFilter(val)}
                  style={{
                    fontSize: 11.5, padding: '5px 12px', borderRadius: 99,
                    border: `1px solid ${tableFilter === val ? '#2170C4' : '#CCCAC2'}`,
                    background: tableFilter === val ? '#2170C4' : 'transparent',
                    color: tableFilter === val ? '#fff' : '#5C5B57',
                    cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {['#', 'เลขที่แจ้งซ่อม', 'วันที่แจ้งซ่อม', 'ผู้ขอรับบริการ', 'อุปกรณ์', 'รายละเอียด', 'สถานะ'].map((h, i) => (
                    <th key={h} style={{ textAlign: i === 6 ? 'right' : 'left', padding: '0 12px 10px 0', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#333333', borderBottom: '1px solid #E4E2DC', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#9A9890', fontSize: 13 }}>
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                ) : (
                  groupedRows.map((group) => (
                    <React.Fragment key={group.code}>
                      {/* Group header row */}
                      <tr>
                        <td colSpan={7} style={{ padding: '8px 0 4px', borderBottom: 'none' }} className="group-header !bg-yellow-100">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, letterSpacing: '0.04em', padding: '4px 10px', borderRadius: 4 }}>
                            {group.group}
                            <span style={{ fontSize: 10, background: '#05a118', color: '#ffffff', padding: '1px 6px', borderRadius: 99 }}>{group.code}</span>
                            <span style={{ fontSize: 10, background: '#ff3700', color: '#ffffff', padding: '1px 6px', borderRadius: 99 }}>{group.items.length} รายการ</span>
                          </span>
                        </td>
                      </tr>
                      {/* Data rows */}
                      {group.items.map((row, idx) => (
                        <tr key={row.id} style={{ borderBottom: '1px solid #E4E2DC' }}>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <span style={{ fontSize: 12, color: '#9A9890', fontWeight: 500 }}>{idx + 1}</span>
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: '#2170C4', fontWeight: 500 }}>{row.repairNo}</div>
                            {/* <div style={{ fontSize: 11.5, color: '#9A9890', marginTop: 2 }}>
                              {row.repairDate.split('-').reverse().join('/')} {row.repairTime} น.
                            </div> */}
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top', fontSize: 12.5, color: '#5C5B57' }}>
                            {row.repairDate.split('-').reverse().join('/')}<br />
                            <span style={{ color: '#9A9890', fontSize: 12 }}>{row.repairTime} น.</span>
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 500, color: '#2E2D2A' }}>{row.requesterName}</div>
                            <div style={{ fontSize: 11.5, color: '#9A9890', marginTop: 1 }}>{row.requesterRole}</div>
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 500, color: '#2E2D2A' }}>{row.equipLabel}</div>
                            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: '#5C5B57', marginTop: 2 }}>{row.equipCode}</div>
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <span style={{ fontWeight: 500, color: '#2E2D2A' }}>{row.detail}</span>
                          </td>
                          <td style={{ padding: '12px 0 12px 0', verticalAlign: 'top', textAlign: 'right' }}>
                            <StatusBadge status={row.status} />
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Bottom Row: ประเภทงานซ่อม (ซ้าย) | Bar chart แยกตามประเภทรถ (ขวา) ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>

          {/* ประเภทงานซ่อมที่พบ */}
          <div style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <div style={{ fontSize: 16, fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#333333', marginBottom: '1.25rem' }}>
              ประเภทงานซ่อมที่พบ
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {jobData.length === 0 ? (
                <div style={{ color: '#9A9890', fontSize: 13 }}>ไม่มีข้อมูล</div>
              ) : (
                jobData.map((job, i) => (
                  <div key={job.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 13, color: '#5C5B57' }}>{job.name}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#2E2D2A', width: 20, textAlign: 'right' }}>{job.count}</span>
                    <div style={{ flex: 2, height: 5, background: '#EDECE8', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', borderRadius: 99, background: BAR_COLORS[i % BAR_COLORS.length], width: `${(job.count / maxJobCount) * 100}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bar chart รายการแยกตามประเภทรถ */}
          <div style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <div style={{ fontSize: 16, fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#333333', marginBottom: '1.25rem' }}>
              รายการซ่อมแยกตามประเภทรถ
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {barData.length === 0 ? (
                <div style={{ color: '#9A9890', fontSize: 13 }}>ไม่มีข้อมูล</div>
              ) : (
                barData.map((bar, i) => {
                  const topItem = filteredRecords.find((r) => r.equipGroupCode === bar.code);
                  return (
                    <div key={bar.code}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
                        <span style={{ fontSize: 12.5, color: '#5C5B57' }}>
                          {bar.name}{' '}
                          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: '#9A9890' }}>{bar.code}</span>
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#2E2D2A' }}>{bar.count} รายการ</span>
                      </div>
                      <div style={{ height: 6, background: '#EDECE8', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: 99, background: BAR_COLORS[i % BAR_COLORS.length], width: `${(bar.count / maxBarCount) * 100}%`, transition: 'width .5s cubic-bezier(.4,0,.2,1)' }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* ── ข้อสังเกตสำหรับผู้บริหาร (ปิดไว้ก่อน) ──
        <div style={{ background: '#fff', border: '1px solid #E4E2DC', borderRadius: 12, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,.06)', marginBottom: 16 }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#9A9890', marginBottom: '1.25rem' }}>
            ข้อสังเกตสำหรับผู้บริหาร
          </div>
        </div>
        ── */}

        {/* ── Footer ── */}
        <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #E4E2DC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#9A9890' }}>
          <div>
            <span style={{ fontWeight: 600, color: '#5C5B57', letterSpacing: '0.04em' }}>Equipment Repair Report</span>
            {' · '}ข้อมูล ณ วันที่ {dateLabel}{' · '}
          </div>
          <div>
           
          </div>
        </div>

      </div>
    </div>
  );
}
