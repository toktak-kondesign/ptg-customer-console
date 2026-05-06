'use client';

import React, { useEffect, useRef } from "react";
import dayjs from "dayjs";

interface ServiceReq {
    serviceReq_id: string;
    serviceType_id: number; // 2 = ซ่อม, 5 = PM
    assigned_date: string; // "YYYY-MM-DD"
    finish_date: string; // "YYYY-MM-DD"
    total_minutes?: number;
    total_minutes_5?: number;
    suspend_minutes?: number;
    suspend_minutes_5?: number;
    ticket_no_assign?: string;
    time_start?: string; // start time with date
    time_end?: string; // end time with date
    
    // Add additional fields used in the detailed view
    reporterName?: string;
    department?: string;
    problem_detail?: string;
    repairStaffName?: string;
    score?: number | string;
    assessmentStar?: number;
    solution_detail?: string;
    
    // Timings for different status rows
    repairStartDate?: string;
    repairEndDate?: string;
    suspendStartDate?: string;
    suspendEndDate?: string;
    maintStartDate?: string;
    maintEndDate?: string;
    
    totalTimeStr?: string;
    totalYMinutes?: number;
    totalG2Minutes?: number;
    totalMinutes?: number;

    repairCount?: number;
    suspendCount?: number;
    maintCount?: number;

    outsideRepairCount?: number;
    outsideSuspendCount?: number;
    outsideMaintCount?: number;

    outsideRepairMinutes?: number;
    outsideSuspendMinutes?: number;
    outsideMaintMinutes?: number;

    outsideRepairCost?: number;
    outsideMaintCost?: number;
}

