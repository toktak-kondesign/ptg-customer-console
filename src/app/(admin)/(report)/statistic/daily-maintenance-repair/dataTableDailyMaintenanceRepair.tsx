'use client';

import React, { useEffect, useRef } from "react";

interface VehicleData {
    id: string;
    registration: string;
    reporterName: string;
    department: string;
    repairType: string;
    timeSlots: number[]; // ข้อมูลชั่วโมง 7.00-8.00, 8.00-9.00, etc.
    segments?: { start: number; end: number; sum: number }[]; // segments สำหรับการแสดงผลแบบต่อเนื่อง
    total: number;
    remarks: string;
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

// API Response interfaces
interface TimeEntry {
    datetime: string;
    time: string | number;
}

interface Service {
    serviceReq_id: string;
    serviceReqAssign_id: string;
    ticket_no_assign: string;
    assigned_date: string;
    equipType_code: string;
    create_date: string;
    serviceStatus_id: number;
    EquipID: string;
    solution_detail: string | null;
    datetime: string;
    time: string | number;
}

interface StaffPerformance {
    staff_id: string;
    staff_name: string;
    total_time: number;
    total_count: number;
    time: TimeEntry[];
    service_count?: number;
    services?: Service[];
    remark?: string;
    department?: string;
}

interface Equipment {
    equipType_code: string;
    EquipID: string;
    xVehicleID_c: string;
    Description: string;
    solution_detail?: string;
    staff_performance: StaffPerformance[];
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
    const DAY_END_MIN = 17 * 60;  // 17:00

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

