"use client";
import * as React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faHourglassHalf,
  faRetweet,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";

type StatusType = "active" | "inactive" | "pending" | "banned";

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
}

const StatusServiceBadge: React.FC<StatusBadgeProps> = ({
  status,
  className = "",
}) => {
  // Map status to styling
  const getStatusStyles = (status: string) => {
    const statusLower = status?.toLowerCase();
    switch (statusLower) {
      case "ดำเนินการเสร็จแล้ว":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "check in เข้างาน":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 ";
      case "เข้าทำงานแล้ว":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 ";
      case "ส่งงานแล้ว":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "อนุมัติ":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "อยู่ระหว่างดำเนินการ":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 ";
      case "พักใบงาน":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 ";
      case "รออนุมัติเปิดใบแจ้งซ่อม":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอผู้จัดการฝ่ายอำนายการอนุมัติ":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รออนุมัติ":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอมอบหมายงานช่าง":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      case "รอผู้จัดการฝ่ายอำนวยการอนุมัติ":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอผู้จัดการฝ่ายอนุมัติส่งซ่อมภายนอก":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอผู้จัดการฝ่ายอนุมัติ":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รออนุมัติส่งซ่อมภายนอก":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      // case 'รออนุมัติเปิดใบแจ้งซ่อม':
      //   return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case "รอวิศวกรบันทึก boq":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอมอบหมายงาน":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      case "รอตรวจสอบ boq":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รออนุมัติ boq":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอ md อนุมัติ boq":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รอผู้จัดการฝ่ายอำนวยการอนุมัติ boq":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "ส่งซ่อมภายนอก":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "รออนุมัติพักใบงาน":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "รออนุมัติคืนงาน":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "รออนุมัติปิดใบแจ้งซ่อม":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "ผู้จัดการฝ่ายอนุมัติแล้ว":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "ได้รับการอนุมัติแล้ว":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "ยกเลิก":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "ไม่อนุมัติ":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "ผู้จัดการฝ่ายอำนวยการไม่อนุมัติ":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "ผู้จัดการฝ่ายไม่อนุมัติ":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "คืนงาน":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "ส่งกลับ":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    }
  };

  const getIconStyles = (status: string) => {
    const statusLower = status?.toLowerCase();
    switch (statusLower) {
      case "ดำเนินการเสร็จแล้ว":
        return faCheck;
      // case "Check in เข้างาน":
      //   return faCheck;
      case "อยู่ระหว่างดำเนินการ":
        return faHourglassHalf;
      case "พักใบงาน":
        return faTimes;
      case "ส่งซ่อมภายนอก":
        return faHourglassHalf;
      case "รออนุมัติเปิดใบแจ้งซ่อม":
        return faHourglassHalf;
      case "รอผู้จัดการฝ่ายอำนายการอนุมัติ":
        return faHourglassHalf;
      case "รออนุมัติ":
        return faHourglassHalf;
      case "รอผู้จัดการฝ่ายอำนวยการอนุมัติ":
        return faHourglassHalf;
      case "รอผู้จัดการฝ่ายอนุมัติ":
        return faHourglassHalf;
      case "รอมอบหมายงาน":
        return faHourglassHalf;
      case "รอวิศวกรบันทึก boq":
        return faHourglassHalf;
      case "รอตรวจสอบ boq":
        return faHourglassHalf;
      case "รออนุมัติ boq":
        return faHourglassHalf;
      case "ส่งซ่อมภายนอก":
        return faHourglassHalf;
      case "รออนุมัติพักใบงาน":
        return faHourglassHalf;
      case "รออนุมัติคืนงาน":
        return faHourglassHalf;
      case "รออนุมัติปิดใบแจ้งซ่อม":
        return faHourglassHalf;
      case "ผู้จัดการฝ่ายอนุมัติแล้ว":
        return faCheck;
      case "ได้รับการอนุมัติแล้ว":
        return faCheck;
      case "ยกเลิก":
        return faTimes;
      case "ไม่อนุมัติ":
        return faTimes;
      case "รอมอบหมายงานช่าง":
        return faHourglassHalf;
      case "ผู้จัดการฝ่ายไม่อนุมัติ":
        return faTimes;
      case "ผู้จัดการฝ่ายอำนวยการไม่อนุมัติ":
        return faTimes;
      case "คืนงาน":
        return faRetweet;
      case "ส่งกลับ":
        return faRetweet;
      default:
        return faCheck;
    }
  };

  const statusStyles = getStatusStyles(status);

  return (
    <span
      className={`mb-1 inline-block rounded-full px-5 py-1 text-xs font-medium whitespace-nowrap ${statusStyles} ${className}`}
    >
      <FontAwesomeIcon
        icon={getIconStyles(status)}
        className={`pr-2.5 w-5 h-5`}
      />
      {status}
    </span>
  );
};

export default StatusServiceBadge;
