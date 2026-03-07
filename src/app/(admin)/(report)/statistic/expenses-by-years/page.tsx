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
import MonthlyIncomeWorkerPrintModal from "@/components/pdf/MonthlyIncomeWorkerPrintModal";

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
}

interface Employee {
  staff_id: number;
  full_name: string;
  tickets: Ticket[];
  grand_total_cost: number;
  grand_total_days: number;
  no: number;
}

interface Ticket {
  ticket_no: string;
  monthly_cost: MonthlyCost;
  total_days: number;
  total_cost: number;
  monthly_days: MonthlyDays;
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

const MONTHS = [
  { value: "01", label: "มกราคม" },
  { value: "02", label: "กุมภาพันธ์" },
  { value: "03", label: "มีนาคม" },
  { value: "04", label: "เมษายน" },
  { value: "05", label: "พฤษภาคม" },
  { value: "06", label: "มิถุนายน" },
  { value: "07", label: "กรกฎาคม" },
  { value: "08", label: "สิงหาคม" },
  { value: "09", label: "กันยายน" },
  { value: "10", label: "ตุลาคม" },
  { value: "11", label: "พฤศจิกายน" },
  { value: "12", label: "ธันวาคม" },
];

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

    // จัดโครงสร้างข้อมูลใหม่ให้ Modal
    const formattedData = {
      year: year ? (parseInt(year) + 543).toString() : "",
      employees: data.employees,
    };

    setPrintData(formattedData);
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

  const exportToExcel = () => {};
  // const exportToExcel = async () => {
  //   if (!data || data.employees.length === 0) {
  //     Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
  //     return;
  //   }

  //   try {
  //     setLoading(true);
  //     const workbook = new ExcelJS.Workbook();
  //     const worksheet = workbook.addWorksheet("ค่าแรงพนักงานรายวัน");

  //     // 1. เตรียมข้อมูลพื้นฐาน
  //     const yearBE = year ? parseInt(year) + 543 : 0;

  //     // 2. กำหนดโครงสร้างคอลัมน์และหัวตาราง (Column Definitions)
  //     const columnDefinitions = [
  //       { headerName: "ลำดับ", key: "no", width: 8 },
  //       { headerName: "รายชื่อพนักงาน", key: "full_name", width: 25 },
  //       { headerName: "เลขที่ใบแจ้งซ่อม", key: "ticket_no", width: 18 },
  //       { headerName: "ค่าแรง/วัน", key: "labor_costs", width: 12 },
  //     ];

  //     columnDefinitions.push(
  //       { headerName: "รวมแรง", key: "total_days", width: 10 },
  //       { headerName: "รวมเงิน", key: "total_cost", width: 15 },
  //     );

  //     worksheet.columns = columnDefinitions.map((col) => ({
  //       key: col.key,
  //       width: col.width,
  //     }));

  //     // 3. ส่วนหัวข้อรายงาน (Row 1-3)
  //     worksheet.mergeCells(1, 1, 1, columnDefinitions.length);
  //     const titleCell = worksheet.getCell(1, 1);
  //     titleCell.value = "รายงาน: ค่าแรงประจำเดือน มิติคนงานเเต่ละคน";
  //     titleCell.font = { bold: true, size: 14 };
  //     titleCell.alignment = { horizontal: "center" };

  //     // 4. เขียน Header Row (Row 5)
  //     const headerRow = worksheet.getRow(6);
  //     headerRow.values = columnDefinitions.map((col) => col.headerName);
  //     headerRow.height = 25;
  //     headerRow.eachCell((cell) => {
  //       cell.fill = {
  //         type: "pattern",
  //         pattern: "solid",
  //         fgColor: { argb: "FFE0E0E0" },
  //       };
  //       cell.font = { bold: true };
  //       cell.alignment = { horizontal: "center", vertical: "middle" };
  //       cell.border = {
  //         top: { style: "thin" },
  //         left: { style: "thin" },
  //         bottom: { style: "thin" },
  //         right: { style: "thin" },
  //       };
  //     });

  //     // 5. ใส่ข้อมูลพนักงาน
  //     let currentRowIndex = 6;
  //     data.employees.forEach((emp, empIdx) => {
  //       const startRow = currentRowIndex;

