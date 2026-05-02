"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import callApi, { API_BASE_URL } from "@/services/api";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Select from "react-select";
import Swal from "sweetalert2";
import ExcelJS from "exceljs";
import EmployeeIncomePrintModal from "@/components/pdf/EmployeeIncomePrintModal";

const customStyles = {
  control: (base: any) => ({
    ...base,
    minHeight: "44px",
    borderRadius: "0.375rem", // rounded-md
    borderColor: "#d1d5db", // gray-300
  }),
  menuPortal: (base: any) => ({ ...base, zIndex: 9999 }),
};
// ... (Interface คงเดิมตามที่คุณให้มา) ...
export interface Data {
  month: string;
  year: string;
  days_in_month: number;
  dates: string[];
  employees: Employee[];
}

export interface Employee {
  staff_id: number;
  full_name: string;
  labor_costs: number;
  days: Days;
  working_hours: Days;
  total_days: number;
  total_cost: number;
  total_working_hours: number;
  no: number;
}

export interface Days {
  [key: string]: number; // ปรับให้เข้าถึงผ่าน key string ได้ง่ายขึ้น
}

interface ReactSelectOption {
  value: string;
  label: string;
  serviceReq_id?: string;
  ticket_no?: string;
  problem_detail?: string;
  project_name?: string;
  project_code?: string;
  project_id?: string;
  engineerName?: string;
  foremanName?: string;
  fullAddress?: string;
  project_note?: string;
  equip_location?: string;
}

