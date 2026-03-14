import React from "react";
import { Column } from "@/components/ui/table/DataTableApi";
import ProblemDetailCell from "../components/ProblemDetailCell";

const suspendRemarkMap: Record<string, string> = {
  "1": "รออะไหล่",
  "2": "อื่นๆ",
};

export const columnsDayData: Column[] = [
  { id: "id", label: "ลำดับ", align: "center", sortable: false, width: "60px" },
  {
    id: "ticket_no_assign", label: "เลขที่แจ้งซ่อม", align: "center", sortable: true, nowrap: true,
    renderCell: (value) =>
  React.createElement(
    "a",
    {
      href: `/repair-service-waiting-send/?status=6`,
      className: "font-medium text-blue-600 underline hover:text-blue-800",
      target: "_blank",
      rel: "noopener noreferrer"
    },
    String(value)
  )
   },
  { id: "serviceReq_date", label: "วันที่แจ้งซ่อม", align: "left", sortable: true, sortField: "serviceReq_date", nowrap: true },
  { id: "create_by_name", label: "ผู้แจ้งซ่อม", align: "left", sortable: true, sortField: "create_by", nowrap: true },
  { id: "EquipDetail", label: "อุปกรณ์", align: "left", sortable: true, nowrap: true },
  {
    id: "problem_detail", label: "รายละเอียดของปัญหาที่แจ้งซ่อม", align: "left", sortable: false, nowrap: true,
    renderCell: (value) => React.createElement(ProblemDetailCell, { value: value as string, title: "รายละเอียดของปัญหาที่แจ้งซ่อม" })
  },
  {
    id: "staff_name", label: "ผู้รับผิดชอบ", align: "left", sortable: true, nowrap: true,
    renderCell: (value) => {
      if (!value) return "-";
      return String(value);
    }
  },
  {
    id: "suspend_StartDate", label: "วันที่เริ่มพักใบงาน", align: "left", sortable: true, nowrap: true,
    renderCell: (value) => {
      if (!value) return "-";
      return String(value);
    }
  },
  {
    id: "suspend_EndDate", label: "วันที่สิ้นสุดพักใบงาน", align: "left", sortable: true, nowrap: true,
    renderCell: (value) => {
      if (!value) return "-";
      return String(value);
    }
  },
  {
    id: "total_time", label: "รวมเวลา", align: "center", sortable: true, nowrap: true,
    renderCell: (value) => {
      if (!value) return "-";
      return String(value);
    }
  },
  {
    id: "suspend_remark_id", label: "สาเหตุที่พักใบงาน", align: "center", sortable: false, nowrap: true,
    renderCell: (value) => {
      const label = suspendRemarkMap[String(value)] || String(value || "-");
      return React.createElement("span", {
        className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-gray-50 text-gray-700 border border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
      }, [
        label
      ]);
    }
  },
  {
    id: "suspend_remark", label: "เหตุผลที่พักใบงาน", align: "left", sortable: false, nowrap: true,
    renderCell: (value) => React.createElement(ProblemDetailCell, { value: value as string, title: "เหตุผลที่พักใบงาน" })
  },
];

export const columnsMonthlyData: Column[] = [
  { id: "rowNum", label: "ลำดับ", align: "center", sortable: false, width: "60px" },
  { id: "month", label: "เดือน", align: "center", sortable: true },
  { id: "year", label: "ปี", align: "center", sortable: true },
  {
    id: "total_tickets", label: "จำนวนใบงานที่พัก", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-semibold text-blue-600" }, String(value))
  },
  {
    id: "still_suspending", label: "ยังอยู่ระหว่างพักใบงาน", align: "center", sortable: true,
    renderCell: (value) => {
      const num = Number(value) || 0;
      return React.createElement("span", {
        className: num > 0 ? "font-semibold text-orange-600" : "text-gray-400"
      }, num > 0 ? `${num}` : "-");
    }
  },
  { id: "total_suspend_hours", label: "รวมเวลาพัก", align: "center", sortable: true },
  { id: "avg_suspend_hours", label: "เฉลี่ยต่อใบงาน", align: "center", sortable: true },
  // { id: "most_suspended_equip", label: "อุปกรณ์ที่พักบ่อยสุด", align: "left", sortable: false },
  {
    id: "approve_rate", label: "อัตราการพักใบงาน", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-medium text-green-600" }, String(value))
  },
  
];

export const columnsYearlyData: Column[] = [
  { id: "rowNum", label: "ลำดับ", align: "center", sortable: false, width: "60px" },
  { id: "year", label: "ปี", align: "center", sortable: true },
  {
    id: "total_tickets", label: "จำนวนใบงานที่พัก", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-semibold text-blue-600" }, String(value))
  },
  {
    id: "still_suspending", label: "ยังอยู่ระหว่างพักใบงาน", align: "center", sortable: true,
    renderCell: (value) => {
      const num = Number(value) || 0;
      return React.createElement("span", {
        className: num > 0 ? "font-semibold text-orange-600" : "text-gray-400"
      }, num > 0 ? `${num}` : "-");
    }
  },
  { id: "total_suspend_days", label: "รวมเวลาพัก", align: "center", sortable: true },
  { id: "avg_suspend_days_per_month", label: "เฉลี่ยต่อใบงาน", align: "center", sortable: true },
  // { id: "most_suspended_equip", label: "อุปกรณ์ที่พักบ่อยสุด", align: "left", sortable: false },
  {
    id: "approve_rate", label: "อัตราการพักใบงาน", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-medium text-green-600" }, String(value))
  },
  
];