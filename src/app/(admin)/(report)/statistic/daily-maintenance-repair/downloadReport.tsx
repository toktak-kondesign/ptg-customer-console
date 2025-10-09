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
    segments?: { start: number; end: number; sum: number }[];
    total: number;
    remarks: string;
    // เพิ่มข้อมูลสำหรับ Y และ G2
    segmentsY?: { start: number; end: number; sum: number }[];
    segmentsG2?: { start: number; end: number; sum: number }[];
    totalY?: number;
    totalG2?: number;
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

interface StaffAssignment {
    staff_id: string;
    staff_name: string;
    part_name: string;
    total_hours: number;
    total_hours_5: number;
    count: number;
    suspend_hours: number;
    suspend_hours_5: number;
    service_assign_list: ServiceAssignment[];
}

interface Equipment {
    equipType_code: string;
    EquipID: string;
    xVehicleID_c: string;
    Description: string;
    service_assign_list: StaffAssignment[];
}

interface EquipType {
    equipType_id: string;
    equipType_code: string;
    equipType_name: string;
    equipments: Equipment[];
    EquipID: string;
}

interface RepairType {
    repair_type_id: string;
    type_name: string;
    equip_types: EquipType[];
}

function downloadBlob(buffer: ArrayBuffer, filename: string) {
    try {
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });

        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a); // เพิ่ม element เข้า DOM
        a.click();
        document.body.removeChild(a); // ลบ element ออกจาก DOM
        setTimeout(() => URL.revokeObjectURL(url), 500);
    } catch (error) {
        console.error('Error in downloadBlob:', error);
        throw error;
    }
}

// Helper function สำหรับ merge cells อย่างปลอดภัย
const safeMergeCells = (ws: any, range: string) => {
    try {
        ws.mergeCells(range);
        return true;
    } catch (error) {
        console.warn(`Cannot merge ${range}, already merged:`, error);
        return false;
    }
};

// แปลงวันที่เป็นรูปแบบไทย
const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return 'วันที่ไม่ระบุ';

    try {
        const date = new Date(dateStr);
        const day = date.getDate();
        const months = [
            "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
        ];
        const month = months[date.getMonth()];
        const year = date.getFullYear() + 543; // แปลงเป็น พ.ศ.

        return `${day} ${month} ${year}`;
    } catch (error) {
        return 'วันที่ไม่ถูกต้อง';
    }
};

// ฟังก์ชันแปลงข้อมูล timeSlots ให้รองรับจำนวนช่องเวลาที่เปลี่ยนแปลง
function convertTimeSlots(originalTimeSlots: number[], timeSlotMode: '30-slots' | '2-slots' = '2-slots') {
    if (timeSlotMode === '30-slots') {
        const out = new Array(300).fill(0); // 10 ชม. x 30
        const src = originalTimeSlots.length === 20
            ? originalTimeSlots
            : Array.from({ length: 20 }, (_, i) => originalTimeSlots[i] || 0);

        // 1 ช่อง (30 นาที) -> 15 ช่องย่อย (2 นาที)
        src.forEach((min, i) => {
            if (min > 0) {
                const start = i * 15;
                const fill = Math.ceil(min / 2);
                for (let k = 0; k < fill && start + k < 300; k++) out[start + k] = 2;
            }
        });
        return out;
    } else {
        const out = new Array(20).fill(0); // 10 ชม. x 2
        const src = originalTimeSlots.length === 20
            ? originalTimeSlots
            : Array.from({ length: 20 }, (_, i) => originalTimeSlots[i] || 0);
        src.forEach((min, i) => { if (min > 0) out[i] = 30; });
        return out;
    }
}

// สร้าง segment จากช่องที่มีค่า > 0
function buildSegments(
    arr: Array<number | string | null | undefined>,
    minutesPerSlot: number,          // 2 หรือ 30
    sumByMinutes = false             // ถ้าอยากรวมตามค่าจริงในช่อง ให้ส่ง true
) {
    function toNum(v: unknown): number {
        if (v == null) return 0;
        const n = typeof v === 'string' ? Number(v) : (v as number);
        return Number.isFinite(n) ? n : 0;
    }

    const a = arr.map(toNum);
    const segs: { start: number; end: number; sum: number }[] = [];
    let i = 0;
    while (i < a.length) {
        if (a[i] > 0) {
            const start = i;
            let sum = 0;
            while (i < a.length && a[i] > 0) {
                sum += sumByMinutes ? a[i] : minutesPerSlot;
                i++;
            }
            const end = i - 1;
            segs.push({ start, end, sum });
        } else {
            i++;
        }
    }
    return segs;
}

