'use client';

import { useAuth } from '@/context/auth/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartBar } from '@fortawesome/free-regular-svg-icons';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { useEffect, useState, useCallback } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';
import { formatNumThousand } from '@/utils/numberUtils';

type MetricCardProps = {
  title: string;
  count: string | number;
  color: string;
  urlLink: string;
  status: string | number;
  startDate?: string;
  endDate?: string;
};

const MetricCard = ({ title, count, color, urlLink, status, startDate, endDate }: MetricCardProps) => {
  const baseHref = urlLink ? `${urlLink}${status}` : '#';
  const metricHref =
    urlLink && startDate && endDate
      ? `${baseHref}${baseHref.includes('?') ? '&' : '?'}startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
      : baseHref;

  return (
    <div className="flex flex-col justify-between h-full rounded-md overflow-hidden shadow-sm border border-gray-200 bg-white">
      <div className="p-4 flex flex-col items-center justify-center">
        <a
          href={metricHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-2xl font-medium text-gray-600 hover:text-blue-600 transition-colors cursor-pointer"
        >
          {count}
        </a>
      </div>
      <a
        href={metricHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-2xl font-medium text-gray-600 hover:text-blue-600 transition-colors cursor-pointer"
      >
        <div className={`py-2 px-4 ${color} text-center`}>
          <span className="text-sm font-medium text-white">{title}</span>
        </div>
      </a>
    </div>
  );
};

type ServiceStatus = {
  serviceStatus_name: string;
  running_no: number;
  request_count: number;
  urlLink: string;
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

// Define color mappings for different service statuses
const statusColorsForPie: Record<string, string> = {
  รออนุมัติเปิดใบแจ้งซ่อม: 'oklch(62.3% 0.214 259.815)',
  รอมอบหมายงานช่าง: 'oklch(45.7% 0.24 277.023)',
  อยู่ระหว่างดำเนินการ: 'oklch(65.6% 0.241 354.308)',
  ดำเนินการเสร็จแล้ว: 'oklch(62.7% 0.194 149.214)',
  ยกเลิก: 'oklch(57.7% 0.245 27.325)',
  ส่งซ่อมภายนอก: 'oklch(55.8% 0.288 302.321)',
  รออนุมัติปิดใบแจ้งซ่อม: '#98a2b3',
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

  const currentYear = new Date().getFullYear();
  const [startYear, setStartYear] = useState<number>(currentYear);
  const [endYear, setEndYear] = useState<number>(currentYear);
  const yearOptions = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i);

  const fetchDashboardData = useCallback(async () => {
    try {
      const query = new URLSearchParams({
        startDate: `${startYear}-01-01`,
        endDate: `${endYear}-12-31`,
      });
      const yearRangeQuery = query.toString();

      const data = await callApi<{
        group_level: number;
        countAllServiceReq: number;
        countServicestatus: ServiceStatus[];
        counRrepair_type: RepairType[];
        urlLink: string;
      }>(`${API_BASE_URL}/v1/dashboard?${yearRangeQuery}`, 'GET');
      console.log(`data`, data);
      if (data.group_level === 1) {
        setShow(false);
        setChart(false);
      } else {
        setShow(true);
        if (data.group_level === 4 || data.group_level === 5) {
          setChart(true);
        } else {
          setChart(false);
        }
      }
      setgroup_level(data.group_level);
      seturlLink(data.urlLink);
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
      const statusPieData = data.countServicestatus.map((item) => {
        const statusLink = `${data.urlLink}${item.running_no}`;

        return {
          name: `${item.serviceStatus_name} (${item.request_count})`,
          y: item.request_count,
          color: statusColorsForPie[item.serviceStatus_name] || '#6B7280', // Default to gray if color not found
          linkurl: `${statusLink}${statusLink.includes('?') ? '&' : '?'}${yearRangeQuery}`,
        };
      });

      // Filter out "รออนุมัติปิดใบแจ้งซ่อม" from statusPieData
      const filteredStatusPieData = statusPieData.filter(
        (item) => !item.name.includes('รออนุมัติปิดใบแจ้งซ่อม'),
      );

      setRepairTypePieData(repairPieData);
      // setServiceStatusPieData(statusPieData);
      setServiceStatusPieData(filteredStatusPieData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }, [endYear, startYear]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const statusColors: Record<string, string> = {
    รออนุมัติเปิดใบแจ้งซ่อม: 'bg-blue-500',
    รอมอบหมายงานช่าง: 'bg-indigo-700',
    อยู่ระหว่างดำเนินการ: 'bg-pink-500',
    ดำเนินการเสร็จแล้ว: 'bg-green-600',
    ยกเลิก: 'bg-red-600',
    พักใบงาน: 'bg-gray-500',
    รออนุมัติพักใบงาน: 'bg-gray-500',
    ส่งซ่อมภายนอก: 'bg-purple-600',
    รออนุมัติปิดใบแจ้งซ่อม: 'bg-gray-400',
    ผู้จัดการฝ่ายไม่อนุมัติ: 'bg-gray-500',
    คืนงาน: 'bg-gray-500',
    รออนุมัติส่งซ่อมภายนอก: 'bg-gray-500',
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

  // if (group_level == 3 || group_level == 6) {
  statusCounts.forEach((item) => {
    firstRow.push({
      title: item.serviceStatus_name,
      count: item.request_count ?? 0, // ถ้าไม่มี request_count ให้เป็น 0
      color: statusColors[item.serviceStatus_name] ?? 'bg-gray-400', // ถ้าไม่มีใน statusColors ให้สี default
      urlLink: item.urlLink,
      status: item.running_no,
    });
  });
  console.log(`firstRow`, firstRow);

  // } else {
  //   firstRow.push(
  //     {
  //       title: 'รอ ผจก.ฝ่ายอนุมัติ',
  //       count: statusCounts.find((item) => item.running_no === 1)?.request_count ?? 0,
  //       color: statusColors['รออนุมัติเปิดใบแจ้งซ่อม'],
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
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">ยินดีต้อนรับ {user?.name} </h1>
      </div>

      {show && (
        <div className="grid grid-cols-12 gap-4 md:gap-6">
          <div className="col-span-12">
            {/* Filter and Title Section */}
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-800">ข้อมูลงานซ่อม</h3>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex flex-col">
                  <label htmlFor="startYear" className="text-xs font-medium text-gray-600 mb-1">
                    ปีเริ่มต้น
                  </label>
                  <select
                    id="startYear"
                    value={startYear}
                    onChange={(e) => {
                      const year = Number(e.target.value);
                      setStartYear(year);
                      if (year > endYear) {
                        setEndYear(year);
                      }
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {yearOptions.map((year) => (
                      <option key={`start-${year}`} value={year}>
                        {year + 543}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col">
                  <label htmlFor="endYear" className="text-xs font-medium text-gray-600 mb-1">
                    ปีสิ้นสุด
                  </label>
                  <select
                    id="endYear"
                    value={endYear}
                    onChange={(e) => {
                      const year = Number(e.target.value);
                      setEndYear(year);
                      if (year < startYear) {
                        setStartYear(year);
                      }
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {yearOptions.map((year) => (
                      <option key={`end-${year}`} value={year}>
                        {year + 543}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-4">
              {firstRow.map((item, idx) => (
                <MetricCard
                  key={idx}
                  title={item.title}
                  count={formatNumThousand(item.count || 0)}
                  color={item.color}
                  urlLink={item.urlLink}
                  status={item.status || ''}
                  startDate={`${startYear}-01-01`}
                  endDate={`${endYear}-12-31`}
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
