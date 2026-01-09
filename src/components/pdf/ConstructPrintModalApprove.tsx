"use client";

import * as React from "react";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface UnderlineFieldProps {
  label: string;
  value?: string;
  afterLabel?: string;
  width?: string;
  align?: "left" | "center" | "right";
  stacked?: boolean; // label อยู่บรรทัดบน, เส้นประอยู่บรรทัดล่าง (ใช้กับ label ยาวๆ)
}

const UnderlineField: React.FC<UnderlineFieldProps> = ({
  label,
  value,
  afterLabel,
  width = "100%",
  align = "left",
  stacked = false,
}) => (
  stacked ? (
    <div style={{ width }}>
      {label && <div style={{ marginBottom: 2 }}>{label}</div>}
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span
          style={{
            flex: 1,
            minHeight: 26,
            lineHeight: "24px",
            padding: "0 4px 4px",
            borderBottom: "2px dotted #333",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
            display: "inline-block",
            textAlign: align,
          }}
        >
          {value || " "}
        </span>
        {afterLabel && (
          <span style={{ flex: "none", whiteSpace: "nowrap", marginLeft: 8 }}>
            {afterLabel}
          </span>
        )}
      </div>
    </div>
  ) : (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        width,
        justifyContent:
          align === "center"
            ? "center"
            : align === "right"
            ? "flex-end"
            : "flex-start",
        gap: 8,
      }}
    >
      {label && <span style={{ whiteSpace: "nowrap" }}>{label}</span>}
      <span
        style={{
          flex: 1,
          minHeight: 30,
          lineHeight: "24px",
          padding: "0 4px 4px",
          borderBottom: "2px dotted #333",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          display: "inline-block",
          textAlign: align,
        }}
      >
        {value || " "}
      </span>
      {afterLabel && (
        <span style={{ flex: "none", whiteSpace: "nowrap", marginLeft: 8 }}>
          {afterLabel}
        </span>
      )}
    </div>
  )
);

const CheckboxLine: React.FC<{ label: string }> = ({ label }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <div
      style={{
        width: 14,
        height: 14,
        border: "1px solid #333",
        display: "inline-block",
      }}
    />
    <span>{label}</span>
  </div>
);

type BoqMockRow = {
  kind: "group" | "sub";
  no: string;
  item: string;
  qty: string;
  unit: string;
  matUnitPrice: string;
  matTotal: string;
  laborUnitPrice: string;
  laborTotal: string;
  grandTotal: string;
};

