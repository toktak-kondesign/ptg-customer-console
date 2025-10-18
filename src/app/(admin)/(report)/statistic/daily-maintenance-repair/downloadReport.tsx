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

// แปลงนาทีเป็นรูปแบบ "X ชม. Y น."
const formatMinutesToHours = (minutes: number): string => {
    if (minutes <= 0) return '0 น.';

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) {
        return `${remainingMinutes} น.`;
    } else if (remainingMinutes === 0) {
        return `${hours} ชม.`;
    } else {
        return `${hours} ชม. ${remainingMinutes} น.`;
    }
};

// ฟังก์ชันแปลงข้อมูล timeSlots ให้รองรับจำนวนช่องเวลาที่เปลี่ยนแปลง
function convertTimeSlots(originalTimeSlots: number[], timeSlotMode: '30-slots' | '2-slots' = '2-slots') {
    if (timeSlotMode === '30-slots') {
        const out = new Array(720).fill(0); // 24 ชม. x 30
        const src = originalTimeSlots.length === 48
            ? originalTimeSlots
            : Array.from({ length: 48 }, (_, i) => originalTimeSlots[i] || 0);

        // 1 ช่อง (30 นาที) -> 15 ช่องย่อย (2 นาที)
        src.forEach((min, i) => {
            if (min > 0) {
                const start = i * 15;
                const fill = Math.ceil(min / 2);
                for (let k = 0; k < fill && start + k < 720; k++) out[start + k] = 2;
            }
        });
        return out;
    } else {
        const out = new Array(48).fill(0); // 24 ชม. x 2
        const src = originalTimeSlots.length === 48
            ? originalTimeSlots
            : Array.from({ length: 48 }, (_, i) => originalTimeSlots[i] || 0);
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

    const DAY_START_MIN = 7 * 60;   // 07:00 (เริ่มต้นวัน)
    const DAY_END_MIN = 24 * 60;  // 24:00 (สิ้นสุดวัน)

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
                    const timeSlotsG = new Array(48).fill(0);      // G (เขียว) - total_hours (24 ชม. x 2)
                    const timeSlotsY = new Array(48).fill(0);       // Y (เหลือง) - suspend_hours + suspend_hours_5
                    const timeSlotsG2 = new Array(48).fill(0);     // G (เทา) - total_hours_5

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
                                // คำนวณช่วงเวลารวมของทุก assignment
                                let minStartSlot = 47;
                                let maxEndSlot = 0;

                                for (const assignment of staff.service_assign_list) {
                                    // ตรวจสอบ serviceType_id = 2 (งานซ่อม) และ work_time_repair > 0
                                    if (assignment.serviceType_id === 2 && assignment.work_time_repair > 0) {
                                        // ใช้ assigned_date จริงแทน time_slot
                                        const assignedDate = new Date(assignment.assigned_date);
                                        const assignedTimeMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                        const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 30);

                                        // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                        const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                        const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                        const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 30);

                                        // หาช่วงเวลารวม
                                        minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                        maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                    }
                                }

                                // แสดงช่วงเวลารวม
                                const startIndex = Math.max(0, Math.min(minStartSlot, 47));
                                const endIndex = Math.max(startIndex, Math.min(maxEndSlot, 47));

                                // ถ้า assigned_date อยู่นอกช่วงเวลาที่แสดง (slot > 47) ให้แสดงในช่องสุดท้าย
                                if (minStartSlot > 47) {
                                    timeSlotsG[47] = staffTotalHours;
                                } else {
                                    for (let i = startIndex; i <= endIndex; i++) {
                                        timeSlotsG[i] = staffTotalHours;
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
                                    const startIndex = Math.max(0, Math.min(slotIndex, 47));
                                    for (let i = startIndex; i < 48; i++) {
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

                                    // คำนวณเวลาจาก 00:00 ถึง finish_date
                                    const endHour = new Date(finishDate!).getHours();
                                    const endMin = new Date(finishDate!).getMinutes();
                                    const calculatedMinutes = endHour * 60 + endMin;
                                    const actualMinutes = Math.min(staffTotalHours, calculatedMinutes);

                                    // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                    for (let i = 0; i <= Math.min(slotIndex, 47); i++) {
                                        timeSlotsG[i] = actualMinutes;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 4: วันเริ่ม ≠ วันที่ฟิวเตอร์ และ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // แสดงเต็มวัน แต่ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex > 47) {
                                        // ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                        timeSlotsG[47] = staffTotalHours;
                                    } else {
                                        // แสดงเต็มวัน
                                        for (let i = 0; i < 48; i++) {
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

                                    if (slotIndex >= 0 && slotIndex < 48 && timeSlotMinutes >= DAY_START_MIN && timeSlotMinutes <= DAY_END_MIN) {
                                        timeSlotsG[slotIndex] = staffTotalHours;
                                    } else {
                                        timeSlotsG[47] = staffTotalHours;
                                    }
                                }
                            }
                        } else {
                            // ถ้าไม่มี service_assign_list ให้กระจายในช่องแรก
                            timeSlotsG[0] = staffTotalHours;
                        }
                    }

                    if (staffSuspendHours > 0) {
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
                                // คำนวณช่วงเวลารวมของทุก assignment
                                let minStartSlot = 47;
                                let maxEndSlot = 0;

                                for (const assignment of staff.service_assign_list) {
                                    // ตรวจสอบ serviceType_id = 2 (งานซ่อม) และ work_time_suspend > 0
                                    if (assignment.serviceType_id === 2 && assignment.work_time_suspend > 0) {
                                        // ใช้ assigned_date จริงแทน time_slot
                                        const assignedDate = new Date(assignment.assigned_date);
                                        const assignedTimeMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                        const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 30);

                                        // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                        const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                        const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                        const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 30);

                                        // หาช่วงเวลารวม
                                        minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                        maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                    }
                                    // ตรวจสอบ serviceType_id = 5 (งาน PM) และ work_time_suspend > 0
                                    if (assignment.serviceType_id === 5 && assignment.work_time_suspend > 0) {
                                        // ใช้ assigned_date จริงแทน time_slot
                                        const assignedDate = new Date(assignment.assigned_date);
                                        const assignedTimeMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                        const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 30);

                                        // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                        const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                        const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                        const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 30);

                                        // หาช่วงเวลารวม
                                        minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                        maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                    }
                                }

                                // แสดงช่วงเวลารวม
                                const startIndex = Math.max(0, Math.min(minStartSlot, 47));
                                const endIndex = Math.max(startIndex, Math.min(maxEndSlot, 47));

                                // ถ้า assigned_date อยู่นอกช่วงเวลาที่แสดง (slot > 47) ให้แสดงในช่องสุดท้าย
                                if (minStartSlot > 47) {
                                    timeSlotsY[47] = Math.min(staffSuspendHours, 1440);
                                } else {
                                    for (let i = startIndex; i <= endIndex; i++) {
                                        timeSlotsY[i] = Math.min(staffSuspendHours, 1440);
                                    }
                                }
                            } else if (assignedDateOnly === filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 2: วันเริ่ม = วันที่ฟิวเตอร์ แต่ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // เริ่มจาก time_slot แล้วลากไปจนสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // คำนวณเวลาที่เหลือในวันนั้น
                                    const startHour = new Date(assignedDate!).getHours();
                                    const startMin = new Date(assignedDate!).getMinutes();
                                    const remainingMinutes = (24 * 60) - (startHour * 60 + startMin);
                                    const actualMinutes = Math.min(staffSuspendHours, remainingMinutes);

                                    // เริ่มจาก time_slot แล้วลากไปจนสุด
                                    const startIndex = Math.max(0, Math.min(slotIndex, 47));
                                    for (let i = startIndex; i < 48; i++) {
                                        timeSlotsY[i] = actualMinutes;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly === filterDateStr) {
                                // กรณีที่ 3: วันเริ่ม ≠ วันที่ฟิวเตอร์ แต่ วันสิ้นสุด = วันที่ฟิวเตอร์
                                // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // คำนวณเวลาจาก 00:00 ถึง finish_date
                                    const endHour = new Date(finishDate!).getHours();
                                    const endMin = new Date(finishDate!).getMinutes();
                                    const calculatedMinutes = endHour * 60 + endMin;
                                    const actualMinutes = Math.min(staffSuspendHours, calculatedMinutes);

                                    // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                    for (let i = 0; i <= Math.min(slotIndex, 47); i++) {
                                        timeSlotsY[i] = actualMinutes;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 4: วันเริ่ม ≠ วันที่ฟิวเตอร์ และ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // เริ่มจาก time_slot แล้วลากไปจนสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex > 47) {
                                        // ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                        timeSlotsY[47] = Math.min(staffSuspendHours, 1440);
                                    } else {
                                        // เริ่มจาก time_slot แล้วลากไปจนสุด
                                        const startIndex = Math.max(0, Math.min(slotIndex, 47));
                                        for (let i = startIndex; i < 48; i++) {
                                            timeSlotsY[i] = Math.min(staffSuspendHours, 1440);
                                        }
                                    }
                                }
                            } else {
                                // กรณีอื่นๆ ใช้ logic เดิม
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex >= 0 && slotIndex < 48 && timeSlotMinutes >= DAY_START_MIN && timeSlotMinutes <= DAY_END_MIN) {
                                        timeSlotsY[slotIndex] = Math.min(staffSuspendHours, 1440);
                                    } else {
                                        timeSlotsY[47] = Math.min(staffSuspendHours, 1440);
                                    }
                                }
                            }
                        } else {
                            // ถ้าไม่มี service_assign_list ให้กระจายในช่องแรก
                            timeSlotsY[0] = Math.min(staffSuspendHours, 1440);
                        }
                    }

                    if (staffTotalHours5 > 0) {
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
                                // คำนวณช่วงเวลารวมของทุก assignment
                                let minStartSlot = 47;
                                let maxEndSlot = 0;

                                for (const assignment of staff.service_assign_list) {
                                    // ตรวจสอบ serviceType_id = 5 (งาน PM) และ work_time_repair > 0
                                    if (assignment.serviceType_id === 5 && assignment.work_time_repair > 0) {
                                        // ใช้ assigned_date จริงแทน time_slot
                                        const assignedDate = new Date(assignment.assigned_date);
                                        const assignedTimeMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                        const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 30);

                                        // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                        const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                        const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                        const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 30);

                                        // คำนวณเวลาที่เหลือในวันนั้น (ไม่เกิน 1440 นาที)
                                        const remainingMinutes = (24 * 60) - assignedTimeMinutes;
                                        const actualMinutes = Math.min(assignment.work_time_repair, remainingMinutes);

                                        // หาช่วงเวลารวม
                                        minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                        maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                    }
                                }

                                // แสดงช่วงเวลารวม
                                const startIndex = Math.max(0, Math.min(minStartSlot, 47));
                                const endIndex = Math.max(startIndex, Math.min(maxEndSlot, 47));

                                // คำนวณเวลาที่เหลือในวันนั้น (ไม่เกิน 1440 นาที)
                                const remainingMinutes = (24 * 60) - (minStartSlot * 30);
                                const actualMinutes = Math.min(staffTotalHours5, remainingMinutes);

                                // ถ้า assigned_date อยู่นอกช่วงเวลาที่แสดง (slot > 47) ให้แสดงในช่องสุดท้าย
                                if (minStartSlot > 47) {
                                    timeSlotsG2[47] = Math.min(actualMinutes, 1440);
                                } else {
                                    for (let i = startIndex; i <= endIndex; i++) {
                                        timeSlotsG2[i] = Math.min(actualMinutes, 1440);
                                    }
                                }
                            } else if (assignedDateOnly === filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 2: วันเริ่ม = วันที่ฟิวเตอร์ แต่ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // เริ่มจาก time_slot แล้วลากไปจนสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // คำนวณเวลาที่เหลือในวันนั้น
                                    const startHour = new Date(assignedDate!).getHours();
                                    const startMin = new Date(assignedDate!).getMinutes();
                                    const remainingMinutes = (24 * 60) - (startHour * 60 + startMin);
                                    const actualMinutes = Math.min(staffTotalHours5, remainingMinutes);

                                    // เริ่มจาก time_slot แล้วลากไปจนสุด
                                    const startIndex = Math.max(0, Math.min(slotIndex, 47));
                                    for (let i = startIndex; i < 48; i++) {
                                        timeSlotsG2[i] = actualMinutes;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly === filterDateStr) {
                                // กรณีที่ 3: วันเริ่ม ≠ วันที่ฟิวเตอร์ แต่ วันสิ้นสุด = วันที่ฟิวเตอร์
                                // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    // คำนวณเวลาจาก 00:00 ถึง finish_date
                                    const endHour = new Date(finishDate!).getHours();
                                    const endMin = new Date(finishDate!).getMinutes();
                                    const calculatedMinutes = endHour * 60 + endMin;
                                    const actualMinutes = Math.min(staffTotalHours5, calculatedMinutes);

                                    // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                    for (let i = 0; i <= Math.min(slotIndex, 47); i++) {
                                        timeSlotsG2[i] = actualMinutes;
                                    }
                                }
                            } else if (assignedDateOnly !== filterDateStr && finishDateOnly !== filterDateStr) {
                                // กรณีที่ 4: วันเริ่ม ≠ วันที่ฟิวเตอร์ และ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                // เริ่มจาก time_slot แล้วลากไปจนสุด
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex > 47) {
                                        // ถ้า time_slot อยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                        timeSlotsG2[47] = Math.min(staffTotalHours5, 1440);
                                    } else {
                                        // เริ่มจาก time_slot แล้วลากไปจนสุด
                                        const startIndex = Math.max(0, Math.min(slotIndex, 47));
                                        for (let i = startIndex; i < 48; i++) {
                                            timeSlotsG2[i] = Math.min(staffTotalHours5, 1440);
                                        }
                                    }
                                }
                            } else {
                                // กรณีอื่นๆ ใช้ logic เดิม
                                for (const assignment of staff.service_assign_list) {
                                    const timeSlot = assignment.time_slot;
                                    const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                    const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 30);

                                    if (slotIndex >= 0 && slotIndex < 48 && timeSlotMinutes >= DAY_START_MIN && timeSlotMinutes <= DAY_END_MIN) {
                                        timeSlotsG2[slotIndex] = Math.min(staffTotalHours5, 1440);
                                    } else {
                                        timeSlotsG2[47] = Math.min(staffTotalHours5, 1440);
                                    }
                                }
                            }
                        } else {
                            // ถ้าไม่มี service_assign_list ให้กระจายในช่องแรก
                            timeSlotsG2[0] = Math.min(staffTotalHours5, 1440);
                        }
                    }

                    // Get solution_detail from the first assignment if available
                    const firstAssignment = staff.service_assign_list && staff.service_assign_list.length > 0
                        ? staff.service_assign_list[0]
                        : null;

                    // สร้าง segments สำหรับแต่ละแถว (ใช้ข้อมูลจาก staff โดยตรง)
                    const segsG = buildSegments(timeSlotsG, 30, true); // G (เขียว) - total_hours
                    const segsY = buildSegments(timeSlotsY, 30, true); // Y (เหลือง) - suspend_hours + suspend_hours_5
                    const segsG2 = buildSegments(timeSlotsG2, 30, true); // G (เทา) - total_hours_5

                    // คำนวณเวลาตามวันที่จริง
                    const assignedDate = firstAssignment?.assigned_date ? new Date(firstAssignment.assigned_date) : null;
                    const finishDate = firstAssignment?.finish_date ? new Date(firstAssignment.finish_date) : null;
                    const filterDateObj = filterDate ? new Date(filterDate) : null;

                    let dayMinutes = 0;
                    if (assignedDate && finishDate && filterDateObj) {
                        const assignedDateOnly = assignedDate.toISOString().split('T')[0];
                        const finishDateOnly = finishDate.toISOString().split('T')[0];
                        const filterDateOnly = filterDateObj.toISOString().split('T')[0];

                        if (filterDateOnly === assignedDateOnly && filterDateOnly === finishDateOnly) {
                            // วันเดียวกัน - คำนวณเวลาจริงจาก assigned_date ถึง finish_date
                            const startMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                            const endMinutes = finishDate.getHours() * 60 + finishDate.getMinutes();
                            dayMinutes = endMinutes - startMinutes;
                        } else if (filterDateOnly === assignedDateOnly) {
                            // วันเริ่มต้น - คำนวณเวลาที่เหลือในวันนั้น
                            const startHour = assignedDate.getHours();
                            const startMin = assignedDate.getMinutes();
                            const remainingMinutes = (24 * 60) - (startHour * 60 + startMin);
                            dayMinutes = Math.min(staffTotalHours, remainingMinutes);
                        } else if (filterDateOnly === finishDateOnly) {
                            // วันสิ้นสุด - คำนวณเวลาจาก 00:00 ถึง finish_date
                            const endHour = finishDate.getHours();
                            const endMin = finishDate.getMinutes();
                            dayMinutes = endHour * 60 + endMin;
                        } else if (filterDateOnly > assignedDateOnly && filterDateOnly < finishDateOnly) {
                            // วันกลาง - แสดงเต็มวัน (24 ชั่วโมง)
                            dayMinutes = 24 * 60; // 1440 นาที
                        }
                    } else {
                        // ใช้ค่าที่เหมาะสมตามประเภทงาน
                        dayMinutes = Math.max(staffTotalHours, staffTotalHours5, staffSuspendHours);
                    }

                    // แก้ไข segments สำหรับ Y ให้ใช้เวลาตามวันที่จริงของตัวเอง
                    if (staffSuspendHours > 0 && segsY.length > 0) {
                        // ใช้ staffSuspendHours โดยตรง (ไม่ต้องคำนวณจาก assigned_date/finish_date)
                        segsY.forEach(seg => {
                            seg.sum = staffSuspendHours; // ใช้ staffSuspendHours โดยตรง
                        });
                    }

                    if (staffTotalHours5 > 0 && segsG2.length > 0) {
                        // ใช้ staffTotalHours5 โดยตรง (ไม่ต้องคำนวณจาก assigned_date/finish_date)
                        segsG2.forEach(seg => {
                            seg.sum = staffTotalHours5; // ใช้ staffTotalHours5 โดยตรง
                        });
                    }

                    // แก้ไข segments สำหรับ G (เขียว) ให้ใช้เวลาตามวันที่จริง
                    if (staffTotalHours > 0 && segsG.length > 0) {
                        segsG.forEach(seg => {
                            seg.sum = dayMinutes;
                        });
                    }

                    // คำนวณ total สำหรับแต่ละแถว (ใช้เวลาที่แสดงในวันนั้นจริงๆ)
                    const totalG = Math.min(staffTotalHours, dayMinutes); // G (เขียว) - จำกัดไม่เกินเวลาที่แสดงในวันนั้น

                    // คำนวณ totalY แยกต่างหาก
                    let totalY = 0;
                    if (staffSuspendHours > 0) {
                        let dayMinutesY = 0;
                        if (assignedDate && finishDate && filterDateObj) {
                            const assignedDateOnly = assignedDate.toISOString().split('T')[0];
                            const finishDateOnly = finishDate.toISOString().split('T')[0];
                            const filterDateOnly = filterDateObj.toISOString().split('T')[0];

                            if (filterDateOnly === assignedDateOnly && filterDateOnly === finishDateOnly) {
                                const startMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                const endMinutes = finishDate.getHours() * 60 + finishDate.getMinutes();
                                dayMinutesY = endMinutes - startMinutes;
                            } else if (filterDateOnly === assignedDateOnly) {
                                const startHour = assignedDate.getHours();
                                const startMin = assignedDate.getMinutes();
                                const remainingMinutes = (24 * 60) - (startHour * 60 + startMin);
                                dayMinutesY = Math.min(staffSuspendHours, remainingMinutes);
                            } else if (filterDateOnly === finishDateOnly) {
                                const endHour = finishDate.getHours();
                                const endMin = finishDate.getMinutes();
                                dayMinutesY = endHour * 60 + endMin;
                            } else if (filterDateOnly > assignedDateOnly && filterDateOnly < finishDateOnly) {
                                dayMinutesY = 24 * 60;
                            }
                        } else {
                            dayMinutesY = staffSuspendHours;
                        }
                        totalY = Math.min(staffSuspendHours, dayMinutesY);
                    }

                    // คำนวณ totalG2 แยกต่างหาก
                    let totalG2 = 0;
                    if (staffTotalHours5 > 0) {
                        // ใช้ staffTotalHours5 โดยตรง (ไม่ต้องคำนวณจาก assigned_date/finish_date)
                        totalG2 = staffTotalHours5;
                    }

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
        // Generate Excel column letters from A to BG (60 columns)
        const allColumns = (() => {
            const toLetters = (n: number) => {
                let s = '';
                while (n > 0) {
                    const r = (n - 1) % 26;
                    s = String.fromCharCode(65 + r) + s;
                    n = Math.floor((n - 1) / 26);
                }
                return s;
            };
            const cols: string[] = [];
            for (let i = 1; i <= 60; i++) cols.push(toLetters(i)); // A..BG
            return cols;
        })();

        // กำหนดความกว้างคอลัมน์
        const columnWidths: { key: string; width: number }[] = [];
        columnWidths.push({ key: 'A', width: 8 });   // ที่
        columnWidths.push({ key: 'B', width: 25 });  // ทะเบียนรถ/ทะเบียนเครื่องจักร
        columnWidths.push({ key: 'C', width: 8 });   // No.
        columnWidths.push({ key: 'D', width: 20 });  // ชื่อผู้แจ้งซ่อม
        columnWidths.push({ key: 'E', width: 15 });  // แผนก/ฝ่าย
        columnWidths.push({ key: 'F', width: 25 });  // ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ
        columnWidths.push({ key: 'G', width: 10 });  // สี

        // คอลัมน์เวลา 48 ช่อง (24 ชั่วโมง x 2)
        for (let i = 0; i < 48; i++) {
            columnWidths.push({ key: allColumns[7 + i], width: 8 });
        }

        columnWidths.push({ key: allColumns[55], width: 8 });  // OT (AW)
        columnWidths.push({ key: allColumns[56], width: 15 }); // รวมงานซ่อม (AX)
        columnWidths.push({ key: allColumns[57], width: 15 }); // รวมงาน PM (AY)
        columnWidths.push({ key: allColumns[58], width: 8 });  // รวม (AZ)
        columnWidths.push({ key: allColumns[59], width: 20 }); // หมายเหตุ (BA)

        ws.columns = columnWidths;

        // คำนวณคอลัมน์สุดท้าย
        const lastColumn = allColumns[59]; // A-BA (60 คอลัมน์)

        // ===== หัวรายงาน =====
        // สร้าง Row โดยการเข้าถึง Row object
        ws.getRow(1); // สร้าง row 1

        safeMergeCells(ws, `A1:${lastColumn}1`);
        const title = ws.getCell('A1');
        title.value = 'รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)';
        title.font = { bold: true, size: 16 };
        title.alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 24;


        // ===== แถวสีและข้อความอธิบาย =====
        // สร้าง Row โดยการเข้าถึง Row object
        ws.getRow(2); // สร้าง row 2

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
        // สร้าง Row โดยการเข้าถึง Row object
        ws.getRow(3); // สร้าง row 3

        safeMergeCells(ws, 'A3:B3');
        ws.getCell('A3').value = reportDate;
        ws.getCell('A3').font = { bold: true, size: 12 };
        ws.getCell('A3').alignment = { horizontal: 'left', vertical: 'middle' };
        ws.getRow(3).height = 20;


        // ===== หัวตาราง =====
        // สร้าง Row โดยการเข้าถึง Row object
        ws.getRow(4); // สร้าง row 4
        ws.getRow(5); // สร้าง row 5
        ws.getRow(6); // สร้าง row 6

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
        safeMergeCells(ws, 'H4:BG4');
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

        // Time slots headers - 24 ชั่วโมง (00.00-23.00) - แก้ไขให้ตรงกับหน้าบ้าน
        const timeLabels = [
            '00.00', '01.00', '02.00', '03.00', '04.00', '05.00',
            '06.00', '07.00', '08.00', '09.00', '10.00', '11.00',
            '12.00', '13.00', '14.00', '15.00', '16.00', '17.00',
            '18.00', '19.00', '20.00', '21.00', '22.00', '23.00'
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

        // 60 minute intervals - แถว 6: เลข "60" แนวตั้ง (รวม 2 คอลัมน์เป็น 1)
        timeLabels.forEach((label, index) => {
            const startCol = allColumns[7 + (index * 2)];
            const endCol = allColumns[7 + (index * 2) + 1];

            // รวม 2 คอลัมน์เป็น 1 และแสดง "60"
            try {
                safeMergeCells(ws, `${startCol}6:${endCol}6`);
            } catch (error) {
                console.warn(`Cannot merge ${startCol}6:${endCol}6, already merged:`, error);
            }

            ws.getCell(`${startCol}6`).value = '60';
            ws.getCell(`${startCol}6`).font = { bold: true, size: 10 };
            ws.getCell(`${startCol}6`).alignment = {
                horizontal: 'center',
                vertical: 'middle'
            };
            ws.getCell(`${startCol}6`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${startCol}6`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
        });


        // OT - หลังช่วงเวลา 24 ชั่วโมง (48 คอลัมน์) = คอลัมน์ที่ 55 (AW)
        const otCol = allColumns[55]; // AW
        safeMergeCells(ws, `${otCol}5:${otCol}6`);
        ws.getCell(`${otCol}5`).value = 'OT';
        ws.getCell(`${otCol}5`).font = { bold: true };
        ws.getCell(`${otCol}5`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${otCol}5`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell(`${otCol}5`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวมงานซ่อม - หลัง OT = คอลัมน์ที่ 56 (AX)
        const repairCol = allColumns[56]; // AX
        safeMergeCells(ws, `${repairCol}5:${repairCol}6`);
        ws.getCell(`${repairCol}5`).value = 'รวมงานซ่อม (นาที)';
        ws.getCell(`${repairCol}5`).font = { bold: true };
        ws.getCell(`${repairCol}5`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${repairCol}5`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell(`${repairCol}5`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวมงาน PM - หลังรวมงานซ่อม = คอลัมน์ที่ 57 (AY)
        const pmCol = allColumns[57]; // AY
        safeMergeCells(ws, `${pmCol}5:${pmCol}6`);
        ws.getCell(`${pmCol}5`).value = 'รวมงาน PM (นาที)';
        ws.getCell(`${pmCol}5`).font = { bold: true };
        ws.getCell(`${pmCol}5`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${pmCol}5`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell(`${pmCol}5`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวม - หลังรวมงาน PM = คอลัมน์ที่ 58 (AZ)
        const totalCol = allColumns[58]; // AZ
        // ไม่ merge แถว 5 และ 6 เพื่อให้แสดงเลข 1440 ในแถว 6
        ws.getCell(`${totalCol}5`).value = 'รวม';
        ws.getCell(`${totalCol}5`).font = { bold: true };
        ws.getCell(`${totalCol}5`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalCol}5`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell(`${totalCol}5`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // เพิ่มเลข 1440 ใต้หัวตาราง "รวม" เหมือนหน้าบ้าน
        ws.getCell(`${totalCol}6`).value = '1440';
        ws.getCell(`${totalCol}6`).font = { bold: true };
        ws.getCell(`${totalCol}6`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalCol}6`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell(`${totalCol}6`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };


        // หมายเหตุ - หลังรวม = คอลัมน์ที่ 59 (BA)
        const remarksCol = allColumns[59]; // BA
        safeMergeCells(ws, `${remarksCol}4:${remarksCol}6`);
        ws.getCell(`${remarksCol}4`).value = 'หมายเหตุ';
        ws.getCell(`${remarksCol}4`).font = { bold: true };
        ws.getCell(`${remarksCol}4`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${remarksCol}4`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell(`${remarksCol}4`).border = {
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
            // สร้าง Row โดยการเข้าถึง Row object
            ws.getRow(rowIndex); // สร้าง row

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
                const TOTAL_SLOTS = 48;   // 48 ช่อง (24 ชั่วโมง x 2)

                // คำนวณ total
                const total = segs.reduce((sum, seg) => sum + seg.sum, 0);

                // ===== แถวที่ 1: G (สีเขียว) =====
                // สร้าง Row โดยการเข้าถึง Row object
                ws.getRow(rowIndex); // สร้าง row
                ws.getRow(rowIndex + 1); // สร้าง row
                ws.getRow(rowIndex + 2); // สร้าง row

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
                // สร้าง Row ก่อนเข้าถึง Cell
                ws.getRow(rowIndex);

                // เคลียร์ค่า H..Y ก่อน (24 ช่อง แทน 48 ช่อง)
                for (let idx = 0; idx < 24; idx++) {
                    const col = allColumns[TIME_START_COL + (idx * 2)];
                    const nextCol = allColumns[TIME_START_COL + (idx * 2) + 1];
                    // Merge 2 ช่องเป็น 1 ช่อง
                    try {
                        safeMergeCells(ws, `${col}${rowIndex}:${nextCol}${rowIndex}`);
                    } catch (error) {
                        console.warn(`Cannot merge ${col}${rowIndex}:${nextCol}${rowIndex}, already merged:`, error);
                    }
                    ws.getCell(`${col}${rowIndex}`).value = '';
                }

                // วางแท่งเขียว/merge ตาม segs - ใช้ข้อมูลจาก vehicle.segments (แสดงเป็น 1 ช่องต่อช่วงเวลา)
                const vehicleSegs = vehicle.segments || [];
                vehicleSegs.forEach(seg => {
                    // แปลงจาก 48 ช่อง (2 ช่องต่อชั่วโมง) เป็น 24 ช่อง (1 ช่องต่อชั่วโมง)
                    const startIdx = Math.max(0, Math.min(Math.floor(seg.start / 2), 23));
                    const endIdx = Math.max(0, Math.min(Math.floor(seg.end / 2), 23));

                    const startCol = allColumns[TIME_START_COL + (startIdx * 2)];
                    const endCol = allColumns[TIME_START_COL + (endIdx * 2) + 1];

                    // สร้าง Row ก่อนเข้าถึง Cell - ใช้วิธีที่แน่นอนกว่า
                    if (!ws.getRow(rowIndex)) {
                        ws.addRow([]);
                    }

                    const cell = ws.getCell(`${startCol}${rowIndex}`);
                    cell.value = formatMinutesToHours(seg.sum); // แสดงในรูปแบบ "X ชม. Y น."
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } }
                    };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex}:${endCol}${rowIndex}`);
                    }
                });

                // Summary columns สำหรับแถวที่ 1 (G)
                // สร้าง Row โดยการเข้าถึง Row object
                ws.getRow(rowIndex); // สร้าง row

                ws.getCell(`${otCol}${rowIndex}`).value = ''; // OT
                ws.getCell(`${repairCol}${rowIndex}`).value = total; // รวมงานซ่อม - แสดงในรูปแบบ "X ชม. Y น."
                ws.getCell(`${repairCol}${rowIndex}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00A63D' } }; // สีเขียว
                ws.getCell(`${repairCol}${rowIndex}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // ตัวหนา สีขาว
                ws.getCell(`${pmCol}${rowIndex}`).value = 0; // รวมงาน PM - แสดง 0 สำหรับแถว G (เขียว)
                ws.getCell(`${pmCol}${rowIndex}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } }; // สีเทา
                ws.getCell(`${pmCol}${rowIndex}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // ตัวหนา สีขาว
                ws.getCell(`${totalCol}${rowIndex}`).value = total; // รวม - แสดงตัวเลขธรรมดา
                ws.getCell(`${totalCol}${rowIndex}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E7EC' } }; // สี #e4e7ec
                ws.getCell(`${totalCol}${rowIndex}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา
                ws.getCell(`${remarksCol}${rowIndex}`).value = ''; // หมายเหตุ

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
                // สร้าง Row ก่อนเข้าถึง Cell
                ws.getRow(rowIndex + 1);

                const segsY = vehicle.segmentsY || [];
                for (let idx = 0; idx < 24; idx++) {
                    const col = allColumns[TIME_START_COL + (idx * 2)];
                    const nextCol = allColumns[TIME_START_COL + (idx * 2) + 1];
                    // Merge 2 ช่องเป็น 1 ช่อง
                    try {
                        safeMergeCells(ws, `${col}${rowIndex + 1}:${nextCol}${rowIndex + 1}`);
                    } catch (error) {
                        console.warn(`Cannot merge ${col}${rowIndex + 1}:${nextCol}${rowIndex + 1}, already merged:`, error);
                    }
                    ws.getCell(`${col}${rowIndex + 1}`).value = '';
                }

                // วางแท่งสีเหลือง/merge ตาม segsY - ใช้ข้อมูลจาก vehicle.segmentsY (แสดงเป็น 1 ช่องต่อช่วงเวลา)
                const vehicleSegsY = vehicle.segmentsY || [];
                vehicleSegsY.forEach(seg => {
                    // แปลงจาก 48 ช่อง (2 ช่องต่อชั่วโมง) เป็น 24 ช่อง (1 ช่องต่อชั่วโมง)
                    const startIdx = Math.max(0, Math.min(Math.floor(seg.start / 2), 23));
                    const endIdx = Math.max(0, Math.min(Math.floor(seg.end / 2), 23));

                    const startCol = allColumns[TIME_START_COL + (startIdx * 2)];
                    const endCol = allColumns[TIME_START_COL + (endIdx * 2) + 1];

                    // สร้าง Row ก่อนเข้าถึง Cell - ใช้วิธีที่แน่นอนกว่า
                    if (!ws.getRow(rowIndex + 1)) {
                        ws.addRow([]);
                    }

                    const cell = ws.getCell(`${startCol}${rowIndex + 1}`);
                    cell.value = formatMinutesToHours(seg.sum); // แสดงในรูปแบบ "X ชม. Y น."
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FF000000' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFF00' } };
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } }
                    };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex + 1}:${endCol}${rowIndex + 1}`);
                    }
                });

                // Summary columns สำหรับแถวที่ 2 (Y)
                ws.getCell(`${otCol}${rowIndex + 1}`).value = ''; // OT
                ws.getCell(`${repairCol}${rowIndex + 1}`).value = vehicle.totalY || 0; // รวมงานซ่อม - แสดงตัวเลขธรรมดา
                ws.getCell(`${repairCol}${rowIndex + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFF00' } }; // สีเหลือง
                ws.getCell(`${repairCol}${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา สีดำ
                ws.getCell(`${pmCol}${rowIndex + 1}`).value = 0; // รวมงาน PM - แสดงค่าจริง
                ws.getCell(`${pmCol}${rowIndex + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFF00' } }; // สีเหลือง
                ws.getCell(`${pmCol}${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา สีดำ
                ws.getCell(`${totalCol}${rowIndex + 1}`).value = vehicle.totalY || 0; // รวม - แสดงตัวเลขธรรมดา
                ws.getCell(`${totalCol}${rowIndex + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E7EC' } }; // สี #e4e7ec
                ws.getCell(`${totalCol}${rowIndex + 1}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา, ตัวอักษรดำ
                ws.getCell(`${remarksCol}${rowIndex + 1}`).value = ''; // หมายเหตุ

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
                // สร้าง Row ก่อนเข้าถึง Cell
                ws.getRow(rowIndex + 2);

                const segsG2 = vehicle.segmentsG2 || [];
                for (let idx = 0; idx < 24; idx++) {
                    const col = allColumns[TIME_START_COL + (idx * 2)];
                    const nextCol = allColumns[TIME_START_COL + (idx * 2) + 1];
                    // Merge 2 ช่องเป็น 1 ช่อง
                    try {
                        safeMergeCells(ws, `${col}${rowIndex + 2}:${nextCol}${rowIndex + 2}`);
                    } catch (error) {
                        console.warn(`Cannot merge ${col}${rowIndex + 2}:${nextCol}${rowIndex + 2}, already merged:`, error);
                    }
                    ws.getCell(`${col}${rowIndex + 2}`).value = '';
                }

                // วางแท่งสีเทา/merge ตาม segsG2 - ใช้ข้อมูลจาก vehicle.segmentsG2 (แสดงเป็น 1 ช่องต่อช่วงเวลา)
                const vehicleSegsG2 = vehicle.segmentsG2 || [];
                vehicleSegsG2.forEach(seg => {
                    // แปลงจาก 48 ช่อง (2 ช่องต่อชั่วโมง) เป็น 24 ช่อง (1 ช่องต่อชั่วโมง)
                    const startIdx = Math.max(0, Math.min(Math.floor(seg.start / 2), 23));
                    const endIdx = Math.max(0, Math.min(Math.floor(seg.end / 2), 23));

                    const startCol = allColumns[TIME_START_COL + (startIdx * 2)];
                    const endCol = allColumns[TIME_START_COL + (endIdx * 2) + 1];

                    // สร้าง Row ก่อนเข้าถึง Cell - ใช้วิธีที่แน่นอนกว่า
                    if (!ws.getRow(rowIndex + 2)) {
                        ws.addRow([]);
                    }

                    const cell = ws.getCell(`${startCol}${rowIndex + 2}`);
                    cell.value = formatMinutesToHours(seg.sum); // แสดงในรูปแบบ "X ชม. Y น."
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } };
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } }
                    };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex + 2}:${endCol}${rowIndex + 2}`);
                    }
                });

                // Summary columns สำหรับแถวที่ 3 (G)
                ws.getCell(`${otCol}${rowIndex + 2}`).value = ''; // OT
                ws.getCell(`${repairCol}${rowIndex + 2}`).value = 0; // รวมงานซ่อม - แสดงค่าจริง
                ws.getCell(`${repairCol}${rowIndex + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } }; // สีเทา
                ws.getCell(`${repairCol}${rowIndex + 2}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // ตัวหนา สีขาว
                ws.getCell(`${pmCol}${rowIndex + 2}`).value = vehicle.totalG2 || 0; // รวมงาน PM - แสดงตัวเลขธรรมดา
                ws.getCell(`${pmCol}${rowIndex + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } }; // สีเทา
                ws.getCell(`${pmCol}${rowIndex + 2}`).font = { bold: true, color: { argb: 'FFFFFFFF' } }; // ตัวหนา สีขาว
                ws.getCell(`${totalCol}${rowIndex + 2}`).value = vehicle.totalG2 || 0; // รวม - แสดงตัวเลขธรรมดา
                ws.getCell(`${totalCol}${rowIndex + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4E7EC' } }; // สี #e4e7ec
                ws.getCell(`${totalCol}${rowIndex + 2}`).font = { bold: true, color: { argb: 'FF000000' } }; // ตัวหนา
                ws.getCell(`${remarksCol}${rowIndex + 2}`).value = ''; // หมายเหตุ

                const summaryCols = new Set([repairCol, pmCol, totalCol]);
                // ===== สไตล์/เส้นขอบทั้ง 3 แถว =====
                for (let row = 0; row < 3; row++) {
                    const currentRow = rowIndex + row;
                    if (!ws.getRow(currentRow)) ws.addRow([]);

                    for (let col = 0; col <= 59; col++) {
                        const colLetter = allColumns[col];
                        const cell = ws.getCell(`${colLetter}${currentRow}`);
                        const isTimeCol = col >= 7 && col <= 54; // H..BC = ช่องเวลา
                        const fg = String((cell.fill as any)?.fgColor?.argb || '').toUpperCase();

                        // FONT
                        if (isTimeCol) {
                            if (fg === 'FF16A34A' || fg === 'FF808080') {
                                // เขียว/เทา -> ตัวอักษรขาว หนา
                                cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                            } else if (fg === 'FFFEFF00') {
                                // เหลือง -> ตัวอักษรดำ หนา
                                cell.font = { size: 9, bold: true, color: { argb: 'FF000000' } };
                            } else {
                                cell.font = { size: 9 };
                            }
                        } else {
                            if (colLetter === 'G') {
                                // ป้าย G/Y/G
                                if (fg === 'FFFEFF00') {
                                    cell.font = { size: 9, bold: true, color: { argb: 'FF000000' } };
                                } else {
                                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                                }
                            } else if (!summaryCols.has(colLetter)) {
                                // ห้ามทับคอลัมน์สรุป AX/AY/AZ (repairCol/pmCol/totalCol)
                                cell.font = { size: 9 };
                            }
                        }

                        // ALIGN
                        cell.alignment =
                            ['B', 'C', 'D', 'E', 'F', remarksCol].includes(colLetter)
                                ? { horizontal: 'left', vertical: 'middle' }
                                : { horizontal: 'center', vertical: 'middle' };

                        // BORDER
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

        // สร้าง Row โดยการเข้าถึง Row object
        ws.getRow(footerRow); // สร้าง footer row

        const currentDate = dayjs().format('DD/MM/BBBB');
        ws.getCell(`A${footerRow}`).value = `FM-MT-14,Rev.00, ${currentDate}`;
        ws.getCell(`A${footerRow}`).font = { size: 10 };
        ws.getCell(`A${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // Print by text - 5 columns from the end
        const printDate = dayjs().format('DD/MM/BBBB');
        const printTime = dayjs().format('HH.mm');
        const userName = userInfo?.name || 'ผู้ใช้';
        const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

        // Calculate the last column index (BA = 59)
        const lastColumnIndex = 59; // A-BA (60 columns)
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
