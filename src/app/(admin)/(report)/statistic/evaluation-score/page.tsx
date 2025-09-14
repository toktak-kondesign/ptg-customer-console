'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./searchForm";
import { useCallback, useState } from "react";
import callApi from "@/services/api";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import DataTableEvaluationScore from "./dataTableEvaluationScore";
import { downloadEvaluationScoreReport } from "./downloadReport";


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

    // ตรวจสอบว่ามีข้อมูลหรือไม่ (ใช้ logic เดียวกับ dataTableEvaluationScore)
    const hasNoData = () => {
        if (!hasSearched) {
            return true;
        }

        if (apiData && apiData.length > 0) {
            // ตรวจสอบว่ามี equip_types ที่มี equipments ที่มี staff_performance หรือไม่
            const hasValidData = apiData.some((repairType: any) =>
                repairType.equip_types.some((equipType: any) =>
                    equipType.equipments.some((equipment: any) =>
                        equipment.staff_performance && equipment.staff_performance.length > 0
                    )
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
            const params = new URLSearchParams({
                ...(searchFilters.month && { create_date: searchFilters.month }),
                ...(searchFilters.repair_type_id && { repair_type_id: searchFilters.repair_type_id }),
                ...(searchFilters.equipType_id && { equipType_id: searchFilters.equipType_id }),
            });
            const response = await callApi<{
                status: boolean;
                message: string;
                data: any[];
            }>(`/v1/report/maintenance-score-by-user?${params}`, "GET");

            // ตรวจสอบ status จาก API
            if (!response.status || !response.data || response.data.length === 0) {
                setApiData([]);
                setData([]);
                setTotalCount(0);
                return;
            }

            // เก็บข้อมูล API ไว้สำหรับส่งไปยัง DataTableEvaluationScore
            setApiData(response.data);

            // นับจำนวน equip_types ที่มี staff_performance
            const equipTypesWithData = response.data.reduce((total: number, repairType: any) => {
                return total + repairType.equip_types.filter((equipType: any) =>
                    equipType.staff_performance && equipType.staff_performance.length > 0
                ).length;
            }, 0);

            setTotalCount(equipTypesWithData);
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

        apiData.forEach((repairType: any) => {
            repairType.equip_types.forEach((equipType: any) => {
                equipType.equipments.forEach((equipment: any) => {
                    if (equipment.staff_performance && equipment.staff_performance.length > 0) {
                        const vehicles: any[] = [];

                        equipment.staff_performance.forEach((staff: any, index: number) => {
                            const dailyScores = Array(dayCount).fill(0);

                            // แปลงข้อมูลจาก scores_by_date เป็น dailyScores
                            console.log(`=== Processing staff: ${staff.staff_name} ===`);
                            console.log(`scores_by_date:`, staff.scores_by_date);
                            console.log(`dayCount: ${dayCount}`);
                            console.log(`monthYear: ${filters.month}`);
                            
                            staff.scores_by_date.forEach((scoreByDate: any) => {
                                try {
                                    const date = new Date(scoreByDate.date);
                                    const dayIndex = date.getDate() - 1; // getDate() returns 1-31, so subtract 1 for 0-based index
                                    
                                    console.log(`Date string: "${scoreByDate.date}"`);
                                    console.log(`Parsed date: ${date}`);
                                    console.log(`getDate(): ${date.getDate()}`);
                                    console.log(`DayIndex: ${dayIndex}`);
                                    console.log(`Score: ${scoreByDate.total_score}`);
                                    console.log(`Range check: ${dayIndex >= 0 && dayIndex < dayCount ? 'PASS' : 'FAIL'}`);

                                    if (dayIndex >= 0 && dayIndex < dayCount) {
                                        dailyScores[dayIndex] = scoreByDate.total_score || 0;
                                        console.log(`✅ Set dailyScores[${dayIndex}] = ${scoreByDate.total_score}`);
                                    } else {
                                        console.warn(`❌ Day index ${dayIndex} out of range (0-${dayCount-1})`);
                                    }
                                } catch (error) {
                                    console.warn('❌ Error parsing date:', scoreByDate.date, error);
                                }
                            });
                            
                            console.log(`Final dailyScores for ${staff.staff_name}:`, dailyScores);
                            console.log(`Non-zero scores:`, dailyScores.filter((score, index) => score > 0).map((score, index) => `Day ${index + 1}: ${score}`));

                            // คำนวณ total score จากผลรวมของ dailyScores
                            const totalScore = dailyScores.reduce((sum, score) => sum + score, 0);

                            // คำนวณค่าเฉลี่ยจากผลรวมของ dailyScores หารด้วยจำนวนวันที่มีงาน (score > 0)
                            const workingDays = dailyScores.filter(score => score > 0).length;
                            const averageScore = workingDays > 0 ? totalScore / workingDays : 0;

                            vehicles.push({
                                id: parseInt(staff.staff_id) + index * 1000,
                                registration: staff.staff_id,
                                number: equipment.EquipID,
                                name: staff.staff_name,
                                operationSet: equipment.Description,
                                totalScore: totalScore,
                                averageScore: averageScore,
                                totalCount: staff.total_count || staff.service_count || 0,
                                dailyScores: dailyScores
                            });
                        });

                        if (vehicles.length > 0) {
                            sections.push({
                                title: `${equipType.equipType_name} - ${equipment.Description}`,
                                vehicles: vehicles
                            });
                        }
                    }
                });
            });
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

        await downloadEvaluationScoreReport(sections, { monthYear: filters.month }, { name: userName });
    };


    const handleSearch = (newFilters: any) => {
        setFilters(newFilters);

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
    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="คะแนนการประเมินของฝ่ายบริหารบำรุงรักษา ประจำเดือน"
                pageName={['รายงาน', 'รายงานคะแนนประเมินของฝ่ายบริหารบำรุงรักษา ประจำเดือน']}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} />
                <div className="overflow-x-auto mt-4">
                    <div className="flex justify-between mt-2 mb-4">
                        <div className="flex items-center gap-2">
                            {/* <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-[#fe0100] font-bold flex items-center justify-center"></span>
                                <span>หยุดประจำสัปดาห์</span>
                            </div>
                            &nbsp; &nbsp; &nbsp;
                            <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-[#fdff00] font-bold flex items-center justify-center"></span>
                                <span>ลางาน,ขาดงาน</span>
                            </div>
                            &nbsp; &nbsp; &nbsp;
                            <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-white font-bold flex items-center justify-center"></span>
                                <span>ไม่ส่งใบงาน (รอ UPDATE)</span>
                            </div>
                            &nbsp; &nbsp; &nbsp;
                            <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-[#0eb0ef] font-bold flex items-center justify-center"></span>
                                <span>หยุดตามปฏิทินบริษัท / สลับวันหยุด</span>
                            </div> */}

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

                    {/* <div className="mb-3 flex items-center gap-2">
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

                    </div> */}

                    {mode === "fit" ? (
                        <FitToWidth forceContain minScale={0.3} maxScale={1} className="rounded border">
                            <DataTableEvaluationScore data={data} apiData={apiData} monthYear={filters.month} loading={loading} />
                        </FitToWidth>
                    ) : (
                        <HorizontalScroller className="rounded border" maxHeight="70vh" wheelMode="shift" grabToPan={true}>
                            <DataTableEvaluationScore data={data} apiData={apiData} monthYear={filters.month} loading={loading} />
                        </HorizontalScroller>
                    )}

                </div>
            </div>
        </div>
    );
}
