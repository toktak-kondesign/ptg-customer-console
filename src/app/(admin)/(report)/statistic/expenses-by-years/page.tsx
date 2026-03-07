"use client";
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import callApi, { API_BASE_URL } from "@/services/api";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Select from "react-select";
import Swal from "sweetalert2";
import ExcelJS from "exceljs";
import YearlyIncomeWorkerPrintModal from "@/components/pdf/YearlyIncomeWorkerPrintModal";

const customStyles = {
  control: (base: any) => ({
    ...base,
    minHeight: "44px",
    borderRadius: "0.375rem", // rounded-md
    borderColor: "#d1d5db", // gray-300
  }),
  menuPortal: (base: any) => ({ ...base, zIndex: 9999 }),
};

interface Data {
  year: string;
  months: string[];
  employees: Employee[];
  summary: Summary;
}

interface Summary {
  monthly_days: { [key: number]: number };
  monthly_cost: { [key: number]: number };
  total_days: number;
  total_cost: number;
}

interface Employee {
  staff_id: number;
  no: number;
  full_name: string;
  monthly_days: { [key: number]: number };
  monthly_cost: { [key: number]: number };
  grand_total_cost: number;
  grand_total_days: number;
}

interface MonthlyCost {
  "1": number;
  "2": number;
  "3": number;
  "4": number;
  "5": number;
  "6": number;
  "7": number;
  "8": number;
  "9": number;
  "10": number;
  "11": number;
  "12": number;
}

interface MonthlyDays {
  "1": number;
  "2": number;
  "3": number;
  "4": number;
  "5": number;
  "6": number;
  "7": number;
  "8": number;
  "9": number;
  "10": number;
  "11": number;
  "12": number;
}

