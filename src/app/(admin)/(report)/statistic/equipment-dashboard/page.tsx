'use client';

import React, { useState, useMemo, useEffect } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import Image from 'next/image';
import callApi from '@/services/api';

// ─── Types ───────────────────────────────────────────────────────────────────
interface ApiByStatus { serviceStatus_id: number; serviceStatus_name: string; count: number; }
interface ApiByAge { key: string; label: string; min: number; max: number | null; count: number; }
interface ApiSummary {
  total: number;
  today: { date: string; count: number };
  byStatus: ApiByStatus[];
  byAge: ApiByAge[];
}
interface ApiChartItem { name: string; count: number; }
interface ApiEquipTypeItem { name: string; equipType_id: string | null; equipType_code: string; equipType_name: string; count: number; }
interface ApiCharts {
  repairTypes: ApiChartItem[];
  equipTypes: ApiEquipTypeItem[];
}

interface ApiItem {
  no: number;
  serviceReq_id: string;
  ticket_no: string;
  serviceReq_date: string;      // "DD/MM/YYYY" BE
  serviceReq_datetime: string;
  create_date: string;           // "DD/MM/YYYY HH:MM" BE
  requester_name: string;
  requester_department: string;
  positions: string;
  requester_display: string;
  equipment: string;
  detail: string;
  serviceStatus_id: number;
  status: string;
  age_days: number;
  is_today: boolean;
  service_items: number;
}
interface ApiGroup {
  group_key: string;
  group_name: string;
  repair_type_id: string;
  repair_type_name: string;
  equipType_id: string;
  equipType_code: string;
  equipType_name: string;
  codeID: string;
  count: number;
  items: ApiItem[];
}

function mapGroupsToRecords(groups: ApiGroup[]): RepairRecord[] {
  const records: RepairRecord[] = [];
  groups.forEach((g) => {
    g.items.forEach((item) => {
      const [dd, mm, bYear] = item.serviceReq_date.split('/');
      const repairDate = `${parseInt(bYear) - 543}-${mm}-${dd}`;
      const repairTime = item.create_date.split(' ')[1] ?? '';
      const eqParts = item.equipment.split(' | ');
      records.push({
        id: item.no,
        serviceReqId: item.serviceReq_id,
        repairNo: item.ticket_no,
        repairDate,
        repairTime,
        requesterName: item.requester_name,
        requesterRole: `${item.positions}\n${item.requester_department}`,
        equipLabel: item.equipment,
        equipCode: eqParts[1] ?? item.equipment,
        equipGroup: g.group_name,
        equipGroupCode: g.codeID,
        detail: item.detail,
        status: item.serviceStatus_id === 2 ? 'pending' : 'inprog',
        age_days: item.age_days,
        repairType: g.repair_type_name,
        equipTypeCode: g.equipType_code,
        equipTypeName: g.equipType_name,
      });
    });
  });
  return records;
}

type RepairStatus = 'pending' | 'inprog';

interface RepairRecord {
  id: number;
  serviceReqId: string;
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
  age_days: number;
  repairType: string;
  equipTypeCode: string;
  equipTypeName: string;
}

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

const BAR_COLORS = ['#2170C4', '#1D9E75', '#EF9F27', '#9A9890', '#5C5B57'];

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

