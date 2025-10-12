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
            console.log("searchFilters", searchFilters);
            let month = searchFilters?.month ? searchFilters.month : searchFilters?.year ? searchFilters.year : '';
            const params = new URLSearchParams({
                ...(month && { create_date: month }),
                ...(searchFilters.repair_type_id && { repair_type_id: searchFilters.repair_type_id }),
                ...(searchFilters.equipType_id && { equipType_id: searchFilters.equipType_id }),
                ...(searchFilters.search && { search: searchFilters.search }),
            });
            console.log("searchFilters params", params.toString());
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

                            // แปลงข้อมูลจาก dailyScores เป็น dailyScores array
                            console.log(`=== Processing user: ${user.fullName} ===`);
                            console.log(`dailyScores:`, user.dailyScores);
                            console.log(`dayCount: ${dayCount}`);
                            console.log(`monthYear: ${filters.month}`);

                            user.dailyScores.forEach((dailyScore: any) => {
                                try {
                                    const date = new Date(dailyScore.assigned_date);
                                    const dayIndex = date.getDate() - 1; // getDate() returns 1-31, so subtract 1 for 0-based index

                                    console.log(`Date string: "${dailyScore.assigned_date}"`);
                                    console.log(`Parsed date: ${date}`);
                                    console.log(`getDate(): ${date.getDate()}`);
                                    console.log(`DayIndex: ${dayIndex}`);
                                    console.log(`Score: ${dailyScore.total_score}`);
                                    console.log(`Range check: ${dayIndex >= 0 && dayIndex < dayCount ? 'PASS' : 'FAIL'}`);

                                    if (dayIndex >= 0 && dayIndex < dayCount) {
                                        dailyScores[dayIndex] = dailyScore.total_score || 0;
                                        console.log(`✅ Set dailyScores[${dayIndex}] = ${dailyScore.total_score}`);
                                    } else {
                                        console.warn(`❌ Day index ${dayIndex} out of range (0-${dayCount - 1})`);
                                    }
                                } catch (error) {
                                    console.warn('❌ Error parsing date:', dailyScore.assigned_date, error);
                                }
                            });

                            console.log(`Final dailyScores for ${user.fullName}:`, dailyScores);
                            console.log(`Non-zero scores:`, dailyScores.filter((score, index) => score > 0).map((score, index) => `Day ${index + 1}: ${score}`));

                            // คำนวณ total score จากผลรวมของ dailyScores
                            const totalScore = dailyScores.reduce((sum, score) => sum + score, 0);

                            // คำนวณค่าเฉลี่ยจากผลรวมของ dailyScores หารด้วยจำนวนวันที่มีงาน (score > 0)
                            const workingDays = dailyScores.filter(score => score > 0).length;
                            const averageScore = workingDays > 0 ? totalScore / workingDays : 0;

                            vehicles.push({
                                id: parseInt(user.user_id) + index * 1000,
                                registration: user.empCode,
                                number: user.user_id,
                                name: user.fullName,
                                operationSet: userGroup.orgUnitLowName,
                                totalScore: totalScore,
                                averageScore: averageScore,
                                totalCount: user.totalTasks || 0,
                                dailyScores: dailyScores
                            });
                        } else {
                            // รายปี: ใช้ monthlyScores
                            const monthlyScores = Array(12).fill(0);

                            // แปลงข้อมูลจาก dailyScores เป็น monthlyScores
                            console.log(`=== Processing user (Yearly): ${user.fullName} ===`);
                            console.log(`dailyScores:`, user.dailyScores);

                            user.dailyScores.forEach((dailyScore: any) => {
                                try {
                                    const date = new Date(dailyScore.assigned_date);
                                    const monthIndex = date.getMonth(); // 0-11

                                    console.log(`Date string: "${dailyScore.assigned_date}"`);
                                    console.log(`Parsed date: ${date}`);
                                    console.log(`getMonth(): ${monthIndex}`);
                                    console.log(`Score: ${dailyScore.total_score}`);

                                    if (monthIndex >= 0 && monthIndex < 12) {
                                        monthlyScores[monthIndex] += dailyScore.total_score || 0;
                                        console.log(`✅ Add to monthlyScores[${monthIndex}] = ${dailyScore.total_score}`);
                                    }
                                } catch (error) {
                                    console.warn('❌ Error parsing date:', dailyScore.assigned_date, error);
                                }
                            });

                            console.log(`Final monthlyScores for ${user.fullName}:`, monthlyScores);

                            // คำนวณ total score จากผลรวมของ monthlyScores
                            const totalScore = monthlyScores.reduce((sum, score) => sum + score, 0);

                            // คำนวณค่าเฉลี่ยจากผลรวมของ monthlyScores หารด้วยจำนวนเดือนที่มีงาน (score > 0)
                            const workingMonths = monthlyScores.filter(score => score > 0).length;
                            const averageScore = workingMonths > 0 ? totalScore / workingMonths : 0;

                            vehicles.push({
                                id: parseInt(user.user_id) + index * 1000,
                                registration: user.empCode,
                                number: user.user_id,
                                name: user.fullName,
                                operationSet: userGroup.orgUnitLowName,
                                totalScore: totalScore,
                                averageScore: averageScore,
                                totalCount: user.totalTasks || 0,
                                monthlyScores: monthlyScores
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
            await downloadEvaluationScoreReport(sections, { monthYear: filters.month }, { name: userName });
        } else {
            await downloadEvaluationScoreReportYearly(sections, { year: filters.year }, { name: userName });
        }
    };


    const handleSearch = (newFilters: any) => {
        setFilters(newFilters);
        console.log("newFilters 1", newFilters);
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
        console.log("newFilters 2", newFilters);
        fetchData(newFilters);
    };
    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำเดือน (FM-MT-17)"
                pageName={['รายงาน', 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำเดือน']}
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
                                <DataTableEvaluationScore data={data} apiData={apiData} monthYear={filters.month} loading={loading} />
                            ) : (
                                <DataTableEvaluationScoreYearly data={data} apiData={apiData} year={filters.year} loading={loading} />
                            )}
                        </FitToWidth>
                    ) : (
                        <HorizontalScroller className="rounded border" maxHeight="70vh" wheelMode="shift" grabToPan={true}>
                            {activeTab === "monthly" ? (
                                <DataTableEvaluationScore data={data} apiData={apiData} monthYear={filters.month} loading={loading} />
                            ) : (
                                <DataTableEvaluationScoreYearly data={data} apiData={apiData} year={filters.year} loading={loading} />
                            )}
                        </HorizontalScroller>
                    )}

                </div>
            </div>
        </div>
    );
}
