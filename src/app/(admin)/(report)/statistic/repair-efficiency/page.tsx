'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./SearchForm";
import { useState } from "react";
import DataTableRepairEfficiency, { RowData } from "./DataTableRepairEfficiency";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import { downloadRepairEfficiencyReport } from "./downloadRepairEfficiency";
import { mockRepairEfficiencyData } from "./mockData";

export default function RepairEfficiencyPage() {
    const [activeTab, setActiveTab] = useState<"daily" | "monthly" | "yearly">("daily");
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<"scroll" | "fit">("fit");
    const [hasSearched, setHasSearched] = useState(false);
    const [reportData, setReportData] = useState<RowData[]>([]);

    const handleTabChange = (newTab: "daily" | "monthly" | "yearly") => {
        setActiveTab(newTab);
        setHasSearched(false);
        setFilters({});
        setMode("fit");
        setReportData([]);
    };

    const handleSearch = (newFilters: any) => {
        setFilters(newFilters);
        setLoading(true);
        setHasSearched(true);
        // Simulate API call
        setTimeout(() => {
            setReportData(mockRepairEfficiencyData);
            setLoading(false);
        }, 800);
    };

    const exportToExcel = async () => {
        if (reportData.length === 0) return;
        
        setLoading(true);
        try {
            await downloadRepairEfficiencyReport(
                reportData, 
                { activeTab, filters },
                { name: "Admin" } // Placeholder user info
            );
        } catch (error) {
            console.error("Failed to export excel:", error);
        } finally {
            setLoading(false);
        }
    };

    const hasNoData = () => {
        return !hasSearched; // Mock logic
    };

    return (
        <div className="p-4 md:p-6 space-y-6">
            <PageBreadCrumb 
                pageTitle="ประสิทธิภาพการซ่อมและการบำรุงรักษา" 
                pageName={["รายการสถิติ", "สถิติงานซ่อม", "ประสิทธิภาพการซ่อมและการบำรุงรักษา"]}
                paths={["/", "/", "/"]}
            />

            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-4 md:p-6 border border-gray-100 dark:border-gray-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-2 p-1 bg-blue-50/50 dark:bg-blue-900/10 rounded-lg w-fit">
                        <button
                            className={`px-6 py-2.5 text-sm font-semibold rounded-md transition-all duration-200 ${activeTab === "daily"
                                ? "bg-blue-600 text-white shadow-md transform scale-105"
                                : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                                }`}
                            onClick={() => handleTabChange("daily")}
                        >
                            รายวัน
                        </button>
                        <button
                            className={`px-6 py-2.5 text-sm font-semibold rounded-md transition-all duration-200 ${activeTab === "monthly"
                                ? "bg-blue-600 text-white shadow-md transform scale-105"
                                : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                                }`}
                            onClick={() => handleTabChange("monthly")}
                        >
                            รายเดือน
                        </button>
                        <button
                            className={`px-6 py-2.5 text-sm font-semibold rounded-md transition-all duration-200 ${activeTab === "yearly"
                                ? "bg-blue-600 text-white shadow-md transform scale-105"
                                : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                                }`}
                            onClick={() => handleTabChange("yearly")}
                        >
                            รายปี
                        </button>
                    </div>
                </div>

                <SearchForm key={activeTab} onSearch={handleSearch} activeTab={activeTab} />

                <div className="mt-8">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-2">
                            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                                <button
                                    onClick={() => setMode("fit")}
                                    className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${mode === "fit" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                                >
                                    ภาพรวม
                                </button>
                                <button
                                    onClick={() => setMode("scroll")}
                                    className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${mode === "scroll" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                                >
                                    ขยายตาราง
                                </button>
                            </div>

                            {hasSearched && (
                                <div className="text-gray-700 dark:text-gray-300 font-bold text-sm ml-2">
                                    {activeTab === "daily" && `วันที่ ${filters.dateDisplay}`}
                                    {activeTab === "monthly" && `เดือน ${filters.monthDisplay}`}
                                    {activeTab === "yearly" && `ปี ${filters.yearDisplay}`}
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
                        {mode === "fit" ? (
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
