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
import MonthlyIncomePrintModal from "@/components/pdf/MonthlyIncomePrintModal";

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
  project_headers: string[];
  employees: Employee[];
}

export interface Employee {
  full_name: string;
  bank_account: any;
  projects: number[];
  total_gross: number;
  tax_3_percent: number;
  total_net: number;
  no: number;
}

export interface Days {
  [key: string]: number; // ปรับให้เข้าถึงผ่าน key string ได้ง่ายขึ้น
}

interface ReactSelectOption {
  value: string;
  label: string;
  serviceReq?: ServiceReq[];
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

export default function RepairRequestApprovePage() {
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [company, setCompany] = useState<string>("");
  const [employeeName, setEmployeeName] = useState<string>("");

  // กำหนดค่าเริ่มต้นเป็นเดือน/ปี ปัจจุบัน
  const [month, setMonth] = useState<string | undefined>(
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );

  const [year, setYear] = useState<string | undefined>(
    String(new Date().getFullYear()),
  );

  const [selectedOptionCompany, setSelectedOptionCompany] =
    useState<SingleValue<ReactSelectOption>>(null);

  const handleOpenPrintModal = () => {
    if (!data || data.employees.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }
    setIsPrintModalOpen(true);
  };

  const fetchData = async () => {
    if (!company) {
      Swal.fire({
        title: "แจ้งเตือน",
        text: "กรุณาเลือกบริษัท",
        icon: "warning",
        confirmButtonText: "ตกลง",
        confirmButtonColor: "#3085d6", // Optional: Custom button color
      });
      return false;
    }
    try {
      setLoading(true);
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/statistic/monthly-income-by-project?company=${company}&employee_name=${employeeName}&month=${month}&year=${year}`,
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

  const loadCompanyOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<any>(`${API_BASE_URL}/v1/select/company`, "POST", {
      search: inputValue,
      length: "-1",
    }).then((res) => {
      const options = res.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  // คำนวณยอดรวมสุทธิจากพนักงานทุกคน
  const totalAll =
    data?.employees.reduce((sum, emp) => sum + emp.total_net, 0) || 0;

  const handleResetForm = () => {
    // หาค่าเดือนและปีปัจจุบัน
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, "0");
    const currentYear = String(new Date().getFullYear());

    // ล้างค่า Filter ต่างๆ
    setCompany("");
    setEmployeeName("");
    setSelectedOptionCompany(null);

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
    if (!data || data.employees.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }

    try {
      setLoading(true);
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("รายได้พนักงาน");

      // 1. เตรียมข้อมูลพื้นฐาน
      const monthLabel = MONTHS.find((m) => m.value === month)?.label || "";
      const yearBE = year ? parseInt(year) + 543 : 0;
      const companyLabel = selectedOptionCompany?.label || "";

      // 2. ส่วนหัวข้อรายงาน (Row 1-3)
      worksheet.mergeCells("A1:E1");
      worksheet.getCell("A1").value = `รายงาน: รายได้พนักงานจ้างเหมา`;
      worksheet.getCell("A1").font = { bold: true, size: 14 };

      worksheet.mergeCells("A2:E2");
      worksheet.getCell("A2").value = `บริษัท: ${companyLabel}`;
      worksheet.mergeCells("A3:E3");
      worksheet.getCell("A3").value = `ประจำเดือน: ${monthLabel} ${yearBE}`;

      // 3. กำหนดโครงสร้างคอลัมน์
      const columnDefinitions = [
        { headerName: "ลำดับ", key: "no", width: 8 },
        { headerName: "รายชื่อพนักงาน", key: "full_name", width: 25 },
        { headerName: "เลขบัญชี", key: "bank_account", width: 18 },
      ];

      // เพิ่มคอลัมน์ตามชื่อโครงการจริง
      data.project_headers.forEach((header, i) => {
        columnDefinitions.push({
          headerName: header,
          key: `project_${i}`,
          width: 12,
        });
      });

      columnDefinitions.push(
        { headerName: "รวมเป็นเงิน", key: "total_gross", width: 15 },
        { headerName: "หัก ณ ที่จ่าย 3%", key: "tax_3_percent", width: 15 },
        { headerName: "คงเหลือ", key: "total_net", width: 15 },
      );

      worksheet.columns = columnDefinitions.map((col) => ({
        key: col.key,
        width: col.width,
      }));

      // 4. เขียน Header จริงที่ Row 5
      const headerRow = worksheet.getRow(5);
      headerRow.values = columnDefinitions.map((col) => col.headerName);
      headerRow.height = 25;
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

      // 5. ใส่ข้อมูลพนักงาน
      data.employees.forEach((emp, index) => {
        const rowData: any = {
          no: index + 1,
          full_name: emp.full_name,
          bank_account: emp.bank_account ?? "-",
          total_gross: emp.total_gross,
          tax_3_percent: emp.tax_3_percent,
          total_net: emp.total_net,
        };

        // ใส่ข้อมูลรายโครงการให้ตรง Key
        data.project_headers.forEach((_, i) => {
          rowData[`project_${i}`] = Number(emp.projects[i]) || 0;
        });

        const row = worksheet.addRow(rowData);

        // จัด Format ตัวเลขและเส้นขอบ
        row.eachCell((cell, colNumber) => {
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
          // ถ้าเป็นคอลัมน์ตัวเลข (ตั้งแต่คอลัมน์ที่ 4 เป็นต้นไป)
          if (colNumber >= 4) {
            cell.numFmt = "#,##0.00";
            cell.alignment = { horizontal: "right" };
          }
        });
        row.getCell("no").alignment = { horizontal: "center" };
      });

      // 6. แถวสรุปผลรวม (Footer)
      const footerRowIndex = worksheet.rowCount + 1;
      const footerRow = worksheet.getRow(footerRowIndex);

      // รวม 3 ช่องแรก (ลำดับ, ชื่อ, บัญชี)
      worksheet.mergeCells(footerRowIndex, 1, footerRowIndex, 3);
      footerRow.getCell(1).value = "รวมทั้งสิ้น";
      footerRow.getCell(1).alignment = { horizontal: "right" };
      footerRow.getCell(1).font = { bold: true };

      // คำนวณยอดรวมรายโครงการ (Vertical Sum)
      data.project_headers.forEach((_, i) => {
        const projectSum = data.employees.reduce(
          (sum, emp) => sum + (Number(emp.projects[i]) || 0),
          0,
        );
        const cell = footerRow.getCell(4 + i); // เริ่มที่คอลัมน์ 4
        cell.value = projectSum;
        cell.numFmt = "#,##0.00";
        cell.font = { bold: true };
      });

      // ยอดรวมท้ายแถว (Gross, Tax, Net)
      const lastStartCol = 4 + data.project_headers.length;
      const totals = [
        data.employees.reduce((sum, e) => sum + (e.total_gross || 0), 0),
        data.employees.reduce((sum, e) => sum + (e.tax_3_percent || 0), 0),
        data.employees.reduce((sum, e) => sum + (e.total_net || 0), 0),
      ];

      totals.forEach((val, idx) => {
        const cell = footerRow.getCell(lastStartCol + idx);
        cell.value = val;
        cell.numFmt = "#,##0.00";
        cell.font = {
          bold: true,
          // color: { argb: idx === 2 ? "FF008000" : "FF000000" },
        }; // Net เป็นสีเขียว
      });

      // ใส่เส้นขอบให้ Footer ทั้งแถว
      footerRow.eachCell((cell) => {
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });

      // 7. ดาวน์โหลดไฟล์
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `รายได้พนักงาน_${companyLabel}_${monthLabel}_${yearBE}.xlsx`;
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

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ค่าแรงประจำเดือนแยกตามโครงการ"
        pageName={[
          "รายงานงานซ่อมอาคารและก่อสร้าง",
          "ค่าแรงประจำเดือนแยกตามโครงการ",
        ]}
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
              <div>
                <Label>บริษัท</Label>
                <AsyncSelect<ReactSelectOption, false>
                  cacheOptions
                  defaultOptions
                  loadOptions={loadCompanyOptions}
                  onChange={(option) => {
                    setCompany(option?.value ?? "");
                    setSelectedOptionCompany(option);
                  }}
                  value={selectedOptionCompany}
                  placeholder="เลือกบริษัท"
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
              รายได้พนักงานจ้างเหมา {selectedOptionCompany?.label ?? "-"}{" "}
              ประจำเดือน {MONTHS.find((m) => m.value === month)?.label || ""}{" "}
              {year ? parseInt(year) + 543 : ""}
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
              <thead className="bg-gray-100">
                <tr>
                  <th className="border px-2 py-2 text-center">ลำดับ</th>
                  <th className="border px-2 py-2 text-center whitespace-nowrap">
                    รายชื่อพนักงาน
                  </th>
                  <th className="border px-2 py-2 text-center whitespace-nowrap">
                    เลขบัญชี
                  </th>

                  {data?.project_headers.map((project, i) => (
                    <th
                      key={i}
                      className="min-w-[30px] border px-1 text-center"
                    >
                      {project}
                    </th>
                  ))}

                  <th className="border px-2 py-2 text-center">รวมเป็นเงิน</th>
                  <th className="border px-2 py-2 text-center">
                    หัก ณ ที่จ่าย 3%
                  </th>
                  <th className="border px-2 py-2 text-center">คงเหลือ</th>
                </tr>
              </thead>
              <tbody>
                {data?.employees.map((emp, idx) => (
                  <tr key={emp.no} className="hover:bg-gray-50">
                    <td className="border px-2 py-2 text-center">{idx + 1}</td>
                    <td className="border px-2 whitespace-nowrap">
                      {emp.full_name}
                    </td>
                    <td className="border px-2 text-center">
                      {emp?.bank_account}
                    </td>

                    {/* Render ข้อมูลรายวัน */}
                    {Array.from(
                      { length: data.project_headers.length },
                      (_, i) => {
                        const value = emp.projects[i];
                        return (
                          <td
                            key={i}
                            className={`border px-2 text-right font-semibold`}
                          >
                            {value.toLocaleString() || "-"}
                          </td>
                        );
                      },
                    )}
                    <td className="border px-2 text-right font-semibold">
                      {emp.total_gross.toLocaleString()}
                    </td>
                    <td className="border px-2 text-right font-semibold">
                      {emp.tax_3_percent.toLocaleString()}
                    </td>
                    <td className="border px-2 text-right font-semibold">
                      {emp.total_net.toLocaleString()}
                    </td>
                  </tr>
                ))}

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
              <tfoot className="bg-gray-100 font-bold">
                <tr className="bg-blue-50">
                  {/* 1. คอลัมน์เริ่มต้น: ลำดับ, ชื่อ, เลขบัญชี */}
                  <td colSpan={3} className="border px-4 py-2 text-right">
                    รวมรายโครงการ
                  </td>

                  {/* 2. วนลูปคำนวณผลรวมแยกตามแต่ละโครงการ (Vertical Sum) */}
                  {data?.project_headers.map((_, i) => {
                    const projectTotal = data.employees.reduce(
                      (sum, emp) => sum + (Number(emp.projects[i]) || 0),
                      0,
                    );
                    return (
                      <td key={i} className="border px-2 py-2 text-right">
                        {projectTotal.toLocaleString()}
                      </td>
                    );
                  })}

                  {/* 3. รวมยอด Gross, Tax และ Net ท้ายแถว */}
                  <td className="border px-2 py-2 text-right">
                    {data?.employees
                      .reduce((sum, emp) => sum + (emp.total_gross || 0), 0)
                      .toLocaleString()}
                  </td>
                  <td className="border px-2 py-2 text-right">
                    {data?.employees
                      .reduce((sum, emp) => sum + (emp.tax_3_percent || 0), 0)
                      .toLocaleString()}
                  </td>
                  <td className="border px-2 py-2 text-right text-lg text-blue-600">
                    {data?.employees
                      .reduce((sum, emp) => sum + (emp.total_net || 0), 0)
                      .toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
            {isPrintModalOpen && (
              <MonthlyIncomePrintModal
                isOpen={isPrintModalOpen}
                onClose={() => setIsPrintModalOpen(false)}
                data={{
                  project_headers: data?.project_headers || [],
                  employees: data?.employees || [],
                  company_name: selectedOptionCompany?.label || "-",
                  month_label:
                    MONTHS.find((m) => m.value === month)?.label || "",
                  year_be: year ? parseInt(year) + 543 : 0,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
