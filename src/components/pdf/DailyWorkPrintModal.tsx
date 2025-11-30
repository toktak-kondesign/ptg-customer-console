"use client";
import * as React from "react";
import { useState, useEffect, useCallback, useRef } from "react"; // Added useRef
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import callApi, { API_BASE_URL } from "@/services/api";
import dayjs from "dayjs";
import html2canvas from "html2canvas";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { formatDate } from "@/utils/dateUtils";

// --- INTERFACES (Kept as is) ---
export interface DailyWorkRecord {
  running_no: number;
  work_id: string;
  serviceReq_id: string;
  project_id: number;
  weather: number;
  preOperation_image: string;
  work_type: number;
  work_date: string;
  work_time: any;
  supplier_id: any;
  work_status: number;
  company_id: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: number;
  ticket_no: string;
  preOperation_image_array: string[];
  Projectinformation: Projectinformation;
  technicians: Technician[];
  workRecordsList: WorkRecordsList[];
}

export interface Projectinformation {
  running_no: number;
  project_id: string;
  project_code: string;
  project_name: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  ref_project_id: any;
}

export interface Technician {
  running_no: number;
  laborWork_id: string;
  work_id: string;
  serviceReq_id: string;
  project_id: number;
  work_date: string;
  staff_id: number;
  start_time: string;
  end_time: string;
  start_ot_time: string;
  end_ot_time: string;
  start_card_time: any;
  end_card_time: any;
  labor_costs: number;
  working_hours: number;
  labor_costs_day: number;
  create_date: string;
  create_by: any;
  update_date: string;
  update_by?: number;
  staff_name: string;
  action_name: string;
}

export interface WorkRecordsList {
  running_no: number;
  workList_id: string;
  work_id: string;
  cate_id: number;
  progress: number;
  description: string;
  afterWork_image: string;
  work_qty: number;
  units: string;
  create_date: string;
  create_by: any;
  update_date: string;
  update_by: any;
  afterWork_image_array: string[];
}

interface ProjectApiResponse {
  id: string;
  text: string;
  project_code: string;
  fullAddress: string;
  serviceReq: ServiceReq[];
}
interface ServiceReq {
  serviceReq_id: string;
  ticket_no: string;
  engineerName: string;
  foremanName: string;
}

interface SelectOption {
  id: string;
  text: string;
}

dayjs.extend(customParseFormat);

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any;
}

// Re-defining for clarity - this is for the on-screen view only, not the PDF print
interface UnderlineFieldProps {
  label: string;
  value?: string;
  last_value?: string;
  afterLabel?: string;
  width?: number | string;
  align?: "left" | "center" | "right";
  multiline?: boolean;
  maxCharsPerLine?: number;
  lineHeightPx?: number;
  minLines?: number;
  firstLineLimit?: number;
  otherLineLimit?: number;
}
// ------------------------------------

