'use client';

import { useAuth } from '@/context/auth/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartBar } from '@fortawesome/free-regular-svg-icons';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { useEffect, useState, useCallback } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';

type MetricCardProps = {
  title: string;
  count: string | number;
  color: string;
};

const MetricCard = ({ title, count, color }: MetricCardProps) => {
  return (
    <div className="flex flex-col justify-between h-full rounded-md overflow-hidden shadow-sm border border-gray-200 bg-white">
      <div className="p-4 flex flex-col items-center justify-center">
        <div className="text-2xl font-medium text-gray-600">{count}</div>
      </div>
      <div className={`py-2 px-4 ${color} text-center`}>
        <span className="text-sm font-medium text-white">{title}</span>
      </div>
    </div>
  );
};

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
// Table component
const DataTable = ({ title }: { title: string }) => {
  // Sample data for the table
  const data = [
    {
      id: 'YYG001',
      col1: '',
      col2: '',
      col3: '',
      col4: '',
      col5: '',
      col6: '',
      col7: '38',
    },
    {
      id: 'สาขา',
      col1: '',
      col2: '',
      col3: '',
      col4: '',
      col5: '',
      col6: '',
      col7: '',
    },
    {
      id: 'PG007',
      col1: '',
      col2: '',
      col3: '',
      col4: '',
      col5: '',
      col6: '',
      col7: '',
    },
    {
      id: 'MF001',
      col1: '9',
      col2: '',
      col3: '',
      col4: '',
      col5: '',
      col6: '',
      col7: '186',
    },
    {
      id: 'MT153',
      col1: '7',
      col2: '',
      col3: '',
      col4: '',
      col5: '',
      col6: '',
      col7: '360',
    },
    {
      id: 'MT192',
      col1: '7',
      col2: '2',
      col3: '',
      col4: '',
      col5: '',
      col6: '',
      col7: '476',
    },
  ];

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
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-gray-100">
              <th className="px-3 py-2 border">สำนักงาน</th>
              <th className="px-3 py-2 border">ครัวเรือน</th>
              <th className="px-3 py-2 border">รอตรวจสอบ</th>
              <th className="px-3 py-2 border">อนุมัติแล้ว</th>
              <th className="px-3 py-2 border">สิ้นสุด / ยกเลิก</th>
              <th className="px-3 py-2 border">รอผู้รับรู้จำนวน</th>
              <th className="px-3 py-2 border">ยกเลิกแล้ว</th>
              <th className="px-3 py-2 border">จำนวน</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id} className="border-b">
                <td className="px-3 py-2 border">{row.id}</td>
                <td className="px-3 py-2 border">{row.col1}</td>
                <td className="px-3p py-2 border">{row.col2}</td>
                <td className="px-3 y-2 border">{row.col3}</td>
                <td className="px-3 py-2 border">{row.col4}</td>
                <td className="px-3 py-2 border">{row.col5}</td>
                <td className="px-3 py-2 border">{row.col6}</td>
                <td className="px-3 py-2 border">{row.col7}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const serviceTypeBuilding = [
  { name: 'อยู่ระหว่างดำเนินการ (20)', y: 20, color: '#F9C730' }, // Matches "กำลังดำเนินการ"
  { name: 'รอผู้จัดการฝ่ายอนุมัติ (15)', y: 15, color: '#00C6FF' }, // Matches "รอตรวจสอบ"
  { name: 'กำลังจัด (80)', y: 80, color: '#008000' }, // Retained, no direct match
  { name: 'สิ้นสุด / ยกเลิก (80)', y: 80, color: '#8E44AD' }, // Partial match with "ยกเลิก"
  { name: 'รอมอบหมายงานช่าง (3)', y: 3, color: '#FF69B4' }, // Matches "รอผู้รับรู้จำนวน"
  { name: 'ยกเลิกแล้ว (0)', y: 0, color: '#3498DB' }, // Retained, similar to "ยกเลิก"
  { name: 'ดำเนินการเสร็จแล้ว (100)', y: 100, color: '#2ECC71' }, // Matches "สำเร็จ"
  { name: 'ยกเลิก (1)', y: 1, color: '#E74C3C' }, // Direct match
  { name: 'พักใบงาน (10)', y: 10, color: '#6366F1' }, // New status, indigo-500
  { name: 'รออนุมัติพักใบงาน (25)', y: 25, color: '#F59E0B' }, // New status, amber-500
  { name: 'ส่งซ่อมภายนอก (5)', y: 5, color: '#10B981' }, // New status, emerald-500
  { name: 'รออนุมัติคืนงาน (3)', y: 3, color: '#EC4899' }, // New status, pink-500
  { name: 'ผู้จัดการฝ่ายไม่อนุมัติ (42)', y: 42, color: '#6B7280' }, // New status, gray-500
];