const BoqMockTable: React.FC = () => {
  const rows: BoqMockRow[] = [
    {
      kind: "group",
      no: "1",
      item: "งานคอนกรีตผสมเสร็จ",
      qty: "100.00",
      unit: "คิว",
      matUnitPrice: "1,375.00",
      matTotal: "137,500.00",
      laborUnitPrice: "80.00",
      laborTotal: "8,000.00",
      grandTotal: "145,500.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- วายเมท 3.8มม.",
      qty: "50.00",
      unit: "ตร.ม",
      matUnitPrice: "2,750.00",
      matTotal: "137,500.00",
      laborUnitPrice: "-",
      laborTotal: "-",
      grandTotal: "137,500.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- ค่าแรงเทคอนกรีต",
      qty: "100.00",
      unit: "ตร.ม",
      matUnitPrice: "-",
      matTotal: "-",
      laborUnitPrice: "80.00",
      laborTotal: "8,000.00",
      grandTotal: "8,000.00",
    },
    {
      kind: "group",
      no: "2",
      item: "งานก่อผนังอิฐมวลเบา 7cm.",
      qty: "120.00",
      unit: "ตร.ม",
      matUnitPrice: "246.67",
      matTotal: "29,600.00",
      laborUnitPrice: "90.00",
      laborTotal: "10,800.00",
      grandTotal: "40,400.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- ปูนกาวมวลเบา",
      qty: "200.00",
      unit: "ถุง",
      matUnitPrice: "148.00",
      matTotal: "29,600.00",
      laborUnitPrice: "-",
      laborTotal: "-",
      grandTotal: "29,600.00",
    },
    {
      kind: "sub",
      no: "",
      item: "- ค่าแรงก่อผนัง",
      qty: "120.00",
      unit: "ตร.ม",
      matUnitPrice: "-",
      matTotal: "-",
      laborUnitPrice: "90.00",
      laborTotal: "10,800.00",
      grandTotal: "10,800.00",
    },
  ];

  const toNumber = (v: string) => {
    const cleaned = String(v ?? "")
      .replace(/,/g, "")
      .replace(/[^\d.-]/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  const formatMoney = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const sumMatTotal = rows
    .filter((r) => r.kind === "group")
    .reduce((acc, r) => acc + toNumber(r.matTotal), 0);

  const sumLaborTotal = rows
    .filter((r) => r.kind === "group")
    .reduce((acc, r) => acc + toNumber(r.laborTotal), 0);

  // รวมรวมทั้งสิ้น = รวมค่าวัสดุ + รวมค่าแรง
  const sumGrandTotal = sumMatTotal + sumLaborTotal;

  return (
    <div style={{ marginTop: 10 }}>
      {/* BOQ table */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 12,
          tableLayout: "fixed",
        }}
      >
        <thead>
          <tr>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "5%", padding: 6 }}>
              No.
            </th>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "30%", padding: 6 }}>
              รายการ
            </th>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "8%", padding: 6 }}>
              ปริมาณ
            </th>
            <th rowSpan={3} style={{ border: "1px solid #333", width: "7%", padding: 6 }}>
              หน่วย
            </th>
            <th
              colSpan={4}
              style={{
                border: "1px solid #333",
                background: "#84cc16",
                padding: 6,
                textAlign: "center",
              }}
            >
              A.ประมาณการชุดค่าโครงการ รายการเสนออนุมัติ
            </th>
            <th
              rowSpan={3}
              style={{
                border: "1px solid #333",
                background: "#84cc16",
                width: "14%",
                padding: 6,
                textAlign: "center",
              }}
            >
              รวมรวมทั้งสิ้น
            </th>
          </tr>
          <tr>
            <th colSpan={2} style={{ border: "1px solid #333", background: "#a3e635", padding: 6 }}>
              ค่าวัสดุ
            </th>
            <th colSpan={2} style={{ border: "1px solid #333", background: "#a3e635", padding: 6 }}>
              ราคาแรงงาน
            </th>
          </tr>
          <tr>
            <th style={{ border: "1px solid #333", padding: 6 }}>ราคา/หน่วย</th>
            <th style={{ border: "1px solid #333", padding: 6 }}>รวมค่าวัสดุ</th>
            <th style={{ border: "1px solid #333", padding: 6 }}>ราคา/หน่วย</th>
            <th style={{ border: "1px solid #333", padding: 6 }}>รวมค่าแรง</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => {
            const isGroup = r.kind === "group";
            const rowBg = isGroup ? "#e5e7eb" : "#ffffff";
            const totalBg = isGroup ? "#84cc16" : "#dcfce7";
            const itemStyle: React.CSSProperties = isGroup
              ? { fontWeight: "bold" }
              : { color: "#4b5563" };

            return (
              <tr key={`${r.no}-${idx}`} style={{ background: rowBg }}>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "center",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.no}
                </td>
                <td style={{ border: "1px solid #333", padding: 6, ...itemStyle }}>
                  {r.item}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.qty}
                </td>
                <td style={{ border: "1px solid #333", padding: 6, textAlign: "center" }}>
                  {r.unit}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.matUnitPrice}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.matTotal}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.laborUnitPrice}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    fontWeight: isGroup ? "bold" : "normal",
                  }}
                >
                  {r.laborTotal}
                </td>
                <td
                  style={{
                    border: "1px solid #333",
                    padding: 6,
                    textAlign: "right",
                    background: totalBg,
                    fontWeight: "bold",
                  }}
                >
                  {r.grandTotal}
                </td>
              </tr>
            );
          })}
          <tr>
            <td
              colSpan={4}
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#111",
                color: "#fff",
                textAlign: "center",
                fontWeight: "bold",
              }}
            >
              รวม
            </td>
            {/* สรุปค่าวัสดุ/ค่าแรง (ตามช่องที่วงไว้) */}
            <td style={{ border: "1px solid #333", padding: 6, background: "#111" }} />
            <td
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#111",
                color: "#fff",
                textAlign: "right",
                fontWeight: "bold",
              }}
            >
              {formatMoney(sumMatTotal)}
            </td>
            <td style={{ border: "1px solid #333", padding: 6, background: "#111" }} />
            <td
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#111",
                color: "#fff",
                textAlign: "right",
                fontWeight: "bold",
              }}
            >
              {formatMoney(sumLaborTotal)}
            </td>
            <td
              style={{
                border: "1px solid #333",
                padding: 6,
                background: "#84cc16",
                fontWeight: "bold",
                textAlign: "right",
              }}
            >
              {formatMoney(sumGrandTotal)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any;
}

