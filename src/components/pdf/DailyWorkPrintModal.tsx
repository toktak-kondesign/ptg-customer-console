"use client";
import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { Modal } from "@/components/ui/modal";
import jsPDF from "jspdf";
import callApi, { API_BASE_URL } from "@/services/api";
import dayjs from "dayjs";
import html2canvas from "html2canvas";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { formatDate } from "@/utils/dateUtils";

// --- INTERFACES ---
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
  supplier_name: string;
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
  project_note: any;
  problem_detail: string;
  project_name: any;
  project_code: any;
  EquipID: string;
  EquipDescription: string;
  EquipLocation: any;
  equip_location: any;
  project_id: any;
  engineerName: string;
  foremanName: string;
  head_technician: string;
  company_name: any;
  close_date: any;
  close_by: any;
  close_by_name: any;
  fullAddress: any;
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

// --- STATIC DATA ---
const WEATHER_OPTIONS = [
  {
    value: "1",
    label: "แจ่มใส",
    style: { backgroundColor: "#fde047", color: "#111827" },
  }, // yellow-300
  {
    value: "2",
    label: "มีเมฆเล็กน้อย",
    style: { backgroundColor: "#9ca3af", color: "#ffffff" },
  }, // gray-400
  {
    value: "3",
    label: "ฝนตกน้อย",
    style: { backgroundColor: "#60a5fa", color: "#ffffff" },
  }, // blue-400
  {
    value: "4",
    label: "ฝนตกหนัก",
    style: { backgroundColor: "#ef4444", color: "#ffffff" },
  }, // red-500
];

