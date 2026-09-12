"use client";
import * as React from "react";
import { useState, useRef } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// รวม Interface ให้เป็นชุดเดียวและตรงกับ Data จาก API
interface IncomeData {
  month: string;
  year: string;
  days_in_month: number;
  employees: any[];
  project_code: string;
  address: string;
  details: string;
}

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: IncomeData | null;
}

const MonthlyIncomeDetailView = ({
  data,
  isPrintMode = false,
}: {
  data: IncomeData;
  isPrintMode?: boolean;
}) => {
  const borderClass = "border border-gray-400";
  const overallTotals = data.employees.reduce(
    (totals, employee) => ({
      totalDays: totals.totalDays + employee.grand_total_days,
      totalCost: totals.totalCost + employee.grand_total_cost,
    }),
    { totalDays: 0, totalCost: 0 },
  );

  return (
    <div
      className={`font-sarabun w-full bg-white text-black ${isPrintMode ? "p-2" : "p-4"}`}
    >
      <div className="mb-6 text-center">
        <h2 className="text-xl font-bold">
          ค่าแรงประจำเดือน มิติคนงานเเต่ละคน
        </h2>
        <div className="mt-2 text-sm leading-relaxed">
          <p>
            โครงการ: <span className="font-semibold">{data.details}</span>
          </p>
          <p>สถานที่: {data.address}</p>
          <p>
            ประจำเดือน:{" "}
            <span className="font-semibold">
              {data.month} {data.year}
            </span>
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className={`w-full border-collapse ${borderClass} text-[10px]`}>
          <thead className="bg-gray-100">
            <tr>
              <th className={`${borderClass} w-8 px-2 py-2`}>ลำดับ</th>
              <th className={`${borderClass} min-w-[100px] px-2 py-2`}>
                รายชื่อพนักงาน
              </th>
              <th className={`${borderClass} w-20 px-2 py-2`}>
                เลขที่ใบแจ้งซ่อม
              </th>
              <th className={`${borderClass} w-12 px-2 py-2`}>ค่าแรง/วัน</th>
              {Array.from({ length: data.days_in_month }, (_, i) => (
                <th key={i} className={`${borderClass} w-5 text-center`}>
                  {i + 1}
                </th>
              ))}
              <th className={`${borderClass} w-12 px-2 py-2`}>รวม ชม.</th>
              <th className={`${borderClass} w-16 px-2 py-2`}>รวมเงิน</th>
            </tr>
          </thead>
          <tbody>
            {data.employees.map((emp, empIdx) => (
              <React.Fragment key={emp.staff_id}>
                {emp.tickets.map((ticket: any, tIdx: number) => (
                  <tr
                    key={`${emp.staff_id}-${tIdx}`}
                    className="hover:bg-gray-50"
                  >
                    {tIdx === 0 && (
                      <>
                        <td
                          className={`${borderClass} text-center`}
                          rowSpan={emp.tickets.length}
                        >
                          {empIdx + 1}
                        </td>
                        <td
                          className={`${borderClass} px-2 py-2 font-medium`}
                          rowSpan={emp.tickets.length}
                        >
                          {emp.full_name}
                        </td>
                      </>
                    )}
                    <td className={`${borderClass} text-center`}>
                      {ticket.ticket_no}
                    </td>
                    <td className={`${borderClass} px-2 py-2 text-right`}>
                      {ticket.labor_costs.toLocaleString()}
                    </td>
                    {Array.from({ length: data.days_in_month }, (_, i) => {
                      const val = ticket.days[i + 1] || 0;
                      return (
                        <td key={i} className={`${borderClass} text-center`}>
                          {val > 0 ? val : ""}
                        </td>
                      );
                    })}
                    <td
                      className={`${borderClass} px-2 py-2 text-right font-semibold`}
                    >
                      {ticket.total_days}
                    </td>
                    <td
                      className={`${borderClass} px-2 py-2 text-right font-semibold`}
                    >
                      {ticket.total_cost.toLocaleString()}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-bold">
                  <td
                    colSpan={data.days_in_month + 4}
                    className={`${borderClass} px-2 text-right uppercase`}
                  >
                    รวม
                  </td>
                  <td className={`${borderClass} px-2 py-2 text-right`}>
                    {emp.grand_total_days}
                  </td>
                  <td className={`${borderClass} px-2 py-2 text-right`}>
                    {emp.grand_total_cost.toLocaleString()}
                  </td>
                </tr>
              </React.Fragment>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-blue-100 font-bold">
              <td
                colSpan={data.days_in_month + 4}
                className={`${borderClass} px-2 py-2 text-right`}
              >
                รวมทั้งหมด
              </td>
              <td className={`${borderClass} px-2 py-2 text-right`}>
                {overallTotals.totalDays}
              </td>
              <td className={`${borderClass} px-2 py-2 text-right`}>
                {overallTotals.totalCost.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default function MonthlyIncomePrintModal({
  isOpen,
  onClose,
  data,
}: PrintModalProps) {
  const printContentRef = useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isPdfMode, setIsPdfMode] = useState(false);

  const handleDownloadPdf = async () => {
    if (!printContentRef.current || !data) return;
    setIsLoadingPdf(true);
    setIsPdfMode(true);

    await new Promise((r) => setTimeout(r, 400)); // รอ render

    try {
      const element = printContentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: 1450, // ปรับให้พอดีกับแนวนอน
      });

      const imgData = canvas.toDataURL("image/jpeg", 1.0);
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "landscape",
      });

      const imgWidth = 277; // 297mm - 20mm margin
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "JPEG", 10, 10, imgWidth, imgHeight);
      pdf.save(
        `ค่าแรงประจำเดือน_มิติคนงานเเต่ละคน_${data.project_code || ""}_${data.month}.pdf`,
      );
    } catch (error) {
      console.error("PDF Error:", error);
    } finally {
      setIsLoadingPdf(false);
      setIsPdfMode(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        className="max-w-[1300px]"
        showCloseButton={false}
      >
        <div className="flex h-[90vh] flex-col">
          <div className="flex justify-center gap-4 border-b p-4">
            <button
              className="rounded bg-blue-600 px-6 py-2 text-white shadow"
              onClick={handleDownloadPdf}
              disabled={isLoadingPdf}
            >
              {isLoadingPdf ? "กำลังสร้าง PDF..." : "Print"}
            </button>
            <button className="rounded bg-gray-200 px-6 py-2" onClick={onClose}>
              ปิด
            </button>
          </div>

          <div className="flex-1 overflow-auto bg-gray-100 p-4">
            {data && (
              <MonthlyIncomeDetailView data={data} isPrintMode={false} />
            )}
          </div>
        </div>
      </Modal>

      <div style={{ position: "absolute", top: "-9999px", left: "-9999px" }}>
        <div ref={printContentRef} style={{ width: "1400px" }}>
          {data && <MonthlyIncomeDetailView data={data} isPrintMode={true} />}
        </div>
      </div>
    </>
  );
}
