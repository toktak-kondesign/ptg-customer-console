'use client';
import React, { useEffect, useRef, useState } from "react";
import { formatNumThousand } from '@/utils/numberUtils';

interface VehicleData {
    id: number;
    registration: string;
    number: string;
    name: string;
    operationSet: string;
    totalScore: number;
    averageScore: number;
    totalCount: number; // จำนวนครั้งที่ทำงาน
    running_no: number; // เพิ่ม field สำหรับ running_no
    /** scores for day 1..31 */
    dailyScores: number[];
    /** remarks for day 1..31 */
    dailyRemarks: Remark[][];
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

// API Response interfaces (updated for new structure)
interface UserGroup {
    id: string;
    text: string;
    orgUnitLowCode: string;
    orgUnitLowName: string;
    users: User[];
    userCount: number;
    create_date: string;
}

interface User {
    user_id: number;
    running_no: number;
    empCode: string;
    fullName: string;
    firstName_th: string;
    lastName_th: string;
    dailyScores: DailyScore[];
    totalScore: number;
    totalTasks: number;
}

interface DailyScore {
    assigned_date: string;
    total_score: number;
    task_count: number;
    remark?: Remark[];
    user_id: number;
}

interface Remark {
    id: number;
    user_id: number;
    comment_date: string;
    comment: string;
    comment_type: number;
    create_date: string;
    create_by: number;
}

interface ApiResponse {
    status: boolean;
    message: string;
    data: UserGroup[];
}

interface DataTableEvaluationScoreProps {
    data?: SectionData[];
    apiData?: UserGroup[]; // ข้อมูลจาก API (user groups)
    monthYear?: string; // format: "2025-02"
    loading?: boolean;
    onRemarkClick?: (employeeName: string, score: number, dayIndex: number, vehicleId: number) => void;
}


// ฟังก์ชันแปลงข้อมูล API เป็นรูปแบบที่ตารางใช้ได้
const transformApiData = (apiData: UserGroup[], monthYear: string, dayCount: number): SectionData[] => {
    if (!apiData || apiData.length === 0) return [];

    const sections: SectionData[] = [];

    apiData.forEach(userGroup => {
        // ตรวจสอบว่ามี users หรือไม่
        if (userGroup.users && userGroup.users.length > 0) {
            const vehicles: VehicleData[] = [];

            userGroup.users.forEach((user: User, index: number) => {
                // ตรวจสอบว่ามี dailyScores หรือไม่
                if (user.dailyScores && user.dailyScores.length > 0) {
                    // สร้าง dailyScores array สำหรับทุกวันในเดือน
                    const dailyScores = Array(dayCount).fill(0);
                    // สร้าง dailyRemarks array สำหรับทุกวันในเดือน
                    const dailyRemarks: Remark[][] = Array(dayCount).fill(null).map(() => []);

                    // แปลงข้อมูลจาก dailyScores เป็น dailyScores array
                    user.dailyScores.forEach((dailyScore: DailyScore) => {
                        try {
                            const date = new Date(dailyScore.assigned_date);
                            const dayIndex = date.getDate() - 1; // วันที่ 1 = index 0

                            if (dayIndex >= 0 && dayIndex < dayCount) {
                                dailyScores[dayIndex] = dailyScore.total_score || 0;
                                // เก็บข้อมูล remark สำหรับวันนี้
                                if (dailyScore.remark && dailyScore.remark.length > 0) {
                                    dailyRemarks[dayIndex] = dailyScore.remark;
                                }
                            }
                        } catch (error) {
                            console.warn('Error parsing date:', dailyScore.assigned_date, error);
                        }
                    });

                    // คำนวณ total score จากผลรวมของ dailyScores
                    const totalScore = dailyScores.reduce((sum, score) => sum + score, 0);

                    // คำนวณค่าเฉลี่ยจากผลรวมของ dailyScores หารด้วยจำนวนวันที่มีงาน (score > 0)
                    const workingDays = dailyScores.filter(score => score > 0).length;
                    const averageScore = workingDays > 0 ? totalScore / workingDays : 0;

                    vehicles.push({
                        id: parseInt(user.user_id.toString()) + index * 1000, // สร้าง unique ID
                        registration: user.empCode,
                        number: user.user_id.toString(),
                        name: user.fullName,
                        operationSet: userGroup.orgUnitLowName,
                        totalScore: totalScore,
                        averageScore: averageScore,
                        totalCount: user.totalTasks || 0,
                        running_no: user.running_no, // เพิ่ม running_no
                        dailyScores: dailyScores,
                        dailyRemarks: dailyRemarks
                    });
                }
            });

            // สร้าง section สำหรับแต่ละ user group ที่มี users
            if (vehicles.length > 0) {
                sections.push({
                    title: `${userGroup.orgUnitLowName}`,
                    vehicles: vehicles
                });
            }
        }
    });

    return sections;
};

// ฟังก์ชันสร้าง mock data ที่ปรับตามจำนวนวัน
const createMockData = (dayCount: number): SectionData[] => {
    return [
        {
            title: "ประเภทรถ/เครื่องจักร : ซ่อม/บริการ รถคอนกรีตผสม (A5)",
            vehicles: [
                {
                    id: 1,
                    registration: "70-5286",
                    number: "C1-21",
                    name: "นายศุภนิตย์ รัตนบุรี",
                    operationSet: "1",
                    totalScore: 95,
                    averageScore: 13.57,
                    totalCount: 7,
                    running_no: 1,
                    dailyScores: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10].slice(0, dayCount),
                    dailyRemarks: Array(dayCount).fill(null).map(() => []),
                },
                {
                    id: 2,
                    registration: "70-5287",
                    number: "C1-22",
                    name: "นายชำนงค์ ชายเขา",
                    operationSet: "2",
                    totalScore: 350,
                    averageScore: 14.58,
                    totalCount: 24,
                    running_no: 2,
                    dailyScores: [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15].slice(0, dayCount),
                    dailyRemarks: Array(dayCount).fill(null).map(() => []),
                },
                {
                    id: 3,
                    registration: "70-5288",
                    number: "C1-23",
                    name: "นายยุทธพงศ์ รัตนบุรี",
                    operationSet: "1",
                    totalScore: 338,
                    averageScore: 13.52,
                    totalCount: 25,
                    running_no: 3,
                    dailyScores: [12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12].slice(0, dayCount),
                    dailyRemarks: Array(dayCount).fill(null).map(() => []),
                },
                {
                    id: 4,
                    registration: "70-5289",
                    number: "C1-24",
                    name: "นายจงรักษ์ กาญจนา",
                    operationSet: "2",
                    totalScore: 248,
                    averageScore: 9.54,
                    totalCount: 26,
                    running_no: 4,
                    dailyScores: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8].slice(0, dayCount),
                    dailyRemarks: Array(dayCount).fill(null).map(() => []),
                },
            ],
        },
    ];
};

