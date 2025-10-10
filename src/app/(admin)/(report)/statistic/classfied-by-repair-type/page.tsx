"use client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChartBar } from "@fortawesome/free-regular-svg-icons";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { useEffect, useState, useCallback, useRef } from "react";
import callApi, { API_BASE_URL } from "@/services/api";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./searchForm";
import Button from "@/components/ui/button/Button";
import DataTable from "@/components/ui/table/DataTable";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import customParseFormat from "dayjs/plugin/customParseFormat";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale("th");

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
    chart: { type: "column", height: 300 },
    title: { text: "" },
    xAxis: {
      categories,
      labels: { rotation: -45, style: { fontSize: "8px" } },
    },
    yAxis: { title: { text: "จำนวน" } },
    credits: { enabled: false },
    series: [{ name: "จำนวน", data, color: "#3498DB" }],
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
  const [filters, setFilters] = useState<any>(null);
  const [data, setData] = useState<any[]>([]);
  const [allData, setAllData] = useState<any[]>([]);
  const [dynamicCategoriesType, setDynamicCategoriesType] = useState<string[]>(
    []
  );
  const [dynamicCategoriesTypeData, setDynamicCategoriesTypeData] = useState<
    number[]
  >([]);
  const printRef = useRef<HTMLDivElement>(null);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  const parseThaiDate = (d: string) => {
    const dd = dayjs(d, "D MMMM BBBB", "th");
    return dd.isValid() ? dd.format("YYYY-MM-DD") : "";
  };

  const buildQueryString = () => {
    if (!filters) return "";
    const q = new URLSearchParams({
      ...(filters.startDate && {
        start_date: parseThaiDate(filters.startDate),
      }),
      ...(filters.endDate && {
        end_date: parseThaiDate(filters.endDate),
      }),
      ...(filters.statusFilter && {
        serviceStatus_id: filters.statusFilter.value,
      }),
      ...(filters.companyFilter && {
        company_id: filters.companyFilter.value,
      }),
      ...(filters.partFilter && {
        part_id: filters.partFilter.value,
      }),
      ...(filters.departmentFilter && {
        department_id: filters.departmentFilter.value,
      }),
    });

    return q.toString();
  };

  const fetchStats = useCallback(async () => {
    try {
      const res = await callApi<any[]>(
        `${API_BASE_URL}/v1/report/classfied-by-repair-type?${buildQueryString()}`
      );

      const mapped = res.map((item, idx) => ({
        // สำหรับโชว์ลำดับในตาราง
        displayIndex: idx + 1,
        // สำหรับอ้างอิงเวลาคลิก
        repair_type_id: item.repair_type_id,
        // ฟิลด์ที่ต้องใช้แสดงผล
        type_name: item.type_name,
        request_count: Number(item.request_count ?? 0),
      }));

      setData(mapped);
      setAllData(mapped);
      setDynamicCategoriesType(res.map((item) => item.type_name));
      setDynamicCategoriesTypeData(
        res.map((item) => Number(item.request_count ?? 0))
      );
    } catch (e) {
      console.error("โหลดข้อมูลล้มเหลว", e);
    }
  }, [filters]);

  const handleSearch = (f: any) => setFilters(f);

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    const element = printRef.current;
    await new Promise((r) => setTimeout(r, 300));
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;

    let pdfWidth = pageWidth - margin * 2;
    let pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    if (pdfHeight > pageHeight - margin * 2) {
      pdfHeight = pageHeight - margin * 2;
      pdfWidth = (canvas.width * pdfHeight) / canvas.height;
    }

    pdf.addImage(
      imgData,
      "PNG",
      (pageWidth - pdfWidth) / 2,
      margin,
      pdfWidth,
      pdfHeight
    );

    // เปิดแท็บใหม่แทนการดาวน์โหลด
    window.open(pdf.output("bloburl"), "_blank");
  };

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return (
    <>
      <div className="p-4">
        <PageBreadCrumb
          pageTitle="สถิติแจ้งซ่อมแบ่งตามประเภทงานซ่อม"
          pageName={["รายงาน", "สถิติแจ้งซ่อมแบ่งตามประเภทงานซ่อม"]}
          paths={["", ""]}
        />
      </div>

      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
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
      </div>

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <div className="col-span-12 mt-4">
          <BarChart
            title="สถิติการซ่อมแยกตามประเภทงานซ่อม"
            categories={dynamicCategoriesType}
            data={dynamicCategoriesTypeData}
          />
        </div>
      </div>

      <div className="mt-3">
        <DataTable
          className="w-full text-sm"
          id="user-groups-table"
          columns={[
            {
              id: "displayIndex",
              label: "ลำดับ",
              align: "center",
              sortable: true,
            },
            {
              id: "type_name",
              label: "ประเภทงานซ่อม",
              align: "left",
              nowrap: true,
              sortable: true,
            },
            {
              id: "request_count",
              label: "สถิติการแจ้งซ่อม (รายการ)",
              align: "center",
              nowrap: true,
              sortable: true,
              renderCell: (value: unknown, row: any) => {
                const url = `/summary-report-maintenance/?status=&serviceType=${encodeURIComponent(
                  row?.repair_type_id ?? ""
                )}`;
                return (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="underline decoration-dotted hover:decoration-solid cursor-pointer"
                  >
                    <span
                      dangerouslySetInnerHTML={{ __html: String(value ?? "") }}
                    />
                  </a>
                );
              },
            },
          ]}
          data={data}
          hasPagination={false}
          initialPageSize={10}
          pageSizeOptions={[10, 25, 50, 100]}
          stateSave={true}
          stateDuration={0}
          showSummary={true}
          summaryFields="request_count"
          summaryLabelPage="รวมหน้านี้"
          summaryLabelAll="รวมทั้งหมด"
        />
      </div>

      {/* พื้นที่ซ่อนสำหรับ export PDF */}
      <div
        style={{ position: "absolute", left: "-9999px", top: 0 }}
        ref={printRef}
      >
        <div
          className="rounded-lg bg-white p-6 shadow dark:bg-gray-800"
          style={{ width: "1000px", margin: "0 auto" }}
        >
          <BarChart
            title="สถิติการซ่อมแยกตามประเภทงานซ่อม"
            categories={dynamicCategoriesType}
            data={dynamicCategoriesTypeData}
          />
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
                    <td className="border p-2">{row.type_name}</td>
                    <td className="border p-2 text-center">
                      {row.request_count}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold bg-gray-50">
                  <td className="border p-2 text-center" colSpan={2}>
                    รวมทั้งหมด
                  </td>
                  <td className="border p-2 text-center">
                    {allData.reduce(
                      (sum, row) => sum + Number(row.request_count || 0),
                      0
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
