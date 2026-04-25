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

    // Grid: ที่ | ทะเบียนรถ/เครื่องจักร | No. | ชื่อผู้รับผิดชอบ | ประเภท | จำนวน | เวลา | หมายเหตุ
    const gridTemplate = "60px 150px 220px 200px 120px 80px 160px 200px";

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: 'max-content' }}>
                <style jsx>{`
                    .cell { border: 1px solid #d1d5db; padding: 8px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 13px; }
                    .header { background-color: #f2f2f2; font-weight: bold; }
                    .clickable-cell:hover { color: #2563eb; text-decoration: underline; }
                `}</style>
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div className="grid header" style={{ gridTemplateRows: 'repeat(2, 40px)', gridTemplateColumns: gridTemplate }}>
                        <div className="cell" style={{ gridColumn: '1 / 2', gridRow: '1 / 3' }}>ที่</div>
                        <div className="cell" style={{ gridColumn: '2 / 3', gridRow: '1 / 3' }}>ทะเบียนรถ/<br/>เครื่องจักร</div>
                        <div className="cell" style={{ gridColumn: '3 / 4', gridRow: '1 / 3' }}>No.</div>
                        <div className="cell" style={{ gridColumn: '4 / 5', gridRow: '1 / 3' }}>ชื่อผู้รับผิดชอบ</div>
                        <div className="cell" style={{ gridColumn: '5 / 8', gridRow: '1 / 2' }}>รายการ</div>
                        <div className="cell" style={{ gridColumn: '5 / 6', gridRow: '2 / 3' }}>ประเภท</div>
                        <div className="cell" style={{ gridColumn: '6 / 7', gridRow: '2 / 3' }}>จำนวน</div>
                        <div className="cell" style={{ gridColumn: '7 / 8', gridRow: '2 / 3' }}>เวลา</div>
                        <div className="cell" style={{ gridColumn: '8 / 9', gridRow: '1 / 3' }}>หมายเหตุ</div>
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
                                                const repairCount = (ticket.totalMinutes || 0) > 0 ? 
                                                    (ticket.score && ticket.score !== '-' ? Number(ticket.score) : 1) : 0;
                                                const suspendCount = (ticket.totalYMinutes || 0) > 0 ? 1 : 0;
                                                const maintCount = (ticket.totalG2Minutes || 0) > 0 ? 1 : 0;
                                                
                                                return (
                                                    <div key={tIdx} className="grid" style={{ gridTemplateColumns: gridTemplate, gridTemplateRows: 'repeat(3, auto)' }}>
                                                        {/* Merged columns spanning 3 rows */}
                                                        <div className="cell" style={{ gridColumn: '1/2', gridRow: 'span 3', alignItems: 'flex-start' }}>{sectionIdx}</div>
                                                        <div className="cell" style={{ gridColumn: '2/3', gridRow: 'span 3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{equipment.registration || '-'}</div>
                                                        <div className="cell clickable-cell cursor-pointer" style={{ gridColumn: '3/4', gridRow: 'span 3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }} data-equip-id={equipment.id}>{equipment.number || '-'}</div>
                                                        <div className="cell text-blue-600" style={{ gridColumn: '4/5', gridRow: 'span 3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{ticket.repairStaffName || '-'}</div>

                                                        {/* Row 1: Green (งานซ่อม) */}
                                                        <div className="cell bg-green-600 text-white font-bold" style={{ gridColumn: '5/6' }}>งานซ่อม</div>
                                                        <div className="cell bg-[#e2efda]" style={{ gridColumn: '6/7' }}>{repairCount}</div>
                                                        <div className="cell bg-[#e2efda]" style={{ gridColumn: '7/8' }}>{formatDuration(ticket.totalMinutes || 0)}</div>

                                                        {/* Row 2: Yellow (รออะไหล่) */}
                                                        <div className="cell bg-[#fdff00] text-black font-bold" style={{ gridColumn: '5/6', gridRow: '2' }}>รออะไหล่</div>
                                                        <div className="cell bg-[#fff2cc]" style={{ gridColumn: '6/7', gridRow: '2' }}>{suspendCount}</div>
                                                        <div className="cell bg-[#fff2cc]" style={{ gridColumn: '7/8', gridRow: '2' }}>{(ticket.totalYMinutes || 0) > 0 ? formatDuration(ticket.totalYMinutes || 0) : '-'}</div>

                                                        {/* Row 3: Gray (บำรุงรักษา) */}
                                                        <div className="cell bg-[#808080] text-white font-bold" style={{ gridColumn: '5/6', gridRow: '3' }}>บำรุงรักษา</div>
                                                        <div className="cell bg-[#f2f2f2]" style={{ gridColumn: '6/7', gridRow: '3' }}>{maintCount}</div>
                                                        <div className="cell bg-[#f2f2f2]" style={{ gridColumn: '7/8', gridRow: '3' }}>{(ticket.totalG2Minutes || 0) > 0 ? formatDuration(ticket.totalG2Minutes || 0) : '-'}</div>

                                                        {/* Remarks split into 3 rows with colors */}
                                                        <div className="cell bg-[#e2efda]" style={{ gridColumn: '8/9', gridRow: '1', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}></div>
                                                        <div className="cell bg-[#fff2cc]" style={{ gridColumn: '8/9', gridRow: '2', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}></div>
                                                        <div className="cell bg-[#f2f2f2]" style={{ gridColumn: '8/9', gridRow: '3', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}></div>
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