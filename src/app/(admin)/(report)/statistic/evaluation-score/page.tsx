'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./searchForm";
import { useCallback, useState } from "react";
import callApi from "@/services/api";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import DataTableEvaluationScore from "./dataTableEvaluationScore";
import DataTableEvaluationScoreYearly from "./dataTableEvaluationScoreYearly";
import { downloadEvaluationScoreReport } from "./downloadReport";
import { downloadEvaluationScoreReportYearly } from "./downloadReportYearly";


// Modal interfaces
interface RemarkModalData {
    employeeName: string;
    date: string;
    score: number;
    dayNumber: number;
    monthYear: string;
    vehicleId: number;
    dayIndex: number;
    totalTasks: number;
    ticketAssigns: any[];
}

export default function EvaluationScorePage() {
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([]);
    const [apiData, setApiData] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [equipmentDetailValue, setEquipmentDetailValue] = useState<any>(null);
    const [mode, setMode] = useState<"scroll" | "fit">("fit");
    const [hasSearched, setHasSearched] = useState(false);
    const [activeTab, setActiveTab] = useState<"monthly" | "yearly">("monthly");
    const [reportFormat, setReportFormat] = useState<string>("performance");

    // Remark modal states
    const [remarkModalData, setRemarkModalData] = useState<RemarkModalData | null>(null);
    const [isRemarkModalOpen, setIsRemarkModalOpen] = useState(false);
    const [remarkText, setRemarkText] = useState('');
    const [isSavingRemark, setIsSavingRemark] = useState(false);
    const [savedRemarks, setSavedRemarks] = useState<{ id: string, text: string, date: string, savedBy: string }[]>([]);

    // Error modal states
    const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    // ฟังก์ชันเคลียร์ข้อมูลเมื่อเปลี่ยน tab
    const handleTabChange = (newTab: "monthly" | "yearly") => {
        setActiveTab(newTab);
        // เคลียร์ข้อมูลทั้งหมด
        setData([]);
        setApiData([]);
        setTotalCount(0);
        setHasSearched(false);
        setFilters({});
        setEquipmentDetailValue(null);
        setReportFormat("performance");
        // รีเซ็ต mode เป็น "ภาพรวม"
        setMode("fit");
    };

    // ฟังก์ชันเปิด remark modal
    const handleRemarkClick = (employeeName: string, score: number, dayIndex: number, userId: number) => {
        if (score === 0) return; // ไม่ให้คลิกช่องที่ไม่มีคะแนน

        const [year, month] = (filters.month || '').split('-').map(Number);
        const date = new Date(year, month - 1, dayIndex + 1);
        const formattedDate = date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        // หาข้อมูล remark และ task data ที่มีอยู่แล้วจาก API data
        let existingRemarks: any[] = [];
        let totalTasks = 0;
        let ticketAssigns: string[] = [];

        if (apiData && apiData.length > 0) {
            for (const userGroup of apiData) {
                for (const user of userGroup.users) {
                    if (user.user_id === userId && user.dailyScores) {
                        for (const dailyScore of user.dailyScores) {
                            const scoreDate = new Date(dailyScore.assigned_date);
                            const scoreDayIndex = scoreDate.getDate() - 1;
                            if (scoreDayIndex === dayIndex) {
                                // เก็บข้อมูล task_count และ ticket_no_assign
                                totalTasks = dailyScore.task_count || 0;
                                ticketAssigns = dailyScore.ticket_no_assign || [];

                                // เก็บข้อมูล remark
                                if (dailyScore.remark && dailyScore.remark.length > 0) {
                                    existingRemarks = dailyScore.remark
                                        .sort((a: any, b: any) => new Date(b.create_date).getTime() - new Date(a.create_date).getTime()) // เรียงตาม create_date จากใหม่ไปเก่า
                                        .map((remark: any) => ({
                                            id: remark.id.toString(),
                                            text: remark.comment,
                                            date: remark.remark_create_date
                                                ? new Date(remark.remark_create_date).toLocaleDateString('th-TH', {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })
                                                : '',
                                            savedBy: (() => {
                                                if (remark.create_by_firstName_th && remark.create_by_lastName_th) {
                                                    return `${remark.create_by_firstName_th} ${remark.create_by_lastName_th}`;
                                                } else if (remark.create_by) {
                                                    return `ผู้ใช้ ID: ${remark.create_by}`;
                                                } else {
                                                    return 'ผู้ใช้';
                                                }
                                            })()
                                        }));
                                }
                                break;
                            }
                        }
                        break;
                    }
                }
            }
        }

        console.log('apiData', apiData);


        setRemarkModalData({
            employeeName,
            date: formattedDate,
            score,
            dayNumber: dayIndex + 1,
            monthYear: filters.month || '',
            vehicleId: userId, // เก็บ userId ไว้ใน vehicleId field เพื่อไม่ต้องเปลี่ยน interface
            dayIndex,
            totalTasks: totalTasks,
            ticketAssigns: ticketAssigns,
        });
        setRemarkText(''); // รีเซ็ต remark text
        setSavedRemarks(existingRemarks); // ตั้งค่า remark ที่มีอยู่แล้ว
        setIsRemarkModalOpen(true);
    };

    // ฟังก์ชันปิด remark modal
    const closeRemarkModal = () => {
        setIsRemarkModalOpen(false);
        setRemarkModalData(null);
        setRemarkText('');
    };

    // ฟังก์ชันบันทึก remark
    const handleSaveRemark = async () => {
        if (!remarkModalData || !remarkText.trim()) return;

        setIsSavingRemark(true);
        try {
            // ดึงข้อมูลผู้ใช้จาก local storage
            const userData = localStorage.getItem('user');
            let currentUserId = '';
            let currentUserName = 'ผู้ใช้';

            if (userData) {
                try {
                    const user = JSON.parse(userData);
                    currentUserId = user.user_id || user.id || '';
                    currentUserName = user.name || user.user_name || 'ผู้ใช้';
                } catch (error) {
                    console.error('Error parsing user data:', error);
                }
            }

            // แปลงข้อมูลวันที่
            const [year, month] = (filters.month || '').split('-').map(Number);
            const day = remarkModalData.dayNumber;

            // สร้าง comment_date ในรูปแบบ YYYY-MM-DD
            const commentDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

            // เรียก API เพื่อบันทึก remark
            const remarkData = {
                user_id: remarkModalData.vehicleId, // user_id ของพนักงานที่ถูกประเมิน (เก็บใน vehicleId field)
                comment: remarkText.trim(),
                comment_type: 1, // ประเภท comment (1 = monthly)
                comment_date: commentDate
            };

            const response = await callApi<{
                status: boolean;
                message: string;
                data?: any;
            }>('/v1/report/remark/insert', 'POST', remarkData);

            if (response.status) {
                // เพิ่ม remark ใหม่เข้าไปใน savedRemarks
                const newRemark = {
                    id: Date.now().toString(),
                    text: remarkText.trim(),
                    date: new Date().toLocaleDateString('th-TH', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    savedBy: currentUserName
                };
                setSavedRemarks(prev => [newRemark, ...prev]);

                setRemarkText(''); // เคลียร์ช่องกรอก
                await fetchData(filters);
            } else {
                throw new Error(response.message || 'เกิดข้อผิดพลาดในการบันทึก');
            }
        } catch (error: any) {
            console.error('Error saving remark:', error);
            setErrorMessage('บันทึกข้อความไม่สำเร็จ กรุณาลองใหม่ภายหลัง');
            setIsErrorModalOpen(true);
        } finally {
            setIsSavingRemark(false);
        }
    };

    // ตรวจสอบว่ามีข้อมูลหรือไม่ (ใช้ logic เดียวกับ dataTableEvaluationScore)
    const hasNoData = () => {
        if (!hasSearched) {
            return true;
        }

        if (apiData && apiData.length > 0) {
            // ตรวจสอบว่ามี users ที่มี dailyScores หรือไม่
            const hasValidData = apiData.some((userGroup: any) =>
                userGroup.users.some((user: any) =>
                    user.dailyScores && user.dailyScores.length > 0
                )
            );
            return !hasValidData;
        } else if (data && data.length > 0) {
            // ตรวจสอบว่ามี vehicles จริงหรือไม่
            return data.every((section: any) => !section.vehicles || section.vehicles.length === 0);
        } else {
            return true;
        }
    };

    const fetchData = useCallback(async (searchFilters: any = {}) => {
        setLoading(true);
        try {
            let month = searchFilters?.month ? searchFilters.month : searchFilters?.year ? searchFilters.year : '';
            const params = new URLSearchParams({
                ...(month && { create_date: month }),
                ...(searchFilters.repair_type_id && { repair_type_id: searchFilters.repair_type_id }),
                ...(searchFilters.equipType_id && { equipType_id: searchFilters.equipType_id }),
                ...(searchFilters.search && { search: searchFilters.search }),
            });
            const response = await callApi<{
                status: boolean;
                message: string;
                data: any[];
            }>(`/v1/report/maintenance-score-by-user-group?${params}`, "GET");

            // ตรวจสอบ status จาก API
            if (!response.status || !response.data || response.data.length === 0) {
                setApiData([]);
                setData([]);
                setTotalCount(0);
                return;
            }

            // เก็บข้อมูล API ไว้สำหรับส่งไปยัง DataTableEvaluationScore
            setApiData(response.data);

            // นับจำนวน users ที่มี dailyScores
            const usersWithData = response.data.reduce((total: number, userGroup: any) => {
                return total + userGroup.users.filter((user: any) =>
                    user.dailyScores && user.dailyScores.length > 0
                ).length;
            }, 0);

            setTotalCount(usersWithData);
        } catch (error) {
            console.error('Error fetching data:', error);
            setApiData([]);
            setData([]);
            setTotalCount(0);
        } finally {
            setLoading(false);
        }
    }, [refetchTrigger]);

    const exportToExcel = async () => {
        if (!apiData || apiData.length === 0) {
            alert('ไม่มีข้อมูลให้ export');
            return;
        }

        // แปลงข้อมูล API เป็นรูปแบบที่ downloadReport ต้องการ
        const dayCount = (() => {
            if (activeTab === "yearly") return 12; // 12 เดือนสำหรับรายปี
            if (!filters.month) return 30;
            try {
                const [year, month] = filters.month.split('-').map(Number);
                if (isNaN(year) || isNaN(month)) return 30;
                const nextMonth = new Date(year, month, 0);
                return nextMonth.getDate();
            } catch (error) {
                return 30;
            }
        })();

        const sections: any[] = [];

        apiData.forEach((userGroup: any) => {
            if (userGroup.users && userGroup.users.length > 0) {
                const vehicles: any[] = [];

                userGroup.users.forEach((user: any, index: number) => {
                    if (user.dailyScores && user.dailyScores.length > 0) {
                        if (activeTab === "monthly") {
                            // รายเดือน: ใช้ dailyScores
                            const dailyScores = Array(dayCount).fill(0);
                            const dailyStars = Array(dayCount).fill(0);
                            let totalTasks = 0;
                            let assessmentCount = 0;
                            let ticketAssigns = [];
                            // แปลงข้อมูลจาก dailyScores เป็น dailyScores array

                            user.dailyScores.forEach((dailyScore: any) => {
                                try {
                                    const date = new Date(dailyScore.assigned_date);
                                    const dayIndex = date.getDate() - 1; // getDate() returns 1-31, so subtract 1 for 0-based index

                                    if (dayIndex >= 0 && dayIndex < dayCount) {
                                        const val = Number(reportFormat === 'tickets' ? (dailyScore.task_count || 0) : (dailyScore.total_score || 0)) || 0;
                                        dailyScores[dayIndex] = val;
                                        dailyStars[dayIndex] = Number(dailyScore.assessment_star || 0);
                                        totalTasks += Number(dailyScore.task_count || 0);
                                        assessmentCount += dailyScore.is_assessment === 1 ? 1 : 0;
                                        ticketAssigns.push(dailyScore.ticket_no_assigns || []);
                                    } else {
                                        console.warn(`❌ Day index ${dayIndex} out of range (0-${dayCount - 1})`);
                                    }
                                } catch (error) {
                                    console.warn('❌ Error parsing date:', dailyScore.assigned_date, error);
                                }
                            });

                            // คำนวณ total score
                            let totalScore = 0;
                            if (reportFormat === 'satisfaction') {
                                totalScore = dailyStars.reduce((sum, stars) => sum + stars, 0);
                            } else {
                                totalScore = dailyScores.reduce((sum, score) => sum + score, 0);
                            }

                            // คำนวณค่าเฉลี่ยจาก คะแนนรวม / จำนวนวันทำงาน
                            const workingDays = dailyScores.filter(score => score > 0).length;
                            const averageScore = workingDays > 0 ? totalScore / workingDays : 0;

                            vehicles.push({
                                id: parseInt(user.user_id),
                                registration: user.empCode,
                                number: user.user_id,
                                name: user.fullName,
                                operationSet: userGroup.orgUnitLowName,
                                totalScore: totalScore,
                                averageScore: averageScore,
                                totalCount: totalTasks,
                                assessmentCount: assessmentCount,
                                workingDays: workingDays,
                                dailyScores: dailyScores,
                                dailyStars: dailyStars
                            });
                        } else {
                            // รายปี: ใช้ monthlyScores
                            const monthlyScores = Array(12).fill(0);

                            // แปลงข้อมูลจาก dailyScores เป็น monthlyScores
                            user.dailyScores.forEach((dailyScore: any) => {
                                try {
                                    const date = new Date(dailyScore.assigned_date);
                                    const monthIndex = date.getMonth(); // 0-11

                                    if (monthIndex >= 0 && monthIndex < 12) {
                                        const val = Number(
                                            reportFormat === 'tickets' ? (dailyScore.task_count || 0) : 
                                            reportFormat === 'satisfaction' ? (dailyScore.assessment_star || 0) : 
                                            (dailyScore.total_score || 0)
                                        ) || 0;
                                        monthlyScores[monthIndex] += val;
                                    }
                                } catch (error) {
                                    console.warn('❌ Error parsing date:', dailyScore.assigned_date, error);
                                }
                            });

                            // คำนวณ total score จากผลรวมของ monthlyScores
                            const totalScore = monthlyScores.reduce((sum, score) => sum + score, 0);

                            // คำนวณค่าเฉลี่ยจากผลรวมของ monthlyScores หารด้วยจำนวนเดือนที่มีงาน (score > 0)
                            const workingMonths = monthlyScores.filter(score => score > 0).length;
                            const averageScore = workingMonths > 0 ? totalScore / workingMonths : 0;

                            vehicles.push({
                                id: parseInt(user.user_id),
                                registration: user.empCode,
                                number: user.user_id,
                                name: user.fullName,
                                operationSet: userGroup.orgUnitLowName,
                                totalScore: totalScore,
                                averageScore: averageScore,
                                totalCount: user.taskNum ? parseInt(user.taskNum) : 0,
                                workingDays: workingMonths,
                                dailyScores: monthlyScores
                            });
                        }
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

        // ดึงข้อมูลผู้ใช้จาก local storage
        const userData = localStorage.getItem('user');
        let userName = 'ผู้ใช้';
        if (userData) {
            try {
                const user = JSON.parse(userData);
                userName = user.name || user.user_name || 'ผู้ใช้';
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }

        if (activeTab === "monthly") {
            await downloadEvaluationScoreReport(sections, { monthYear: filters.month, reportFormat: reportFormat }, { name: userName });
        } else {
            await downloadEvaluationScoreReportYearly(sections, { year: filters.year, reportFormat: reportFormat }, { name: userName });
        }
    };


    const handleSearch = (newFilters: any) => {
        setFilters(newFilters);
        if (newFilters.reportFormat) {
            setReportFormat(newFilters.reportFormat);
        }
        if (newFilters.equipmentDetailValue) {
            try {
                setEquipmentDetailValue({
                    equipmentName: newFilters.equipmentDetailValue.option?.Description || '-',
                    departmentName: '-',
                    registerId: newFilters.equipmentDetailValue.option?.xVehicleID_c || '-',
                    model: newFilters.equipmentDetailValue.option?.Model || '-',
                    location: '-'
                });
            } catch (error) {
                console.error('Error setting equipmentDetailValue:', error);
            }
        } else {
            console.log('equipmentDetailValue does not exist');
        }
        setHasSearched(true);
        setRefetchTrigger((prev) => prev + 1);
        fetchData(newFilters);
    };
    const getPageTitle = (format: string, tab: string) => {
        const period = tab === "monthly" ? "ประจำเดือน" : "ประจำปี";
        const code = tab === "monthly" ? " (FM-MT-17)" : "";
        
        return `รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ${period}${code}`;
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle={getPageTitle(reportFormat, activeTab)}
                pageName={['รายงาน', getPageTitle(reportFormat, activeTab)]}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                {/* Tab Navigation */}
                <div className="mb-6">
                    <div className="flex bg-blue-50 dark:bg-blue-900/20 rounded-lg p-1">
                        <button
                            className={`px-6 py-3 text-sm font-medium rounded-md transition-all duration-200 ${activeTab === "monthly"
                                ? "bg-blue-600 text-white shadow-md"
                                : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                                }`}
                            onClick={() => handleTabChange("monthly")}
                        >
                            รายเดือน
                        </button>
                        <button
                            className={`px-6 py-3 text-sm font-medium rounded-md transition-all duration-200 ${activeTab === "yearly"
                                ? "bg-blue-600 text-white shadow-md"
                                : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                                }`}
                            onClick={() => handleTabChange("yearly")}
                        >
                            รายปี
                        </button>
                    </div>
                </div>

                <SearchForm onSearch={handleSearch} activeTab={activeTab} />
                <div className="overflow-x-auto mt-4">
                    <div className="flex justify-between mt-2 mb-4">
                        <div className="flex items-center gap-2">
                            <button
                                className={`px-3 py-1 rounded border ${mode === "fit" ? "bg-blue-600 text-white" : "bg-white"}`}
                                onClick={() => setMode("fit")}
                            >
                                ภาพรวม
                            </button>
                            <button
                                className={`px-3 py-1 rounded border ${mode === "scroll" ? "bg-blue-600 text-white" : "bg-white"}`}
                                onClick={() => setMode("scroll")}
                            >
                                ขยายตาราง
                            </button>

                        </div>
                        <button
                            onClick={exportToExcel}
                            disabled={loading || hasNoData()}
                            className={`rounded px-4 py-2 text-sm font-medium text-white transition
                                ${loading || hasNoData()
                                    ? "bg-gray-400 cursor-not-allowed"
                                    : "bg-green-600 hover:bg-green-700"
                                }`}
                        >
                            Download Excel
                        </button>
                    </div>

                    {mode === "fit" ? (
                        <FitToWidth forceContain minScale={0.3} maxScale={1} className="rounded border">
                            {activeTab === "monthly" ? (
                                <DataTableEvaluationScore
                                    data={data}
                                    apiData={apiData}
                                    monthYear={filters.month}
                                    loading={loading}
                                    onRemarkClick={handleRemarkClick}
                                    reportFormat={reportFormat as "performance" | "tickets" | "satisfaction"}
                                />
                            ) : (
                                <DataTableEvaluationScoreYearly data={data} apiData={apiData} year={filters.year} loading={loading} reportFormat={reportFormat as "performance" | "tickets" | "satisfaction"} />
                            )}
                        </FitToWidth>
                    ) : (
                        <HorizontalScroller className="rounded border" maxHeight="70vh" wheelMode="shift" grabToPan={true}>
                            {activeTab === "monthly" ? (
                                <DataTableEvaluationScore
                                    data={data}
                                    apiData={apiData}
                                    monthYear={filters.month}
                                    loading={loading}
                                    onRemarkClick={handleRemarkClick}
                                    reportFormat={reportFormat as "performance" | "tickets" | "satisfaction"}
                                />
                            ) : (
                                <DataTableEvaluationScoreYearly data={data} apiData={apiData} year={filters.year} loading={loading} reportFormat={reportFormat as "performance" | "tickets" | "satisfaction"} />
                            )}
                        </HorizontalScroller>
                    )}

                </div>
            </div>

            {/* Remark Modal - Overlay */}
            {isRemarkModalOpen && remarkModalData && (
                <div className="fixed inset-0 bg-gray-800/50 backdrop-blur-[3px] flex items-center justify-center z-[9999] p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-lg h-[90vh] overflow-hidden">
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gray-50">
                            <h3 className="text-xl font-bold text-gray-800">
                                บันทึกข้อความ
                            </h3>
                            <button
                                onClick={closeRemarkModal}
                                className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-200 rounded-full"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-4 border-b border-gray-200 bg-gray-50" style={{ fontSize: '12px' }}>
                            <div className="grid grid-cols-1 gap-1">
                                <div className="flex items-center">
                                    <span className="text-gray-600 font-medium min-w-[120px]">พนักงาน :</span>
                                    <span className="text-gray-900 font-semibold">{remarkModalData.employeeName}</span>
                                </div>
                                <div className="flex items-center">
                                    <span className="text-gray-600 font-medium min-w-[120px]">วันที่ :</span>
                                    <span className="text-gray-900 font-semibold">{remarkModalData.date}</span>
                                </div>
                                <div className="flex items-center">
                                    <span className="text-gray-600 font-medium min-w-[120px]">รายการซ่อมจำนวน :</span>
                                    <span className="text-gray-900 font-semibold">{remarkModalData.totalTasks} งาน</span>
                                </div>
                                <div className="flex items-start">
                                    <span className="text-gray-600 font-medium min-w-[120px]">เลขที่แจ้งซ่อม :</span>
                                    <span className="text-gray-900 font-semibold">{remarkModalData.ticketAssigns.join(', ')}</span>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-4">
                            {/* Remark Input */}
                            <div>
                                <textarea
                                    value={remarkText}
                                    onChange={(e) => setRemarkText(e.target.value)}
                                    placeholder="กรอกข้อความสำหรับบันทึก..."
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm overflow-y-auto"
                                    rows={4}
                                    maxLength={500}
                                />
                                <div className="flex justify-between items-center mt-2">
                                    <div className="text-sm text-gray-500">
                                        <h4 className="text-sm font-medium text-gray-700 mt-2">จำนวน {savedRemarks.length ?? 0} รายการ</h4>
                                    </div>
                                    <button
                                        onClick={handleSaveRemark}
                                        disabled={!remarkText.trim() || isSavingRemark}
                                        className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center space-x-2"
                                    >
                                        {isSavingRemark && (
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        )}
                                        <span>{isSavingRemark ? 'กำลังบันทึก...' : 'บันทึก'}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Saved Remarks */}
                            {savedRemarks.length > 0 && (
                                <div className="mt-4">

                                    <div className="space-y-2 max-h-100 overflow-y-auto" style={{ borderRadius: '8px' }}>
                                        {savedRemarks.map((remark) => (
                                            <div key={remark.id} className="bg-gray-100 p-3 rounded-lg">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="text-xs text-gray-500">{remark.date}</span>
                                                    <span className="text-xs text-gray-500">{remark.savedBy}</span>
                                                </div>
                                                <div className="text-sm text-gray-800 break-words" style={{ fontSize: '12px', whiteSpace: 'pre-wrap' }}>{remark.text}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            )}

            {/* Error Modal */}
            {isErrorModalOpen && (
                <div className="fixed inset-0 bg-gray-800/50 backdrop-blur-[3px] flex items-center justify-center z-[9999] p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-red-50">
                            <h3 className="text-lg font-bold text-red-800">
                                เกิดข้อผิดพลาด
                            </h3>
                            <button
                                onClick={() => setIsErrorModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-200 rounded-full"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6">
                            <div className="flex items-center space-x-3">
                                <div className="flex-shrink-0">
                                    <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-800">
                                        {errorMessage}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end p-4 border-t border-gray-200 bg-gray-50">
                            <button
                                onClick={() => setIsErrorModalOpen(false)}
                                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors text-sm"
                            >
                                ปิด
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