const serviceType = [
  { name: 'อยู่ระหว่างดำเนินการ (30)', y: 30, color: '#F9C730' }, // Matches "กำลังดำเนินการ"
  { name: 'รอผู้จัดการฝ่ายอนุมัติ (25)', y: 25, color: '#00C6FF' }, // Matches "รอตรวจสอบ"
  { name: 'กำลังจัด (99)', y: 99, color: '#008000' }, // Retained, no direct match
  { name: 'สิ้นสุด / ยกเลิก (80)', y: 80, color: '#8E44AD' }, // Partial match with "ยกเลิก"
  { name: 'รอมอบหมายงานช่าง (3)', y: 3, color: '#FF69B4' }, // Matches "รอผู้รับรู้จำนวน"
  { name: 'ยกเลิกแล้ว (0)', y: 0, color: '#3498DB' }, // Retained, similar to "ยกเลิก"
  { name: 'ดำเนินการเสร็จแล้ว (358)', y: 358, color: '#2ECC71' }, // Matches "สำเร็จ"
  { name: 'ยกเลิก (1)', y: 1, color: '#E74C3C' }, // Direct match
  { name: 'พักใบงาน (10)', y: 10, color: '#6366F1' }, // New status, indigo-500
  { name: 'รออนุมัติพักใบงาน (25)', y: 25, color: '#F59E0B' }, // New status, amber-500
  { name: 'ส่งซ่อมภายนอก (5)', y: 5, color: '#10B981' }, // New status, emerald-500
  { name: 'รออนุมัติคืนงาน (3)', y: 3, color: '#EC4899' }, // New status, pink-500
  { name: 'ผู้จัดการฝ่ายไม่อนุมัติ (44)', y: 44, color: '#6B7280' }, // New status, gray-500
];

