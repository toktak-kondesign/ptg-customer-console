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

interface Data {
  month: string;
  year: string;
  days_in_month: number;
  dates: string[];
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
  labor_costs: number;
  days: { [key: number]: number };
  total_days: number;
  total_cost: number;
}

interface Days {
  [key: number]: number; // This allows numeric indexing
  [key: string]: any; // Keeps existing string support if needed
}

interface Project {
  text: string;
  id: string;
  project_code: string;
  fullAddress: string;
  serviceReq: ServiceReq[];
}

interface ServiceReq {
  serviceReq_id: string;
  ticket_no: string;
  problem_detail: string;
  engineerName: string;
  foremanName: string;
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

export default function monthlyIncomeByWorker() {
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [projectId, setProjectId] = useState<string>("");
  const [employeeName, setEmployeeName] = useState<string>("");

  const [projects, setProjects] = useState<Project[]>();

  // กำหนดค่าเริ่มต้นเป็นเดือน/ปี ปัจจุบัน
  const [month, setMonth] = useState<string | undefined>(
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );

  const [year, setYear] = useState<string | undefined>(
    String(new Date().getFullYear()),
  );

  const [selectedOptionProject, setSelectedOptionProject] =
    useState<SingleValue<ReactSelectOption>>(null);

  const handleOpenPrintModal = () => {
    if (!data || data.employees.length === 0) {
      Swal.fire("แจ้งเตือน", "ไม่มีข้อมูลสำหรับส่งออก", "warning");
      return;
    }
    setIsPrintModalOpen(true);
  };

  const fetchData = async () => {
    if (!projectId) {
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
        `${API_BASE_URL}/v1/statistic/monthly-income-by-worker?project=${projectId}&employee_name=${employeeName}&month=${month}&year=${year}`,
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
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, "0");
    const currentYear = String(new Date().getFullYear());

    // ล้างค่า Filter ต่างๆ
    setProjectId("");
    setEmployeeName("");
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

  const exportToExcel = async () => {};

  const loadProject = () => {
    callApi<any>(`${API_BASE_URL}/v1/select/project-information`, "POST", {
      search: "",
      length: "-1",
      include_PJserviceReq: true,
    }).then((res) => {
      setProjects(res);
    });
  };

  const loadProjectOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<any>(`${API_BASE_URL}/v1/select/project-information`, "POST", {
      search: inputValue,
      length: "-1",
      include_PJserviceReq: true,
    }).then((res) => {
      const options = res.map((item: any) => ({
        value: item.id,
        label: item.text,
        serviceReq: item.serviceReq,
      }));
      callback(options);
    });
  };

  useEffect(() => {
    loadProject();
  }, []);

  const selectedProject = projects?.find((project) => (project.id = projectId));

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ค่าแรงประจำเดือน มิติคนงานเเต่ละคน"
        pageName={[
          "รายงานงานซ่อมอาคารและก่อสร้าง",
          "ค่าแรงประจำเดือน มิติคนงานเเต่ละคน",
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
                <Label>โครงการ</Label>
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
          <div className="mb-4 flex items-end justify-end">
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

          <div className="my-2 overflow-x-auto rounded-lg border px-2 py-2 shadow-sm">
            <h2 className="text-xl font-bold">รายละเอียด</h2>
            <p>รหัสโครงการ : {selectedProject?.project_code ?? "-"}</p>
            <p>ชื่อโครงการ : {selectedProject?.text ?? "-"}</p>
            <p>สถานที่ : {selectedProject?.fullAddress ?? "-"}</p>
            ประจำเดือน {MONTHS.find((m) => m.value === month)?.label || ""}{" "}
            {year ? parseInt(year) + 543 : ""}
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
                    เลขที่ใบแจ้งซ่อม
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

                  <th className="border px-2 py-2 text-center">รวมแรง</th>
                  <th className="border px-2 py-2 text-center">รวมเงิน</th>
                </tr>
              </thead>
              <tbody>
                {data?.employees.map((emp, empIdx) => (
                  <React.Fragment key={emp.staff_id}>
                    {emp.tickets.map((ticket, tIdx) => (
                      <tr
                        key={`${emp.staff_id}-ticket-${tIdx}`}
                        className="hover:bg-gray-50"
                      >
                        {/* Only show Index and Name on the FIRST ticket row of this employee */}
                        {tIdx === 0 && (
                          <>
                            <td
                              className="border py-2 text-center"
                              rowSpan={emp.tickets.length}
                            >
                              {empIdx + 1}
                            </td>
                            <td
                              className="border px-2 whitespace-nowrap"
                              rowSpan={emp.tickets.length}
                            >
                              {emp.full_name}
                            </td>
                          </>
                        )}

                        {/* Ticket-specific data */}
                        <td className="border px-2 text-center font-medium text-blue-600">
                          {ticket.ticket_no}
                        </td>
                        <td className="border text-center">
                          {ticket.labor_costs.toLocaleString()}
                        </td>

                        {/* Render Daily Data */}
                        {Array.from({ length: data.days_in_month }, (_, i) => {
                          const dayNum = i + 1;
                          const value = ticket.days[dayNum] || 0;
                          return (
                            <td
                              key={i}
                              className={`border px-2 text-right text-xs ${value > 0 ? "bg-green-50" : ""}`}
                            >
                              {value > 0 ? value.toLocaleString() : "0"}
                            </td>
                          );
                        })}

                        <td className="border bg-gray-50 px-2 text-right font-semibold">
                          {ticket.total_days}
                        </td>
                        <td className="border bg-gray-50 px-2 text-right font-semibold">
                          {ticket.total_cost.toLocaleString()}
                        </td>
                      </tr>
                    ))}

                    {/* Employee Sub-Total Row (Optional but recommended) */}
                    <tr className="bg-gray-100 font-bold">
                      <td
                        colSpan={(data?.days_in_month || 0) + 4}
                        className="border px-2 text-right"
                      >
                        รวม
                      </td>
                      {/* Empty cells for daily columns */}
                      <td className="border px-2 text-right">
                        {emp.grand_total_days}
                      </td>
                      <td className="border px-2 text-right">
                        {emp.grand_total_cost.toLocaleString()}
                      </td>
                    </tr>
                  </React.Fragment>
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
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
