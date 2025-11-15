import React from "react";
import Image from "next/image";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";

interface Category {
  value: number;
  label: string;
  typeCode: string;
  color: string;
  icon: string;
}

interface PlanCheckDashboardProps {
  stationName: string;
  total: number;
  data: Category[];
  onLabelClick?: (item: { typeCode: string; label: string }) => void;
}

export default function PlanCheckDashboard({
  stationName,
  total,
  data,
  onLabelClick,
}: PlanCheckDashboardProps) {

  return (
    <div className="w-full bg-white rounded-lg shadow-md p-4 grid grid-cols-3 gap-1">
      {/* Header */}

      {/* Divider */}
      <div className="my-2 col-span-2">
        {/* Donut Chart (Highcharts) */}
        <div className="relative flex justify-center items-center">
          <div className="w-full h-full">
            <HighchartsReact
              highcharts={Highcharts}
              containerProps={{ className: 'w-full h-full' }}
              options={{
                chart: {
                  type: 'pie',
                  height: '60%',
                  backgroundColor: 'transparent',
                  spacing: [0, 0, 0, 0],
                  events: {
                    load: function (this: Highcharts.Chart) {
                      // Add cursor pointer to chart segments
                      this.series[0].points.forEach((point: Highcharts.Point) => {
                        if (point.graphic && point.graphic.element) {
                          point.graphic.element.style.cursor = 'pointer';
                        }
                      });
                    }
                  }
                },
                title: { text: undefined },
                plotOptions: {
                  pie: {
                    innerSize: '40%',
                    dataLabels: {
                      enabled: true,
                      format: '{point.y}',
                      style: { fontSize: '16px', fontWeight: 'bold', textOutline: 'none' },
                      distance: -50
                    },
                    borderWidth: 0,
                    startAngle: 0,
                    endAngle: 360,
                    point: {
                      events: {
                        click: function (this: Highcharts.Point) {
                          // Pass classification ID and label to handler
                          if (onLabelClick) {
                            onLabelClick({ typeCode: this.options.id as string, label: this.options.name as string });
                          }
                        }
                      }
                    }
                  },
                },
                tooltip: { enabled: true },
                legend: {
                  enabled: true,
                  align: 'right',
                  verticalAlign: 'middle',
                  layout: 'vertical',
                  itemMarginTop: 10,
                  itemMarginBottom: 10,
                  itemStyle: {
                    fontSize: '14px',
                    fontWeight: 'normal',
                    color: '#333'
                  },
                  symbolRadius: 0,
                  symbolHeight: 12,
                  symbolWidth: 12,
                  itemDistance: 20
                },
                series: [{
                  name: 'จำนวน',
                  data: data.map((d, index) => {
                    // Define color palette
                    const colorPalette = ['#2DC2EE', '#8BC53F', '#EC008C', '#A635DAFF', '#0BD3E1FF', '#F79600FF'];
                    // Use provided color or get a color from the palette based on index
                    const color = d.color || colorPalette[index % colorPalette.length];

                    return {
                      name: d.label,
                      y: d.value,
                      color: color,
                      id: d.typeCode // Use typeCode as ID
                    };
                  }),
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

      </div>
      {/* Legend */}
      <div className="col-span-1">
        <div className="flex flex-col justify-between mt-2 md:mt-30">
          {data.map((d) => (
            <div key={d.label} className="flex flex-col text-xs">
              <div className="flex justify-start items-center mb-1">
                <div className="mb-1 me-2">
                  <Image src={d.icon} alt={d.label} width={48} height={48} className="w-12 h-12 rounded-md" />
                </div>
                <button
                  onClick={() => onLabelClick?.({ typeCode: d.typeCode, label: d.label })} // Pass object
                  style={{ color: d.color }}
                  className="font-bold hover:underline cursor-pointer"
                >
                  {d.label}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