export default function ConstructPrintModalApprove({
  isOpen,
  onClose,
  data = {},
}: PrintModalProps) {
  const pageRef = React.useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);
  const { section1 } = data;

  const handleDownloadPdf = async () => {
    if (!pageRef.current) return;

    setIsLoadingPdf(true);
    try {
      const canvas = await html2canvas(pageRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // เปิดเป็นตัวอย่างไฟล์ในแท็บใหม่ แทนการดาวน์โหลดทันที
      const blobUrl = pdf.output("bloburl");
      window.open(blobUrl, "_blank");
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-[1200px] p-2 lg:p-4"
      showCloseButton={false}
      disableBackdropClose={true}
      disableEscClose={true}
    >
      <div
        className="modal-body"
        style={{ overflowY: "auto", maxHeight: "80vh" }}
      >
        {/* ปุ่ม Print และ ปิด */}
        <div
          style={{
            marginInline: "35px",
            marginTop: 20,
            textAlign: "center",
            display: "flex",
            justifyContent: "center",
            gap: 12,
          }}
        >
          <button
            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={handleDownloadPdf}
            disabled={isLoadingPdf}
          >
            {isLoadingPdf ? "Generating PDF..." : "Print"}
          </button>

          <button
            className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-400 disabled:bg-gray-200 disabled:cursor-not-allowed"
            onClick={onClose}
            disabled={isLoadingPdf}
          >
            ปิด
          </button>
        </div>

        {/* เนื้อหาเอกสาร - แสดงแค่ส่วนบน */}
        <div
          id="print-content"
          ref={pageRef}
          style={{
            background: "#fff",
            color: "#000",
            paddingBlock: 60,
            paddingInline: 40,
            fontFamily: "TH SarabunPSK, Arial, sans-serif",
            fontSize: 16,
            border: "none",
            boxShadow: "none",
            minHeight: "400px",
          }}
        >
          {/* ส่วนบน - Header */}
          <div
            style={{
              position: "relative",
              minHeight: 50,
              marginBottom: 8,
              border: "none",
              boxShadow: "none",
            }}
          >
            {/* โลโก้ซ้ายบน */}
            <img
              src={section1?.logoUrl || "/images/logo/logo.png"}
              alt="logo"
              style={{
                height: 48,
                width: "auto",
                position: "absolute",
                left: 0,
                top: 0,
                border: "none",
                boxShadow: "none",
              }}
            />
            {/* หัวข้อตรงกลาง */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "30%",
                transform: "translateX(-50%)",
                textAlign: "center",
                fontWeight: "bold",
                fontSize: "20px",
                color: "#000",
              }}
            >
              ใบบันทึกการอนุมัติโครงการ(BOQ)
            </div>
          </div>

          {/* ส่วนที่ 1 : ข้อมูลโครงการ + วันที่ (ไม่มีเส้นคั่น/กรอบ) */}
          <div style={{ marginBottom: 10 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "baseline",
                marginBottom: 6,
              }}
            >
              <div style={{ width: 260 }}>
                <UnderlineField label="วันที่" value="" />
              </div>
            </div>

            <div style={{ fontWeight: "bold", marginBottom: 6 }}>
              ส่วนที่ 1 : ข้อมูลโครงการ
            </div>

            {/* ข้อมูลโครงการ */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {/* แถวที่ 1: เลขที่ใบแจ้งซ่อม | บริษัท */}
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ width: "30%" , marginTop: 6 }}>
                  <UnderlineField
                    label="เลขที่ใบแจ้งซ่อม"
                    value={section1?.ticket_no || ""}
                  />
                </div>
                <div style={{ width: "70%" , marginTop: 6 }}>
                  <UnderlineField label="บริษัท" value={section1?.company_name || ""} />
                </div>
              </div>

              {/* แถวที่ 2: ชื่อโครงการ | สถานที่ */}
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ width: "60%" , marginTop: 6 }}>
                  <UnderlineField label="ชื่อโครงการ" value={section1?.project_name || ""} />
                </div>
                <div style={{ width: "40%" , marginTop: 6 }}>
                  <UnderlineField label="สถานที่" value={section1?.location || ""} />
                </div>
              </div>

              {/* แถวที่ 3: งบประมาณ | ผู้ดำเนินการ */}
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ width: "60%" , marginTop: 6 }}>
                  <UnderlineField
                    label="งบประมาณ"
                    value={
                      section1?.budget
                        ? `${Number(section1.budget).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : ""
                    }
                    afterLabel="บาท"
                  />
                </div>
                <div style={{ width: "40%" , marginTop: 6 }}>
                  <UnderlineField label="ผู้ดำเนินการ" value={section1?.operator || ""} />
                </div>
              </div>

              {/* แถวที่ 4: ประมาณการระยะเวลาทำงาน (จำนวนวัน) | วันเริ่มต้น | วันสิ้นสุด */}
              <div style={{ display: "flex", gap: 6 }}>
                <div style={{ width: "30%", marginTop: 6 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span style={{ whiteSpace: "nowrap" }}>ประมาณการระยะเวลาทำงาน (จำนวนวัน)</span>
                  </div>
                </div>
                <div style={{ width: "25%", marginTop: 6  }}>
                  <UnderlineField label="วันเริ่มต้น" value={section1?.start_date || ""} />
                </div>
                <div style={{ width: "35%" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <UnderlineField label="วันสิ้นสุด" value={section1?.end_date || ""} />
                    </div>
                    <div style={{ width: 80, marginTop: 6  }}>
                      <UnderlineField
                        label=""
                        value={section1?.estimated_days || ""}
                        align="center"
                      />
                    </div>
                    <span style={{ whiteSpace: "nowrap", marginLeft: 8 }}>วัน</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ส่วนที่ 2 : เอกสารชุดบันทึกงานก่อสร้าง */}
          <div style={{ marginTop: 6, marginBottom: 8 }}>
            <div style={{ fontWeight: "bold", marginBottom: 6 }}>
              ส่วนที่ 2 : เอกสารชุดบันทึกงานก่อสร้าง
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <CheckboxLine label="แบบบันทึกการอนุมัติโครงการและราคาต่อหน่วย(BOQ)" />
              <CheckboxLine label="สำเนาสัญญาจ้าง" />
              <CheckboxLine label="แผนการดำเนินงาน" />

              <CheckboxLine label="แบบแปลนก่อสร้าง" />

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 14, height: 14, border: "1px solid #333" }} />
                <div style={{ width: 520, marginTop: 6 }}>
                  <UnderlineField label="อื่นๆระบุ" />
                </div>
              </div>
            </div>
          </div>

          {/* ส่วนที่ 3 : การขออนุมัติงาน */}
          <div style={{ marginTop: 6, marginBottom: 8 }}>
            <div style={{ fontWeight: "bold", marginBottom: 6 }}>
              ส่วนที่ 3 : การขออนุมัติงาน
            </div>
            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ width: "55%", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                  <span style={{ width: 18 }}>1)</span>
                  <div style={{ flex: 1 }}>
                    <UnderlineField label="ผู้ควบคุมงาน :" value="" />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                  <span style={{ width: 18 }}>2)</span>
                  <div style={{ flex: 1 }}>
                    <UnderlineField label="ผู้รับเหมาช่วง :" value="" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ส่วนที่ 4 : รายการค่าใช้จ่าย */}
          <div style={{ marginTop: 6 }}>
            <div style={{ fontWeight: "bold", marginBottom: 6 }}>
              ส่วนที่ 4 : รายการค่าใช้จ่าย
            </div>
            <div style={{ fontSize: 13, lineHeight: "18px" }}>
              <div
                style={{
                  fontWeight: "bold",
                  marginBottom: 6,
                  display: "inline-block",
                  textDecorationLine: "underline",
                  textDecorationStyle: "double",
                  textUnderlineOffset: 2,
                }}
              >
                นิยาม
              </div>
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontWeight: "bold", textDecoration: "underline" }}>
                  ค่าจ้างเหมา
                </span>{" "}
                คือ ผู้รับจ้างเหมาทั้งค่าวัสดุและค่าแรงตลอดจนจัดหาอุปกรณ์เครื่องมือ/เครื่องจักรทั้งหมดที่ใช้ในการก่อสร้างทั้งหมด
              </div>
              <div>
                <span style={{ fontWeight: "bold", textDecoration: "underline" }}>
                  ค่าแรง
                </span>{" "}
                คือ ผู้รับจ้างเหมาจัดหาแต่ค่าแรงเท่านั้น
              </div>
            </div>
          </div>

          {/* ตาราง BOQ */}
          <BoqMockTable />

          {/* ส่วนลงนาม/อนุมัติ (ต่อจากตาราง) */}
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", width: "100%", border: "1px solid #333", height: 170 }}>
              {/* ซ้าย: ผู้อนุมัติ */}
              <div
                style={{
                  width: "50%",
                  borderRight: "1px solid #333",
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div style={{ textAlign: "center", fontWeight: "bold", marginTop: 6 }}>
                  ผู้อนุมัติ
                </div>

                <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <div style={{ width: 280 }}>
                      <UnderlineField label="" value="" align="center" />
                    </div>
                  </div>
                  <div style={{ textAlign: "center", marginTop: 6 }}>(.................................)</div>
                </div>

                <div style={{ display: "flex", justifyContent: "center" }}>
                  <div style={{ width: 280 }}>
                    <UnderlineField label="วันที่อนุมัติ" value="" />
                  </div>
                </div>
              </div>

              {/* ขวา: ลงชื่อ 2 ช่อง */}
              <div style={{ width: "50%", display: "flex", flexDirection: "column" }}>
                <div style={{ flex: 1, borderBottom: "1px solid #333", padding: 12 }}>
                  <UnderlineField label="ลงชื่อ" value="" afterLabel="พนักงานบริหารโครงการ" />
                </div>
                <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                  <UnderlineField label="ลงชื่อ" value="" afterLabel="ผจก.ฝ่ายอำนวยการ" />
                  <div style={{ textAlign: "center" }}>(.................................)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

