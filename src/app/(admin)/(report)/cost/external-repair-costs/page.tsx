'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import { Modal } from '@/components/ui/modal';
import SearchForm from './searchForm';
import callApi from '@/services/api';
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

export default function RepairBuildingConstructPage() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [filters, setFilters] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RowData[]>([]);

  /* ――― helper: "มกราคม 2568" -> "2025-01" ――― */
  const beMonthToISO = (thai: string) => {
    if (!thai) return '';
    const d = dayjs(thai, 'MMMM BBBB', 'th');
    return d.isValid() ? d.format('YYYY-MM') : '';
  };

  const exportToExcel = async () => {
    if (data.length === 0) return;
    const exportData = data.map((r) => ({
      'ลำดับ': r.id,
      'เดือน/ปี': r.month_th,
      'จำนวนใบงาน': r.total_count,
      'ค่าใช้จ่ายรวม (บาท)': r.total_expenses,
      'ค่าเฉลี่ย/งาน (บาท)': r.avg_expenses,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Summary');
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    saveAs(
      blob,
      `external_repair_summary_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`
    );
  };

  /* query string */
  const buildQuery = () => {
    const q = new URLSearchParams({
      ...(filters.startMonth && { start_month_year: beMonthToISO(filters.startMonth) }),
      ...(filters.endMonth && { end_month_year: beMonthToISO(filters.endMonth) }),
      ...(filters.statusFilter && { status: filters.statusFilter }),
      ...(filters.companyFilter && { company: filters.companyFilter }),
      ...(filters.divisionFilter && { division: filters.divisionFilter }),
      ...(filters.departmentFilter && { department: filters.departmentFilter }),
    });
    return q.toString();
  };

  /* load data */
  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await callApi<{ data: any[] }>(
        `${API_BASE_URL}/v1/report/external-repair-report-statistics-by-provider?${buildQuery()}`
      );

      setData(
        res.data.map((r, idx) => ({
          id: idx + 1,
          month_th: dayjs(`${r.year}-${r.month}-01`)
            .locale('th')
            .format('MMMM BBBB'),            // “มิถุนายน 2568”
          total_count: r.total_count,
          total_expenses: r.total_expenses,
          avg_expenses: r.avg_expenses,
        }))
      );
    } catch (e) {
      console.error('โหลดข้อมูลล้มเหลว:', e);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  /* initial + on filter change */
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  /* เอาค่าจาก SearchForm */
  const handleSearch = (f: any) => setFilters(f);

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"
        pageName={['รายงาน', 'สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก']}
        paths={['', '']}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <SearchForm onSearch={handleSearch} />

        <div className="overflow-x-auto mt-4">
          <div className="flex justify-end mt-2 mb-4">
            <button
              onClick={exportToExcel}
              disabled={loading || data.length === 0}
              className={`rounded px-4 py-2 text-sm font-medium text-white transition
      ${loading || data.length === 0
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-green-600 hover:bg-green-700'}`}
            >
              Download Excel
            </button>
          </div>
          <DataTable
            id="external-expenses"
            className="w-full text-sm"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', nowrap: true },
              { id: 'month_th', label: 'เดือน/ปี', align: 'left', nowrap: true },
              { id: 'total_count', label: 'รายการซ่อม', align: 'center', nowrap: true },
              {
                id: 'total_expenses',
                label: 'ค่าใช้จ่ายรวม (บาท)',
                align: 'center',
                nowrap: true,
                renderCell: v => <>{Number(v).toLocaleString('th-TH')}</>,
              },
              {
                id: 'avg_expenses',
                label: 'ค่าเฉลี่ย/งาน (บาท)',
                align: 'center',
                nowrap: true,
                renderCell: v => <>{Number(v).toLocaleString('th-TH')}</>,
              },
            ]}
            data={data}
            isLoading={loading}
            hasPagination
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}