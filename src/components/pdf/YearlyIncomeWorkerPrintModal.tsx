"use client";
import * as React from "react";
import { useState, useRef } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import Swal from "sweetalert2";

interface YearlyIncomeData {
  year: string;
  months: string[];
  employees: any[];
  summary: any;
  company_name?: string;
  project_code?: string;
  address?: string;
}

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: YearlyIncomeData | null;
}

const YearlyIncomeDetailView = ({
  data,
  isPrintMode = false,
}: {
  data: YearlyIncomeData;
  isPrintMode?: boolean;
}) => {
  const borderClass = "border border-gray-400";

  return (
    <div
      className={`font-sarabun w-full bg-white text-black ${isPrintMode ? "p-2" : "p-4"}`}
    >
      {/* Header ส่วนหัวรายงาน */}
      <div className="mb-6 text-center">
        <h2 className="text-xl font-bold underline">
          สรุปค่าแรงประจำปี {parseInt(data.year) + 543}
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className={`w-full border-collapse ${borderClass} text-[9px]`}>
          <thead className="bg-gray-100">
            {/* ชั้นที่ 1 */}
            <tr>
              <th
                className={`${borderClass} px-2 py-2 text-center`}
                rowSpan={3}
              >
                ลำดับ
              </th>
              <th
                className={`${borderClass} min-w-[120px] px-2 py-2 text-center`}
                rowSpan={3}
              >
                รายชื่อพนักงาน
              </th>
              <th
                className={`${borderClass} px-2 py-2 text-center`}
                colSpan={24}
              >
                ค่าแรงที่ได้รับ / เดือน
              </th>
              <th
                className={`${borderClass} px-2 py-2 text-center`}
                rowSpan={3}
              >
                รวมแรง
              </th>
              <th
                className={`${borderClass} px-2 py-2 text-center`}
                rowSpan={3}
              >
                รวมเงิน
              </th>
            </tr>
            {/* ชั้นที่ 2: ชื่อเดือน */}
            <tr>
              {data.months.map((month, idx) => (
                <th
                  key={idx}
                  className={`${borderClass} px-2 py-2 text-center`}
                  colSpan={2}
                >
                  {month}
                </th>
              ))}
            </tr>
            {/* ชั้นที่ 3: แรง/ค่าแรง */}
            <tr>
              {data.months.map((_, idx) => (
                <React.Fragment key={idx}>
                  <th className={`${borderClass} w-7 px-2 py-2 text-center`}>
                    แรง
                  </th>
                  <th className={`${borderClass} w-14 px-2 py-2 text-center`}>
                    ค่าแรง
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.employees.map((emp, idx) => (
              <tr key={emp.staff_id}>
                <td className={`${borderClass} px-2 py-2 text-center`}>
                  {emp.no}
                </td>
                <td className={`${borderClass} px-2 py-2 font-medium`}>
                  {emp.full_name}
                </td>
                {/* ข้อมูลรายเดือน 1-12 */}
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <React.Fragment key={m}>
                    <td className={`${borderClass} text-center`}>
                      {emp.monthly_days[m] > 0 ? emp.monthly_days[m] : "-"}
                    </td>
                    <td className={`${borderClass} px-2 py-2 text-right`}>
                      {emp.monthly_cost[m] > 0
                        ? emp.monthly_cost[m].toLocaleString()
                        : "-"}
                    </td>
                  </React.Fragment>
                ))}
                <td
                  className={`${borderClass} px-2 py-2 text-center font-bold`}
                >
                  {emp.grand_total_days}
                </td>
                <td className={`${borderClass} px-2 py-2 text-right font-bold`}>
                  {emp.grand_total_cost.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
          {/* Footer ส่วนสรุปพนักงานทุกคน */}
          <tfoot className="font-bold">
            <tr>
              <td colSpan={2} className={`${borderClass} px-2 py-2 text-right`}>
                รวม
              </td>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <React.Fragment key={m}>
                  <td className={`${borderClass} px-2 py-2 text-center`}>
                    {data.summary.monthly_days[m] || "0"}
                  </td>
                  <td className={`${borderClass} px-2 py-2 text-right`}>
                    {data.summary.monthly_cost[m].toLocaleString() || "0.00"}
                  </td>
                </React.Fragment>
              ))}
              <td className={`${borderClass} px-2 py-2 text-center`}>
                {data.summary.total_days}
              </td>
              <td className={`${borderClass} px-2 py-2 text-right`}>
                {data.summary.total_cost.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default function YearlyIncomePrintModal({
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
      pdf.save(`Report_Income_${data.project_code}_${data.month}.pdf`);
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
            {data && <YearlyIncomeDetailView data={data} isPrintMode={false} />}
          </div>
        </div>
      </Modal>

      <div style={{ position: "absolute", top: "-9999px", left: "-9999px" }}>
        <div ref={printContentRef} style={{ width: "1400px" }}>
          {data && <YearlyIncomeDetailView data={data} isPrintMode={true} />}
        </div>
      </div>
    </>
  );
}
