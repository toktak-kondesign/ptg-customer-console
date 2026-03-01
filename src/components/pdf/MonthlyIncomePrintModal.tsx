"use client";
import * as React from "react";
import { useState, useRef } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import dayjs from "dayjs";

interface IncomeData {
  project_headers: string[];
  employees: Employee[];
  company_name: string;
  month_label: string;
  year_be: number;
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

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: IncomeData | null;
}

// --- VIEW COMPONENT (ส่วนที่แสดงใน Modal และ PDF) ---
const MonthlyIncomeDetailView = ({
  data,
  isPrintMode = false,
}: {
  data: IncomeData;
  isPrintMode?: boolean;
}) => {
  const tableBorderClass = "border border-[#9ca3af]";
  const tableHeaderBg = "bg-[#E5E7EB]";

  return (
    <div
      className={`font-sarabun w-full bg-white text-black ${isPrintMode ? "p-2" : "p-4"}`}
    >
      <div
        className={`bg-white ${!isPrintMode ? "rounded-lg border p-6 shadow" : ""}`}
      >
        {/* Header รายงาน */}
        <div className="print-break-avoid mb-6 text-center">
          <h2 className="text-xl font-bold">รายได้พนักงานจ้างเหมา</h2>
          <p className="text-md">บริษัท: {data.company_name}</p>
          <p className="text-md">
            ประจำเดือน: {data.month_label} {data.year_be}
          </p>
        </div>

        {/* Table */}
        <div className="print-break-avoid overflow-x-auto">
          <table
            className={`w-full border-collapse ${tableBorderClass} text-[10px]`}
          >
            <thead className={tableHeaderBg}>
              <tr>
                <th className={`${tableBorderClass} px-1 py-2 text-center`}>
                  ลำดับ
                </th>
                <th
                  className={`${tableBorderClass} px-2 py-2 text-center whitespace-nowrap`}
                >
                  รายชื่อพนักงาน
                </th>
                <th className={`${tableBorderClass} px-2 py-2 text-center`}>
                  เลขบัญชี
                </th>

                {data.project_headers.map((header, i) => (
                  <th
                    key={i}
                    className={`${tableBorderClass} min-w-[40px] px-1 py-2 text-center`}
                  >
                    {header}
                  </th>
                ))}

                <th className={`${tableBorderClass} px-2 py-2 text-center`}>
                  รวมเงิน
                </th>
                <th className={`${tableBorderClass} px-2 py-2 text-center`}>
                  ภาษี 3%
                </th>
                <th className={`${tableBorderClass} px-2 py-2 text-center`}>
                  คงเหลือ
                </th>
              </tr>
            </thead>
            <tbody>
              {data.employees.map((emp, idx) => (
                <tr
                  key={idx}
                  className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                >
                  <td className={`${tableBorderClass} py-1 text-center`}>
                    {idx + 1}
                  </td>
                  <td className={`${tableBorderClass} px-2 whitespace-nowrap`}>
                    {emp.full_name}
                  </td>
                  <td className={`${tableBorderClass} text-center`}>
                    {emp.bank_account || "-"}
                  </td>

                  {data.project_headers.map((_, i) => (
                    <td
                      key={i}
                      className={`${tableBorderClass} px-1 text-right`}
                    >
                      {(Number(emp.projects[i]) || 0).toLocaleString()}
                    </td>
                  ))}

                  <td
                    className={`${tableBorderClass} px-2 text-right font-semibold`}
                  >
                    {emp.total_gross.toLocaleString()}
                  </td>
                  <td className={`${tableBorderClass} px-2 text-right`}>
                    {emp.tax_3_percent.toLocaleString()}
                  </td>
                  <td
                    className={`${tableBorderClass} px-2 text-right font-bold`}
                  >
                    {emp.total_net.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Footer สรุปยอดเหมือนในตารางหน้าเว็บ */}
            <tfoot className="bg-gray-100 font-bold">
              <tr>
                <td
                  colSpan={3}
                  className={`${tableBorderClass} px-2 py-2 text-right`}
                >
                  รวมทั้งสิ้น
                </td>
                {data.project_headers.map((_, i) => {
                  const projectSum = data.employees.reduce(
                    (s, e) => s + (Number(e.projects[i]) || 0),
                    0,
                  );
                  return (
                    <td
                      key={i}
                      className={`${tableBorderClass} px-1 text-right`}
                    >
                      {projectSum.toLocaleString()}
                    </td>
                  );
                })}
                <td className={`${tableBorderClass} px-2 text-right`}>
                  {data.employees
                    .reduce((s, e) => s + e.total_gross, 0)
                    .toLocaleString()}
                </td>
                <td className={`${tableBorderClass} px-2 text-right`}>
                  {data.employees
                    .reduce((s, e) => s + e.tax_3_percent, 0)
                    .toLocaleString()}
                </td>
                <td className={`${tableBorderClass} px-2 text-right`}>
                  {data.employees
                    .reduce((s, e) => s + e.total_net, 0)
                    .toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

// --- MAIN MODAL ---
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

    // รอ Render แป๊บหนึ่งเพื่อให้แน่ใจว่า Hidden Container พร้อม
    await new Promise((r) => setTimeout(r, 300));

    try {
      const element = printContentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        windowWidth: 1400, // กว้างพิเศษสำหรับ Landscape
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "landscape", // แนวนอน
      });

      const pdfWidth = 297;
      const pdfHeight = 210;
      const margin = 10;
      const imgWidth = pdfWidth - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "JPEG", margin, margin, imgWidth, imgHeight);

      pdf.save(`Monthly-Income-${data.company_name}-${data.month_label}.pdf`);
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

      {/* Hidden Container สำหรับทำ PDF (ใช้ Landscape Width 1400px) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "1400px",
          zIndex: isPdfMode ? 9999 : -9999,
          opacity: isPdfMode ? 1 : 0,
          backgroundColor: "white",
        }}
      >
        <div ref={printContentRef}>
          {data && <MonthlyIncomeDetailView data={data} isPrintMode={true} />}
        </div>
      </div>
    </>
  );
}
