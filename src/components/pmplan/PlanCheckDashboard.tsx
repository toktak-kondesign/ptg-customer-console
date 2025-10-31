import React from "react";
import Image from "next/image";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";

interface Category {
  value: number;
  label: string;
  color: string;
  icon: string;
}

interface PlanCheckDashboardProps {
  pending: number;
  closedPerDay: number;
  stationName: string;
  total: number;
  data: Category[];
}

export default function PlanCheckDashboard({
  pending,
  closedPerDay,
  // stationName,
  total,
  data,
}: PlanCheckDashboardProps) {

  return (
    <div className="w-full bg-white rounded-lg shadow-md p-4">
      {/* Header */}

      {/* Divider */}
      <div className="border-t border-[#8bc53f] my-2" />
      {/* Donut Chart (Highcharts) */}
      <div className="relative flex justify-center items-center">
        <div className="w-full">
          <HighchartsReact
            highcharts={Highcharts}
            containerProps={{ style: { width: '100%' } }}
            options={{
              chart: {
                type: 'pie',
                backgroundColor: 'transparent',
                spacing: [0, 0, 0, 0],
                reflow: true,
                styledMode: true,
              },
              title: { text: undefined },
              plotOptions: {
                pie: {
                  size: '100%',
                  innerSize: '55%',
                  dataLabels: {
                    enabled: true,
                    format: '{point.y}',
                    style: { fontSize: '16px', fontWeight: 'bold', textOutline: 'none' },
                    distance: -25
                  },
                  borderWidth: 0,
                  startAngle: 0,
                  endAngle: 360,
                },
              },
              tooltip: { enabled: false },
              legend: { enabled: false },
              series: [{
                name: 'จำนวน',
                data: data.map(d => ({
                  name: d.label,
                  y: d.value,
                  color: d.color
                })),
                type: 'pie',
              }],
              credits: { enabled: false },
            }}
          />
          {/* Center number overlay */}
          <div className="absolute left-0 top-0 w-full h-full flex flex-col items-center justify-center pointer-events-none">
            <span className="text-5xl font-bold text-[#1a2747]">{total}</span>
          </div>
        </div>
      </div>
      {/* Legend */}
      <div className="flex justify-between mt-6">
        {data.map((d) => (
          <div key={d.label} className="flex flex-col items-center text-xs">
            <div className="mb-1">
              <Image src={d.icon} alt={d.label} width={32} height={32} />
            </div>
            <span style={{ color: d.color }} className="font-bold">
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
