"use client";
import { useState, useEffect, type CSSProperties } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import callApi, { API_BASE_URL } from "@/services/api";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import Label from "@/components/form/Label";
import Swal from "sweetalert2";
import ExpensesByProjectPrintModal from "@/components/pdf/ExpensesByProjectPrintModal";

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

interface TicketSelectOption {
  value: string;
  label: string;
  serviceReq_id?: string;
  ticket_no?: string;
  problem_detail?: string;
  project_name?: string;
  project_code?: string;
  /** อ้างอิงตามข้อมูลที่หน้ารายงานต้องการแสดงผล */
  EquipID?: string;
  EquipDescription?: string;
  EquipLocation?: string;
  equip_location?: string;
  fullAddress?: string;
  engineerName?: string;
  foremanName?: string;
  head_technician?: string;
  /** ชื่อผู้รับเหมา / ผู้ติดต่อ (ถ้า API ส่งมา) */
  contractor_name?: string;
  contractorName?: string;
  /** ชื่อบริษัท / supplier */
  supplier_name?: string;
  supplierName?: string;
  company_name?: string;
}

/** Mock แถวตาราง (รอเชื่อม API) */
interface ComparisonMockRow {
  no: number;
  est: {
    desc: string;
    qty: string;
    unit: string;
    matUnit: string;
    matTotal: string;
    laborUnit: string;
    laborTotal: string;
  };
  act: {
    desc: string;
    qty: string;
    unit: string;
    matUnit: string;
    matTotal: string;
    laborUnit: string;
    laborTotal: string;
    pr: string;
    requisition: string;
    po: string;
    supplier: string;
  };
}

const MOCK_ESTIMATED_VS_ACTUAL: ComparisonMockRow[] = [
  {
    no: 1,
    est: {
      desc: "Order 1",
      qty: "1.00",
      unit: "ชิ้น",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "1,000.00",
    },
    act: {
      desc: "Order 1",
      qty: "1.00",
      unit: "ชิ้น",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "1,000.00",
      pr: "PR-001",
      requisition: "W-100",
      po: "PO-9001",
      supplier: "บริษัท ตัวอย่าง จำกัด",
    },
  },
  {
    no: 2,
    est: {
      desc: "Order 2",
      qty: "2.00",
      unit: "แท่ง",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "2,000.00",
    },
    act: {
      desc: "Order 2",
      qty: "2.00",
      unit: "แท่ง",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "2,000.00",
      pr: "PR-002",
      requisition: "W-101",
      po: "PO-9002",
      supplier: "บริษัท ตัวอย่าง จำกัด",
    },
  },
  {
    no: 3,
    est: {
      desc: "Order 3",
      qty: "3.00",
      unit: "ตร.ซม.",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "3,000.00",
    },
    act: {
      desc: "Order 3",
      qty: "3.00",
      unit: "ตร.ซม.",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "3,000.00",
      pr: "PR-003",
      requisition: "W-102",
      po: "PO-9003",
      supplier: "บริษัท ตัวอย่าง จำกัด",
    },
  },
  {
    no: 4,
    est: {
      desc: "Order 4",
      qty: "4.00",
      unit: "ชิ้น",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "4,000.00",
    },
    act: {
      desc: "Order 4",
      qty: "4.00",
      unit: "ชิ้น",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "4,000.00",
      pr: "PR-004",
      requisition: "W-103",
      po: "PO-9004",
      supplier: "บริษัท ตัวอย่าง จำกัด",
    },
  },
  {
    no: 5,
    est: {
      desc: "Order 5",
      qty: "5.00",
      unit: "แท่ง",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "5,000.00",
    },
    act: {
      desc: "Order 5",
      qty: "8.00",
      unit: "แท่ง",
      matUnit: "",
      matTotal: "",
      laborUnit: "1,000.00",
      laborTotal: "8,000.00",
      pr: "PR-005",
      requisition: "W-104",
      po: "PO-9005",
      supplier: "บริษัท ตัวอย่าง จำกัด",
    },
  },
];

