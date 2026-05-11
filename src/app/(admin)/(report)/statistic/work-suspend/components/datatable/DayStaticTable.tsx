'use client';
import React from 'react';
import { DayDataProps } from '../../types/workSuspend';
import ProblemDetailCell from '../ProblemDetailCell';

const suspendRemarkMap: Record<string, string> = {
    '1': 'รออะไหล่',
    '2': 'อื่นๆ',
};

interface DayStaticTableProps {
    data: DayDataProps[];
    loading: boolean;
}

export default function DayStaticTable({ data, loading }: DayStaticTableProps) {
    const gridTemplate = "50px 140px 110px 130px 140px 1fr 140px 140px 150px 110px 130px 1fr 130px";

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-3"></div>
                <p className="text-gray-500 font-medium text-sm">กำลังโหลดข้อมูล...</p>
            </div>
        );
    }

    if (!data || data.length === 0) {
        return (
            <div className="p-10 text-center text-gray-500 font-bold border border-gray-300">
                ไม่พบข้อมูล
            </div>
        );
    }

    // Group by type_name preserving order
    const groups: Record<string, DayDataProps[]> = {};
    const groupOrder: string[] = [];
    for (const row of data) {
        const key = row.type_name || 'ไม่ระบุ';
        if (!groups[key]) {
            groups[key] = [];
            groupOrder.push(key);
        }
        groups[key].push(row);
    }

    return (
        <div className="w-full" style={{ minWidth: '1600px' }}>
            <style jsx>{`
                .dcell { border: 1px solid #d1d5db; padding: 6px 8px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 12px; min-height: 36px; }
                .dcell-left { justify-content: flex-start; text-align: left; }
                .dheader { background-color: #f2f2f2; font-weight: bold; }
            `}</style>
            <div className="border border-gray-300 bg-white">
                {/* Header */}
                <div className="grid dheader" style={{ gridTemplateColumns: gridTemplate }}>
                    <div className="dcell">ที่</div>
                    <div className="dcell">เลขที่แจ้งซ่อม</div>
                    <div className="dcell">วันที่แจ้งซ่อม</div>
                    <div className="dcell">ผู้แจ้งซ่อม</div>
                    <div className="dcell">อุปกรณ์</div>
                    <div className="dcell">รายละเอียดปัญหา</div>
                    <div className="dcell">ผู้รับผิดชอบ</div>
                    <div className="dcell">วันที่เริ่มพักใบงาน</div>
                    <div className="dcell">วันที่สิ้นสุดพักใบงาน</div>
                    <div className="dcell">รวมเวลา</div>
                    <div className="dcell">สาเหตุที่พักใบงาน</div>
                    <div className="dcell">เหตุผลที่พักใบงาน</div>
                    <div className="dcell">สถานะ</div>
                </div>

                {/* Grouped rows */}
                {groupOrder.map((typeName, gIdx) => {
                    const rows = groups[typeName];
                    return (
                        <div key={typeName + gIdx}>
                            {/* Group header */}
                            <div className="bg-[#ffe699] border border-gray-300 font-bold p-2 text-sm text-left px-4">
                                {typeName}
                            </div>

                            {/* Data rows */}
                            {rows.map((row, rIdx) => (
                                <div
                                    key={row.id || rIdx}
                                    className="grid hover:bg-gray-50"
                                    style={{ gridTemplateColumns: gridTemplate }}
                                >
                                    <div className="dcell">{rIdx + 1}</div>
                                    <div className="dcell">
                                        <a
                                            href={`/external-repair-list/form/${row.serviceReq_id}/?mode=view&type=internal&no=${row.ticket_no_assign}`}
                                            className="font-medium text-blue-600 underline hover:text-blue-800"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            {row.ticket_no_assign}
                                        </a>
                                    </div>
                                    <div className="dcell">{row.serviceReq_date || '-'}</div>
                                    <div className="dcell dcell-left">{row.create_by_name || '-'}</div>
                                    <div className="dcell dcell-left">{row.EquipDetail || '-'}</div>
                                    <div className="dcell dcell-left">
                                        <ProblemDetailCell value={row.problem_detail} title="รายละเอียดของปัญหาที่แจ้งซ่อม" />
                                    </div>
                                    <div className="dcell dcell-left">{row.staff_name || '-'}</div>
                                    <div className="dcell">{row.suspend_StartDate || '-'}</div>
                                    <div className="dcell">{row.suspend_EndDate || '-'}</div>
                                    <div className="dcell">{row.total_time || '-'}</div>
                                    <div className="dcell">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-50 text-gray-700 border border-gray-200">
                                            {suspendRemarkMap[row.suspend_remark_id] || row.suspend_remark_id || '-'}
                                        </span>
                                    </div>
                                    <div className="dcell dcell-left">
                                        <ProblemDetailCell value={row.suspend_remark} title="เหตุผลที่พักใบงาน" />
                                    </div>
                                    <div className="dcell">{row.serviceStatus_name || '-'}</div>
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
