'use client';

import React, { useEffect, useRef } from "react";

interface VehicleData {
    id: string;
    registration: string;
    reporterName: string;
    department: string;
    repairType: string;
    solution_detail?: string | null;
    timeSlots: number[];
    total: number;
    remarks: string;
    segmentsY?: { start: number; end: number; sum: number }[];
    segmentsG2?: { start: number; end: number; sum: number }[];
    totalY?: number;
    totalY_PM?: number;
    totalG2?: number;
    staffData?: any;
    ticketNo?: string;
    ticketNos?: string[];
    requestDate?: string;
    problemDetail?: string;
    repairStaffName?: string;
    repairStartDate?: string;
    repairEndDate?: string;
    suspendStartDate?: string;
    suspendEndDate?: string;
    maintStartDate?: string;
    maintEndDate?: string;
    score?: number | string;
    assessmentStar?: number;
    totalTimeStr?: string;
    equipDescription?: string;
    assignments?: ServiceAssignment[];
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

interface ServiceAssignment {
    running_no: number;
    serviceReq_assignList_id: string;
    serviceReq_assign: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    repair_type_id: string;
    repair_list_id: string;
    problem_detail: string;
    create_date: string;
    serviceReq_id: string;
    serviceReqAssign_id: string;
    ticket_no_assign: string;
    serviceReq_date: string;
    assigned_date: string;
    estimate_date: string;
    finish_date: string | null;
    staff_id: string;
    diagnosis: string;
    carry_out_repairs: string;
    solution_detail: string | null;
    serviceStatus_id: number;
    estimate_work_time: number;
    time_slot: string;
    total_work_minutes: number;
    staff_firstName: string;
    staff_lastName: string;
    part_name: string;
    [key: string]: any;
}

interface ServiceReqAssignSuspend {
    ID: number;
    serviceReqAssign_id: string;
    suspend_StartDate: string;
    suspend_EndDate: string;
    suspend_remark: string;
}

interface StaffAssignment {
    staff_id: string;
    staff_name: string;
    part_name: string;
    total_hours: number;
    total_hours_5: number;
    suspend_hours: number;
    suspend_hours_5: number;
    count: number;
    created_id: number | string;
    created_name: string;
    serviceReq_assignSuspend: ServiceReqAssignSuspend[];
    service_assign_list: ServiceAssignment[];
    service_assign_task: any[];
}

interface Equipment {
    EquipID: string;
    Description: string;
    xVehicleID_c: string;
    service_assign_list: StaffAssignment[];
}

interface EquipType {
    equipType_id: string;
    equipType_code: string;
    equipType_name: string;
    equipments: Equipment[];
}

interface RepairType {
    type_id: string;
    type_name: string;
    equip_types: EquipType[];
}

interface SubRow {
    rowType: 'repair' | 'wait' | 'maintenance';
    ticketNo: string;
    solutionDetail: string;
    staffName: string;
    startDate?: string;
    endDate?: string | null;
    totalMinutes: number;
    score?: number | string;
    assessmentStar?: number;
}

const subRowConfig = {
    repair:      { bgClass: 'bg-[#e2efda]', labelBgClass: 'bg-green-600',  labelTextClass: 'text-white', label: 'งานซ่อม'   },
    wait:        { bgClass: 'bg-[#fff2cc]', labelBgClass: 'bg-[#fdff00]',  labelTextClass: 'text-black', label: 'รออะไหล่'  },
    maintenance: { bgClass: 'bg-[#f2f2f2]', labelBgClass: 'bg-[#808080]', labelTextClass: 'text-white', label: 'บำรุงรักษา' },
};

const buildSubRows = (v: VehicleData): SubRow[] => {
    const assignments: any[] = v.assignments || [];
    const suspends: any[] = (v.staffData as any)?.serviceReq_assignSuspend || [];

    const repairList = assignments.filter((a: any) => a.serviceType_id !== 5);
    const maintList  = assignments.filter((a: any) => a.serviceType_id === 5);

    const rows: SubRow[] = [];

    const realText = (s?: string | null) => (s && s !== '-' && s !== '_' && s.trim() !== '') ? s : null;

    if (repairList.length > 0) {
        repairList.forEach((a: any) => {
            rows.push({
                rowType: 'repair',
                ticketNo: a.ticket_no_assign || '',
                solutionDetail: realText(a.solution_detail) || realText(a.carry_out_repairs) || '',
                staffName: a.staff_fullName || [a.staff_firstName, a.staff_lastName].filter(Boolean).join(' ') || v.repairStaffName || '',
                startDate: a.assigned_date,
                endDate: a.finish_date,
                totalMinutes: Number(a.total_work_minutes) || 0,
                score: a.score ?? '-',
                assessmentStar: a.assessment_star ?? 0,
            });
        });
    } else {
        rows.push({ rowType: 'repair', ticketNo: '', solutionDetail: '', staffName: '', startDate: undefined, endDate: undefined, totalMinutes: 0 });
    }

    if (suspends.length > 0) {
        suspends.forEach((s: any) => {
            let mins = 0;
            if (s.suspend_StartDate && s.suspend_EndDate) {
                const d1 = new Date(s.suspend_StartDate);
                const d2 = new Date(s.suspend_EndDate);
                if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) mins = Math.max(0, (d2.getTime() - d1.getTime()) / 60000);
            }
            rows.push({ rowType: 'wait', ticketNo: '', solutionDetail: s.suspend_remark || '', staffName: '', startDate: s.suspend_StartDate, endDate: s.suspend_EndDate, totalMinutes: mins });
        });
    } else {
        rows.push({ rowType: 'wait', ticketNo: '', solutionDetail: '', staffName: '', startDate: v.suspendStartDate, endDate: v.suspendEndDate, totalMinutes: v.totalY || 0 });
    }