// Transform API data to table data function with cross-day logic
const transformApiDataToTableData = (apiData: RepairType[], filterDate?: string): SectionData[] => {
    if (!apiData || !Array.isArray(apiData)) {
        return [];
    }

    const DAY_START_MIN = 7 * 60;   // 07:00
    const DAY_END_MIN = 16 * 60;  // 16:00

    function parseTimeSlotToMinutes(timeSlot: string) {
        if (!timeSlot || typeof timeSlot !== 'string') return 0;
        const [hours, minutes] = timeSlot.split(':').map(n => parseInt(n || '0', 10));
        return hours * 60 + minutes;
    }

    function parseClockToMinutes(clock: string | number) {
        const s = String(clock);
        if (s.includes(':')) {
            const [hh, mm] = s.split(':').map(n => Number(n || 0));
            return hh * 60 + mm;
        }
        const n = parseFloat(s);
        const hh = Math.trunc(n);
        const mm = Math.round((n - hh) * 100);
        return hh * 60 + mm;
    }

    function parseDurationToMinutes(val: string | number) {
        const n = typeof val === 'number' ? val : parseFloat(String(val).replace(':', '.'));
        if (!Number.isFinite(n)) return 0;
        if (n < 10) return Math.round(n * 60); // 1 -> 60 นาที
        const hh = Math.trunc(n);
        const mm = Math.round((n - hh) * 100);
        return hh * 60 + mm;
    }

    function buildSegments(
        arr: Array<number | string | null | undefined>,
        minutesPerSlot: number,
        sumByMinutes = false
    ) {
        const a = arr.map(v => {
            if (v == null) return 0;
            const n = typeof v === 'string' ? Number(v) : (v as number);
            return Number.isFinite(n) ? n : 0;
        });
        const segs: { start: number; end: number; sum: number }[] = [];
        let i = 0;
        while (i < a.length) {
            if (a[i] > 0) {
                const start = i;
                let sum = 0;
                while (i < a.length && a[i] > 0) {
                    sum += sumByMinutes ? a[i] : minutesPerSlot;
                    i++;
                }
                const end = i - 1;
                segs.push({ start, end, sum });
            } else {
                i++;
            }
        }
        return segs;
    }

    return apiData.map(repairType => {
        const sections: SectionData[] = [];

        if (!repairType.equip_types || !Array.isArray(repairType.equip_types)) {
            return sections;
        }
        repairType.equip_types.forEach(equipType => {
            if (!equipType.equipments || !Array.isArray(equipType.equipments) || equipType.equipments.length === 0) {
                return;
            }

            // ตรวจสอบว่ามี service_assign_list อย่างน้อย 1 ตัวที่มีข้อมูล
            const hasValidServiceAssignments = equipType.equipments.some(equipment =>
                equipment.service_assign_list &&
                Array.isArray(equipment.service_assign_list) &&
                equipment.service_assign_list.length > 0 &&
                equipment.service_assign_list.some(staff =>
                    (staff.total_hours > 0) ||
                    (staff.total_hours_5 > 0) ||
                    (staff.suspend_hours > 0) ||
                    (staff.suspend_hours_5 > 0)
                )
            );

            if (!hasValidServiceAssignments) {
                return;
            }
            const vehicles: VehicleData[] = [];

            equipType.equipments.forEach(equipment => {
                if (!equipment.service_assign_list || !Array.isArray(equipment.service_assign_list) || equipment.service_assign_list.length === 0) {
                    return;
                }

                // ตรวจสอบว่ามี staff ที่มีข้อมูลใน total_hours, total_hours_5, suspend_hours, หรือ suspend_hours_5
                const validStaffAssignments = equipment.service_assign_list.filter(staff =>
                    (staff.total_hours > 0) ||
                    (staff.total_hours_5 > 0) ||
                    (staff.suspend_hours > 0) ||
                    (staff.suspend_hours_5 > 0)
                );
                if (validStaffAssignments.length === 0) {
                    return;
                }

                validStaffAssignments.forEach(staff => {

                    // สร้าง timeSlots array สำหรับแต่ละแถว (G, Y, G)
                    const timeSlotsG = new Array(18).fill(0);      // G (เขียว) - total_hours
                    const timeSlotsY = new Array(18).fill(0);       // Y (เหลือง) - suspend_hours + suspend_hours_5
                    const timeSlotsG2 = new Array(18).fill(0);     // G (เทา) - total_hours_5

                    // ใช้ข้อมูลจาก staff โดยตรง แทนที่จะใช้จาก service_assign_list
                    const staffTotalHours = staff.total_hours || 0;
                    const staffSuspendHours = (staff.suspend_hours || 0) + (staff.suspend_hours_5 || 0);
                    const staffTotalHours5 = staff.total_hours_5 || 0;

                    // กระจายข้อมูลใน timeSlots (ใช้ข้อมูลจาก staff โดยตรง)
                    if (staffTotalHours > 0) {
                        // ตรวจสอบการข้ามวัน
                        if (staff.service_assign_list && Array.isArray(staff.service_assign_list) && staff.service_assign_list.length > 0) {
                            const firstAssignment = staff.service_assign_list[0];
                            const assignedDate = firstAssignment.assigned_date;
                            const finishDate = firstAssignment.finish_date;

                            // แปลงวันที่ฟิวเตอร์เป็นรูปแบบที่เปรียบเทียบได้
                            const filterDateStr = filterDate ? new Date(filterDate).toISOString().split('T')[0] : null;
                            const assignedDateOnly = assignedDate ? new Date(assignedDate).toISOString().split('T')[0] : null;
                            const finishDateOnly = finishDate ? new Date(finishDate).toISOString().split('T')[0] : null;

                            // เงื่อนไขการแสดงผลตามการข้ามวัน
                            if (assignedDateOnly === filterDateStr && finishDateOnly === filterDateStr) {
                                // กรณีที่ 1: วันเริ่ม = วันที่ฟิวเตอร์ และ วันสิ้นสุด = วันที่ฟิวเตอร์
                                // เริ่มจาก time_slot แล้วลากไปจนถึงเวลาของ finish_date
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const startSlotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // คำนวณเวลาสิ้นสุดจาก finish_date
                                    const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                    const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                    const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 30);

                                    // เริ่มจาก time_slot แล้วลากไปจนถึงเวลาสิ้นสุด
                                    const startIndex = Math.max(0, Math.min(startSlotIndex, 17));
                                    const endIndex = Math.max(startIndex, Math.min(endSlotIndex, 17));

                                    // ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง (slot > 17) ให้แสดงในช่องสุดท้าย
                                    if (startSlotIndex > 17) {
                                        timeSlotsG[17] = staffTotalHours;
                                    } else {
                                        for (let i = startIndex; i <= endIndex; i++) {
                                            timeSlotsG[i] = staffTotalHours;
                                        }
                                    }
                                }
                            } else if (assignedDateOnly === filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 2: วันเริ่ม = วันที่ฟิวเตอร์ แต่ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // เริ่มจาก time_slot แล้วลากไปจนสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // เริ่มจาก time_slot แล้วลากไปจนสุด
                                    const startIndex = Math.max(0, Math.min(slotIndex, 17));
                                    for (let i = startIndex; i < 18; i++) {
                                        timeSlotsG[i] = staffTotalHours;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly === filterDateStr) {
                                // กรณีที่ 3: วันเริ่ม ≠ วันที่ฟิวเตอร์ แต่ วันสิ้นสุด = วันที่ฟิวเตอร์
                                // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                    for (let i = 0; i <= Math.min(slotIndex, 17); i++) {
                                        timeSlotsG[i] = staffTotalHours;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 4: วันเริ่ม ≠ วันที่ฟิวเตอร์ และ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // แสดงเต็มวัน แต่ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex > 17) {
                                        // ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                        timeSlotsG[17] = staffTotalHours;
                                    } else {
                                        // แสดงเต็มวัน
                                        for (let i = 0; i < 18; i++) {
                                            timeSlotsG[i] = staffTotalHours;
                                        }
                                    }
                                }
                            } else {
                                // กรณีอื่นๆ ใช้ logic เดิม
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex >= 0 && slotIndex < 18 && timeSlotMinutes >= DAY_START_MIN && timeSlotMinutes <= DAY_END_MIN) {
                                        timeSlotsG[slotIndex] = staffTotalHours;
                                    } else {
                                        timeSlotsG[17] = staffTotalHours;
                                    }
                                }
                            }
                        } else {
                            // ถ้าไม่มี service_assign_list ให้กระจายในช่องแรก
                            timeSlotsG[0] = staffTotalHours;
                        }
                    }

                    if (staffSuspendHours > 0) {
                        // กระจาย suspend_hours ใน timeSlotsY (ใช้เวลาเดียวกันกับ G)
                        for (let i = 0; i < 18; i++) {
                            if (timeSlotsG[i] > 0) {
                                timeSlotsY[i] = staffSuspendHours;
                            }
                        }
                    }

                    if (staffTotalHours5 > 0) {
                        // กระจาย total_hours_5 ใน timeSlotsG2 (ใช้เวลาเดียวกันกับ G)
                        for (let i = 0; i < 18; i++) {
                            if (timeSlotsG[i] > 0) {
                                timeSlotsG2[i] = staffTotalHours5;
                            }
                        }
                    }

                    // สร้าง segments สำหรับแต่ละแถว (ใช้ข้อมูลจาก staff โดยตรง)
                    const segsG = buildSegments(timeSlotsG, 30, true); // G (เขียว) - total_hours
                    const segsY = buildSegments(timeSlotsY, 30, true); // Y (เหลือง) - suspend_hours + suspend_hours_5
                    const segsG2 = buildSegments(timeSlotsG2, 30, true); // G (เทา) - total_hours_5

                    // แก้ไข segments สำหรับ Y และ G2 ให้ใช้ข้อมูลจาก staff โดยตรง
                    if (staffSuspendHours > 0 && segsY.length > 0) {
                        segsY.forEach(seg => {
                            seg.sum = staffSuspendHours;
                        });
                    }

                    if (staffTotalHours5 > 0 && segsG2.length > 0) {
                        segsG2.forEach(seg => {
                            seg.sum = staffTotalHours5;
                        });
                    }

                    // แก้ไข segments สำหรับ G (เขียว) ให้ใช้ข้อมูลจาก staff โดยตรง
                    if (staffTotalHours > 0 && segsG.length > 0) {
                        segsG.forEach(seg => {
                            seg.sum = staffTotalHours;
                        });
                    }

                    // คำนวณ total สำหรับแต่ละแถว (ใช้ข้อมูลจาก staff โดยตรง)
                    const totalG = staffTotalHours; // G (เขียว) - total_hours
                    const totalY = staffSuspendHours; // Y (เหลือง) - suspend_hours + suspend_hours_5
                    const totalG2 = staffTotalHours5; // G (เทา) - total_hours_5

                    // Get solution_detail from the first assignment if available
                    const firstAssignment = staff.service_assign_list && staff.service_assign_list.length > 0
                        ? staff.service_assign_list[0]
                        : null;
                    const solutionDetail = firstAssignment?.solution_detail || '';

                    vehicles.push({
                        id: equipment.Description || '',
                        registration: equipment.xVehicleID_c || '',
                        reporterName: staff.staff_name || '',
                        department: firstAssignment?.part_name || '',
                        repairType: firstAssignment?.solution_detail || '',
                        solution_detail: firstAssignment?.solution_detail || null,
                        timeSlots: timeSlotsG, // ใช้ timeSlotsG เป็นหลัก
                        segments: segsG, // ใช้ segsG เป็นหลัก
                        total: totalG, // ใช้ totalG เป็นหลัก
                        remarks: `จำนวน ${staff.count} ครั้ง | ${staff.total_hours.toFixed(2)} ชั่วโมง`,
                        // เพิ่มข้อมูลสำหรับ Y และ G2
                        segmentsY: segsY,
                        segmentsG2: segsG2,
                        totalY: totalY,
                        totalG2: totalG2,
                    });
                });
            });

            if (vehicles.length > 0) {
                const title = `${repairType.type_name || ''} : ${equipType.equipType_code || ''} | ${equipType.equipType_name || ''}`;
                sections.push({
                    title: title,
                    vehicles: vehicles
                });
            }
        });

        return sections;
    }).flat();
};