const DataTableEvaluationScore: React.FC<DataTableEvaluationScoreProps> = ({ data, apiData, monthYear, loading, onRemarkClick }) => {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const getDaysInMonth = (monthYear: string): number => {
        if (!monthYear) return 30; // default fallback

        try {
            const [year, month] = monthYear.split('-').map(Number);
            if (isNaN(year) || isNaN(month)) return 30;

            // สร้าง Date object สำหรับวันที่ 1 ของเดือนถัดไป แล้วลบ 1 วัน
            const nextMonth = new Date(year, month, 0);
            return nextMonth.getDate();
        } catch (error) {
            return 30; // fallback
        }
    }

    const dayCount = getDaysInMonth(monthYear || '');
    const tableRef = useRef<HTMLDivElement>(null);

    // เลือกข้อมูลที่จะแสดง: API data > data > ไม่มีข้อมูล
    let displayData: SectionData[] = [];
    let hasNoData = false;

    if (apiData && apiData.length > 0) {
        displayData = transformApiData(apiData, monthYear || '', dayCount);
        hasNoData = displayData.length === 0;
    } else if (data && data.length > 0) {
        displayData = data;
        // ตรวจสอบว่ามี vehicles จริงหรือไม่
        hasNoData = displayData.every(section => !section.vehicles || section.vehicles.length === 0);
    } else {
        hasNoData = true;
    }

    // helper: ชื่อเดือนแบบไทย + ปี พ.ศ.
    const formatThaiMonthYear = (yyyymm?: string) => {
        if (!yyyymm) {
            // ถ้าไม่มี monthYear ให้แสดงข้อความทั่วไป (ป้องกัน hydration error)
            return isClient ? (() => {
                const now = new Date();
                const y = now.getFullYear();
                const m = now.getMonth() + 1;
                const months = [
                    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
                    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
                ];
                return `เดือน ${months[m - 1]} ${y + 543}`;
            })() : 'เดือนปัจจุบัน';
        }
        const [yStr, mStr] = yyyymm.split("-");
        const y = Number(yStr), m = Number(mStr);
        if (isNaN(y) || isNaN(m) || m < 1 || m > 12) {
            // ถ้า monthYear ไม่ถูกต้อง ให้แสดงข้อความทั่วไป (ป้องกัน hydration error)
            return isClient ? (() => {
                const now = new Date();
                const currentY = now.getFullYear();
                const currentM = now.getMonth() + 1;
                const months = [
                    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
                    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
                ];
                return `เดือน ${months[currentM - 1]} ${currentY + 543}`;
            })() : 'เดือนปัจจุบัน';
        }
        const months = [
            "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
        ];
        return `เดือน ${months[m - 1]} ${y + 543}`;
    };

    const monthLabel = formatThaiMonthYear(monthYear);

    return (
        <div className="w-full overflow-x-auto">
            <div className="min-w-[1600px] relative">
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="
                            grid
                            [grid-template-rows:44px_34px]
                                bg-gray-100
                        "
                        style={{
                            gridTemplateColumns: `48px 192px 120px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                        }}
                    >
                        {/* ซ้าย 3 ช่อง (row-span 2) */}
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">
                            ลำดับ
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">
                            ชื่อ-นามสกุล
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">จำนวนครั้ง</div>

                        <div
                            className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center bg-[#dcedf3]"
                            style={{ gridColumn: `span ${dayCount} / span ${dayCount}` }}
                        >
                            {monthLabel}
                        </div>

                        {/* ขวาสุด 3 ช่อง (row-span 2) */}
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap bg-[#dcedf3]">
                            คะแนนรวม
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-2 flex items-center justify-center row-span-2 whitespace-nowrap bg-[#dcedf3]">
                            KPI
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap bg-[#dcedf3]">
                            ค่าเฉลี่ย
                        </div>

                        {/* แถวล่าง: วันที่ 1..N */}
                        {Array.from({ length: dayCount }, (_, i) => (
                            <div
                                key={i}
                                className="border border-gray-300 text-center font-bold text-xs p-1.5 flex items-center justify-center bg-[#dcedf3]"
                            >
                                {i + 1}
                            </div>
                        ))}
                    </div>

                    {/* ===== Sections ===== */}
                    {loading ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            <div className="flex flex-col items-center space-y-2">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                <p>กำลังโหลด...</p>
                            </div>
                        </div>
                    ) : hasNoData ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            ไม่พบข้อมูล
                        </div>
                    ) : (
                        displayData.map((section: SectionData, sectionIdx: number) => {
                            return (
                                <React.Fragment key={sectionIdx}>
                                    {/* section title */}
                                    <div
                                        className="grid"
                                        style={{
                                            gridTemplateColumns: `48px 192px 120px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                                        }}
                                    >
                                        <div
                                            className="
                                                col-span-3
                                                border-start border-gray-300
                                                text-left font-bold text-sm p-2
                                                bg-[#dcedf3]
                                                whitespace-nowrap
                                                "
                                        >
                                            {section.title}
                                        </div>
                                        <div
                                            className="border-b border-gray-300 bg-[#dcedf3]"
                                            style={{ gridColumn: `span ${dayCount + 3}` }}
                                        />
                                    </div>

                                    {/* vehicles */}
                                    {(section.vehicles || []).map((v: VehicleData, rowIndex: number) => {
                                        return (
                                            <div
                                                key={v.id}
                                                className="grid border-b border-gray-300"
                                                style={{
                                                    gridTemplateColumns: `48px 192px 120px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                                                }}
                                            >
                                                {/* ลำดับ */}
                                                <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center">
                                                    {rowIndex + 1}
                                                </div>

                                                {/* ชื่อ-นามสกุล */}
                                                <div className="border-r border-gray-300 text-sm p-2 flex items-center">
                                                    {v.name}
                                                </div>

                                                {/* จำนวนครั้งที่ทำงาน */}
                                                <div
                                                    className={`border-r border-gray-300 text-sm p-2 flex items-center justify-center ${v.totalCount > 0 ? 'cursor-pointer hover:bg-blue-50 text-black hover:text-blue-800' : 'text-black'
                                                        }`}
                                                    onClick={() => {
                                                        if (v.totalCount > 0) {
                                                            // คำนวณ start_date และ end_date จาก monthYear
                                                            let startDate = '';
                                                            let endDate = '';

                                                            if (monthYear) {
                                                                const [year, month] = monthYear.split('-').map(Number);
                                                                // ต้นเดือน
                                                                startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
                                                                // สิ้นเดือน
                                                                const lastDay = new Date(year, month, 0).getDate();
                                                                endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
                                                            }

                                                            const url = `/repair-service-waiting-send/detail?staff_id=${v.running_no}&start_date=${startDate}&end_date=${endDate}&status=4`;
                                                            window.open(url, '_blank');
                                                        }
                                                    }}
                                                    title={v.totalCount > 0 ? 'คลิกเพื่อดูรายละเอียด' : ''}
                                                >
                                                    {v.totalCount}
                                                </div>

                                                {/* คะแนนรายวัน */}
                                                {(v.dailyScores || []).map((score, dayIndex) => {
                                                    let bgColor = '';
                                                    let textColor = 'text-white'; // ตัวหนังสือสีขาว
                                                    let cursorClass = '';

                                                    if (score === 0) {
                                                        bgColor = 'bg-white'; // พื้นหลังขาวสำหรับคะแนน 0
                                                        textColor = 'text-black'; // ตัวหนังสือสีดำ
                                                        cursorClass = 'cursor-default';
                                                    } else if (score < 10) {
                                                        bgColor = 'bg-red-500'; // สีแดงสดสำหรับคะแนนต่ำกว่า 10
                                                        cursorClass = 'cursor-pointer hover:bg-red-600 transition-colors';
                                                    } else {
                                                        bgColor = 'bg-green-600'; // สีเขียวโทนสว่างสำหรับคะแนน 10 ขึ้นไป
                                                        cursorClass = 'cursor-pointer hover:bg-green-700 transition-colors';
                                                    }

                                                    // ตรวจสอบว่ามี remark หรือไม่
                                                    const hasRemarks = v.dailyRemarks && v.dailyRemarks[dayIndex] && v.dailyRemarks[dayIndex].length > 0;

                                                    return (
                                                        <div
                                                            key={dayIndex}
                                                            className={`border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center relative ${bgColor} ${textColor} ${cursorClass}`}
                                                            onClick={() => onRemarkClick?.(v.name, score, dayIndex, parseInt(v.number))}
                                                            title={score > 0 ? `คลิกเพื่อเพิ่ม remark วันที่ ${dayIndex + 1}` : ''}
                                                            data-clickable={score > 0 ? 'true' : 'false'}
                                                        >
                                                            {score > 0 ? score : '-'}
                                                            {/* Yellow indicator for remarks */}
                                                            {hasRemarks && (
                                                                <div className="absolute top-0 right-0 w-0 h-0 border-l-[12px] border-l-transparent border-t-[12px]" style={{ borderTopColor: '#feff00' }}></div>
                                                            )}
                                                        </div>
                                                    );
                                                })}

                                                {/* คะแนนรวม */}
                                                <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">
                                                    {formatNumThousand(v.totalScore)}
                                                </div>

                                                {/* KPI */}
                                                <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">
                                                    {(() => {
                                                        const month = parseInt(monthYear?.split('-')[1] || '1');
                                                        return month === 2 ? '240' : '260';
                                                    })()}
                                                </div>

                                                {/* ค่าเฉลี่ย */}
                                                <div className="text-center text-sm p-2 flex items-center justify-center font-semibold">
                                                    {v.averageScore.toFixed(1)}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* แถวสรุปสำหรับ section นี้ */}
                                    <div
                                        className="grid border-b-2 border-gray-400 bg-[#fac090] font-bold text-black"
                                        style={{
                                            gridTemplateColumns: `48px 192px 120px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                                        }}
                                    >
                                        {/* ลำดับ + ชื่อ-นามสกุล รวมกัน */}
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center col-span-2">
                                            รวมคะแนน
                                        </div>

                                        {/* จำนวนครั้งรวม */}
                                        <div className="border-r border-gray-300 text-sm p-2 flex items-center justify-center">
                                            {(section.vehicles || []).reduce((total, vehicle) => {
                                                if (!vehicle) return total;
                                                return total + (vehicle.totalCount || 0);
                                            }, 0)}
                                        </div>

                                        {/* คะแนนรวมรายวัน */}
                                        {Array.from({ length: dayCount }, (_, dayIndex) => {
                                            const dayTotal = (section.vehicles || []).reduce((total, vehicle) => {
                                                if (!vehicle || !vehicle.dailyScores) return total;
                                                return total + (vehicle.dailyScores[dayIndex] || 0);
                                            }, 0);

                                            return (
                                                <div
                                                    key={dayIndex}
                                                    className="border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center font-semibold"
                                                >
                                                    {Math.round(dayTotal)}
                                                </div>
                                            );
                                        })}

                                        {/* คะแนนรวมทั้งหมด */}
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">
                                            {formatNumThousand((section.vehicles || []).reduce((total, vehicle) => {
                                                if (!vehicle) return total;
                                                return total + (vehicle.totalScore || 0);
                                            }, 0))}
                                        </div>

                                        {/* KPI - เว้นว่างไว้ */}
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">

                                        </div>

                                        {/* ค่าเฉลี่ยทั้งหมด */}
                                        <div className="text-center text-sm p-2 flex items-center justify-center font-semibold bg-[#06b050] text-white">
                                            {(() => {
                                                const totalScore = (section.vehicles || []).reduce((total, vehicle) => {
                                                    if (!vehicle) return total;
                                                    return total + (vehicle.totalScore || 0);
                                                }, 0);

                                                // นับจำนวนวันที่มีงานจริงๆ (มีคะแนน > 0)
                                                const totalWorkingDays = (section.vehicles || []).reduce((total, vehicle) => {
                                                    if (!vehicle || !vehicle.dailyScores) return total;
                                                    return total + vehicle.dailyScores.filter(score => score > 0).length;
                                                }, 0);

                                                return totalWorkingDays > 0 ? (totalScore / totalWorkingDays).toFixed(1) : '0.0';
                                            })()}
                                        </div>
                                    </div>
                                </React.Fragment>
                            );
                        })
                    )}


                </div>
            </div>
        </div>
    );
};

export default DataTableEvaluationScore;
