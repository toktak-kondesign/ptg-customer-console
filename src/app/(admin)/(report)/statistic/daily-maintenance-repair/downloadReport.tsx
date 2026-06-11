'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';

export type VehicleData = {
    id: string;
    registration: string;
    reporterName: string;
    department: string;
    repairType: string;
    solution_detail?: string | null;
    timeSlots: number[];
    total: number;
    remarks: string;
    totalY?: number;
    totalG2?: number;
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
    assignments?: any[];
    staffData?: any;
};

export type SectionData = {
    title: string;
    vehicles: VehicleData[];
};

export type ReportMeta = {
    date?: string;
    dateDisplay?: string;
};

export type UserInfo = {
    name?: string;
};

// API Response interfaces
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
    created_id?: number | string;
    created_name?: string;
    serviceReq_assignSuspend?: ServiceReqAssignSuspend[];
    service_assign_list: ServiceAssignment[];
    service_assign_task?: any[];
}

interface Equipment {
    Description: string;
    xVehicleID_c: string;
    service_assign_list: StaffAssignment[];
}

interface EquipType {
    equipType_code: string;
    equipType_name: string;
    equipments: Equipment[];
}

export interface RepairType {
    type_name: string;
    equip_types: EquipType[];
}

export const formatDuration = (totalMinutes: number): string => {
    if (!totalMinutes || isNaN(totalMinutes) || totalMinutes < 1) return '-';
    
    const roundedMins = Math.round(totalMinutes);
    const days = Math.floor(roundedMins / (24 * 60));
    const remainingMinutesAfterDays = roundedMins % (24 * 60);
    const hours = Math.floor(remainingMinutesAfterDays / 60);
    const minutes = remainingMinutesAfterDays % 60;
    
    return `${days} วัน ${hours}ชม. ${minutes}น.`;
};

export function transformApiDataForDownload(apiData: RepairType[], filterDate?: string): SectionData[] {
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
    repair:      { label: 'งานซ่อม',    jBg: 'FF16A34A', jFg: 'FFFFFFFF', cellBg: 'FFE2EFDA' },
    wait:        { label: 'รออะไหล่',   jBg: 'FFFDFF00', jFg: 'FF000000', cellBg: 'FFFFF2CC' },
    maintenance: { label: 'บำรุงรักษา', jBg: 'FF808080', jFg: 'FFFFFFFF', cellBg: 'FFF2F2F2' },
};

const realText = (s?: string | null) => (s && s !== '-' && s !== '_' && s.trim() !== '') ? s : null;