// Function to transform API data with cross-day logic
export function transformApiDataForDownload(apiData: RepairType[], filterDate?: string): SectionData[] {
    return transformApiDataToTableData(apiData, filterDate);
}

export async function downloadDailyMaintenanceRepairExcel(
    data: SectionData[],
    meta: ReportMeta = {},
    userInfo?: UserInfo
) {
    try {
        // Validate data
        if (!data || !Array.isArray(data)) {
            throw new Error('ข้อมูลไม่ถูกต้อง: data ต้องเป็น array');
        }

        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet('รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)');

        // สร้างคอลัมน์ทั้งหมด
        const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ'];

        // กำหนดความกว้างคอลัมน์
        const columnWidths: { key: string; width: number }[] = [];
        columnWidths.push({ key: 'A', width: 8 });   // ที่
        columnWidths.push({ key: 'B', width: 25 });  // ทะเบียนรถ/ทะเบียนเครื่องจักร
        columnWidths.push({ key: 'C', width: 8 });   // No.
        columnWidths.push({ key: 'D', width: 20 });  // ชื่อผู้แจ้งซ่อม
        columnWidths.push({ key: 'E', width: 15 });  // แผนก/ฝ่าย
        columnWidths.push({ key: 'F', width: 25 });  // ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ
        columnWidths.push({ key: 'G', width: 10 });  // สี

        // คอลัมน์เวลา 18 ช่อง (9 ชั่วโมง x 2)
        for (let i = 0; i < 18; i++) {
            columnWidths.push({ key: allColumns[7 + i], width: 8 });
        }

        columnWidths.push({ key: allColumns[25], width: 8 });  // OT (Y)
        columnWidths.push({ key: allColumns[26], width: 15 }); // รวมงานซ่อม (Z)
        columnWidths.push({ key: allColumns[27], width: 15 }); // รวมงาน PM (AA)
        columnWidths.push({ key: allColumns[28], width: 8 });  // รวม (AB)
        columnWidths.push({ key: allColumns[29], width: 20 }); // หมายเหตุ (AC)

        ws.columns = columnWidths;

        // คำนวณคอลัมน์สุดท้าย
        const lastColumn = allColumns[29]; // A-AD (29 คอลัมน์)

        // ===== หัวรายงาน =====
        safeMergeCells(ws, `A1:${lastColumn}1`);
        const title = ws.getCell('A1');
        title.value = 'รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)';
        title.font = { bold: true, size: 16 };
        title.alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 24;


        // ===== แถวสีและข้อความอธิบาย =====
        // Row 3 - สีและข้อความอธิบาย
        // Green
        ws.getCell('A2').value = 'Green';
        ws.getCell('A2').font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('A2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF008001' } // สีเขียว
        };
        ws.getCell('A2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell('B2').value = ': ดำเนินการซ่อม';
        ws.getCell('B2').font = { bold: true };
        ws.getCell('B2').alignment = { horizontal: 'left', vertical: 'middle' };
        // ไม่มีกรอบสำหรับช่องข้อความ

        // Yellow
        ws.getCell('C2').value = 'Yellow';
        ws.getCell('C2').font = { bold: true, color: { argb: 'FF000000' } };
        ws.getCell('C2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('C2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFEFF00' } // สีเหลือง
        };
        ws.getCell('C2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell('D2').value = ': รออะไหล่';
        ws.getCell('D2').font = { bold: true };
        ws.getCell('D2').alignment = { horizontal: 'left', vertical: 'middle' };
        // ไม่มีกรอบสำหรับช่องข้อความ

        // Gray
        ws.getCell('E2').value = 'Gray';
        ws.getCell('E2').font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell('E2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('E2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '808081' } // สีเทา
        };
        ws.getCell('E2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell('F2').value = ': บำรุงรักษา';
        ws.getCell('F2').font = { bold: true };
        ws.getCell('F2').alignment = { horizontal: 'left', vertical: 'middle' };
        // ไม่มีกรอบสำหรับช่องข้อความ

        ws.getRow(3).height = 20;

        // วันที่ - A3:B3 รวมกัน
        const reportDate = meta.date ? formatThaiDate(meta.date) : 'ไม่ระบุวันที่';
        safeMergeCells(ws, 'A3:B3');
        ws.getCell('A3').value = reportDate;
        ws.getCell('A3').font = { bold: true, size: 12 };
        ws.getCell('A3').alignment = { horizontal: 'left', vertical: 'middle' };
        ws.getRow(3).height = 20;


        // ===== หัวตาราง =====
        // Row 4 - Main headers (เลื่อนจาก 3 เป็น 4)
        safeMergeCells(ws, 'A4:A6');
        ws.getCell('A4').value = 'ที่';
        ws.getCell('A4').font = { bold: true };
        ws.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('A4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('A4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'B4:B6');
        ws.getCell('B4').value = 'ทะเบียนรถ/ทะเบียนเครื่องจักร';
        ws.getCell('B4').font = { bold: true };
        ws.getCell('B4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('B4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('B4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'C4:C6');
        ws.getCell('C4').value = 'No.';
        ws.getCell('C4').font = { bold: true };
        ws.getCell('C4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('C4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('C4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ผู้แจ้งซ่อม
        safeMergeCells(ws, 'D4:E4');
        ws.getCell('D4').value = 'ผู้แจ้งซ่อม';
        ws.getCell('D4').font = { bold: true };
        ws.getCell('D4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('D4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('D4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'D5:D6');
        ws.getCell('D5').value = 'ชื่อผู้แจ้งซ่อม';
        ws.getCell('D5').font = { bold: true };
        ws.getCell('D5').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('D5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('D5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'E5:E6');
        ws.getCell('E5').value = 'แผนก/ฝ่าย';
        ws.getCell('E5').font = { bold: true };
        ws.getCell('E5').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('E5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('E5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'F4:F6');
        ws.getCell('F4').value = 'ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ';
        ws.getCell('F4').font = { bold: true };
        ws.getCell('F4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('F4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('F4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // สี - merge 3 แถวเป็น "สี" เหมือนหน้าบ้าน
        safeMergeCells(ws, 'G4:G6');
        ws.getCell('G4').value = 'สี';
        ws.getCell('G4').font = { bold: true };
        ws.getCell('G4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('G4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('G4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ระบุแถบสีที่กำหนด
        safeMergeCells(ws, 'H4:AC4');
        ws.getCell('H4').value = 'ระบุแถบสีที่กำหนด (ชั่วโมงที่ 1 เริ่มที่เวลา 07.00 น.)';
        ws.getCell('H4').font = { bold: true };
        ws.getCell('H4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('H4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('H4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // Time slots headers
        const timeLabels = [
            '7.00-8.00', '8.00-9.00', '9.00-10.00', '10.00-11.00', '11.00-12.00',
            '12.00-13.00', '13.00-14.00', '14.00-15.00', '15.00-16.00'
        ];

        // Time slots header - แถว 5: ช่วงเวลา 1 ชั่วโมง (merge 2 คอลัมน์)
        timeLabels.forEach((label, index) => {
            const startCol = allColumns[7 + (index * 2)];
            const endCol = allColumns[7 + (index * 2) + 1];

            try {
                safeMergeCells(ws, `${startCol}5:${endCol}5`);
            } catch (error) {
                console.warn(`Cannot merge ${startCol}5:${endCol}5, already merged:`, error);
            }

            ws.getCell(`${startCol}5`).value = label;
            ws.getCell(`${startCol}5`).font = { bold: true, size: 10 };
            ws.getCell(`${startCol}5`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${startCol}5`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${startCol}5`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
        });

        // 30 minute intervals - แถว 6: เลข "30" แนวตั้ง (แต่ละคอลัมน์แยกกัน)
        timeLabels.forEach((label, index) => {
            const col1 = allColumns[7 + (index * 2)];
            const col2 = allColumns[7 + (index * 2) + 1];

            // คอลัมน์แรก
            ws.getCell(`${col1}6`).value = '30';
            ws.getCell(`${col1}6`).font = { bold: true, size: 10 };
            ws.getCell(`${col1}6`).alignment = {
                horizontal: 'center',
                vertical: 'middle',
                textRotation: 90
            };
            ws.getCell(`${col1}6`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${col1}6`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // คอลัมน์ที่สอง
            ws.getCell(`${col2}6`).value = '30';
            ws.getCell(`${col2}6`).font = { bold: true, size: 10 };
            ws.getCell(`${col2}6`).alignment = {
                horizontal: 'center',
                vertical: 'middle',
                textRotation: 90
            };
            ws.getCell(`${col2}6`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${col2}6`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
        });


        // OT - 5Z และ 6Z รวมกัน
        safeMergeCells(ws, 'Z5:Z6');
        ws.getCell('Z5').value = 'OT';
        ws.getCell('Z5').font = { bold: true };
        ws.getCell('Z5').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('Z5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('Z5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวมงานซ่อม - 5AA และ 6AA รวมกัน
        safeMergeCells(ws, 'AA5:AA6');
        ws.getCell('AA5').value = 'รวมงานซ่อม (นาที)';
        ws.getCell('AA5').font = { bold: true };
        ws.getCell('AA5').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AA5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AA5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวมงาน PM - 5AB และ 6AB รวมกัน
        safeMergeCells(ws, 'AB5:AB6');
        ws.getCell('AB5').value = 'รวมงาน PM (นาที)';
        ws.getCell('AB5').font = { bold: true };
        ws.getCell('AB5').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AB5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AB5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวม - 5AC และ 6AC รวมกัน
        safeMergeCells(ws, 'AC5:AC6');
        ws.getCell('AC5').value = 'รวม';
        ws.getCell('AC5').font = { bold: true };
        ws.getCell('AC5').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AC5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AC5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };


        // หมายเหตุ - 4AD, 5AD และ 6AD รวมกัน
        safeMergeCells(ws, 'AD4:AD6');
        ws.getCell('AD4').value = 'หมายเหตุ';
        ws.getCell('AD4').font = { bold: true };
        ws.getCell('AD4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AD4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AD4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getRow(4).height = 20;
        ws.getRow(5).height = 20;
        ws.getRow(6).height = 20;

        // Add data rows
        let rowIndex = 7;

        data.forEach((section) => {
            // Section title row
            safeMergeCells(ws, `A${rowIndex}:${lastColumn}${rowIndex}`);
            ws.getCell(`A${rowIndex}`).value = section.title;
            ws.getCell(`A${rowIndex}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`A${rowIndex}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
            ws.getCell(`A${rowIndex}`).font = { bold: true, size: 11 };
            ws.getCell(`A${rowIndex}`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF8D9BF' }
            };
            ws.getRow(rowIndex).height = 20;
            rowIndex++;

            // Vehicle data rows - แสดง 3 แถวต่อรถ (G, Y, G) เหมือนหน้าบ้าน
            section.vehicles.forEach((vehicle, vehicleIndex) => {
                const segs =
                    vehicle.segments && vehicle.segments.length > 0
                        ? vehicle.segments
                        : buildSegments(convertTimeSlots(vehicle.timeSlots || [], '2-slots'), 30, true);

                const TIME_START_COL = 7; // คอลัมน์ H เป็น index 7 (0-based)
                const TOTAL_SLOTS = 18;   // 18 ช่อง (07:00–16:00)

                // คำนวณ total
                const total = segs.reduce((sum, seg) => sum + seg.sum, 0);

                // ===== แถวที่ 1: G (สีเขียว) =====
                // คอลัมน์คงที่ A..F - merge 3 แถว
                safeMergeCells(ws, `A${rowIndex}:A${rowIndex + 2}`);
                ws.getCell(`A${rowIndex}`).value = vehicleIndex + 1;
                ws.getCell(`A${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`A${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                safeMergeCells(ws, `B${rowIndex}:B${rowIndex + 2}`);
                ws.getCell(`B${rowIndex}`).value = vehicle.registration;
                ws.getCell(`B${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`B${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                safeMergeCells(ws, `C${rowIndex}:C${rowIndex + 2}`);
                ws.getCell(`C${rowIndex}`).value = vehicle.id;
                ws.getCell(`C${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`C${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                safeMergeCells(ws, `D${rowIndex}:D${rowIndex + 2}`);
                ws.getCell(`D${rowIndex}`).value = vehicle.reporterName;
                ws.getCell(`D${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`D${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                safeMergeCells(ws, `E${rowIndex}:E${rowIndex + 2}`);
                ws.getCell(`E${rowIndex}`).value = vehicle.department || '';
                ws.getCell(`E${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`E${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                safeMergeCells(ws, `F${rowIndex}:F${rowIndex + 2}`);
                ws.getCell(`F${rowIndex}`).value = vehicle.repairType || '';
                ws.getCell(`F${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`F${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // คอลัมน์ G - แถวที่ 1: G (สีเขียว)
                ws.getCell(`G${rowIndex}`).value = 'G';
                ws.getCell(`G${rowIndex}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // สีขาว
                ws.getCell(`G${rowIndex}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`G${rowIndex}`).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF16A34A' } // สีเขียว
                };
                ws.getCell(`G${rowIndex}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ===== Time slots และ Summary columns สำหรับแถวที่ 1 (G) =====
                // เคลียร์ค่า H..Y ก่อน
                for (let idx = 0; idx < TOTAL_SLOTS; idx++) {
                    const col = allColumns[TIME_START_COL + idx];
                    ws.getCell(`${col}${rowIndex}`).value = '';
                }

                // วางแท่งเขียว/merge ตาม segs
                segs.forEach(seg => {
                    const startIdx = Math.max(0, Math.min(seg.start, TOTAL_SLOTS - 1));
                    const endIdx = Math.max(0, Math.min(seg.end, TOTAL_SLOTS - 1));

                    const startCol = allColumns[TIME_START_COL + startIdx];
                    const endCol = allColumns[TIME_START_COL + endIdx];

                    const cell = ws.getCell(`${startCol}${rowIndex}`);
                    cell.value = seg.sum;
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex}:${endCol}${rowIndex}`);
                    }
                });

                // Summary columns สำหรับแถวที่ 1 (G)
                ws.getCell(`Z${rowIndex}`).value = ''; // OT
                ws.getCell(`AA${rowIndex}`).value = vehicle.total || 0; // รวมงานซ่อม - แสดงค่าจริง
                ws.getCell(`AA${rowIndex}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00A63D' } }; // สีเขียว
                ws.getCell(`AA${rowIndex}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
                ws.getCell(`AB${rowIndex}`).value = 0; // รวมงาน PM - แสดง 0 สำหรับแถว G (เขียว)
                ws.getCell(`AB${rowIndex}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } }; // สีเทา
                ws.getCell(`AB${rowIndex}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
                ws.getCell(`AC${rowIndex}`).value = total; // รวม
                ws.getCell(`AC${rowIndex}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E7EC' } }; // สี #e4e7ec
                ws.getCell(`AC${rowIndex}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา
                ws.getCell(`AD${rowIndex}`).value = ''; // หมายเหตุ

                // ===== แถวที่ 2: Y (สีเหลือง) =====
                // คอลัมน์ G - แถวที่ 2: Y (สีเหลือง)
                ws.getCell(`G${rowIndex + 1}`).value = 'Y';
                ws.getCell(`G${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // สีดำ
                ws.getCell(`G${rowIndex + 1}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`G${rowIndex + 1}`).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFEFF00' } // สีเหลือง
                };
                ws.getCell(`G${rowIndex + 1}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // Time slots สำหรับแถวที่ 2 (Y) - ใช้ข้อมูลจาก vehicle
                const segsY = vehicle.segmentsY || [];
                for (let idx = 0; idx < TOTAL_SLOTS; idx++) {
                    const col = allColumns[TIME_START_COL + idx];
                    ws.getCell(`${col}${rowIndex + 1}`).value = '';
                }

                // วางแท่งสีเหลือง/merge ตาม segsY
                segsY.forEach(seg => {
                    const startIdx = Math.max(0, Math.min(seg.start, TOTAL_SLOTS - 1));
                    const endIdx = Math.max(0, Math.min(seg.end, TOTAL_SLOTS - 1));

                    const startCol = allColumns[TIME_START_COL + startIdx];
                    const endCol = allColumns[TIME_START_COL + endIdx];

                    const cell = ws.getCell(`${startCol}${rowIndex + 1}`);
                    cell.value = seg.sum;
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FF000000' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFF00' } };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex + 1}:${endCol}${rowIndex + 1}`);
                    }
                });

                // Summary columns สำหรับแถวที่ 2 (Y)
                ws.getCell(`Z${rowIndex + 1}`).value = ''; // OT
                ws.getCell(`AA${rowIndex + 1}`).value = vehicle.totalY || 0; // รวมงานซ่อม - แสดงค่าจริง
                ws.getCell(`AA${rowIndex + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFF00' } }; // สีเหลือง
                ws.getCell(`AA${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวอักษรดำ
                ws.getCell(`AB${rowIndex + 1}`).value = 0; // รวมงาน PM - แสดงค่าจริง
                ws.getCell(`AB${rowIndex + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFF00' } }; // สีเหลือง
                ws.getCell(`AB${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวอักษรดำ
                ws.getCell(`AC${rowIndex + 1}`).value = vehicle.totalY || 0; // รวม
                ws.getCell(`AC${rowIndex + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E7EC' } }; // สี #e4e7ec
                ws.getCell(`AC${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา, ตัวอักษรดำ
                ws.getCell(`AD${rowIndex + 1}`).value = ''; // หมายเหตุ

                // ===== แถวที่ 3: G (สีเทา) =====
                // คอลัมน์ G - แถวที่ 3: G (สีเทา)
                ws.getCell(`G${rowIndex + 2}`).value = 'G';
                ws.getCell(`G${rowIndex + 2}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // สีขาว
                ws.getCell(`G${rowIndex + 2}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`G${rowIndex + 2}`).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF808080' } // สีเทา
                };
                ws.getCell(`G${rowIndex + 2}`).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // Time slots สำหรับแถวที่ 3 (G) - ใช้ข้อมูลจาก vehicle
                const segsG2 = vehicle.segmentsG2 || [];
                for (let idx = 0; idx < TOTAL_SLOTS; idx++) {
                    const col = allColumns[TIME_START_COL + idx];
                    ws.getCell(`${col}${rowIndex + 2}`).value = '';
                }

                // วางแท่งสีเทา/merge ตาม segsG2
                segsG2.forEach(seg => {
                    const startIdx = Math.max(0, Math.min(seg.start, TOTAL_SLOTS - 1));
                    const endIdx = Math.max(0, Math.min(seg.end, TOTAL_SLOTS - 1));

                    const startCol = allColumns[TIME_START_COL + startIdx];
                    const endCol = allColumns[TIME_START_COL + endIdx];

                    const cell = ws.getCell(`${startCol}${rowIndex + 2}`);
                    cell.value = seg.sum;
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex + 2}:${endCol}${rowIndex + 2}`);
                    }
                });

                // Summary columns สำหรับแถวที่ 3 (G)
                ws.getCell(`Z${rowIndex + 2}`).value = ''; // OT
                ws.getCell(`AA${rowIndex + 2}`).value = 0; // รวมงานซ่อม - แสดงค่าจริง
                ws.getCell(`AA${rowIndex + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } }; // สีเทา
                ws.getCell(`AA${rowIndex + 2}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // ตัวอักษรขาว
                ws.getCell(`AB${rowIndex + 2}`).value = vehicle.totalG2 || 0; // รวมงาน PM - แสดงค่าจริง
                ws.getCell(`AB${rowIndex + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } }; // สีเทา
                ws.getCell(`AB${rowIndex + 2}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // ตัวอักษรขาว
                ws.getCell(`AC${rowIndex + 2}`).value = vehicle.totalG2 || 0; // รวม
                ws.getCell(`AC${rowIndex + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E7EC' } }; // สี #e4e7ec
                ws.getCell(`AC${rowIndex + 2}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา
                ws.getCell(`AD${rowIndex + 2}`).value = ''; // หมายเหตุ

                // ===== สไตล์/เส้นขอบทั้ง 3 แถว =====
                // ===== สไตล์/เส้นขอบทั้ง 3 แถว =====
                for (let row = 0; row < 3; row++) {
                    const currentRow = rowIndex + row;

                    for (let col = 0; col <= 29; col++) {
                        const colLetter = allColumns[col];
                        const cell = ws.getCell(`${colLetter}${currentRow}`);
                        const isTimeCol = col >= 7 && col <= 24; // H..Y = ช่องเวลา
                        const fg = String((cell.fill as any)?.fgColor?.argb || '').toUpperCase();

                        // -------- FONT เฉพาะ "ช่องเวลา" --------
                        if (isTimeCol) {
                            if (fg === 'FF16A34A' || fg === 'FF808080') {
                                // เขียว หรือ เทา -> ตัวอักษรสีขาว ขนาดเท่ากัน
                                cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                            } else if (fg === 'FFFEFF00') {
                                // เหลือง -> ตัวอักษรสีดำ
                                cell.font = { size: 9, bold: true, color: { argb: 'FF000000' } };
                            } else {
                                cell.font = { size: 9 };
                            }
                        } else {
                            // คอลัมน์อื่น ๆ (ไม่ใช่ H..Y)
                            if (colLetter === 'G') {
                                // ป้าย G/Y/G ให้สีตัวอักษรตามพื้นหลัง
                                if (fg === 'FFFEFF00') {
                                    cell.font = { size: 9, bold: true, color: { argb: 'FF000000' } };
                                } else {
                                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                                }
                            } else if (!['AA', 'AB', 'AC'].includes(colLetter)) {
                                // อย่าไปทับคอลัมน์สรุปที่ตั้งไว้ก่อนแล้ว
                                cell.font = { size: 9 };
                            }
                        }

                        // -------- ALIGN --------
                        cell.alignment =
                            ['B', 'C', 'D', 'E', 'F', 'AD'].includes(colLetter)
                                ? { horizontal: 'left', vertical: 'middle' }
                                : { horizontal: 'center', vertical: 'middle' };

                        // -------- BORDER --------
                        cell.border = {
                            top: { style: 'thin', color: { argb: 'FF000000' } },
                            left: { style: 'thin', color: { argb: 'FF000000' } },
                            bottom: { style: 'thin', color: { argb: 'FF000000' } },
                            right: { style: 'thin', color: { argb: 'FF000000' } },
                        };
                    }

                    ws.getRow(currentRow).height = 20;
                }

                rowIndex += 3; // เพิ่ม 3 แถว
            });
        });

        // ===== Footer =====
        const footerRow = rowIndex + 1;
        const currentDate = dayjs().format('DD/MM/BBBB');
        ws.getCell(`A${footerRow}`).value = `FM-MT-14,Rev.00, ${currentDate}`;
        ws.getCell(`A${footerRow}`).font = { size: 10 };
        ws.getCell(`A${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // Print by text - 5 columns from the end
        const printDate = dayjs().format('DD/MM/BBBB');
        const printTime = dayjs().format('HH.mm');
        const userName = userInfo?.name || 'ผู้ใช้';
        const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

        // Calculate the last column index (AD = 29)
        const lastColumnIndex = 29; // A-AD (29 columns)
        const startPrintCol = allColumns[lastColumnIndex - 4]; // 5 columns from the end
        const endPrintCol = allColumns[lastColumnIndex]; // Last column
        safeMergeCells(ws, `${startPrintCol}${footerRow}:${endPrintCol}${footerRow}`);
        ws.getCell(`${startPrintCol}${footerRow}`).value = printText;
        ws.getCell(`${startPrintCol}${footerRow}`).font = { size: 10 };
        ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        ws.getColumn(startPrintCol).width = 12;
        ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // Generate filename
        const dateStr = meta.date ? formatThaiDate(meta.date) : 'ไม่ระบุวันที่';
        const filename = `รายงานการซ่อมและบำรุงรักษาประจำวัน_${dateStr}.xlsx`;

        // Generate and download
        const buffer = await workbook.xlsx.writeBuffer();
        downloadBlob(buffer, filename);

    } catch (error) {
        console.error('Error in Excel export:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel: ' + errorMessage);
    }
}