interface VehicleData {
    id: string; // EquipID
    registration: string; // xVehicleID_c
    number: string; // Description (No.)
    serviceReqs: ServiceReq[];
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

interface DataTableMaintenanceHoursProps {
    data?: SectionData[];
    monthYear?: string;
    loading?: boolean;
}

/** ชื่อผู้รับผิดชอบหลายคน: คั่นด้วย comma ให้ขึ้นบรรทัดใหม่ (บรรทัดแรกมี comma ท้ายชื่อคนแรก) */
function formatResponsibleNames(text: string | undefined, emptyLabel: string): React.ReactNode {
    const raw = (text ?? '').trim() || emptyLabel;
    if (raw === emptyLabel || !raw.includes(',')) return raw;
    const segments = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (segments.length <= 1) return raw;
    return segments.map((seg, idx) => (
        <React.Fragment key={idx}>
            {idx > 0 ? <br /> : null}
            {seg}
            {idx < segments.length - 1 ? ',' : ''}
        </React.Fragment>
    ));
}

const DataTableMaintenanceHours: React.FC<DataTableMaintenanceHoursProps> = ({ data, monthYear, loading }) => {
    const tableRef = useRef<HTMLDivElement>(null);

    const formatDuration = (totalMinutes: number): string => {
        if (!totalMinutes || isNaN(totalMinutes)) return '-';
        
        const roundedMins = Math.round(totalMinutes);
        const days = Math.floor(roundedMins / (24 * 60));
        const remainingMinutesAfterDays = roundedMins % (24 * 60);
        const hours = Math.floor(remainingMinutesAfterDays / 60);
        const minutes = remainingMinutesAfterDays % 60;
        
        return `${days}วัน ${hours}ชม. ${minutes}น.`;
    };

    /** จำนวน / จำนวนครั้ง: คั่นหลักพันเมื่อ ≥ 1,000 (เช่น 1,000) */
    const formatCountTh = (n: number) => Math.round(Number.isFinite(n) ? n : 0).toLocaleString('th-TH');

    /** ค่าใช้จ่าย (บาท): คั่นหลัก + ทศนิยมเมื่อจำเป็น */
    const formatBaht = (n: number) =>
        (Number.isFinite(n) ? n : 0).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

    /** รวมนาทีทุกประเภท → แสดงเวลา รวม (รวม 0 นาที = 0วัน 0ชม. 0น.) */
    const formatDurationCombined = (totalMinutes: number): string => {
        const roundedMins = Math.round(totalMinutes || 0);
        const days = Math.floor(roundedMins / (24 * 60));
        const rem = roundedMins % (24 * 60);
        const hours = Math.floor(rem / 60);
        const minutes = rem % 60;
        return `${days}วัน ${hours}ชม. ${minutes}น.`;
    };

    useEffect(() => {
        const handleMouseEnter = (e: MouseEvent) => {
            const target = e.target;
            if (target instanceof HTMLElement && target.classList.contains('tooltip-trigger')) {
                // ... (existing logic for other tooltips if any, but currently only used for No. column)
            }
        };

        const handleMouseLeave = (e: MouseEvent) => {
            if (e.target instanceof HTMLElement && e.target.classList.contains('tooltip-trigger')) {
                const tooltipEl = document.getElementById('custom-tooltip');
                if (tooltipEl) tooltipEl.style.opacity = '0';
            }
        };

        const handleClick = (e: MouseEvent) => {
            const trigger = (e.target as HTMLElement).closest('.clickable-cell');
            if (trigger) {
                const equipId = trigger.getAttribute('data-equip-id');
                if (equipId) {
                    let dateParams = "";
                    if (monthYear) {
                        const start = dayjs(monthYear).startOf('month').format('YYYY-MM-DD');
                        const end = dayjs(monthYear).endOf('month').format('YYYY-MM-DD');
                        dateParams = `&start_date=${start}&end_date=${end}`;
                    }
                    window.open(`/repair-service-waiting-send/detail/?EquipID=${encodeURIComponent(equipId.trim())}&hide_staff=true${dateParams}`, '_blank');
                }
            }
        };

        document.addEventListener('mouseenter', handleMouseEnter, true);
        document.addEventListener('mouseleave', handleMouseLeave, true);
        document.addEventListener('click', handleClick, true);
        return () => {
            document.removeEventListener('mouseenter', handleMouseEnter, true);
            document.removeEventListener('mouseleave', handleMouseLeave, true);
            document.removeEventListener('click', handleClick, true);
        };
    }, [monthYear]);

    // … | ภายใน เวลา + ภายนอก เวลา: กว้างพอบรรทัดเดียว | รวม(3 ช่อง) | หมายเหตุ
    const gridTemplate =
        "52px minmax(124px,1.05fr) minmax(138px,1.05fr) minmax(132px,1.1fr) 100px 60px minmax(118px,0.38fr) 66px minmax(118px,0.38fr) 78px repeat(3, minmax(122px, 0.34fr)) minmax(80px,0.65fr)";

    const dash = '-';

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: 'max-content' }}>
                <style jsx>{`
                    .cell { border: 1px solid #d1d5db; padding: 8px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 12px; }
                    .cell-tot-narrow { padding: 6px 6px; font-size: 12px; line-height: 1.2; white-space: nowrap; }
                    .header { background-color: #d9e2f3; font-weight: bold; }
                    .header-tot-sub { white-space: nowrap; font-size: 11px; padding-left: 4px; padding-right: 4px; }
                    .header-time-sub { white-space: nowrap; font-size: 11px; padding-left: 4px; padding-right: 4px; }
                    .cell-time-inline { white-space: nowrap; padding: 6px 4px; font-size: 12px; }
                    .clickable-cell:hover { color: #2563eb; text-decoration: underline; }
                `}</style>
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header (FM-MT-15) ===== */}
                    <div className="grid header" style={{ gridTemplateRows: 'repeat(2, 44px)', gridTemplateColumns: gridTemplate }}>
                        <div className="cell" style={{ gridColumn: '1 / 2', gridRow: '1 / 3' }}>ลำดับ</div>
                        <div className="cell" style={{ gridColumn: '2 / 3', gridRow: '1 / 3' }}>ทะเบียนรถ/<br />เครื่องจักร</div>
                        <div className="cell" style={{ gridColumn: '3 / 4', gridRow: '1 / 3' }}>No.</div>
                        <div className="cell" style={{ gridColumn: '4 / 5', gridRow: '1 / 3' }}>ชื่อผู้รับผิดชอบ</div>
                        <div className="cell" style={{ gridColumn: '5 / 6', gridRow: '1 / 3' }}>ประเภท</div>
                        <div className="cell" style={{ gridColumn: '6 / 8', gridRow: '1 / 2' }}>ซ่อม/บำรุงรักษาภายใน</div>
                        <div className="cell" style={{ gridColumn: '8 / 11', gridRow: '1 / 2' }}>ซ่อม/บำรุงรักษาภายนอก</div>
                        <div className="cell" style={{ gridColumn: '11 / 14', gridRow: '1 / 2' }}>รวมซ่อมและบำรุงรักษาทั้งหมด</div>
                        <div className="cell" style={{ gridColumn: '14 / 15', gridRow: '1 / 3' }}>หมายเหตุ</div>
                        <div className="cell" style={{ gridColumn: '6 / 7', gridRow: '2 / 3' }}>จำนวน</div>
                        <div className="cell header-time-sub" style={{ gridColumn: '7 / 8', gridRow: '2 / 3' }}>เวลา</div>
                        <div className="cell" style={{ gridColumn: '8 / 9', gridRow: '2 / 3' }}>จำนวนครั้ง</div>
                        <div className="cell header-time-sub" style={{ gridColumn: '9 / 10', gridRow: '2 / 3' }}>เวลา</div>
                        <div className="cell" style={{ gridColumn: '10 / 11', gridRow: '2 / 3' }}>ค่าใช้จ่าย (บาท)</div>
                        <div className="cell header-tot-sub" style={{ gridColumn: '11 / 12', gridRow: '2 / 3' }}>จำนวนครั้ง</div>
                        <div className="cell header-tot-sub" style={{ gridColumn: '12 / 13', gridRow: '2 / 3' }}>เวลา</div>
                        <div className="cell header-tot-sub" style={{ gridColumn: '13 / 14', gridRow: '2 / 3' }}>ค่าใช้จ่าย (บาท)</div>
                    </div>

                    {loading ? (
                        <div className="text-center py-12 flex flex-col items-center gap-2">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            กำลังโหลด...
                        </div>
                    ) : (data && data.length > 0 && !(data[0] as any).noData) ? (
                        (() => {
                            return data.map((section, sIdx) => {
                                let sectionIdx = 0;
                                return (
                                <div key={sIdx}>
                                    {/* Section Title (orange) */}
                                    <div className="bg-[#ffe699] border border-gray-300 font-bold p-2 text-sm text-left px-4">{section.title}</div>
                                    {section.vehicles?.map((equipment, vIdx) => (
                                        <div key={vIdx}>
                                            {equipment.serviceReqs.map((ticket, tIdx) => {
                                                sectionIdx++;
                                                const repairCount = Math.max(
                                                    0,
                                                    Number.isFinite(ticket.repairCount as any)
                                                        ? Number(ticket.repairCount)
                                                        : (ticket.totalMinutes || 0) > 0
                                                            ? (ticket.score && ticket.score !== '-' ? Number(ticket.score) : 1)
                                                            : 0
                                                );
                                                const suspendCount = Math.max(
                                                    0,
                                                    Number.isFinite(ticket.suspendCount as any)
                                                        ? Number(ticket.suspendCount)
                                                        : (ticket.totalYMinutes || 0) > 0 ? 1 : 0
                                                );
                                                const maintCount = Math.max(
                                                    0,
                                                    Number.isFinite(ticket.maintCount as any)
                                                        ? Number(ticket.maintCount)
                                                        : (ticket.totalG2Minutes || 0) > 0 ? 1 : 0
                                                );
                                                
                                                const repairTimeStr = formatDuration(ticket.totalMinutes || 0);
                                                const suspendTimeStr = (ticket.totalYMinutes || 0) > 0 ? formatDuration(ticket.totalYMinutes || 0) : dash;
                                                const maintTimeStr = (ticket.totalG2Minutes || 0) > 0 ? formatDuration(ticket.totalG2Minutes || 0) : dash;

                                                const outRepairCount = Math.max(0, Number(ticket.outsideRepairCount ?? 0));
                                                const outSuspendCount = Math.max(0, Number(ticket.outsideSuspendCount ?? 0));
                                                const outMaintCount = Math.max(0, Number(ticket.outsideMaintCount ?? 0));

                                                const outRepairTimeStr = (ticket.outsideRepairMinutes || 0) > 0 ? formatDuration(ticket.outsideRepairMinutes || 0) : dash;
                                                const outSuspendTimeStr = (ticket.outsideSuspendMinutes || 0) > 0 ? formatDuration(ticket.outsideSuspendMinutes || 0) : dash;
                                                const outMaintTimeStr = (ticket.outsideMaintMinutes || 0) > 0 ? formatDuration(ticket.outsideMaintMinutes || 0) : dash;

                                                const outRepairCost = Number(ticket.outsideRepairCost ?? 0);
                                                const outMaintCost = Number(ticket.outsideMaintCost ?? 0);
                                                const outRepairCostDisplay = outRepairCost > 0 ? formatBaht(outRepairCost) : dash;
                                                const outMaintCostDisplay = outMaintCost > 0 ? formatBaht(outMaintCost) : dash;

                                                const ticketTotalCount =
                                                    repairCount + suspendCount + maintCount +
                                                    outRepairCount + outSuspendCount + outMaintCount;
                                                const ticketTotalMinutes =
                                                    (ticket.totalMinutes || 0) +
                                                    (ticket.totalYMinutes || 0) +
                                                    (ticket.totalG2Minutes || 0) +
                                                    (ticket.outsideRepairMinutes || 0) +
                                                    (ticket.outsideSuspendMinutes || 0) +
                                                    (ticket.outsideMaintMinutes || 0);
                                                const totalTimeDisplay = formatDurationCombined(ticketTotalMinutes);
                                                const costDisplay = formatBaht(outRepairCost + outMaintCost);

                                                const fmtInQty = (n: number) => (n > 0 ? formatCountTh(n) : dash);

                                                return (
                                                    <div key={tIdx} className="grid" style={{ gridTemplateColumns: gridTemplate, gridTemplateRows: 'repeat(3, auto)' }}>
                                                        {/* Merged columns spanning 3 rows */}
                                                        <div className="cell" style={{ gridColumn: '1/2', gridRow: 'span 3', alignItems: 'flex-start' }}>{sectionIdx}</div>
                                                        <div className="cell" style={{ gridColumn: '2/3', gridRow: 'span 3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{equipment.registration || dash}</div>
                                                        <div className="cell clickable-cell cursor-pointer" style={{ gridColumn: '3/4', gridRow: 'span 3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }} data-equip-id={equipment.id}>{equipment.number || dash}</div>
                                                        <div className="cell text-blue-600" style={{ gridColumn: '4/5', gridRow: 'span 3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{formatResponsibleNames(ticket.repairStaffName, dash)}</div>

                                                        {/* Row 1: Green (งานซ่อม) */}
                                                        <div className="cell bg-green-600 text-white font-bold" style={{ gridColumn: '5/6' }}>งานซ่อม</div>
                                                        <div className="cell bg-[#e2efda]" style={{ gridColumn: '6/7' }}>{fmtInQty(repairCount)}</div>
                                                        <div className="cell cell-time-inline bg-[#e2efda]" style={{ gridColumn: '7/8' }}>{repairTimeStr}</div>
                                                        <div className="cell bg-[#e2efda]" style={{ gridColumn: '8/9' }}>{fmtInQty(outRepairCount)}</div>
                                                        <div className="cell cell-time-inline bg-[#e2efda]" style={{ gridColumn: '9/10' }}>{outRepairTimeStr}</div>
                                                        <div className="cell bg-[#e2efda]" style={{ gridColumn: '10/11' }}>{outRepairCostDisplay}</div>

                                                        {/* Row 2: Yellow (รออะไหล่) */}
                                                        <div className="cell bg-[#fdff00] text-black font-bold" style={{ gridColumn: '5/6', gridRow: '2' }}>รออะไหล่</div>
                                                        <div className="cell bg-[#fff2cc]" style={{ gridColumn: '6/7', gridRow: '2' }}>{fmtInQty(suspendCount)}</div>
                                                        <div className="cell cell-time-inline bg-[#fff2cc]" style={{ gridColumn: '7/8', gridRow: '2' }}>{suspendTimeStr}</div>
                                                        <div className="cell bg-[#fff2cc]" style={{ gridColumn: '8/9', gridRow: '2' }}>{fmtInQty(outSuspendCount)}</div>
                                                        <div className="cell cell-time-inline bg-[#fff2cc]" style={{ gridColumn: '9/10', gridRow: '2' }}>{outSuspendTimeStr}</div>
                                                        <div className="cell bg-[#fff2cc]" style={{ gridColumn: '10/11', gridRow: '2' }}>{dash}</div>

                                                        {/* Row 3: Gray (บำรุงรักษา) */}
                                                        <div className="cell bg-[#808080] text-white font-bold" style={{ gridColumn: '5/6', gridRow: '3' }}>บำรุงรักษา</div>
                                                        <div className="cell bg-[#f2f2f2]" style={{ gridColumn: '6/7', gridRow: '3' }}>{fmtInQty(maintCount)}</div>
                                                        <div className="cell cell-time-inline bg-[#f2f2f2]" style={{ gridColumn: '7/8', gridRow: '3' }}>{maintTimeStr}</div>
                                                        <div className="cell bg-[#f2f2f2]" style={{ gridColumn: '8/9', gridRow: '3' }}>{fmtInQty(outMaintCount)}</div>
                                                        <div className="cell cell-time-inline bg-[#f2f2f2]" style={{ gridColumn: '9/10', gridRow: '3' }}>{outMaintTimeStr}</div>
                                                        <div className="cell bg-[#f2f2f2]" style={{ gridColumn: '10/11', gridRow: '3' }}>{outMaintCostDisplay}</div>

                                                        {/* รวม: แต่ละหัวข้อ merge 3 แถว ค่ารวม จัดกลาง พื้นขาว */}
                                                        <div
                                                            className="cell cell-tot-narrow border border-gray-300"
                                                            style={{
                                                                gridColumn: '11/12',
                                                                gridRow: '1 / 4',
                                                                backgroundColor: '#ffffff',
                                                                justifyContent: 'center',
                                                                alignItems: 'center',
                                                            }}
                                                        >
                                                            {formatCountTh(ticketTotalCount)}
                                                        </div>
                                                        <div
                                                            className="cell cell-tot-narrow border border-gray-300"
                                                            style={{
                                                                gridColumn: '12/13',
                                                                gridRow: '1 / 4',
                                                                backgroundColor: '#ffffff',
                                                                justifyContent: 'center',
                                                                alignItems: 'center',
                                                                textAlign: 'center',
                                                            }}
                                                        >
                                                            {totalTimeDisplay}
                                                        </div>
                                                        <div
                                                            className="cell cell-tot-narrow border border-gray-300"
                                                            style={{
                                                                gridColumn: '13/14',
                                                                gridRow: '1 / 4',
                                                                backgroundColor: '#ffffff',
                                                                justifyContent: 'center',
                                                                alignItems: 'center',
                                                            }}
                                                        >
                                                            {costDisplay}
                                                        </div>

                                                        <div
                                                            className="cell border border-gray-300"
                                                            style={{
                                                                gridColumn: '14/15',
                                                                gridRow: '1 / 4',
                                                                backgroundColor: '#ffffff',
                                                                justifyContent: 'center',
                                                                alignItems: 'center',
                                                                textAlign: 'center',
                                                            }}
                                                        />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                                );
                            });
                        })()
                    ) : (
                        <div className="text-center py-20 text-gray-500">ไม่พบข้อมูล</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableMaintenanceHours;