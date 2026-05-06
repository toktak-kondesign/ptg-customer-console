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
    renderCell: (value,row) =>
  React.createElement(
    "a",
    {
      // href: `/repair-service-waiting-send/?status=6`+Row.serviceReq_id,
      href: `/external-repair-list/form/${row.serviceReq_id}/?mode=view&type=internal&no=${value}`,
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
  { id: "serviceStatus_name", label: "สถานะ", align: "center", sortable: true, sortField: "serviceStatus_id", nowrap: true },
];

export const columnsMonthlyData: Column[] = [
  { id: "id", label: "ลำดับ", align: "center", sortable: false, width: "60px" },
  { id: "month_name", label: "เดือน", align: "center", sortable: true },
  { id: "yearTh", label: "ปี", align: "center", sortable: true },
  {
    id: "total_jobs", label: "จำนวนใบแจ้งซ่อมทั้งหมด", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-semibold text-blue-600" }, String(value))
  },
  { id: "AllTypes1", label: "จำนวนใบงานที่พัก (รออะไหล่)", align: "center", sortable: true },
  { id: "AllTypes2", label: "จำนวนใบงานที่พัก (อื่นๆ)", align: "center", sortable: true },
  { id: "WittingTypes1", label: "อยู่ระหว่างพักใบงาน (รออะไหล่)", align: "center", sortable: true },
  { id: "WittingTypes2", label: "อยู่ระหว่างพักใบงาน (อื่นๆ)", align: "center", sortable: true },
  { id: "TotalDowntime", label: "รวมเวลาพัก", align: "center", sortable: true },
  { id: "AvgDowntime", label: "เฉลี่ยต่อใบงาน", align: "center", sortable: true },
  {
    id: "workOrderSuspendRate", label: "อัตราการพักใบงาน", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-medium text-green-600" }, String(value))
  },
];

export const columnsYearlyData: Column[] = [
  { id: "id", label: "ลำดับ", align: "center", sortable: false, width: "60px" },
  { id: "yearTh", label: "ปี", align: "center", sortable: true },
  {
    id: "total_jobs", label: "จำนวนใบแจ้งซ่อมทั้งหมด", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-semibold text-blue-600" }, String(value))
  },
  { id: "AllTypes1", label: "จำนวนใบงานที่พัก (รออะไหล่)", align: "center", sortable: true },
  { id: "AllTypes2", label: "จำนวนใบงานที่พัก (อื่นๆ)", align: "center", sortable: true },
  { id: "WittingTypes1", label: "อยู่ระหว่างพักใบงาน (รออะไหล่)", align: "center", sortable: true },
  { id: "WittingTypes2", label: "อยู่ระหว่างพักใบงาน (อื่นๆ)", align: "center", sortable: true },
  { id: "TotalDowntime", label: "รวมเวลาพัก", align: "center", sortable: true },
  { id: "AvgDowntime", label: "เฉลี่ยต่อใบงาน", align: "center", sortable: true },
  {
    id: "workOrderSuspendRate", label: "อัตราการพักใบงาน", align: "center", sortable: true,
    renderCell: (value) => React.createElement("span", { className: "font-medium text-green-600" }, String(value))
  },
];