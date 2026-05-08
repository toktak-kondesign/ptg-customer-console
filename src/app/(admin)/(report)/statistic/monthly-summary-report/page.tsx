'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./SearchForm";
import { useState, useEffect } from "react";
import dayjs from "dayjs";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import DataTableMonthlySummary, { MonthlyReportItem } from "./DataTableMonthlySummary";
import HorizontalScroller from "./HorizontalScroller";
import { downloadMonthlySummaryReport } from "./downloadMonthlySummary";

export default function MonthlySummaryReportPage() {
    const { user } = useAuth();
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [reportData, setReportData] = useState<MonthlyReportItem[]>([]);
    const [hasSearched, setHasSearched] = useState(false);

    // Initial search on mount
    useEffect(() => {
        const now = dayjs();
        handleSearch({
            month: now.format("YYYY-MM"),
            monthDisplay: now.format("MMMM BBBB")
        });
    }, []);

    const handleSearch = async (newFilters: any) => {
        setFilters(newFilters);
        setLoading(true);
        setHasSearched(true);
        
        try {
            const queryParams = new URLSearchParams();
            if (newFilters.month) queryParams.append("create_date", newFilters.month);
            if (newFilters.part_id) queryParams.append("part_id", newFilters.part_id);
            if (newFilters.department_id) queryParams.append("department_id", newFilters.department_id);
            if (newFilters.repair_type_id) queryParams.append("org_unit_low_code", newFilters.repair_type_id);

            const endpoint = "/v1/report/monthly-maintenance-and-repair-org-unit";
            const response = await callApi<any>(`${endpoint}?${queryParams.toString()}`, "GET");
            
            if (response && response.status && Array.isArray(response.data)) {
                setReportData(response.data);
            } else {
                setReportData([]);
            }
        } catch (error) {
            console.error("Failed to fetch monthly summary report:", error);
            setReportData([]);
        } finally {
            setLoading(false);
        }
    };

    const exportToExcel = async () => {
        const hasActualData = reportData.some(group => group.users && group.users.length > 0);
        if (!hasActualData) return;
        await downloadMonthlySummaryReport(reportData, { filters }, { name: user?.name });
    };

    const hasActualData = reportData.some(group => group.users && group.users.length > 0);

    return (
        <div className="p-4 md:p-6 space-y-6">
            <PageBreadCrumb 
                pageTitle="รายงานสรุปผลการปฏิบัติงานซ่อมและบำรุงรักษาประจำเดือน" 
                pageName={["รายการสถิติ", "สถิติงานซ่อม", "รายงานสรุปผลการปฏิบัติงานซ่อมและบำรุงรักษาประจำเดือน"]}
                paths={["/", "/", "/"]}
            />

            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-4 md:p-6 border border-gray-100 dark:border-gray-800">
                <SearchForm onSearch={handleSearch} />

                <div className="mt-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-3">
                            {hasSearched && (
                                <div className="text-gray-700 dark:text-gray-300 font-bold text-sm ml-2">
                                    ประจำเดือน {filters.monthDisplay}
                                </div>
                            )}
                        </div>
                        
                        <button
                            onClick={exportToExcel}
                            disabled={loading || !hasActualData}
                            className={`rounded-lg px-5 py-2 text-sm font-semibold text-white transition-all shadow-sm
                                ${loading || !hasActualData
                                    ? "bg-gray-300 dark:bg-gray-700 cursor-not-allowed text-gray-400 dark:text-gray-500"
                                    : "bg-green-600 hover:bg-green-700 active:transform active:scale-95"
                                }`}
                        >
                            Download Excel
                        </button>
                    </div>

                    <div className="bg-white dark:bg-gray-900 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
                        <HorizontalScroller className="rounded border" maxHeight="75vh" wheelMode="shift" grabToPan={true}>
                            <DataTableMonthlySummary 
                                loading={loading}
                                data={reportData}
                            />
                        </HorizontalScroller>
                    </div>
                </div>
            </div>
        </div>
    );
}
