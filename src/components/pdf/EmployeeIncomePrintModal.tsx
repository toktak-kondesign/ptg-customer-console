"use client";
import * as React from "react";
import { useState, useRef } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// Interface ให้ตรงกับข้อมูลที่ส่งมาจากหน้าหลัก
interface Employee {
  staff_id: number;
  full_name: string;
  labor_costs: number;
  working_hours: { [key: string]: number };
  total_days: number;
  total_working_hours: number;
  total_cost: number;
}

interface IncomeData {
  month: string; // ชื่อเดือนภาษาไทย
  year: string; // ปี พ.ศ.
  days_in_month: number;
  employees: Employee[];
  ticket_no: string;
  address: string;
  details: string; // problem_detail
}

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: IncomeData | null;
}

const EmployeeIncomeDetailView = ({
  data,
  isPrintMode = false,
}: {
  data: IncomeData;
  isPrintMode?: boolean;
}) => {
  const borderClass = "border border-gray-400";

  // คำนวณยอดรวมสุทธิท้ายตาราง
  const totalAllHours = data.employees.reduce(
    (sum, emp) => sum + emp.total_cost,
    0,
  );

  return (
    <div
      className={`font-sarabun w-full bg-white text-black ${isPrintMode ? "p-4" : "p-6"}`}
    >
      {/* Header ส่วนบนเหมือน Excel */}
      <div className="mb-4">
        <h2 className="text-xl font-bold">รายงาน: รายได้พนักงาน</h2>
        <div className="text-sm">
          <p>
            โครงการ: <span className="font-semibold">{data.details}</span> |
            เลขที่แจ้งซ่อม: {data.ticket_no}
          </p>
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
              <th className={`${borderClass} w-8 px-2 py-2 text-center`}>
                ลำดับ
              </th>
              <th
                className={`${borderClass} min-w-[120px] px-2 py-2 text-left`}
              >
                รายชื่อพนักงาน
              </th>
              <th className={`${borderClass} w-16 px-2 py-2 text-center`}>
                ค่าแรง/วัน
              </th>

              {/* วันที่ 1 - N */}
              {Array.from({ length: data.days_in_month }, (_, i) => (
                <th
                  key={i}
                  className={`${borderClass} w-6 px-2 py-2 text-center`}
                >
                  {i + 1}
                </th>
              ))}

              <th className={`${borderClass} w-14 px-2 py-2 text-center`}>
                รวม ชม.
              </th>
              <th className={`${borderClass} w-20 px-2 py-2 text-center`}>
                รวมเงิน
              </th>
            </tr>
          </thead>
          <tbody>
            {data.employees.map((emp, idx) => (
              <tr key={emp.staff_id} className="hover:bg-gray-50">
                <td className={`${borderClass} px-2 py-2 text-center`}>
                  {idx + 1}
                </td>
                <td className={`${borderClass} px-2 py-2`}>{emp.full_name}</td>
                <td className={`${borderClass} px-2 py-2 text-center`}>
                  {emp.labor_costs.toLocaleString()}
                </td>

                {/* ข้อมูลรายวัน */}
                {Array.from({ length: data.days_in_month }, (_, i) => {
                  const dayKey = (i + 1).toString();
                  const hours = emp.working_hours[dayKey] || 0;
                  return (
                    <td
                      key={i}
                      className={`${borderClass} px-2 py-2 text-center`}
                    >
                      {hours > 0 ? hours : "-"}
                    </td>
                  );
                })}

                <td
                  className={`${borderClass} px-2 py-2 text-center font-semibold`}
                >
                  {emp.total_working_hours.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td
                  className={`${borderClass} px-2 py-2 text-right font-semibold`}
                >
                  {emp.total_cost.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
          {/* Footer ส่วนสรุปเหมือน Excel */}
          <tfoot className="bg-gray-50 font-bold">
            <tr>
              <td
                colSpan={data.days_in_month + 4}
                className={`${borderClass} px-2 py-2 text-right`}
              >
                รวมเป็นเงินทั้งสิ้น
              </td>
              <td className={`${borderClass} px-2 py-2 text-right`}>
                {totalAllHours.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default function EmployeeIncomePrintModal({
  isOpen,
  onClose,
  data,
}: PrintModalProps) {
  const printContentRef = useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!printContentRef.current || !data) return;
    setIsLoadingPdf(true);

    try {
      const element = printContentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: 1400, // กว้างพอสำหรับแนวนอน
      });

      const imgData = canvas.toDataURL("image/jpeg", 1.0);
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "landscape",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = pageWidth - 20; // margin 10mm left/right
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "JPEG", 10, 10, imgWidth, imgHeight);
      pdf.save(`รายได้พนักงาน_${data.details}_${data.month}_${data.year}.pdf`);
    } catch (error) {
      console.error("PDF Error:", error);
    } finally {
      setIsLoadingPdf(false);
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
              <div className="mx-auto w-fit shadow-lg">
                <EmployeeIncomeDetailView data={data} isPrintMode={false} />
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Hidden Div สำหรับ Render เพื่อทำ PDF */}
      <div style={{ position: "absolute", top: "-9999px", left: "-9999px" }}>
        <div ref={printContentRef} style={{ width: "1350px" }}>
          {data && <EmployeeIncomeDetailView data={data} isPrintMode={true} />}
        </div>
      </div>
    </>
  );
}