  //       emp.tickets.forEach((ticket) => {
  //         const rowData: any = {
  //           no: empIdx + 1,
  //           full_name: emp.full_name,
  //           ticket_no: ticket.ticket_no,
  //           labor_costs: ticket.labor_costs,
  //           total_days: ticket.total_days,
  //           total_cost: ticket.total_cost,
  //         };

  //         // ใส่ข้อมูลรายวัน
  //         for (let i = 1; i <= data.days_in_month; i++) {
  //           rowData[`day_${i}`] = ticket.days[i] || "";
  //         }

  //         const row = worksheet.addRow(rowData);

  //         // จัดสไตล์เซลล์ข้อมูล
  //         row.eachCell((cell, colNumber) => {
  //           cell.border = {
  //             top: { style: "thin" },
  //             left: { style: "thin" },
  //             bottom: { style: "thin" },
  //             right: { style: "thin" },
  //           };

  //           // คอลัมน์ "ค่าแรง/วัน" (4) และ "รวมเงิน" (สุดท้าย)
  //           if (colNumber === 4 || colNumber === columnDefinitions.length) {
  //             cell.numFmt = "#,##0.00";
  //             cell.alignment = { horizontal: "right" };
  //           }
  //           // คอลัมน์วันที่และรวมแรง (ตั้งแต่คอลัมน์ 5 เป็นต้นไป)
  //           else if (colNumber >= 5) {
  //             cell.alignment = { horizontal: "right" };
  //           }
  //         });

  //         row.getCell("no").alignment = { horizontal: "center" };
  //         currentRowIndex++;
  //       });

  //       // Merge Cells สำหรับ ลำดับ และ รายชื่อ (ถ้ามีหลาย Ticket)
  //       if (emp.tickets.length > 1) {
  //         worksheet.mergeCells(startRow, 1, currentRowIndex - 1, 1);
  //         worksheet.mergeCells(startRow, 2, currentRowIndex - 1, 2);
  //         worksheet.getCell(startRow, 1).alignment = {
  //           vertical: "middle",
  //           horizontal: "center",
  //         };
  //         worksheet.getCell(startRow, 2).alignment = {
  //           vertical: "middle",
  //           horizontal: "left",
  //         };
  //       }

  //       // 6. เพิ่มแถว Summary ของพนักงานแต่ละคน
  //       const summaryRow = worksheet.getRow(currentRowIndex);
  //       // รวมเซลล์ตั้งแต่คอลัมน์ 1 ถึง 3 (ลำดับ, รายชื่อ, เลขที่ตั๋ว)
  //       worksheet.mergeCells(
  //         currentRowIndex,
  //         1,
  //         currentRowIndex,
  //         lastColIndex - 2,
  //       );

  //       summaryRow.getCell(1).value = `รวม`;
  //       summaryRow.getCell(1).alignment = { horizontal: "right" };
  //       summaryRow.getCell(1).font = { bold: true };

  //       // ใส่ผลรวม (Grand Total) ท้ายแถวพนักงาน
  //       const totalDaysCell = summaryRow.getCell(columnDefinitions.length - 1);
  //       const totalCostCell = summaryRow.getCell(columnDefinitions.length);

  //       totalDaysCell.value = emp.grand_total_days;
  //       totalCostCell.value = emp.grand_total_cost;

  //       totalCostCell.numFmt = "#,##0.00";

  //       summaryRow.eachCell((cell, colNumber) => {
  //         cell.font = { bold: true };
  //         cell.border = {
  //           top: { style: "thin" },
  //           left: { style: "thin" },
  //           bottom: { style: "thin" },
  //           right: { style: "thin" },
  //         };
  //         if (colNumber >= 4) cell.alignment = { horizontal: "right" };
  //       });

  //       currentRowIndex++;
  //     });

  //     // 7. ดาวน์โหลดไฟล์
  //     const buffer = await workbook.xlsx.writeBuffer();
  //     const blob = new Blob([buffer], {
  //       type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  //     });
  //     const url = window.URL.createObjectURL(blob);
  //     const anchor = document.createElement("a");
  //     anchor.href = url;
  //     anchor.download = `ค่าแรงประจำเดือน_มิติคนงานเเต่ละคน.xlsx`;
  //     anchor.click();
  //     window.URL.revokeObjectURL(url);
  //   } catch (error) {
  //     console.error("Export error:", error);
  //     Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถส่งออกไฟล์ได้", "error");
  //   } finally {
  //     setLoading(false);
  //   }
  // };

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
                  <th
                    className="border px-2 py-2 text-center whitespace-nowrap"
                    rowSpan={3}
                  >
                    Ticket No.
                  </th>