const buildSubRows = (v: VehicleData): SubRow[] => {
    const assignments: any[] = v.assignments || [];
    const suspends: any[] = v.staffData?.serviceReq_assignSuspend || [];
    const repairList = assignments.filter((a: any) => a.serviceType_id !== 5);
    const maintList  = assignments.filter((a: any) => a.serviceType_id === 5);
    const rows: SubRow[] = [];

    if (repairList.length > 0) {
        repairList.forEach((a: any) => {
            rows.push({
                rowType: 'repair',
                ticketNo: a.ticket_no_assign || '',
                solutionDetail: realText(a.solution_detail) || realText(a.carry_out_repairs) || '',
                staffName: a.staff_fullName || v.repairStaffName || '',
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
                staffName: a.staff_fullName || v.repairStaffName || '',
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

function downloadBlob(buffer: ArrayBuffer, filename: string) {
    try {
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 500);
    } catch (error) {
        console.error('Error in downloadBlob:', error);
        throw error;
    }
}

const safeMergeCells = (ws: any, range: string) => {
    try {
        ws.mergeCells(range);
        return true;
    } catch (error) {
        return false;
    }
};

const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return '-';
        return date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Bangkok' });
    } catch { return '-'; }
};

const formatTime = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return '-';
        return date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' }) + ' น.';
    } catch { return '-'; }
};

export async function downloadDailyMaintenanceRepairExcel(
    data: SectionData[],
    meta: ReportMeta = {},
    userInfo?: UserInfo
) {
    try {
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet('FM-MT-14');

        const columns = [
            { header: 'ที่', key: 'no', width: 8 },
            { header: 'ทะเบียนรถ/เครื่องจักร', key: 'registration', width: 25 },
            { header: 'No.', key: 'equipDescription', width: 25 },
            { header: 'ผู้แจ้งซ่อม', key: 'reporterName', width: 25 },
            { header: 'ชื่อผู้แจ้งซ่อม', key: 'reporterNameText', width: 20 },
            { header: 'แผนก/ฝ่าย', key: 'department', width: 20 },
            { header: 'วันที่แจ้งซ่อม', key: 'requestDate', width: 15 },
            { header: 'เลขที่ใบแจ้งซ่อม', key: 'ticketNo', width: 18 },
            { header: 'ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ', key: 'problemDetail', width: 35 },
            { header: 'ชื่อพนักงานซ่อม', key: 'repairStaffName', width: 25 },
            { header: 'ประเภท', key: 'type', width: 12 },
            { header: 'วันที่เริ่ม', key: 'startDate', width: 15 },
            { header: 'เวลาเริ่ม', key: 'startTime', width: 10 },
            { header: 'วันที่ปิด', key: 'endDate', width: 15 },
            { header: 'เวลาปิด', key: 'endTime', width: 10 },
            { header: 'รวมเวลา', key: 'totalTime', width: 12 },
            { header: 'คะแนนการซ่อม', key: 'score', width: 12 },
            { header: 'ความพึงพอใจ (ดาว)', key: 'satisfaction', width: 12 },
            { header: 'สถานะ', key: 'status', width: 20 },
            { header: 'หมายเหตุ', key: 'remarks', width: 20 }
        ];

        ws.columns = columns.map(c => ({ header: '', key: c.key, width: c.width }));

        // Header Rows
        safeMergeCells(ws, 'A1:S1');
        const titleCell = ws.getCell('A1');
        titleCell.value = 'รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)';
        titleCell.font = { bold: true, size: 16 };
        titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

        // Sub Header (Colors Legend)
        ws.getRow(2).values = ['Green: ดำเนินการซ่อม', '', 'Yellow: รออะไหล่', '', 'Gray: บำรุงรักษา'];
        ws.getCell('A2').font = { bold: true, color: { argb: 'FF16A34A' } };
        ws.getCell('C2').font = { bold: true, color: { argb: 'FFD97706' } };
        ws.getCell('E2').font = { bold: true, color: { argb: 'FF6B7280' } };

        // Table Header
        const headerRow1 = ws.getRow(4);
        const headerRow2 = ws.getRow(5);
        headerRow1.height = 30;
        headerRow2.height = 30;

        const headers = [
            ['ที่', 'A4:A6'],
            ['ทะเบียนรถ/เครื่องจักร', 'B4:B6'],
            ['No.', 'C4:C6'],
            ['ผู้แจ้งซ่อม', 'D4:E4'],
            ['ชื่อผู้แจ้งซ่อม', 'D5:D6'],
            ['แผนก/ฝ่าย', 'E5:E6'],
            ['วันที่แจ้งซ่อม', 'F4:F6'],
            ['เลขที่ใบแจ้งซ่อม', 'G4:G6'],
            ['ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ', 'H4:H6'],
            ['ชื่อพนักงานซ่อม', 'I4:I6'],
            ['ประเภท', 'J4:J6'],
            ['ผลการปฏิบัติงาน', 'K4:O4'],
            
            ['เวลาเริ่ม', 'K5:L5'],
            ['วันที่', 'K6:K6'],
            ['เวลา', 'L6:L6'],
            
            ['เวลาปิด', 'M5:N5'],
            ['วันที่', 'M6:M6'],
            ['เวลา', 'N6:N6'],
            
            ['รวมเวลา', 'O5:O6'],
            
            ['คะแนนการซ่อม', 'P4:P6'],
            ['ความพึงพอใจ (ดาว)', 'Q4:Q6'],
            ['สถานะ', 'R4:R6'],
            ['หมายเหตุ', 'S4:S6']
        ];

        headers.forEach(([text, range]) => {
            const rangeParts = range.split(':');
            const startCell = rangeParts[0];
            const cell = ws.getCell(startCell);
            cell.value = text;
            cell.font = { bold: true };
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
            if (range.includes(':')) safeMergeCells(ws, range);
        });

        let currentRow = 7;

        data.forEach(section => {
            // Section Title
            safeMergeCells(ws, `A${currentRow}:S${currentRow}`);
            const sectionCell = ws.getCell(`A${currentRow}`);
            sectionCell.value = section.title;
            sectionCell.font = { bold: true };
            sectionCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE699' } };
            sectionCell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
            currentRow++;

            section.vehicles.forEach((v, idx) => {
                const subRows = buildSubRows(v);
                const totalRows = subRows.length;
                const baseRow = currentRow;

                // Setup rows
                for (let i = 0; i < totalRows; i++) {
                    const row = ws.getRow(baseRow + i);
                    row.height = 25;
                    for (let j = 1; j <= 19; j++) {
                        const cell = row.getCell(j);
                        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
                        cell.alignment = { vertical: 'middle', horizontal: 'center' };
                    }
                }

                // Merge left columns across all sub-rows
                if (totalRows > 1) {
                    ['A','B','C','D','E','F'].forEach(col => {
                        safeMergeCells(ws, `${col}${baseRow}:${col}${baseRow + totalRows - 1}`);
                    });
                }

                // Left-side shared data
                ws.getCell(`A${baseRow}`).value = idx + 1;
                ws.getCell(`A${baseRow}`).alignment = { vertical: 'top', horizontal: 'left' };
                ws.getCell(`B${baseRow}`).value = v.registration;
                ws.getCell(`B${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                ws.getCell(`C${baseRow}`).value = v.equipDescription;
                ws.getCell(`C${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                ws.getCell(`D${baseRow}`).value = v.reporterName;
                ws.getCell(`D${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                ws.getCell(`E${baseRow}`).value = v.department;
                ws.getCell(`E${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                ws.getCell(`F${baseRow}`).value = formatThaiDate(v.requestDate);
                ws.getCell(`F${baseRow}`).alignment = { vertical: 'top', horizontal: 'center', wrapText: true };

                // Per sub-row data
                subRows.forEach((sr, rIdx) => {
                    const rowNum = baseRow + rIdx;
                    const cfg = subRowConfig[sr.rowType];
                    const hasData = !!sr.startDate;

                    ws.getCell(`G${rowNum}`).value = sr.ticketNo || '';
                    ws.getCell(`G${rowNum}`).alignment = { vertical: 'top', horizontal: 'center', wrapText: true };
                    ws.getCell(`G${rowNum}`).font = { color: { argb: 'FF000000' } };

                    ws.getCell(`H${rowNum}`).value = sr.solutionDetail || '';
                    ws.getCell(`H${rowNum}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };

                    ws.getCell(`I${rowNum}`).value = sr.staffName || '';
                    ws.getCell(`I${rowNum}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    ws.getCell(`I${rowNum}`).font = { color: { argb: 'FF2563EB' } };

                    ws.getCell(`J${rowNum}`).value = cfg.label;
                    ws.getCell(`J${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cfg.jBg } };
                    ws.getCell(`J${rowNum}`).font = { color: { argb: cfg.jFg }, bold: true };
                    ws.getCell(`J${rowNum}`).alignment = { vertical: 'top', horizontal: 'center' };

                    ws.getCell(`K${rowNum}`).value = hasData ? formatThaiDate(sr.startDate) : '';
                    ws.getCell(`L${rowNum}`).value = hasData ? formatTime(sr.startDate) : '';
                    ws.getCell(`M${rowNum}`).value = (hasData && sr.endDate) ? formatThaiDate(sr.endDate) : '';
                    ws.getCell(`N${rowNum}`).value = (hasData && sr.endDate) ? formatTime(sr.endDate) : '';
                    ws.getCell(`O${rowNum}`).value = hasData ? formatDuration(sr.totalMinutes) : '-';

                    for (let k = 11; k <= 15; k++) {
                        ws.getRow(rowNum).getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cfg.cellBg } };
                        ws.getRow(rowNum).getCell(k).alignment = { vertical: 'top', horizontal: 'center' };
                    }

                    ws.getCell(`P${rowNum}`).value = hasData ? (sr.score ?? '-') : '';
                    ws.getCell(`P${rowNum}`).alignment = { vertical: 'top', horizontal: 'center' };

                    ws.getCell(`Q${rowNum}`).value = hasData ? (sr.assessmentStar && sr.assessmentStar > 0 ? sr.assessmentStar : '-') : '';
                    ws.getCell(`Q${rowNum}`).alignment = { vertical: 'top', horizontal: 'center' };

                    ws.getCell(`R${rowNum}`).value = hasData ? 'ดำเนินการเสร็จแล้ว' : '';
                    ws.getCell(`R${rowNum}`).font = { color: { argb: 'FF000000' } };
                    ws.getCell(`R${rowNum}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };

                    ws.getCell(`S${rowNum}`).value = rIdx === 0 ? (v.remarks || '') : '';
                    ws.getCell(`S${rowNum}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };

                    for (let k = 16; k <= 19; k++) {
                        ws.getRow(rowNum).getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cfg.cellBg } };
                    }
                });

                currentRow += totalRows;
            });
        });

        // Footer
        currentRow++;
        ws.getCell(`A${currentRow}`).value = `พิมพ์โดย ${userInfo?.name || 'ผู้ใช้'} วันที่พิมพ์ : ${dayjs().format('DD/MM/YYYY')} เวลา ${dayjs().format('HH:mm')} น.`;
        safeMergeCells(ws, `A${currentRow}:S${currentRow}`);

        // Download
        const buffer = await workbook.xlsx.writeBuffer();
        const dateStr = meta.date ? formatThaiDate(meta.date) : 'ไม่ระบุวันที่';
        downloadBlob(buffer, `รายงานการซ่อมประจำวัน_${dateStr}.xlsx`);

    } catch (error) {
        console.error('Excel Export Error:', error);
        alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel');
    }
}
