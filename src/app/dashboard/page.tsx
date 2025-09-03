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
  urlLink: string;
  status: string | number;
};

const MetricCard = ({ title, count, color, urlLink, status }: MetricCardProps) => {
  return (
    <div className="flex flex-col justify-between h-full rounded-md overflow-hidden shadow-sm border border-gray-200 bg-white">
      <div className="p-4 flex flex-col items-center justify-center">
        <a
          href={urlLink ? urlLink + status : '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="text-2xl font-medium text-gray-600 hover:text-blue-600 transition-colors cursor-pointer"
        >
          {count}
        </a>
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
                <td className="px-3 py-2 border">{row.col2}</td>
                <td className="px-3 py-2 border">{row.col3}</td>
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

// Define color mappings for different service statuses
const statusColorsForPie: Record<string, string> = {
  รอผู้จัดการฝ่ายอนุมัติ: 'oklch(62.3% 0.214 259.815)',
  รอมอบหมายงานช่าง: 'oklch(45.7% 0.24 277.023)',
  อยู่ระหว่างดำเนินการ: 'oklch(65.6% 0.241 354.308)',
  ดำเนินการเสร็จแล้ว: 'oklch(62.7% 0.194 149.214)',
  ยกเลิก: 'oklch(57.7% 0.245 27.325)',
  ส่งซ่อมภายนอก: 'oklch(55.8% 0.288 302.321)',
  รออนุมัติปิดงาน: '#98a2b3',
};

// Pie Chart component
const PieChart = ({ title, hasLink, data }: { title: string; hasLink: boolean; data: PieData[] }) => {
  const options = {
    chart: {
      type: 'pie',
      height: 300,
    },
    title: {
      text: '',
    },
    credits: {
      enabled: false,
    },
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
        point: {
          events: {
            click: hasLink ? function (this: any) {
              if (this.options?.linkurl) {
                // location.href = this.options.linkurl;
                window.open(this.options.linkurl, '_blank');
              }
            } : undefined
          }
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
  const [allCount, setAllCount] = useState<number>(0);
  const [statusCounts, setStatusCounts] = useState<ServiceStatus[]>([]);
  const [repairTypes, setRepairTypes] = useState<RepairType[]>([]);
  const [dynamicCategoriesType, setDynamicCategoriesType] = useState<string[]>([]);
  const [dynamicCategoriesTypeData, setDynamicCategoriesTypeData] = useState<number[]>([]);
  const [repairTypePieData, setRepairTypePieData] = useState<PieData[]>([]);
  const [serviceStatusPieData, setServiceStatusPieData] = useState<PieData[]>([]);
  const [show, setShow] = useState<boolean>(false);
  const [chart, setChart] = useState<boolean>(false);
  const [group_level, setgroup_level] = useState<number>(0);
  const [urlLink, seturlLink] = useState<string>('#');

  const fetchDashboardData = useCallback(async () => {
    try {
      const data = await callApi<{
        group_level: number;
        countAllServiceReq: number;
        countServicestatus: ServiceStatus[];
        counRrepair_type: RepairType[];
        urlLink: string;
      }>(`${API_BASE_URL}/v1/dashboard`, 'GET');
      console.log(`data`, data);
      
      // Add null/undefined checks for all data properties
      const groupLevel = data?.group_level || 0;
      const serviceReqCount = data?.countAllServiceReq || 0;
      const serviceStatusData = data?.countServicestatus || [];
      const repairTypeData = data?.counRrepair_type || [];
      const urlLinkData = data?.urlLink || '#';
      
      if (groupLevel === 1) {
        setShow(false);
        setChart(false);
      } else {
        setShow(true);
        if (groupLevel === 4 || groupLevel === 5) {
          setChart(true);
        } else {
          setChart(false);
        }
      }
      
      setgroup_level(groupLevel);
      seturlLink(urlLinkData);
      setAllCount(serviceReqCount);
      setStatusCounts(serviceStatusData);
      setRepairTypes(repairTypeData);
      
      // Safe mapping with null checks
      if (repairTypeData && repairTypeData.length > 0) {
        setDynamicCategoriesType(
          repairTypeData.map((item) => `${item.type_name || 'Unknown'} (${item.request_count || 0})`),
        );
        setDynamicCategoriesTypeData(repairTypeData.map((item) => item.request_count || 0));
      } else {
        setDynamicCategoriesType([]);
        setDynamicCategoriesTypeData([]);
      }

      // Transform repair type data for pie chart
      // Define colors for repair types
      const repairTypeColors = {
        ยานพาหนะ: '#F9C730',
        เครื่องจักรโรงงาน: '#00C6FF',
        'ระบบไฟฟ้า & แอร์สำนักงาน': '#008000',
        เครื่องคอมพิวเตอร์: '#8E44AD',
        'งานซ่อมอาคาร & ก่อสร้าง': '#FF69B4',
      };

      // Create repair type pie chart data with null checks
      const repairPieData = repairTypeData && repairTypeData.length > 0 
        ? repairTypeData.map((item) => ({
            name: `${item.type_name || 'Unknown'} (${item.request_count || 0})`,
            y: item.request_count || 0,
            color: repairTypeColors[item.type_name as keyof typeof repairTypeColors] || '#3498DB',
          }))
        : [];

      // Create service status pie chart data with null checks
      const statusPieData = serviceStatusData && serviceStatusData.length > 0
        ? serviceStatusData.map((item) => ({
            name: `${item.serviceStatus_name || 'Unknown'} (${item.request_count || 0})`,
            y: item.request_count || 0,
            color: statusColorsForPie[item.serviceStatus_name] || '#6B7280', // Default to gray if color not found
            linkurl: urlLinkData + (item.running_no || ''),
          }))
        : [];

      // Filter out "รออนุมัติปิดงาน" from statusPieData
      const filteredStatusPieData = statusPieData.filter(
        (item) => !item.name.includes('รออนุมัติปิดงาน'),
      );

      setRepairTypePieData(repairPieData);
      setServiceStatusPieData(filteredStatusPieData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set default values on error
      setAllCount(0);
      setStatusCounts([]);
      setRepairTypes([]);
      setDynamicCategoriesType([]);
      setDynamicCategoriesTypeData([]);
      setRepairTypePieData([]);
      setServiceStatusPieData([]);
      seturlLink('#');
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const statusColors: Record<string, string> = {
    รอผู้จัดการฝ่ายอนุมัติ: 'bg-blue-500',
    รอมอบหมายงานช่าง: 'bg-indigo-700',
    อยู่ระหว่างดำเนินการ: 'bg-pink-500',
    ดำเนินการเสร็จแล้ว: 'bg-green-600',
    ยกเลิก: 'bg-red-600',
    พักใบงาน: 'bg-gray-500',
    รออนุมัติพักใบงาน: 'bg-gray-500',
    ส่งซ่อมภายนอก: 'bg-purple-600',
    รออนุมัติปิดงาน: 'bg-gray-400',
    ผู้จัดการฝ่ายไม่อนุมัติ: 'bg-gray-500',
    คืนงาน: 'bg-gray-500',
    รอผู้จัดการฝ่ายอนุมัติส่งซ่อมภายนอก: 'bg-gray-500',
    ผู้จัดการฝ่ายไม่อนุมัติส่งซ่อมภายนอก: 'bg-gray-500',
    รอส่งมอบ: 'bg-red-500',
  };

  const firstRow = [
    {
      title: 'รายการแจ้งซ่อมทั้งหมด',
      count: allCount,
      color: 'bg-orange-500',
      urlLink: urlLink,
      status: 0,
    },
  ];
  console.log('urlLink', urlLink);

  // Safe iteration with null checks
  if (statusCounts && statusCounts.length > 0) {
    statusCounts.forEach((item) => {
      if (item && item.serviceStatus_name) {
        firstRow.push({
          title: item.serviceStatus_name,
          count: item.request_count ?? 0, // ถ้าไม่มี request_count ให้เป็น 0
          color: statusColors[item.serviceStatus_name] ?? 'bg-gray-400', // ถ้าไม่มีใน statusColors ให้สี default
          urlLink: urlLink,
          status: item.running_no || 0,
        });
      }
    });
  }
  console.log(`firstRow`, firstRow);

  // } else {
  //   firstRow.push(
  //     {
  //       title: 'รอ ผจก.ฝ่ายอนุมัติ',
  //       count: statusCounts.find((item) => item.running_no === 1)?.request_count ?? 0,
  //       color: statusColors['รอผู้จัดการฝ่ายอนุมัติ'],
  //     },
  //     {
  //       title: 'รอมอบหมายช่าง',
  //       count: statusCounts.find((item) => item.running_no === 2)?.request_count ?? 0,
  //       color: statusColors['รอมอบหมายงานช่าง'],
  //     },
  //     {
  //       title: 'ส่งซ่อมภายนอก',
  //       count: statusCounts.find((item) => item.running_no === 8)?.request_count ?? 0,
  //       color: statusColors['ส่งซ่อมภายนอก'],
  //     },
  //     {
  //       title: 'อยู่ระหว่างดำเนินการ',
  //       count: statusCounts.find((item) => item.running_no === 3)?.request_count ?? 0,
  //       color: statusColors['อยู่ระหว่างดำเนินการ'],
  //     },
  //     // {
  //     //   title: 'รอส่งมอบ',
  //     //   count: statusCounts.find((item) => item.running_no === 11)?.request_count ?? 0,
  //     //   color: statusColors['รอส่งมอบ'],
  //     // },
  //     {
  //       title: 'สำเร็จ',
  //       count: statusCounts.find((item) => item.running_no === 4)?.request_count ?? 0,
  //       color: statusColors['สำเร็จ'],
  //     },
  //     {
  //       title: 'ยกเลิก',
  //       count: statusCounts.find((item) => item.running_no === 5)?.request_count ?? 0,
  //       color: statusColors['ยกเลิก'],
  //     },
  //   );
  // }

  // const secondRow = [
  //   {
  //     title: 'อยู่ระหว่างดำเนินการ',
  //     count: statusCounts.find((item) => item.running_no === 3)?.request_count ?? 0,
  //     color: statusColors['อยู่ระหว่างดำเนินการ'],
  //   },
  //   // {
  //   //   title: 'รอส่งมอบ',
  //   //   count: statusCounts.find((item) => item.running_no === 11)?.request_count ?? 0,
  //   //   color: statusColors['รอส่งมอบ'],
  //   // },
  //   {
  //     title: 'สำเร็จ',
  //     count: statusCounts.find((item) => item.running_no === 4)?.request_count ?? 0,
  //     color: statusColors['สำเร็จ'],
  //   },
  //   {
  //     title: 'ยกเลิก',
  //     count: statusCounts.find((item) => item.running_no === 5)?.request_count ?? 0,
  //     color: statusColors['ยกเลิก'],
  //   },
  // ];
  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">ยินดีต้อนรับ {user?.name} </h1>
      </div>
      {show && (
        <div className="grid grid-cols-12 gap-4 md:gap-6">
          <div className="col-span-12">
            <div className="mb-4">
              <h3 className="text-lg font-medium mb-2">ข้อมูลงานซ่อม</h3>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-4">
              {firstRow.map((item, idx) => (
                <MetricCard
                  key={idx}
                  title={item.title}
                  count={item.count}
                  color={item.color}
                  urlLink={item.urlLink}
                  status={item.status || ''}
                />
              ))}
            </div>

            {/* <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {secondRow.map((item, idx) => (
                <MetricCard key={idx} title={item.title} count={item.count} color={item.color} />
              ))}
            </div> */}
            {chart && (
              <>
                {/* Data tables and charts */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* <div className="lg:col-span-7">
             
              <PieChart
                title="สรุปสถานะงานซ่อมอาคารและก่อสร้าง"
                data={serviceTypeBuilding}
              />
            </div> */}

                  <div className="lg:col-span-12">
                    <PieChart
                      title="สรุปสถานะงานซ่อมบำรุง/ติดตั้งอุปกรณ์"
                      data={serviceStatusPieData}
                      hasLink={true}
                    />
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
                    <PieChart title="สัดส่วนประเภทงานซ่อม" hasLink={false} data={repairTypePieData} />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