function parseMoneyCell(s: string): number {
  const n = Number(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatMoneyTh(n: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** ผลรวมคอลัมน์ «รวม» ค่าแรง — คำนวณจากแถว mock ไม่ให้หลุดจากข้อมูล */
const MOCK_TOTALS = {
  estimatedLaborSum: formatMoneyTh(
    MOCK_ESTIMATED_VS_ACTUAL.reduce(
      (sum, row) => sum + parseMoneyCell(row.est.laborTotal),
      0,
    ),
  ),
  actualLaborSum: formatMoneyTh(
    MOCK_ESTIMATED_VS_ACTUAL.reduce(
      (sum, row) => sum + parseMoneyCell(row.act.laborTotal),
      0,
    ),
  ),
};

/** สรุปใต้ตาราง — ใช้ฐานตัวเลขเดียวกับ MOCK_TOTALS / แถวรวมตาราง */
const MOCK_EXPENSE_SUMMARY = (() => {
  const est = MOCK_ESTIMATED_VS_ACTUAL.reduce(
    (s, row) => s + parseMoneyCell(row.est.laborTotal),
    0,
  );
  const act = MOCK_ESTIMATED_VS_ACTUAL.reduce(
    (s, row) => s + parseMoneyCell(row.act.laborTotal),
    0,
  );
  const diff = est - act;
  const pct = est > 0 ? (Math.abs(diff) / est) * 100 : 0;
  return {
    estimated: formatMoneyTh(est),
    actual: formatMoneyTh(act),
    profitLossAmount: formatMoneyTh(Math.abs(diff)),
    isProfit: diff > 0,
    isLoss: diff < 0,
    percent: pct.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    /** KPI: ค่าใช้จ่ายจริงไม่เกินงบ = ผ่าน */
    kpiPass: act <= est,
  };
})();

const cellBorder = "border border-gray-400 px-1.5 py-1";
/** หัวแถวบน (No. + ชื่อบัญชีทั้งสอง) — ใช้เทา ไม่ใช้ rose เพราะ rose-100 เป็นชมพู/แดงอ่อน */
const bgTopSectionTitle = "bg-gray-200";
/** rose-100 — ใช้กับ forceLastThBg เพราะ globals.css บังคับ th:last-child เป็นสีเทา */
const ROSE_100 = "#ffe4e6";
const roseHeaderTh = "expenses-rose-header";

function EstimatedVsActualTableMock({
  hasData,
  loading,
}: {
  hasData: boolean;
  loading: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-300 bg-white shadow-sm">
      <table className="expenses-by-project-pdf-table w-full min-w-[1100px] border-collapse text-[11px] text-black">
        <thead>
          <tr>
            <th
              className={`${cellBorder} w-10 ${bgTopSectionTitle} text-center align-middle text-xs font-semibold`}
              rowSpan={3}
            >
              No.
            </th>
            <th
              className={`${cellBorder} ${bgTopSectionTitle} px-2 py-2 text-center text-xs font-semibold`}
              colSpan={7}
            >
              บัญชีแสดงรายการค่าวัสดุและแรงงานประมาณการ
            </th>
            <th
              className={`${cellBorder} ${bgTopSectionTitle} forceLastThBg px-2 py-2 text-center text-xs font-semibold`}
              colSpan={11}
              style={{ "--force-bg": "#e4e7ec" } as CSSProperties}
            >
              บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
            </th>
          </tr>
          <tr>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              rowSpan={2}
            >
              รายการ
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              rowSpan={2}
            >
              ปริมาณ
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              rowSpan={2}
            >
              หน่วย
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              colSpan={2}
            >
              ค่าวัสดุ
            </th>
            <th
              className={`${cellBorder} bg-sky-100 text-center font-semibold`}
              colSpan={2}
            >
              ราคาค่าแรง
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              รายการ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              ปริมาณ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              หน่วย
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              colSpan={2}
            >
              ค่าวัสดุ
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              colSpan={2}
            >
              ราคาค่าแรง
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              เลขที่ PR
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              เลขที่ใบเบิก
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center font-semibold`}
              rowSpan={2}
            >
              เลขที่ PO
            </th>
            <th
              className={`${cellBorder} ${roseHeaderTh} forceLastThBg min-w-[120px] bg-rose-100 text-center font-semibold`}
              rowSpan={2}
              style={{ "--force-bg": ROSE_100 } as CSSProperties}
            >
              ซัพพลายเออร์
            </th>
          </tr>
          <tr>
            <th className={`${cellBorder} bg-sky-100 text-center`}>หน่วยละ</th>
            <th className={`${cellBorder} bg-sky-100 text-center`}>รวม</th>
            <th className={`${cellBorder} bg-sky-100 text-center`}>หน่วยละ</th>
            <th className={`${cellBorder} bg-sky-100 text-center`}>รวม</th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>หน่วยละ</th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>รวม</th>
            <th className={`${cellBorder} ${roseHeaderTh} bg-rose-100 text-center`}>หน่วยละ</th>
            <th
              className={`${cellBorder} ${roseHeaderTh} forceLastThBg bg-rose-100 text-center`}
              style={{ "--force-bg": ROSE_100 } as CSSProperties}
            >
              รวม
            </th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td
                className={`${cellBorder} py-12 text-center text-sm text-gray-500`}
                colSpan={19}
              >
                กำลังโหลดข้อมูล...
              </td>
            </tr>
          )}
          {!loading && !hasData && (
            <tr>
              <td
                className={`${cellBorder} py-12 text-center text-sm text-gray-500`}
                colSpan={19}
              >
                เลือกเลขที่แจ้งซ่อมแล้วกดค้นหาเพื่อโหลดข้อมูล
              </td>
            </tr>
          )}
          {!loading &&
            hasData &&
            MOCK_ESTIMATED_VS_ACTUAL.map((row) => (
              <tr key={row.no} className="hover:bg-gray-50/80">
                <td className={`${cellBorder} text-center`}>{row.no}</td>
                <td className={`${cellBorder} text-left`}>{row.est.desc}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.qty}
                </td>
                <td className={`${cellBorder} text-center`}>{row.est.unit}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.matUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.matTotal || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.laborUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.est.laborTotal}
                </td>
                <td className={`${cellBorder} text-left`}>{row.act.desc}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.qty}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.unit}</td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.matUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.matTotal || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.laborUnit || "-"}
                </td>
                <td className={`${cellBorder} text-right tabular-nums`}>
                  {row.act.laborTotal}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.pr}</td>
                <td className={`${cellBorder} text-center`}>
                  {row.act.requisition}
                </td>
                <td className={`${cellBorder} text-center`}>{row.act.po}</td>
                <td className={`${cellBorder} text-left text-[10px]`}>
                  {row.act.supplier}
                </td>
              </tr>
            ))}
        </tbody>
        {hasData && !loading && (
          <tfoot>
            <tr className="font-bold text-black">
              <td className={`${cellBorder} !bg-gray-100`} />
              <td className={`${cellBorder} !bg-gray-100 text-right`} colSpan={3}>
                รวมค่าใช้จ่าย
              </td>
              <td className={`${cellBorder} !bg-gray-100`} colSpan={2} />
              <td
                className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}
                colSpan={2}
              >
                {MOCK_TOTALS.estimatedLaborSum}
              </td>
              <td className={`${cellBorder} !bg-gray-100 text-right`} colSpan={3}>
                รวมค่าใช้จ่าย
              </td>
              <td className={`${cellBorder} !bg-gray-100`} colSpan={2} />
              <td
                className={`${cellBorder} !bg-gray-100 text-right tabular-nums`}
                colSpan={2}
              >
                {MOCK_TOTALS.actualLaborSum}
              </td>
              <td
                className={`${cellBorder} forceLastThBg !bg-gray-100`}
                colSpan={4}
                style={
                  {
                    "--force-bg": "#f3f4f7",
                  } as CSSProperties
                }
              />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

const summaryInputClass =
  "w-full min-w-0 rounded border border-gray-400 bg-white px-2 py-1.5 text-right tabular-nums text-sm text-black dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100";

/** คอลัมน์หน่วยกว้างคงที่ — ถ้าเป็น auto ความกว้าง «บาท» vs «%» ต่างกันทำให้คอลัมน์ input เลื่อนไม่ตรงแถว */
const summaryGridRow =
  "grid grid-cols-[minmax(0,1fr)_9rem_3rem] items-center gap-x-2 gap-y-1";

function ProjectExpenseSummaryBox() {
  return (
    <div className="mt-6 w-[30%] min-w-0 max-w-full rounded-lg border bg-white p-4 text-sm text-black shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 max-md:w-full">
      <h3 className="mb-4 font-bold underline">สรุปค่าใช้จ่ายโครงการ</h3>
      <div className="flex flex-col gap-3">
        <div className={summaryGridRow}>
          <span className="min-w-0 whitespace-nowrap text-right">งบประมาณการ</span>
          <input
            readOnly
            className={summaryInputClass}
            value={MOCK_EXPENSE_SUMMARY.estimated}
            aria-label="งบประมาณการ"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            บาท
          </span>
        </div>
        <div className={summaryGridRow}>
          <span className="min-w-0 whitespace-nowrap text-right">ค่าใช้จ่ายจริง</span>
          <input
            readOnly
            className={summaryInputClass}
            value={MOCK_EXPENSE_SUMMARY.actual}
            aria-label="ค่าใช้จ่ายจริง"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            บาท
          </span>
        </div>
        <div className={summaryGridRow}>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-3">
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={MOCK_EXPENSE_SUMMARY.isProfit}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="กำไร"
              />
              กำไร
            </label>
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={MOCK_EXPENSE_SUMMARY.isLoss}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="ขาดทุน"
              />
              ขาดทุน
            </label>
          </div>
          <input
            readOnly
            className={summaryInputClass}
            value={MOCK_EXPENSE_SUMMARY.profitLossAmount}
            aria-label="กำไรขาดทุน จำนวนเงิน"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            บาท
          </span>
        </div>
        <div className={summaryGridRow}>
          <span className="min-w-0 whitespace-nowrap text-right">คิดเป็น</span>
          <input
            readOnly
            className={summaryInputClass}
            value={MOCK_EXPENSE_SUMMARY.percent}
            aria-label="คิดเป็นเปอร์เซ็นต์"
          />
          <span className="min-w-0 whitespace-nowrap text-left text-gray-700 dark:text-gray-300">
            %
          </span>
        </div>
        <div className={summaryGridRow}>
          <span className="min-w-0 font-medium whitespace-nowrap text-right">
            สรุป KPI โครงการ
          </span>
          <div className="col-span-2 flex flex-wrap items-center justify-start gap-4">
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={MOCK_EXPENSE_SUMMARY.kpiPass}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="KPI ผ่าน"
              />
              ผ่าน
            </label>
            <label className="flex cursor-default items-center gap-1.5">
              <input
                type="checkbox"
                checked={!MOCK_EXPENSE_SUMMARY.kpiPass}
                disabled
                className="rounded border-gray-400 disabled:opacity-100"
                aria-label="KPI ไม่ผ่าน"
              />
              ไม่ผ่าน
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function monthlyIncomeByWorker() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [serviceReqId, setServiceReqId] = useState<string>("");
  const [selectedTicket, setSelectedTicket] =
    useState<SingleValue<TicketSelectOption>>(null);
  /** แสดงใน «รายละเอียด» เฉพาะหลังกดค้นหาสำเร็จ (ไม่อัปเดตแค่เปลี่ยน dropdown) */
  const [detailsTicket, setDetailsTicket] =
    useState<TicketSelectOption | null>(null);
  const [isExpensePdfOpen, setIsExpensePdfOpen] = useState(false);
  /** react-select เรนเดอร์ aria-activedescendant ไม่ตรง SSR/client — โหลดหลัง mount */
  const [asyncSelectMounted, setAsyncSelectMounted] = useState(false);
  useEffect(() => {
    setAsyncSelectMounted(true);
  }, []);

  const handleOpenPrintModal = () => {
    if (!detailsTicket || !data) {
      Swal.fire("แจ้งเตือน", "กรุณาค้นหาข้อมูลก่อนส่งออก PDF", "warning");
      return;
    }
    setIsExpensePdfOpen(true);
  };

  const fetchData = async () => {
    if (!serviceReqId || !selectedTicket) {
      Swal.fire({
        title: "แจ้งเตือน",
        text: "กรุณาเลือกเลขที่แจ้งซ่อม",
        icon: "warning",
        confirmButtonText: "ตกลง",
      });
      return;
    }
    const ticketSnapshot = selectedTicket;
    try {
      setLoading(true);
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/statistic/yealy-income-by-worker?project=${encodeURIComponent(serviceReqId)}`,
        "GET",
      );
      if (res) {
        setData(res);
        setDetailsTicket(ticketSnapshot);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetForm = () => {
    setServiceReqId("");
    setSelectedTicket(null);
    setDetailsTicket(null);
    setData(null);
  };

  const loadTicketOptions = (
    inputValue: string,
    callback: (options: TicketSelectOption[]) => void,
  ) => {
    callApi<any>(`${API_BASE_URL}/v1/select/serviceReq-daily-work`, "POST", {
      search: inputValue,
      length: "-1",
    })
      .then((res) => {
        const list = Array.isArray(res) ? res : [];
        const options: TicketSelectOption[] = list.map((item: any) => ({
          ...item,
          value: item.serviceReq_id,
          label: `${item.ticket_no} | ${item.problem_detail ?? ""}`,
        }));
        callback(options);
      })
      .catch(() => callback([]));
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ)"
        pageName={["รายงานงานซ่อมอาคารและก่อสร้าง", "รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ)"]}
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
            <div className="grid grid-cols-1 gap-4 md:max-w-2xl">
              <div>
                <Label>เลขที่แจ้งซ่อม</Label>
                {asyncSelectMounted ? (
                  <AsyncSelect<TicketSelectOption, false>
                    cacheOptions
                    defaultOptions
                    loadOptions={loadTicketOptions}
                    onChange={(option) => {
                      setServiceReqId(option?.value ?? "");
                      setSelectedTicket(option);
                      setDetailsTicket(null);
                      setData(null);
                    }}
                    value={selectedTicket}
                    placeholder="เลือกหรือค้นหาเลขที่แจ้งซ่อม"
                    isClearable
                  styles={customStyles}
                    menuPortalTarget={document.body}
                  />
                ) : (
                  <div
                    className="h-[44px] w-full rounded-md border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900"
                    aria-hidden
                  />
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4">
              <button
                type="submit"
                disabled={loading || !selectedTicket}
                className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-6 py-2 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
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
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-xl font-semibold">
              รายงานค่าวัสดุและค่าแรงตามค่าใช้จ่ายจริง (แยกตามโครงการ) ประจำเดือน
            </h2>
              <button
              type="button"
                onClick={handleOpenPrintModal}
              disabled={loading || !detailsTicket || !data}
              className="rounded bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                Download PDF
              </button>
          </div>

          {detailsTicket && (
            <div className="my-2 overflow-x-auto rounded-lg border px-2 py-2 shadow-sm">
              <h2 className="text-xl font-bold">รายละเอียด</h2>
              <p>
                <span className="font-semibold">โครงการ :</span>{" "}
                {detailsTicket.ticket_no?.trim() || "-"} |{" "}
                {detailsTicket.problem_detail?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">อุปกรณ์ :</span>{" "}
                {detailsTicket.EquipID?.trim() || "-"} |{" "}
                {detailsTicket.EquipDescription?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">สถานที่ :</span>{" "}
                {detailsTicket.EquipLocation?.trim() ||
                  detailsTicket.equip_location?.trim() ||
                  detailsTicket.fullAddress?.trim() ||
                  "-"}
              </p>
              <p>
                <span className="font-semibold">พนักงานบริหารโครงการ :</span>{" "}
                {detailsTicket.engineerName?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">ผู้ควบคุมงาน :</span>{" "}
                {detailsTicket.foremanName?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">หัวหน้าช่าง :</span>{" "}
                {detailsTicket.head_technician?.trim() || "-"}
              </p>
              <p>
                <span className="font-semibold">ผู้รับเหมา :</span> -
              </p>
              <p>
                <span className="font-semibold">บริษัท :</span>{" "}
                {detailsTicket.supplier_name?.trim() ||
                  detailsTicket.supplierName?.trim() ||
                  detailsTicket.company_name?.trim() ||
                  "-"}
              </p>
            </div>
          )}

          <EstimatedVsActualTableMock hasData={!!data} loading={loading} />
          {detailsTicket && <ProjectExpenseSummaryBox />}
        </div>
      </div>

      <ExpensesByProjectPrintModal
        isOpen={isExpensePdfOpen}
        onClose={() => setIsExpensePdfOpen(false)}
        yearBe={
          data?.year
            ? parseInt(String(data.year), 10) + 543
            : new Date().getFullYear() + 543
        }
        ticket={detailsTicket}
        rows={MOCK_ESTIMATED_VS_ACTUAL}
        totals={MOCK_TOTALS}
        expenseSummary={MOCK_EXPENSE_SUMMARY}
      />
    </div>
  );
}