// ─── Chart Records Modal ──────────────────────────────────────────────────────
function ChartRecordsModal({ label, color, records, variant, onClose }: { label: string; color: string; records: RepairRecord[]; variant: 'job' | 'equipType'; onClose: () => void }) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'inprog'>('all');
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [statusFilter]);

  const pendingCount = records.filter((r) => r.status === 'pending').length;
  const inprogCount = records.filter((r) => r.status === 'inprog').length;

  const displayRecords = statusFilter === 'all' ? records : records.filter((r) => r.status === statusFilter);

  const showDetail = variant === 'equipType';
  const showAge = false;
  const headers = ['#', 'เลขที่แจ้งซ่อม', 'วันที่แจ้งซ่อม', 'ผู้ขอรับบริการ', 'อุปกรณ์', ...(showDetail ? ['รายละเอียด'] : []), ...(showAge ? ['อายุงาน'] : []), 'สถานะ'];
  const colSpan = headers.length;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-2 sm:p-4 bg-black/45"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-full max-w-[860px] h-[85vh] flex flex-col shadow-2xl pointer-events-auto overflow-hidden"
      >
        {/* Header */}
        <div className="p-3 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b-[3px] flex-shrink-0" style={{ borderColor: color }}>
          <div className="flex-shrink-0">
            <div className="text-[10.5px] font-semibold tracking-wider uppercase text-gray-400 mb-0.5">รายละเอียดรายการแจ้งซ่อม</div>
            <div className="text-base font-bold text-gray-800">{label}</div>
          </div>
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-1.5 flex-wrap">
              {([
                { val: 'all', label: `ทั้งหมด (${records.length})`, bg: color, text: '#fff', border: color },
                { val: 'pending', label: `รอมอบหมาย (${pendingCount})`, bg: '#FAEEDA', text: '#854F0B', border: '#EF9F27' },
                { val: 'inprog', label: `ดำเนินการ (${inprogCount})`, bg: '#E1F5EE', text: '#085041', border: '#1D9E75' },
              ] as const).map((btn) => (
                <button
                  key={btn.val}
                  onClick={() => setStatusFilter(btn.val)}
                  style={{
                    fontSize: 11.5, padding: '4px 10px', borderRadius: 99, cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
                    border: `1px solid ${statusFilter === btn.val ? btn.border : '#CCCAC2'}`,
                    background: statusFilter === btn.val ? btn.bg : 'transparent',
                    color: statusFilter === btn.val ? btn.text : '#5C5B57',
                    fontWeight: statusFilter === btn.val ? 600 : 400,
                  }}
                >
                  {btn.label}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              className="bg-gray-100 hover:bg-gray-200 rounded-full w-8 h-8 cursor-pointer flex items-center justify-center text-gray-600 text-sm flex-shrink-0 ml-auto sm:ml-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Table */}
        <div ref={scrollContainerRef} className="modal-table-container overflow-y-auto overflow-x-auto p-2 sm:p-5 flex-1" style={{ scrollbarGutter: 'stable' } as React.CSSProperties}>
          <style>{`
            .modal-table-container th {
              position: sticky !important;
              top: 0 !important;
              z-index: 20 !important;
              background: #fff !important;
            }
            .modal-table-container th:last-child {
              right: auto !important;
              box-shadow: none !important;
            }
            .modal-table-container td:last-child {
              position: static !important;
              z-index: auto !important;
              background: transparent !important;
              box-shadow: none !important;
            }
          `}</style>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {headers.map((h, i) => (
                  <th key={h} style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2, transform: 'translateZ(0)', textAlign: i === headers.length - 1 ? 'right' : 'left', padding: '14px 10px 10px 0', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9A9890', borderBottom: '1px solid #E4E2DC', whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayRecords.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} style={{ textAlign: 'center', padding: '2rem', color: '#9A9890', fontSize: 13 }}>ไม่พบข้อมูล</td>
                </tr>
              ) : (
                displayRecords.map((row, idx) => {
                  const [y, m, d] = row.repairDate.split('-');
                  const displayDate = `${d}/${m}/${parseInt(y) + 543}`;
                  return (
                    <tr key={row.repairNo} style={{ borderBottom: '1px solid #E4E2DC' }}>
                      <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top', color: '#9A9890', fontWeight: 500 }}>{idx + 1}</td>
                      <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top' }}>
                        <a
                          href={`/summary-report-maintenance/form/${row.serviceReqId}/?mode=view&type=undefined&no=`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: '#2170C4', fontWeight: 500, textDecoration: 'underline' }}
                        >
                          {row.repairNo}
                        </a>
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top', color: '#5C5B57' }}>
                        {displayDate}<br />
                        <span style={{ color: '#9A9890', fontSize: 11 }}>{row.repairTime} น.</span>
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top' }}>
                        <div style={{ fontWeight: 500, color: '#2E2D2A' }}>{row.requesterName}</div>
                        <div style={{ fontSize: 11, color: '#9A9890', marginTop: 1 }}>{row.requesterRole}</div>
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top' }}>
                        <div style={{ fontWeight: 500, color: '#2E2D2A' }}>{row.equipLabel}</div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: '#5C5B57', marginTop: 1 }}>{row.equipCode}</div>
                      </td>
                      {showDetail && <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top', color: '#2E2D2A', fontWeight: 500 }}>{row.detail}</td>}
                      {showAge && (
                        <td style={{ padding: '11px 10px 11px 0', verticalAlign: 'top', textAlign: 'right' }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: row.age_days > 30 ? '#dc2626' : row.age_days > 15 ? '#EF9F27' : '#2E2D2A' }}>
                            {row.age_days} วัน
                          </span>
                        </td>
                      )}
                      <td style={{ padding: '11px 0 11px 0', verticalAlign: 'top', textAlign: 'right' }}>
                        <StatusBadge status={row.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EquipmentDashboardPage() {
  const [filters, setFilters] = useState<{ startDate: string; endDate: string }>({ startDate: '', endDate: '' });
  const [tableFilter, setTableFilter] = useState<'all' | 'pending' | 'inprog'>('all');
  const [agingFilter, setAgingFilter] = useState<'all' | 'd1_7' | 'd8_15' | 'd16_30' | 'd30p'>('all');
  const [apiSummary, setApiSummary] = useState<ApiSummary | null>(null);
  const [apiGroups, setApiGroups] = useState<ApiGroup[] | null>(null);
  const [chartModal, setChartModal] = useState<{ label: string; color: string; records: RepairRecord[]; variant: 'job' | 'equipType' } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    const qs = params.size > 0 ? `?${params.toString()}` : '';

    callApi<{ status: number; summary: ApiSummary }>(`/v1/brc/statistic/equipment/dashboard/summary${qs}`, 'GET')
      .then((res) => setApiSummary(res.summary))
      .catch(() => {});
    callApi<{ status: number; groups: ApiGroup[] }>(`/v1/brc/statistic/equipment/dashboard/groups${qs}`, 'GET')
      .then((res) => setApiGroups(res.groups))
      .catch(() => {});
  }, [filters]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    const ageRangeMap: Record<string, string> = { d1_7: '1_7', d8_15: '8_15', d16_30: '16_30', d30p: 'over_30' };
    if (agingFilter !== 'all') params.set('ageRange', ageRangeMap[agingFilter]);
    if (tableFilter === 'pending') params.set('statusId', '2');
    if (tableFilter === 'inprog') params.set('statusId', '3');
    const qs = params.size > 0 ? `?${params.toString()}` : '';

    callApi<{ status: number; charts: ApiCharts }>(`/v1/brc/statistic/equipment/dashboard/charts${qs}`, 'GET')
      .catch(() => {});
  }, [filters, agingFilter, tableFilter]);

  const allRecords = useMemo<RepairRecord[]>(
    () => (apiGroups ? mapGroupsToRecords(apiGroups) : []),
    [apiGroups]
  );

  // Client-side filter by date
  const filteredRecords = useMemo(() => {
    return allRecords.filter((r: RepairRecord) => {
      if (filters.startDate && r.repairDate < filters.startDate) return false;
      if (filters.endDate && r.repairDate > filters.endDate) return false;
      return true;
    });
  }, [allRecords, filters]);

  const totalCount = apiSummary?.total ?? 0;
  const pendingCount = apiSummary?.byStatus.find((s) => s.serviceStatus_id === 2)?.count ?? 0;
  const inprogCount = apiSummary?.byStatus.find((s) => s.serviceStatus_id === 3)?.count ?? 0;

  const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0;
  const inprogPct = totalCount > 0 ? Math.round((inprogCount / totalCount) * 100) : 0;

  // Donut circumference for r=54: 2*π*54 ≈ 339.3
  const CIRC = 339.3;
  const inprogArc = totalCount > 0 ? (inprogCount / totalCount) * CIRC : 0;
  const pendingArc = totalCount > 0 ? (pendingCount / totalCount) * CIRC : 0;

  const agingFilteredRecords = useMemo(() => filteredRecords.filter((r: RepairRecord) => {
    if (agingFilter === 'd1_7') return r.age_days >= 0 && r.age_days <= 7;
    if (agingFilter === 'd8_15') return r.age_days >= 8 && r.age_days <= 15;
    if (agingFilter === 'd16_30') return r.age_days >= 16 && r.age_days <= 30;
    if (agingFilter === 'd30p') return r.age_days > 30;
    return true;
  }), [filteredRecords, agingFilter]);

  const tableRecords = agingFilteredRecords.filter(
    (r: RepairRecord) => tableFilter === 'all' || r.status === tableFilter
  );

  const tabPendingCount = agingFilteredRecords.filter((r) => r.status === 'pending').length;
  const tabInprogCount = agingFilteredRecords.filter((r) => r.status === 'inprog').length;

  const groupedRows = groupByEquipCode(tableRecords);

  const barData = useMemo(() => {
    const map = new Map<string, { code: string; name: string; count: number }>();
    tableRecords.forEach((r) => {
      if (!map.has(r.equipTypeCode)) map.set(r.equipTypeCode, { code: r.equipTypeCode, name: r.equipTypeName, count: 0 });
      map.get(r.equipTypeCode)!.count++;
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [tableRecords]);

  const jobData = useMemo(() => {
    const map = new Map<string, number>();
    tableRecords.forEach((r) => { map.set(r.detail, (map.get(r.detail) ?? 0) + 1); });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [tableRecords]);

  const maxBarCount = barData.length > 0 ? barData[0].count : 1;
  const maxJobCount = jobData.length > 0 ? jobData[0].count : 1;

  // Aging buckets
  const agingBuckets = useMemo(() => {
    const get = (key: string) => apiSummary?.byAge.find((b) => b.key === key)?.count ?? 0;
    return { d1_7: get('0') + get('1_7'), d8_15: get('8_15'), d16_30: get('16_30'), d30p: get('over_30') };
  }, [apiSummary]);

  // Date label for header
  const now = new Date();
  const thDay = now.getDate().toString().padStart(2, '0');
  const thMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const thMonth = thMonths[now.getMonth()];
  const thYear = now.getFullYear() + 543;
  const dateLabel = `${thDay} ${thMonth} ${thYear}`;

  return (
    <>
    {chartModal && <ChartRecordsModal label={chartModal.label} color={chartModal.color} records={chartModal.records} variant={chartModal.variant} onClose={() => setChartModal(null)} />}
    <div className="p-2 sm:p-4">
      <PageBreadCrumb
        pageTitle="สรุปรายการแจ้งซ่อม (อยู่ระหว่างดำเนินการ)"
        pageName={['รายงาน', 'สรุปรายการแจ้งซ่อม (อยู่ระหว่างดำเนินการ)']}
        paths={['', '']}
      />

      {/* ── Card wrapper ── */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-3 sm:p-6">
        {/* ── SearchForm ── */}
        <SearchForm onSearch={setFilters} />

        {/* ── Charts + KPI Row: 2 col (Donut ซ้าย | KPI ขวา) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 mb-4">

          {/* Donut Card */}
          <div className="shadow-xl bg-white border border-[#E4E2DC] rounded-xl p-4 sm:p-6 flex flex-col justify-between">
            <div className="text-sm font-semibold tracking-wider uppercase text-gray-800 mb-3 sm:mb-5">
              สัดส่วนสถานะ
            </div>
            <div className="flex flex-col items-center justify-center py-2">
              <svg className="w-44 h-44 sm:w-56 sm:h-56 my-2" viewBox="0 0 160 160" role="img" aria-label="แผนภูมิวงกลมสัดส่วนสถานะ" style={{ flexShrink: 0 }}>
                {/* track */}
                <circle cx="80" cy="80" r="54" fill="none" stroke="#E4E2DC" strokeWidth="22" />
                {/* inprog arc (teal) */}
                <circle
                  cx="80" cy="80" r="54" fill="none"
                  stroke="#1D9E75" strokeWidth="22"
                  strokeDasharray={`${inprogArc} ${CIRC}`}
                  strokeDashoffset={0}
                  transform="rotate(-90 80 80)"
                />
                {/* pending arc (amber) */}
                <circle
                  cx="80" cy="80" r="54" fill="none"
                  stroke="#EF9F27" strokeWidth="22"
                  strokeDasharray={`${pendingArc} ${CIRC}`}
                  strokeDashoffset={-inprogArc}
                  transform="rotate(-90 80 80)"
                />
                {/* center text */}
                <text x="80" y="74" textAnchor="middle" fontFamily="'IBM Plex Sans Thai', sans-serif" fontSize="30" fontWeight="600" fill="#1A1918">{totalCount}</text>
                <text x="80" y="93" textAnchor="middle" fontFamily="'IBM Plex Sans Thai', sans-serif" fontSize="12" fill="#9A9890">รายการ</text>
              </svg>
              <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2.5 sm:gap-6 mt-4 w-full">
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1D9E75] flex-shrink-0" />
                  <span className="text-gray-600 whitespace-nowrap">อยู่ระหว่างดำเนินการ</span>
                  <span className="font-semibold text-gray-800">{inprogCount}</span>
                  <span className="text-xs text-gray-400 ml-0.5">({inprogPct}%)</span>
                </div>
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EF9F27] flex-shrink-0" />
                  <span className="text-gray-600 whitespace-nowrap">รอมอบหมายงานช่าง</span>
                  <span className="font-semibold text-gray-800">{pendingCount}</span>
                  <span className="text-xs text-gray-400 ml-0.5">({pendingPct}%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Cards (flex-col on mobile & desktop, 3 columns on tablet) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">

            {/* Total */}
            <div className="shadow-xl bg-white border border-[#E4E2DC] rounded-xl p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#2170C4]" />
              <div className="absolute top-4 right-4 flex items-center">
                <Image src="/icons/repair_all.svg" alt="total" width={48} height={48} className="w-10 h-10 sm:w-12 sm:h-12" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-medium tracking-wider uppercase text-gray-800">รายการทั้งหมด</div>
                <div className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#2170C4] my-1">{totalCount}</div>
              </div>
              <div className="text-xs text-gray-500">รายการรอซ่อมทั้งหมด</div>
            </div>

            {/* Pending */}
            <div className="shadow-xl bg-white border border-[#E4E2DC] rounded-xl p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#EF9F27]" />
              <div className="absolute top-4 right-4 flex items-center">
                <Image src="/icons/repair_man.svg" alt="pending" width={48} height={48} className="w-10 h-10 sm:w-12 sm:h-12" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-medium tracking-wider uppercase text-gray-800">รอมอบหมายงานช่าง</div>
                <div className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#854F0B] my-1">{pendingCount}</div>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">ยังไม่ได้มอบหมายช่าง</div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FAEEDA] text-[#854F0B]">
                  {pendingPct}%
                </span>
              </div>
            </div>

            {/* Inprog */}
            <div className="shadow-xl bg-white border border-[#E4E2DC] rounded-xl p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#1D9E75]" />
              <div className="absolute top-4 right-4 flex items-center">
                <Image src="/icons/repair_process.svg" alt="inprog" width={48} height={48} className="w-10 h-10 sm:w-12 sm:h-12" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-medium tracking-wider uppercase text-gray-800">อยู่ระหว่างดำเนินการ</div>
                <div className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#1D9E75] my-1">{inprogCount}</div>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">ช่างรับงานแล้ว</div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#E1F5EE] text-[#085041]">
                  {inprogPct}%
                </span>
              </div>
            </div>

          </div>
        </div>

        
        {/* ── Aging Quick Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[
            {
              filterKey: 'd1_7' as const,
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
              filterKey: 'd8_15' as const,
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
              filterKey: 'd16_30' as const,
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
              filterKey: 'd30p' as const,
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
              onClick={() => {
                if (card.count === 0) return;
                const next = agingFilter === card.filterKey ? 'all' : card.filterKey;
                setAgingFilter(next);
                setTableFilter('all');
              }}
              className="p-3 sm:p-4 rounded-xl relative overflow-hidden transition-all duration-150"
              style={{
                background: card.bg,
                border: agingFilter === card.filterKey ? `2px solid ${card.accent}` : `1px solid ${card.accent}22`,
                cursor: card.count > 0 ? 'pointer' : 'default',
                boxShadow: agingFilter === card.filterKey ? `0 0 0 3px ${card.accent}22` : undefined,
                opacity: card.count === 0 ? 0.5 : 1,
              }}
            >
              {/* top-left accent line */}
              <div className="absolute top-0 left-0 w-[3px] h-full" style={{ background: card.accent, borderRadius: '14px 0 0 14px' }} />
              {/* header row */}
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs sm:text-sm font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full" style={{ color: card.accent, background: card.pill, border: `1px solid ${card.accent}33` }}>
                  {card.label}
                </span>
                <span className="opacity-60">{card.icon}</span>
              </div>
              {/* big number */}
              <div className="text-3xl sm:text-4xl font-bold tracking-tight mb-1" style={{ color: card.accent }}>
                {card.count}
                <span className="text-xs sm:text-sm font-normal text-gray-400 ml-1 tracking-normal">รายการ</span>
              </div>
              {/* sublabel */}
              <div className="text-[11px] sm:text-xs text-gray-500 font-normal truncate">{card.sublabel}</div>
              {/* percentage bar */}
              {totalCount > 0 && (
                <div className="mt-2.5 h-[3px] rounded-full overflow-hidden" style={{ background: `${card.accent}22` }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${+((card.count / totalCount) * 100).toFixed(1)}%`, background: card.accent }} />
                </div>
              )}
              {totalCount > 0 && (
                <div className="text-right text-[10px] mt-1 font-semibold" style={{ color: card.accent }}>
                  {+((card.count / totalCount) * 100).toFixed(1)}%
                </div>
              )}
            </div>
          ))}
        </div>
        {/* ── Detail Table ── */}
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-3 sm:p-6 shadow-sm mb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
            <div className="text-base sm:text-lg font-semibold tracking-wide uppercase text-gray-800">
              รายละเอียดรายการแจ้งซ่อมทั้งหมด
            </div>
            {/* Filter tabs */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center w-full sm:w-auto">
              {agingFilter !== 'all' && (() => {
                const agingAccent = { d1_7: '#2170C4', d8_15: '#1D9E75', d16_30: '#EF9F27', d30p: '#dc2626' }[agingFilter];
                return (
                <div style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 99, background: agingAccent, border: `1px solid ${agingAccent}`, overflow: 'hidden', fontSize: 11.5, color: '#fff', fontFamily: 'inherit' }}>
                  <button
                    onClick={() => setTableFilter('all')}
                    style={{ padding: '5px 8px 5px 12px', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5 }}
                  >
                    {{ d1_7: '1–7 วัน', d8_15: '8–15 วัน', d16_30: '16–30 วัน', d30p: '>30 วัน' }[agingFilter]}
                    {` (${tableRecords.length})`}
                  </button>
                  <button
                    onClick={() => setAgingFilter('all')}
                    style={{ padding: '5px 10px 5px 4px', background: 'transparent', border: 'none', borderLeft: '1px solid rgba(255,255,255,0.3)', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5 }}
                  >
                    ✕
                  </button>
                </div>
                );
              })()}
              {([['all', `ทั้งหมด (${filteredRecords.length})`], ['pending', `รอมอบหมาย (${tabPendingCount})`], ['inprog', `ดำเนินการ (${tabInprogCount})`]] as const).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => { if (val === 'all') setAgingFilter('all'); setTableFilter(val); }}
                  style={{
                    fontSize: 11.5, padding: '5px 12px', borderRadius: 99,
                    border: `1px solid ${tableFilter === val && (val !== 'all' || agingFilter === 'all') ? '#2170C4' : '#CCCAC2'}`,
                    background: tableFilter === val && (val !== 'all' || agingFilter === 'all') ? '#2170C4' : 'transparent',
                    color: tableFilter === val && (val !== 'all' || agingFilter === 'all') ? '#fff' : '#5C5B57',
                    cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto w-full">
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
                        <tr key={row.repairNo} style={{ borderBottom: '1px solid #E4E2DC' }}>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <span style={{ fontSize: 12, color: '#9A9890', fontWeight: 500 }}>{idx + 1}</span>
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top' }}>
                            <a
                              href={`/summary-report-maintenance/form/${row.serviceReqId}/?mode=view&type=undefined&no=`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: '#2170C4', fontWeight: 500, textDecoration: 'underline', cursor: 'pointer' }}
                            >
                              {row.repairNo}
                            </a>
                          </td>
                          <td style={{ padding: '12px 12px 12px 0', verticalAlign: 'top', fontSize: 12.5, color: '#5C5B57' }}>
                            {(() => { const [y, m, d] = row.repairDate.split('-'); return `${d}/${m}/${parseInt(y) + 543}`; })()}<br />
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">

          {/* ประเภทงานซ่อมที่พบ */}
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-4 sm:p-6 shadow-sm">
            <div className="text-sm sm:text-base font-semibold tracking-wider uppercase text-gray-800 mb-4 sm:mb-5">
              ประเภทงานซ่อมที่พบ
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {jobData.length === 0 ? (
                <div style={{ color: '#9A9890', fontSize: 13 }}>ไม่มีข้อมูล</div>
              ) : (
                jobData.map((job: ApiChartItem, i: number) => (
                  <div
                    key={job.name}
                    onClick={() => setChartModal({ label: job.name, color: BAR_COLORS[i % BAR_COLORS.length], records: tableRecords.filter((r) => r.detail === job.name), variant: 'job' })}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', borderRadius: 8, padding: '4px 6px', margin: '-4px -6px', transition: 'background .1s' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8f7f5')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  >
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
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-4 sm:p-6 shadow-sm">
            <div className="text-sm sm:text-base font-semibold tracking-wider uppercase text-gray-800 mb-4 sm:mb-5">
              รายการซ่อมแยกตามประเภทรถ
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {barData.length === 0 ? (
                <div style={{ color: '#9A9890', fontSize: 13 }}>ไม่มีข้อมูล</div>
              ) : (
                barData.map((bar: { code: string; name: string; count: number }, i: number) => {
                  return (
                    <div
                      key={bar.code}
                      onClick={() => setChartModal({ label: `${bar.name} (${bar.code})`, color: BAR_COLORS[i % BAR_COLORS.length], records: tableRecords.filter((r) => r.equipTypeCode === bar.code), variant: 'equipType' })}
                      style={{ cursor: 'pointer', borderRadius: 8, padding: '6px 8px', margin: '-6px -8px', transition: 'background .1s' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f8f7f5')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                    >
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

        {/* ── Footer ── */}
        <div className="mt-6 pt-4 border-t border-[#E4E2DC] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-gray-400">
          <div>
            <span className="font-semibold text-gray-600 tracking-wide">Equipment Repair Report</span>
            {' · '}ข้อมูล ณ วันที่ {dateLabel}
          </div>
        </div>

      </div>
    </div>
    </>
  );
}