interface ServiceReq {
  ticket_no: string;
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

export default function EmployeeIncomePage() {
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [ticketNo, setTicketNo] = useState<string>("");
  const [printData, setPrintData] = useState<any>(null);

  // กำหนดค่าเริ่มต้นเป็นเดือน/ปี ปัจจุบัน
  const [month, setMonth] = useState<string | undefined>(
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );

  const [year, setYear] = useState<string | undefined>(
    String(new Date().getFullYear()),
  );

  const [selectedOptionProject, setSelectedOptionProject] =
    useState<SingleValue<ReactSelectOption>>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/statistic/employee-income?ticket_no=${projectId}&month=${month}&year=${year}`,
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

  const loadProjectOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<any>(`${API_BASE_URL}/v1/select/serviceReq-daily-work`, "POST", {
      search: inputValue,
      length: "-1",
      close_condition: true,
    }).then((res) => {
      console.log("LOAD PROJECT OPTIONS :: ", res);
      const options = res.map((item: any) => ({
        ...item,
        value: item.serviceReq_id,
        label: `${item.ticket_no} | ${item.problem_detail}`,
      }));
      callback(options);
    });
  };

  // คำนวณยอดรวมสุทธิจากพนักงานทุกคน
  const totalAll =
    data?.employees?.reduce((sum, emp) => sum + emp.total_cost, 0) || 0;

  const handleResetForm = () => {
    // หาค่าเดือนและปีปัจจุบัน
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, "0");
    const currentYear = String(new Date().getFullYear());

    // ล้างค่า Filter ต่างๆ
    setProjectId("");
    setTicketNo("");
    setSelectedOptionProject(null);

    // รีเซ็ตกลับเป็นเดือน/ปี ปัจจุบัน
    setMonth(currentMonth);
    setYear(currentYear);

    // (Optional) หากต้องการให้โหลดข้อมูลใหม่ทันทีหลังจากล้างค่า
    // สามารถเรียก fetchData() ต่อท้ายได้ หรือจะรอให้ผู้ใช้กด "ค้นหา" เองก็ได้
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
    if (!data || data?.employees?.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }

    try {
      setLoading(true);

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("รายได้พนักงาน");

      // 1. เตรียมข้อมูลพื้นฐาน
      const monthLabel =
        MONTHS.find((m) => m.value === data.month)?.label || "";
      const yearBE = parseInt(data.year) + 543;
      const projectLabel =
        selectedOptionProject?.problem_detail || "ทุกโครงการ";
      const displayTicketNo = selectedOptionProject?.ticket_no || "-";

      // 2. ส่วนหัวข้อรายงาน (Row 1-3)
      worksheet.mergeCells("A1:G1");
      worksheet.getCell("A1").value = `รายงาน: รายได้พนักงาน`;
      worksheet.getCell("A1").font = { bold: true, size: 14 };

      // แสดง เลขที่แจ้งซ่อม ต่อจากโครงการ
      worksheet.mergeCells("A2:G2");
      worksheet.getCell("A2").value =
        `โครงการ: ${projectLabel}  |  เลขที่แจ้งซ่อม: ${displayTicketNo}`;
      worksheet.getCell("A2").font = { size: 11 };

      worksheet.mergeCells("A3:G3");
      worksheet.getCell("A3").value = `ประจำเดือน: ${monthLabel} ${yearBE}`;
      worksheet.getCell("A3").font = { size: 11 };

      // 3. กำหนดโครงสร้างคอลัมน์ (กำหนดเฉพาะ Key และ Width เพื่อป้องกันการเขียนทับ Row 1)
      const columnDefinitions = [
        { headerName: "ลำดับ", key: "no", width: 8 },
        { headerName: "รายชื่อพนักงาน", key: "full_name", width: 25 },
        { headerName: "ค่าแรง/วัน", key: "labor_costs", width: 12 },
      ];

      // เพิ่มวันที่ 1 - N
      for (let i = 1; i <= data.days_in_month; i++) {
        columnDefinitions.push({
          headerName: i.toString(),
          key: `day_${i}`,
          width: 7.5,
        });
      }

      columnDefinitions.push(
        { headerName: "รวม ชม.", key: "total_days", width: 10 },
        { headerName: "รวมเงิน", key: "total_cost", width: 15 },
      );

      // สำคัญ: กำหนด worksheet.columns โดย "ไม่ใส่ header" ใน Object เพื่อไม่ให้มันไปเขียนที่ Row 1
      worksheet.columns = columnDefinitions.map((col) => ({
        key: col.key,
        width: col.width,
      }));

      // 4. เขียน Header จริงๆ ที่ Row 5
      const headerRow = worksheet.getRow(5);
      headerRow.values = columnDefinitions.map((col) => col.headerName);
      headerRow.height = 25;

      // ตกแต่ง Header Row 5
      headerRow.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE0E0E0" },
        };
        cell.font = { bold: true };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });

      // 5. ใส่ข้อมูลพนักงาน (เริ่มที่ Row 6)
      data?.employees?.forEach((emp, index) => {
        const rowData: any = {
          no: index + 1,
          full_name: emp.full_name,
          labor_costs: emp.labor_costs,
          total_days: emp.total_working_hours,
          total_cost: emp.total_cost,
        };

        for (let i = 1; i <= data.days_in_month; i++) {
          rowData[`day_${i}`] = emp.working_hours[i.toString()] || 0;
        }

        const row = worksheet.addRow(rowData);

        // จัดรูปแบบตัวเลขและเส้นขอบ
        row.getCell("no").alignment = { horizontal: "center" };
        row.getCell("labor_costs").numFmt = "#,##0";
        row.getCell("total_cost").numFmt = "#,##0.00";
        row.getCell("total_days").numFmt = "#,##0.00";

        for (let i = 1; i <= data.days_in_month; i++) {
          const dayCell = row.getCell(`day_${i}`);
          dayCell.numFmt = "#,##0"; // ใส่ comma ให้ตัวเลขรายวัน
          dayCell.alignment = { horizontal: "right" }; // จัดกึ่งกลางให้ดูง่าย
        }

        row.eachCell((cell) => {
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
          cell.alignment = cell.alignment || { vertical: "middle" };
        });
      });

      // 6. แถวสรุปผลรวม (Footer)
      const totalRowIndex = worksheet.rowCount + 1;
      const lastColBeforeTotal = 3 + data.days_in_month + 1; // ลำดับ(1)+ชื่อ(1)+เลขแจ้ง(1)+ค่าแรง(1) + วันที่ + รวมแรง(1)

      worksheet.mergeCells(totalRowIndex, 1, totalRowIndex, lastColBeforeTotal);
      const footerRow = worksheet.getRow(totalRowIndex);

      footerRow.getCell(1).value = "รวมเป็นเงินทั้งสิ้น";
      footerRow.getCell(1).alignment = { horizontal: "right" };
      footerRow.getCell(1).font = { bold: true };

      const totalSum = data?.employees?.reduce(
        (sum, e) => sum + e.total_cost,
        0,
      );
      const totalCell = footerRow.getCell(lastColBeforeTotal + 1);
      totalCell.value = totalSum;
      totalCell.numFmt = "#,##0.00";
      totalCell.font = { bold: true };
      totalCell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };

      // 7. ดาวน์โหลดไฟล์
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `รายได้พนักงาน_${projectLabel}_${monthLabel}_${yearBE}.xlsx`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถส่งออกไฟล์ได้", "error");
    } finally {
      setLoading(false);
    }
  };

  console.log("DATA ::: ", data);

  const handleOpenPrintModal = () => {
    if (!data || data.employees.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }

    // จัดโครงสร้างข้อมูลใหม่ให้ Modal
    const formattedData = {
      month: MONTHS.find((m) => m.value === month)?.label || "",
      year: year ? (parseInt(year) + 543).toString() : "",
      days_in_month: data.days_in_month,
      employees: data.employees,
      ticket_no: selectedOptionProject?.ticket_no || "-",
      details: selectedOptionProject?.problem_detail || "ทุกโครงการ",
    };

    setPrintData(formattedData);
    setIsPrintModalOpen(true);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายได้พนักงาน"
        pageName={["รายงานงานซ่อมอาคารและก่อสร้าง", "รายได้พนักงาน"]}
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
              {/* โครงการ */}
              {/* เลขที่แจ้งซ่อม */}
              <div>
                <Label>เลขที่ใบแจ้งซ่อม</Label>
                <AsyncSelect<ReactSelectOption, false>
                  cacheOptions
                  defaultOptions
                  loadOptions={loadProjectOptions}
                  onChange={(option) => {
                    setProjectId(option?.value ?? "");
                    setSelectedOptionProject(option);
                  }}
                  value={selectedOptionProject}
                  placeholder="ทั้งหมด"
                  isClearable
                  styles={customStyles}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                />
              </div>

              {/* เดือน */}
              <div>
                <Label>เดือน</Label>
                <Select
                  instanceId="month-select"
                  options={MONTHS}
                  placeholder="เลือกเดือน"
                  value={MONTHS.find((m) => m.value === month)}
                  onChange={(opt) => setMonth(opt?.value || "")}
                  className="react-select-container"
                  classNamePrefix="react-select"
                  styles={customStyles}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                />
              </div>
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
              สรุปค่าแรงโครงการ ประจำเดือน{" "}
              {MONTHS.find((m) => m.value === data?.month)?.label || ""}{" "}
              {data?.year ? parseInt(data.year) + 543 : ""}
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
                disabled={loading || !data?.employees?.length}
                className="rounded bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:bg-gray-400"
              >
                Download Excel
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border shadow-sm">
            <table className="min-w-full border-collapse text-xs">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border px-2 py-2 text-center">ลำดับ</th>
                  <th className="border px-2 py-2 text-center whitespace-nowrap">
                    รายชื่อพนักงาน
                  </th>
                  <th className="border px-2 py-2 text-center whitespace-nowrap">
                    ค่าแรง/วัน
                  </th>

                  {/* Render หัวตารางตามจำนวนวันในเดือนนั้นๆ */}
                  {Array.from({ length: data?.days_in_month || 0 }, (_, i) => (
                    <th
                      key={i}
                      className="min-w-[30px] border px-1 text-center"
                    >
                      {i + 1}
                    </th>
                  ))}
                  <th className="border px-2 py-2 text-center">รวม ชม.</th>
                  <th className="border px-2 py-2 text-center">รวมเงิน</th>
                </tr>
              </thead>
              <tbody>
                {data?.employees?.map((emp, idx) => (
                  <tr key={emp.staff_id} className="hover:bg-gray-50">
                    <td className="border py-2 text-center">{idx + 1}</td>
                    <td className="border px-2 whitespace-nowrap">
                      {emp.full_name}
                    </td>
                    <td className="border text-center">
                      {emp.labor_costs.toLocaleString()}
                    </td>

                    {/* Render ข้อมูลรายวัน */}
                    {Array.from({ length: data.days_in_month }, (_, i) => {
                      const dayKey = (i + 1).toString();
                      const value = emp.working_hours[dayKey as keyof Days];
                      return (
                        <td key={i} className={`border text-center`}>
                          {value.toLocaleString() || "-"}
                        </td>
                      );
                    })}

                    <td className="border text-center font-semibold">
                      {emp.total_working_hours.toLocaleString("th-TH", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="border px-2 text-right font-semibold">
                      {emp.total_cost.toLocaleString("th-TH", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}

                {(!data || data?.employees?.length === 0) && !loading && (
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
              <tfoot className="bg-gray-100 font-bold">
                <tr>
                  <td
                    colSpan={(data?.days_in_month || 0) + 3}
                    className="border px-4 py-2 text-right"
                  >
                    รวมเป็นเงินทั้งสิ้น
                  </td>
                  <td
                    colSpan={2}
                    className="border px-4 py-2 text-right text-lg text-blue-700"
                  >
                    {totalAll.toLocaleString("th-TH", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    บาท
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
      <EmployeeIncomePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={printData}
      />
    </div>
  );
}
