'use client';

import { useAuth } from '@/context/auth/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartBar } from '@fortawesome/free-regular-svg-icons';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { useEffect, useState, useCallback } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';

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
  const originalData = [
    {
      id: 1,
      type: 'ยานพาหนะ',
      stat: '20',
    },
    {
      id: 2,
      type: 'เครื่องจักรโรงงาน',
      stat: '5',
    },
  ];
  // Use original data with numeric IDs for display
  const repairBuildingConstruct: RowData[] = originalData;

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
      setDynamicCategoriesType(
        data.counRrepair_type.map((item) => `${item.type_name} (${item.request_count})`),
      );
      setDynamicCategoriesTypeData(data.counRrepair_type.map((item) => item.request_count));

      // Transform repair type data for pie chart
      // Define colors for repair types
      const repairTypeColors = {
        ยานพาหนะ: '#F9C730',
        เครื่องจักรโรงงาน: '#00C6FF',
        'ระบบไฟฟ้า & แอร์สำนักงาน': '#008000',
        เครื่องคอมพิวเตอร์: '#8E44AD',
        'งานซ่อมอาคาร & ก่อสร้าง': '#FF69B4',
      };

      // Create repair type pie chart data
      const repairPieData = data.counRrepair_type.map((item) => ({
        name: `${item.type_name} (${item.request_count})`,
        y: item.request_count,
        color: repairTypeColors[item.type_name as keyof typeof repairTypeColors] || '#3498DB',
      }));

      // Create service status pie chart data
      const statusPieData = data.countServicestatus.map((item) => ({
        name: `${item.serviceStatus_name} (${item.request_count})`,
        y: item.request_count,
        color: statusColorsForPie[item.serviceStatus_name] || '#6B7280', // Default to gray if color not found
      }));

      // Filter out "รออนุมัติปิดงาน" from statusPieData
      const filteredStatusPieData = statusPieData.filter(
        (item) => !item.name.includes('รออนุมัติปิดงาน'),
      );

      setRepairTypePieData(repairPieData);
      // setServiceStatusPieData(statusPieData);
      setServiceStatusPieData(filteredStatusPieData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return (
    <>
      <div className="p-4">
        <PageBreadCrumb
          pageTitle="สถิติแจ้งซ่อมแบ่งตามประเภทงานซ่อม"
          pageName={['รายงาน', 'สถิติแจ้งซ่อมแบ่งตามประเภทงานซ่อม']}
          paths={['', '']}
        />
      </div>
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <SearchForm />

        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            // onClick={() => router.push('/repair-building-construct/form/new')}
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
              {/* <div>
              <PieChart title="สัดส่วนประเภทงานซ่อม" data={repairTypePieData} />
            </div> */}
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
                id: 'stat',
                label: 'สถิติการแจ้งซ่อม (รายการ)',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
            ]}
            data={repairBuildingConstruct}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </>
  );
}
