'use client';

import React, { useEffect, useRef } from "react";
import { formatNumThousand } from "@/utils/numberUtils";

interface VehicleData {
    id: string;
    registration: string;
    reporterName: string;
    department: string;
    part_name?: string | null;
    repairType: string;
    solution_detail?: string | null;
    timeSlots: number[]; // ข้อมูลชั่วโมง 7.00-8.00, 8.00-9.00, etc.
    segments?: { start: number; end: number; sum: number }[]; // segments สำหรับการแสดงผลแบบต่อเนื่อง
    total: number;
    remarks: string;
    // เพิ่มข้อมูลสำหรับ Y และ G2
    segmentsY?: { start: number; end: number; sum: number }[];
    segmentsG2?: { start: number; end: number; sum: number }[];
    totalY?: number;
    totalY_PM?: number; // รวมงาน PM (นาที) สำหรับแถว Y
    totalG2?: number;
    // เพิ่มข้อมูล staff assignment สำหรับ tooltip
    staffData?: any;
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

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
    [key: string]: any; // For other fields
}

interface ServiceReqAssignSuspend {
    ID: number;
    serviceReqAssign_id: string;
    suspend_StartDate: string;
    suspend_EndDate: string;
    suspend_remark: string;
    create_by: number;
    approve_status: number;
    approve_reason: string;
    approve_by: number;
    isChannel: any;
    suspend_remark_id: number;
    suspend_minutes: number;
    suspend_hours: number;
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
    serviceReq_assignSuspend?: ServiceReqAssignSuspend[];
    service_assign_task?: Array<{
        running_no: number;
        serviceReq_assignTask_id: string;
        serviceReq_assign: string;
        working_date: string;
        times_start: string;
        times_end: string;
        total_times: number;
        descriptions: string;
        remark: string;
        create_date: string;
        create_by: number;
        update_date: string | null;
        update_by: number | null;
        serviceReq_id: string;
        isChannel: any;
        image_name: string | null;
    }>;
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

interface DataTableDailyMaintenanceRepairProps {
    data?: SectionData[];
    apiData?: RepairType[]; // ข้อมูลจาก API
    date?: string; // format: "2025-02-01"
    loading?: boolean;
    onHasDataChange?: (has: boolean) => void;
    timeSlotMode?: '30-slots' | '2-slots'; // 30 ช่อง (2 นาทีต่อช่อง) หรือ 2 ช่อง (30 นาทีต่อช่อง)
}

const DataTableDailyMaintenanceRepair: React.FC<DataTableDailyMaintenanceRepairProps> = ({ data, apiData, date, loading, onHasDataChange, timeSlotMode = '2-slots' }) => {
    const tableRef = useRef<HTMLDivElement>(null);
    // ฟังก์ชันแปลงข้อมูลจาก API เป็นรูปแบบที่ตารางต้องการ

    const DAY_START_MIN = 0 * 60;   // 00:00 (เริ่มต้นวัน)
    const DAY_END_MIN = 24 * 60;  // 24:00 (สิ้นสุดวัน)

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

    const transformApiDataToTableData = (apiData: RepairType[], filterDate?: string): SectionData[] => {
        if (!apiData || !Array.isArray(apiData)) {
            return [];
        }

        const DAY_START_MIN = 0 * 60;   // 00:00 (เริ่มต้นวัน)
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
                        const timeSlotsG = new Array(24).fill(0);      // G (เขียว) - total_hours (24 ชม. x 1)
                        const timeSlotsY = new Array(24).fill(0);       // Y (เหลือง) - suspend_hours + suspend_hours_5
                        const timeSlotsG2 = new Array(24).fill(0);     // G (เทา) - total_hours_5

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
                                        // ตรวจสอบ serviceType_id = 2 (งานซ่อม) และ work_time_total > 0
                                        if (assignment.serviceType_id === 2 && assignment.work_time_total > 0) {
                                            // ใช้ assigned_date จริงแทน time_slot
                                            const assignedDate = new Date(assignment.assigned_date);
                                            const assignedTimeMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                            const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 60);

                                            // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                            const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                            const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                            const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 60);

                                            // หาช่วงเวลารวม
                                            minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                            maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                        }
                                    }

                                    // แสดงช่วงเวลารวม
                                    const startIndex = Math.max(0, Math.min(minStartSlot, 23));
                                    const endIndex = Math.max(startIndex, Math.min(maxEndSlot, 23));

