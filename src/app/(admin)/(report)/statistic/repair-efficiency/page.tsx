'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./SearchForm";
import { useEffect, useState } from "react";
import DataTableRepairEfficiency, { RowData } from "./DataTableRepairEfficiency";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import { downloadRepairEfficiencyReport } from "./downloadRepairEfficiency";
import callApi from "@/services/api";
import dayjs from "dayjs";
import { useAuth } from "@/context/auth/AuthContext";

export default function RepairEfficiencyPage() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<"daily" | "monthly">("daily");
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<"scroll" | "fit">("fit");
    const [hasSearched, setHasSearched] = useState(false);
    const [reportData, setReportData] = useState<RowData[]>([]);

    // ค้นหาข้อมูลอัตโนมัติเมื่อเข้าหน้าครั้งแรก (รายวัน)
    useEffect(() => {
        const now = dayjs();
        void handleSearch(
            {
                date: now.format("YYYY-MM-DD"),
                dateDisplay: now.format("DD MMMM BBBB"),
            },
            "daily"
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only bootstrap
    }, []);

    const hasNoData = () => {
        return reportData.length === 0;
    };

    const handleSearch = async (
        newFilters: any,
        periodTab?: "daily" | "monthly"
    ) => {
        const tab = periodTab ?? activeTab;
        setFilters(newFilters);
        setLoading(true);
        setHasSearched(true);
        
        try {
            let endpoint = "/v1/report/daily-maintenance-performance-report";
            let queryParams = new URLSearchParams();

            if (tab === "daily") {
                if (newFilters.date) queryParams.append("create_date", newFilters.date);
            } else if (tab === "monthly") {
                if (newFilters.month) queryParams.append("create_date", newFilters.month);
            }

            // เพิ่มฟิลเตอร์ ฝ่าย/แผนก หากมีการเลือก
            if (newFilters.division) queryParams.append("part_id", newFilters.division);
            if (newFilters.department) queryParams.append("department_id", newFilters.department);

            const response = await callApi<any>(`${endpoint}?${queryParams.toString()}`, "GET");
            
            if (response && response.status && Array.isArray(response.data)) {
                // รายเดือน: API มักไม่ส่ง `today` (ใช้กับรายวัน) — แสดงจำนวนต่อประเภทจาก `total`
                const transformedData: RowData[] = response.data.map((item: any) => ({
                    id: item.index,
                    title: item.repair_type_name,
                    subRows: [
                        {
                            type: "PM",
                            broughtForward: item.carry_forward?.pm || 0,
                            newWork: tab === "monthly" ? item.total?.pm ?? 0 : item.today?.pm || 0,
                            total: item.total?.pm || 0,
                            waitingApprove: item.status_waiting_approve?.pm || 0,
                            waitingAssign: item.status_waiting_assign?.pm || 0,
                            inProgress: item.status_in_progress?.pm || 0,
                            suspended: item.status_suspend?.pm || 0,
                            returned: item.status_return?.pm || 0,
                            cancelled: item.status_cancel?.pm || 0,
                            outsourced: item.status_external_repair?.pm || 0,
                            completed: item.status_completed?.pm || 0,
                            carriedForward: item.carry_over?.pm || 0,
                            kpi: item.kpi?.pm || 0
                        },
                        {
                            type: "การซ่อม",
                            broughtForward: item.carry_forward?.fix || 0,
                            newWork: tab === "monthly" ? item.total?.fix ?? 0 : item.today?.fix || 0,
                            total: item.total?.fix || 0,
                            waitingApprove: item.status_waiting_approve?.fix || 0,
                            waitingAssign: item.status_waiting_assign?.fix || 0,
                            inProgress: item.status_in_progress?.fix || 0,
                            suspended: item.status_suspend?.fix || 0,
                            returned: item.status_return?.fix || 0,
                            cancelled: item.status_cancel?.fix || 0,
                            outsourced: item.status_external_repair?.fix || 0,
                            completed: item.status_completed?.fix || 0,
                            carriedForward: item.carry_over?.fix || 0,
                            kpi: item.kpi?.fix || 0
                        }
                    ]
                }));
                setReportData(transformedData);
            } else {
                setReportData([]);
            }
        } catch (error) {
            console.error("Failed to fetch repair efficiency data:", error);
            setReportData([]);
        } finally {
            setLoading(false);
        }
    };

    const handleTabChange = (newTab: "daily" | "monthly") => {
        if (newTab === activeTab) return;
        setMode(newTab === "monthly" ? "scroll" : "fit");
        setActiveTab(newTab);
        const now = dayjs();
        const defaultFilters =
            newTab === "daily"
                ? {
                      date: now.format("YYYY-MM-DD"),
                      dateDisplay: now.format("DD MMMM BBBB"),
                  }
                : {
                      month: now.format("YYYY-MM"),
                      monthDisplay: now.format("MMMM BBBB"),
                  };
        void handleSearch(defaultFilters, newTab);
    };

    const exportToExcel = async () => {
        if (reportData.length === 0) return;
        
        setLoading(true);
        try {
            await downloadRepairEfficiencyReport(
                reportData, 
                { activeTab, filters },
                { name: user?.name || "ผู้ใช้" }
            );
        } catch (error) {
            console.error("Failed to export excel:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-6 space-y-6">
            <PageBreadCrumb 
                pageTitle="ประสิทธิภาพการซ่อมและการบำรุงรักษา" 
                pageName={["รายการสถิติ", "สถิติงานซ่อม", "ประสิทธิภาพการซ่อมและการบำรุงรักษา"]}
                paths={["/", "/", "/"]}
            />

            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-4 md:p-6 border border-gray-100 dark:border-gray-800">
                <div className="mb-6">
                    <div className="flex bg-blue-50 dark:bg-blue-900/20 rounded-lg p-1">
                        <button
                            type="button"
                            className={`px-6 py-3 text-sm font-medium rounded-md transition-all duration-200 ${
                                activeTab === "daily"
                                    ? "bg-blue-600 text-white shadow-md"
                                    : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                            }`}
                            onClick={() => handleTabChange("daily")}
                        >
                            รายวัน
                        </button>
                        <button
                            type="button"
                            className={`px-6 py-3 text-sm font-medium rounded-md transition-all duration-200 ${
                                activeTab === "monthly"
                                    ? "bg-blue-600 text-white shadow-md"
                                    : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                            }`}
                            onClick={() => handleTabChange("monthly")}
                        >
                            รายเดือน
                        </button>
                    </div>
                </div>

                <SearchForm key={activeTab} onSearch={handleSearch} activeTab={activeTab} />

                <div className="mt-8">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-4">
                            {activeTab === "daily" && (
                            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setMode("fit")}
                                    className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${mode === "fit" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                                >
                                    ภาพรวม
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMode("scroll")}
                                    className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${mode === "scroll" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                                >
                                    ขยายตาราง
                                </button>
                            </div>
                            )}

                            {/* Color Legend */}
                            <div className="flex items-center gap-2 ml-4">
                                <div className="flex items-center gap-1">
                                    <span className="border border-gray-300 text-center text-sm p-2 bg-green-600 font-bold flex items-center justify-center min-w-[60px] h-[35px]">
                                        <span className="text-white">Green</span>
                                    </span>
                                    <span className="text-gray-700 dark:text-gray-300 font-bold ml-1">การซ่อม</span>
                                </div>
                                &nbsp; &nbsp; &nbsp;
                                <div className="flex items-center gap-1">
                                    <span className="border border-gray-300 text-center text-sm p-2 bg-[#808080] font-bold flex items-center justify-center min-w-[60px] h-[35px]">
                                        <span className="text-white">Gray</span>
                                    </span>
                                    <span className="text-gray-700 dark:text-gray-300 font-bold ml-1">PM</span>
                                </div>
                            </div>

                            {hasSearched && (
                                <div className="text-gray-700 dark:text-gray-300 font-bold text-sm ml-2">
                                    {activeTab === "daily" && `วันที่ ${filters.dateDisplay}`}
                                    {activeTab === "monthly" && `เดือน ${filters.monthDisplay}`}
                                </div>
                            )}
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

                    <div className="bg-white dark:bg-gray-900 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
                        {activeTab === "daily" && mode === "fit" ? (
                            <FitToWidth>
                                    <DataTableRepairEfficiency
                                        activeTab={activeTab}
                                        filters={filters}
                                        loading={loading}
                                        mode={mode}
                                        hasSearched={hasSearched}
                                        data={reportData}
                                    />
                            </FitToWidth>
                        ) : (
                            <HorizontalScroller>
                                <div className="min-w-[fit-content]">
                                    <DataTableRepairEfficiency
                                        activeTab={activeTab}
                                        filters={filters}
                                        loading={loading}
                                        mode={mode}
                                        hasSearched={hasSearched}
                                        data={reportData}
                                    />
                                </div>
                            </HorizontalScroller>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