    if (maintList.length > 0) {
        maintList.forEach((a: any) => {
            rows.push({
                rowType: 'maintenance',
                ticketNo: a.ticket_no_assign || '',
                solutionDetail: realText(a.solution_detail) || realText(a.carry_out_repairs) || '',
                staffName: a.staff_fullName || [a.staff_firstName, a.staff_lastName].filter(Boolean).join(' ') || v.repairStaffName || '',
                startDate: a.assigned_date,
                endDate: a.finish_date,
                totalMinutes: Number(a.total_work_minutes) || 0,
                score: a.score ?? '-',
                assessmentStar: a.assessment_star ?? 0,
            });
        });
    } else {
        rows.push({ rowType: 'maintenance', ticketNo: '', solutionDetail: '', staffName: '', startDate: v.maintStartDate, endDate: v.maintEndDate, totalMinutes: v.totalG2 || 0 });
    }

    return rows;
};

interface DataTableDailyMaintenanceRepairProps {
    data?: SectionData[];
    apiData?: RepairType[];
    date?: string;
    loading?: boolean;
    onHasDataChange?: (has: boolean) => void;
    timeSlotMode?: '30-slots' | '2-slots';
}

const DataTableDailyMaintenanceRepair: React.FC<DataTableDailyMaintenanceRepairProps> = ({ data, apiData, date, loading, onHasDataChange }) => {
    const tableRef = useRef<HTMLDivElement>(null);

    const formatDuration = (totalMinutes: number): string => {
        if (!totalMinutes || isNaN(totalMinutes) || totalMinutes < 1) return '-';
        
        const roundedMins = Math.round(totalMinutes);
        const days = Math.floor(roundedMins / (24 * 60));
        const remainingMinutesAfterDays = roundedMins % (24 * 60);
        const hours = Math.floor(remainingMinutesAfterDays / 60);
        const minutes = remainingMinutesAfterDays % 60;
        
        return `${days} วัน ${hours}ชม. ${minutes}น.`;
    };

    const transformApiDataToTableData = (apiData: RepairType[], filterDate?: string): SectionData[] => {
        if (!apiData || !Array.isArray(apiData)) return [];

        return apiData.map(repairType => {
            const sections: SectionData[] = [];
            if (!repairType.equip_types) return sections;

            repairType.equip_types.forEach(equipType => {
                if (!equipType.equipments) return;

                const vehicles: VehicleData[] = [];
                equipType.equipments.forEach(equipment => {
                    if (!equipment.service_assign_list) return;

                    equipment.service_assign_list.forEach(staff => {
                        const repairAssignment = staff.service_assign_list?.find((a: any) => a.serviceType_id === 2);
                        const maintAssignment = staff.service_assign_list?.find((a: any) => a.serviceType_id === 5);
                        const suspendInfo = staff.serviceReq_assignSuspend?.[0];

                        const firstAssignment = staff.service_assign_list?.[0];
                        const ticketNos = (staff.service_assign_list || [])
                            .map((a: any) => a.ticket_no_assign)
                            .filter(Boolean);
                        const solutionDetail = staff.service_assign_task?.map((t: any) => t.descriptions).filter(Boolean).join(' / ') || firstAssignment?.solution_detail || '';

                        // ถ้ามี supplier_id (งานภายนอก) ให้ดึงเวลาจาก assignment ตัวนั้นๆ ตาม serviceType_id
                        // (2 = งานซ่อม, 5 = บำรุงรักษา); ถ้าไม่มี supplier ให้ใช้ค่ารวมจาก staff (เหมือนเดิม)
                        const repairHasSupplier = Boolean(repairAssignment?.supplier_id);
                        const maintHasSupplier = Boolean(maintAssignment?.supplier_id);

                        const computeMinutesFromDates = (a?: any) => {
                            if (!a?.assigned_date || !a?.finish_date) return 0;
                            const s = new Date(a.assigned_date);
                            const e = new Date(a.finish_date);
                            if (isNaN(s.getTime()) || isNaN(e.getTime())) return 0;
                            return Math.max(0, (e.getTime() - s.getTime()) / 60000);
                        };

                        const repairMinutes = repairHasSupplier
                            ? (Number(repairAssignment?.total_work_minutes) || computeMinutesFromDates(repairAssignment))
                            : (staff.total_hours || 0);
                        const maintMinutes = maintHasSupplier
                            ? (Number(maintAssignment?.total_work_minutes) || computeMinutesFromDates(maintAssignment))
                            : (staff.total_hours_5 || 0);

                        let mainTaskMinutes = repairMinutes;
                        if (mainTaskMinutes <= 0 && repairAssignment?.assigned_date && repairAssignment?.finish_date) {
                            mainTaskMinutes = computeMinutesFromDates(repairAssignment);
                        }

                        vehicles.push({
                            id: equipment.Description || '',
                            registration: equipment.xVehicleID_c || '',
                            reporterName: staff.created_name || '',
                            department: firstAssignment?.part_name || '',
                            repairType: solutionDetail,
                            solution_detail: solutionDetail,
                            timeSlots: [], 
                            total: repairMinutes,
                            totalY: (staff.suspend_hours || 0) + (staff.suspend_hours_5 || 0),
                            totalG2: maintMinutes,
                            remarks: ``,
                            ticketNo: ticketNos[0] || '',
                            ticketNos,
                            requestDate: firstAssignment?.serviceReq_date || '',
                            problemDetail: firstAssignment?.problem_detail || '',
                            repairStaffName: staff.staff_name || '',
                            repairStartDate: repairAssignment?.assigned_date || '',
                            repairEndDate: repairAssignment?.finish_date || '',
                            suspendStartDate: suspendInfo?.suspend_StartDate || '',
                            suspendEndDate: suspendInfo?.suspend_EndDate || '',
                            maintStartDate: maintAssignment?.assigned_date || '',
                            maintEndDate: maintAssignment?.finish_date || '',
                            score: repairAssignment?.score || firstAssignment?.score || '-',
                            assessmentStar: firstAssignment?.assessment_star || 0,
                            totalTimeStr: formatDuration(mainTaskMinutes),
                            equipDescription: firstAssignment?.EquipDescription || equipment.Description || '',
                            assignments: staff.service_assign_list,
                            staffData: staff
                        });
                    });
                });

                if (vehicles.length > 0) {
                    sections.push({
                        title: `${repairType.type_name || ''} : ${equipType.equipType_code || ''} | ${equipType.equipType_name || ''}`,
                        vehicles: vehicles
                    });
                }
            });
            return sections;
        }).flat();
    };

    const viewData = data || (apiData ? transformApiDataToTableData(apiData, date) : []);

    useEffect(() => {
        onHasDataChange?.(!loading && viewData.length > 0);
    }, [loading, viewData, onHasDataChange]);

    useEffect(() => {
        const handleMouseEnter = (e: MouseEvent) => {
            const target = e.target;
            if (target instanceof HTMLElement && target.classList.contains('tooltip-trigger')) {
                const rect = target.getBoundingClientRect();
                const tooltipText = target.getAttribute('data-tooltip');

                let tooltipEl = document.getElementById('custom-tooltip');
                if (!tooltipEl) {
                    tooltipEl = document.createElement('div');
                    tooltipEl.id = 'custom-tooltip';
                    tooltipEl.style.cssText = `position: fixed; background: rgba(0,0,0,0.9); color: white; padding: 8px 12px; border-radius: 6px; font-size: 12px; z-index: 9999; pointer-events: none; white-space: pre-line; box-shadow: 0 2px 8px rgba(0,0,0,0.3);`;
                    document.body.appendChild(tooltipEl);
                }
                tooltipEl.textContent = tooltipText || '';
                tooltipEl.style.left = `${rect.left + rect.width / 2}px`;
                tooltipEl.style.top = `${rect.top - 40}px`;
                tooltipEl.style.transform = 'translateX(-50%)';
                tooltipEl.style.opacity = '1';
            }
        };

        const handleMouseLeave = (e: MouseEvent) => {
            if (e.target instanceof HTMLElement && e.target.classList.contains('tooltip-trigger')) {
                const tooltipEl = document.getElementById('custom-tooltip');
                if (tooltipEl) tooltipEl.style.opacity = '0';
            }
        };

        const handleClick = (e: MouseEvent) => {
            const trigger = (e.target as HTMLElement).closest('.tooltip-trigger');
            if (trigger) {
                const ticket = trigger.getAttribute('data-tooltip')?.match(/Ticket:\s*(.+)/)?.[1];
                if (ticket) {
                    window.dispatchEvent(new CustomEvent('open-ticket-modal', { detail: { ticket: ticket.trim() } }));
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
    }, []);

    const formatThaiDate = (d?: string) => {
        if (!d) return '-';
        try {
            const date = new Date(d);
            if (isNaN(date.getTime())) return '-';
            return date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Bangkok' });
        } catch { return '-'; }
    };

    const formatTime = (d?: string) => {
        if (!d) return '-';
        try {
            const date = new Date(d);
            if (isNaN(date.getTime())) return '-';
            return date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' }) + ' น.';
        } catch { return '-'; }
    };

    const gridTemplate = "60px 150px 150px 200px 150px 100px 140px 280px 200px 100px 100px 80px 100px 80px 120px 80px 100px 160px 150px";

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: 'max-content' }}>
                <style jsx>{`
                    .cell { border: 1px solid #d1d5db; padding: 8px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 13px; }
                    .header { background-color: #f2f2f2; font-weight: bold; }
                    .tooltip-trigger:hover { color: #2563eb; text-decoration: underline; }
                `}</style>
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    <div className="grid header" style={{ gridTemplateRows: 'repeat(3, 40px)', gridTemplateColumns: gridTemplate }}>
                        <div className="cell" style={{ gridColumn: '1 / 2', gridRow: '1 / 4' }}>ที่</div>
                        <div className="cell" style={{ gridColumn: '2 / 3', gridRow: '1 / 4' }}>ทะเบียนรถ/เครื่องจักร</div>
                        <div className="cell" style={{ gridColumn: '3 / 4', gridRow: '1 / 4' }}>No.</div>
                        <div className="cell" style={{ gridColumn: '4 / 6', gridRow: '1 / 2' }}>ผู้แจ้งซ่อม</div>
                        <div className="cell" style={{ gridColumn: '4 / 5', gridRow: '2 / 4' }}>ชื่อผู้แจ้งซ่อม</div>
                        <div className="cell" style={{ gridColumn: '5 / 6', gridRow: '2 / 4' }}>แผนก/ฝ่าย</div>
                        <div className="cell" style={{ gridColumn: '6 / 7', gridRow: '1 / 4' }}>วันที่แจ้งซ่อม</div>
                        <div className="cell" style={{ gridColumn: '7 / 8', gridRow: '1 / 4' }}>เลขที่ใบแจ้งซ่อม</div>
                        <div className="cell" style={{ gridColumn: '8 / 9', gridRow: '1 / 4' }}>ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ</div>
                        <div className="cell" style={{ gridColumn: '9 / 10', gridRow: '1 / 4' }}>ชื่อพนักงานซ่อม</div>
                        <div className="cell" style={{ gridColumn: '10 / 11', gridRow: '1 / 4' }}>ประเภท</div>
                        <div className="cell" style={{ gridColumn: '11 / 16', gridRow: '1 / 2' }}>ผลการปฏิบัติงาน</div>
                        
                        <div className="cell" style={{ gridColumn: '11 / 13', gridRow: '2 / 3' }}>เวลาเริ่ม</div>
                        <div className="cell" style={{ gridColumn: '11 / 12', gridRow: '3 / 4' }}>วันที่</div>
                        <div className="cell" style={{ gridColumn: '12 / 13', gridRow: '3 / 4' }}>เวลา</div>
                        
                        <div className="cell" style={{ gridColumn: '13 / 15', gridRow: '2 / 3' }}>เวลาปิด</div>
                        <div className="cell" style={{ gridColumn: '13 / 14', gridRow: '3 / 4' }}>วันที่</div>
                        <div className="cell" style={{ gridColumn: '14 / 15', gridRow: '3 / 4' }}>เวลา</div>
                        
                        <div className="cell" style={{ gridColumn: '15 / 16', gridRow: '2 / 4' }}>รวมเวลา</div>
                        
                        <div className="cell" style={{ gridColumn: '16 / 17', gridRow: '1 / 4' }}>คะแนนการซ่อม</div>
                        <div className="cell" style={{ gridColumn: '17 / 18', gridRow: '1 / 4' }}>ความพึงพอใจ (ดาว)</div>
                        <div className="cell" style={{ gridColumn: '18 / 19', gridRow: '1 / 4' }}>สถานะ</div>
                        <div className="cell" style={{ gridColumn: '19 / 20', gridRow: '1 / 4' }}>หมายเหตุ</div>
                    </div>

                    {loading ? (
                        <div className="text-center py-12 flex flex-col items-center gap-2">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            กำลังโหลด...
                        </div>
                    ) : viewData.length > 0 ? (
                        viewData.map((section, sIdx) => (
                            <div key={sIdx}>
                                <div className="bg-[#ffe699] border border-gray-300 font-bold p-2 text-sm">{section.title}</div>
                                {section.vehicles?.map((v, vIdx) => {
                                    const subRows = buildSubRows(v);
                                    const totalRows = subRows.length;

                                    return (
                                        <div key={vIdx} className="grid" style={{ gridTemplateColumns: gridTemplate, gridTemplateRows: `repeat(${totalRows}, auto)` }}>
                                            {/* Left cells — span all sub-rows */}
                                            <div className="cell" style={{ gridColumn: '1/2', gridRow: `1/${totalRows + 1}`, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{vIdx + 1}</div>
                                            <div className="cell" style={{ gridColumn: '2/3', gridRow: `1/${totalRows + 1}`, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{v.registration}</div>
                                            <div className="cell" style={{ gridColumn: '3/4', gridRow: `1/${totalRows + 1}`, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{v.equipDescription}</div>
                                            <div className="cell" style={{ gridColumn: '4/5', gridRow: `1/${totalRows + 1}`, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{v.reporterName}</div>
                                            <div className="cell" style={{ gridColumn: '5/6', gridRow: `1/${totalRows + 1}`, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{v.department}</div>
                                            <div className="cell" style={{ gridColumn: '6/7', gridRow: `1/${totalRows + 1}`, alignItems: 'flex-start' }}>{formatThaiDate(v.requestDate)}</div>

                                            {/* Per-row cells: columns 7–19 */}
                                            {subRows.map((row, rIdx) => {
                                                const rowNum = rIdx + 1;
                                                const cfg = subRowConfig[row.rowType];
                                                const isFirst = rIdx === 0;
                                                return (
                                                    <React.Fragment key={rIdx}>
                                                        <div className="cell" style={{ gridColumn: '7/8', gridRow: rowNum, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>
                                                            {row.ticketNo ? (
                                                                <span className="tooltip-trigger cursor-pointer text-black font-medium" data-tooltip={`Ticket: ${row.ticketNo}`}>{row.ticketNo}</span>
                                                            ) : ''}
                                                        </div>
                                                        <div className="cell" style={{ gridColumn: '8/9', gridRow: rowNum, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{row.solutionDetail}</div>
                                                        <div className="cell text-blue-600" style={{ gridColumn: '9/10', gridRow: rowNum, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' }}>{row.staffName}</div>
                                                        <div className={`cell ${cfg.labelBgClass} ${cfg.labelTextClass} font-bold`} style={{ gridColumn: '10/11', gridRow: rowNum, alignItems: 'flex-start', paddingTop: '4px' }}>{cfg.label}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '11/12', gridRow: rowNum, alignItems: 'flex-start', paddingTop: '4px' }}>{row.startDate ? formatThaiDate(row.startDate) : ''}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '12/13', gridRow: rowNum, alignItems: 'flex-start', paddingTop: '4px' }}>{row.startDate ? formatTime(row.startDate) : ''}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '13/14', gridRow: rowNum, alignItems: 'flex-start', paddingTop: '4px' }}>{row.endDate ? formatThaiDate(row.endDate) : ''}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '14/15', gridRow: rowNum, alignItems: 'flex-start', paddingTop: '4px' }}>{row.endDate ? formatTime(row.endDate) : ''}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '15/16', gridRow: rowNum, alignItems: 'flex-start', paddingTop: '4px' }}>{formatDuration(row.totalMinutes)}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '16/17', gridRow: rowNum, alignItems: 'flex-start', justifyContent: 'center', textAlign: 'center', paddingTop: '4px' }}>{row.startDate ? (row.score ?? '-') : ''}</div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '17/18', gridRow: rowNum, alignItems: 'flex-start', justifyContent: 'center', textAlign: 'center', paddingTop: '4px' }}>
                                                            {row.startDate ? (row.assessmentStar && row.assessmentStar > 0 ? row.assessmentStar : '-') : ''}
                                                        </div>
                                                        <div className={`cell ${cfg.bgClass} text-black`} style={{ gridColumn: '18/19', gridRow: rowNum, fontWeight: '500', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', paddingTop: '4px' }}>
                                                            {row.startDate ? 'ดำเนินการเสร็จแล้ว' : ''}
                                                        </div>
                                                        <div className={`cell ${cfg.bgClass}`} style={{ gridColumn: '19/20', gridRow: rowNum, alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', paddingTop: '4px' }}>
                                                            {isFirst ? v.remarks : ''}
                                                        </div>
                                                    </React.Fragment>
                                                );
                                            })}
                                        </div>
                                    );
                                })}
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-20 text-gray-500">ไม่พบข้อมูล</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableDailyMaintenanceRepair;