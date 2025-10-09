'use client';

import React, { useEffect, useRef } from "react";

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
    totalG2?: number;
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

    const DAY_START_MIN = 7 * 60;   // 07:00
    const DAY_END_MIN = 16 * 60;  // 16:00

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
                        const solutionDetail = firstAssignment?.solution_detail || '';
                        return {
                            id: equipment.Description || '', // No. มาจาก Description
                            registration: equipment.xVehicleID_c || '', // ทะเบียนรถ/ทะเบียนเครื่องจักร มาจาก xVehicleID_c
                            reporterName: staff.staff_name || '', // ชื่อพนักงาน
                            department: firstAssignment?.part_name || '', // แผนก/ฝ่าย มาจาก part_name
                            repairType: firstAssignment?.solution_detail || '', // แสดงลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติจาก solution_detail
                            solution_detail: firstAssignment?.solution_detail || null,
                            timeSlots: new Array(18).fill(0),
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
        const hourCount = 9; // 07:00–16:00 (ไม่เอา 16:00–17:00)

        if (timeSlotMode === '30-slots') {
            return {
                slotsPerHour: 30,            // 30 ช่อง/ชั่วโมง
                minutesPerSlot: 2,           // 2 นาที/ช่อง
                totalSlots: hourCount * 30,  // 9 ชม. x 30 = 270 ช่อง
                slotWidth: 28,
                timeLabels: Array.from({ length: hourCount }, (_, h) =>
                    Array.from({ length: 30 }, (_, s) => {
                        const totalMinutes = h * 60 + s * 2;
                        const startHour = Math.floor(totalMinutes / 60) + 7;
                        const startMin = totalMinutes % 60;
                        const endMin = startMin + 2;
                        const endHour = endMin >= 60 ? startHour + 1 : startHour;
                        const finalEndMin = endMin >= 60 ? endMin - 60 : endMin;
                        return `${startHour.toString().padStart(2, '0')}.${startMin
                            .toString()
                            .padStart(2, '0')}-${endHour.toString().padStart(2, '0')}.${finalEndMin
                                .toString()
                                .padStart(2, '0')}`;
                    })
                ).flat()
            };
        } else {
            return {
                slotsPerHour: 2,              // 2 ช่อง/ชั่วโมง (30 นาที/ช่อง)
                minutesPerSlot: 30,           // 30 นาที/ช่อง
                totalSlots: hourCount * 2,    // 9 ชม. x 2 = 18 ช่อง
                slotWidth: 84,
                timeLabels: Array.from({ length: hourCount }, (_, h) => [
                    `${(h + 7).toString().padStart(2, '0')}.00-${(h + 7)
                        .toString()
                        .padStart(2, '0')}.30`,
                    `${(h + 7).toString().padStart(2, '0')}.30-${(h + 8)
                        .toString()
                        .padStart(2, '0')}.00`
                ]).flat(),
                hourLabels: Array.from({ length: hourCount }, (_, h) => {
                    const a = (h + 7).toString().padStart(1, '0');
                    const b = (h + 8).toString().padStart(1, '0');
                    return `${a}.00-${b}.00`; // 7.00-8.00 ... 15.00-16.00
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
            const out = new Array(270).fill(0); // 9 ชม. x 30
            const src = originalTimeSlots.length === 18
                ? originalTimeSlots
                : Array.from({ length: 18 }, (_, i) => originalTimeSlots[i] || 0);

            // 1 ช่อง (30 นาที) -> 15 ช่องย่อย (2 นาที)
            src.forEach((min, i) => {
                if (min > 0) {
                    const start = i * 15;
                    const fill = Math.ceil(min / 2);
                    for (let k = 0; k < fill && start + k < 270; k++) out[start + k] = 2;
                }
            });
            return out;
        } else {
            const out = new Array(18).fill(0); // 9 ชม. x 2
            const src = originalTimeSlots.length === 18
                ? originalTimeSlots
                : Array.from({ length: 18 }, (_, i) => originalTimeSlots[i] || 0);
            src.forEach((min, i) => { if (min > 0) out[i] = 30; });
            return out;
        }
    };

    useEffect(() => {
        const has = !loading && Array.isArray(viewData) && viewData.length > 0;
        onHasDataChange?.(has);
    }, [loading, viewData, onHasDataChange]);

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: `${60 + 220 + 200 + 160 + 140 + 280 + 80 + TOTAL_SLOTS * TIME_W + 60 + 120 + 120 + 60 + 120}px` }}>
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="grid bg-gray-100"
                        style={{
                            // 3 แถวสำหรับทั้งสองโหมด
                            gridTemplateRows: '48px 36px 36px',
                            // ที่ | ทะเบียน | No. | ชื่อ | แผนก | ลักษณะงาน | สี | ช่วงเวลา | OT | รวมงานซ่อม | รวมงาน PM | รวม | หมายเหตุ
                            gridTemplateColumns:
                                `60px 220px 200px 160px 140px 280px 80px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 120px 120px 60px 120px`,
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
                            &nbsp;<span style={{ color: '#bfbfbf' }}>
                                (ชั่วโมงที่ 1 เริ่มที่เวลา 07.00 น.)
                            </span>
                        </div>

                        {/* แถว 2: หัวเวลาหลัก (สำหรับโหมด 2-slots) */}
                        {timeSlotMode === '2-slots' && timeConfig.hourLabels ? (
                            timeConfig.hourLabels.map((hourLabel, i) => (
                                <div
                                    key={hourLabel}
                                    className="border border-gray-300 font-bold text-xs p-1.5 flex items-center justify-center text-center bg-[#f2f2f2] whitespace-nowrap"
                                    style={{ gridColumn: `${8 + i * 2} / ${8 + (i + 1) * 2}`, gridRow: '2 / 3' }}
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

                        {/* แถว 3: ตัวเลข 30, 30 สำหรับโหมด 2-slots, ตัวเลข 2 สำหรับโหมด 30-slots */}
                        {timeSlotMode === '2-slots' && timeConfig.hourLabels ? (
                            // สำหรับโหมด 2-slots: แสดงตัวเลข 30, 30 ใต้ช่วงเวลาหลัก
                            timeConfig.hourLabels.map((_, i) => (
                                <React.Fragment key={`hour-${i}`}>
                                    {/* ตัวเลข 30 ตัวแรก */}
                                    <div
                                        className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                                        style={{ gridColumn: `${8 + i * 2} / ${8 + i * 2 + 1}`, gridRow: '3 / 4' }}
                                    >
                                        <span className="text-xs font-bold select-none">
                                            30
                                        </span>
                                    </div>
                                    {/* ตัวเลข 30 ตัวที่สอง */}
                                    <div
                                        className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                                        style={{ gridColumn: `${8 + i * 2 + 1} / ${8 + (i + 1) * 2}`, gridRow: '3 / 4' }}
                                    >
                                        <span className="text-xs font-bold select-none">
                                            30
                                        </span>
                                    </div>
                                </React.Fragment>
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
                            รวมงานซ่อม (นาที)
                        </div>

                        {/* รวมงาน PM (merge แถว 2–3) */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2] whitespace-nowrap"
                            style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '2 / 4' }}>
                            รวมงาน PM (นาที)
                        </div>

                        {/* รวม: หัวบนแถว 2 + ค่ารวม 540 แนวตั้งแถวล่าง */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#bfbfbf]"
                            style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '2 / 3' }}>รวม</div>
                        <div className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                            style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '3 / 4' }}>
                            <span className="text-xs font-bold select-none">
                                {TOTAL_SLOTS * SLOT_MIN}
                            </span>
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
                                                `60px 220px 200px 160px 140px 280px 80px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 120px 120px 60px 120px`,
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
                                        const totalY = v.totalY || 0;
                                        const totalG2 = v.totalG2 || 0;

                                        return (
                                            <div
                                                key={`row-${sIdx}-${rIdx}`}
                                                className="grid"
                                                style={{
                                                    gridTemplateRows: 'auto auto auto',
                                                    gridTemplateColumns:
                                                        `60px 220px 200px 160px 140px 280px 80px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 120px 120px 60px 120px`,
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
                                                        style={{ gridColumn: `${8 + j} / ${9 + j}`, gridRow: '1', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {segs.map((seg, idx) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 8 + seg.start;
                                                    const colEnd = 8 + safeEnd + 1;

                                                    return (
                                                        <div
                                                            key={`seg-g-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`,
                                                                gridRow: '1',
                                                                minHeight: '2.5rem',
                                                                margin: '2px 1px'
                                                            }}
                                                            className="z-10 pointer-events-none select-none flex items-center justify-center
                                                            font-bold text-white bg-green-600 rounded-[2px]
                                                            shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]"
                                                        >
                                                            {seg.sum}
                                                        </div>
                                                    );
                                                })}

                                                {/* OT (ปล่อยว่าง/หรือโชว์จากข้อมูลจริงถ้ามี) */}
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem' }}></div>

                                                {/* รวมงานซ่อม (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem', backgroundColor: '#00a63d' }}>
                                                    {total}
                                                </div>

                                                {/* รวมงาน PM (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem', backgroundColor: '#808080' }}>
                                                    0
                                                </div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '1', minHeight: '2.5rem', backgroundColor: '#e4e7ec' }}>
                                                    {total}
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
                                                        style={{ gridColumn: `${8 + j} / ${9 + j}`, gridRow: '2', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {/* แท่งสีเหลืองสำหรับ Y (suspend_hours + suspend_hours_5) */}
                                                {segsY.map((seg: { start: number; end: number; sum: number }, idx: number) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 8 + seg.start;
                                                    const colEnd = 8 + safeEnd + 1;

                                                    return (
                                                        <div
                                                            key={`seg-y-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`,
                                                                gridRow: '2',
                                                                minHeight: '2.5rem',
                                                                margin: '2px 1px'
                                                            }}
                                                            className="z-10 pointer-events-none select-none flex items-center justify-center
                                                            font-bold text-black bg-[#fdff00] rounded-[2px]
                                                            shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]"
                                                        >
                                                            {seg.sum}
                                                        </div>
                                                    );
                                                })}

                                                {/* OT (ปล่อยว่าง/หรือโชว์จากข้อมูลจริงถ้ามี) */}
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem' }}></div>

                                                {/* รวมงานซ่อม (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-black" style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem', backgroundColor: '#fdff00' }}>
                                                    {totalY}
                                                </div>

                                                {/* รวมงาน PM (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-black" style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem', backgroundColor: '#fdff00' }}>
                                                    0
                                                </div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '2', minHeight: '2.5rem', backgroundColor: '#e4e7ec' }}>
                                                    {totalY}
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
                                                        style={{ gridColumn: `${8 + j} / ${9 + j}`, gridRow: '3', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {/* แท่งสีเทาสำหรับ G (เทา) - total_hours_5 */}
                                                {segsG2.map((seg: { start: number; end: number; sum: number }, idx: number) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 8 + seg.start;
                                                    const colEnd = 8 + safeEnd + 1;

                                                    return (
                                                        <div
                                                            key={`seg-g2-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`,
                                                                gridRow: '3',
                                                                minHeight: '2.5rem',
                                                                margin: '2px 1px'
                                                            }}
                                                            className="z-10 pointer-events-none select-none flex items-center justify-center
                                                            font-bold text-white bg-[#808080] rounded-[2px]
                                                            shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]"
                                                        >
                                                            {seg.sum}
                                                        </div>
                                                    );
                                                })}

                                                {/* OT (ปล่อยว่าง/หรือโชว์จากข้อมูลจริงถ้ามี) */}
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem' }}></div>

                                                {/* รวมงานซ่อม (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem', backgroundColor: '#808080' }}>
                                                    0
                                                </div>

                                                {/* รวมงาน PM (นาที) - แสดงค่าจริง */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold text-white" style={{ gridColumn: `${10 + TOTAL_SLOTS} / ${11 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem', backgroundColor: '#808080' }}>
                                                    {totalG2}
                                                </div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ gridColumn: `${11 + TOTAL_SLOTS} / ${12 + TOTAL_SLOTS}`, gridRow: '3', minHeight: '2.5rem', backgroundColor: '#e4e7ec' }}>
                                                    {totalG2}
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