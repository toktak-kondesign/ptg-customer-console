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
    totalCount: number;
    workingDays: number;
    running_no: number; // เพิ่ม field สำหรับ running_no
    /** scores for month 1..12 */
    monthlyScores: number[];
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

// API Response interfaces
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
    totalTasks?: number;
    taskNum?: string;
}

interface DailyScore {
    assigned_date: string;
    total_score: number;
    task_count: number;
}

interface DataTableEvaluationScoreYearlyProps {
    data: SectionData[];
    apiData: UserGroup[];
    year: string; // format: "2025"
    loading?: boolean;
    reportFormat?: string;
}

// ฟังก์ชันแปลงข้อมูล API เป็นรูปแบบที่ตารางใช้ได้
const transformApiDataYearly = (apiData: UserGroup[], year: string, reportFormat: string = 'performance'): SectionData[] => {
    if (!apiData || apiData.length === 0) return [];

    const sections: SectionData[] = [];

    apiData.forEach(userGroup => {
        if (userGroup.users && userGroup.users.length > 0) {
            const vehicles: VehicleData[] = [];

            userGroup.users.forEach((user: User, index: number) => {
                if (user.dailyScores && user.dailyScores.length > 0) {
                    // สร้าง monthlyScores array สำหรับ 12 เดือน
                    const monthlyScores = Array(12).fill(0);

                    // แปลงข้อมูลจาก dailyScores เป็น monthlyScores array
                    user.dailyScores.forEach((dailyScore: DailyScore) => {
                        try {
                            const date = new Date(dailyScore.assigned_date);
                            const monthIndex = date.getMonth(); // 0-11

                            if (monthIndex >= 0 && monthIndex < 12) {
                                monthlyScores[monthIndex] += reportFormat === 'tickets' ? (dailyScore.task_count || 0) : (dailyScore.total_score || 0);
                            }
                        } catch (error) {
                            console.warn('Error parsing date:', dailyScore.assigned_date, error);
                        }
                    });

                    // คำนวณ total score จากผลรวมของ monthlyScores
                    const totalScore = monthlyScores.reduce((sum, score) => sum + score, 0);

                    // คำนวณค่าเฉลี่ยจากผลรวมของ monthlyScores หารด้วยจำนวนเดือนที่มีงาน (score > 0)
                    const workingMonths = monthlyScores.filter(score => score > 0).length;
                    const averageScore = workingMonths > 0 ? totalScore / workingMonths : 0;

                    vehicles.push({
                        id: parseInt(user.user_id.toString()) + index * 1000,
                        registration: user.empCode,
                        number: user.user_id.toString(),
                        name: user.fullName,
                        operationSet: userGroup.orgUnitLowName,
                        totalScore: totalScore,
                        averageScore: averageScore,
                        totalCount: user.taskNum ? parseInt(user.taskNum) : 0,
                        workingDays: workingMonths,
                        running_no: user.running_no, // เพิ่ม running_no
                        monthlyScores: monthlyScores
                    });
                }
            });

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

const DataTableEvaluationScoreYearly: React.FC<DataTableEvaluationScoreYearlyProps> = ({ data, apiData, year, loading, reportFormat = 'performance' }) => {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const tableRef = useRef<HTMLDivElement>(null);

    // เลือกข้อมูลที่จะแสดง: API data > data > ไม่มีข้อมูล
    let displayData: SectionData[] = [];
    let hasNoData = false;

    if (apiData && apiData.length > 0) {
        displayData = transformApiDataYearly(apiData, year || '', reportFormat);
        hasNoData = displayData.length === 0;
    } else if (data && data.length > 0) {
        displayData = data;
        hasNoData = displayData.every(section => !section.vehicles || section.vehicles.length === 0);
    } else {
        hasNoData = true;
    }

    // helper: ชื่อปีแบบไทย + ปี พ.ศ.
    const formatThaiYear = (year: string): string => {
        if (!year) {
            return isClient ? (() => {
                const now = new Date();
                const currentY = now.getFullYear();
                return `ปี ${currentY + 543}`;
            })() : 'ปีปัจจุบัน';
        }

        const yStr = year.split('-')[0] || year;
        const y = Number(yStr);
        if (isNaN(y)) {
            return isClient ? (() => {
                const now = new Date();
                const currentY = now.getFullYear();
                return `ปี ${currentY + 543}`;
            })() : 'ปีปัจจุบัน';
        }
        return `ปี ${y + 543}`;
    };

    const yearLabel = formatThaiYear(year);

    return (
        <div className="w-full overflow-x-auto">
            <div className="min-w-[1200px] relative">
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="
                            grid
                            [grid-template-rows:44px_34px]
                                bg-gray-100
                        "
                        style={{
                            gridTemplateColumns: `48px 192px 120px repeat(12, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                        }}
                    >
                        {/* ซ้าย 3 ช่อง (row-span 2) */}
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">
                            ลำดับ
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">
                            ชื่อ-นามสกุล
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">
                            {reportFormat === 'tickets' ? 'จำนวนครั้งสะสม' : 'จำนวนครั้ง'}
                        </div>

                        <div
                            className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center bg-[#dcedf3]"
                            style={{ gridColumn: `span 12 / span 12` }}
                        >
                            {yearLabel}
                        </div>

                        {/* ขวาสุด 3 ช่อง (row-span 2) */}
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap bg-[#dcedf3]">
                            {reportFormat === 'tickets' ? 'รวมจำนวนครั้ง' : 'คะแนนรวม'}
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-2 flex items-center justify-center row-span-2 leading-tight bg-[#dcedf3]">
                            จำนวนวันทำงาน
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap bg-[#dcedf3]">
                            ค่าเฉลี่ย
                        </div>

                        {/* แถวล่าง: เดือน ม.ค..ธ.ค. */}
                        {['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'].map((monthName, i) => (
                            <div
                                key={i}
                                className="border border-gray-300 text-center font-bold text-xs p-1.5 flex items-center justify-center bg-[#dcedf3]"
                            >
                                {monthName}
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
                                            gridTemplateColumns: `48px 192px 120px repeat(12, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                                        }}
                                    >
                                        <div
                                            className="
                                                col-span-3
                                                border-start border-gray-300
                                                text-left font-bold text-sm p-2
                                                bg-[#fac090]
                                                whitespace-nowrap
                                                "
                                        >
                                            {section.title}
                                        </div>
                                        <div
                                            className="border-b border-gray-300 bg-[#fac090]"
                                            style={{ gridColumn: `span 15` }}
                                        />
                                    </div>

                                    {/* vehicles */}
                                    {(section.vehicles || []).map((v: VehicleData, rowIndex: number) => {
                                        return (
                                            <div
                                                key={v.id}
                                                className="grid border-b border-gray-300"
                                                style={{
                                                    gridTemplateColumns: `48px 192px 120px repeat(12, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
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
                                                            // คำนวณ start_date และ end_date จาก year
                                                            let startDate = '';
                                                            let endDate = '';

                                                            if (year) {
                                                                const yearNum = parseInt(year);
                                                                // ต้นปี
                                                                startDate = `${yearNum}-01-01`;
                                                                // สิ้นปี
                                                                endDate = `${yearNum}-12-31`;
                                                            }

                                                            const url = `/repair-service-waiting-send/detail?staff_id=${v.running_no}&start_date=${startDate}&end_date=${endDate}&status=4`;
                                                            window.open(url, '_blank');
                                                        }
                                                    }}
                                                    title={v.totalCount > 0 ? 'คลิกเพื่อดูรายละเอียด' : ''}
                                                >
                                                    {v.totalCount}
                                                </div>

                                                {/* คะแนนรายเดือน */}
                                                {(v.monthlyScores || []).map((score, monthIndex) => {
                                                    let bgColor = '';
                                                    let textColor = 'text-white'; // ตัวหนังสือสีขาว

                                                    if (score === 0) {
                                                        bgColor = 'bg-white'; // พื้นหลังขาวสำหรับคะแนน 0
                                                        textColor = 'text-black'; // ตัวหนังสือสีดำ
                                                    } else {
                                                        // เดือนกุมภาพันธ์ (index 1) ใช้เกณฑ์ 240, เดือนอื่นใช้ 260
                                                        const threshold = monthIndex === 1 ? 240 : 260;

                                                        if (score < threshold) {
                                                            bgColor = 'bg-red-500'; // สีแดงสดสำหรับคะแนนต่ำกว่าเกณฑ์
                                                        } else {
                                                            bgColor = 'bg-green-600'; // สีเขียวโทนสว่างสำหรับคะแนนตามเกณฑ์ขึ้นไป
                                                        }
                                                    }

                                                    return (
                                                        <div
                                                            key={monthIndex}
                                                            className={`border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center ${bgColor} ${textColor}`}
                                                        >
                                                            {score > 0 ? score : '-'}
                                                        </div>
                                                    );
                                                })}

                                                {/* คะแนนรวม */}
                                                <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">
                                                    {formatNumThousand(v.totalScore)}
                                                </div>

                                                {/* จำนวนวันทำงาน */}
                                                <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">
                                                    {v.workingDays || 0}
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
                                            gridTemplateColumns: `48px 192px 120px repeat(12, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`,
                                        }}
                                    >
                                        {/* ลำดับ + ชื่อ-นามสกุล รวมกัน */}
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center col-span-2">
                                            {reportFormat === 'tickets' ? 'รวมจำนวนครั้ง' : 'รวมคะแนน'}
                                        </div>

                                        {/* จำนวนครั้งรวม */}
                                        <div className="border-r border-gray-300 text-sm p-2 flex items-center justify-center">
                                            {(section.vehicles || []).reduce((total, vehicle) => {
                                                if (!vehicle) return total;
                                                return total + (vehicle.totalCount || 0);
                                            }, 0)}
                                        </div>

                                        {/* คะแนนรวมรายเดือน */}
                                        {Array.from({ length: 12 }, (_, monthIndex) => {
                                            const monthTotal = (section.vehicles || []).reduce((total, vehicle) => {
                                                if (!vehicle || !vehicle.monthlyScores) return total;
                                                return total + (vehicle.monthlyScores[monthIndex] || 0);
                                            }, 0);

                                            return (
                                                <div
                                                    key={monthIndex}
                                                    className="border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center font-semibold"
                                                >
                                                    {Math.round(monthTotal)}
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

                                        {/* จำนวนวันทำงาน (รวม) */}
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">
                                            {(section.vehicles || []).reduce((total, vehicle) => total + (vehicle.workingDays || 0), 0)}
                                        </div>

                                        {/* ค่าเฉลี่ยทั้งหมด */}
                                        <div className="text-center text-sm p-2 flex items-center justify-center font-semibold bg-[#06b050] text-white">
                                            {(() => {
                                                const totalScore = (section.vehicles || []).reduce((total, vehicle) => {
                                                    if (!vehicle) return total;
                                                    return total + (vehicle.totalScore || 0);
                                                }, 0);

                                                // นับจำนวนเดือนที่มีงานจริงๆ (มีคะแนน > 0)
                                                const totalWorkingMonths = (section.vehicles || []).reduce((total, vehicle) => {
                                                    if (!vehicle || !vehicle.monthlyScores) return total;
                                                    return total + vehicle.monthlyScores.filter(score => score > 0).length;
                                                }, 0);

                                                return totalWorkingMonths > 0 ? (totalScore / totalWorkingMonths).toFixed(1) : '0.0';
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

export default DataTableEvaluationScoreYearly;