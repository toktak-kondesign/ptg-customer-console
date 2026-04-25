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
    assessmentCount?: number; // จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว
    workingDays: number;
    running_no: number; // เพิ่ม field สำหรับ running_no
    /** scores for day 1..31 */
    dailyScores: number[];
    /** stars for day 1..31 (for satisfaction report) */
    dailyStars?: number[];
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
    orgUnitLowName: string;
    users: User[];
}

interface User {
    user_id: string;
    fullName: string;
    empCode: string;
    running_no: number;
    totalTasks?: number;
    taskNum?: string; // from list-by-month
    dailyScores: DailyScore[];
}

interface DailyScore {
    assigned_date: string;
    total_score: number;
    task_count: number;
    ticket_no_assign?: {
        ticket_no: string;
        is_assessment: number;
        total_score: number;
        assessment_star: number;
    }[];
    remark: Remark[];
    is_assessment?: number;
    assessment_star?: number;
}

interface Remark {
    remark_id: number;
    remark_text: string;
    created_at: string;
    created_by_name: string;
}

interface DataTableEvaluationScoreProps {
    data?: SectionData[];
    apiData?: UserGroup[];
    monthYear?: string;
    loading?: boolean;
    onRemarkClick?: (name: string, score: number, dayIndex: number, userId: number) => void;
    reportFormat?: 'performance' | 'tickets' | 'satisfaction'; // เพิ่มตัวเลือกรูปแบบรายงาน
}