export default function monthlyIncomeByWorker() {
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [employeeName, setEmployeeName] = useState<string>("");
  const [printData, setPrintData] = useState<any>(null);
  const [year, setYear] = useState<string | undefined>(
    String(new Date().getFullYear()),
  );

  const handleOpenPrintModal = () => {
    if (!data || data.employees.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }

    setPrintData(data);
    setIsPrintModalOpen(true);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await callApi<any>(
        `${API_BASE_URL}v1/statistic/yealy-income-by-worker?employee_name=${employeeName}&year=${year}`,
        "GET",
      );
      if (res) {
        setData(res);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetForm = () => {
    // หาค่าเดือนและปีปัจจุบัน
    const currentYear = String(new Date().getFullYear());
    setEmployeeName("");
    setYear(currentYear);
    setData(null);
  };

  const currentYearAD = new Date().getFullYear();

  // สร้าง Options: value เป็น ค.ศ. (string), label เป็น พ.ศ. (string)
  const YEAR_OPTIONS = Array.from({ length: 15 }, (_, i) => {
    const yearAD = currentYearAD - i;
    const yearBE = yearAD + 543;
    return {
      value: yearAD.toString(),
      label: yearBE.toString(),
    };
  });

  const exportToExcel = async () => {
    if (!data || data.employees.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }

    try {
      setLoading(true);
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(`รายปี_${data.year}`);

      // 1. กำหนดโครงสร้างคอลัมน์พื้นฐาน (Width)
      const columnCount = 2 + 12 * 2 + 2; // ลำดับ, ชื่อ, (12เดือน*2), รวมแรง, รวมเงิน
      worksheet.columns = [
        { key: "no", width: 8 },
        { key: "full_name", width: 30 },
        ...Array.from({ length: 24 }).map((_, i) => ({
          key: `col_${i}`,
          width: 10,
        })),
        { key: "total_days", width: 12 },
        { key: "total_cost", width: 18 },
      ];

      // --- ส่วนหัวรายงาน (Row 1) ---
      worksheet.mergeCells(1, 1, 1, columnCount);
      const titleCell = worksheet.getCell(1, 1);
      titleCell.value = `สรุปค่าแรงประจำปี ${year ? parseInt(year) + 543 : ""}`;
      titleCell.font = { bold: true, size: 16 };
      titleCell.alignment = { horizontal: "center" };

      // --- ส่วนหัวตารางชั้นที่ 1 (Row 2) ---
      worksheet.mergeCells(2, 1, 4, 1); // ลำดับ (rowSpan 3)
      worksheet.getCell(2, 1).value = "ลำดับ";

      worksheet.mergeCells(2, 2, 4, 2); // รายชื่อพนักงาน (rowSpan 3)
      worksheet.getCell(2, 2).value = "รายชื่อพนักงาน";

      worksheet.mergeCells(2, 3, 2, 26); // ค่าแรงที่ได้รับ / เดือน (colSpan 24)
      worksheet.getCell(2, 3).value = "ค่าแรงที่ได้รับ / เดือน";

      worksheet.mergeCells(2, 27, 4, 27); // รวมแรง (rowSpan 3)
      worksheet.getCell(2, 27).value = "รวมแรง";

      worksheet.mergeCells(2, 28, 4, 28); // รวมเงิน (rowSpan 3)
      worksheet.getCell(2, 28).value = "รวมเงิน";

      // --- ส่วนหัวตารางชั้นที่ 2: ชื่อเดือน (Row 3) ---
      data.months.forEach((month, i) => {
        const colStart = 3 + i * 2;
        worksheet.mergeCells(3, colStart, 3, colStart + 1); // Merge 2 ช่องสำหรับ 1 เดือน
        const cell = worksheet.getCell(3, colStart);
        cell.value = month;
      });

      // --- ส่วนหัวตารางชั้นที่ 3: แรง / ค่าแรง (Row 4) ---
      data.months.forEach((_, i) => {
        const colStart = 3 + i * 2;
        worksheet.getCell(4, colStart).value = "แรง";
        worksheet.getCell(4, colStart + 1).value = "ค่าแรง";
      });

      // --- จัดสไตล์ให้ Header ทั้งหมด (Row 2 - 4) ---
      for (let r = 2; r <= 4; r++) {
        const row = worksheet.getRow(r);
        row.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF3F4F6" },
          }; // bg-gray-100
          cell.font = { bold: true, size: 12 };
          cell.alignment = { vertical: "middle", horizontal: "center" };
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
        });
      }

      // --- 2. ใส่ข้อมูลพนักงาน (เริ่มที่ Row 5) ---
      data.employees.forEach((emp) => {
        const rowValues = [];
        rowValues[1] = emp.no;
        rowValues[2] = emp.full_name;

        // ข้อมูลรายเดือน 1-12
        for (let m = 1; m <= 12; m++) {
          rowValues[3 + (m - 1) * 2] = emp.monthly_days[m] || 0;
          rowValues[4 + (m - 1) * 2] = emp.monthly_cost[m] || 0;
        }

        rowValues[27] = emp.grand_total_days;
        rowValues[28] = emp.grand_total_cost;

        const row = worksheet.addRow(rowValues);
        row.eachCell((cell, colNumber) => {
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
          cell.font = { bold: false, size: 12 };
          // Format ตัวเลขเงิน
          if (colNumber >= 4 && colNumber <= 26 && colNumber % 2 === 0) {
            cell.numFmt = "#,##0.00";
          }
          if (colNumber === 28) {
            cell.numFmt = "#,##0.00";
            cell.font = { bold: true };
          }
        });
      });

      // --- 3. แถวสรุปท้าย (Footer) ---
      const footerRowValues = [];
      footerRowValues[1] = "รวม";
      for (let m = 1; m <= 12; m++) {
        footerRowValues[3 + (m - 1) * 2] = data.summary.monthly_days[m];
        footerRowValues[4 + (m - 1) * 2] = data.summary.monthly_cost[m];
      }
      footerRowValues[27] = data.summary.total_days;
      footerRowValues[28] = data.summary.total_cost;

      const footerRow = worksheet.addRow(footerRowValues);
      worksheet.mergeCells(footerRow.number, 1, footerRow.number, 2);

      footerRow.eachCell((cell, colNumber) => {
        cell.font = { bold: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF3F4F6" },
        }; // bg-gray-700
        cell.font = { bold: true, size: 12 };
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
        if ((colNumber >= 4 && colNumber % 2 === 0) || colNumber === 28) {
          cell.numFmt = "#,##0.00";
        }
        if (colNumber == 1) {
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });

      // 4. ส่งออกไฟล์
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `รายงานค่าแรงรายปี_${data.year + 543}.xlsx`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถส่งออกไฟล์ได้", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="สรุปค่าแรงประจำปี"
        pageName={["รายงานงานซ่อมอาคารและก่อสร้าง", "สรุปค่าแรงประจำปี"]}
        paths={["", ""]}
      />

      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter Form */}
        <div className="rounded-lg border border-gray-100 bg-gray-50 px-6 py-4 text-sm shadow-sm dark:bg-gray-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchData();
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* ปี */}
              <div>
                <Label>ปี (พ.ศ.)</Label>
                <Select
                  instanceId="year-select"
                  options={YEAR_OPTIONS}
                  placeholder="เลือกปี"
                  // ค้นหา option ที่มี value (ค.ศ.) ตรงกับใน state
                  value={YEAR_OPTIONS.find((y) => y.value === year)}
                  onChange={(opt) => setYear(opt?.value || "")}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                  styles={customStyles}
                />
              </div>
              {/* เลขที่แจ้งซ่อม */}
              <div>
                <Label>ชื่อพนักงาน</Label>
                <Input
                  placeholder="ระบุชื่อพนักงาน"
                  type="text"
                  value={employeeName || ""}
                  onChange={(e) => setEmployeeName(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4">
              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-6 py-2 text-white transition hover:bg-blue-700"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="h-4 w-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
                ค้นหา
              </button>
              <button
                type="button"
                onClick={handleResetForm}
                className="flex w-fit items-center justify-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-white transition hover:bg-orange-600"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                <span className="text-sm whitespace-nowrap">ล้างค่า</span>
              </button>
            </div>
          </form>
        </div>

        {/* Data Display */}
        <div className="pt-8">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-semibold">
              สรุปค่าแรงประจำปี {year ? parseInt(year) + 543 : ""}
            </h2>
            <div>
              <button
                onClick={handleOpenPrintModal}
                disabled={loading || !data?.employees.length}
                className="mx-2 rounded bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:bg-gray-400"
              >
                Download PDF
              </button>
              <button
                onClick={exportToExcel}
                disabled={loading || !data?.employees.length}
                className="rounded bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:bg-gray-400"
              >
                Download Excel
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border shadow-sm">
            <table className="min-w-full border-collapse text-xs">
              <thead className="bg-gray-100 text-sm">
                <tr>
                  <th className="border px-2 py-2 text-center" rowSpan={3}>
                    ลำดับ
                  </th>
                  <th
                    className="border px-2 py-2 text-center whitespace-nowrap"
                    rowSpan={3}
                  >
                    รายชื่อพนักงาน
                  </th>

                  {/* colSpan เป็น 24 เพราะมี 12 เดือน เดือนละ 2 คอลัมน์ */}
                  <th
                    className="border px-2 py-2 text-center whitespace-nowrap"
                    colSpan={24}
                  >
                    ค่าแรงที่ได้รับ / เดือน
                  </th>

                  <th className="border px-2 py-2 text-center" rowSpan={3}>
                    รวมแรง
                  </th>
                  <th className="border px-2 py-2 text-center" rowSpan={3}>
                    รวมเงิน
                  </th>
                </tr>

                <tr>
                  {/* Loop ชื่อเดือนเต็มจาก API */}
                  {data?.months.map((month, index) => (
                    <th
                      key={index}
                      className="border px-1 py-2 text-center text-xs whitespace-nowrap"
                      colSpan={2}
                    >
                      {month}
                    </th>
                  ))}
                </tr>

                <tr>
                  {/* Loop หัวข้อ แรง/ค่าแรง ให้ครบ 12 คู่ */}
                  {data?.months.map((_, index) => (
                    <React.Fragment key={index}>
                      <th className="border px-1 py-1 text-center text-[10px]">
                        แรง
                      </th>
                      <th className="border px-1 py-1 text-center text-[10px]">
                        ค่าแรง
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.employees.map((employee, index) => (
                  <tr
                    key={employee.staff_id}
                    className="text-sm hover:bg-gray-50"
                  >
                    <td className="border bg-gray-50 px-2 py-2 text-center">
                      {employee.no}
                    </td>
                    <td className="min-w-[200px] border px-3 py-2 font-medium">
                      {employee.full_name}
                    </td>

                    {/* Loop 12 เดือน (1-12) */}
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(
                      (monthNum) => (
                        <React.Fragment key={monthNum}>
                          {/* จำนวนวัน (แรง) */}
                          <td className="border bg-blue-50/20 px-1 py-2 text-center">
                            {employee.monthly_days[monthNum] > 0
                              ? employee.monthly_days[monthNum]
                              : "-"}
                          </td>
                          {/* ค่าแรง */}
                          <td className="border bg-green-50/20 px-1 py-2 text-right">
                            {employee.monthly_cost[monthNum] > 0
                              ? employee.monthly_cost[monthNum].toLocaleString()
                              : "-"}
                          </td>
                        </React.Fragment>
                      ),
                    )}

                    {/* สรุปท้ายแถว */}
                    <td className="border bg-gray-50 px-2 text-right font-semibold">
                      {employee.grand_total_days}
                    </td>
                    <td className="border bg-gray-50 px-2 text-right font-semibold">
                      {employee.grand_total_cost.toLocaleString()}
                    </td>
                  </tr>
                ))}

                {(!data || data.employees.length === 0) && !loading && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-gray-500">
                      ไม่พบข้อมูลรายได้พนักงาน
                    </td>
                  </tr>
                )}
              </tbody>
              {data?.employees && (
                <tfoot className="text-sm font-bold">
                  <tr>
                    <td
                      colSpan={2}
                      className="border px-4 py-3 text-right tracking-wider uppercase"
                    >
                      รวม
                    </td>

                    {/* Loop สรุปผล 12 เดือนจากข้อมูล Summary */}
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(
                      (monthNum) => (
                        <React.Fragment key={monthNum}>
                          {/* รวมแรง (วัน) ของทุกคนในเดือนนั้น */}
                          <td className="border px-1 py-3 text-center">
                            {data?.summary.monthly_days &&
                            data?.summary.monthly_days[monthNum] > 0
                              ? data?.summary.monthly_days[monthNum]
                              : "0"}
                          </td>
                          {/* รวมค่าแรง (บาท) ของทุกคนในเดือนนั้น */}
                          <td className="border px-1 py-3 text-right">
                            {data?.summary?.monthly_cost &&
                            data?.summary?.monthly_cost[monthNum] > 0
                              ? data?.summary.monthly_cost[
                                  monthNum
                                ].toLocaleString()
                              : "0.00"}
                          </td>
                        </React.Fragment>
                      ),
                    )}
                    {/* สรุปรวมสุทธิทั้งปีของทุกคน */}
                    <td className="border bg-gray-50 px-2 text-right font-semibold">
                      {data?.summary.total_days}
                    </td>
                    <td className="border bg-gray-50 px-2 text-right font-semibold">
                      {data?.summary.total_cost.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
      <YearlyIncomeWorkerPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={printData}
      />
    </div>
  );
}
