'use client';
import { useState, useCallback } from 'react';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import callApi from '@/services/api';

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

interface ProviderStat {
    id: number;
    provider_name: string;
    in_progress: number;
    done: number;
    waiting: number;
    pause: number;
    returned: number;
    cancel: number;
    total: number;
}

export default function ClassifiedByProvider() {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
    const [filters, setFilters] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<ProviderStat[]>([]);

    /** แปลงวันที่ไทยเป็น yyyy-MM-dd HH:mm:ss */
    const parseThaiDate = (d: string, end = false) => {
        const dd = dayjs(d, 'D MMMM BBBB', 'th');
        return dd.isValid() ? dd.format(`YYYY-MM-DD ${end ? '23:59:59' : '00:00:00'}`) : '';
    };

    /** query string จาก filter */
    const buildQueryString = (extra = {}) => {
        const q = new URLSearchParams({
            ...(filters?.serviceProviderFilter && { provider: filters.serviceProviderFilter }),
            ...(filters?.serviceTypeFilter && { service_type: filters.serviceTypeFilter }),
            ...(filters?.startDate && { create_date_start: parseThaiDate(filters.startDate) }),
            ...(filters?.endDate && { create_date_end: parseThaiDate(filters.endDate, true) }),
            ...extra,
        });
        return q.toString();
    };

    /** ดึงข้อมูลสถิติ */
    const fetchStats = useCallback(async () => {
        setLoading(true);
        try {
            const res = await callApi<{ data: any[] }>(
                `${API_BASE_URL}/v1/repair-service-assign-records/list?${buildQueryString()}`,
            );
            setData(
                res.data.map((item, idx) => ({
                    id: idx + 1,
                    provider_name: item.provider_name,
                    in_progress: item.in_progress,
                    done: item.done,
                    waiting: item.waiting,
                    pause: item.pause,
                    returned: item.returned,
                    cancel: item.cancel,
                    total: item.total,
                })),
            );
        } catch (e) {
            console.error('โหลดข้อมูลล้มเหลว', e);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    /** โหลดครั้งแรกหรือเมื่อกดค้นหา */
    const handleSearch = (f: any) => {
        setFilters(f);
        fetchStats();
    };

    /** ดาวน์โหลดไฟล์จาก Back-end */
    const downloadExcel = async () => {
        try {
            const url = `${API_BASE_URL}/v1/reports/provider-stats/export?${buildQueryString()}`;
            const res = await fetch(url, { credentials: 'include' });
            if (!res.ok) throw new Error('Download failed');
            const blob = await res.blob();
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `provider_stats_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`;
            link.click();
            URL.revokeObjectURL(link.href);
        } catch (err) {
            console.error('ดาวน์โหลดไฟล์ล้มเหลว:', err);
        }
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="สถิติการแจ้งซ่อมแบ่งตามผู้ให้บริการ"
                pageName={['รายงาน', 'สถิติการแจ้งซ่อมแบ่งตามผู้ให้บริการ']}
                paths={['', '']}
            />

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} />

                {/* ปุ่มดาวน์โหลด */}
                <div className="flex justify-end mt-4">
                    <button
                        onClick={downloadExcel}
                        disabled={loading || data.length === 0}
                        className={`rounded px-4 py-2 text-sm font-medium text-white transition
              ${loading || data.length === 0
                                ? 'bg-gray-400 cursor-not-allowed'
                                : 'bg-green-600 hover:bg-green-700'}`}
                    >
                        Download Excel
                    </button>
                </div>

                {/* ตาราง */}
                <div className="overflow-x-auto mt-3">
                    {loading ? (
                        <p className="text-center py-6">กำลังโหลด...</p>
                    ) : data.length === 0 ? (
                        <p className="text-center py-6 text-gray-500">ไม่พบข้อมูล</p>
                    ) : (
                        <table className="w-full text-center border-collapse">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th rowSpan={2} className="border p-2">ลำดับ</th>
                                    <th rowSpan={2} className="border p-2">ผู้ให้บริการ</th>
                                    <th colSpan={7} className="border p-2">สถิติการแจ้งซ่อม</th>
                                </tr>
                                <tr className="bg-gray-100">
                                    {['อยู่ระหว่างดำเนินการ', 'ดำเนินการเสร็จแล้ว', 'รออนุมัติ',
                                        'พักใบงาน', 'คืนงาน', 'ยกเลิก', 'รวม'].map(h => (
                                            <th key={h} className="border p-2">{h}</th>
                                        ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.map(r => (
                                    <tr key={r.id}>
                                        <td className="border p-2">{r.id}</td>
                                        <td className="border p-2">{r.provider_name}</td>
                                        <td className="border p-2">{r.in_progress}</td>
                                        <td className="border p-2">{r.done}</td>
                                        <td className="border p-2">{r.waiting}</td>
                                        <td className="border p-2">{r.pause}</td>
                                        <td className="border p-2">{r.returned}</td>
                                        <td className="border p-2">{r.cancel}</td>
                                        <td className="border p-2 font-semibold">{r.total}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}