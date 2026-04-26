'use client';

import React from "react";

export interface SubRowData {
    type: string;
    broughtForward: number;
    newWork: number;
    total: number;
    waitingApprove: number;
    waitingAssign: number;
    inProgress: number;
    suspended: number;
    returned: number;
    cancelled: number;
    outsourced: number;
    completed: number;
    carriedForward: number;
    kpi: number;
}

export interface RowData {
    id: number;
    title: string;
    subRows: SubRowData[];
}

interface Props {
    activeTab: "daily" | "monthly" | "yearly";
    filters: any;
    loading: boolean;
    mode: "scroll" | "fit";
    hasSearched: boolean;
    data?: RowData[];
}

const DataTableRepairEfficiency: React.FC<Props> = ({ activeTab, filters, loading, mode, hasSearched, data = [] }) => {
    // ใช้ข้อมูลจาก API โดยตรง
    const displayData = data;

    // Always use fixed widths so FitToWidth scales proportionally
    const gridTemplateColumns = "50px 400px 100px 100px 100px 100px repeat(8, 100px) 100px 100px";

    const HeaderCell = ({ children, rowSpan = 1, colSpan = 1, className = "" }: any) => (
        <div 
            className={`border border-gray-300 flex items-center justify-center text-center p-2 font-bold text-xs bg-[#fee599] dark:text-gray-800 ${className}`}
            style={{ 
                gridRow: `span ${rowSpan}`,
                gridColumn: `span ${colSpan}`
            }}
        >
            {children}
        </div>
    );

    const DataCell = ({ children, className = "", style = {} }: any) => (
        <div 
            className={`border border-gray-300 flex items-center justify-center p-2 text-xs dark:bg-gray-900 ${className}`}
            style={style}
        >
            {children}
        </div>
    );

    return (
        <div className="w-full">
            <div className="min-w-[1800px] relative">
                <div 
                    className="grid border-x border-gray-300 bg-white dark:bg-gray-900"
                    style={{ gridTemplateColumns }}
                >
                {/* Headers Row 1 */}
                <HeaderCell rowSpan={2}>ลำดับ</HeaderCell>
                <HeaderCell rowSpan={2}>ประเภทงานซ่อม</HeaderCell>
                <HeaderCell rowSpan={2}>ประเภท</HeaderCell>
                <HeaderCell rowSpan={2}>ยอดยกมา</HeaderCell>
                <HeaderCell rowSpan={2}>
                    {activeTab === "daily" ? "ใบงานใหม่วันนี้" : activeTab === "monthly" ? "ใบงานใหม่เดือนนี้" : "ใบงานใหม่ปีนี้"}
                </HeaderCell>
                <HeaderCell rowSpan={2}>รวมทั้งหมด</HeaderCell>
                <HeaderCell colSpan={8}>สถานะดำเนินการ</HeaderCell>
                <HeaderCell rowSpan={2}>ยอดยกไป</HeaderCell>
                <HeaderCell rowSpan={2}>KPI</HeaderCell>

                {/* Headers Row 2 (Sub-headers for status) */}
                <HeaderCell className="leading-tight">รออนุมัติ<br/>เปิดใบแจ้งซ่อม</HeaderCell>
                <HeaderCell className="leading-tight">รอมอบหมาย<br/>งานช่าง</HeaderCell>
                <HeaderCell className="leading-tight">อยู่ระหว่าง<br/>ดำเนินการ</HeaderCell>
                <HeaderCell>พักใบงาน</HeaderCell>
                <HeaderCell>คืนงาน</HeaderCell>
                <HeaderCell>ยกเลิก</HeaderCell>
                <HeaderCell>ส่งซ่อมนอก</HeaderCell>
                <HeaderCell className="leading-tight">ดำเนินการ<br/>เสร็จแล้ว</HeaderCell>

                {/* Body / Status States */}
                {loading ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 border-t border-gray-200 bg-white dark:bg-gray-900">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-3"></div>
                        <p className="text-gray-500 font-medium text-sm">กำลังโหลดข้อมูล...</p>
                    </div>
                ) : (!hasSearched || displayData.length === 0) ? (
                    <div className="col-span-full py-12 text-center text-gray-500 font-bold bg-white dark:bg-gray-900 border-t border-gray-200 uppercase">
                        ไม่พบข้อมูล
                    </div>
                ) : (
                    <>
                        {/* Data Rows */}
                        {displayData.map((row) => (
                            <React.Fragment key={row.id}>
                                {row.subRows.map((sub, idx) => (
                                    <React.Fragment key={idx}>
                                        {idx === 0 && (
                                            <>
                                                <DataCell className="bg-white" style={{ gridRow: `span ${row.subRows.length}` }}>{row.id}</DataCell>
                                                <DataCell className="bg-white !justify-start font-medium px-4" style={{ gridRow: `span ${row.subRows.length}` }}>{row.title}</DataCell>
                                            </>
                                        )}
                                        {(() => {
                                            const rowBg = sub.type === "PM" ? "bg-[#f2f2f2]" : sub.type === "การซ่อม" ? "bg-[#e2efda]" : "bg-white";
                                            return (
                                                <>
                                                    <DataCell className={`font-bold ${sub.type === "PM" ? "bg-[#808080] text-white" : sub.type === "การซ่อม" ? "bg-green-600 text-white" : "bg-white"}`}>
                                                        {sub.type}
                                                    </DataCell>
                                                    <DataCell className={rowBg}>{sub.broughtForward}</DataCell>
                                                    <DataCell className={rowBg}>{sub.newWork}</DataCell>
                                                    <DataCell className={`${rowBg} font-bold`}>{sub.total}</DataCell>
                                                    <DataCell className={rowBg}>{sub.waitingApprove}</DataCell>
                                                    <DataCell className={rowBg}>{sub.waitingAssign}</DataCell>
                                                    <DataCell className={rowBg}>{sub.inProgress}</DataCell>
                                                    <DataCell className={rowBg}>{sub.suspended}</DataCell>
                                                    <DataCell className={rowBg}>{sub.returned}</DataCell>
                                                    <DataCell className={rowBg}>{sub.cancelled}</DataCell>
                                                    <DataCell className={rowBg}>{sub.outsourced}</DataCell>
                                                    <DataCell className={`${rowBg} font-semibold`}>{sub.completed}</DataCell>
                                                    <DataCell className={`${rowBg} font-bold`}>{sub.carriedForward}</DataCell>
                                                    <DataCell className={`${rowBg} font-bold text-blue-600`}>{sub.kpi.toFixed(2)}</DataCell>
                                                </>
                                            );
                                        })()}
                                    </React.Fragment>
                                ))}
                            </React.Fragment>
                        ))}

                        {/* Summary Row */}
                        <div 
                            className="border border-gray-300 flex items-center justify-end pr-8 p-3 font-bold text-sm bg-[#fce4d6] dark:text-gray-800"
                            style={{ gridColumn: "span 3" }}
                        >
                            รวม
                        </div>
                        {(() => {
                            const totals = {
                                broughtForward: 0,
                                newWork: 0,
                                total: 0,
                                waitingApprove: 0,
                                waitingAssign: 0,
                                inProgress: 0,
                                suspended: 0,
                                returned: 0,
                                cancelled: 0,
                                outsourced: 0,
                                completed: 0,
                                carriedForward: 0,
                            };
                            displayData.forEach(row => row.subRows.forEach(sub => {
                                totals.broughtForward += sub.broughtForward;
                                totals.newWork += sub.newWork;
                                totals.total += sub.total;
                                totals.waitingApprove += sub.waitingApprove;
                                totals.waitingAssign += sub.waitingAssign;
                                totals.inProgress += sub.inProgress;
                                totals.suspended += sub.suspended;
                                totals.returned += sub.returned;
                                totals.cancelled += sub.cancelled;
                                totals.outsourced += sub.outsourced;
                                totals.completed += sub.completed;
                                totals.carriedForward += sub.carriedForward;
                            }));
                            
                            return (
                                <>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.broughtForward}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.newWork}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.total}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.waitingApprove}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.waitingAssign}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.inProgress}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.suspended}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.returned}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.cancelled}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.outsourced}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.completed}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold dark:text-gray-800">{totals.carriedForward}</DataCell>
                                    <DataCell className="bg-[#fce4d6] font-extrabold text-blue-700">
                                        {totals.total > 0 ? ((totals.completed / totals.total) * 100).toFixed(2) : "0.00"}
                                    </DataCell>
                                </>
                            );
                        })()}
                    </>
                )}
            </div>
        </div>
    </div>
);
};

export default DataTableRepairEfficiency;
