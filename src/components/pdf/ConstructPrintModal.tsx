"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import callApi, { API_BASE_URL } from "@/services/api";
import dayjs from "dayjs";
import html2canvas from "html2canvas";
import { calculateElapsedTimeWithOverdue } from "@/utils/timeUtils";
import {
  getEstimateHourColumnIndex,
  calculateScoreFromAssignDates,
} from "@/utils/scoreUtils";
import customParseFormat from "dayjs/plugin/customParseFormat";
import constants from "constants";
dayjs.extend(customParseFormat);

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any;
}

interface UnderlineFieldProps {
  label: string;
  value?: string;
  last_value?: string;
  afterLabel?: string;
  width?: number | string; // optional, default 120
  align?: "left" | "center" | "right";
  multiline?: boolean;
  maxCharsPerLine?: number;
  lineHeightPx?: number;
  minLines?: number;
  firstLineLimit?: number;
  otherLineLimit?: number;
}

export default function ConstructPrintModal({
  isOpen,
  onClose,
  data = {},
}: PrintModalProps) {
  const page1Ref = React.useRef<HTMLDivElement>(null);
  const page2Ref = React.useRef<HTMLDivElement>(null);
  const { section1 } = data;
  const [assignList, setAssignList] = useState<any>({});
  const [section2Data, setSection2Data] = useState<any>({}); // เปลี่ยนชื่อ state สำหรับ section2
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false); // New loading state
  const [workNotes, setWorkNotes] = useState<any[]>([]);
  const [suspensionList, setSuspensionList] = useState<any[]>([]);
  const [logoDataUrl, setLogoDataUrl] = useState<string>("");
  useEffect(() => {
    console.log("section1 changed:", section1);
    fetchData();
  }, [section1?.id]);

  useEffect(() => {
    const toResizedBase64 = (url: string, targetH = 96): Promise<string> =>
      fetch(url)
        .then((r) => r.blob())
        .then(
          (blob) =>
            new Promise<string>((resolve, reject) => {
              const objUrl = URL.createObjectURL(blob);
              const img = new Image();
              img.onload = () => {
                URL.revokeObjectURL(objUrl);
                const w = img.naturalWidth > 0
                  ? Math.round(img.naturalWidth * (targetH / img.naturalHeight))
                  : targetH * 3;
                const cv = document.createElement("canvas");
                cv.width = w;
                cv.height = targetH;
                cv.getContext("2d")?.drawImage(img, 0, 0, w, targetH);
                resolve(cv.toDataURL("image/png"));
              };
              img.onerror = reject;
              img.src = objUrl;
            })
        );
    const primary = section1?.logoUrl || "/images/logo/logo.png";
    toResizedBase64(primary)
      .catch(() => toResizedBase64("/images/logo/logo.png"))
      .then((dataUrl) => setLogoDataUrl(dataUrl))
      .catch(() => {});
  }, [section1?.logoUrl]);
  const [isPdfMode, setIsPdfMode] = useState(false);
  const isAccepted = assignList?.status === "ดำเนินการเสร็จแล้ว";
  const isRejected =
    assignList?.status !== "ดำเนินการเสร็จแล้ว" &&
    Number(assignList?.is_close) === 3;

  const fetchData = async () => {
    try {
      // ตรวจสอบว่ามี section1?.id หรือไม่
      if (!section1?.id) {
        console.warn("No section1.id provided");
        setAssignList({});
        setSection2Data({});
        return;
      }

      const res = await callApi<any>(
        `${API_BASE_URL}/v1/repair-building-construct/list?search=${section1?.ticket_no}&is_all=1`,
        "GET"
      );

      const list = res?.data ?? [];
      const matchedRow = section1?.ticket_no_assign
        ? list.find(
            (item: any) => item.ticket_no_assign === section1?.ticket_no_assign
          )
        : null;
      let current = matchedRow || list[0] || {};
      
      // Map ข้อมูลสำหรับ repair_construction: EquipID → xVehicleID_c, empCode → user_part_code
      if (section1?.source === 'repair_construction') {
        current = {
          ...current,
          // Map empCode ไปที่ user_part_code สำหรับรหัสพนักงาน (ใช้ empCode ก่อน ถ้าไม่มีค่อยใช้ user_part_code)
          // ใช้ empCode เสมอถ้ามีค่า แม้ว่าจะเป็น "0000" ก็ตาม เพราะ "0000" เป็นค่าที่ถูกต้อง
          user_part_code: (current.empCode !== undefined && current.empCode !== null && String(current.empCode).trim() !== "") 
            ? String(current.empCode) 
            : (current.user_part_code || ""),
          // Map serviceReqList ให้ EquipID ไปที่ xVehicleID_c (ใช้ xVehicleID_c ก่อน ถ้าไม่มีค่อยใช้ EquipID)
          serviceReqList: Array.isArray(current.serviceReqList)
            ? current.serviceReqList.map((item: any) => ({
                ...item,
                // ใช้ xVehicleID_c ก่อน ถ้าไม่มีค่อยใช้ EquipID (เพื่อให้หมายเลขทะเบียนใช้ xVehicleID_c)
                xVehicleID_c: item.xVehicleID_c || item.EquipID || "",
              }))
            : current.serviceReqList,
        };
      }
      
      setAssignList(current);

      // ตารางรายละเอียดการดำเนินการ: ดึงจาก PJ_workRecords (work_type=1) + PJ_workRecordsList
      fetchDailyWorkDetails(section1?.id);

      // วันที่/เวลา เริ่ม-เสร็จ ของโครงการ (estimate_start_date / estimate_end_date / estimate_times)
      // ไม่มีใน /v1/repair-building-construct/list จึงต้องดึงเพิ่มจาก endpoint ของโครงการโดยตรง
      fetchProjectEstimateTimes(section1?.id);

      // const materialRes = await callApi<any>(
      //   `${API_BASE_URL}/v1/material/list?page=1&perPage=10&ticket_no_assign=${section1?.ticket_no_assign}&include_list=1&status=2`,
      //   "GET"
      // );
      // type MaterialRow = {
      //   create_date: string; // 09/07/2568 22:55
      //   PartDescription: string; // จารบีทาก้าน TEX-76
      //   Qty: number; // 1
      //   approver_name: string;
      //   requester_name: string;
      // };

      // const flattened: MaterialRow[] = (materialRes?.data ?? []).flatMap(
      //   (m: any) =>
      //     (m.MaterialList ?? []).map((item: any) => ({
      //       create_date: m.create_date,
      //       PartDescription: item.PartDescription,
      //       Qty: item.Qty,
      //       approver_name: m.approver_name ? m.approver_name : "",
      //       requester_name: m.create_by_name ? m.create_by_name : "",
      //     }))
      // );

      // setSection2Data(flattened);
      // current ถูก declare แล้วข้างบน ไม่ต้อง declare ซ้ำ
      // fetchWorkNotes(current?.serviceReqAssign_id);
      // fetchSuspensionList(current?.serviceReqAssign_id);
    } catch (error) {
      console.error("Error fetching data:", error);
      setAssignList({});
      setSection2Data({});
    }
  };

  // ตารางรายละเอียดการดำเนินการ (ว/ด/ป, เวลา(จาก-ถึง), รวมเวลา, รายละเอียดการดำเนินการ)
  // แหล่งข้อมูล: PJ_workRecords ที่ work_type = 1 (ผู้ปฏิบัติงาน) ร่วมกับ PJ_workRecordsList (work_id)
  const fetchDailyWorkDetails = async (serviceReqId?: string) => {
    if (!serviceReqId) return;
    try {
      const listRes = await callApi<any>(
        `/v1/daily-work-record/work-id-by-service-req-id/${serviceReqId}`,
        "GET"
      );

      // key "1" = work_type 1 (ผู้ปฏิบัติงาน), ตามโครงสร้าง response ของ API นี้
      const workType1List: any[] = Array.isArray(listRes?.["1"])
        ? listRes["1"]
        : [];

      if (workType1List.length === 0) {
        setAssignList((prev: any) => ({ ...prev, workDetails: [] }));
        return;
      }

      const details = await Promise.all(
        workType1List.map((item: any) =>
          callApi<any>(
            `${API_BASE_URL}/v1/daily-work-record/view/${item.work_id}`,
            "GET"
          ).catch((err) => {
            console.error("Error fetching daily-work-record detail:", err);
            return null;
          })
        )
      );

      const formattedRows = details
        .filter((detail: any) => !!detail)
        .map((detail: any) => {
          // ── ว/ด/ป (แปลงเป็น พ.ศ.) ───────────────────────────
          const dObj = dayjs(detail.work_date);
          const dateBuddhist = dObj.isValid()
            ? dObj.add(543, "year").format("DD/MM/YYYY")
            : "";

          // ── เวลา (จาก-ถึง) : ตัดวินาทีออก ให้เหลือ HH:mm ─────────
          const toHHmm = (t?: string) => {
            if (!t) return "";
            const [h = "00", m = "00"] = String(t).split(":");
            return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
          };
          const startTime = toHHmm(detail.estimate_start_time);
          const endTime = toHHmm(detail.estimate_end_time);
          const timeRange =
            startTime || endTime ? `${startTime}-${endTime}` : "";

          // ── รวมเวลา : แปลง "H:mm" เป็น "X ชั่วโมง Y นาที" ────────
          const [workH, workM] = String(detail.estimate_work_time || "")
            .split(":")
            .map((v: string) => parseInt(v, 10));
          const duration =
            !Number.isNaN(workH) && !Number.isNaN(workM)
              ? `${workH} ชั่วโมง ${workM} นาที`
              : "";

          // ── รายละเอียดการดำเนินงาน = description ความคืบหน้า progress% (ถ้ามีค่า) ──
          const solutionDetail = (
            Array.isArray(detail.workRecordsList)
              ? detail.workRecordsList
              : []
          )
            .map((wr: any) => {
              const desc = wr?.description ?? "";
              const hasProgress =
                wr?.progress !== null &&
                wr?.progress !== undefined &&
                wr?.progress !== "";
              return hasProgress
                ? `${desc} ความคืบหน้า ${wr.progress}%`
                : desc;
            })
            .filter((text: string) => text)
            .join("\n");

          return {
            date: dateBuddhist,
            time_range: timeRange,
            duration,
            solution_detail: solutionDetail,
            remark: "",
            _dateObj: dObj,
          };
        })
        .sort((a: any, b: any) => a._dateObj.valueOf() - b._dateObj.valueOf())
        .map(({ _dateObj, ...row }: any) => row);

      /* ฝังเข้าไปใน assignList เพื่อให้ตาราง EstimateWorkTimeCard ใช้ได้เลย */
      setAssignList((prev: any) => ({ ...prev, workDetails: formattedRows }));
    } catch (error) {
      console.error("Error fetching daily work details:", error);
      setAssignList((prev: any) => ({ ...prev, workDetails: [] }));
    }
  };

  // วันที่/เวลา เริ่ม-เสร็จ ของโครงการ (estimate_start_date / estimate_end_date)
  // ดึงจาก endpoint เดียวกับที่หน้า BOQ-administration-director-check ใช้บันทึกค่านี้ไว้
  // แล้วคำนวณ estimate_times (HH:mm) เองจากผลต่างของสองวันเวลานี้
  const fetchProjectEstimateTimes = async (serviceReqId?: string) => {
    if (!serviceReqId) return;
    try {
      const res = await callApi<any>(
        `/v1/brc/management-list-by-servicereq_id/${serviceReqId}`,
        "GET"
      );
      if (!res) return;

      const estStartRaw = res?.estimate_start_date ?? null;
      const estEndRaw = res?.estimate_end_date ?? null;

      const estStartDt = parseThaiBuddhistDateTime(estStartRaw);
      const estEndDt = parseThaiBuddhistDateTime(estEndRaw);

      let estimateTimesValue = "";
      if (
        estStartDt.isValid() &&
        estEndDt.isValid() &&
        estEndDt.diff(estStartDt, "minute") >= 0
      ) {
        const diffMin = estEndDt.diff(estStartDt, "minute");
        const hh = Math.floor(diffMin / 60).toString().padStart(2, "0");
        const mm = (diffMin % 60).toString().padStart(2, "0");
        estimateTimesValue = `${hh}:${mm}`;
      }

      // จำนวน (วัน) ที่บันทึกไว้ — ใช้แสดงแทน ชม./นาที ในเคสที่ยังไม่เคยตั้งเวลาจริง
      // (เวลาเริ่ม-สิ้นสุด เป็น 00:00-00:00 หรือ 00:00-23:59)
      const estDaysRaw =
        typeof res?.estimate_days === "number" || typeof res?.estimate_days === "string"
          ? res.estimate_days
          : null;

      setAssignList((prev: any) => ({
        ...prev,
        estimate_start_date: estStartRaw ?? prev?.estimate_start_date,
        estimate_end_date: estEndRaw ?? prev?.estimate_end_date,
        estimate_times: estimateTimesValue || prev?.estimate_times,
        estimate_days: estDaysRaw ?? prev?.estimate_days,
      }));
    } catch (error) {
      console.error("Error fetching project estimate times:", error);
    }
  };

  const fetchSuspensionList = async (serviceReqAssignId: string) => {
    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/suspend-list?serviceReqAssign_id=${serviceReqAssignId}`,
        "GET"
      );

      const suspensionData = res?.data ?? [];
      const formattedSuspensionData = suspensionData.map((item: any) => {
        // แปลงวันที่เริ่มต้น
        const startDate = dayjs(item.suspend_StartDate);
        const startDateBuddhist = startDate.isValid()
          ? startDate.add(543, "year").format("DD/MM/YYYY")
          : "";

        // แปลงวันที่สิ้นสุด (ถ้ามี)
        const endDate = item.suspend_EndDate
          ? dayjs(item.suspend_EndDate)
          : null;
        const endDateBuddhist =
          endDate && endDate.isValid()
            ? endDate.add(543, "year").format("DD/MM/YYYY")
            : "";

        // ตรวจสอบว่าวันที่เริ่มต้นและสิ้นสุดต่างกันหรือไม่
        let displayDate = startDateBuddhist;
        if (endDate && endDate.isValid() && !endDate.isSame(startDate, "day")) {
          displayDate = `${startDateBuddhist} -\n${endDateBuddhist}`;
        }

        // คำนวณเวลา
        const startTime = startDate.format("HH:mm");
        const endTime = endDate ? endDate.format("HH:mm") : "";
        const timeRange = endTime ? `${startTime}-${endTime}` : `${startTime}-`;

        // คำนวณระยะเวลา
        let duration = "";
        if (endDate && endDate.isValid()) {
          const diffMinutes = endDate.diff(startDate, "minute");
          const hours = Math.floor(diffMinutes / 60);
          const minutes = diffMinutes % 60;
          duration = `${hours} ชั่วโมง ${minutes} นาที`;
        }

        return {
          date: displayDate,
          time_range: timeRange,
          duration,
          solution_detail: item.suspend_remark || "",
          remark:
            item.suspend_remark_id === 1
              ? "เบิกอะไหล่"
              : item.suspend_remark_id === 2
              ? "อื่นๆ"
              : "พักงาน",
        };
      });

      setSuspensionList(formattedSuspensionData);
    } catch (error) {
      console.error("Error fetching suspension list:", error);
      setSuspensionList([]);
    }
  };

  const fetchWorkNotes = async (serviceReqAssignId: string) => {
    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/assign-task/list?page=1&perPage=10&serviceReq_assign=${serviceReqAssignId}`,
        "GET"
      );

      const rows = res?.data ?? [];
      const formattedRows = rows.map((item: any) => {
        // ── วันที่ (แปลงเป็น พ.ศ.) ───────────────────────────
        const dObj = dayjs(item.working_date);
        const dateBuddhist = dObj.isValid()
          ? dObj.add(543, "year").format("DD/MM/YYYY")
          : "";

        // ── เวลา ──────────────────────────────────────────────
        const [sh = "00", sm = "00"] = (item.times_start ?? "").split(":");
        const [eh = "00", em = "00"] = (item.times_end ?? "").split(":");
        const timeRange = `${sh}:${sm}-${eh}:${em}`;
        const h = Math.floor(item.total_times);
        const m = Math.round((item.total_times - h) * 100);
        const duration = `${h} ชั่วโมง ${m} นาที`;

        return {
          date: dateBuddhist,
          time_range: timeRange,
          duration,
          solution_detail: item.descriptions,
          remark: item.remark,
        };
      });

      /* เก็บไว้ใน state แยก (ถ้าต้องใช้ที่อื่น) */
      setWorkNotes(formattedRows);

      /* --- สำคัญที่สุด ---  
         ฝังเข้าไปใน assignList เพื่อให้ตาราง EstimateWorkTimeCard ใช้ได้เลย */
      setAssignList((prev: any) => ({ ...prev, workDetails: formattedRows }));
    } catch (err) {
      console.error("Error fetching work notes:", err);
    }
  };

  function parseThaiBuddhistDateTime(s?: string) {
    if (!s) return dayjs(NaN); // คืนค่า invalid

    const clean = String(s).replace("น.", "").trim();
    const m = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
    if (!m) return dayjs(NaN);

    const [, dd, MM, yyyyBuddhist, hh = "00", mm = "00"] = m;
    const gy = String(parseInt(yyyyBuddhist, 10) - 543);

    return dayjs(`${dd}/${MM}/${gy} ${hh}:${mm}`, "DD/MM/YYYY HH:mm", true);
  }

  // ใช้คำนวณจาก assigned_date → finish_date เท่านั้น
  // function elapsedAssignedToFinish(assign: any) {
  //   const start = parseThaiBuddhistDateTime(assign?.assigned_date);
  //   const end = parseThaiBuddhistDateTime(assign?.finish_date);
  //   if (!start.isValid() || !end.isValid()) return '';
  //   return formatDiffLabel(start, end);
  // }

  // เดิมใช้ elapsedAssignedToFinish(assign) → ย้ายไปใช้ calculateElapsedTimeWithOverdue(assign)

  // function elapsedAssignedToFinish(assign: any) {
  //   const start = parseThaiBuddhistDateTime(assign?.assigned_date);
  //   if (!start.isValid()) return '';
  //   // เวลาจบจริง (ถ้ามี)
  //   const endActual = parseThaiBuddhistDateTime(assign?.finish_date);
  //   const endReq = parseThaiBuddhistDateTime(assign?.reqClose_date);
  //   const endEst = parseThaiBuddhistDateTime(assign?.estimate_date);
  //   // เลือกเวลาจบพื้นฐาน: finish > reqClose
  //   let endForDisplay: dayjs.Dayjs | null = null;
  //   if (endActual.isValid()) endForDisplay = endActual;
  //   else if (endReq.isValid()) endForDisplay = endReq;
  //   else return ''; // ยังไม่จบ → ช่องนี้ปล่อยว่างเหมือนเดิม
  //   // เฉพาะเคส start === endActual ให้ใช้ estimate_date แทน (ถ้าอยู่หลัง start)
  //   if (endForDisplay.isSame(start, 'minute') && endEst.isValid() && endEst.isAfter(start)) {
  //     endForDisplay = endEst;
  //   }
  //   return formatDiffLabel(start, endForDisplay);
  // }

  // คืนค่าข้อความเวลา เช่น "2 ชม. 15 น." หรือถ้าเกิน 24 ชม.จะมีวันด้วย
  function formatDiffLabel(start: dayjs.Dayjs, end: dayjs.Dayjs) {
    const mins = end.diff(start, "minute");
    if (!isFinite(mins) || mins < 0) return "";
    const days = Math.floor(mins / 1440);
    const hours = Math.floor((mins % 1440) / 60);
    const minutes = mins % 60;
    const dayPart = days > 0 ? `${days} วัน ` : "";
    return `${dayPart}${hours} ชม. ${minutes} น.`;
  }

  const EstimateWorkTimeCard: React.FC<{
    assignList: any;
    calculateElapsedTimeWithOverdue: (v?: any) => { label: string };
    pdf?: boolean;
    suspensionList?: any[];
  }> = ({
    assignList,
    calculateElapsedTimeWithOverdue,
    pdf,
    suspensionList = [],
  }) => {
    const FZ12 = pdf ? { fontSize: 13 } : undefined;
    const H36 = pdf ? 38 : undefined;
    const border = "1px solid #333";
    const headerBg = "#f2f2f2";

    const Cell: React.FC<{
      w: string;
      center?: boolean;
      bold?: boolean;
      top?: boolean;
      h?: number;
      style?: React.CSSProperties;
      children?: React.ReactNode;
    }> = ({ w, center, bold, h, style, children }) => (
      <div
        style={{
          flex: `0 0 ${w}`,
          border,
          padding: 2,
          // textAlign: center ? 'center' : undefined,
          fontWeight: bold ? "bold" : undefined,
          // height: h,
          textAlign: center ? "center" : "left",
          display: "flex",
          justifyContent: center ? "center" : "flex-start",
          alignItems: top ? "flex-start" : center ? "center" : "flex-start",
          minHeight: h,
          whiteSpace: "pre-wrap",
          paddingBottom: pdf ? "18px" : "2px",
          ...style,
        }}
      >
        {children}
      </div>
    );
    console.log("EstimateWorkTimeCard assignList:", assignList);
    const workDetails = assignList?.workDetails ?? [];
    const suspensionDetails = suspensionList ?? [];

    // รวมข้อมูล work details และ suspension details
    const allDetails = [...workDetails, ...suspensionDetails];
    const rows = allDetails.length ? allDetails : Array(7).fill({});

    const HRow = pdf ? 42 : 32; // ปรับความสูงตามต้องการ (เช่น 60px สำหรับ pdf, 48px สำหรับจอปกติ)

    // ใช้ฟังก์ชันกลางเดียวกับหน้า close-work เพื่อให้คะแนนตรงกัน (คำนวณจาก assigned_date → estimate_date)
    const scoreStartDt = parseThaiBuddhistDateTime(assignList?.assigned_date);
    const scoreEndDt = parseThaiBuddhistDateTime(assignList?.estimate_date);
    const hasValidScoreRange =
      scoreStartDt.isValid() && scoreEndDt.isValid() && scoreEndDt.diff(scoreStartDt, "minute") >= 0;
    const earnedPointV2 = hasValidScoreRange
      ? calculateScoreFromAssignDates(assignList?.assigned_date, assignList?.estimate_date)
      : "";

    // วันที่/เวลา เริ่ม-เสร็จ และ ใช้เวลา (ชม.) แสดงจากค่าประมาณการที่บันทึกไว้
    const estimateStartDateLabel = assignList?.estimate_start_date ?? "";
    const estimateEndDateLabel = assignList?.estimate_end_date ?? "";
    const reqCloseDateLabel = assignList?.reqClose_date ?? "";

    // เคสพิเศษ: เวลาเริ่ม 00:00 และเวลาสิ้นสุดเป็น 00:00 หรือ 23:59
    // (ถือว่ายังไม่เคยตั้งเวลาจริง) ให้แสดง "ใช้เวลา (ชม.)" เป็นจำนวนวันแทน
    // ไม่ใช่ ชม./นาที ตามเวลาจริงที่คำนวณได้ — นอกเหนือจากนี้แสดงตามเดิม
    const extractTimePart = (label: string): string => {
      const parts = String(label || "").trim().split(" ");
      return parts[1] || "";
    };
    const estStartTimePart = extractTimePart(estimateStartDateLabel);
    const estEndTimePart = extractTimePart(estimateEndDateLabel);
    const isUnsetTimeRange =
      estStartTimePart === "00:00" &&
      (estEndTimePart === "00:00" || estEndTimePart === "23:59");

    // ใช้เวลา (ชม.) : แปลง "HH:mm" (เช่น "24:00" = รวม 24 ชม.) เป็น "X วัน XX ชม. XX นาที"
    let estimateTimesLabel = "";
    if (isUnsetTimeRange) {
      const days = assignList?.estimate_days;
      if (days !== null && days !== undefined && days !== "") {
        estimateTimesLabel = `${days} วัน`;
      }
    } else {
      const [estTimesH, estTimesM] = String(assignList?.estimate_times || "")
        .split(":")
        .map((v: string) => parseInt(v, 10));
      if (!Number.isNaN(estTimesH) && !Number.isNaN(estTimesM)) {
        const totalMinutes = estTimesH * 60 + estTimesM;
        const days = Math.floor(totalMinutes / 1440);
        const hours = Math.floor((totalMinutes % 1440) / 60);
        const minutes = totalMinutes % 60;
        estimateTimesLabel = `${days} วัน ${hours.toString().padStart(2, "0")} ชม. ${minutes
          .toString()
          .padStart(2, "0")} นาที`;
      }
    }

    return (
      <div
        style={{
          width: "100%",
          border,
          margin: "16px 0",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* แถวหัวข้อใหญ่ */}
        <div style={{ display: "flex" }}>
          <Cell
            w="76%"
            center
            bold
            h={50}
            style={{ background: headerBg, padding: "8px" }}
          >
            ประมาณการเวลาการซ่อม{" "}
            <span style={{ color: "#888", fontWeight: "normal" }}>
              [ ครึ่งชั่วโมงขึ้นไปนับเป็น 1 คะแนน ]
            </span>
          </Cell>
          <Cell
            w="24%"
            center
            bold
            h={50}
            style={{ background: headerBg, padding: "8px" }}
          >
            ผลการปฏิบัติงาน
          </Cell>
        </div>

        {/* แถวที่ 1: วันที่/เวลา เริ่ม | ใช้เวลา (ชม.) | เวลา (ชม.) */}
        <div style={{ display: "flex" }}>
          <Cell w="50%" h={H36} style={{ ...FZ12, paddingLeft: 8 }}>
            วันที่/เวลา เริ่ม : {estimateStartDateLabel ? `${estimateStartDateLabel} น.` : "-"}
          </Cell>
          <Cell w="26%" h={H36} style={{ ...FZ12, paddingLeft: 8 }}>
            {isUnsetTimeRange ? "ใช้เวลา" : "ใช้เวลา (ชม.)"} : {estimateTimesLabel}
          </Cell>
          <Cell w="12%" center h={H36} style={FZ12}>
            เวลา (ชม.)
          </Cell>
          <Cell w="12%" center h={H36} style={{ ...FZ12, fontSize: pdf ? 10 : 12 }}>
            {reqCloseDateLabel ? (() => {
              const { label } = calculateElapsedTimeWithOverdue({ ...assignList, finish_date: assignList.reqClose_date });
              return label || "";
            })() : ""}
          </Cell>
        </div>

        {/* แถวที่ 2: วันที่/เวลา เสร็จ | คะแนน | คะแนนที่ได้ */}
        <div style={{ display: "flex" }}>
          <Cell w="50%" h={H36} style={{ ...FZ12, paddingLeft: 8 }}>
            วันที่/เวลา เสร็จ : {estimateEndDateLabel ? `${estimateEndDateLabel} น.` : "-"}
          </Cell>
          <Cell w="26%" h={H36} style={{ ...FZ12, paddingLeft: 8 }}>
            คะแนน : {hasValidScoreRange ? earnedPointV2 : ""}
          </Cell>
          <Cell w="12%" center h={H36} style={FZ12}>
            คะแนนที่ได้
          </Cell>
          <Cell w="12%" center h={H36} style={FZ12}>
            {hasValidScoreRange ? earnedPointV2 : ""}
          </Cell>
        </div>

        {/* แถวผู้ดำเนินการซ่อม */}
        <div style={{ display: "flex" }}>
          <Cell h={H36} w="20%" center bold style={{ background: headerBg }}>
            ผู้ดำเนินการซ่อม
          </Cell>
          <Cell h={H36} w="80%" style={{ paddingLeft: 10 }}>
            {Array.isArray(assignList?.staff_list) &&
            assignList.staff_list.length
              ? assignList.staff_list
                  .map((s: any) =>
                    `${s.firstName_th || ""} ${s.lastName_th || ""}`.trim()
                  )
                  .filter(Boolean)
                  .join(", ")
              : Array.isArray(assignList?.supplier_list) &&
                assignList.supplier_list.length
              ? assignList.supplier_list
                  .map((sup: any) => sup.supplier_name)
                  .filter(Boolean)
                  .join(", ")
              : ""}
          </Cell>
        </div>
        <div style={{ display: "flex" }}>
          <Cell h={H36} w="20%" center bold style={{ background: headerBg }}>
            Comment (อธิบายเพิ่มเติม)
          </Cell>
          <Cell h={H36} w="80%" style={{ paddingLeft: 10 }}>
            {assignList?.solution_detail ?? ""}
          </Cell>
        </div>

        {/* แถววันที่ / รวมเวลา / รายละเอียด */}
        <div style={{ display: "flex", background: headerBg, fontWeight: 600 }}>
          <Cell h={H36} w="10%" center>
            ว/ด/ป
          </Cell>
          <Cell w="10%" center>
            เวลา(จาก-ถึง)
          </Cell>
          <Cell w="15%" center>
            รวมเวลา
          </Cell>
          <Cell w="40%" center>
            รายละเอียดการดำเนินการ
          </Cell>
          <Cell w="25%" center>
            หมายเหตุ
          </Cell>
        </div>
        {rows.map((row: any, idx: any) => (
          <div style={{ display: "flex" }} key={idx}>
            <Cell h={HRow} w="10%" center>
              {row.date ?? ""}
            </Cell>
            <Cell h={HRow} w="10%" center>
              {row.time_range ?? ""}
            </Cell>
            <Cell h={HRow} w="15%" center>
              {row.duration ?? ""}
            </Cell>
            <Cell h={HRow} w="40%">
              {row.solution_detail ?? ""}
            </Cell>
            <Cell h={HRow} w="25%">
              {row.remark ?? ""}
            </Cell>
          </div>
        ))}
      </div>
    );
  };

  /** CheckBox: กล่อง 14×14 px, ✓ สีดำ, กล่องขาว
   *  - boxShift  : ขยับทั้งกล่องลง (เฉพาะ pdf)
   *  - tickShift : ขยับสัญลักษณ์ ✓ ภายในกล่อง (เฉพาะ pdf)
   */
  const CheckBox: React.FC<{ checked?: boolean; pdf?: boolean }> = ({
    checked = false,
    pdf = false,
  }) => {
    const boxShift = pdf ? 8 : 0;
    const tickShift = pdf ? -7 : 0;

    return (
      <span
        style={{
          position: "relative",
          display: "inline-block",
          width: 14,
          height: 14,
          border: "2px solid #666",
          borderRadius: 3,
          background: "#fff",
          boxSizing: "border-box",
          marginRight: 6,
          transform: `translateY(${boxShift}px)`,
        }}
      >
        {checked && (
          <span
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(-50%, calc(-50% + ${tickShift}px))`,
              fontSize: 12,
              lineHeight: 1,
              color: "#000",
              userSelect: "none",
            }}
          >
            ✓
          </span>
        )}
      </span>
    );
  };

  const PartListCard: React.FC<{
    rows?: number;
    pdf?: boolean;
    rowsData?: any[];
  }> = ({ rows = 9, pdf, rowsData = [] }) => {
    const displayRows = Math.max(rows, rowsData.length);
    const H38 = pdf ? 38 : undefined;
    const H80 = pdf ? 80 : undefined;
    const border = "1px solid #333";
    const bgMain = "#f5f5f5";
    const Cell: React.FC<{
      col: string;
      row: string;
      bold?: boolean;
      bg?: string;
      h?: number;
      children?: React.ReactNode;
      align?: "left" | "center" | "right";
    }> = ({ col, row, bold, bg, h, children, align = "center" }) => (
      <div
        style={{
          gridColumn: col,
          gridRow: row,
          border,
          background: bg,
          fontWeight: bold ? "bold" : undefined,
          fontSize: pdf ? 13 : 14,
          display: "flex",
          alignItems: "center",
          justifyContent:
            align === "left"
              ? "flex-start"
              : align === "right"
              ? "flex-end"
              : "center",
          padding: 4,
          paddingLeft: align === "left" ? 8 : 4,
          boxSizing: "border-box",
          height: h,
          textAlign: align,
        }}
      >
        {children}
      </div>
    );

    /* layout grid: 7 คอลัมน์ */
    const cols = "12% 25% 10% 14% 13% 13% 13%";

    const headerMainH = 42;
    const headerSubH = 42;
    const bodyH = 100;
    return (
      <div
        style={{
          border,
          display: "grid",
          gridTemplateColumns: cols,
          gridAutoRows: "max-content",
          width: "100%",
        }}
      >
        {/* ① Title */}
        <Cell col="1 / -1" row="1" bg="#f2f2f2" bold h={H38}>
          รายการอะไหล่ที่ทำการซ่อม / เปลี่ยนใหม่
        </Cell>

        {/* ② Header Main (row 2) */}
        <Cell col="1" row="2 / span 2" bg={bgMain} bold h={H80}>
          ว/ด/ป
        </Cell>
        <Cell col="2" row="2 / span 2" bg={bgMain} bold>
          รายการอะไหล่
        </Cell>
        <Cell col="3" row="2 / span 2" bg={bgMain} bold>
          จำนวน
        </Cell>
        <Cell col="4" row="2 / span 2" bg={bgMain} bold>
          บาร์โค้ด
        </Cell>
        {/* “ลงชื่อ” ครอบ 2 คอลัมน์ */}
        <Cell col="5 / 7" row="2" bg={bgMain} bold>
          ลงชื่อ
        </Cell>
        {/* “หมายเหตุ” */}
        <Cell col="7" row="2 / span 2" bg={bgMain} bold>
          หมายเหตุ
        </Cell>

        {/* ③ Header Sub (row 3) */}
        <Cell col="5" row="3" bg={bgMain} bold>
          ผู้อนุมัติการเบิก
        </Cell>
        <Cell col="6" row="3" bg={bgMain} bold>
          ผู้เบิก/ผู้รับอะไหล่
        </Cell>

        {/* ④ Rows (เริ่ม row 4) */}
        {Array.from({ length: displayRows }).map((_, idx) => {
          const row = rowsData[idx]; // มีข้อมูล = object; ถ้าเกิน index = undefined
          const r = 4 + idx; // row index ใน grid

          return (
            <React.Fragment key={idx}>
              <Cell col="1" row={`${r}`} h={bodyH}>
                {row?.create_date ? row.create_date.split(" ")[0] : ""}
              </Cell>
              <Cell col="2" row={`${r}`} h={bodyH} align="left">
                {row?.PartDescription || ""}
              </Cell>
              <Cell col="3" row={`${r}`} h={bodyH}>
                {row?.Qty ?? ""}
              </Cell>
              <Cell col="4" row={`${r}`} h={bodyH} />
              <Cell col="5" row={`${r}`} h={bodyH}>
                {row?.approver_name || ""}
              </Cell>
              <Cell col="6" row={`${r}`} h={bodyH}>
                {row?.requester_name || ""}
              </Cell>
              <Cell col="7" row={`${r}`} h={bodyH} />
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const handleDownloadPdf = async () => {
    if (!page1Ref.current || !page2Ref.current) return;
    setIsPdfMode(true);
    await new Promise((r) => setTimeout(r, 0));

    setIsLoadingPdf(true); // Set loading to true when download starts

    /* ---------- ใหม่: รอทุกฟอนต์โหลด ---------- */
    if ((document as any).fonts && (document as any).fonts.ready) {
      await (document as any).fonts.ready; // <— สำคัญ
    }

    const pdf = new jsPDF({ unit: "px", format: "a4", compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    /* ---------- helper ---------- */
    const capture = async (el: HTMLElement) => {
      let dataUrl: string;
      let imgType: "PNG" | "JPEG";

      // Use html2canvas for all browsers for better compatibility
      if ((document as any).fonts?.ready) {
        await (document as any).fonts.ready;
      }

      const canvas = await html2canvas(el, {
        backgroundColor: "#ffffff",
        scale: 2, // Increased scale for better quality
        useCORS: true,
        allowTaint: true,
      });

      dataUrl = canvas.toDataURL("image/png");
      imgType = "PNG";

      /* scale ไม่ให้เกินหน้า */
      const img = await new Promise<HTMLImageElement>((r) => {
        const i = new Image();
        i.onload = () => r(i);
        i.src = dataUrl;
      });
      const ratio = Math.min((pageW - 1) / img.width, (pageH - 1) / img.height);
      const w = Math.floor(img.width * ratio);
      const h = Math.floor(img.height * ratio);

      return { dataUrl, imgType, w, h, x: (pageW - w) / 2, y: 0 };
    };
    /* -------------------------------- */

    /* หน้า 1 */
    const p1 = await capture(page1Ref.current);
    pdf.addImage(p1.dataUrl, p1.imgType, p1.x, p1.y, p1.w, p1.h);

    /* หน้า 2 */
    pdf.addPage();
    const p2 = await capture(page2Ref.current);
    pdf.addImage(p2.dataUrl, p2.imgType, p2.x, p2.y, p2.w, p2.h);

    try {
      window.open(URL.createObjectURL(pdf.output("blob")), "_blank");
    } finally {
      setIsLoadingPdf(false); // Set loading to false when download finishes (success or error)
      setIsPdfMode(false);
    }
  };

  // const UnderlineField: React.FC<UnderlineFieldProps> = ({ label, value, last_value, afterLabel, width = '100%', align = 'left', }) => (
  //   <>
  //     <style jsx>{`
  //   .noborder {
  //     border: none !important;
  //     background: none !important;
  //     box-shadow: none !important;
  //   }
  // `}</style>
  //     <div className='noborder' style={{
  //       display: 'flex', alignItems: 'center', width, justifyContent:
  //         align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
  //       textAlignLast: align,
  //     }}>
  //       <span className='noborder' style={{ flex: 'none', whiteSpace: 'nowrap' }}>{label}</span>
  //       <span
  //         style={{
  //           border: 'none',
  //           borderBottom: '2px dotted #333',
  //           flex: 1,
  //           marginInline: 8,
  //           minHeight: 30,
  //           padding: '0 4px',
  //           textAlign: 'left',
  //           display: 'inline-block',
  //         }}
  //       >
  //         {value || <>&nbsp;</>}
  //       </span>
  //       {afterLabel && (
  //         <span className="noborder" style={{ flex: 'none', whiteSpace: 'nowrap' }}>{afterLabel}</span>
  //       )}
  //       {last_value && <span className='noborder'>{last_value}</span>}
  //     </div>
  //   </>
  // );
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

      {/* suffix */}
      {afterLabel && <span style={{ whiteSpace: "nowrap" }}>{afterLabel}</span>}
      {last_value && <span>{last_value}</span>}
    </div>
  );

  // const MultilineField: React.FC<UnderlineFieldProps> = ({
  //   label,
  //   value = '',
  //   last_value,
  //   afterLabel,
  //   width = '100%',
  //   align = 'left',
  //   maxCharsPerLine = 32,
  // }) => {
  //   const rawLines = value
  //     .replace(/\r\n/g, '\n')
  //     .split('\n')
  //     .flatMap(chunk => {
  //       /* ตัดตาม maxCharsPerLine  */
  //       const result: string[] = [];
  //       let cur = '';
  //       for (const ch of chunk) {
  //         cur += ch;
  //         if (cur.length >= maxCharsPerLine) {
  //           result.push(cur);
  //           cur = '';
  //         }
  //       }
  //       if (cur) result.push(cur);
  //       return result.length ? result : [''];
  //     });

  //   /* ---------- ② บังคับอย่างน้อย 2 เส้น ---------- */
  //   while (rawLines.length < 2) rawLines.push('');

  //   /* ---------- ③ render ---------- */
  //   return (
  //     <>
  //       {rawLines.map((line, idx) => (
  //         <UnderlineField
  //           key={idx}
  //           label={idx === 0 ? label : ''}
  //           value={line}
  //           last_value={idx === 0 ? last_value : undefined}
  //           afterLabel={idx === 0 ? afterLabel : undefined}
  //           width={width}
  //           align={align}
  //         />
  //       ))}
  //     </>
  //   );
  // };

  function splitByWord(
    text: string,
    firstLimit: number,
    otherLimit: number
  ): string[] {
    const words = text.replace(/\r\n/g, "\n").split(/\s+/); // เอาคำ (ตัดด้วย space/new-line)
    const lines: string[] = [];
    let cur = "";
    let curLimit = firstLimit; // บรรทัดแรกใช้ firstLimit
    words.forEach((w, i) => {
      // จะต่อคำ w เข้า cur ไหวไหม?
      const candidate = cur ? cur + " " + w : w;
      if (candidate.length > curLimit) {
        lines.push(cur.trim()); // เกิน → เก็บ cur เป็นบรรทัดจบ
        cur = w; // เริ่มบรรทัดใหม่ด้วย w
        curLimit = otherLimit; // ตั้ง limit ถัดไป
      } else {
        cur = candidate; // ยังไม่เกิน → ต่อคำ
      }
    });
    if (cur) lines.push(cur.trim()); // เหลือคำค้าง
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

    /* ② บังคับขั้นต่ำ */
    while (lines.length < minLines) lines.push("");

    /* ③ render ทีละบรรทัด (เหมือนเดิม แต่ border-bottom) -------- */
    return (
      <>
        {lines.map((txt, idx) => (
          <div key={idx} style={{ display: "flex", gap: 8, width }}>
            {idx === 0 && label && (
              <span style={{ fontWeight: "bold" }}>{label}</span>
            )}

            <div
              style={{
                flex: 1,
                minHeight: lineHeightPx,
                lineHeight: `${lineHeightPx - 6}px`,
                padding: "0 4px",
                borderBottom: "2px dotted #333", // ใช้ border-bottom ให้ html2canvas เห็น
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

  // Helper function สำหรับแสดงชื่อผู้ดำเนินการ (staff_list หรือ supplier_list)
  function getOperatorNames(assignList: any) {
    if (
      Array.isArray(assignList?.staff_list) &&
      assignList.staff_list.length > 0
    ) {
      return assignList.staff_list
        .map((staff: any) =>
          `${staff.firstName_th || ""} ${staff.lastName_th || ""}`.trim()
        )
        .filter(Boolean)
        .join(", ");
    } else if (
      Array.isArray(assignList?.supplier_list) &&
      assignList.supplier_list.length > 0
    ) {
      return assignList.supplier_list
        .map((supplier: any) => supplier.supplier_name)
        .filter(Boolean)
        .join(", ");
    }
    return "";
  }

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
        {/* ปุ่ม Print */}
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
            disabled={isLoadingPdf} // Disable button when loading
          >
            {isLoadingPdf ? "Generating PDF..." : "Print"}
          </button>

          <button
            className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md"
            onClick={onClose}
            disabled={isLoadingPdf} // Disable close button when loading
          >
            ปิด
          </button>
        </div>

        {/* เนื้อหาเอกสาร */}
        <div
          id="page-1"
          ref={page1Ref}
          style={{
            background: "#fff",
            color: "#000",
            paddingBlock: 60,
            paddingInline: 40,
            fontFamily: "TH SarabunPSK, Arial, sans-serif",
            fontSize: 16,
            border: "none",
            boxShadow: "none",
          }}
        >
          {/* โลโก้ซ้ายบน และ ส่งซ่อมภายนอก */}
          <div
            style={{
              position: "relative",
              minHeight: 50,
              marginBottom: 8,
              border: "none",
              boxShadow: "none",
            }}
          >
            <img
              src={logoDataUrl || "/images/logo/logo.png"}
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
            {/* ส่งซ่อมภายนอก - แสดงเมื่อผู้ดำเนินการมาจาก supplier_list */}
            {Array.isArray(assignList?.supplier_list) &&
              assignList.supplier_list.length > 0 && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: 0,
                    border: "2px solid #dc2626",
                    borderRadius: "4px",
                    padding: "8px 12px",
                    backgroundColor: "#fff",
                    color: "#dc2626",
                    fontWeight: "bold",
                    fontSize: "16px",
                    textAlign: "center",
                    minWidth: "120px",
                    display: "block",
                    alignItems: "stretch",
                    justifyContent: "stretch",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      transform: isPdfMode ? "translateY(-8px)" : "none",
                      lineHeight: isPdfMode ? "1.2" : "normal",
                    }}
                  >
                    ส่งซ่อมภายนอก
                  </span>
                </div>
              )}
          </div>

          {/* ───────────────────────────────── ส่วนที่ 1 ───────────────────────────────── */}
          <div style={{ border: "1px solid #333" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                border: "none",
                boxShadow: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: 8,
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{
                    width: "20%",
                    display: "flex",
                    alignItems: "center",
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <UnderlineField label="เล่มที่" value="" />
                </div>
                <div
                  style={{
                    width: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "bold",
                    fontSize: 18,
                    height: 40,
                    border: "none",
                    boxShadow: "none",
                    paddingTop: 4,
                    paddingBottom: 10,
                    // หรือ padding: '4px 0',
                  }}
                >
                  ใบแจ้งซ่อมและบำรุงรักษา / ติดตั้งอุปกรณ์
                </div>
                <div
                  style={{ width: "30%", border: "none", boxShadow: "none" }}
                >
                  <UnderlineField
                    label="เลขที่"
                    value={
                      section1?.type === 1
                        ? section1?.ticket_no
                        : assignList?.ticket_no_assign !== null || undefined
                        ? assignList?.ticket_no_assign
                        : section1?.ticket_no
                    }
                  />
                </div>
              </div>
            </div>

            {/* ส่วนที่ 1 : ข้อมูลแจ้งซ่อม */}
            <div style={{ borderBlock: "1px solid #333", marginBottom: 8 }}>
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{ width: "70%", border: "none", boxShadow: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    <div
                      style={{
                        background: "#e6f0fa",
                        border: "1px solid #333",
                        padding: 4,
                        fontWeight: "bold",
                        width: "300px",
                        height: "40px",
                        paddingTop: 4,
                        paddingBottom: 10,
                      }}
                    >
                      ส่วนที่ 1 : สำหรับหน่วยงานที่แจ้งซ่อม
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: "30%",
                    marginTop: 8,
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <UnderlineField
                    label="วันที่แจ้ง : "
                    value={assignList?.create_date?.split(" ")[0]}
                  />
                </div>
              </div>

              {/* รายละเอียดผู้แจ้ง */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                  padding: 8,
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{ display: "flex", border: "none", boxShadow: "none" }}
                >
                  <div
                    style={{ width: "40%", border: "none", boxShadow: "none" }}
                  >
                    <UnderlineField
                      label="ชื่อผู้แจ้งซ่อม"
                      value={
                        section1?.type === 1
                          ? assignList?.action_name
                          : assignList?.create_by_name
                      }
                    />
                  </div>
                  <div
                    style={{ width: "30%", border: "none", boxShadow: "none" }}
                  >
                    <UnderlineField
                      label="รหัสพนักงาน :"
                      value={
                        // สำหรับ repair_construction: ใช้ section1.user_code ก่อน ถ้าไม่มีค่อยใช้ assignList.user_part_code
                        section1?.source === 'repair_construction' && section1?.user_code
                          ? section1.user_code
                          : (assignList?.user_part_code || "")
                      }
                    />
                  </div>
                  <div
                    style={{ width: "30%", border: "none", boxShadow: "none" }}
                  >
                    <UnderlineField
                      label="ตำแหน่ง :"
                      value={assignList?.user_positions}
                    />
                  </div>
                </div>
                <div
                  style={{ display: "flex", border: "none", boxShadow: "none" }}
                >
                  <div
                    style={{ width: "40%", border: "none", boxShadow: "none" }}
                  >
                    <UnderlineField
                      label="หน่วยงาน/แผนก"
                      value={assignList?.department_name}
                    />
                  </div>
                  <div
                    style={{ width: "30%", border: "none", boxShadow: "none" }}
                  >
                    <UnderlineField
                      label="ฝ่าย :"
                      value={assignList?.user_part_name}
                    />
                  </div>
                  <div
                    style={{ width: "30%", border: "none", boxShadow: "none" }}
                  >
                    <UnderlineField
                      label="เวลาแจ้ง :"
                      value={assignList?.create_date?.split(" ")[1]}
                      last_value="น."
                    />
                  </div>
                </div>
              </div>

              {/* รายละเอียดการแจ้งซ่อม */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{
                    padding: 8,
                    textAlign: "center",
                    background: "#f5f5f5",
                    border: "1px solid #333",
                    boxShadow: "none",
                  }}
                >
                  <b
                    style={{
                      border: "none",
                      boxShadow: "none",
                      paddingTop: 4,
                      paddingBottom: 10,
                    }}
                  >
                    ระบุรายละเอียดการแจ้งซ่อมและบำรุงรักษา/ติดตั้งอุปกรณ์
                  </b>
                </div>
                {Array.isArray(assignList?.serviceReqList) &&
                assignList.serviceReqList.length > 0 ? (
                  assignList.serviceReqList.map(
                    (item: any, idx: number) => (
                      <React.Fragment key={idx}>
                        <div
                          style={{
                            padding: "4px 8px 0 8px",
                            border: "none",
                            boxShadow: "none",
                            marginBottom: 0,
                          }}
                        >
                          ประเภท: &nbsp;
                          <span style={{ border: "none", boxShadow: "none" }}>
                            {item.type_name}
                          </span>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            padding: "2px 8px 0 8px",
                            border: "none",
                            boxShadow: "none",
                            marginBottom: 0,
                          }}
                        >
                          <div
                            style={{
                              width: "35%",
                              border: "none",
                              boxShadow: "none",
                            }}
                          >
                            <UnderlineField
                              label="หมายเลขทะเบียน"
                              value={item.xVehicleID_c || ""}
                            />
                          </div>
                          <div
                            style={{
                              width: "65%",
                              border: "none",
                              boxShadow: "none",
                            }}
                          >
                            <UnderlineField
                              label="เบอร์ :"
                              value={(() => {
                                const parts: string[] = [];

                                // สำหรับ repair_construction: แสดง EquipID | EquipDescription
                                if (section1?.source === 'repair_construction') {
                                  if (item.EquipID && item.EquipDescription) {
                                    parts.push(`${item.EquipID} | ${item.EquipDescription}`);
                                  } else if (item.EquipID) {
                                    parts.push(item.EquipID);
                                  } else if (item.EquipDescription) {
                                    parts.push(item.EquipDescription);
                                  }
                                } else {
                                  // ค่าหลัก: EquipDescription (ของเก่า)
                                  if (item.EquipDescription) {
                                    parts.push(item.EquipDescription);
                                  }
                                }

                                // ถ้ามีเลขไมล์ทั้งก่อนหน้าและปัจจุบัน (> 0)
                                if (
                                  item.latest_mileage > 0 &&
                                  item.actual_mileage > 0
                                ) {
                                  parts.push(
                                    `เลขไมล์ก่อนหน้า ${item.latest_mileage}`
                                  );
                                  parts.push(
                                    `เลขไมล์ปัจจุบัน ${item.actual_mileage}`
                                  );
                                }
                                // ถ้ามีเลขไมล์ปัจจุบัน (> 0) แต่ก่อนหน้าไม่มี
                                else if (item.actual_mileage > 0) {
                                  parts.push(
                                    `เลขไมล์ปัจจุบัน ${item.actual_mileage}`
                                  );
                                }
                                // ถ้ามีชั่วโมงการทำงาน (> 0) และไม่มีเลขไมล์
                                else if (
                                  item.working_hours > 0 &&
                                  item.latest_mileage === 0 &&
                                  item.actual_mileage === 0
                                ) {
                                  parts.push(
                                    `ชั่วโมงการทำงาน ${item.working_hours}`
                                  );
                                }

                                return parts.join(" | ");
                              })()}
                            />
                          </div>
                        </div>
                        <div
                          style={{
                            padding: "2px 8px 8px 8px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 2,
                            marginBottom: 0,
                            border: "none",
                            boxShadow: "none",
                          }}
                        >
                          <MultilineField
                            label="➤ รายละเอียดของปัญหาที่แจ้งซ่อม"
                            value={(() => {
                              const repairNames = Array.isArray(
                                item.repair_list
                              )
                                ? item.repair_list
                                    .map((r: any) => r.repair_list_name)
                                    .filter(Boolean)
                                    .join(", ")
                                : "";
                              if (item.problem_detail && repairNames) {
                                return `${item.problem_detail} (${repairNames})`;
                              }
                              if (item.problem_detail)
                                return item.problem_detail;
                              return repairNames;
                            })()}
                            firstLineLimit={100}
                            otherLineLimit={142}
                          />
                        </div>
                      </React.Fragment>
                    )
                  )
                ) : Array.isArray(assignList?.serviceReqList) &&
                  assignList.serviceReqList.length > 0 ? (
                  assignList.serviceReqList.map((item: any, idx: number) => (
                    <React.Fragment key={idx}>
                      <div
                        style={{
                          padding: "4px 8px 0 8px",
                          border: "none",
                          boxShadow: "none",
                          marginBottom: 0,
                        }}
                      >
                        ประเภท: &nbsp;
                        <span style={{ border: "none", boxShadow: "none" }}>
                          {item.repair_type_name}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          padding: "2px 8px 0 8px",
                          border: "none",
                          boxShadow: "none",
                          marginBottom: 0,
                        }}
                      >
                        <div
                          style={{
                            width: "35%",
                            border: "none",
                            boxShadow: "none",
                          }}
                        >
                          <UnderlineField
                            label="หมายเลขทะเบียน"
                            value={item.xVehicleID_c || ""}
                          />
                        </div>
                        <div
                          style={{
                            width: "65%",
                            border: "none",
                            boxShadow: "none",
                          }}
                        >
                          {/* <UnderlineField label="เบอร์ :" value={item.EquipDescription || ''} /> */}
                          <UnderlineField
                            label="เบอร์ :"
                            value={(() => {
                              const parts: string[] = [];

                              // สำหรับ repair_construction: แสดง EquipID | EquipDescription
                              if (section1?.source === 'repair_construction') {
                                if (item.EquipID && item.EquipDescription) {
                                  parts.push(`${item.EquipID} | ${item.EquipDescription}`);
                                } else if (item.EquipID) {
                                  parts.push(item.EquipID);
                                } else if (item.EquipDescription) {
                                  parts.push(item.EquipDescription);
                                }
                              } else {
                                // ค่าหลัก: EquipDescription (ของเก่า)
                                if (item.EquipDescription) {
                                  parts.push(item.EquipDescription);
                                }
                              }

                              // ถ้ามีเลขไมล์ทั้งก่อนหน้าและปัจจุบัน (> 0)
                              if (
                                item.latest_mileage > 0 &&
                                item.actual_mileage > 0
                              ) {
                                parts.push(
                                  `เลขไมล์ก่อนหน้า ${item.latest_mileage}`
                                );
                                parts.push(
                                  `เลขไมล์ปัจจุบัน ${item.actual_mileage}`
                                );
                              }
                              // ถ้ามีเลขไมล์ปัจจุบัน (> 0) แต่ก่อนหน้าไม่มี
                              else if (item.actual_mileage > 0) {
                                parts.push(
                                  `เลขไมล์ปัจจุบัน ${item.actual_mileage}`
                                );
                              }
                              // ถ้ามีชั่วโมงการทำงาน (> 0) และไม่มีเลขไมล์
                              else if (
                                item.working_hours > 0 &&
                                item.latest_mileage === 0 &&
                                item.actual_mileage === 0
                              ) {
                                parts.push(
                                  `ชั่วโมงการทำงาน ${item.working_hours}`
                                );
                              }

                              return parts.join(" | ");
                            })()}
                          />
                        </div>
                      </div>
                      <div
                        style={{
                          padding: "2px 8px 8px 8px",
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                          marginBottom: 0,
                          border: "none",
                          boxShadow: "none",
                        }}
                      >
                        <MultilineField
                          label="➤ รายละเอียดของปัญหาที่แจ้งซ่อม"
                          value={(() => {
                            const repairNames = Array.isArray(item.repair_list)
                              ? item.repair_list
                                  .map((r: any) => r.repair_list_name)
                                  .filter(Boolean)
                                  .join(", ")
                              : "";
                            if (item.problem_detail && repairNames) {
                              return `${item.problem_detail} (${repairNames})`;
                            }
                            if (item.problem_detail) return item.problem_detail;
                            return repairNames;
                          })()}
                          firstLineLimit={100}
                          otherLineLimit={142}
                        />
                      </div>
                    </React.Fragment>
                  ))
                ) : (
                  <>
                    <div
                      style={{ padding: 8, border: "none", boxShadow: "none" }}
                    >
                      ระบุประเภท
                    </div>
                    <div
                      style={{
                        display: "flex",
                        padding: 8,
                        border: "none",
                        boxShadow: "none",
                      }}
                    >
                      <div
                        style={{
                          width: "35%",
                          border: "none",
                          boxShadow: "none",
                        }}
                      >
                        <UnderlineField label="หมายเลขทะเบียน" value={""} />
                      </div>
                      <div
                        style={{
                          width: "65%",
                          border: "none",
                          boxShadow: "none",
                        }}
                      >
                        <UnderlineField label="เบอร์ :" value={""} />
                      </div>
                    </div>
                    <div
                      style={{
                        padding: 8,
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        marginBottom: 8,
                        border: "none",
                        boxShadow: "none",
                      }}
                    >
                      <UnderlineField
                        label="➤ รายละเอียดของปัญหาที่แจ้งซ่อม"
                        value={""}
                      />
                      <UnderlineField label="" value=" " />
                    </div>
                  </>
                )}

                <div
                  style={{
                    marginTop: 16,
                    marginRight: 10,
                    marginBottom: 10,
                    display: "flex",
                    justifyContent: "end",
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      justifyContent: "end",
                      minWidth: "100%",
                      width: "auto",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    <span
                      style={{
                        minWidth: "40%",
                        border: "none",
                        boxShadow: "none",
                      }}
                    >
                      <UnderlineField
                        label="ลงชื่อผู้อนุมัติการซ่อม"
                        value={assignList?.approve_by_step2_name ?? ""}
                      />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ───────────────────────────────── ส่วนที่ 2 ───────────────────────────────── */}
            <div style={{ marginBottom: 8 }}>
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{ width: "50%", border: "none", boxShadow: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    <div
                      style={{
                        background: "#ffe6cc",
                        border: "1px solid #333",
                        padding: 4,
                        fontWeight: "bold",
                        width: "300px",
                        height: "40px",
                      }}
                    >
                      ส่วนที่ 2 : สำหรับผู้ดำเนินการ
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: "50%",
                    marginTop: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <UnderlineField
                    label="วันที่"
                    value={
                      assignList?.is_retroact === 1
                        ? assignList?.assigned_date?.split(" ")[0] +
                          " [แจ้งซ่อมย้อนหลัง]"
                        : assignList?.assigned_date?.split(" ")[0]
                    }
                  />
                  <UnderlineField
                    label="ผจก.แผนก/หัวหน้า"
                    value={assignList?.assigned_by_name ?? ""}
                  />
                </div>
              </div>

              {/* การวิเคราะห์ & คำสั่ง */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{
                    padding: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <MultilineField
                    label="การวิเคราะห์"
                    value={assignList?.diagnosis}
                    firstLineLimit={120}
                    otherLineLimit={142}
                  />
                </div>

                <div
                  style={{
                    padding: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <MultilineField
                    label="คำสั่งให้ดำเนินการซ่อม"
                    value={assignList?.carry_out_repairs}
                    firstLineLimit={120}
                    otherLineLimit={142}
                  />
                </div>
              </div>

              <EstimateWorkTimeCard
                assignList={assignList}
                calculateElapsedTimeWithOverdue={
                  calculateElapsedTimeWithOverdue
                }
                pdf={isPdfMode}
                suspensionList={suspensionList}
              />

              <div
                style={{
                  marginTop: 16,
                  marginRight: 10,
                  marginBottom: 10,
                  display: "flex",
                  justifyContent: "end",
                  border: "none",
                  boxShadow: "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    justifyContent: "end",
                    minWidth: "100%",
                    width: "auto",
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  <span
                    style={{
                      minWidth: "40%",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    <UnderlineField
                      label="ลงชื่อ"
                      value={getOperatorNames(assignList).split(",")[0] || ""}
                      last_value="ผู้ปฏิบัติงาน (ส่งงาน) "
                    />
                  </span>
                  <span
                    style={{
                      minWidth: "24%",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    <UnderlineField
                      label="ว/ด/ป"
                      value={
                        assignList?.finish_date
                          ? assignList.finish_date.split(" ")[0]
                          : ""
                      }
                    />
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div
            style={{
              fontSize: 12,
              marginTop: 8,
              border: "none",
              boxShadow: "none",
            }}
          >
            FM-MR-31, Rev.04, 31/08/60
          </div>
        </div>

        <div
          id="page-2"
          ref={page2Ref}
          style={{
            background: "#fff",
            color: "#000",
            paddingBlock: 60,
            paddingInline: 40,
            fontFamily: "TH SarabunPSK, Arial, sans-serif",
            fontSize: 16,
            border: "none",
            boxShadow: "none",
          }}
        >
          <div
            style={{
              position: "relative",
              minHeight: 50,
              marginBottom: 8,
              border: "none",
              boxShadow: "none",
            }}
          >
            <img
              src={logoDataUrl || "/images/logo/logo.png"}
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
            {/* ส่งซ่อมภายนอก - แสดงเมื่อผู้ดำเนินการมาจาก supplier_list */}
            {Array.isArray(assignList?.supplier_list) &&
              assignList.supplier_list.length > 0 && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: 0,
                    border: "2px solid #dc2626",
                    borderRadius: "4px",
                    padding: "8px 12px",
                    backgroundColor: "#fff",
                    color: "#dc2626",
                    fontWeight: "bold",
                    fontSize: "16px",
                    textAlign: "center",
                    minWidth: "120px",
                    display: "block",
                    alignItems: "stretch",
                    justifyContent: "stretch",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      transform: isPdfMode ? "translateY(-8px)" : "none",
                      lineHeight: isPdfMode ? "1.2" : "normal",
                    }}
                  >
                    ส่งซ่อมภายนอก
                  </span>
                </div>
              )}
          </div>

          <PartListCard rows={9} pdf={isPdfMode} rowsData={section2Data} />

          <div
            style={{
              fontSize: 12,
              marginTop: 12,
              background: "#eeece1",
              border: "none",
              boxShadow: "none",
              padding: "10px ",
            }}
          >
            <p
              style={{
                fontWeight: "bold",
                textDecorationLine: "underline",
                border: "none",
                boxShadow: "none",
              }}
            >
              คำชี้แจง
            </p>
            <ol
              style={{
                paddingLeft: 16,
                margin: 0,
                border: "none",
                boxShadow: "none",
              }}
            >
              <li style={{ border: "none", boxShadow: "none" }}>
                1. ส่วนที่ 1 ผู้แจ้งซ่อมต้องบันทึกรายละเอียดให้ครบถ้วน
              </li>
              <li style={{ border: "none", boxShadow: "none" }}>
                2. ส่วนที่ 2
                กำหนดให้ผู้จัดการแผนกหรือหัวหน้าหน่วยงานที่รับผิดชอบดำเนินการวินิจฉัยและประมาณการระยะเวลาดำเนินการพร้อมทั้งออกคำสั่งแล้วมอบหมาย
                งานให้กับผู้รับผิดชอบใต้บังคับบัญชาปฏิบัติ
              </li>
              <li style={{ border: "none", boxShadow: "none" }}>
                3. การเบิกอะไหล่
                กำหนดให้ผู้จัดการแผนกหรือหัวหน้าหน่วยงานที่รับผิดชอบดำเนินการอนุมัติเบิกทุกครั้ง
                (ทั้งผู้ขอเบิกและสโตร์)
              </li>
              <li style={{ border: "none", boxShadow: "none" }}>
                4. ใบแจ้งซ่อม 1 ใบต้องปิดจบงานให้ได้ภายใน 2วัน
                (นับจากวันที่พิจารณาในส่วนที่ 2){" "}
                <span
                  style={{
                    textDecorationLine: "underline",
                    border: "none",
                    boxShadow: "none",
                  }}
                >
                  ยกเว้นงานประเภทโครงการ
                </span>
              </li>
              <li style={{ border: "none", boxShadow: "none" }}>
                5. เกณฑ์การให้คะแนนพิจารณา จาก คุณภาพของงาน (40%), เวลาดำเนินงาน
                (40%), และการเอาใจใส่งาน (20%)
              </li>
            </ol>
          </div>

          {/* ──────────────────────────────── ส่วนที่ 3 และท้ายกระดาษ ──────────────────────────────── */}
          <div
            style={{
              border: "1px solid #333",
              display: "flex",
              marginBottom: 0,
              marginTop: 10,
            }}
          >
            {/* ช่องที่ 1: ฝั่งซ้าย */}
            <div
              style={{
                width: "33.33%",
                borderRight: "1px solid #333",
                padding: 8,
              }}
            >
              <div
                style={{
                  background: "#a5a5a5",
                  border: "1px solid #333",
                  padding: 4,
                  fontWeight: "bold",
                  marginBottom: 8,
                  textAlign: "center",
                  width: "300px",
                  height: "40px",
                }}
              >
                ส่วนที่ 3 : สำหรับหัวหน้าฯ ตรวจรับงาน
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <CheckBox checked={isAccepted} pdf={isPdfMode} />
                <span>ยอมรับ ดำเนินการเสร็จสมบูรณ์</span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <CheckBox pdf={isPdfMode} />
                <span>ยอมรับ แต่ยังไม่สมบูรณ์</span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <CheckBox checked={isRejected} pdf={isPdfMode} />
                <span>ไม่ยอมรับ ควรแก้ไขใหม่</span>
              </div>
              {assignList?.rejectClose_reson ? (
                <div
                  style={{ marginTop: 8, border: "none", boxShadow: "none" }}
                >
                  <MultilineField
                    label="Comment"
                    value={assignList?.rejectClose_reson}
                  />
                </div>
              ) : (
                <div
                  style={{ marginTop: 8, border: "none", boxShadow: "none" }}
                >
                  <MultilineField label="Comment" value={""} />
                </div>
              )}
            </div>

            {/* ช่องที่ 2: ตรงกลาง */}
            <div
              style={{
                width: "33.33%",
                borderRight: "1px solid #333",
                padding: 8,
                alignContent: "end",
              }}
            >
              <UnderlineField
                label="ลงชื่อ"
                value={""}
                afterLabel="ผู้ตรวจรับงาน"
              />
              <UnderlineField
                label="("
                value={assignList?.assigned_by_name ?? ""}
                align="center"
                afterLabel=")"
              />
              <UnderlineField
                label="วันที่"
                value={
                  assignList?.reqClose_date
                    ? assignList.reqClose_date.split(" ")[0]
                    : ""
                }
                align="center"
              />
            </div>

            {/* ช่องที่ 3: ขวาสุด */}
            <div style={{ width: "33.33%", padding: 8, alignContent: "end" }}>
              <UnderlineField
                label="ลงชื่อ"
                value={""}
                afterLabel="ผู้ส่งมอบงาน"
              />
              <UnderlineField
                label="("
                value={getOperatorNames(assignList).split(",")[0] || ""}
                align="center"
                afterLabel=")"
              />
              <UnderlineField
                label="วันที่"
                value={
                  assignList?.finish_date
                    ? assignList.finish_date.split(" ")[0]
                    : ""
                }
                align="center"
              />
            </div>
          </div>

          <div
            style={{
              fontSize: 12,
              marginTop: 8,
              border: "none",
              boxShadow: "none",
            }}
          >
            FM-MR-31, Rev.04, 31/08/60
          </div>
        </div>
      </div>
    </Modal>
  );
}
