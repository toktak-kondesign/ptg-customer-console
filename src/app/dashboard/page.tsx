'use client';

import { useAuth } from '@/context/auth/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartBar } from '@fortawesome/free-regular-svg-icons';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

// Dashboard metric card component
const MetricCard = ({ title, count, color }: { title: string, count: string | number, color: string }) => {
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

// Table component
const DataTable = ({ title }: { title: string }) => {
  // Sample data for the table
  const data = [
    { id: 'YYG001', col1: '', col2: '', col3: '', col4: '', col5: '', col6: '', col7: '38' },
    { id: 'สาขา', col1: '', col2: '', col3: '', col4: '', col5: '', col6: '', col7: '' },
    { id: 'PG007', col1: '', col2: '', col3: '', col4: '', col5: '', col6: '', col7: '' },
    { id: 'MF001', col1: '9', col2: '', col3: '', col4: '', col5: '', col6: '', col7: '186' },
    { id: 'MT153', col1: '7', col2: '', col3: '', col4: '', col5: '', col6: '', col7: '360' },
    { id: 'MT192', col1: '7', col2: '2', col3: '', col4: '', col5: '', col6: '', col7: '476' }
  ];

  return (
    <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
      <div className="flex items-center mb-4">
        <div className="w-6 h-6 bg-gray-700 flex items-center justify-center mr-2">
          <span className="text-white text-xs">📊</span>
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

// Pie Chart component
const PieChart = ({ title }: { title: string }) => {
  const options = {
    chart: {
      type: 'pie',
      height: 300
    },
    title: {
      text: ''
    },
    tooltip: {
      pointFormat: '{series.name}: <b>{point.percentage:.1f}%</b>'
    },
    plotOptions: {
      pie: {
        allowPointSelect: true,
        cursor: 'pointer',
        dataLabels: {
          enabled: true,
          format: '{point.name}: {point.percentage:.1f} %'
        }
      }
    },
    series: [{
      name: 'สัดส่วน',
      colorByPoint: true,
      data: [
        { name: 'กำลังดำเนินการ (11)', y: 3, color: '#F9C730' },
        { name: 'รอตรวจสอบ (0)', y: 0, color: '#00C6FF' },
        { name: 'กำลังจัด (27)', y: 87, color: '#008000' },
        { name: 'สิ้นสุด / ยกเลิก (0)', y: 0, color: '#8E44AD' },
        { name: 'รอผู้รับรู้จำนวน (11)', y: 3, color: '#FF69B4' },
        { name: 'ยกเลิกแล้ว (0)', y: 0, color: '#3498DB' },
        { name: 'สำเร็จ (1950)', y: 6, color: '#2ECC71' },
        { name: 'ยกเลิก (1)', y: 1, color: '#E74C3C' }
      ]
    }]
  };

  return (
    <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
      <div className="flex items-center mb-4">
        <div className="w-6 h-6 bg-gray-700 flex items-center justify-center mr-2">
          <span className="text-base"><FontAwesomeIcon icon={faChartBar} /></span>
        </div>
        <h2 className="text-sm font-medium">{title}</h2>
      </div>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </div>
  );
};

// Bar Chart component
const BarChart = ({ title }: { title: string }) => {
  const options = {
    chart: {
      type: 'column',
      height: 300
    },
    title: {
      text: ''
    },
    xAxis: {
      categories: ['อุปกรณ์คอมพิวเตอร์ (189)', 'เครื่องพิมพ์ (40)', 'จอภาพ (21)', 'อุปกรณ์เครือข่าย (737)', 'เครื่องพิมพ์ 2000 (248)', 'เครื่องบันทึก (26)', 'เครื่องทาบบัตร (32)', 'เครื่องอื่นๆ'],
      labels: {
        rotation: -45,
        style: {
          fontSize: '8px'
        }
      }
    },
    yAxis: {
      title: {
        text: 'จำนวน'
      }
    },
    series: [{
      name: 'จำนวน',
      data: [120, 80, 50, 470, 240, 80, 30, 10],
      color: '#3498DB'
    }]
  };

  return (
    <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
      <div className="flex items-center mb-4">
        <div className="w-6 h-6 bg-gray-700 flex items-center justify-center mr-2">
          <span className="text-base"><FontAwesomeIcon icon={faChartBar} /></span>
        </div>
        <h2 className="text-sm font-medium">{title}</h2>
      </div>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();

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
          <div className="grid grid-cols-4 gap-4 mb-4">
            <MetricCard title="แจ้งซ่อม" count="11" color="bg-orange-500" />
            <MetricCard title="รอตรวจสอบ" count="0" color="bg-blue-500" />
            <MetricCard title="ดำเนินการ" count="37" color="bg-indigo-700" />
            <MetricCard title="ส่งซ่อม/เคลม" count="0" color="bg-purple-600" />
          </div>

          {/* Second metrics row */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <MetricCard title="รอผู้แจ้งดำเนินการ" count="11" color="bg-pink-500" />
            <MetricCard title="รอส่งมอบ" count="0" color="bg-red-500" />
            <MetricCard title="สำเร็จ" count="1935" color="bg-green-600" />
            <MetricCard title="ยกเลิก" count="1" color="bg-red-600" />
          </div>

          {/* Data tables and charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <DataTable title="สถานะงานซ่อม แยกตามผู้ดำเนินการ" />
            </div>

            <div className="lg:col-span-5">
              <PieChart title="สรุปสถานะงานซ่อม" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            <div>
              <BarChart title="สถิติการซ่อมแยกตามประเภทงานซ่อม" />
            </div>

            <div>
              <BarChart title="สถิติการซ่อมแยกตามหมวดหมู่อุปกรณ์" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