// **CRITICAL:** Use a container reference for the *entire* printable area.
export default function DailyWorkPrintModal({
  isOpen,
  onClose,
  data = {},
}: PrintModalProps) {
  // Use a single ref for the main print container
  const printContentRef = useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);
  const [isPdfMode, setIsPdfMode] = useState(false); // Controls print-specific styling

  const id = data?.work_id as string;
  const [project, setProject] = useState<ProjectApiResponse>();
  const [activeDailyWorkTab, setActiveDailyWorkTab] = useState<
    "worker" | "engineer" | "safety"
  >("worker");
  const [workCategories, setWorkCategories] = useState<SelectOption[]>([]);
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>("");
  const [weather, setWeather] = useState<any>("");
  const [dailyWorkData, setDailyWorkData] = useState<DailyWorkRecord>();
  const [allDailyWorkImages, setAllDailyWorkImages] = useState<string[]>([]);

  // --- Utility Data (Kept as is) ---
  const weatherOptions = [
    {
      value: "1",
      label: "แจ่มใส",
      bgColor: "bg-yellow-300",
      textColor: "text-gray-900",
    },
    {
      value: "2",
      label: "มีเมฆเล็กน้อย",
      bgColor: "bg-gray-400",
      textColor: "text-white",
    },
    {
      value: "3",
      label: "ฝนตกน้อย",
      bgColor: "bg-blue-400",
      textColor: "text-white",
    },
    {
      value: "4",
      label: "ฝนตกหนัก",
      bgColor: "bg-red-500",
      textColor: "text-white",
    },
  ];

  const units = [
    { id: "1", name: "ตารางเมตร (ตร.ม.)", abbr: "ตร.ม.", type: "area" },
    { id: "2", name: "เมตร (ม.)", abbr: "ม.", type: "length" },
    { id: "3", name: "ลูกบาศก์เมตร (ลบ.ม.)", abbr: "ลบ.ม.", type: "volume" },
    { id: "4", name: "จุด", abbr: "จุด", type: "count" },
    { id: "5", name: "ชุด", abbr: "ชุด", type: "set" },
    { id: "6", name: "อัน", abbr: "อัน", type: "piece" },
    { id: "7", name: "แผ่น", abbr: "แผ่น", type: "piece" },
    { id: "8", name: "ต้น", abbr: "ต้น", type: "count" },
    { id: "9", name: "กิโลกรัม (กก.)", abbr: "กก.", type: "weight" },
    { id: "10", name: "ตัน", abbr: "ตัน", type: "weight" },
    { id: "11", name: "ลิตร (ล.)", abbr: "ล.", type: "volume" },
    { id: "12", name: "ถุง", abbr: "ถุง", type: "package" },
    { id: "13", name: "กระสอบ", abbr: "กระสอบ", type: "package" },
    { id: "14", name: "เส้น", abbr: "เส้น", type: "count" },
    { id: "15", name: "งาน", abbr: "งาน", type: "task" },
  ];
  // ------------------------------------

  // --- Data Fetching and State Management (Kept as is, simplified logs) ---
  useEffect(() => {
    const fetchViewData = async () => {
      if (!id) return;
      try {
        const data = await callApi<DailyWorkRecord>(
          `${API_BASE_URL}/v1/daily-work-record/view/${id}`,
          "GET"
        );
        if (data) {
          setFormattedRequestDate(formatDate(data.work_date));
          setDailyWorkData(data);
          const selectedWeather = weatherOptions.find(
            (option) => option.value === String(data.weather)
          );
          setWeather(selectedWeather);
          if (data.serviceReq_id) {
            loadType(data.serviceReq_id);
          }
          loadProjectOptions(data.Projectinformation.project_code);
          if (data.technicians.length > 0) {
            setActiveDailyWorkTab("worker");
          } else {
            setActiveDailyWorkTab("engineer");
          }
        }
      } catch (error) {
        console.error("Error loading edit data:", error);
      }
    };
    fetchViewData();
  }, [id]);

  const loadProjectOptions = (code: string) => {
    callApi<ProjectApiResponse[]>(
      `${API_BASE_URL}/v1/select/project-information`,
      "POST",
      {
        search: code,
        length: "-1",
        include_PJserviceReq: true,
      }
    ).then((data) => {
      setProject(data[0]);
    });
  };

  const loadType = (id: string) => {
    callApi<SelectOption[]>(
      `${API_BASE_URL}/v1/select/PJserviceReqBOQL2`,
      "POST",
      {
        search: "",
        serviceReq_id: id,
      }
    ).then((data) => {
      setWorkCategories(data);
    });
  };

  useEffect(() => {
    if (dailyWorkData) {
      const preImages = dailyWorkData.preOperation_image_array ?? [];
      const afterImages = dailyWorkData.workRecordsList
        ? dailyWorkData.workRecordsList.flatMap(
            (record) => record.afterWork_image_array ?? []
          )
        : [];
      setAllDailyWorkImages([...preImages, ...afterImages]);
    }
  }, [dailyWorkData]);

  // --- Lightbox Functions (Kept as is) ---
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const openLightbox = useCallback((index: number) => {
    setCurrentImageIndex(index);
    setIsLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
  }, []);

  const nextImage = useCallback(() => {
    setCurrentImageIndex((prev) => (prev + 1) % allDailyWorkImages.length);
  }, [allDailyWorkImages.length]);

  const prevImage = useCallback(() => {
    setCurrentImageIndex(
      (prev) =>
        (prev - 1 + allDailyWorkImages.length) % allDailyWorkImages.length
    );
  }, [allDailyWorkImages.length]);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        prevImage();
      } else if (e.key === "ArrowRight") {
        nextImage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, closeLightbox, prevImage, nextImage]);
  // ------------------------------------

  // --- Helper Components (Kept logic for multiline as is) ---
  const UnderlineField: React.FC<UnderlineFieldProps> = ({
    label,
    value,
    last_value,
    afterLabel,
    width = "100%",
    align = "left",
  }) => (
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
        {value || "\u00A0"}
      </span>
      {afterLabel && <span style={{ whiteSpace: "nowrap" }}>{afterLabel}</span>}
      {last_value && <span>{last_value}</span>}
    </div>
  );

  function splitByWord(
    text: string,
    firstLimit: number,
    otherLimit: number
  ): string[] {
    const words = text.replace(/\r\n/g, "\n").split(/\s+/).filter(Boolean); // Filter empty strings from consecutive spaces
    const lines: string[] = [];
    let cur = "";
    let curLimit = firstLimit;
    words.forEach((w, i) => {
      const candidate = cur ? cur + " " + w : w;
      if (candidate.length > curLimit) {
        lines.push(cur.trim());
        cur = w;
        curLimit = otherLimit;
      } else {
        cur = candidate;
      }
    });
    if (cur) lines.push(cur.trim());
    return lines;
  }

  const MultilineField: React.FC<UnderlineFieldProps> = ({
    label,
    value = "",
    last_value,
    afterLabel,
    width = "100%",
    align = "left",
    firstLineLimit = 120,
    otherLineLimit = 140,
    lineHeightPx = 30,
    minLines = 2,
  }) => {
    let lines = splitByWord(value, firstLineLimit, otherLineLimit);

    while (lines.length < minLines) lines.push("");

    return (
      <>
        {lines.map((txt, idx) => (
          <div key={idx} style={{ display: "flex", gap: 8, width }}>
            {idx === 0 && label && (
              <span style={{ fontWeight: "bold", whiteSpace: "nowrap" }}>
                {label}
              </span>
            )}

            <div
              style={{
                flex: 1,
                minHeight: lineHeightPx,
                lineHeight: `${lineHeightPx - 6}px`,
                padding: "0 4px",
                borderBottom: "2px dotted #333",
                whiteSpace: "pre-wrap",
                overflowWrap: "break-word",
              }}
            >
              {txt || "\u00A0"}
            </div>

            {idx === 0 && afterLabel && <span>{afterLabel}</span>}
            {idx === 0 && last_value && <span>{last_value}</span>}
          </div>
        ))}
      </>
    );
  };

  // Helper function for operator names (Kept as is)
  function getOperatorNames(assignList: any) {
    // ... (logic for getOperatorNames)
    return ""; // Placeholder or actual implementation if needed for printing
  }
  // ------------------------------------

  // **CRITICAL FIX: handleDownloadPdf Logic**
  const handleDownloadPdf = async () => {
    if (!printContentRef.current) return;

    setIsLoadingPdf(true);
    setIsPdfMode(true);
    // Give React a moment to render the print-specific styles/structure
    await new Promise((r) => setTimeout(r, 100));

    try {
      if ((document as any).fonts && (document as any).fonts.ready) {
        await (document as any).fonts.ready;
      }

      const pdf = new jsPDF({ unit: "px", format: "a4", compress: true });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 20; // Margin for a nicer printout
      const contentW = pageW - margin * 2;
      const contentH = pageH - margin * 2;

      const element = printContentRef.current;

      const canvas = await html2canvas(element, {
        backgroundColor: "#ffffff",
        scale: 2, // High scale for better quality
        useCORS: true,
        allowTaint: true,
        // CRITICAL: Set element's width and height to its actual layout size in print mode
        width: element.offsetWidth,
        height: element.offsetHeight,
      });

      const imgData = canvas.toDataURL("image/jpeg", 1.0); // Use JPEG for smaller file size

      const imgHeight = (canvas.height * pageW) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Add first page
      pdf.addImage(imgData, "JPEG", 0, position, pageW, imgHeight);
      heightLeft -= pageH;

      // Add remaining pages
      while (heightLeft >= -1) {
        // Check if any content is left
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, pageW, imgHeight);
        heightLeft -= pageH;
      }

      // Instead of window.open, force download
      pdf.save(
        `DailyWorkRecord-${
          dailyWorkData?.ticket_no || dayjs().format("YYYYMMDD")
        }.pdf`
      );
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsLoadingPdf(false);
      setIsPdfMode(false); // Reset print mode styling
    }
  };
  // ------------------------------------

  // Component to render the content for PDF capture. This replaces the inline content.
  // We combine the content of the (previously separate) page1Ref and page2Ref conceptually here.
  const PrintableContent = ({
    data,
    isPdfMode,
    weather,
    project,
    workCategories,
    activeTab,
  }: {
    data: DailyWorkRecord | undefined;
    isPdfMode: boolean;
    weather: any;
    project: ProjectApiResponse | undefined;
    workCategories: SelectOption[];
    activeTab: "worker" | "engineer" | "safety";
  }) => {
    if (!data) return null;

    // Determine the total number of images for index calculation (used in lightbox, but useful for print)
    const getCombinedImageIndex = (recordIndex: number, imageIndex: number) => {
      let startIndex = data.preOperation_image_array?.length ?? 0;
      for (let i = 0; i < recordIndex; i++) {
        startIndex +=
          data.workRecordsList[i].afterWork_image_array?.length ?? 0;
      }
      return startIndex + imageIndex;
    };

    const totalLaborCost = data.technicians.reduce(
      (sum, row) => sum + row.labor_costs_day,
      0
    );

    // Apply print-specific styling via isPdfMode
    const printStyles = isPdfMode
      ? {
          // These styles are applied when isPdfMode is true
          fontFamily: "TH SarabunPSK, Arial, sans-serif",
          fontSize: "12px", // Smaller font size for printout
          padding: "20px 20px", // Reduced padding
          margin: 0,
        }
      : {};

    // The A4 container is only needed if you want to visually simulate the page breaks on screen
    // For html2canvas/jspdf dynamic splitting, we just need a flow layout.
    return (
      <div
        ref={printContentRef}
        className={isPdfMode ? "print-only-container" : "hidden"} // Hide by default, show/resize on print mode
        style={{
          ...printStyles,
          // When isPdfMode is true, enforce A4 width to aid in scaling calculation
          width: isPdfMode ? "794px" : "100%", // ~A4 width in portrait at 96dpi for jspdf to scale correctly
          // Set min-height to allow content to flow naturally, essential for jspdf splitting
          minHeight: isPdfMode ? "1123px" : "auto", // ~A4 height
          boxShadow: isPdfMode ? "none" : "initial",
        }}
      >
        {/* --- Header / Project Info (PAGE 1 TOP) --- */}
        <div style={{ padding: "0 20px" }}>
          <div
            className="flex justify-between items-center"
            style={{
              fontSize: "18px",
              borderBottom: "2px solid #000",
              paddingBottom: "10px",
              marginBottom: "10px",
            }}
          >
            <h1 style={{ fontWeight: "bold" }}>บันทึกการปฏิบัติงานประจำวัน</h1>
            <span style={{ fontWeight: "bold" }}>
              วันที่: {formattedRequestDate}
            </span>
          </div>

          <h2
            style={{
              fontWeight: "bold",
              borderLeft: "5px solid #000",
              paddingLeft: "10px",
              marginTop: "15px",
            }}
          >
            ข้อมูลโครงการ
          </h2>
          <table
            style={{
              width: "100%",
              fontSize: "12px",
              borderCollapse: "collapse",
              marginTop: "5px",
            }}
          >
            <tbody>
              <tr>
                <td style={{ width: "50%" }}>
                  <span style={{ fontWeight: "bold" }}>ชื่อโครงการ:</span>{" "}
                  {data.Projectinformation.project_name}
                </td>
                <td style={{ width: "50%" }}>
                  <span style={{ fontWeight: "bold", color: "green" }}>
                    เลขที่แจ้งซ่อม:
                  </span>{" "}
                  {
                    project?.serviceReq.find(
                      (opt) => opt.serviceReq_id === String(data.serviceReq_id)
                    )?.ticket_no
                  }
                </td>
              </tr>
              <tr>
                <td>
                  <span style={{ fontWeight: "bold" }}>สถานที่หน่วยงาน:</span>{" "}
                  {project?.fullAddress}
                </td>
                <td>
                  <span style={{ fontWeight: "bold" }}>
                    พนักงานบริหารโครงการ:
                  </span>{" "}
                  {
                    project?.serviceReq.find(
                      (opt) => opt.serviceReq_id === String(data.serviceReq_id)
                    )?.engineerName
                  }
                </td>
              </tr>
              <tr>
                <td></td>
                <td>
                  <span style={{ fontWeight: "bold" }}>ผู้ควบคุมงาน:</span>{" "}
                  {
                    project?.serviceReq.find(
                      (opt) => opt.serviceReq_id === String(data.serviceReq_id)
                    )?.foremanName
                  }
                </td>
              </tr>
            </tbody>
          </table>

          <h2
            style={{
              fontWeight: "bold",
              borderLeft: "5px solid #000",
              paddingLeft: "10px",
              marginTop: "15px",
            }}
          >
            การปฏิบัติงานประจำวัน
          </h2>
        </div>

        {/* --- Technician Table --- */}
        {data.technicians.length > 0 && (
          <div style={{ padding: "0 20px", marginTop: "10px" }}>
            <h3
              style={{
                fontWeight: "bold",
                fontSize: "14px",
                marginBottom: "5px",
              }}
            >
              การปฏิบัติงานของช่าง
            </h3>
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  border: "1px solid #444",
                  fontSize: "11px",
                }}
              >
                <thead>
                  <tr style={{ background: "#eee" }}>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "5%",
                      }}
                    >
                      no.
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "20%",
                      }}
                    >
                      รายชื่อ
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "10%",
                      }}
                    >
                      ค่าแรง
                    </th>
                    <th
                      colSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "30%",
                      }}
                    >
                      เวลาทำงานปกติ
                    </th>
                    <th
                      colSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "30%",
                      }}
                    >
                      ต่อ OT
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "10%",
                      }}
                    >
                      จำนวน ชม.
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        width: "15%",
                      }}
                    >
                      ค่าแรง / กิจกรรม
                    </th>
                  </tr>
                  <tr style={{ background: "#eee" }}>
                    <th style={{ border: "1px solid #444", padding: "2px" }}>
                      เวลาเริ่ม
                    </th>
                    <th style={{ border: "1px solid #444", padding: "2px" }}>
                      เวลาสิ้นสุด
                    </th>
                    <th style={{ border: "1px solid #444", padding: "2px" }}>
                      เวลาเริ่ม
                    </th>
                    <th style={{ border: "1px solid #444", padding: "2px" }}>
                      เวลาสิ้นสุด
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.technicians.map((row: Technician, index) => (
                    <tr
                      key={row.running_no}
                      style={{
                        background: index % 2 === 0 ? "#fff" : "#f9f9f9",
                      }}
                    >
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {index + 1}
                      </td>
                      <td style={{ border: "1px solid #444", padding: "4px" }}>
                        {row.staff_name}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {row.labor_costs}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {row.start_time}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {row.end_time}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {row.start_ot_time}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {row.end_ot_time}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "center",
                        }}
                      >
                        {row.working_hours}
                      </td>
                      <td
                        style={{
                          border: "1px solid #444",
                          padding: "4px",
                          textAlign: "right",
                        }}
                      >
                        {row.labor_costs_day.toLocaleString("th-TH")}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ background: "#ddd", fontWeight: "bold" }}>
                    <td
                      colSpan={8}
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        textAlign: "center",
                      }}
                    >
                      รวม
                    </td>
                    <td
                      style={{
                        border: "1px solid #444",
                        padding: "4px",
                        textAlign: "right",
                      }}
                    >
                      {totalLaborCost.toLocaleString("th-TH", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- Work Details --- */}
        <div style={{ padding: "0 20px", marginTop: "15px" }}>
          <h4
            style={{
              fontWeight: "bold",
              fontSize: "14px",
              marginBottom: "5px",
            }}
          >
            รายละเอียดการปฏิบัติงาน
          </h4>

          <p style={{ marginBottom: "10px", fontSize: "13px" }}>
            <span style={{ fontWeight: "bold" }}>สภาพอากาศ:</span>{" "}
            <span
              style={{
                background: weather?.bgColor,
                color: weather?.textColor,
                padding: "2px 8px",
                borderRadius: "4px",
              }}
            >
              {weather?.label}
            </span>
          </p>

          <h5
            style={{
              fontWeight: "bold",
              fontSize: "13px",
              marginBottom: "5px",
            }}
          >
            รูปภาพก่อนการปฏิบัติงาน
          </h5>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {data.preOperation_image_array.map((image, index) => (
              <div
                key={`pre-${index}`}
                style={{
                  width: "15%",
                  height: "auto",
                  aspectRatio: "1/1",
                  overflow: "hidden",
                  border: "1px solid #ccc",
                }}
              >
                <img
                  src={image}
                  alt={`Pre-Op ${index + 1}`}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* --- Work Records List --- */}
        {data.workRecordsList.map((record, recordIndex) => (
          <div
            key={`record-${recordIndex}`}
            style={{ padding: "0 20px", marginTop: "15px" }}
          >
            <h5
              style={{
                fontWeight: "bold",
                fontSize: "14px",
                background: "#00bcd4",
                color: "#fff",
                padding: "5px 10px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>
                หมวดงาน:{" "}
                {
                  workCategories.find(
                    (opt) => String(opt.id) === String(record.cate_id)
                  )?.text
                }
              </span>
              <span style={{ fontSize: "12px" }}>
                ปริมาณงาน:{" "}
                <span style={{ fontSize: "18px" }}>{record.work_qty}</span>{" "}
                {record.units || ""} | ความคืบหน้า:{" "}
                <span style={{ fontSize: "24px", color: "#ffeb3b" }}>
                  {record.progress}%
                </span>
              </span>
            </h5>

            <div
              style={{
                background: "#f5f5f5",
                padding: "10px",
                whiteSpace: "pre-line",
                fontSize: "13px",
              }}
            >
              {record.description}
            </div>

            <h6
              style={{
                fontWeight: "bold",
                fontSize: "13px",
                marginTop: "10px",
                marginBottom: "5px",
              }}
            >
              รูปภาพหลังการปฏิบัติงาน
            </h6>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {record.afterWork_image_array.map((image, imageIndex) => (
                <div
                  key={`after-${recordIndex}-${imageIndex}`}
                  style={{
                    width: "15%",
                    height: "auto",
                    aspectRatio: "1/1",
                    overflow: "hidden",
                    border: "1px solid #ccc",
                  }}
                >
                  <img
                    src={image}
                    alt={`Post-Op ${recordIndex + 1}-${imageIndex + 1}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* You would add signatures, safety checks, or other Page 2 content here, 
            allowing the content to naturally flow over onto the next page when captured by html2canvas 
            and processed by jspdf. 
            The two pageRefs logic is replaced by the jspdf splitting logic. */}
      </div>
    );
  };

  return (
    <>
      {/* 1. The main modal content (Interactive/View) */}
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
          {/* Print Button */}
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
              className="bg-blue-500 text-white px-4 py-2 rounded-md"
              onClick={handleDownloadPdf}
              disabled={isLoadingPdf}
            >
              {isLoadingPdf ? "Generating PDF..." : "Print"}
            </button>

            <button
              className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md"
              onClick={onClose}
              disabled={isLoadingPdf}
            >
              ปิด
            </button>
          </div>

          {/* --- VIEW CONTENT --- */}
          {/* This is the content the user sees and interacts with. 
              We are deliberately NOT using page1Ref/page2Ref here anymore 
              to simplify the PDF capture logic. */}
          <div
            id="print-preview"
            style={{
              background: "#fff",
              color: "#000",
              paddingBlock: 60,
              paddingInline: 40,
              fontFamily: "TH SarabunPSK, Arial, sans-serif",
              fontSize: 16,
            }}
          >
            <div className="p-4">
              <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
                <form>
                  <div className="space-y-6">
                    <div className="mt-4 mb-4 flex justify-between items-center">
                      <div className="flex items-center gap-4 text-lg px-4 py-2 bg-blue-300 border-blue-500 border rounded-sm">
                        <label className="font-medium">
                          วันที่ : {formattedRequestDate}
                        </label>
                      </div>
                    </div>
                    {/* ข้อมูลโครงการ */}
                    <div className="rounded-md border p-4">
                      <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                        <span>ข้อมูลโครงการ</span>
                      </h2>
                      {/* ... Project Information Display (Kept as is for viewing) ... */}
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {/* ... (Your original display JSX for Project information) ... */}
                        <div className="py-1">
                          <div>
                            <span className="text-sm font-bold text-gray-700">
                              ชื่อโครงการ:
                            </span>
                            <span className="ml-2 text-sm text-gray-900">
                              {dailyWorkData?.Projectinformation.project_name}
                            </span>
                          </div>
                          <div className="mt-1">
                            <span className="text-sm font-bold text-green-600">
                              เลขที่แจ้งซ่อม:
                            </span>
                            <span className="ml-2 text-sm text-gray-900">
                              {
                                project?.serviceReq.find(
                                  (option) =>
                                    option.serviceReq_id ===
                                    String(dailyWorkData?.serviceReq_id)
                                )?.ticket_no
                              }
                            </span>
                          </div>
                          <div>
                            <span className="text-sm font-bold text-gray-700">
                              สถานที่หน่วยงาน:
                            </span>
                            <span className="ml-2 text-sm text-gray-900">
                              {project?.fullAddress}
                            </span>
                          </div>
                          <div>
                            <span className="text-sm font-bold text-gray-700">
                              พนักงานบริหารโครงการ:
                            </span>
                            <span className="ml-2 text-sm text-gray-900">
                              {
                                project?.serviceReq.find(
                                  (option) =>
                                    option.serviceReq_id ===
                                    String(dailyWorkData?.serviceReq_id)
                                )?.engineerName
                              }
                            </span>
                          </div>
                          <div>
                            <span className="text-sm font-bold text-gray-700">
                              ผู้ควบคุมงาน:
                            </span>
                            <span className="ml-2 text-sm text-gray-900">
                              {
                                project?.serviceReq.find(
                                  (option) =>
                                    option.serviceReq_id ===
                                    String(dailyWorkData?.serviceReq_id)
                                )?.foremanName
                              }
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-md border p-4">
                      <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                        <span>การปฏิบัติงานประจำวัน</span>
                      </h2>

                      {/* Tab Navigation (Kept as is) */}
                      <div className="mt-4 border-b border-gray-200">
                        <nav className="flex space-x-4" aria-label="Tabs">
                          {/* ... (Your original tab buttons) ... */}
                          {activeDailyWorkTab === "worker" && (
                            <button
                              type="button"
                              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors border-blue-500 text-blue-600`}
                            >
                              การปฏิบัติงานของช่าง
                            </button>
                          )}
                          {activeDailyWorkTab === "engineer" && (
                            <button
                              type="button"
                              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors border-blue-500 text-blue-600`}
                            >
                              วิศวกรตรวจงานผู้รับเหมา
                            </button>
                          )}
                        </nav>
                      </div>

                      {/* Tab Content: Worker (Kept as is for viewing) */}
                      {activeDailyWorkTab === "worker" && (
                        <div className="mt-4 mb-4">
                          {/* Daily Work Table */}
                          {dailyWorkData &&
                            dailyWorkData?.technicians?.length > 0 && (
                              <div className="overflow-x-auto mt-4">
                                <table className="w-full border-collapse border border-gray-400 text-xs">
                                  {/* ... (Your original table JSX for technicians) ... */}
                                  <thead className="bg-gray-100">
                                    <tr>
                                      <th
                                        rowSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        no.
                                      </th>
                                      <th
                                        rowSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        รายชื่อ
                                      </th>
                                      <th
                                        rowSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        ค่าแรง
                                      </th>
                                      <th
                                        colSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        เวลาทำงานปกติ
                                      </th>
                                      <th
                                        colSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        ต่อ OT
                                      </th>
                                      <th
                                        rowSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        จำนวน ชม.
                                      </th>
                                      <th
                                        rowSpan={2}
                                        className="border border-gray-400 px-2 py-2"
                                      >
                                        ค่าแรง / กิจกรรม
                                      </th>
                                    </tr>
                                    <tr>
                                      <th className="border border-gray-400 px-2 py-1">
                                        เวลาเริ่ม
                                      </th>
                                      <th className="border border-gray-400 px-2 py-1">
                                        เวลาสิ้นสุด
                                      </th>
                                      <th className="border border-gray-400 px-2 py-1">
                                        เวลาเริ่ม
                                      </th>
                                      <th className="border border-gray-400 px-2 py-1">
                                        เวลาสิ้นสุด
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {dailyWorkData?.technicians.map(
                                      (row: Technician, index) => (
                                        <tr
                                          key={row.running_no}
                                          className={
                                            index % 2 === 0
                                              ? "bg-white"
                                              : "bg-gray-50"
                                          }
                                        >
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {index + 1}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2">
                                            {row.staff_name}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {row.labor_costs}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {row.start_time}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {row.end_time}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {row.start_ot_time}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {row.end_ot_time}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-center">
                                            {row.working_hours}
                                          </td>
                                          <td className="border border-gray-400 px-2 py-2 text-right">
                                            {row.labor_costs_day.toLocaleString(
                                              "th-TH"
                                            )}
                                          </td>
                                        </tr>
                                      )
                                    )}
                                    <tr className="bg-gray-200 font-semibold">
                                      <td
                                        colSpan={8}
                                        className="border border-gray-400 px-2 py-2 text-center"
                                      >
                                        รวม
                                      </td>
                                      <td className="border border-gray-400 px-2 py-2 text-right">
                                        {dailyWorkData.technicians
                                          .reduce(
                                            (sum, row) =>
                                              sum + row.labor_costs_day,
                                            0
                                          )
                                          .toLocaleString("th-TH", {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                          })}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            )}
                          {/* ... (Your original JSX for worker content, images, etc.) ... */}
                          <div>
                            <h4 className="mt-4 mb-2 text-lg font-semibold">
                              รายละเอียดการปฏิบัติงาน
                            </h4>
                            <div className="mt-6">
                              <h5 className="text-md font-semibold mb-3">
                                สภาพอากาศ :{" "}
                                <span
                                  className={`${weather?.bgColor} rounded px-3 py-1`}
                                >
                                  {weather?.label}
                                </span>
                              </h5>
                              <h5 className="text-md font-semibold mb-3">
                                รูปภาพก่อนการปฏิบัติงาน
                              </h5>
                              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                {dailyWorkData &&
                                  dailyWorkData?.preOperation_image_array.map(
                                    (image, index) => (
                                      <div
                                        key={index}
                                        className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                        onClick={() => openLightbox(index)}
                                      >
                                        <img
                                          src={image}
                                          alt={`งานประจำวัน ${index + 1}`}
                                          className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                        />
                                        <div className="absolute inset-0 transition-all flex items-center justify-center">
                                          <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                            🔍
                                          </span>
                                        </div>
                                      </div>
                                    )
                                  )}
                              </div>
                            </div>
                            {dailyWorkData &&
                              dailyWorkData?.workRecordsList.map(
                                (
                                  workRecordsList: WorkRecordsList,
                                  recordIndex: number
                                ) => {
                                  // Calculate the starting index for the current workRecordsList's images
                                  let currentRecordStartIndex =
                                    dailyWorkData.preOperation_image_array
                                      ?.length ?? 0;

                                  // Add the count of all AFTER images from previous records (before this recordIndex)
                                  for (let i = 0; i < recordIndex; i++) {
                                    currentRecordStartIndex +=
                                      dailyWorkData.workRecordsList[i]
                                        .afterWork_image_array?.length ?? 0;
                                  }

                                  return (
                                    <div key={`workRecordsList-${recordIndex}`}>
                                      <div className="mt-6">
                                        <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                                          <div className="w-full flex justify-between items-center px-3 py-2">
                                            <span className="flex-1">
                                              {" "}
                                              หมวดงาน :{" "}
                                              {
                                                workCategories.find(
                                                  (option) =>
                                                    String(option.id) ===
                                                    String(
                                                      workRecordsList.cate_id
                                                    )
                                                )?.text
                                              }
                                            </span>
                                            <span>
                                              ปริมาณงาน{" "}
                                              <span className="text-xl relative">
                                                {workRecordsList.work_qty}
                                              </span>{" "}
                                              {
                                                units.find(
                                                  (option) =>
                                                    String(option.id) ===
                                                    String(
                                                      workRecordsList.units
                                                    )
                                                )?.name
                                              }{" "}
                                              |{" "}
                                              <span className="!text-yellow-200">
                                                ความคืบหน้า{" "}
                                                <span className="text-4xl relative left-2">
                                                  {workRecordsList.progress}
                                                  <span className="text-base">
                                                    %
                                                  </span>
                                                </span>
                                              </span>
                                            </span>
                                          </div>
                                        </h5>
                                      </div>

                                      <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                          {workRecordsList.description}
                                        </p>
                                      </div>

                                      {/* Image Gallery */}
                                      <div className="mt-6">
                                        <h5 className="text-md font-semibold mb-3">
                                          รูปภาพหลังการปฏิบัติงาน
                                        </h5>
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                          {workRecordsList.afterWork_image_array.map(
                                            (image, imageIndex) => (
                                              <div
                                                key={imageIndex}
                                                className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                                onClick={() =>
                                                  openLightbox(
                                                    currentRecordStartIndex +
                                                      imageIndex
                                                  )
                                                }
                                              >
                                                <img
                                                  src={image}
                                                  alt={`งานประจำวัน ${
                                                    imageIndex + 1
                                                  }`}
                                                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                                />
                                                <div className="absolute inset-0 transition-all flex items-center justify-center">
                                                  <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                                    🔍
                                                  </span>
                                                </div>
                                              </div>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }
                              )}
                          </div>
                        </div>
                      )}

                      {/* Tab Content: Engineer (Kept as is for viewing) */}
                      {activeDailyWorkTab === "engineer" && (
                        <div className="mt-4 mb-4">
                          {/* ... (Your original JSX for engineer content) ... */}
                          <div>
                            <h4 className="mt-4 mb-0 text-lg font-semibold">
                              รายละเอียดการปฏิบัติงาน
                            </h4>

                            <div className="py-1">
                              <div className="px-2 py-2 bg-green-50 border border-green-300">
                                <span className="text-base font-bold text-gray-700">
                                  บริษัท:
                                </span>
                                <span className="ml-2 text-base font-medium text-gray-900">
                                  บริษัท ผาทองทุ่งสง จำกัด
                                </span>
                              </div>
                            </div>

                            {/* Image Gallery */}
                            <div className="mt-6">
                              <h5 className="text-md font-semibold mb-3">
                                รูปภาพก่อนการปฏิบัติงาน
                              </h5>
                              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                {dailyWorkData &&
                                  dailyWorkData?.preOperation_image_array.map(
                                    (image, index) => (
                                      <div
                                        key={index}
                                        className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                        onClick={() => openLightbox(index)}
                                      >
                                        <img
                                          src={image}
                                          alt={`งานประจำวัน ${index + 1}`}
                                          className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                        />
                                        <div className="absolute inset-0 transition-all flex items-center justify-center">
                                          <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                            🔍
                                          </span>
                                        </div>
                                      </div>
                                    )
                                  )}
                              </div>
                            </div>
                            {dailyWorkData &&
                              dailyWorkData?.workRecordsList.map(
                                (
                                  workRecordsList: WorkRecordsList,
                                  recordIndex: number
                                ) => {
                                  // Calculate the starting index for the current workRecordsList's images
                                  let currentRecordStartIndex =
                                    dailyWorkData.preOperation_image_array
                                      ?.length ?? 0;

                                  // Add the count of all AFTER images from previous records (before this recordIndex)
                                  for (let i = 0; i < recordIndex; i++) {
                                    currentRecordStartIndex +=
                                      dailyWorkData.workRecordsList[i]
                                        .afterWork_image_array?.length ?? 0;
                                  }

                                  return (
                                    <div key={`workRecordsList-${recordIndex}`}>
                                      <div className="mt-6">
                                        <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                                          <div className="w-full flex justify-between items-center px-3 py-2">
                                            <span className="flex-1">
                                              {" "}
                                              หมวดงาน :{" "}
                                              {
                                                workCategories.find(
                                                  (option) =>
                                                    String(option.id) ===
                                                    String(
                                                      workRecordsList.cate_id
                                                    )
                                                )?.text
                                              }
                                            </span>
                                            <span>
                                              ความคืบหน้า{" "}
                                              <span className="text-4xl relative left-2">
                                                {workRecordsList.progress}
                                                <span className="text-base">
                                                  %
                                                </span>
                                              </span>
                                            </span>
                                          </div>
                                        </h5>
                                      </div>

                                      <div className="bg-gray-50 p-4 rounded-lg">
                                        <h4 className="text-md font-semibold mb-3">
                                          รายละเอียดงานที่ทำ
                                        </h4>
                                        <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                          {workRecordsList.description}
                                        </p>
                                      </div>

                                      {/* Image Gallery */}

                                      <div className="mt-6">
                                        <h5 className="text-md font-semibold mb-3">
                                          รูปภาพหลังการปฏิบัติงาน
                                        </h5>
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                          {workRecordsList.afterWork_image_array.map(
                                            (image, imageIndex) => (
                                              <div
                                                key={imageIndex}
                                                className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                                onClick={() =>
                                                  openLightbox(
                                                    currentRecordStartIndex +
                                                      imageIndex
                                                  )
                                                }
                                              >
                                                <img
                                                  src={image}
                                                  alt={`งานประจำวัน ${
                                                    imageIndex + 1
                                                  }`}
                                                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                                />
                                                <div className="absolute inset-0 transition-all flex items-center justify-center">
                                                  <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                                    🔍
                                                  </span>
                                                </div>
                                              </div>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }
                              )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
          {/* --- END VIEW CONTENT --- */}
        </div>
      </Modal>

      {/* 2. The HIDDEN print-only container to be captured by html2canvas */}
      {/* Conditionally render the PrintableContent component only when data is available or when needed for PDF generation */}
      {(isPdfMode || dailyWorkData) && (
        <div
          // This section must be rendered outside the modal body and hidden from view.
          // It must use the ref for the PDF generation to target.
          style={{
            position: isPdfMode ? "relative" : "absolute",
            left: isPdfMode ? "0" : "-9999px", // Critical for hiding but keeping in flow/DOM
            top: isPdfMode ? "0" : "-9999px",
            overflow: "visible", // Must be visible for accurate capture
            width: isPdfMode ? "794px" : "0", // Control width for A4 calculation
            height: isPdfMode ? "auto" : "0",
            zIndex: isPdfMode ? 9999 : -1,
            background: "#fff",
          }}
        >
          <PrintableContent
            data={dailyWorkData}
            isPdfMode={isPdfMode}
            weather={weather}
            project={project}
            workCategories={workCategories}
            activeTab={activeDailyWorkTab}
          />
        </div>
      )}
    </>
  );
}