                  {/* colSpan เป็น 24 เพราะมี 12 เดือน เดือนละ 2 คอลัมน์ */}
                  <th
                    className="border px-2 py-2 text-center whitespace-nowrap"
                    colSpan={24}
                  >
                    ค่าแรงที่ได้รับ / เดือน
                  </th>

                  <th className="border px-2 py-2 text-center" rowSpan={3}>
                    รวมแรง (วัน)
                  </th>
                  <th className="border px-2 py-2 text-center" rowSpan={3}>
                    รวมเงิน (บาท)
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
                <tbody>
                  {data?.employees.map((employee, empIdx) => (
                    <React.Fragment key={employee.staff_id}>
                      {/* Loop รายการ Ticket ของพนักงานแต่ละคน 
         ถ้า 1 คนมีหลาย Ticket จะแสดงแยกบรรทัดกัน
      */}
                      {employee.tickets.map((ticket, tickIdx) => (
                        <tr
                          key={`${employee.staff_id}-${tickIdx}`}
                          className="text-sm hover:bg-gray-50"
                        >
                          {/* แสดงลำดับและชื่อพนักงานเฉพาะบรรทัดแรกของพนักงานคนนั้น (RowSpan) */}
                          {tickIdx === 0 ? (
                            <>
                              <td
                                className="border px-2 py-1 text-center"
                                rowSpan={employee.tickets.length}
                              >
                                {employee.no}
                              </td>
                              <td
                                className="border px-2 py-1 font-medium"
                                rowSpan={employee.tickets.length}
                              >
                                {employee.full_name}
                              </td>
                            </>
                          ) : null}

                          {/* ข้อมูล Ticket */}
                          <td className="border px-2 py-1 text-center text-blue-600">
                            {ticket.ticket_no}
                          </td>

                          {/* Loop 12 เดือน เพื่อดึงข้อมูลแรง และ ค่าแรง */}
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(
                            (monthNum) => (
                              <React.Fragment key={monthNum}>
                                <td className="border bg-blue-50/30 px-1 py-1 text-center">
                                  {ticket.monthly_days[monthNum] > 0
                                    ? ticket.monthly_days[monthNum]
                                    : "-"}
                                </td>
                                <td className="border bg-green-50/30 px-1 py-1 text-right">
                                  {ticket.monthly_cost[monthNum] > 0
                                    ? ticket.monthly_cost[
                                        monthNum
                                      ].toLocaleString()
                                    : "-"}
                                </td>
                              </React.Fragment>
                            ),
                          )}

                          {/* สรุปรวมของแต่ละ Ticket */}
                          <td className="border bg-gray-100 px-2 py-1 text-center font-semibold">
                            {ticket.total_days}
                          </td>
                          <td className="border bg-gray-100 px-2 py-1 text-right font-semibold">
                            {ticket.total_cost.toLocaleString()}
                          </td>
                        </tr>
                      ))}

                      {/* บรรทัดสรุปรวมของพนักงาน (Grand Total Row - เลือกใส่หรือไม่ใส่ก็ได้) */}
                      <tr className="bg-gray-200 text-xs font-bold">
                        <td colSpan={3} className="border px-2 py-1 text-right">
                          รวมสุทธิ ({employee.full_name})
                        </td>
                        {/* ตรงนี้ถ้าอยากโชว์ผลรวมรายเดือนของทุก Ticket รวมกันต้องคำนวณเพิ่ม 
            แต่เบื้องต้นโชว์แค่สรุปท้ายแถว */}
                        <td colSpan={24} className="border"></td>
                        <td className="border px-2 py-1 text-center text-blue-700">
                          {employee.grand_total_days}
                        </td>
                        <td className="border px-2 py-1 text-right text-green-700">
                          {employee.grand_total_cost.toLocaleString()}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
                {(!data || data.employees.length === 0) && !loading && (
                  <tr>
                    <td
                      colSpan={50}
                      className="py-10 text-center text-gray-500"
                    >
                      ไม่พบข้อมูลรายได้พนักงาน
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <MonthlyIncomeWorkerPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={printData}
      />
    </div>
  );
}