// Pie Chart component
const PieChart = ({ title, data }: { title: string; data: PieData[] }) => {
  const options = {
    chart: {
      type: 'pie',
      height: 300,
    },
    title: {
      text: '',
    },
    credits: { eneble: false },
    tooltip: {
      pointFormat: '{series.name}: <b>{point.percentage:.1f}%</b>',
    },
    plotOptions: {
      pie: {
        allowPointSelect: true,
        cursor: 'pointer',
        dataLabels: {
          enabled: true,
          format: '{point.name}: {point.percentage:.1f} %',
        },
      },
    },
    series: [
      {
        name: 'สัดส่วน',
        colorByPoint: true,
        data: data,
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

const categoriesType = [
  'ยานพาหนะ (189)',
  'เครื่องจักรโรงงาน (40)',
  'ระบบไฟฟ้า & แอร์สำนักงาน (21)',
  'เครื่องคอมพิวเตอร์ (349)',
  'งานซ่อมอาคาร & ก่อสร้าง (248)',
];

const categoriesTypeData = [189, 40, 21, 349, 248];

const categoriesDevice = [
  'ยานพาหนะ (150)',
  'เครื่องจักรโรงงาน (100)',
  'ระบบไฟฟ้า & แอร์สำนักงาน (88)',
  'เครื่องคอมพิวเตอร์ (98)',
];

const categoriesDeviceData = [150, 100, 88, 98];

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
    credits: { eneble: false },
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

  const fetchDashboardData = useCallback(async () => {
    try {
      const data = await callApi<{
        countAllServiceReq: number;
        countServicestatus: ServiceStatus[];
        counRrepair_type: RepairType[];
      }>(`${API_BASE_URL}/v1/dashboard`, 'GET');
      console.log(`data`, data);

      setAllCount(data.countAllServiceReq);
      setStatusCounts(data.countServicestatus);
      setRepairTypes(data.counRrepair_type);
      setDynamicCategoriesType(data.counRrepair_type.map((item) => `${item.type_name} (${item.request_count})`));
      setDynamicCategoriesTypeData(data.counRrepair_type.map((item) => item.request_count));
      
      // Transform repair type data for pie chart
      // Define colors for repair types
      const repairTypeColors = {
        'ยานพาหนะ': '#F9C730',
        'เครื่องจักรโรงงาน': '#00C6FF',
        'ระบบไฟฟ้า & แอร์สำนักงาน': '#008000',
        'เครื่องคอมพิวเตอร์': '#8E44AD',
        'งานซ่อมอาคาร & ก่อสร้าง': '#FF69B4'
      };
      
      // Create pie chart data
      const pieData = data.counRrepair_type.map((item) => ({
        name: `${item.type_name} (${item.request_count})`,
        y: item.request_count,
        color: repairTypeColors[item.type_name as keyof typeof repairTypeColors] || '#3498DB'
      }));
      
      setRepairTypePieData(pieData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);


  const statusColors: Record<string, string> = {
    รอผู้จัดการฝ่ายอนุมัติ: 'bg-blue-500',
    รอมอบหมายงานช่าง: 'bg-indigo-700',
    อยู่ระหว่างดำเนินการ: 'bg-pink-500',
    รอส่งมอบ: 'bg-red-500',
    สำเร็จ: 'bg-green-600',
    ยกเลิก: 'bg-red-600',
    ส่งซ่อมภายนอก: 'bg-purple-600',
  };

  const firstRow = [
    {
      title: 'รายการแจ้งซ่อมทั้งหมด',
      count: allCount,
      color: 'bg-orange-500',
    },
    {
      title: 'รอ ผจก.ฝ่ายอนุมัติ',
      count: statusCounts.find((item) => item.running_no === 1)?.request_count ?? 0,
      color: statusColors['รอผู้จัดการฝ่ายอนุมัติ'],
    },
    {
      title: 'รอมอบหมายช่าง',
      count: statusCounts.find((item) => item.running_no === 2)?.request_count ?? 0,
      color: statusColors['รอมอบหมายงานช่าง'],
    },
    {
      title: 'ส่งซ่อมภายนอก',
      count: statusCounts.find((item) => item.running_no === 8)?.request_count ?? 0,
      color: statusColors['ส่งซ่อมภายนอก'],
    },
  ];

  const secondRow = [
    {
      title: 'อยู่ระหว่างดำเนินการ',
      count: statusCounts.find((item) => item.running_no === 3)?.request_count ?? 0,
      color: statusColors['อยู่ระหว่างดำเนินการ'],
    },
    {
      title: 'รอส่งมอบ',
      count: statusCounts.find((item) => item.running_no === 11)?.request_count ?? 0,
      color: statusColors['รอส่งมอบ'],
    },
    {
      title: 'สำเร็จ',
      count: statusCounts.find((item) => item.running_no === 4)?.request_count ?? 0,
      color: statusColors['สำเร็จ'],
    },
    {
      title: 'ยกเลิก',
      count: statusCounts.find((item) => item.running_no === 5)?.request_count ?? 0,
      color: statusColors['ยกเลิก'],
    },
  ];

  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">ยินดีต้อนรับ คุณ {user?.name}</h1>
      </div>

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <div className="col-span-12">
          <div className="mb-4">
            <h3 className="text-lg font-medium mb-2">ข้อมูลงานซ่อม</h3>
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            {firstRow.map((item, idx) => (
              <MetricCard key={idx} title={item.title} count={item.count} color={item.color} />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {secondRow.map((item, idx) => (
              <MetricCard key={idx} title={item.title} count={item.count} color={item.color} />
            ))}
          </div>

          {/* Data tables and charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* <div className="lg:col-span-7">
             
              <PieChart
                title="สรุปสถานะงานซ่อมอาคารและก่อสร้าง"
                data={serviceTypeBuilding}
              />
            </div> */}

            <div className="lg:col-span-12">
              <PieChart title="สรุปสถานะงานซ่อมบำรุง/ติดตั้งอุปกรณ์" data={serviceType} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            <div>
              <BarChart
                title="สถิติการซ่อมแยกตามประเภทงานซ่อม"
                categories={dynamicCategoriesType}
                data={dynamicCategoriesTypeData}
              />
            </div>
            <div>
              <PieChart
                title="สัดส่วนประเภทงานซ่อม"
                data={repairTypePieData}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