    const transformApiDataToTableData = (apiData: RepairType[]): SectionData[] => {
        console.log('=== transformApiDataToTableData START ===');
        console.log('Input apiData:', apiData);

        if (!apiData || !Array.isArray(apiData)) {
            console.log('apiData is invalid, returning empty array');
            return [];
        }

        return apiData.map(repairType => {
            console.log('Processing repairType:', repairType);
            const sections: SectionData[] = [];

            if (!repairType.equip_types || !Array.isArray(repairType.equip_types)) {
                console.log('No equip_types found for repairType:', repairType.type_name);
                return sections;
            }

            console.log('Processing equip_types:', repairType.equip_types.length);
            repairType.equip_types.forEach(equipType => {
                if (!equipType.equipments || !Array.isArray(equipType.equipments) || equipType.equipments.length === 0) {
                    console.log('No equipments found for equipType:', equipType.equipType_name);
                    return;
                }

                // ตรวจสอบว่ามี staff_performance และ staff_id อย่างน้อย 1 ตัว
                const hasValidStaffPerformance = equipType.equipments.some(equipment =>
                    equipment.staff_performance &&
                    Array.isArray(equipment.staff_performance) &&
                    equipment.staff_performance.length > 0 &&
                    equipment.staff_performance.some(staff => staff.staff_id)
                );

                if (!hasValidStaffPerformance) {
                    console.log('No valid staff_performance with staff_id found for equipType:', equipType.equipType_name);
                    return;
                }

                console.log('Processing equipments:', equipType.equipments.length);
                const vehicles: VehicleData[] = [];

                equipType.equipments.forEach(equipment => {
                    if (!equipment.staff_performance || !Array.isArray(equipment.staff_performance) || equipment.staff_performance.length === 0) {
                        console.log('No staff_performance found for equipment:', equipment.xVehicleID_c);
                        return;
                    }

                    // ตรวจสอบว่ามี staff_id ใน staff_performance
                    const validStaffPerformance = equipment.staff_performance.filter(staff => staff.staff_id);
                    if (validStaffPerformance.length === 0) {
                        console.log('No staff_id found in staff_performance for equipment:', equipment.xVehicleID_c);
                        return;
                    }

                    console.log('Processing staff_performance:', validStaffPerformance.length, 'for equipment:', equipment.xVehicleID_c);
                    validStaffPerformance.forEach(staff => {
                        console.log('Staff data:', {
                            staff_id: staff.staff_id,
                            staff_name: staff.staff_name,
                            time: staff.time,
                            services: staff.services
                        });
                        // สร้าง timeSlots array (22 ช่องสำหรับ 7.00-18.00, 2 ช่องต่อชั่วโมง)
                        const timeSlots = new Array(20).fill(0);

                        // แปลงเวลาจาก staff.time array
                        if (!staff.time || !Array.isArray(staff.time) || staff.time.length === 0) {
                            console.log('No staff.time found for staff:', staff.staff_name);
                            // สร้างข้อมูลว่างแทนการ return
                            const emptyTimeSlots = new Array(20).fill(0);
                            const emptySegments: { start: number; end: number; sum: number }[] = [];
                            const emptyTotal = 0;

                            // ใช้ solution_detail จาก equipment level
                            const solutionDetail = equipment.solution_detail || '';

                            vehicles.push({
                                id: equipment.Description || '',
                                registration: equipment.xVehicleID_c || '',
                                reporterName: staff.staff_name || '',
                                department: staff.department || '',
                                repairType: solutionDetail,
                                timeSlots: emptyTimeSlots,
                                segments: emptySegments,
                                total: emptyTotal,
                                remarks: staff.remark || '',
                            });
                            return;
                        } else {
                            for (const t of staff.time) {
                                const startAbs = parseClockToMinutes(t.datetime);
                                const durMin = parseDurationToMinutes(t.time);
                                const startClamped = Math.max(startAbs, DAY_START_MIN);
                                const endClamped = Math.min(startAbs + durMin, DAY_END_MIN);
                                if (endClamped <= startClamped) continue;

                                // เติมแบบ union ครั้งเดียว (30 นาที/ช่อง)
                                let s = Math.floor((startClamped - DAY_START_MIN) / 30);
                                const e = Math.ceil((endClamped - DAY_START_MIN) / 30); // exclusive
                                for (; s < e && s < 20; s++) timeSlots[s] = 30;
                            }
                        }

                        const segs = buildSegments(timeSlots, 30);
                        const total = segs.reduce((sum, g) => sum + g.sum, 0);

                        staff.time.forEach((timeEntry, index) => {
                            console.log(`Processing timeEntry ${index}:`, timeEntry);
                            const timeStr = timeEntry.time.toString();
                            const timeValue = typeof timeEntry.time === 'string'
                                ? parseFloat(timeEntry.time.replace(':', '.'))
                                : timeEntry.time;

                            // แปลง datetime เป็นชั่วโมง (เช่น "15.00" -> index 8)
                            const hour = parseFloat(timeEntry.datetime);
                            const slotIndex = Math.floor(hour) - 7; // 7.00 = index 0

                            console.log(`  - hour: ${hour}, slotIndex: ${slotIndex}`);

                            if (slotIndex >= 0 && slotIndex < 10) {
                                console.log(`  - Processing time entry: ${timeEntry.datetime} -> ${timeEntry.time}`);
                                // แปลงเวลาเป็นนาที
                                let minutes;
                                if (timeValue < 10) {
                                    // รูปแบบ "1" = 1 ชั่วโมง
                                    minutes = timeValue * 60;
                                    console.log(`  - timeValue: ${timeValue} (hours), minutes: ${minutes}`);
                                } else {
                                    // รูปแบบ "75.37" = 75 ชั่วโมง 37 นาที
                                    const hours = Math.floor(timeValue);
                                    const mins = Math.round((timeValue - hours) * 100);
                                    minutes = hours * 60 + mins;
                                    console.log(`  - timeValue: ${timeValue} (${hours}h ${mins}m), minutes: ${minutes}`);
                                }

                                // ตรวจสอบว่าเป็นช่วง 30 นาทีแรกหรือหลัง
                                const minutePart = (hour - Math.floor(hour)) * 60;
                                console.log(`  - minutePart: ${minutePart}`);

                                if (minutePart < 30) {
                                    // ช่วง 30 นาทีแรก (เช่น 15.00-15.30)
                                    const slotPosition = slotIndex * 2;
                                    timeSlots[slotPosition] += minutes; // ใช้ += เพื่อรวมข้อมูล
                                    console.log(`  - Added to slot ${slotPosition} (first 30min): ${minutes} minutes`);
                                } else {
                                    // ช่วง 30 นาทีหลัง (เช่น 15.30-16.00)
                                    const slotPosition = slotIndex * 2 + 1;
                                    timeSlots[slotPosition] += minutes; // ใช้ += เพื่อรวมข้อมูล
                                    console.log(`  - Added to slot ${slotPosition} (second 30min): ${minutes} minutes`);
                                }
                            } else {
                                console.log(`  - Time entry ${timeEntry.datetime} is outside range (7.00-17.00), slotIndex: ${slotIndex}`);
                            }
                        });

                        // ใช้ตัวเลข "30" ที่แสดงข้างบนมาเป็นตัวคำนวณ
                        for (let i = 0; i < timeSlots.length; i++) {
                            if (timeSlots[i] > 0) {
                                // ใช้ 30 นาทีต่อช่อง (ตามที่แสดงข้างบน)
                                timeSlots[i] = 30;
                            }
                        }

                        // สร้าง segments สำหรับการแสดงผลแบบต่อเนื่อง
                        const segments = [];
                        let currentSegment = null;

                        console.log('timeSlots after processing:', timeSlots);

                        for (let i = 0; i < timeSlots.length; i++) {
                            if (timeSlots[i] > 0) {
                                if (!currentSegment) {
                                    // เริ่ม segment ใหม่
                                    currentSegment = { start: i, end: i, sum: timeSlots[i] };
                                    console.log(`Starting new segment at index ${i}, sum: ${timeSlots[i]}`);
                                } else {
                                    // ขยาย segment ที่มีอยู่
                                    currentSegment.end = i;
                                    currentSegment.sum += timeSlots[i];
                                    console.log(`Extending segment to index ${i}, new sum: ${currentSegment.sum}`);
                                }
                            } else {
                                if (currentSegment) {
                                    // จบ segment ปัจจุบัน
                                    console.log(`Ending segment: start=${currentSegment.start}, end=${currentSegment.end}, sum=${currentSegment.sum}`);
                                    segments.push(currentSegment);
                                    currentSegment = null;
                                }
                            }
                        }

                        if (currentSegment) {
                            console.log(`Final segment: start=${currentSegment.start}, end=${currentSegment.end}, sum=${currentSegment.sum}`);
                            segments.push(currentSegment);
                        }

                        console.log('segments created:', segments);
                        console.log('segments length:', segments.length);
                        if (segments.length > 0) {
                            console.log('First segment:', segments[0]);
                        }

                        // ใช้ solution_detail จาก equipment level
                        const solutionDetail = equipment.solution_detail || '';

                        vehicles.push({
                            id: equipment.Description || '',
                            registration: equipment.xVehicleID_c || '',
                            reporterName: staff.staff_name || '',
                            department: staff.department || '',
                            repairType: solutionDetail,
                            timeSlots,
                            segments: segs,
                            total,
                            remarks: staff.remark || '',
                        });
                    });
                });

                if (vehicles.length > 0) {
                    const title = `${repairType.type_name || 'ไม่ระบุ'} : ${equipType.equipType_code || 'ไม่ระบุ'} | ${equipType.equipType_name || 'ไม่ระบุ'}`;
                    console.log('Adding section with title:', title, 'vehicles:', vehicles.length);
                    sections.push({
                        title: title,
                        vehicles: vehicles
                    });
                } else {
                    console.log('No vehicles found for equipType:', equipType.equipType_name);
                }
            });

            console.log('Final sections for repairType:', repairType.type_name, 'count:', sections.length);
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
        ? transformApiDataToTableData(apiData)
        : [];

    // ถ้ามี apiData ให้สร้างข้อมูลตามโครงสร้างจริง
    const simpleApiData = apiData && apiData.length > 0 ? apiData.flatMap((repairType, repairIndex) => {
        if (!repairType.equip_types || !Array.isArray(repairType.equip_types)) {
            return [];
        }

        return repairType.equip_types
            .filter(equipType => {
                // ตรวจสอบว่ามี equipments และมี staff_performance อย่างน้อย 1 ตัว
                if (!equipType.equipments || !Array.isArray(equipType.equipments) || equipType.equipments.length === 0) {
                    return false;
                }

                // ตรวจสอบว่ามี staff_performance ใน equipments อย่างน้อย 1 ตัว และมี staff_id
                return equipType.equipments.some(equipment =>
                    equipment.staff_performance &&
                    Array.isArray(equipment.staff_performance) &&
                    equipment.staff_performance.length > 0 &&
                    equipment.staff_performance.some(staff => staff.staff_id)
                );
            })
            .map((equipType, equipIndex) => {
                const title = `${repairType.type_name || ''} : ${equipType.equipType_code || ''} | ${equipType.equipType_name || ''}`;

                // สร้าง vehicles จาก equipments และ staff_performance
                const vehicles = equipType.equipments.flatMap((equipment, equipIdx) => {
                    // ถ้าไม่มี staff_performance หรือไม่มี staff_id ไม่ต้องแสดง
                    if (!equipment.staff_performance || !Array.isArray(equipment.staff_performance) || equipment.staff_performance.length === 0) {
                        return []; // ไม่แสดง equipment ที่ไม่มี staff_performance
                    }

                    // ตรวจสอบว่ามี staff_id ใน staff_performance อย่างน้อย 1 ตัว
                    const validStaffPerformance = equipment.staff_performance.filter(staff => staff.staff_id);
                    if (validStaffPerformance.length === 0) {
                        return []; // ไม่แสดง equipment ที่ไม่มี staff_id
                    }

                    // สร้างแถวสำหรับแต่ละ staff_performance ที่มี staff_id
                    return validStaffPerformance.map((staff, staffIdx) => ({
                        id: equipment.Description || '', // No. มาจาก Description
                        registration: equipment.xVehicleID_c || '', // ทะเบียนรถ/ทะเบียนเครื่องจักร มาจาก xVehicleID_c
                        reporterName: staff.staff_name || '', // ชื่อผู้แจ้งซ่อม มาจาก staff_performance.staff_name
                        department: staff.department || '',
                        repairType: equipment.solution_detail || '',
                        timeSlots: new Array(20).fill(0),
                        segments: [],
                        total: 0,
                        remarks: staff.remark || ''
                    }));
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
        const hourCount = 10; // 07:00–17:00 (ไม่เอา 17:00–18:00)

        if (timeSlotMode === '30-slots') {
            return {
                slotsPerHour: 30,            // 30 ช่อง/ชั่วโมง
                minutesPerSlot: 2,           // 2 นาที/ช่อง
                totalSlots: hourCount * 30,  // 10 ชม. x 30 = 300 ช่อง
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
                totalSlots: hourCount * 2,    // 10 ชม. x 2 = 20 ช่อง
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
                    return `${a}.00-${b}.00`; // 7.00-8.00 ... 16.00-17.00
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
    };

    useEffect(() => {
        const has = !loading && Array.isArray(viewData) && viewData.length > 0;
        onHasDataChange?.(has);
    }, [loading, viewData, onHasDataChange]);

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: `${60 + 220 + 120 + 160 + 140 + 280 + TOTAL_SLOTS * TIME_W + 60 + 60 + 120}px` }}>
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="grid bg-gray-100"
                        style={{
                            // 3 แถวสำหรับทั้งสองโหมด
                            gridTemplateRows: '48px 36px 36px',
                            // ที่ | ทะเบียน | No. | ชื่อ | แผนก | ลักษณะงาน | ช่วงเวลา | OT | รวม | หมายเหตุ
                            gridTemplateColumns:
                                `60px 220px 120px 160px 140px 280px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 60px 120px`,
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

                        {/* กลุ่มเวลาหัวแถวบนสุด รวม OT และ รวม */}
                        <div
                            className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center text-center bg-[#f2f2f2]"
                            style={{ gridColumn: `7 / ${10 + TOTAL_SLOTS}`, gridRow: '1 / 2' }}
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
                                    style={{ gridColumn: `${7 + i * 2} / ${7 + (i + 1) * 2}`, gridRow: '2 / 3' }}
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
                                    style={{ gridColumn: `${7 + i} / ${8 + i}`, gridRow: '2 / 3' }}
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
                                        style={{ gridColumn: `${7 + i * 2} / ${7 + i * 2 + 1}`, gridRow: '3 / 4' }}
                                    >
                                        <span className="text-xs font-bold select-none inline-block -rotate-90 leading-none">
                                            30
                                        </span>
                                    </div>
                                    {/* ตัวเลข 30 ตัวที่สอง */}
                                    <div
                                        className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                                        style={{ gridColumn: `${7 + i * 2 + 1} / ${7 + (i + 1) * 2}`, gridRow: '3 / 4' }}
                                    >
                                        <span className="text-xs font-bold select-none inline-block -rotate-90 leading-none">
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
                                    style={{ gridColumn: `${7 + i} / ${8 + i}`, gridRow: '3 / 4' }}
                                >
                                    <span className="text-xs font-bold select-none inline-block -rotate-90 leading-none">
                                        {SLOT_MIN}
                                    </span>
                                </div>
                            ))
                        )}

                        {/* OT (merge แถว 2–3) */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: `${7 + TOTAL_SLOTS} / ${8 + TOTAL_SLOTS}`, gridRow: '2 / 4' }}>
                            OT
                        </div>

                        {/* รวม: หัวบนแถว 2 + ค่ารวม 600 แนวตั้งแถวล่าง */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#bfbfbf]"
                            style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '2 / 3' }}>รวม</div>
                        <div className="border border-gray-300 bg-[#f2f2f2] flex items-center justify-center"
                            style={{ gridColumn: `${8 + TOTAL_SLOTS} / ${9 + TOTAL_SLOTS}`, gridRow: '3 / 4' }}>
                            <span className="text-xs font-bold select-none inline-block -rotate-90 leading-none">
                                {TOTAL_SLOTS * SLOT_MIN}
                            </span>
                        </div>

                        {/* หมายเหตุ ครอบ 3 แถว */}
                        <div className="border border-gray-300 font-bold text-sm p-2 flex items-center justify-center bg-[#f2f2f2]"
                            style={{ gridColumn: `${9 + TOTAL_SLOTS} / ${10 + TOTAL_SLOTS}`, gridRow: '1 / 4' }}>หมายเหตุ</div>
                    </div>

                    {/* ===== Content Area (placeholder for now) ===== */}
                    {/* ===== Content ===== */}
                    {loading ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">กำลังโหลด...</div>
                        // ) : data && data.length ? (
                        //     data.map((section, sIdx) => (
                    ) : viewData && Array.isArray(viewData) && viewData.length ? (
                        viewData.map((section, sIdx) => {
                            console.log('Rendering section:', sIdx, section);
                            if (!section || typeof section !== 'object') {
                                console.log('Section is invalid:', section);
                                return null;
                            }
                            return (
                                <div key={`sec-${sIdx}`} className="w-full">
                                    {/* แถวหัวเซคชัน (พื้นหลังสีส้มอ่อน) */}
                                    <div
                                        className="grid"
                                        style={{
                                            gridTemplateColumns:
                                                `60px 220px 120px 160px 140px 280px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 60px 120px`,
                                        }}
                                    >
                                        <div
                                            className="col-span-full border border-gray-300 bg-[#f8d9bf] text-sm font-semibold px-3 py-1"
                                            style={{ gridColumn: `1 / ${10 + TOTAL_SLOTS}` }}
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

                                        console.log('Rendering vehicle:', v.registration, 'segments:', segs, 'total:', total);

                                        return (
                                            <div
                                                key={`row-${sIdx}-${rIdx}`}
                                                className="grid"
                                                style={{
                                                    gridTemplateColumns:
                                                        `60px 220px 120px 160px 140px 280px repeat(${TOTAL_SLOTS}, ${TIME_W}px) 60px 60px 120px`,
                                                }}
                                            >
                                                {/* 1) ที่ */}
                                                <div className="border border-gray-300 px-2 flex items-center justify-center">
                                                    {rIdx + 1}
                                                </div>

                                                {/* 2) ทะเบียน */}
                                                <div className="border border-gray-300 px-2 flex items-center">
                                                    {v.registration}
                                                </div>

                                                {/* 3) No. (ถ้าไม่มีข้อมูลจริง ใช้ v.id แทน) */}
                                                <div className="border border-gray-300 px-2 flex items-center justify-center text-xs">
                                                    {v.id}
                                                </div>

                                                {/* 4) ชื่อผู้แจ้งซ่อม */}
                                                <div className="border border-gray-300 px-2 flex items-center">
                                                    {v.reporterName}
                                                </div>

                                                {/* 5) แผนก/ฝ่าย */}
                                                <div className="border border-gray-300 px-2 flex items-center">
                                                    {v.department}
                                                </div>

                                                {/* 6) ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ */}
                                                <div className="border border-gray-300 px-2 flex items-center text-xs leading-tight" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                                    {v.repairType}
                                                </div>

                                                {Array.from({ length: TOTAL_SLOTS }).map((_, j) => (
                                                    <div
                                                        key={`bg-${j}`}
                                                        className="border border-gray-300 bg-white flex items-center justify-center"
                                                        style={{ gridColumn: `${7 + j} / ${8 + j}`, gridRow: '1', minHeight: '2.5rem' }}
                                                    />
                                                ))}
                                                {segs.map((seg, idx) => {
                                                    const safeEnd = Math.min(seg.end, TOTAL_SLOTS - 1);
                                                    const colStart = 7 + seg.start;
                                                    const colEnd = 7 + safeEnd + 1;

                                                    return (
                                                        <div
                                                            key={`seg-${idx}`}
                                                            style={{
                                                                gridColumn: `${colStart} / ${colEnd}`, // ไม่ล้ำเข้า OT แล้ว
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
                                                <div className="border border-gray-300 flex items-center justify-center" style={{ minHeight: '2.5rem' }}></div>

                                                {/* รวม */}
                                                <div className="border border-gray-300 flex items-center justify-center font-bold" style={{ minHeight: '2.5rem' }}>
                                                    {total}
                                                </div>

                                                {/* หมายเหตุ */}
                                                <div className="border border-gray-300 px-2 flex items-center" style={{ minHeight: '2.5rem' }}>
                                                    {v.remarks}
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