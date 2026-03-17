'use client';
import { MonthlyDataApiProps } from '../../types/workSuspend';

interface MonthProps {
    monthlyData: MonthlyDataApiProps;
}
export default function MonthTable({ monthlyData }: MonthProps) {
    return (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            <table className="min-w-full text-sm text-gray-700 dark:text-gray-200">

                <thead className="bg-gray-100 dark:bg-gray-700 text-xs uppercase tracking-wider">
                    <tr>
                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">ลำดับ</th>
                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">เดือน</th>
                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">ปี</th>
                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">
                            จำนวนใบแจ้งซ่อมทั้งหมด
                        </th>

                        <th colSpan={2} className="px-4 py-3 text-center font-semibold border-l">
                            จำนวนใบงานที่พัก
                        </th>

                        <th colSpan={2} className="px-4 py-3 text-center font-semibold">
                            อยู่ระหว่างพักใบงาน
                        </th>

                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">
                            รวมเวลาพัก
                        </th>

                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">
                            เฉลี่ยต่อใบงาน
                        </th>

                        <th rowSpan={2} className="px-4 py-3 text-center font-semibold">
                            อัตราการพักใบงาน
                        </th>
                    </tr>

                    <tr className="bg-gray-50 dark:bg-gray-600">
                        <th className="px-4 py-2 text-center  font-semibold">
                            รออะไหล่
                        </th>
                        <th className="px-4 py-2 text-center font-semibold">
                            อื่นๆ
                        </th>
                        <th className="px-4 py-2 text-center  font-semibold">
                            รออะไหล่
                        </th>
                        <th className="px-4 py-2 text-center font-semibold">
                            อื่นๆ
                        </th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">

                    {monthlyData.data.map((row) => (
                        <tr
                            key={row.id}
                            className="hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                        >
                            <td className="px-4 py-2 text-center font-medium">{row.id}</td>
                            <td className="px-4 py-2 text-center">{row.month_name}</td>
                            <td className="px-4 py-2 text-center">{row.yearTh}</td>

                            <td className="px-4 py-2 text-center font-semibold text-blue-600">
                                {row.total_jobs}
                            </td>

                            <td className="px-4 py-2 text-center">{row.AllTypes1}</td>
                            <td className="px-4 py-2 text-center">{row.AllTypes2}</td>

                            <td className="px-4 py-2 text-center  font-medium">
                                {row.WittingTypes1}
                            </td>
                            <td className="px-4 py-2 text-center  font-medium">
                                {row.WittingTypes2}
                            </td>

                            <td className="px-4 py-2 text-center">{row.TotalDowntime}</td>

                            <td className="px-4 py-2 text-center text-green-600 font-semibold">
                                {row.AvgDowntime}
                            </td>

                            <td className="px-4 py-2 text-center font-semibold">
                                {row.workOrderSuspendRate}
                            </td>
                        </tr>
                    ))}

                </tbody>
            </table>
        </div>
    )
}