                                    // ถ้า assigned_date อยู่นอกช่วงเวลาที่แสดง (slot > 23) ให้แสดงในช่องสุดท้าย
                                    if (minStartSlot > 23) {
                                        timeSlotsG[23] = staffTotalHours;
                                    } else {
                                        for (let i = startIndex; i <= endIndex; i++) {
                                            timeSlotsG[i] = staffTotalHours;
                                        }
                                    }
                                } else if (assignedDateOnly === filterDateStr && finishDateOnly !== filterDateStr) {
                                    // กรณีที่ 2: วันเริ่ม = วันที่ฟิวเตอร์ แต่ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                    // เริ่มจากเวลาจริงของ assigned_date แล้วลากไปจนสุดวัน
                                    for (const assignment of staff.service_assign_list) {
                                        if (assignment.serviceType_id !== 2 || !assignment.assigned_date) continue;
                                        const a = new Date(assignment.assigned_date);
                                        const startMinutes = a.getHours() * 60 + a.getMinutes();
                                        const slotIndex = Math.floor((startMinutes - DAY_START_MIN) / 60);

                                        // คำนวณเวลาที่เหลือในวันนั้น
                                        const remainingMinutes = (24 * 60) - startMinutes;
                                        const actualMinutes = Math.min(toNum(assignment.work_time_total ?? staffTotalHours), remainingMinutes);

                                        const startIndex = Math.max(0, Math.min(slotIndex, 23));
                                        for (let i = startIndex; i < 24; i++) {
                                            timeSlotsG[i] = actualMinutes;
                                        }
                                    }
                                } else if (assignedDateOnly !== filterDateStr && finishDateOnly === filterDateStr) {
                                    // กรณีที่ 3: วันเริ่ม ≠ วันที่ฟิวเตอร์ แต่ วันสิ้นสุด = วันที่ฟิวเตอร์
                                    // แสดงตั้งแต่ 00:00 จนถึงเวลา finish_date จริงของวันนั้น
                                    for (const assignment of staff.service_assign_list) {
                                        if (assignment.serviceType_id !== 2 || !assignment.finish_date) continue;
                                        const f = new Date(assignment.finish_date);
                                        const endMinutes = f.getHours() * 60 + f.getMinutes();
                                        const slotIndex = Math.floor((endMinutes - DAY_START_MIN) / 60);
                                        for (let i = 0; i <= Math.min(slotIndex, 23); i++) {
                                            timeSlotsG[i] = staffTotalHours;
                                        }
                                    }
                                } else if (assignedDateOnly !== filterDateStr && finishDateOnly !== filterDateStr) {
                                    // กรณีวันกลาง: แสดงเต็มวัน 24 ชั่วโมง
                                    for (let i = 0; i < 24; i++) {
                                        timeSlotsG[i] = staffTotalHours;
                                    }
                                } else {
                                    // กรณีอื่นๆ ใช้ logic เดิม
                                    for (const assignment of staff.service_assign_list) {
                                        const timeSlot = assignment.time_slot;
                                        const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                        const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 60);

                                        if (slotIndex >= 0 && slotIndex < 24 && timeSlotMinutes >= DAY_START_MIN && timeSlotMinutes <= DAY_END_MIN) {
                                            timeSlotsG[slotIndex] = staffTotalHours;
                                        } else {
                                            timeSlotsG[23] = staffTotalHours;
                                        }
                                    }
                                }
                            } else {
                                // ถ้าไม่มี service_assign_list ให้กระจายในช่องแรก
                                timeSlotsG[0] = staffTotalHours;
                            }
                        }

                        if (staffSuspendHours > 0) {
                            // ตรวจสอบข้อมูล suspend จาก serviceReq_assignSuspend
                            if (staff.serviceReq_assignSuspend && Array.isArray(staff.serviceReq_assignSuspend) && staff.serviceReq_assignSuspend.length > 0) {
                                // ใช้ข้อมูลจาก serviceReq_assignSuspend แทน
                                const filterDateStr = filterDate ? new Date(filterDate).toISOString().split('T')[0] : null;

                                staff.serviceReq_assignSuspend.forEach(suspendItem => {
                                    const suspendStartDate = new Date(suspendItem.suspend_StartDate);
                                    const suspendEndDate = new Date(suspendItem.suspend_EndDate);

                                    const suspendStartDateOnly = suspendStartDate.toISOString().split('T')[0];
                                    const suspendEndDateOnly = suspendEndDate.toISOString().split('T')[0];

                                    // Debug: แสดงข้อมูล suspend
                                    console.log('Suspend Debug:', {
                                        filterDate: filterDateStr,
                                        suspendStart: suspendStartDateOnly,
                                        suspendEnd: suspendEndDateOnly,
                                        startTime: suspendStartDate.toTimeString(),
                                        endTime: suspendEndDate.toTimeString()
                                    });

                                    // ตรวจสอบว่า suspend อยู่ในวันที่ฟิวเตอร์หรือไม่
                                    if (suspendStartDateOnly === filterDateStr || suspendEndDateOnly === filterDateStr ||
                                        (filterDateStr && suspendStartDateOnly <= filterDateStr && suspendEndDateOnly >= filterDateStr)) {

                                        // คำนวณช่วงเวลาที่แสดงในวันที่ฟิวเตอร์
                                        let startTimeMinutes, endTimeMinutes;

                                        if (suspendStartDateOnly === filterDateStr && suspendEndDateOnly === filterDateStr) {
                                            // กรณีที่ 1: suspend อยู่ในวันเดียวกัน
                                            startTimeMinutes = suspendStartDate.getHours() * 60 + suspendStartDate.getMinutes();
                                            endTimeMinutes = suspendEndDate.getHours() * 60 + suspendEndDate.getMinutes();
                                        } else if (suspendStartDateOnly === filterDateStr) {
                                            // กรณีที่ 2: เริ่มในวันที่ฟิวเตอร์ แต่สิ้นสุดในวันถัดไป
                                            startTimeMinutes = suspendStartDate.getHours() * 60 + suspendStartDate.getMinutes();
                                            endTimeMinutes = DAY_END_MIN; // สิ้นสุดที่ 24:00
                                        } else if (suspendEndDateOnly === filterDateStr) {
                                            // กรณีที่ 3: เริ่มก่อนวันที่ฟิวเตอร์ แต่สิ้นสุดในวันที่ฟิวเตอร์
                                            startTimeMinutes = DAY_START_MIN; // เริ่มที่ 07:00
                                            endTimeMinutes = suspendEndDate.getHours() * 60 + suspendEndDate.getMinutes();
                                        } else {
                                            // กรณีที่ 4: suspend ครอบคลุมวันที่ฟิวเตอร์ (วันเต็ม)
                                            startTimeMinutes = DAY_START_MIN;
                                            endTimeMinutes = DAY_END_MIN;
                                        }

                                        // คำนวณ slot indices (ปรับให้ตรงกับโครงสร้างตาราง)
                                        const startSlotIndex = Math.floor((startTimeMinutes - DAY_START_MIN) / 60);
                                        const endSlotIndex = Math.ceil((endTimeMinutes - DAY_START_MIN) / 60);

                                        // Debug: แสดงการคำนวณ slot
                                        console.log('Slot Calculation:', {
                                            startTimeMinutes,
                                            endTimeMinutes,
                                            startSlotIndex,
                                            endSlotIndex,
                                            DAY_START_MIN,
                                            DAY_END_MIN
                                        });

                                        // แสดงใน timeSlotsY - ตรวจสอบขอบเขตให้ถูกต้อง
                                        const actualStartIndex = Math.max(0, Math.min(startSlotIndex, 23));
                                        const actualEndIndex = Math.max(actualStartIndex, Math.min(endSlotIndex - 1, 23));

                                        console.log('Actual Indices:', {
                                            actualStartIndex,
                                            actualEndIndex
                                        });

                                        // ตรวจสอบว่าช่วงเวลาอยู่ในช่วงที่แสดง (00:00-24:00)
                                        if (actualStartIndex >= 0 && actualStartIndex < 24 && actualEndIndex >= 0 && actualEndIndex < 24) {
                                            for (let i = actualStartIndex; i <= actualEndIndex; i++) {
                                                timeSlotsY[i] = Math.min(staffSuspendHours, 1440);
                                            }
                                        } else {
                                            // ถ้าอยู่นอกช่วงเวลาที่แสดง ให้แสดงในช่องสุดท้าย
                                            timeSlotsY[23] = Math.min(staffSuspendHours, 1440);
                                        }
                                    }
                                });
                            } else if (staff.service_assign_list && Array.isArray(staff.service_assign_list) && staff.service_assign_list.length > 0) {
                                // Fallback: ใช้ logic เดิมถ้าไม่มี serviceReq_assignSuspend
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
                                            const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 60);

                                            // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                            const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                            const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                            const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 60);

                                            // หาช่วงเวลารวม
                                            minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                            maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                        }
                                        // ตรวจสอบ serviceType_id = 5 (งาน PM) และ work_time_suspend > 0
                                        if (assignment.serviceType_id === 5 && assignment.work_time_suspend > 0) {
                                            // ใช้ assigned_date จริงแทน time_slot
                                            const assignedDate = new Date(assignment.assigned_date);
                                            const assignedTimeMinutes = assignedDate.getHours() * 60 + assignedDate.getMinutes();
                                            const startSlotIndex = Math.floor((assignedTimeMinutes - DAY_START_MIN) / 60);

                                            // คำนวณเวลาสิ้นสุดจาก finish_date จริง
                                            const finishDate = assignment.finish_date ? new Date(assignment.finish_date) : null;
                                            const finishTimeMinutes = finishDate ? finishDate.getHours() * 60 + finishDate.getMinutes() : DAY_END_MIN;
                                            const endSlotIndex = Math.floor((finishTimeMinutes - DAY_START_MIN) / 60);

                                            // หาช่วงเวลารวม
                                            minStartSlot = Math.min(minStartSlot, startSlotIndex);
                                            maxEndSlot = Math.max(maxEndSlot, endSlotIndex);
                                        }
                                    }

                                    // แสดงช่วงเวลารวม
                                    const startIndex = Math.max(0, Math.min(minStartSlot, 23));
                                    const endIndex = Math.max(startIndex, Math.min(maxEndSlot, 23));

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
                                        const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 60);

                                        // คำนวณเวลาที่เหลือในวันนั้น
                                        const startHour = new Date(assignedDate!).getHours();
                                        const startMin = new Date(assignedDate!).getMinutes();
                                        const remainingMinutes = (24 * 60) - (startHour * 60 + startMin);
                                        const actualMinutes = Math.min(staffSuspendHours, remainingMinutes);

                                        // เริ่มจาก time_slot แล้วลากไปจนสุด
                                        const startIndex = Math.max(0, Math.min(slotIndex, 23));
                                        for (let i = startIndex; i < 24; i++) {
                                            timeSlotsY[i] = actualMinutes;
                                        }
                                    }
                                } else if (assignedDateOnly !== filterDateStr && finishDateOnly === filterDateStr) {
                                    // กรณีที่ 3: วันเริ่ม ≠ วันที่ฟิวเตอร์ แต่ วันสิ้นสุด = วันที่ฟิวเตอร์
                                    // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                    for (const assignment of staff.service_assign_list) {
                                        const timeSlot = assignment.time_slot;
                                        const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                        const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 60);

                                        // คำนวณเวลาจาก 00:00 ถึง finish_date
                                        const endHour = new Date(finishDate!).getHours();
                                        const endMin = new Date(finishDate!).getMinutes();
                                        const calculatedMinutes = endHour * 60 + endMin;
                                        const actualMinutes = Math.min(staffSuspendHours, calculatedMinutes);

                                        // แสดงตั้งแต่ช่องแรกจนถึงเวลาสิ้นสุด
                                        for (let i = 0; i <= Math.min(slotIndex, 23); i++) {
                                            timeSlotsY[i] = actualMinutes;
                                        }
                                    }
                                } else if (assignedDateOnly !== filterDateStr && finishDateOnly !== filterDateStr) {
                                    // กรณีที่ 4: วันเริ่ม ≠ วันที่ฟิวเตอร์ และ วันสิ้นสุด ≠ วันที่ฟิวเตอร์
                                    // เริ่มจาก time_slot แล้วลากไปจนสุด
                                    for (const assignment of staff.service_assign_list) {
                                        const timeSlot = assignment.time_slot;
                                        const timeSlotMinutes = parseTimeSlotToMinutes(timeSlot);
                                        const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 60);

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
                                        const slotIndex = Math.floor((timeSlotMinutes - DAY_START_MIN) / 60);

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
                            // วาดจากรายการ PM (serviceType_id = 5) โดยคำนวณ overlap กับวันฟิลเตอร์โดยตรง ไม่อิงรายการตัวแรก
                            if (staff.service_assign_list && Array.isArray(staff.service_assign_list)) {
                                const dayStart = filterDate ? new Date(filterDate) : null;
                                if (dayStart) {
                                    dayStart.setHours(0, 0, 0, 0);
                                    const dayEnd = new Date(dayStart);
                                    dayEnd.setDate(dayEnd.getDate() + 1);

                                    for (const assignment of staff.service_assign_list) {
                                        if (assignment.serviceType_id !== 5 || !assignment.assigned_date || !assignment.finish_date) continue;
                                        const a = new Date(assignment.assigned_date);
                                        const f = new Date(assignment.finish_date);
                                        const overlapStart = a > dayStart ? a : dayStart;
                                        const overlapEnd = f < dayEnd ? f : dayEnd;
                                        if (overlapEnd <= overlapStart) continue;

                                        // นาทีตั้งแต่ต้นวันฟิลเตอร์ เพื่อจัด index ให้ถูกต้องแม้ overlapEnd อยู่เท่ากับ dayEnd (24:00)
                                        const startDeltaMin = Math.max(0, Math.min(1440, Math.floor((overlapStart.getTime() - dayStart.getTime()) / 60000)));
                                        const endDeltaMin = Math.max(0, Math.min(1440, Math.floor((overlapEnd.getTime() - dayStart.getTime()) / 60000)));

                                        const startIdx = Math.max(0, Math.floor((startDeltaMin - DAY_START_MIN) / 60));
                                        const endIdx = Math.max(startIdx, Math.min(23, Math.ceil((endDeltaMin - DAY_START_MIN) / 60) - 1));
                                        for (let i = startIdx; i <= endIdx; i++) {
                                            timeSlotsG2[i] = Math.min(staffTotalHours5, 1440); // เพียงให้มีค่าสร้าง segment
                                        }
                                    }
                                }
                            }
                        }


                        // Get solution_detail from the first assignment if available
                        const firstAssignment = staff.service_assign_list && staff.service_assign_list.length > 0
                            ? staff.service_assign_list[0]
                            : null;

                        // สร้าง segments สำหรับแต่ละแถว (ใช้ข้อมูลจาก staff โดยตรง)
                        const segsG = buildSegments(timeSlotsG, 60, true); // G (เขียว) - total_hours
                        const segsY = buildSegments(timeSlotsY, 60, true); // Y (เหลือง) - suspend_hours + suspend_hours_5
                        const segsG2 = buildSegments(timeSlotsG2, 60, true); // G (เทา) - total_hours_5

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

                        // คำนวณเวลาของ PM (G2) เฉพาะในวันฟิลเตอร์ (จำกัดไม่เกิน 1440 นาที)
                        let dayMinutesG2 = 0;
                        if (filterDateObj && staff.service_assign_list && Array.isArray(staff.service_assign_list)) {
                            const startOfDay = new Date(filterDateObj);
                            startOfDay.setHours(0, 0, 0, 0);
                            const endOfDay = new Date(startOfDay);
                            endOfDay.setDate(endOfDay.getDate() + 1);

                            for (const assignment of staff.service_assign_list) {
                                if (assignment.serviceType_id === 5 && assignment.assigned_date && assignment.finish_date) {
                                    const a = new Date(assignment.assigned_date);
                                    const f = new Date(assignment.finish_date);
                                    const overlapStart = a > startOfDay ? a : startOfDay;
                                    const overlapEnd = f < endOfDay ? f : endOfDay;
                                    const minutes = Math.max(0, Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / 60000));
                                    dayMinutesG2 += minutes;
                                }
                            }
                            dayMinutesG2 = Math.min(dayMinutesG2, 24 * 60);
                        } else {
                            dayMinutesG2 = Math.min(staffTotalHours5, 24 * 60);
                        }

                        // คำนวณเวลาของ Yellow (Suspend) ตามช่วง suspend ในวันฟิลเตอร์
                        let dayMinutesY = 0;            // รวมทั้งหมด ใช้สำหรับวาดพื้นหลัง
                        let dayMinutesYRepair = 0;       // แยกประเภทงานซ่อม (serviceType=2)
                        let dayMinutesYPM = 0;           // แยกประเภทงาน PM (serviceType=5)
                        if (filterDateObj && staff.serviceReq_assignSuspend && Array.isArray(staff.serviceReq_assignSuspend)) {
                            const startOfDayY = new Date(filterDateObj);
                            startOfDayY.setHours(0, 0, 0, 0);
                            const endOfDayY = new Date(startOfDayY);
                            endOfDayY.setDate(endOfDayY.getDate() + 1);

                            // สร้าง map จาก serviceReqAssign_id -> serviceType_id ของ assignment
                            const assignIdToType = new Map<string, number>();
                            if (Array.isArray(staff.service_assign_list)) {
                                for (const a of staff.service_assign_list) {
                                    const key = (a as any).serviceReqAssign_id || (a as any).serviceReq_assign;
                                    if (key) assignIdToType.set(String(key), Number((a as any).serviceType_id));
                                }
                            }

                            // เก็บช่วงเวลาซ้อนสำหรับซ่อม/PM แล้ว merge ไม่ให้ซ้ำซ้อน
                            const repairIntervals: Array<{ start: number; end: number }> = [];
                            const pmIntervals: Array<{ start: number; end: number }> = [];

                            for (const s of staff.serviceReq_assignSuspend) {
                                const sStart = new Date(s.suspend_StartDate);
                                const sEnd = new Date(s.suspend_EndDate);
                                const overlapStart = sStart > startOfDayY ? sStart : startOfDayY;
                                const overlapEnd = sEnd < endOfDayY ? sEnd : endOfDayY;
                                if (overlapEnd <= overlapStart) continue;

                                const type = assignIdToType.get(String((s as any).serviceReqAssign_id));
                                const startMin = Math.max(0, Math.min(1440, Math.floor((overlapStart.getTime() - startOfDayY.getTime()) / 60000)));
                                const endMin = Math.max(0, Math.min(1440, Math.floor((overlapEnd.getTime() - startOfDayY.getTime()) / 60000)));

                                if (type === 5) {
                                    pmIntervals.push({ start: startMin, end: endMin });
                                } else {
                                    repairIntervals.push({ start: startMin, end: endMin });
                                }
                            }

                            function mergedMinutes(intervals: Array<{ start: number; end: number }>): number {
                                if (intervals.length === 0) return 0;
                                const sorted = intervals.sort((a, b) => a.start - b.start);
                                let total = 0;
                                let curStart = sorted[0].start;
                                let curEnd = sorted[0].end;
                                for (let i = 1; i < sorted.length; i++) {
                                    const iv = sorted[i];
                                    if (iv.start <= curEnd) {
                                        curEnd = Math.max(curEnd, iv.end);
                                    } else {
                                        total += curEnd - curStart;
                                        curStart = iv.start;
                                        curEnd = iv.end;
                                    }
                                }
                                total += curEnd - curStart;
                                return Math.max(0, Math.min(total, 1440));
                            }

                            dayMinutesYRepair = mergedMinutes(repairIntervals);
                            dayMinutesYPM = mergedMinutes(pmIntervals);
                            // รวมทั้งหมดสำหรับแถบพื้นหลัง (union ของสองชุด)
                            dayMinutesY = mergedMinutes([...repairIntervals, ...pmIntervals]);
                        } else if (staffSuspendHours > 0) {
                            // ไม่มีข้อมูล suspend รายการ แต่มีชั่วโมงรวม -> จำกัดไม่เกินทั้งวัน
                            dayMinutesY = Math.min(staffSuspendHours, 24 * 60);
                            dayMinutesYRepair = dayMinutesY;
                            dayMinutesYPM = Math.min((staff as any).suspend_hours_5 || 0, 24 * 60);
                        }

                        // แก้ไข segments สำหรับ Y ให้ใช้เวลาตามวันที่จริงของตัวเอง (จาก suspend overlap)
                        if (staffSuspendHours > 0 && segsY.length > 0) {
                            segsY.forEach(seg => {
                                seg.sum = dayMinutesY;
                            });
                        }

                        if (staffTotalHours5 > 0 && segsG2.length > 0) {
                            // ใช้เวลาของวันนั้นจริงสำหรับ PM (G2)
                            segsG2.forEach(seg => {
                                seg.sum = dayMinutesG2;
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

                        // คอลัมน์รวมของแถว Y ต่อวัน:
                        //  - รวมงานซ่อม (นาที) = นาทีซ้อนทับของ suspend ประเภทซ่อม (serviceType_id=2) ในวันนั้น, ไม่เกิน 1440
                        //  - รวมงาน PM (นาที)  = นาทีซ้อนทับของ suspend ประเภท PM (serviceType_id=5) ในวันนั้น, ไม่เกิน 1440
                        let totalY = Math.min(dayMinutesYRepair, 24 * 60);
                        let totalY_PM = Math.min(dayMinutesYPM, 24 * 60);

                        // คำนวณ totalG2 ของวันนั้น (จำกัดไม่เกิน 1440 นาที)
                        let totalG2 = 0;
                        if (staffTotalHours5 > 0) {
                            totalG2 = dayMinutesG2;
                        }

                        // ใช้ service_assign_task.descriptions แทน solution_detail
                        let solutionDetail = '';
                        if (staff.service_assign_task && Array.isArray(staff.service_assign_task) && staff.service_assign_task.length > 0) {
                            // ใช้ descriptions จาก service_assign_task และขั้นด้วย /
                            solutionDetail = staff.service_assign_task
                                .map((task: any) => task.descriptions || '')
                                .filter((desc: string) => desc.trim() !== '')
                                .join(' / ');
                        } else {
                            // Fallback: ใช้ solution_detail จาก service_assign_list
                            solutionDetail = firstAssignment?.solution_detail || '';
                        }

                        vehicles.push({
                            id: equipment.Description || '',
                            registration: equipment.xVehicleID_c || '',
                            reporterName: staff.staff_name || '',
                            department: firstAssignment?.part_name || '',
                            repairType: solutionDetail,
                            solution_detail: solutionDetail,
                            timeSlots: timeSlotsG, // ใช้ timeSlotsG เป็นหลัก
                            segments: segsG, // ใช้ segsG เป็นหลัก
                            total: totalG, // ใช้ totalG เป็นหลัก
                            remarks: `จำนวน ${staff.count} ครั้ง | ${staff.total_hours.toFixed(2)} ชั่วโมง`,
                            // เพิ่มข้อมูลสำหรับ Y และ G2
                            segmentsY: segsY,
                            segmentsG2: segsG2,
                            totalY: totalY,
                            totalY_PM: totalY_PM,
                            totalG2: totalG2,
                            // เพิ่มข้อมูล staff assignment สำหรับ tooltip
                            staffData: staff,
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

    // helper: แปลงวันที่เป็นรูปแบบไทย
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

    const dateLabel = formatThaiDate(date);

    // ==== Demo data (fallback เมื่อไม่มี data) ====
    const demoData: SectionData[] = [
        {
            title: "ยานพาหนะ ยานยนต์ (รถบริการและรถบรรทุก) : EQ08 | รถบรรทุกน้ำ",
            vehicles: [
                {
                    id: "A5-6: รถบรรทุกน้ำ",
                    registration: "81-7244 นศ",
                    reporterName: "นายภูมิใจ ดำเนิน",
                    department: "โลจิสติก",
                    repairType: "ปะยาง",
                    // 7–17 น. -> ทำเป็นช่วงติดกันหลายช่วง (จะแสดงแท่งเขียวพร้อมตัวเลขรวมบนช่องแรกของช่วง)
                    timeSlots: [0, 0, 30, 0, 0, 0, 0, 0, 60, 0],
                    total: 90,
                    remarks: "",
                },
                {
                    id: "A5-7: รถบรรทุกน้ำ",
                    registration: "81-7645 นศ",
                    reporterName: "นายเสรีภาพ ดำโรง",
                    department: "เครื่องกล",
                    repairType: "เปลี่ยนน้ำมันเครื่อง",
                    timeSlots: [0, 0, 0, 0, 0, 30, 120, 60, 0, 0], // ช่วงยาว 30+120+60
                    total: 210,
                    remarks: "",
                },
            ],
        },
        {
            title: "ยานพาหนะ ยานยนต์ (รถบริการและรถบรรทุก) : EQ23 | ยกของ",
            vehicles: [
                {
                    id: "A5-8: ยกของ",
                    registration: "82-3973",
                    reporterName: "นายจักร บดเดส",
                    department: "ซ่อมหลัง",
                    repairType: "เปลี่ยนอะไหล่",
                    timeSlots: [0, 0, 0, 120, 240, 0, 0, 0, 0, 0], // แท่งยาว 120 + 240
                    total: 360,
                    remarks: "",
                },
                {
                    id: "A5-9: ยกของ",
                    registration: "82-3972 นศ",
                    reporterName: "นายอุปถัมภ์ ดำเนิน",
                    department: "โลจิสติก",
                    repairType: "ปะยาง",
                    timeSlots: [0, 30, 0, 0, 0, 0, 60, 30, 0, 0],
                    total: 120,
                    remarks: "",
                },
                {
                    id: "A5-10: ยกของ",
                    registration: "82-3974",
                    reporterName: "นายสิทธิ์ ดำท่วม",
                    department: "เครื่องกล",
                    repairType: "ตรวจเช็ก",
                    timeSlots: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    total: 0,
                    remarks: "",
                },
            ],
        },
    ];

    // ใช้ข้อมูลจาก API หรือ data ที่ส่งมา หรือ demo data
    const transformedApiData = apiData && apiData.length > 0
        ? transformApiDataToTableData(apiData, date)
        : [];

    // ถ้ามี apiData ให้สร้างข้อมูลตามโครงสร้างจริง
    const simpleApiData = apiData && apiData.length > 0 ? apiData.flatMap((repairType, repairIndex) => {
        if (!repairType.equip_types || !Array.isArray(repairType.equip_types)) {
            return [];
        }

        return repairType.equip_types
            .filter(equipType => {
                // ตรวจสอบว่ามี equipments และมี service_assign_list อย่างน้อย 1 ตัวที่มีข้อมูล
                if (!equipType.equipments || !Array.isArray(equipType.equipments) || equipType.equipments.length === 0) {
                    return false;
                }

                // ตรวจสอบว่ามี service_assign_list ใน equipments อย่างน้อย 1 ตัวที่มีข้อมูลใน total_hours, total_hours_5, suspend_hours, หรือ suspend_hours_5
                return equipType.equipments.some(equipment =>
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
            })
            .map((equipType, equipIndex) => {
                const title = `${repairType.type_name || ''} : ${equipType.equipType_code || ''} | ${equipType.equipType_name || ''}`;

                // สร้าง vehicles จาก equipments และ service_assign_list
                const vehicles = equipType.equipments.flatMap((equipment, equipIdx) => {
                    // ถ้าไม่มี service_assign_list หรือไม่มีข้อมูล ไม่ต้องแสดง
                    if (!equipment.service_assign_list || !Array.isArray(equipment.service_assign_list) || equipment.service_assign_list.length === 0) {
                        return []; // ไม่แสดง equipment ที่ไม่มี service_assign_list
                    }

                    // ตรวจสอบว่ามี staff ที่มีข้อมูลใน total_hours, total_hours_5, suspend_hours, หรือ suspend_hours_5
                    const validStaffAssignments = equipment.service_assign_list.filter(staff =>
                        (staff.total_hours > 0) ||
                        (staff.total_hours_5 > 0) ||
                        (staff.suspend_hours > 0) ||
                        (staff.suspend_hours_5 > 0)
                    );
                    if (validStaffAssignments.length === 0) {
                        return []; // ไม่แสดง equipment ที่ไม่มีข้อมูล
                    }

                    // สร้างแถวสำหรับแต่ละ staff
                    return validStaffAssignments.map(staff => {
                        // Get solution_detail from the first assignment if available
                        const firstAssignment = staff.service_assign_list && staff.service_assign_list.length > 0
                            ? staff.service_assign_list[0]
                            : null;

                        // ใช้ service_assign_task.descriptions แทน solution_detail
                        let solutionDetail = '';
                        if (staff.service_assign_task && Array.isArray(staff.service_assign_task) && staff.service_assign_task.length > 0) {
                            // ใช้ descriptions จาก service_assign_task และขั้นด้วย /
                            solutionDetail = staff.service_assign_task
                                .map((task: any) => task.descriptions || '')
                                .filter((desc: string) => desc.trim() !== '')
                                .join(' / ');
                        } else {
                            // Fallback: ใช้ solution_detail จาก service_assign_list
                            solutionDetail = firstAssignment?.solution_detail || '';
                        }

                        return {
                            id: equipment.Description || '', // No. มาจาก Description
                            registration: equipment.xVehicleID_c || '', // ทะเบียนรถ/ทะเบียนเครื่องจักร มาจาก xVehicleID_c
                            reporterName: staff.staff_name || '', // ชื่อพนักงาน
                            department: firstAssignment?.part_name || '', // แผนก/ฝ่าย มาจาก part_name
                            repairType: solutionDetail, // แสดงลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติจาก service_assign_task.descriptions
                            solution_detail: solutionDetail,
                            timeSlots: new Array(48).fill(0),
                            segments: [],
                            total: 0,
                            remarks: `จำนวน ${staff.count} ครั้ง | ${staff.total_hours.toFixed(2)} ชั่วโมง`, // แสดงจำนวนครั้งและชั่วโมงใน remarks
                            // เพิ่มข้อมูลสำหรับ Y และ G2
                            segmentsY: [],
                            segmentsG2: [],
                            totalY: 0,
                            totalG2: 0,
                        };
                    });
                });

                return {
                    title: title,
                    vehicles: vehicles
                };
            });
    }) : [];

    // ใช้เฉพาะข้อมูลจาก API เท่านั้น ถ้าไม่มีให้แสดง "ไม่พบข้อมูล"
    const viewData = transformedApiData.length ? transformedApiData : simpleApiData;

    // คำนวณจำนวนช่องเวลาและขนาดช่องตามโหมด
    const getTimeSlotConfig = () => {
        const hourCount = 24; // 00:00–23:00 (24 ชั่วโมง: 00.00-01.00, 01.00-02.00, ..., 22.00-23.00)

        if (timeSlotMode === '30-slots') {
            return {
                slotsPerHour: 30,            // 30 ช่อง/ชั่วโมง
                minutesPerSlot: 2,           // 2 นาที/ช่อง
                totalSlots: hourCount * 30,  // 24 ชม. x 30 = 720 ช่อง
                slotWidth: 18,
                timeLabels: Array.from({ length: hourCount }, (_, h) =>
                    Array.from({ length: 30 }, (_, s) => {
                        const totalMinutes = h * 60 + s * 2; // เริ่มจาก 00:00
                        const startHour = Math.floor(totalMinutes / 60);
                        const startMin = totalMinutes % 60;
                        const endMin = startMin + 2;
                        const endHour = endMin >= 60 ? startHour + 1 : startHour;
                        const finalEndMin = endMin >= 60 ? endMin - 60 : endMin;

                        // จัดการกรณี 24:00 ให้แสดงเป็น 00:00
                        const displayStartHour = startHour >= 24 ? startHour - 24 : startHour;
                        const displayEndHour = endHour >= 24 ? endHour - 24 : endHour;

                        return `${displayStartHour.toString().padStart(2, '0')}.${startMin
                            .toString()
                            .padStart(2, '0')}-${displayEndHour.toString().padStart(2, '0')}.${finalEndMin
                                .toString()
                                .padStart(2, '0')}`;
                    })
                ).flat()
            };
        } else {
            return {
                slotsPerHour: 1,              // 1 ช่อง/ชั่วโมง (60 นาที/ช่อง)
                minutesPerSlot: 60,           // 60 นาที/ช่อง
                totalSlots: hourCount * 1,    // 24 ชม. x 1 = 24 ช่อง
                slotWidth: 48,
                timeLabels: Array.from({ length: hourCount }, (_, h) => [
                    `${h.toString().padStart(2, '0')}.00-${((h + 1) % 24).toString().padStart(2, '0')}.00`
                ]).flat(),
                hourLabels: Array.from({ length: hourCount }, (_, h) => {
                    const hour = h;
                    return `${hour.toString().padStart(2, '0')}.00`; // 00.00, 01.00, ..., 23.00
                })
            };
        }
    };
    const timeConfig = getTimeSlotConfig();
    const TIME_W = timeConfig.slotWidth;
    const SLOT_MIN = timeConfig.minutesPerSlot;
    const TOTAL_SLOTS = timeConfig.totalSlots;
    const SLOTS_PER_HOUR = timeConfig.slotsPerHour;

    const SUM_BY_MINUTES = false;

    function toNum(v: unknown): number {
        if (v == null) return 0;
        const n = typeof v === 'string' ? Number(v) : (v as number);
        return Number.isFinite(n) ? n : 0;
    }

    // ฟังก์ชันแปลงนาทีเป็นรูปแบบ "X ชม. Y น."
    function formatMinutesToHours(minutes: number): string {
        if (minutes <= 0) return '';
        if (minutes < 60) return `${minutes} น.`;

        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;

        if (remainingMinutes === 0) {
            return `${hours} ชม.`;
        } else {
            return `${hours} ชม. ${remainingMinutes} น.`;
        }
    }

    // แสดงผลรวม: ถ้าไม่มีค่าให้เป็น '0'
    function formatTotalDisplay(minutes: number): string {
        return minutes > 0 ? formatMinutesToHours(minutes) : '0';
    }

    // ฟังก์ชันคำนวณเวลาเริ่มต้นและสิ้นสุดสำหรับ tooltip
    function calculateTimeRange(seg: { start: number; end: number; sum: number }, timeSlotMode: '30-slots' | '2-slots', segType: 'G' | 'Y' | 'G2', vehicleData?: any): { startTime: string; endTime: string } {
        // ถ้ามีข้อมูลจริงจาก vehicleData ให้ใช้ข้อมูลนั้น
        if (vehicleData && vehicleData.service_assign_list && vehicleData.service_assign_list.length > 0) {
            // เลือก assignment ให้ตรงกับสี
            let selectedAssignment = vehicleData.service_assign_list[0];
            if (segType === 'G2') {
                const pm = vehicleData.service_assign_list.find((it: any) => it.serviceType_id === 5 && it.assigned_date && it.finish_date);
                if (pm) selectedAssignment = pm;
            } else if (segType === 'G') {
                const repair = vehicleData.service_assign_list.find((it: any) => it.serviceType_id === 2 && it.assigned_date && it.finish_date);
                if (repair) selectedAssignment = repair;
            }

            if (segType === 'Y' && vehicleData.serviceReq_assignSuspend && vehicleData.serviceReq_assignSuspend.length > 0) {
                // Y (เหลือง): ใช้ suspend_StartDate และ suspend_EndDate จาก serviceReq_assignSuspend
                const suspendData = vehicleData.serviceReq_assignSuspend[0];
                const startDate = new Date(suspendData.suspend_StartDate);
                const endDate = new Date(suspendData.suspend_EndDate);
                const startDateStr = startDate.toLocaleDateString('th-TH');
                const endDateStr = endDate.toLocaleDateString('th-TH');
                const startTime = `${startDateStr} ${startDate.getHours().toString().padStart(2, '0')}.${startDate.getMinutes().toString().padStart(2, '0')}`;
                const endTime = `${endDateStr} ${endDate.getHours().toString().padStart(2, '0')}.${endDate.getMinutes().toString().padStart(2, '0')}`;
                return { startTime, endTime };
            } else if ((segType === 'G' || segType === 'G2') && selectedAssignment.assigned_date && selectedAssignment.finish_date) {
                // G (เขียว) หรือ G2 (เทา): ใช้ assigned_date และ finish_date
                const startDate = new Date(selectedAssignment.assigned_date);
                const endDate = new Date(selectedAssignment.finish_date);
                const startDateStr = startDate.toLocaleDateString('th-TH');
                const endDateStr = endDate.toLocaleDateString('th-TH');
                const startTime = `${startDateStr} ${startDate.getHours().toString().padStart(2, '0')}.${startDate.getMinutes().toString().padStart(2, '0')}`;
                const endTime = `${endDateStr} ${endDate.getHours().toString().padStart(2, '0')}.${endDate.getMinutes().toString().padStart(2, '0')}`;
                return { startTime, endTime };
            }
        }

        // Fallback: ใช้การคำนวณจาก slot position
        if (timeSlotMode === '2-slots') {
            // โหมด 2-slots: 1 ช่อง = 60 นาที
            const startHour = seg.start;
            const endHour = seg.end + 1;

            const startTime = `${startHour.toString().padStart(2, '0')}.00`;
            const endTime = `${endHour.toString().padStart(2, '0')}.00`;

            return { startTime, endTime };
        } else {
            // โหมด 30-slots: 1 ช่อง = 2 นาที
            const startMinutes = seg.start * 2;
            const endMinutes = (seg.end + 1) * 2;

            const startHour = Math.floor(startMinutes / 60);
            const startMin = startMinutes % 60;
            const endHour = Math.floor(endMinutes / 60);
            const endMin = endMinutes % 60;

            const startTime = `${startHour.toString().padStart(2, '0')}.${startMin.toString().padStart(2, '0')}`;
            const endTime = `${endHour.toString().padStart(2, '0')}.${endMin.toString().padStart(2, '0')}`;

            return { startTime, endTime };
        }
    }

    // ดึง ticket_no_assign จากข้อมูล staffData ตามประเภทช่วง (G=ซ่อม, G2=PM, Y=ซ่อม)
    function getTicketNoAssignment(vehicleData?: any, segType?: 'G' | 'Y' | 'G2'): string {
        if (!vehicleData || !Array.isArray(vehicleData.service_assign_list)) return '';
        const targetType = segType === 'G2' ? 5 : 2; // G/G2 mapping to serviceType_id
        const found = vehicleData.service_assign_list.find((it: any) => it.serviceType_id === targetType && (it.ticket_no_assign || it.ticket_no));
        if (found && (found.ticket_no_assign || found.ticket_no)) {
            return found.ticket_no_assign || found.ticket_no || '';
        }
        // fallback ใช้ตัวแรกที่มี ticket ใน list
        const firstWithTicket = vehicleData.service_assign_list.find((it: any) => it.ticket_no_assign || it.ticket_no);
        return firstWithTicket?.ticket_no_assign || firstWithTicket?.ticket_no || '';
    }

    // ฟังก์ชันคำนวณการข้ามวันและแบ่งตามวันที่
    function calculateCrossDayTimeSlots(
        startTime: string, // "16:00"
        endTime: string,   // "08:00" (ของวันถัดไป)
        totalMinutes: number,
        filterDate: string
    ): { date: string; startTime: string; endTime: string; minutes: number }[] {
        const result: { date: string; startTime: string; endTime: string; minutes: number }[] = [];

        const startDate = new Date(filterDate);
        const startHour = parseInt(startTime.split(':')[0]);
        const startMin = parseInt(startTime.split(':')[1]);
        const endHour = parseInt(endTime.split(':')[0]);
        const endMin = parseInt(endTime.split(':')[1]);

        // คำนวณเวลาที่เหลือในวันที่ 1
        const remainingMinutesInDay1 = (24 * 60) - (startHour * 60 + startMin);
        const day1Minutes = Math.min(totalMinutes, remainingMinutesInDay1);

        if (day1Minutes > 0) {
            result.push({
                date: filterDate,
                startTime: startTime,
                endTime: "24:00",
                minutes: day1Minutes
            });
        }

        // คำนวณวันเต็ม (24 ชม.)
        let remainingMinutes = totalMinutes - day1Minutes;
        let currentDate = new Date(startDate);
        currentDate.setDate(currentDate.getDate() + 1);

        while (remainingMinutes >= 24 * 60) {
            result.push({
                date: currentDate.toISOString().split('T')[0],
                startTime: "00:00",
                endTime: "24:00",
                minutes: 24 * 60
            });
            remainingMinutes -= 24 * 60;
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // วันสุดท้าย (ถ้ามีเวลาที่เหลือ)
        if (remainingMinutes > 0) {
            const endHour = Math.floor(remainingMinutes / 60);
            const endMin = remainingMinutes % 60;
            const endTimeStr = `${endHour.toString().padStart(2, '0')}:${endMin.toString().padStart(2, '0')}`;

            result.push({
                date: currentDate.toISOString().split('T')[0],
                startTime: "00:00",
                endTime: endTimeStr,
                minutes: remainingMinutes
            });
        }

        return result;
    }

    // ฟังก์ชันแสดงผลการข้ามวันในรูปแบบที่ต้องการ
    function formatCrossDayDisplay(
        startTime: string,
        totalMinutes: number,
        filterDate: string
    ): string {
        const crossDaySlots = calculateCrossDayTimeSlots(startTime, "00:00", totalMinutes, filterDate);

        if (crossDaySlots.length === 0) return '';

        const result: string[] = [];

        crossDaySlots.forEach((slot, index) => {
            const dayNumber = index + 1;

            if (slot.startTime === "00:00" && slot.endTime === "24:00") {
                // วันเต็ม
                result.push(`วันที่ ${dayNumber}: 24 ชม.`);
            } else {
                // วันไม่เต็ม
                const timeDisplay = formatMinutesToHours(slot.minutes);
                result.push(`วันที่ ${dayNumber}: ${slot.startTime}-${slot.endTime} (${timeDisplay})`);
            }
        });

        return result.join(' ');
    }

    function buildSegments(
        arr: Array<number | string | null | undefined>,
        minutesPerSlot: number,          // 2 หรือ 30
        sumByMinutes = false             // ถ้าอยากรวมตามค่าจริงในช่อง ให้ส่ง true
    ) {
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

    // ฟังก์ชันแปลงข้อมูล timeSlots ให้รองรับจำนวนช่องเวลาที่เปลี่ยนแปลง
    const convertTimeSlots = (originalTimeSlots: number[]) => {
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
    };

    useEffect(() => {
        const has = !loading && Array.isArray(viewData) && viewData.length > 0;
        onHasDataChange?.(has);
    }, [loading, viewData, onHasDataChange]);

    // ฟังก์ชันจัดการ tooltip positioning
    useEffect(() => {
        const handleMouseEnter = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (target && target.classList && target.classList.contains('tooltip-trigger')) {
                const rect = target.getBoundingClientRect();
                const tooltipText = target.getAttribute('data-tooltip');

                // สร้าง tooltip element
                let tooltipEl = document.getElementById('custom-tooltip');
                if (!tooltipEl) {
                    tooltipEl = document.createElement('div');
                    tooltipEl.id = 'custom-tooltip';
                    tooltipEl.style.cssText = `
                        position: fixed;
                        background: rgba(0, 0, 0, 0.95);
                        color: white;
                        padding: 10px 14px;
                        border-radius: 8px;
                        font-size: 13px;
                        font-weight: 500;
                        white-space: pre-line;
                        z-index: 9999;
                        pointer-events: none;
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
                        text-align: center;
                        line-height: 1.5;
                        max-width: 200px;
                        word-wrap: break-word;
                        opacity: 0;
                        transition: opacity 0.15s ease-out;
                    `;
                    document.body.appendChild(tooltipEl);
                }

                tooltipEl.textContent = tooltipText || '';
                tooltipEl.style.left = `${rect.left + rect.width / 2}px`;
                tooltipEl.style.top = `${rect.top - 60}px`;
                tooltipEl.style.transform = 'translateX(-50%)';
                tooltipEl.style.opacity = '1';
            }
        };

        const handleMouseLeave = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (target && target.classList && target.classList.contains('tooltip-trigger')) {
                const tooltipEl = document.getElementById('custom-tooltip');
                if (tooltipEl) {
                    tooltipEl.style.opacity = '0';
                }
            }
        };

        document.addEventListener('mouseenter', handleMouseEnter, true);
        document.addEventListener('mouseleave', handleMouseLeave, true);
        const clickHandler = (e: any) => {
            const el = e.target as HTMLElement;
            if (!el) {
                return;
            }

            // ตรวจสอบว่าเป็น scroll container หรือไม่
            if (el.classList.contains('overflow-x-auto') || el.classList.contains('overflow-y-auto')) {
                // หา tooltip-trigger elements ที่อยู่ใกล้กับจุดคลิก
                const tooltipTriggers = document.querySelectorAll('.tooltip-trigger');

                // ตรวจสอบว่า mouse position อยู่ในขอบเขตของ tooltip-trigger ใดหรือไม่
                const mouseX = e.clientX;
                const mouseY = e.clientY;
                for (let i = 0; i < tooltipTriggers.length; i++) {
                    const trigger = tooltipTriggers[i] as HTMLElement;
                    const rect = trigger.getBoundingClientRect();
                    if (mouseX >= rect.left && mouseX <= rect.right &&
                        mouseY >= rect.top && mouseY <= rect.bottom) {

                        const tooltipText = trigger.getAttribute('data-tooltip') || '';
                        const match = tooltipText.match(/Ticket\s*:\s*(.+)/);
                        const ticket = match ? match[1].split('\n')[0].trim() : '';

                        if (ticket) {
                            // เปิด modal โดยใช้ CustomEvent
                            try {
                                const evt = new CustomEvent('open-ticket-modal', {
                                    detail: { ticket },
                                    bubbles: true,
                                    cancelable: true
                                });

                                // ลอง dispatch ทั้ง window และ document
                                window.dispatchEvent(evt);
                                document.dispatchEvent(evt);
                            } catch (error) {
                                console.error('🔍 Error dispatching open-ticket-modal event:', error);
                            }
                        } else {
                        }
                        return;
                    }
                }
                return;
            }

            // ตรวจสอบว่าเป็น tooltip-trigger หรือไม่
            if (el.classList.contains('tooltip-trigger')) {
                const tooltipText = el.getAttribute('data-tooltip') || '';
                const match = tooltipText.match(/Ticket\s*:\s*(.+)/);
                const ticket = match ? match[1].split('\n')[0].trim() : '';

                if (ticket) {
                    // เปิด modal โดยใช้ CustomEvent
                    try {
                        const evt = new CustomEvent('open-ticket-modal', {
                            detail: { ticket },
                            bubbles: true,
                            cancelable: true
                        });

                        // ลอง dispatch ทั้ง window และ document
                        window.dispatchEvent(evt);
                        document.dispatchEvent(evt);
                    } catch (error) {
                        console.error('🔍 Error dispatching open-ticket-modal event:', error);
                    }
                } else {
                    console.log('🔍 No ticket found in tooltip text');
                }
                return;
            }

            // ใช้ closest เพื่อรองรับคลิกภายในแท่งสี
            const trigger = el.closest('.tooltip-trigger') as HTMLElement | null;

            if (trigger) {
                const tooltipText = trigger.getAttribute('data-tooltip') || '';
                const match = tooltipText.match(/Ticket\s*:\s*(.+)/);
                const ticket = match ? match[1].split('\n')[0].trim() : '';

                if (ticket) {
                    // เปิด modal โดยใช้ CustomEvent
                    try {
                        const evt = new CustomEvent('open-ticket-modal', {
                            detail: { ticket },
                            bubbles: true,
                            cancelable: true
                        });

                        // ลอง dispatch ทั้ง window และ document
                        window.dispatchEvent(evt);
                        document.dispatchEvent(evt);
                    } catch (error) {
                        console.error('🔍 Error dispatching open-ticket-modal event:', error);
                    }
                } else {
                    console.log('🔍 No ticket found in tooltip text');
                }
            } else {
                console.log('🔍 No trigger found');
            }
        };

        // เพิ่ม event listener ทั้งใน window และ document
        window.addEventListener('click', clickHandler, true);
        document.addEventListener('click', clickHandler, true);

        return () => {
            document.removeEventListener('mouseenter', handleMouseEnter, true);
            document.removeEventListener('mouseleave', handleMouseLeave, true);
            window.removeEventListener('click', clickHandler, true);
            document.removeEventListener('click', clickHandler, true);
            const tooltipEl = document.getElementById('custom-tooltip');
            if (tooltipEl) {
                tooltipEl.remove();
            }
        };
    }, []);

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: `${60 + 220 + 200 + 160 + 140 + 280 + 80 + TOTAL_SLOTS * TIME_W + 60 + 120 + 120 + 60 + 120}px` }}>
                <style jsx>{`
                    .tooltip-trigger {
                        position: relative;
                    }
                `}</style>
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="grid bg-gray-100"
                        style={{
                            // 3 แถวสำหรับทั้งสองโหมด
                            gridTemplateRows: '48px 36px 36px',
                            // ที่ | ทะเบียน | No. | ชื่อ | แผนก | ลักษณะงาน | สี | ช่วงเวลา | OT | รวมงานซ่อม | รวมงาน PM | รวม | หมายเหตุ
                            gridTemplateColumns:
                                `60px 220px 200px 160px 140px 280px 80px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 120px 120px 100px 120px`,
                        }}
                    >
                        {/* คงคอลัมน์หลักให้กิน 3 แถวเต็ม */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: '1 / 2', gridRow: '1 / 4' }}>ที่</div>
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: '2 / 3', gridRow: '1 / 4' }}>ทะเบียนรถ/ทะเบียนเครื่องจักร</div>
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: '3 / 4', gridRow: '1 / 4' }}>No.</div>

                        {/* กลุ่ม ผู้แจ้งซ่อม (หัวข้อบน) */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: '4 / 6', gridRow: '1 / 2' }}>ผู้แจ้งซ่อม</div>
                        {/* แถวชื่อคอลัมน์ย่อยใต้ผู้แจ้งซ่อม */}
                        <div className="border border-gray-300 font-bold text-xs p-1.5 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: '4 / 5', gridRow: '2 / 4' }}>ชื่อผู้แจ้งซ่อม</div>
                        <div className="border border-gray-300 font-bold text-xs p-1.5 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: '5 / 6', gridRow: '2 / 4' }}>แผนก/ฝ่าย</div>

                        {/* ลักษณะงานซ่อม กิน 3 แถว */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: '6 / 7', gridRow: '1 / 4' }}>

                            ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ
                        </div>

                        {/* สี กิน 3 แถว */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: '7 / 8', gridRow: '1 / 4' }}>
                            สี
                        </div>

                        {/* กลุ่มเวลาหัวแถวบนสุด รวม OT, รวมงานซ่อม, รวมงาน PM และ รวม */}
                        <div
                            className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: `8 / ${14 + TOTAL_SLOTS}`, gridRow: '1 / 2' }}
                        >
                            ระบุแถบสีที่กำหนด
                        </div>

                        {/* แถว 2: หัวเวลาหลัก (สำหรับโหมด 2-slots) */}
                        {timeSlotMode === '2-slots' && timeConfig.hourLabels ? (
                            timeConfig.hourLabels.map((hourLabel, i) => (
                                <div
                                    key={hourLabel}
                                    className="border border-gray-300 font-bold text-xs p-1.5 flex items-center justify-center text-center bg-[#f2f2f2] whitespace-nowrap"
                                    style={{ gridColumn: `${8 + i} / ${8 + i + 1}`, gridRow: '2 / 3' }}
                                >
                                    {hourLabel}
                                </div>
                            ))
                        ) : (
                            /* แถว 2: หัวเวลาสำหรับโหมด 30-slots */
                            timeConfig.timeLabels.map((t, i) => (
                                <div
                                    key={t}
                                    className="border border-gray-300 font-bold text-xs p-1.5 flex items-center justify-center text-center bg-[#f2f2f2] whitespace-nowrap"
                                    style={{ gridColumn: `${8 + i} / ${9 + i}`, gridRow: '2 / 3' }}
                                >
                                    {t}
                                </div>
                            ))
                        )}

                        {/* แถว 3: ตัวเลข 60 สำหรับโหมด 2-slots, ตัวเลข 2 สำหรับโหมด 30-slots */}
                        {timeSlotMode === '2-slots' && timeConfig.hourLabels ? (
                            // สำหรับโหมด 2-slots: แสดงตัวเลข 60 ในช่องเดียว
                            timeConfig.hourLabels.map((_, i) => (
                                <div
                                    key={`hour-${i}`}
                                    className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                                    style={{ gridColumn: `${8 + i} / ${8 + i + 1}`, gridRow: '3 / 4' }}
                                >
                                    <span className="text-xs font-bold select-none">
                                        60
                                    </span>
                                </div>
                            ))
                        ) : (
                            // สำหรับโหมด 30-slots: แสดงตัวเลข 2
                            Array.from({ length: TOTAL_SLOTS }).map((_, i) => (
                                <div
                                    key={`min-${i}`}
                                    className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                                    style={{ gridColumn: `${8 + i} / ${9 + i}`, gridRow: '3 / 4' }}
                                >
                                    <span className="text-xs font-bold select-none">
                                        {SLOT_MIN}
                                    </span>
                                </div>
                            ))
                        )}

                        {/* OT (merge แถว 2–3) */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '2 / 4' }}>
                            OT
                        </div>

                        {/* รวมงานซ่อม (merge แถว 2–3) */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2] whitespace-nowrap"
                            style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '2 / 4' }}>
                            รวมงานซ่อม
                        </div>

                        {/* รวมงาน PM (merge แถว 2–3) */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2] whitespace-nowrap"
                            style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '2 / 4' }}>
                            รวมงาน PM
                        </div>

                        {/* รวม: หัวบนแถว 2 + ค่ารวม 540 แนวตั้งแถวล่าง */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#bfbfbf]"
                            style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '2 / 3' }}>รวม</div>
                        <div className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                            style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '3 / 4' }}>
                            <span className="text-xs font-bold select-none">24 ชม.</span>
                        </div>

                        {/* หมายเหตุ ครอบ 3 แถว */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: `${12 + TOTAL_SLOTS} / ${13 + TOTAL_SLOTS}`, gridRow: '1 / 4' }}>หมายเหตุ</div>
                    </div>

                    {/* ===== Content Area (placeholder for now) ===== */}
                    {/* ===== Content ===== */}
                    {loading ? (
                        // <div className="text-center py-8 text-gray-500 font-semibold">กำลังโหลด...</div>
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            <div className="flex flex-col items-center space-y-2">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                <p>กำลังโหลด...</p>
                            </div>
                        </div>
                        // ) : data && data.length ? (
                        //     data.map((section, sIdx) => (
                    ) : viewData && Array.isArray(viewData) && viewData.length ? (
                        viewData.map((section, sIdx) => {
                            if (!section || typeof section !== 'object') {
                                return null;
                            }
                            return (
                                <div key={`sec-${sIdx}`} className="w-full">
                                    {/* แถวหัวเซคชัน (พื้นหลังสีส้มอ่อน) */}
                                    <div
                                        className="grid"
                                        style={{
                                            gridTemplateColumns:
                                                `60px 220px 200px 160px 140px 280px 80px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 120px 120px 100px 120px`,
                                        }}
                                    >
                                        <div
                                            className="col-span-full border border-gray-300 bg-[#f8d9bf] text-sm font-semibold px-3 py-1"
                                            style={{ gridColumn: `1 / ${13 + TOTAL_SLOTS}` }}
                                        >
                                            {section.title || ''}
                                        </div>
                                    </div>

                                    {/* แถวข้อมูลย่อย (รถแต่ละคัน) */}
                                    {(section.vehicles && Array.isArray(section.vehicles) ? section.vehicles : []).map((v, rIdx) => {

                                        // ใช้ segments ที่สร้างไว้แล้ว หรือสร้างใหม่จาก timeSlots
                                        const segs: { start: number; end: number; sum: number }[] =
                                            (Array.isArray(v.segments) && v.segments.length > 0)
                                                ? v.segments
                                                : buildSegments(convertTimeSlots(v.timeSlots || []).map(toNum), SLOT_MIN);

                                        const total = (typeof v.total === 'number' && v.total > 0)
                                            ? v.total
                                            : segs.reduce((s, g) => s + g.sum, 0);

                                        // ใช้ข้อมูลจาก vehicle object ที่มีอยู่แล้ว
                                        const segsY = v.segmentsY || [];
                                        const segsG2 = v.segmentsG2 || [];
                                        const totalY = v.totalY || 0; // รวมงานซ่อม (นาที) ของแถว Y = suspend_hours
                                        const totalY_PM = (v as any).totalY_PM || 0; // รวมงาน PM (นาที) ของแถว Y = suspend_hours_5
                                        const totalG2 = v.totalG2 || 0;

                                        return (
                                            <div
                                                key={`row-${sIdx}-${rIdx}`}
                                                className="grid"
                                                style={{
                                                    gridTemplateRows: 'auto auto auto',
                                                    gridTemplateColumns:
                                                        `60px 220px 200px 160px 140px 280px 80px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 120px 120px 100px 120px`,
                                                }}
                                            >
                                                {/* ซ้ายรวมสามแถว */}
                                                <div className="border border-gray-300 px-2 flex items-center justify-center row-span-3">
                                                    {rIdx + 1}
                                                </div>

                                                <div className="border border-gray-300 px-2 flex items-center row-span-3">
                                                    {v.registration}
                                                </div>

                                                <div className="border border-gray-300 px-2 flex items-center text-xs row-span-3" style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}>
                                                    {v.id}
                                                </div>

                                                <div className="border border-gray-300 px-2 flex items-center row-span-3">
                                                    {v.reporterName}
                                                </div>

                                                <div className="border border-gray-300 px-2 flex items-center row-span-3">
                                                    {v.department}
                                                </div>

                                                <div className="border border-gray-300 px-2 flex items-center text-xs leading-tight row-span-3" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                                    {v.repairType}
                                                </div>

                                                {/* ----- แถวที่ 1 : G (สีเขียว) ----- */}
                                                <div className="border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-green-600 text-white" style={{ gridColumn: '7 / 8', gridRow: '1' }}>
                                                    G
                                                </div>

                                                {Array.from({ length: TOTAL_SLOTS }).map((_, j) => (
                                                    <div
                                                        key={`bg-g-${j}`}
                                                        className="border border-gray-300 bg-white flex items-center justify-center"
                                                        style={{ gridColumn: `${8 + j} / ${8 + j + 1}`, gridRow: '1', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {segs.map((seg, idx) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 8 + seg.start;
                                                    const colEnd = 8 + safeEnd + 1;

                                                    // ตรวจสอบว่าข้ามวันหรือไม่ (มากกว่า 24 ชั่วโมง)
                                                    let displayText = '';
                                                    if (seg.sum >= 24 * 60) {
                                                        // คำนวณการข้ามวันและแสดงผลแยกวัน
                                                        const crossDaySlots = calculateCrossDayTimeSlots(
                                                            "07:00",
                                                            "00:00",
                                                            seg.sum,
                                                            date || new Date().toISOString().split('T')[0]
                                                        );

                                                        if (crossDaySlots.length > 0) {
                                                            // คำนวณวันที่ตาม slot position
                                                            const slotPosition = seg.start;
                                                            const hourInDay = slotPosition; // ชั่วโมงในวัน (0-23)

                                                            // ตรวจสอบว่าเป็นวันแรกหรือไม่
                                                            if (hourInDay >= 0) {
                                                                // วันแรก: แสดงเวลาตาม slot position
                                                                const remainingHours = 24 - hourInDay;
                                                                const minutes = Math.min(seg.sum, remainingHours * 60);
                                                                displayText = formatMinutesToHours(minutes);
                                                            } else {
                                                                // วันที่ 2 ขึ้นไป: แสดง 24 ชม.
                                                                displayText = "24 ชม.";
                                                            }
                                                        } else {
                                                            displayText = formatMinutesToHours(seg.sum);
                                                        }
                                                    } else {
                                                        displayText = formatMinutesToHours(seg.sum);
                                                    }

                                                    // คำนวณเวลาเริ่มต้นและสิ้นสุดสำหรับ tooltip
                                                    // หาข้อมูล staff assignment ที่เกี่ยวข้อง
                                                    const staffData = (v as any).staffData || null;
                                                    const timeRange = calculateTimeRange(seg, timeSlotMode, 'G', staffData);
                                                    const ticketNo = getTicketNoAssignment(staffData, 'G');

                                                    return (
                                                        <div
                                                            key={`seg-g-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`,
                                                                gridRow: '1',
                                                                minHeight: '2.5rem',
                                                                margin: '2px 1px'
                                                            }}
                                                            className="z-10 pointer-events-auto select-none flex items-center justify-center font-bold text-white bg-green-600 rounded-[2px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)] hover:bg-green-700 transition-colors duration-200 relative group tooltip-trigger cursor-pointer"
                                                            data-tooltip={`${ticketNo ? `Ticket : ${ticketNo}\n` : ''}เริ่ม : ${timeRange.startTime}\nสิ้นสุด : ${timeRange.endTime}`}
                                                        >
                                                            {displayText}
                                                        </div>
                                                    );
                                                })}

                                                {/* OT (ปล่อยว่าง/หรือโชว์จากข้อมูลจริงถ้ามี) */}
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem' }}></div>

                                                {/* รวมงานซ่อม (รูปแบบเวลา/ศูนย์เป็น 0) */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem', backgroundColor: '#00a63d' }}>
                                                    {formatTotalDisplay(total)}
                                                </div>

                                                {/* รวมงาน PM (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem', backgroundColor: '#808080' }}>
                                                    0
                                                </div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem', backgroundColor: '#e4e7ec' }}>
                                                    {formatTotalDisplay(total)}
                                                </div>

                                                {/* หมายเหตุ */}
                                                <div className="border border-gray-300 px-2 flex items-center" style={{ gridColumn: `${12 + TOTAL_SLOTS} / ${13 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem' }}>

                                                </div>

                                                {/* ----- แถวที่ 2 : Y (สีเหลือง) ----- */}
                                                <div className="border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-[#fdff00] text-black" style={{ gridColumn: '7 / 8', gridRow: '2' }}>
                                                    Y
                                                </div>

                                                {Array.from({ length: TOTAL_SLOTS }).map((_, j) => (
                                                    <div
                                                        key={`bg-y-${j}`}
                                                        className="border border-gray-300 bg-white flex items-center justify-center"
                                                        style={{ gridColumn: `${8 + j} / ${8 + j + 1}`, gridRow: '2', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {/* แท่งสีเหลืองสำหรับ Y (suspend_hours + suspend_hours_5) */}
                                                {segsY.map((seg: { start: number; end: number; sum: number }, idx: number) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 8 + seg.start;
                                                    const colEnd = 8 + safeEnd + 1;

                                                    // ตรวจสอบว่าข้ามวันหรือไม่ (มากกว่า 24 ชั่วโมง)
                                                    let displayText = '';
                                                    if (seg.sum >= 24 * 60) {
                                                        // คำนวณการข้ามวันและแสดงผลแยกวัน
                                                        const crossDaySlots = calculateCrossDayTimeSlots(
                                                            "07:00",
                                                            "00:00",
                                                            seg.sum,
                                                            date || new Date().toISOString().split('T')[0]
                                                        );

                                                        if (crossDaySlots.length > 0) {
                                                            // คำนวณวันที่ตาม slot position
                                                            const slotPosition = seg.start;
                                                            const hourInDay = slotPosition; // ชั่วโมงในวัน (0-23)

                                                            // ตรวจสอบว่าเป็นวันแรกหรือไม่
                                                            if (hourInDay >= 0) {
                                                                // วันแรก: แสดงเวลาตาม slot position
                                                                const remainingHours = 24 - hourInDay;
                                                                const minutes = Math.min(seg.sum, remainingHours * 60);
                                                                displayText = formatMinutesToHours(minutes);
                                                            } else {
                                                                // วันที่ 2 ขึ้นไป: แสดง 24 ชม.
                                                                displayText = "24 ชม.";
                                                            }
                                                        } else {
                                                            displayText = formatMinutesToHours(seg.sum);
                                                        }
                                                    } else {
                                                        displayText = formatMinutesToHours(seg.sum);
                                                    }

                                                    // คำนวณเวลาเริ่มต้นและสิ้นสุดสำหรับ tooltip
                                                    // หาข้อมูล staff assignment ที่เกี่ยวข้อง
                                                    const staffData = (v as any).staffData || null;
                                                    const timeRange = calculateTimeRange(seg, timeSlotMode, 'Y', staffData);
                                                    const ticketNo = getTicketNoAssignment(staffData, 'Y');

                                                    return (
                                                        <div
                                                            key={`seg-y-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`,
                                                                gridRow: '2',
                                                                minHeight: '2.5rem',
                                                                margin: '2px 1px'
                                                            }}
                                                            className="z-10 pointer-events-auto select-none flex items-center justify-center font-bold text-black bg-[#fdff00] rounded-[2px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)] hover:bg-yellow-300 transition-colors duration-200 relative group tooltip-trigger cursor-pointer"
                                                            data-tooltip={`${ticketNo ? `Ticket : ${ticketNo}\n` : ''}เริ่ม : ${timeRange.startTime}\nสิ้นสุด : ${timeRange.endTime}`}
                                                        >
                                                            {displayText}
                                                        </div>
                                                    );
                                                })}

                                                {/* OT (ปล่อยว่าง/หรือโชว์จากข้อมูลจริงถ้ามี) */}
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem' }}></div>

                                                {/* รวมงานซ่อม (รูปแบบเวลา/ศูนย์เป็น 0) */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-black" style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem', backgroundColor: '#fdff00' }}>
                                                    {formatTotalDisplay(totalY)}
                                                </div>

                                                {/* รวมงาน PM (รูปแบบเวลา/ศูนย์เป็น 0) */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-black" style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem', backgroundColor: '#fdff00' }}>
                                                    {formatTotalDisplay(totalY_PM)}
                                                </div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem', backgroundColor: '#e4e7ec' }}>
                                                    {formatTotalDisplay(totalY)}
                                                </div>

                                                {/* หมายเหตุ */}
                                                <div className="border border-gray-300 px-2 flex items-center" style={{ gridColumn: `${12 + TOTAL_SLOTS} / ${13 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem' }}>

                                                </div>

                                                {/* ----- แถวที่ 3 : G (สีเทา) ----- */}
                                                <div className="border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-[#808080] text-white" style={{ gridColumn: '7 / 8', gridRow: '3' }}>
                                                    G
                                                </div>

                                                {Array.from({ length: TOTAL_SLOTS }).map((_, j) => (
                                                    <div
                                                        key={`bg-g2-${j}`}
                                                        className="border border-gray-300 bg-white flex items-center justify-center"
                                                        style={{ gridColumn: `${8 + j} / ${8 + j + 1}`, gridRow: '3', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {/* แท่งสีเทาสำหรับ G (เทา) - total_hours_5 */}
                                                {segsG2.map((seg: { start: number; end: number; sum: number }, idx: number) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 8 + seg.start;
                                                    const colEnd = 8 + safeEnd + 1;

                                                    // ตรวจสอบว่าข้ามวันหรือไม่ (มากกว่า 24 ชั่วโมง)
                                                    let displayText = '';
                                                    if (seg.sum >= 24 * 60) {
                                                        // คำนวณการข้ามวันและแสดงผลแยกวัน
                                                        const crossDaySlots = calculateCrossDayTimeSlots(
                                                            "07:00",
                                                            "00:00",
                                                            seg.sum,
                                                            date || new Date().toISOString().split('T')[0]
                                                        );

                                                        if (crossDaySlots.length > 0) {
                                                            // คำนวณวันที่ตาม slot position
                                                            const slotPosition = seg.start;
                                                            const hourInDay = slotPosition; // ชั่วโมงในวัน (0-23)

                                                            // ตรวจสอบว่าเป็นวันแรกหรือไม่
                                                            if (hourInDay >= 0) {
                                                                // วันแรก: แสดงเวลาตาม slot position
                                                                const remainingHours = 24 - hourInDay;
                                                                const minutes = Math.min(seg.sum, remainingHours * 60);
                                                                displayText = formatMinutesToHours(minutes);
                                                            } else {
                                                                // วันที่ 2 ขึ้นไป: แสดง 24 ชม.
                                                                displayText = "24 ชม.";
                                                            }
                                                        } else {
                                                            displayText = formatMinutesToHours(seg.sum);
                                                        }
                                                    } else {
                                                        displayText = formatMinutesToHours(seg.sum);
                                                    }

                                                    // คำนวณเวลาเริ่มต้นและสิ้นสุดสำหรับ tooltip
                                                    // หาข้อมูล staff assignment ที่เกี่ยวข้อง
                                                    const staffData = (v as any).staffData || null;
                                                    const timeRange = calculateTimeRange(seg, timeSlotMode, 'G2', staffData);
                                                    const ticketNo = getTicketNoAssignment(staffData, 'G2');

                                                    return (
                                                        <div
                                                            key={`seg-g2-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`,
                                                                gridRow: '3',
                                                                minHeight: '2.5rem',
                                                                margin: '2px 1px'
                                                            }}
                                                            className="z-10 pointer-events-auto select-none flex items-center justify-center font-bold text-white bg-[#808080] rounded-[2px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)] hover:bg-gray-600 transition-colors duration-200 relative group tooltip-trigger cursor-pointer"
                                                            data-tooltip={`${ticketNo ? `Ticket : ${ticketNo}\n` : ''}เริ่ม : ${timeRange.startTime}\nสิ้นสุด : ${timeRange.endTime}`}
                                                        >
                                                            {displayText}
                                                        </div>
                                                    );
                                                })}

                                                {/* OT (ปล่อยว่าง/หรือโชว์จากข้อมูลจริงถ้ามี) */}
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem' }}></div>

                                                {/* รวมงานซ่อม (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem', backgroundColor: '#808080' }}>
                                                    0
                                                </div>

                                                {/* รวมงาน PM (รูปแบบเวลา/ศูนย์เป็น 0) */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem', backgroundColor: '#808080' }}>
                                                    {formatTotalDisplay(totalG2)}
                                                </div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem', backgroundColor: '#e4e7ec' }}>
                                                    {formatTotalDisplay(totalG2)}
                                                </div>

                                                {/* หมายเหตุ */}
                                                <div className="border border-gray-300 px-2 flex items-center" style={{ gridColumn: `${12 + TOTAL_SLOTS} / ${13 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem' }}>

                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center py-8 text-gray-500 font-semibold">ไม่พบข้อมูล</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableDailyMaintenanceRepair;