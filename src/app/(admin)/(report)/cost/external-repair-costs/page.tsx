"use client";
import { useState, useCallback, useEffect } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import customParseFormat from "dayjs/plugin/customParseFormat";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import SearchForm from "./searchForm";
import callApi from "@/services/api";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale("th");

export interface ResponseApi {
  total: number;
  perPage: string;
  page: string;
  data: Data[];
}

export interface Data {
  no: number;
  month: string;
  running_no: number;
  expenses: string;
  average: string;
}

export default function RepairBuildingConstructPage() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [filters, setFilters] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RowData[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const fetchData = useCallback(
    async ({
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: "asc" | "desc";
    }) => {
      setLoading(true);
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || "",
        sort: sortDirection,
        ...(filters.startMonth && {
          start_date: beMonthToISO(filters.startMonth),
        }),
        ...(filters.endMonth && {
          end_date: beMonthToISO(filters.endMonth),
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

      const response = await callApi<ResponseApi>(
        `${API_BASE_URL}/v1/report/cost/external-repair-costs?${query.toString()}`
      );
      const enrichedData = response.data.map((data, index) => ({
        ...data,
        id: (page - 1) * pageSize + index + 1,
      }));
      setData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  /* ――― helper: "มกราคม 2568" -> "2025-01" ――― */
  const beMonthToISO = (thai: string) => {
    if (!thai) return "";
    const d = dayjs(thai, "MMMM BBBB", "th");
    return d.isValid() ? d.format("YYYY-MM") : "";
  };

  const exportToExcel = async () => {
    if (data.length === 0) return;
    const exportData = data.map((r) => ({
      ลำดับ: r.id,
      "เดือน/ปี": r.month,
      จำนวนใบงาน: r.running_no,
      "ค่าใช้จ่ายรวม (บาท)": r.expenses,
      "ค่าเฉลี่ย/งาน (บาท)": r.average,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Summary");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(
      blob,
      `external_repair_summary_${dayjs().format("YYYYMMDD_HHmm")}.xlsx`
    );
  };

  /* เอาค่าจาก SearchForm */
  const handleSearch = (f: any) => setFilters(f);

  useEffect(() => {
    setRefetchTrigger((prev) => prev + 1);
  }, [filters]);

  const handleResetForm = () => {
    setRefetchTrigger((prev) => prev + 1);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"
        pageName={["รายงาน", "สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"]}
        paths={["", ""]}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <SearchForm onSearch={handleSearch} onReset={handleResetForm} />

        <div className="overflow-x-auto mt-4">
          <div className="flex justify-end mt-2 mb-4">
            <button
              onClick={exportToExcel}
              disabled={loading || data.length === 0}
              className={`rounded px-4 py-2 text-sm font-medium text-white transition
      ${
        loading || data.length === 0
          ? "bg-gray-400 cursor-not-allowed"
          : "bg-green-600 hover:bg-green-700"
      }`}
            >
              Download Excel
            </button>
          </div>
          <DataTable
            id="external-expenses"
            className="w-full text-sm"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", nowrap: true },
              {
                id: "month",
                label: "เดือน/ปี",
                align: "left",
                nowrap: true,
              },
              {
                id: "running_no",
                label: "รายการซ่อม",
                align: "center",
                nowrap: true,
              },
              {
                id: "expenses",
                label: "ค่าใช้จ่ายรวม (บาท)",
                align: "right",
                nowrap: true,
              },
              {
                id: "average",
                label: "ค่าเฉลี่ย/งาน (บาท)",
                align: "right",
                nowrap: true,
              },
            ]}
            data={data}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id" // เรียงลำดับเริ่มต้นด้วยคอลัมน์ที่มี id เป็น "name"
            defaultSortDirection="desc" // เรียงลำดับแบบ descending
          />
        </div>
      </div>
    </div>
  );
}
