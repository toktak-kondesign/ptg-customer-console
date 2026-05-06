import React from 'react'
interface SummaryTotal {
    SuspendedOrders: number;
    TotalDowntime: string;
    TotalOrders: number;
}

interface DayBoxCardsProps {
    summaryTotal: SummaryTotal;
}
export default function DayBoxCards({ summaryTotal }: DayBoxCardsProps) {
    console.log('Rendering DayBoxCards with summaryTotal:', summaryTotal);
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full lg:w-auto">

            {/* จำนวนใบงานทั้งหมด */}
            <div className="bg-white rounded-xl border shadow-sm px-6 py-4 flex items-center gap-4 min-w-[200px]">
                <div className="bg-blue-100 text-blue-600 p-3 rounded-lg text-xl">
                    📄
                </div>
                <div>
                    <p className="text-xs text-gray-500">จำนวนใบงานทั้งหมด</p>
                    <p className="text-2xl font-bold text-gray-800">{summaryTotal.TotalOrders}</p>
                </div>
            </div>

            {/* จำนวนใบงานที่พัก */}
            <div className="bg-white rounded-xl border shadow-sm px-6 py-4 flex items-center gap-4 min-w-[200px]">
                <div className="bg-orange-100 text-orange-600 p-3 rounded-lg text-xl">
                    ⏸
                </div>
                <div>
                    <p className="text-xs text-gray-500">อยู่ระหว่างพักใบงาน</p>
                    <p className="text-2xl font-bold text-orange-600">{summaryTotal.SuspendedOrders}</p>
                </div>
            </div>

            {/* ระยะเวลาพักรวม */}
            <div className="bg-white rounded-xl border shadow-sm px-6 py-4 flex items-center gap-4 min-w-[200px]">
                <div className="bg-green-100 text-green-600 p-3 rounded-lg text-xl">
                    ⏱
                </div>
                <div>
                    <p className="text-xs text-gray-500">ระยะเวลาพักรวม</p>
                    <p className="text-2xl font-bold text-green-600">{summaryTotal.TotalDowntime}</p>
                </div>
            </div>

        </div>
    )
}