// ฟังก์ชันแปลงข้อมูลจาก API เป็น SectionData[] แบบ Mockup
export const transformApiData = (apiGroups: UserGroup[], monthYear: string, dayCount: number, reportFormat: string = 'performance'): SectionData[] => {
    const sections: SectionData[] = [];

    apiGroups.forEach((userGroup) => {
        if (userGroup.users && userGroup.users.length > 0) {
            const vehicles: VehicleData[] = [];

            userGroup.users.forEach((user, index) => {
                if (user.dailyScores && user.dailyScores.length > 0) {
                    const dailyScores = Array(dayCount).fill(0);
                    const dailyRemarks: Remark[][] = Array(dayCount).fill(null).map(() => []);
                    const dailyStars = Array(dayCount).fill(0);
                    let assessmentCount = 0;

                    user.dailyScores.forEach((dailyScore: DailyScore) => {
                        try {
                            const date = new Date(dailyScore.assigned_date);
                            const monthIndex = date.getMonth();
                            const currentMonth = new Date(monthYear + '-01').getMonth();

                            if (monthIndex === currentMonth) {
                                const dayIndex = date.getDate() - 1;
                                if (dayIndex >= 0 && dayIndex < dayCount) {
                                    dailyScores[dayIndex] = reportFormat === 'tickets' ? (dailyScore.task_count || 0) : (dailyScore.total_score || 0);
                                    
                                    // คำนวณจำนวนการประเมินและดาวจาก ticket_no_assign
                                    let dayStars = 0;
                                    let dayAssessmentCount = 0;
                                    
                                    if (dailyScore.ticket_no_assign && Array.isArray(dailyScore.ticket_no_assign)) {
                                        dailyScore.ticket_no_assign.forEach(ticket => {
                                            if (ticket.is_assessment === 1) {
                                                dayStars += Number(ticket.assessment_star || 0);
                                                dayAssessmentCount += 1;
                                            }
                                        });
                                    } else {
                                        // Fallback ถ้าไม่มี ticket_no_assign มาให้
                                        dayStars = Number(dailyScore.assessment_star || 0);
                                        dayAssessmentCount = dailyScore.is_assessment === 1 ? 1 : 0;
                                    }

                                    dailyStars[dayIndex] = dayStars;
                                    assessmentCount += dayAssessmentCount;
                                    
                                    // เก็บข้อมูล remark สำหรับวันนี้
                                    if (dailyScore.remark && dailyScore.remark.length > 0) {
                                        dailyRemarks[dayIndex] = dailyScore.remark;
                                    }
                                }
                            }
                        } catch (error) {
                            console.warn('Error parsing date:', dailyScore.assigned_date, error);
                        }
                    });

                    // คำนวณ total score
                    let totalScore = 0;
                    if (reportFormat === 'satisfaction') {
                        totalScore = dailyStars.reduce((sum, stars) => sum + stars, 0);
                    } else {
                        totalScore = dailyScores.reduce((sum, score) => sum + score, 0);
                    }

                    // คำนวณค่าเฉลี่ย
                    let averageScore = 0;
                    if (reportFormat === 'satisfaction') {
                        // สำหรับความพึงพอใจ หารด้วยจำนวนการประเมิน
                        averageScore = (assessmentCount || 0) > 0 ? totalScore / assessmentCount : 0;
                    } else {
                        // สำหรับอื่นๆ หารด้วยจำนวนวันทำงาน
                        const workingDaysInRows = dailyScores.filter(score => score > 0).length;
                        averageScore = workingDaysInRows > 0 ? totalScore / workingDaysInRows : 0;
                    }

                    vehicles.push({
                        id: parseInt(user.user_id.toString()) + index * 1000,
                        registration: user.empCode,
                        number: user.user_id.toString(),
                        name: user.fullName,
                        operationSet: userGroup.orgUnitLowName,
                        totalScore: totalScore,
                        averageScore: averageScore,
                        totalCount: user.taskNum ? parseInt(user.taskNum) : (user.totalTasks || 0),
                        assessmentCount: assessmentCount,
                        workingDays: dailyScores.filter(score => score > 0).length,
                        running_no: user.running_no,
                        dailyScores: dailyScores,
                        dailyStars: dailyStars,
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
            title: "หน่วยงานซ่อมบำรุงรักษาปากโมก",
            vehicles: [
                {
                    id: 1,
                    registration: "70-5286",
                    number: "C1-21",
                    name: "นายอนุชา มะลิแก้ว",
                    operationSet: "1",
                    totalScore: 325,
                    averageScore: 12.5,
                    totalCount: 26,
                    workingDays: 26,
                    running_no: 1,
                    dailyScores: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10].concat(Array(dayCount - 26).fill(0)),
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
                    workingDays: 24,
                    running_no: 2,
                    dailyScores: [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15].concat(Array(dayCount - 24).fill(0)),
                    dailyRemarks: Array(dayCount).fill(null).map(() => []),
                },
            ],
        },
    ];
};

const DataTableEvaluationScore: React.FC<DataTableEvaluationScoreProps> = ({ data, apiData, monthYear, loading, onRemarkClick, reportFormat = 'performance' }) => {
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
        displayData = transformApiData(apiData, monthYear || '', dayCount, reportFormat);
        hasNoData = displayData.length === 0;
    } else if (data && data.length > 0) {
        displayData = data;
        hasNoData = displayData.every(section => !section.vehicles || section.vehicles.length === 0);
    } else {
        hasNoData = true;
    }

    const formatThaiMonthYear = (yyyymm?: string) => {
        if (!yyyymm) return 'เดือนปัจจุบัน';
        const [yStr, mStr] = yyyymm.split("-");
        const y = Number(yStr), m = Number(mStr);
        if (isNaN(y) || isNaN(m)) return 'เดือนปัจจุบัน';
        const months = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
        return `เดือน ${months[m - 1]} ${y + 543}`;
    };

    const monthLabel = formatThaiMonthYear(monthYear);

    // กำหนดการแบ่งคอลัมน์ของ Grid
    const getGridColumns = () => {
        if (reportFormat === 'satisfaction') {
            return `48px 192px 100px 140px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 120px 120px`;
        }
        if (reportFormat === 'tickets') {
            return `48px 192px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 120px 120px`;
        }
        return `48px 192px 120px repeat(${dayCount}, minmax(var(--day-column-min-width, 48px), 1fr)) 140px 80px 140px`;
    };

    return (
        <div className="w-full overflow-x-auto">
            <div className="min-w-[1600px] relative">
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="grid [grid-template-rows:44px_34px] bg-gray-100"
                        style={{ gridTemplateColumns: getGridColumns() }}
                    >
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">ลำดับ</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 bg-[#dcedf3]">ชื่อ-นามสกุล</div>
                        {reportFormat !== 'tickets' && (
                            <div className="border border-gray-300 text-center font-bold text-xs md:text-sm p-1 flex items-center justify-center row-span-2 bg-[#dcedf3] leading-tight">
                                จำนวนใบแจ้งซ่อม
                            </div>
                        )}
                        {reportFormat === 'satisfaction' && (
                            <div className="border border-gray-300 text-center font-bold text-xs md:text-sm p-1 flex items-center justify-center row-span-2 bg-[#dcedf3] leading-tight">
                                จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว
                            </div>
                        )}
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center bg-[#dcedf3]" style={{ gridColumn: `span ${dayCount}` }}>
                            {monthLabel}
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap bg-[#dcedf3]">
                            {reportFormat === 'tickets' ? 'รวม' : 'คะแนนรวม'}
                        </div>
                        {(reportFormat !== 'satisfaction' && reportFormat !== 'tickets') && (
                            <div className="border border-gray-300 text-center font-bold text-xs md:text-sm p-1 flex items-center justify-center row-span-2 bg-[#dcedf3] leading-tight">
                                {reportFormat === 'performance' ? 'จำนวนวันทำงาน' : 'KPI'}
                            </div>
                        )}
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm p-1 flex items-center justify-center row-span-2 bg-[#dcedf3] leading-tight">
                            {reportFormat === 'tickets' ? 'ค่าเฉลี่ย/วัน' : (reportFormat === 'performance' ? 'ค่าเฉลี่ย/วัน/คน' : 'ค่าเฉลี่ย')}
                        </div>
                        {Array.from({ length: dayCount }, (_, i) => (
                            <div key={i} className="border border-gray-300 text-center font-bold text-xs p-1.5 flex items-center justify-center bg-[#dcedf3]">{i + 1}</div>
                        ))}
                    </div>

                    {/* ===== Data ===== */}
                    {loading ? (
                        <div className="text-center py-8 text-gray-500 font-semibold"><div className="flex flex-col items-center space-y-2"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div><p>กำลังโหลด...</p></div></div>
                    ) : hasNoData ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">ไม่พบข้อมูล</div>
                    ) : (
                        displayData.map((section, sectionIdx) => (
                            <React.Fragment key={sectionIdx}>
                                {/* Section Title */}
                                <div className="grid" style={{ gridTemplateColumns: getGridColumns() }}>
                                    <div className={`border-start border-gray-300 text-left font-bold text-sm p-2 bg-[#fac090] whitespace-nowrap ${reportFormat === 'tickets' ? 'col-span-2' : 'col-span-3'}`}>{section.title}</div>
                                    {reportFormat === 'satisfaction' && <div className="border-b border-gray-300 bg-[#fac090]" />}
                                    <div className="border-b border-gray-300 bg-[#fac090]" style={{ gridColumn: `span ${dayCount + (reportFormat === 'satisfaction' ? 2 : (reportFormat === 'tickets' ? 2 : 3))}` }} />
                                </div>

                                {/* Vehicles */}
                                {section.vehicles.map((v, rowIndex) => (
                                    <div key={v.id} className="grid border-b border-gray-300" style={{ gridTemplateColumns: getGridColumns() }}>
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center">{rowIndex + 1}</div>
                                        <div className="border-r border-gray-300 text-sm p-2 flex items-center">{v.name}</div>
                                        {reportFormat !== 'tickets' && (
                                            <div
                                                data-clickable="true"
                                                className={`border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center text-black ${v.totalCount > 0 ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                                                onClick={() => {
                                                    if (v.totalCount > 0) {
                                                        const [year, month] = (monthYear || '').split('-');
                                                        const startDate = `${year}-${month}-01`;
                                                        const endDate = `${year}-${month}-${dayCount}`;
                                                        const url = `/repair-service-waiting-send/detail?staff_id=${v.running_no}&start_date=${startDate}&end_date=${endDate}&status=4`;
                                                        window.open(url, '_blank');
                                                    }
                                                }}
                                                title={v.totalCount > 0 ? 'คลิกเพื่อดูรายละเอียด' : ''}
                                            >
                                                {v.totalCount}
                                            </div>
                                        )}
                                        {reportFormat === 'satisfaction' && (
                                            <div 
                                                data-clickable="true"
                                                className={`border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center text-black ${(v.assessmentCount || 0) > 0 ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                                                onClick={() => {
                                                    if ((v.assessmentCount || 0) > 0) {
                                                        const [year, month] = (monthYear || '').split('-');
                                                        const startDate = `${year}-${month}-01`;
                                                        const dayCount = new Date(parseInt(year), parseInt(month), 0).getDate();
                                                        const endDate = `${year}-${month}-${dayCount.toString().padStart(2, '0')}`;
                                                        const url = `/repair-service-waiting-send/detail?staff_id=${v.running_no}&start_date=${startDate}&end_date=${endDate}&status=4&is_assessment=`;
                                                        window.open(url, '_blank');
                                                    }
                                                }}
                                                title={(v.assessmentCount || 0) > 0 ? 'คลิกเพื่อดูรายละเอียด' : ''}
                                            >
                                                {v.assessmentCount || 0}
                                            </div>
                                        )}
                                        {Array.from({ length: dayCount }, (_, dayIndex) => {
                                            const score = v.dailyScores[dayIndex] || 0;
                                            const starCount = v.dailyStars?.[dayIndex] || 0;
                                            const displayVal = reportFormat === 'satisfaction' ? (starCount > 0 ? starCount : '-') : (score > 0 ? score : '-');
                                            
                                            let bgColor = 'bg-white';
                                            let textColor = 'text-black';
                                            let cursorClass = 'cursor-default';

                                            if (reportFormat === 'performance' && score > 0) {
                                                textColor = 'text-white';
                                                if (score < 10) {
                                                    bgColor = 'bg-red-500';
                                                    cursorClass = 'cursor-pointer hover:bg-red-600';
                                                } else {
                                                    bgColor = 'bg-green-600';
                                                    cursorClass = 'cursor-pointer hover:bg-green-700';
                                                }
                                            } else if (reportFormat === 'tickets' && score > 0) {
                                                cursorClass = 'cursor-pointer hover:bg-blue-50 hover:text-blue-600';
                                            } else if (reportFormat === 'satisfaction' && starCount > 0) {
                                                cursorClass = 'cursor-pointer hover:bg-blue-50 hover:text-blue-600';
                                            }

                                            const hasRemarks = v.dailyRemarks[dayIndex]?.length > 0;

                                            return (
                                                <div
                                                    key={dayIndex}
                                                    data-clickable="true"
                                                    className={`border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center relative ${bgColor} ${textColor} ${cursorClass}`}
                                                    onClick={() => {
                                                        if (reportFormat === 'tickets' && score > 0) {
                                                            const [year, month] = (monthYear || '').split('-');
                                                            const dayStr = (dayIndex + 1).toString().padStart(2, '0');
                                                            const dayDate = `${year}-${month}-${dayStr}`;
                                                            const url = `/repair-service-waiting-send/detail?staff_id=${v.running_no}&start_date=${dayDate}&end_date=${dayDate}`;
                                                            window.open(url, '_blank');
                                                        } else if (score > 0 || starCount > 0) {
                                                            onRemarkClick?.(v.name, reportFormat === 'satisfaction' ? starCount : score, dayIndex, parseInt(v.number));
                                                        }
                                                    }}
                                                    title={reportFormat === 'tickets' && score > 0 ? 'คลิกเพื่อดูรายละเอียดใบแจ้งซ่อม' : ''}
                                                >
                                                    {displayVal}
                                                    {hasRemarks && reportFormat !== 'satisfaction' && (
                                                        <div className="absolute top-0 right-0 w-0 h-0 border-l-[12px] border-l-transparent border-t-[12px]" style={{ borderTopColor: '#feff00' }}></div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        <div
                                            className={`border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold text-black ${reportFormat === 'tickets' && v.totalScore > 0 ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                                            onClick={() => {
                                                if (reportFormat === 'tickets' && v.totalScore > 0) {
                                                    const [year, month] = (monthYear || '').split('-');
                                                    const startDate = `${year}-${month}-01`;
                                                    const dayCount = new Date(parseInt(year), parseInt(month), 0).getDate();
                                                    const endDate = `${year}-${month}-${dayCount.toString().padStart(2, '0')}`;
                                                    const url = `/repair-service-waiting-send/detail?staff_id=${v.running_no}&start_date=${startDate}&end_date=${endDate}`;
                                                    window.open(url, '_blank');
                                                }
                                            }}
                                            title={reportFormat === 'tickets' && v.totalScore > 0 ? 'คลิกเพื่อดูรายละเอียดใบแจ้งซ่อม' : ''}
                                        >
                                            {formatNumThousand(v.totalScore, (reportFormat === 'satisfaction' || reportFormat === 'tickets') ? 0 : 2)}
                                        </div>
                                        {(reportFormat !== 'satisfaction' && reportFormat !== 'tickets') && (
                                            <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">{v.workingDays}</div>
                                        )}
                                        <div className="text-center text-sm p-2 flex items-center justify-center font-semibold">{v.averageScore.toFixed(1)}</div>
                                    </div>
                                ))}

                                {/* Summary Row */}
                                <div className="grid border-b-2 border-gray-400 bg-[#fac090] font-bold text-black" style={{ gridTemplateColumns: getGridColumns() }}>
                                    <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center col-span-2">
                                        {reportFormat === 'tickets' ? 'รวมใบแจ้งซ่อม' : 'รวมคะแนน'}
                                    </div>
                                    {reportFormat !== 'tickets' && (
                                        <div className="border-r border-gray-300 text-sm p-2 flex items-center justify-center">{section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0)}</div>
                                    )}
                                    {reportFormat === 'satisfaction' && (
                                        <div className="border-r border-gray-300 text-sm p-2 flex items-center justify-center">{section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0)}</div>
                                    )}
                                    {Array.from({ length: dayCount }, (_, dayIndex) => {
                                        const dayTotal = section.vehicles.reduce((sum, v) => {
                                            const val = reportFormat === 'satisfaction' ? (v.dailyStars?.[dayIndex] || 0) : (v.dailyScores[dayIndex] || 0);
                                            return sum + val;
                                        }, 0);
                                        return <div key={dayIndex} className="border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center">{reportFormat === 'satisfaction' ? dayTotal : Math.round(dayTotal)}</div>;
                                    })}
                                    <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">{formatNumThousand(section.vehicles.reduce((sum, v) => sum + v.totalScore, 0))}</div>
                                    {(reportFormat !== 'satisfaction' && reportFormat !== 'tickets') && (
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">{section.vehicles.reduce((sum, v) => sum + v.workingDays, 0)}</div>
                                    )}
                                    <div className="text-center text-sm p-2 flex items-center justify-center font-semibold bg-[#06b050] text-white">
                                        {(() => {
                                            const totalScoreSum = section.vehicles.reduce((sum, v) => sum + v.totalScore, 0);
                                            if (reportFormat === 'satisfaction') {
                                                const totalAssessments = section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0);
                                                return totalAssessments > 0 ? (totalScoreSum / totalAssessments).toFixed(1) : '0.0';
                                            } else {
                                                const totalWorkingDays = section.vehicles.reduce((sum, v) => sum + v.workingDays, 0);
                                                return totalWorkingDays > 0 ? (totalScoreSum / totalWorkingDays).toFixed(1) : '0.0';
                                            }
                                        })()}
                                    </div>
                                </div>

                                {reportFormat !== 'tickets' && (
                                    /* Summary Average Row */
                                    <div className="grid border-b-2 border-gray-400 bg-[#fac090] font-bold text-black" style={{ gridTemplateColumns: getGridColumns() }}>
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center col-span-2">
                                            {reportFormat === 'satisfaction' ? 'รวมคะแนนความพึงพอใจ (เฉลี่ย)' : 'รวมคะแนน (เฉลี่ย)'}
                                        </div>
                                        <div className="border-r border-gray-300 text-sm p-2 flex items-center justify-center">{section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0) / section.vehicles.length).toFixed(1) : '0.0'}</div>
                                        {reportFormat === 'satisfaction' && (
                                            <div className="border-r border-gray-300 text-sm p-2 flex items-center justify-center">{section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0) / section.vehicles.length).toFixed(1) : '0.0'}</div>
                                        )}
                                        {Array.from({ length: dayCount }, (_, dayIndex) => {
                                            const vehiclesWithData = section.vehicles.filter(v => 
                                                reportFormat === 'satisfaction' 
                                                    ? (v.dailyStars?.[dayIndex] || 0) > 0 
                                                    : (v.dailyScores[dayIndex] || 0) > 0
                                            );
                                            const dayTotal = section.vehicles.reduce((sum, v) => {
                                                const val = reportFormat === 'satisfaction' ? (v.dailyStars?.[dayIndex] || 0) : (v.dailyScores[dayIndex] || 0);
                                                return sum + val;
                                            }, 0);
                                            return <div key={dayIndex} className="border-r border-gray-300 text-center text-sm p-1.5 flex items-center justify-center">{vehiclesWithData.length > 0 ? (dayTotal / vehiclesWithData.length).toFixed(1) : '0.0'}</div>;
                                        })}
                                        <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">{section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + v.totalScore, 0) / section.vehicles.length).toFixed(1) : '0.0'}</div>
                                        {reportFormat === 'performance' && (
                                            <div className="border-r border-gray-300 text-center text-sm p-2 flex items-center justify-center font-semibold">{section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + v.workingDays, 0) / section.vehicles.length).toFixed(1) : '0.0'}</div>
                                        )}
                                        <div className="text-center text-sm p-2 flex items-center justify-center font-semibold bg-[#06b050] text-white">
                                            {(() => {
                                                if (reportFormat === 'satisfaction') {
                                                    const totalScoreSum = section.vehicles.reduce((sum, v) => sum + v.totalScore, 0);
                                                    const totalAssessments = section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0);
                                                    return totalAssessments > 0 ? (totalScoreSum / totalAssessments).toFixed(1) : '0.0';
                                                } else {
                                                    return section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + v.averageScore, 0) / section.vehicles.length).toFixed(1) : '0.0';
                                                }
                                            })()}
                                        </div>
                                    </div>
                                )}
                            </React.Fragment>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableEvaluationScore;