const UNITS = [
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

const formatTimeInput = (value: string) => {
  const v = value.replace(/\D/g, "").slice(0, 4);
  if (v.length >= 4) {
    return `${v.slice(0, 2)}:${v.slice(2, 4)}`;
  }
  return v;
};

// --- SHARED COMPONENT ---
const DailyWorkDetailView = ({
  data,
  project,
  formattedRequestDate,
  weather,
  activeDailyWorkTab,
  workCategories,
  isPrintMode = false,
}: {
  data: DailyWorkRecord;
  project: ServiceReq | undefined;
  formattedRequestDate: string;
  weather: any;
  activeDailyWorkTab: "worker" | "engineer" | "safety";
  setActiveDailyWorkTab?: (tab: "worker" | "engineer" | "safety") => void;
  workCategories: SelectOption[];
  isPrintMode?: boolean;
}) => {
  if (!data) return null;

  const totalLaborCost = data.technicians.reduce(
    (sum, row) => sum + row.labor_costs_day,
    0,
  );

  const tableBorderClass = "border border-[#9ca3af]";
  const tableHeaderBg = "bg-[#E5E7EB]";

  return (
    <div
      className={`font-sarabun w-full bg-[#ffffff] text-[#000000] ${
        isPrintMode ? "p-4" : "p-4"
      }`}
      style={{ backgroundColor: "#ffffff", color: "#000000" }}
    >
      <div
        className={`rounded-lg bg-[#ffffff] text-sm ${
          !isPrintMode ? "border border-[#e5e7eb] p-8 shadow" : ""
        }`}
      >
        <div className="space-y-6">
          {/* Header & Date */}
          <div className="print-break-avoid mt-4 mb-4 flex items-center justify-between border-b border-[#d1d5db] bg-[#E5E7EB] px-2">
            <div className="flex w-full items-center gap-4 rounded-sm py-2 text-lg">
              <label className="font-bold">การปฏิบัติงานประจำวัน</label>
            </div>

            <div className="flex w-full items-center justify-end gap-4 rounded-sm py-2 text-lg">
              <label className="font-bold">
                วันที่ : {formattedRequestDate}
              </label>
            </div>
          </div>

          {/* Project Information */}
          <div className="print-break-avoid">
            <div className="mt-4 mb-4 flex items-center justify-between border-b border-[#d1d5db]">
              <div className="flex justify-between py-2 text-lg font-bold">
                <label className="font-bold">ข้อมูลโครงการ</label>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="space-y-1 py-1">
                <div>
                  <span className="text-sm font-bold text-[#16a34a]">
                    เลขที่แจ้งซ่อม:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.ticket_no}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    อุปกรณ์:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {`${project?.EquipID} | ${project?.EquipDescription}`}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    โครงการหลัก:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.project_name}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    ชื่อโครงการ:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.problem_detail}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    รายละเอียดเพิ่มเติม:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.project_note || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    สถานที่หน่วยงาน:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.EquipLocation || "-"}
                  </span>
                </div>
                <br />
                <span className="font-bold text-[#374151]">ผู้ควบคุมงาน</span>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    วิศวกร:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.engineerName || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    หัวหน้างาน:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.foremanName || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-bold text-[#374151]">
                    หัวหน้าช่าง:
                  </span>
                  <span className="ml-2 text-sm text-[#111827]">
                    {project?.head_technician || "-"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="print-break-avoid mt-4 mb-4 flex items-center justify-between border-b border-[#d1d5db]">
            <div className="flex justify-between py-2 text-lg font-bold">
              <label className="font-bold">
                {activeDailyWorkTab === "worker"
                  ? "การปฏิบัติงานของช่าง"
                  : "วิศวกรตรวจงานผู้รับเหมา"}
              </label>
            </div>
          </div>

          {/* --- WORKER TAB CONTENT --- */}
          {activeDailyWorkTab === "worker" && (
            <div className="mt-4 mb-4">
              {/* Technician Table */}
              {data.technicians?.length > 0 && (
                <div className="print-break-avoid mt-4 overflow-x-auto">
                  <table
                    className={`w-full border-collapse ${tableBorderClass} text-xs`}
                  >
                    <thead className={tableHeaderBg}>
                      <tr>
                        <th
                          rowSpan={2}
                          className={`${tableBorderClass} w-[5%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          ลำดับ
                        </th>
                        <th
                          rowSpan={2}
                          className={`${tableBorderClass} w-[20%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          รายชื่อ
                        </th>
                        <th
                          rowSpan={2}
                          className={`${tableBorderClass} w-[10%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          ค่าแรง
                        </th>
                        <th
                          colSpan={2}
                          className={`${tableBorderClass} w-[20%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          เวลาทำงานปกติ
                        </th>
                        <th
                          colSpan={2}
                          className={`${tableBorderClass} w-[20%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          ต่อ OT
                        </th>
                        <th
                          rowSpan={2}
                          className={`${tableBorderClass} w-[10%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          จำนวน ชม.
                        </th>
                        <th
                          rowSpan={2}
                          className={`${tableBorderClass} w-[15%] px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          ค่าแรง / กิจกรรม
                        </th>
                      </tr>
                      <tr>
                        <th
                          className={`${tableBorderClass} px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          เริ่ม
                        </th>
                        <th
                          className={`${tableBorderClass} px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          สิ้นสุด
                        </th>
                        <th
                          className={`${tableBorderClass} px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          เริ่ม
                        </th>
                        <th
                          className={`${tableBorderClass} px-2 py-2 text-center`}
                          style={{
                            textAlign: "center",
                            verticalAlign: "middle",
                          }}
                        >
                          สิ้นสุด
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.technicians.map((row, index) => (
                        <tr
                          key={row.running_no}
                          className={
                            index % 2 === 0 ? "bg-[#ffffff]" : "bg-[#f9fafb]"
                          }
                        >
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {index + 1}
                          </td>
                          <td className={`${tableBorderClass} px-2 py-2`}>
                            {row.staff_name}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {row.labor_costs}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {formatTimeInput(row.start_time)}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {formatTimeInput(row.end_time)}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {formatTimeInput(row.start_ot_time)}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {formatTimeInput(row.end_ot_time)}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-center`}
                          >
                            {row.working_hours &&
                            row.working_hours > 0 &&
                            row.working_hours < 0.3
                              ? parseInt(
                                  row?.working_hours
                                    .toFixed(2)
                                    .replace("0.", ""),
                                ) + " นาที"
                              : row.working_hours}
                          </td>
                          <td
                            className={`${tableBorderClass} px-2 py-2 text-right`}
                          >
                            {row.labor_costs_day.toLocaleString("th-TH", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-[#e5e7eb] font-bold">
                        <td
                          colSpan={8}
                          className={`${tableBorderClass} px-2 py-2 text-center`}
                        >
                          รวม
                        </td>
                        <td
                          className={`${tableBorderClass} px-2 py-2 text-right`}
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
              )}

              <div className="print-break-avoid mt-4 mb-4 flex items-center justify-between border-b border-[#d1d5db]">
                <div className="flex justify-between py-2 text-lg font-bold">
                  <label className="font-bold">รายละเอียดการปฏิบัติงาน</label>
                </div>
              </div>

              <div className="print-break-avoid mt-2">
                <h5 className="text-md mb-3 flex items-center gap-2 font-bold">
                  สภาพอากาศ :
                  <span
                    className="rounded border px-2 py-2"
                    style={weather?.style || {}}
                  >
                    {weather?.label || "-"}
                  </span>
                </h5>

                {/* Pre-Op Images */}
                <h5 className="text-md mb-3 font-bold">
                  รูปภาพก่อนการปฏิบัติงาน
                </h5>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                  {data.preOperation_image_array.map((image, index) => (
                    <div
                      key={`pre-${index}`}
                      className="relative aspect-square break-inside-avoid overflow-hidden rounded-lg border border-[#d1d5db]"
                    >
                      <img
                        src={image}
                        alt={`Pre-Op ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Work Records List */}
              {data.workRecordsList.map((record, recordIndex) => {
                return (
                  <div
                    key={`record-${recordIndex}`}
                    className="print-break-avoid mt-6 break-inside-avoid border-t border-[#e5e7eb] pt-4"
                  >
                    {/* Header Work List */}
                    <div
                      className="mb-0 rounded-t-md p-2 text-white"
                      style={{ backgroundColor: "#06b6d4" }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">
                          หมวดงาน:{" "}
                          {workCategories.find(
                            (c) => String(c.id) === String(record.cate_id),
                          )?.text || "-"}
                        </span>
                        <div className="flex items-center gap-4 text-sm">
                          <span>
                            ปริมาณ:{" "}
                            <span className="text-lg font-bold">
                              {record.work_qty}
                            </span>{" "}
                            {record.units}
                          </span>
                          <span className="text-[#fef08a]">
                            ความคืบหน้า:{" "}
                            <span className="text-lg font-bold">
                              {record.progress}%
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-3 rounded-b-md border border-t-0 border-[#e5e7eb] bg-[#f9fafb] p-4">
                      <p className="text-sm leading-relaxed whitespace-pre-line text-[#1f2937]">
                        {record.description || "-"}
                      </p>
                    </div>

                    {/* Post-Op Images */}
                    <h5 className="text-md mb-2 font-bold">
                      รูปภาพหลังการปฏิบัติงาน
                    </h5>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                      {record.afterWork_image_array.map((image, imgIndex) => (
                        <div
                          key={`post-${recordIndex}-${imgIndex}`}
                          className="relative aspect-square break-inside-avoid overflow-hidden rounded-lg border border-[#d1d5db]"
                        >
                          <img
                            src={image}
                            alt={`Post-Op ${recordIndex}-${imgIndex}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* --- ENGINEER TAB CONTENT --- */}
          {activeDailyWorkTab === "engineer" && (
            <div className="mt-4 mb-4">
              <div className="print-break-avoid">
                <h4 className="mt-4 mb-2 border-b border-[#e5e7eb] pb-1 text-lg font-bold">
                  รายละเอียดการปฏิบัติงาน
                </h4>
                <div className="mb-4 rounded border border-[#86efac] bg-[#f0fdf4] px-3 py-2">
                  <span className="font-bold">บริษัท:</span>{" "}
                  {data?.supplier_name}
                </div>

                {/* Pre-Op Images */}
                <h5 className="text-md mb-3 font-bold">
                  รูปภาพก่อนการปฏิบัติงาน
                </h5>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                  {data.preOperation_image_array.map((image, index) => (
                    <div
                      key={`pre-eng-${index}`}
                      className="relative aspect-square overflow-hidden rounded-lg border border-[#d1d5db]"
                    >
                      <img
                        src={image}
                        alt={`Pre-Op ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Work Records */}
              {data.workRecordsList.map((record, recordIndex) => {
                return (
                  <div
                    key={`eng-record-${recordIndex}`}
                    className="print-break-avoid mt-6 break-inside-avoid border-t border-[#e5e7eb] pt-4"
                  >
                    <div
                      className="mb-0 rounded-t-md p-2 text-white"
                      style={{ backgroundColor: "#0891b2" }} // cyan-600
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">
                          หมวดงาน:{" "}
                          {workCategories.find(
                            (c) => String(c.id) === String(record.cate_id),
                          )?.text || "-"}
                        </span>
                        <div className="flex items-center gap-4 text-sm">
                          <span>
                            ปริมาณ: {record.work_qty}{" "}
                            {
                              UNITS.find(
                                (u) => String(u.id) === String(record.units),
                              )?.name
                            }
                          </span>
                          <span className="text-[#fef08a]">
                            ความคืบหน้า: {record.progress}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mb-3 rounded-b-md border border-t-0 border-[#e5e7eb] bg-[#f9fafb] p-4">
                      <p className="text-sm whitespace-pre-line text-[#1f2937]">
                        {record.description}
                      </p>
                    </div>
                    <h5 className="text-md mb-2 font-bold">
                      รูปภาพหลังการปฏิบัติงาน
                    </h5>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                      {record.afterWork_image_array.map((image, imgIndex) => (
                        <div
                          key={`eng-post-${recordIndex}-${imgIndex}`}
                          className="relative aspect-square overflow-hidden rounded-lg border border-[#d1d5db]"
                        >
                          <img
                            src={image}
                            alt={`Post-Op ${recordIndex}-${imgIndex}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---
export default function DailyWorkPrintModal({
  isOpen,
  onClose,
  data = {},
}: PrintModalProps) {
  const printContentRef = useRef<HTMLDivElement>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);
  const [isPdfMode, setIsPdfMode] = useState(false);

  const id = data?.work_id as string;
  const [project, setProject] = useState<ServiceReq>();
  const [activeDailyWorkTab, setActiveDailyWorkTab] = useState<
    "worker" | "engineer" | "safety"
  >("worker");
  const [workCategories, setWorkCategories] = useState<SelectOption[]>([]);
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>("");
  const [weather, setWeather] = useState<any>("");
  const [dailyWorkData, setDailyWorkData] = useState<DailyWorkRecord>();

  // --- Fetch Data ---
  useEffect(() => {
    const fetchViewData = async () => {
      if (!id) return;
      try {
        const data = await callApi<DailyWorkRecord>(
          `${API_BASE_URL}/v1/daily-work-record/view/${id}`,
          "GET",
        );
        if (data) {
          setFormattedRequestDate(formatDate(data.work_date));
          setDailyWorkData(data);
          const selectedWeather = WEATHER_OPTIONS.find(
            (option) => option.value === String(data.weather),
          );
          setWeather(selectedWeather);
          if (data.serviceReq_id) {
            loadType(data.serviceReq_id);
          }
          loadProjectOptions(data?.serviceReq_id);

          // --- LOGIC TO HIDE/SHOW TABS ---
          if (data.technicians.length > 0) {
            setActiveDailyWorkTab("worker");
          } else {
            setActiveDailyWorkTab("engineer");
          }
        }
      } catch (error) {
        console.error("Error loading view data:", error);
      }
    };
    fetchViewData();
  }, [id]);

  const loadProjectOptions = (code: string) => {
    callApi<ServiceReq[]>(
      `${API_BASE_URL}/v1/select/serviceReq-daily-work`,
      "POST",
      {
        search: "",
        length: "-1",
        close_condition: true,
      },
    ).then((data) => {
      // Look for the item that matches the code
      const selectedProject = data.find((item) => item.serviceReq_id === code);

      // Set the state only if the project is found
      if (selectedProject) {
        setProject(selectedProject);
      } else {
        console.warn(`Project with ID ${code} not found.`);
      }
    });
  };

  const loadType = (id: string) => {
    callApi<SelectOption[]>(
      `${API_BASE_URL}/v1/select/PJserviceReqBOQL2`,
      "POST",
      {
        search: "",
        serviceReq_id: id,
      },
    ).then((data) => {
      setWorkCategories(data);
    });
  };

  // --- PAGE BREAK HELPER (AGGRESSIVE FIX) ---
  const handleAutoPageBreak = () => {
    const printContent = printContentRef.current;
    if (!printContent) return;

    // 1. Reset margins from previous prints
    const elements = printContent.querySelectorAll(".print-break-avoid");
    elements.forEach((el: any) => {
      el.style.marginTop = "0px";
    });

    // 2. Define Page Constants
    // A4 height @ 1024px width is approx 1448px.
    // We set this LOW (1100) to create a large "Safety Zone" at the bottom.
    const PAGE_HEIGHT = 1365;

    let pageHeightAccumulator = 0;

    elements.forEach((el: any) => {
      const elementHeight = el.offsetHeight;

      // Special Case: If the element is enormous (bigger than a whole page),
      // we can't keep it together. Just let it flow and reset the counter.
      if (elementHeight > PAGE_HEIGHT) {
        pageHeightAccumulator = elementHeight % PAGE_HEIGHT;
        return;
      }

      // 3. LOGIC: Check if it fits
      // Condition A: Does adding this make it go over the limit?
      // Condition B: Are we already very low on the page (> 900px)?
      // If we are low, don't risk starting a new block (like a header).
      const isNearBottom = pageHeightAccumulator > 900;

      if (pageHeightAccumulator + elementHeight > PAGE_HEIGHT || isNearBottom) {
        // Calculate space needed to push to next page
        const spaceToFill = PAGE_HEIGHT - pageHeightAccumulator;

        // Add margin to push this element to the top of the NEXT page
        // We add +50px buffer to clear any PDF artifacts
        if (spaceToFill > 0) {
          el.style.marginTop = `${spaceToFill + 50}px`;
        } else {
          el.style.marginTop = "50px";
        }

        // Reset accumulator to the height of this element (now at top of new page)
        pageHeightAccumulator = elementHeight;
      } else {
        // It fits safely
        pageHeightAccumulator += elementHeight;
      }
    });
  };

  // --- PDF GENERATION ---
  const handleDownloadPdf = async () => {
    if (!printContentRef.current) return;

    setIsLoadingPdf(true);
    setIsPdfMode(true);

    // Wait for render
    await new Promise((r) => setTimeout(r, 200));

    // Calculate Page Breaks
    handleAutoPageBreak();

    try {
      if ((document as any).fonts && (document as any).fonts.ready) {
        await (document as any).fonts.ready;
      }

      const element = printContentRef.current;

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        windowWidth: 1024,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.9);
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });

      // --- MARGIN ADJUSTMENT ---
      const pdfWidth = 210;
      const pdfHeight = 297;
      const margin = 10; // 10mm margin

      const imgWidth = pdfWidth - margin * 2; // 190mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin; // Start at 10mm top

      pdf.addImage(imgData, "JPEG", margin, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight - margin * 2;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight + margin; // Shift image
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", margin, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(
        `DailyWork-${
          dailyWorkData?.ticket_no || dayjs().format("YYYYMMDD")
        }.pdf`,
      );
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      // Cleanup: Reset margins so it doesn't look weird if printed again
      const elements =
        printContentRef.current?.querySelectorAll(".print-break-avoid");
      if (elements) {
        elements.forEach((el: any) => (el.style.marginTop = "0px"));
      }

      setIsLoadingPdf(false);
      setIsPdfMode(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        className="max-w-[1200px] p-2 lg:p-4"
        showCloseButton={false}
        disableBackdropClose={true}
        disableEscClose={true}
      >
        <div
          className="modal-body flex h-full flex-col rounded-lg bg-white"
          style={{ maxHeight: "90vh" }}
        >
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
              className="rounded-md bg-blue-500 px-4 py-2 text-white"
              onClick={handleDownloadPdf}
              disabled={isLoadingPdf}
            >
              {isLoadingPdf ? "Generating PDF..." : "Print"}
            </button>

            <button
              className="rounded-md bg-gray-300 px-4 py-2 text-gray-800"
              onClick={onClose}
              disabled={isLoadingPdf}
            >
              ปิด
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {dailyWorkData && (
              <DailyWorkDetailView
                data={dailyWorkData}
                project={project}
                formattedRequestDate={formattedRequestDate}
                weather={weather}
                activeDailyWorkTab={activeDailyWorkTab}
                setActiveDailyWorkTab={setActiveDailyWorkTab}
                workCategories={workCategories}
                isPrintMode={false}
              />
            )}
          </div>
        </div>
      </Modal>

      {/* Hidden Container for Print Calculation */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "1024px",
          // Hide behind (-9999) normally, bring to front (9999) when printing
          zIndex: isPdfMode ? 9999 : -9999,
          visibility: "visible", // Always render for DOM calculation
          opacity: isPdfMode ? 1 : 0, // Visual hide
          backgroundColor: "#ffffff",
        }}
      >
        <div ref={printContentRef}>
          {dailyWorkData && (
            <DailyWorkDetailView
              data={dailyWorkData}
              project={project}
              formattedRequestDate={formattedRequestDate}
              weather={weather}
              activeDailyWorkTab={activeDailyWorkTab}
              setActiveDailyWorkTab={undefined}
              workCategories={workCategories}
              isPrintMode={true}
            />
          )}
        </div>
      </div>
    </>
  );
}
