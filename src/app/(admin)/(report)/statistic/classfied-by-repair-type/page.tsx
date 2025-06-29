'use client';

import { useAuth } from '@/context/auth/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartBar } from '@fortawesome/free-regular-svg-icons';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { useEffect, useState, useCallback, useRef } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

type ServiceStatus = {
  serviceStatus_name: string;
  running_no: number;
  request_count: number;
};

type RepairType = {
  type_name: string;
  running_no: number;
  request_count: number;
};

interface PieData {
  name: string;
  y: number;
  color: string;
}

// Define color mappings for different service statuses
const statusColorsForPie: Record<string, string> = {
  รอผู้จัดการฝ่ายอนุมัติ: '#00C6FF',
  รอมอบหมายงานช่าง: '#FF69B4',
  อยู่ระหว่างดำเนินการ: '#F9C730',
  ดำเนินการเสร็จแล้ว: '#2ECC71',
  ยกเลิก: '#E74C3C',
  ส่งซ่อมภายนอก: '#10B981',
  รออนุมัติปิดงาน: '#F59E0B',
};

// Bar Chart component
const BarChart = ({
  title,
  categories,
  data,
}: {
  title: string;
  categories: string[];
  data: number[];
}) => {
  const options = {
    chart: {
      type: 'column',
      height: 300,
    },
    title: {
      text: '',
    },
    xAxis: {
      categories: categories,
      labels: {
        rotation: -45,
        style: {
          fontSize: '8px',
        },
      },
    },
    yAxis: {
      title: {
        text: 'จำนวน',
      },
    },
    credits: {
      enabled: false,
    },
    series: [
      {
        name: 'จำนวน',
        data: data,
        color: '#3498DB',
      },
    ],
  };

  return (
    <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
      <div className="flex items-center mb-4">
        <div className="w-6 h-6 flex items-center justify-center mr-2">
          <span className="text-base">
            <FontAwesomeIcon icon={faChartBar} />
          </span>
        </div>
        <h2 className="text-sm font-medium">{title}</h2>
      </div>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [allCount, setAllCount] = useState<number>(0);
  const [statusCounts, setStatusCounts] = useState<ServiceStatus[]>([]);
  const [repairTypes, setRepairTypes] = useState<RepairType[]>([]);
  const [dynamicCategoriesType, setDynamicCategoriesType] = useState<string[]>([]);
  const [dynamicCategoriesTypeData, setDynamicCategoriesTypeData] = useState<number[]>([]);
  const [repairTypePieData, setRepairTypePieData] = useState<PieData[]>([]);
  const [serviceStatusPieData, setServiceStatusPieData] = useState<PieData[]>([]);
  const [filters, setFilters] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const dashboardRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [allData, setAllData] = useState<any[]>([]); // เก็บข้อมูลทุกแถว

  /** แปลงวันที่ไทยเป็น yyyy-MM-dd HH:mm:ss */
  const parseThaiDate = (d: string, end = false) => {
    const dd = dayjs(d, 'D MMMM BBBB', 'th');
    return dd.isValid() ? dd.format(`YYYY-MM-DD ${end ? '23:59:59' : '00:00:00'}`) : '';
  };

  /** query string จาก filter */
  const buildQueryString = (extra = {}) => {
    const q = new URLSearchParams({
      ...(filters?.serviceProviderFilter && { staff_id: filters.serviceProviderFilter }),
      ...(filters?.serviceTypeFilter && { serviceType_id: filters.serviceTypeFilter }),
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
        `${API_BASE_URL}/v1/report/maintenance-requests-by-repair-category?${buildQueryString()}`,
      );
      const mapped = res.data.map((item, idx) => ({
        id: idx + 1,
        type: item.type_name,
        total_count: item.total_count,
      }));
      setData(mapped);
      setAllData(mapped); // เก็บข้อมูลทุกแถว
      setDynamicCategoriesType(res.data.map((item) => item.type_name));
      setDynamicCategoriesTypeData(res.data.map((item) => item.total_count));
    } catch (e) {
      console.error('โหลดข้อมูลล้มเหลว', e);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const handleSearch = (f: any) => setFilters(f);

  // ฟังก์ชันสำหรับดาวน์โหลด PDF เฉพาะ dashboard+ตาราง (ทุกแถว)
  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    document.body.style.overflow = 'hidden';
    await new Promise((r) => setTimeout(r, 100));
    const element = printRef.current;
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 24;
    let pdfWidth = pageWidth - margin * 2;
    let pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    if (pdfHeight > pageHeight - margin * 2) {
      pdfHeight = pageHeight - margin * 2;
      pdfWidth = (canvas.width * pdfHeight) / canvas.height;
    }
    pdf.addImage(imgData, 'PNG', (pageWidth - pdfWidth) / 2, margin, pdfWidth, pdfHeight);
    // --- เปิดไฟล์ PDF ใน tab ใหม่ (ไม่ดาวน์โหลดทันที) ---
    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 10000); // cleanup url หลัง 10 วินาที
    document.body.style.overflow = '';
  };

  // ฟังก์ชันแสดง filter summary
  const renderFilterSummary = () => {
    if (!filters) return null;
    // แปลงค่าที่เลือกให้อ่านง่าย
    const filterList = [];
    if (filters.startDate) filterList.push(`วันที่เริ่มต้น: ${filters.startDate}`);
    if (filters.endDate) filterList.push(`ถึงวันที่: ${filters.endDate}`);
    if (filters.serviceTypeFilter) filterList.push(`ประเภทงานซ่อม: ${filters.serviceTypeFilter}`);
    if (filters.statusFilter) filterList.push(`สถานะ: ${filters.statusFilter}`);
    if (filters.searchTerm) filterList.push(`ค้นหา: ${filters.searchTerm}`);
    if (filterList.length === 0) return null;
    return (
      <div className="mb-4 text-xs text-gray-700 dark:text-gray-200 border border-gray-200 rounded p-2 bg-gray-50">
        <b>ข้อมูลการค้นหา:</b>
        <ul className="list-disc ml-4">
          {filterList.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
    );
  };

  useEffect(() => {
    fetchStats(); // ดึงข้อมูลทันทีเมื่อเข้าเพจ ไม่ต้องรอ filter
  }, [fetchStats]);

  return (
    <>
      <div className="p-4">
        <PageBreadCrumb
          pageTitle="สถิติแจ้งซ่อมแบ่งตามประเภทงานซ่อม"
          pageName={['รายงาน', 'สถิติแจ้งซ่อมแบ่งตามประเภทงานซ่อม']}
          paths={['', '']}
        />
      </div>
      {/* dashboard ปกติ */}
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800" ref={dashboardRef}>
        <SearchForm onSearch={handleSearch} />
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={handleDownloadPDF}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
            ดาวน์โหลดรายงาน
          </Button>
        </div>
        <div className="grid grid-cols-12 gap-4 md:gap-6">
          <div className="col-span-12">
            <div className="grid grid-cols-1 lg:grid-cols-1 gap-4 mt-4">
              <div>
                <BarChart
                  title="สถิติการซ่อมแยกตามประเภทงานซ่อม"
                  categories={dynamicCategoriesType}
                  data={dynamicCategoriesTypeData}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'type',
                label: 'ประเภทงานซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'total_count',
                label: 'สถิติการแจ้งซ่อม (รายการ)',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
            ]}
            data={data}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
      {/* dashboard สำหรับ export PDF (hidden) */}
      <div style={{ position: 'absolute', left: '-9999px', top: 0 }} ref={printRef}>
        <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
          {renderFilterSummary()}
          <div className="grid grid-cols-12 gap-4 md:gap-6">
            <div className="col-span-12">
              <div className="grid grid-cols-1 lg:grid-cols-1 gap-4 mt-4">
                <div>
                  <BarChart
                    title="สถิติการซ่อมแยกตามประเภทงานซ่อม"
                    categories={dynamicCategoriesType}
                    data={dynamicCategoriesTypeData}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3">
            <table className="w-full text-sm border border-gray-200">
              <thead>
                <tr>
                  <th className="border p-2">ลำดับ</th>
                  <th className="border p-2">ประเภทงานซ่อม</th>
                  <th className="border p-2">สถิติการแจ้งซ่อม (รายการ)</th>
                </tr>
              </thead>
              <tbody>
                {allData.map((row) => (
                  <tr key={row.id}>
                    <td className="border p-2 text-center">{row.id}</td>
                    <td className="border p-2">{row.type}</td>
                    <td className="border p-2 text-center">{row.total_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}