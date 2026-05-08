'use client';

import React from "react";

export interface StaffData {
    staff_id: number;
    staff_name: string;
    working_days: number;
    total_tickets: number;
    total_score: number;
    avg_score_per_day: number;
    avg_satisfaction: number;
}

export interface MonthlyReportItem {
    repair_type_id: string;
    // type_name: string;
    orgUnitLowName: string;
    users: StaffData[];
}

interface Props {
    loading: boolean;
    data: MonthlyReportItem[];
}

const DataTableMonthlySummary: React.FC<Props> = ({ loading, data }) => {
    // Grid structure: ที่ | ชื่อ-นามสกุล | จำนวนวันทำงาน | จำนวนใบแจ้งซ่อม | คะแนน | ค่าเฉลี่ย/วัน/คน | ความพึงพอใจ/ค่าเฉลี่ย | หมายเหตุ
    const gridTemplate = "60px 1fr 120px 120px 110px 110px 140px 150px";

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-3"></div>
                <p className="text-gray-500 font-medium text-sm">กำลังโหลดข้อมูล...</p>
            </div>
        );
    }

    const hasActualData = data.some(group => group.users && group.users.length > 0);

    return (
        <div className="w-full overflow-x-auto">
            <div className="relative" style={{ minWidth: '1000px' }}>
                <style jsx>{`
                    .cell { border: 1px solid #d1d5db; padding: 8px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 13px; }
                    .header { background-color: #f2f2f2; font-weight: bold; }
                `}</style>
                
                <div className="border border-gray-300 bg-white">
                    {/* ===== Header ===== */}
                    <div className="grid header" style={{ gridTemplateColumns: gridTemplate }}>
                        <div className="cell">ที่</div>
                        <div className="cell">ชื่อ-นามสกุล</div>
                        <div className="cell">จำนวนวันทำงาน</div>
                        <div className="cell">จำนวนใบแจ้งซ่อม</div>
                        <div className="cell">คะแนน</div>
                        <div className="cell">ค่าเฉลี่ย/<br/>วัน/คน</div>
                        <div className="cell">ความพึงพอใจ/<br/>ค่าเฉลี่ย</div>
                        <div className="cell">หมายเหตุ</div>
                    </div>

                    {/* ===== Data ===== */}
                    {!hasActualData ? (
                        <div className="p-10 text-center text-gray-500 font-bold uppercase border-t border-gray-300">
                            ไม่พบข้อมูล
                        </div>
                    ) : (
                        data.map((group, gIdx) => {
                            if (!group.users || group.users.length === 0) return null;

                            const totalDays = group.users.reduce((sum, u) => sum + (u.working_days || 0), 0);
                            const totalTickets = group.users.reduce((sum, u) => sum + (u.total_tickets || 0), 0);
                            const totalScore = group.users.reduce((sum, u) => sum + (u.total_score || 0), 0);
                            const totalAvgScoreDayKind = group.users.reduce((sum, u) => sum + (u.avg_score_per_day || 0), 0);
                            const totalAvgSatis = group.users.reduce((sum, u) => sum + (u.avg_satisfaction || 0), 0);
                            
                            const avgUsers = group.users.length;
                            const avgDays = totalDays / avgUsers;
                            const avgTickets = totalTickets / avgUsers;
                            const avgScore = totalScore / avgUsers;
                            const avgAvgScoreDay = totalAvgScoreDayKind / avgUsers;
                            const avgAvgSatis = totalAvgSatis / avgUsers;

                            return (
                                <div key={group.repair_type_id || gIdx}>
                                    {/* Section Header */}
                                    <div className="bg-[#ffe699] border border-gray-300 font-bold p-2 text-sm text-left px-4">
                                        {group.orgUnitLowName}
                                    </div>

                                    {/* User Rows */}
                                    {group.users.map((user, uIdx) => (
                                        <div key={user.staff_id || uIdx} className="grid" style={{ gridTemplateColumns: gridTemplate }}>
                                            <div className="cell">{uIdx + 1}</div>
                                            <div className="cell" style={{ justifyContent: 'flex-start', textAlign: 'left' }}>{user.staff_name}</div>
                                            <div className="cell">{user.working_days}</div>
                                            <div className="cell">{user.total_tickets}</div>
                                            <div className="cell">{user.total_score.toFixed(2)}</div>
                                            <div className="cell">{user.avg_score_per_day.toFixed(2)}</div>
                                            <div className="cell">{user.avg_satisfaction.toFixed(2)}</div>
                                            <div className="cell"></div>
                                        </div>
                                    ))}

                                    {/* Totals Sum */}
                                    <div className="grid font-bold bg-[#fce4d6]" style={{ gridTemplateColumns: gridTemplate }}>
                                        <div className="cell" style={{ gridColumn: '1 / 3' }}>รวมคะแนน</div>
                                        <div className="cell">{totalDays}</div>
                                        <div className="cell">{totalTickets}</div>
                                        <div className="cell">{totalScore.toFixed(0)}</div>
                                        <div className="cell">{totalAvgScoreDayKind.toFixed(1)}</div>
                                        <div className="cell">{totalAvgSatis.toFixed(2)}</div>
                                        <div className="cell"></div>
                                    </div>

                                    {/* Totals Avg */}
                                    <div className="grid font-bold bg-[#fce4d6]" style={{ gridTemplateColumns: gridTemplate }}>
                                        <div className="cell" style={{ gridColumn: '1 / 3' }}>รวมคะแนน (เฉลี่ย)</div>
                                        <div className="cell">{avgDays.toFixed(2)}</div>
                                        <div className="cell">{avgTickets.toFixed(2)}</div>
                                        <div className="cell">{avgScore.toFixed(2)}</div>
                                        <div className="cell">{avgAvgScoreDay.toFixed(2)}</div>
                                        <div className="cell">{avgAvgSatis.toFixed(2)}</div>
                                        <div className="cell"></div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableMonthlySummary;
