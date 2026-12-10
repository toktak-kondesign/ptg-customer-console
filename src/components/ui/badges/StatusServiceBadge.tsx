"use client";
import * as React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faHourglassHalf,
  faRetweet,
  faTimes,
  faPen,
  faFileLines,
  faBuilding,
} from "@fortawesome/free-solid-svg-icons";

type StatusType = "active" | "inactive" | "pending" | "banned";

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
  /** แสดงไอคอนหน้าข้อความหรือไม่ (ค่าเริ่มต้น: แสดง) */
  showIcon?: boolean;
  /** Tailwind class สำหรับขนาดตัวหนังสือ (ค่าเริ่มต้น: text-xs) */
  textSizeClassName?: string;
}

const StatusServiceBadge: React.FC<StatusBadgeProps> = ({
  status,
  className = "",
  showIcon = true,
  textSizeClassName = "text-xs",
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
      case "รออนุมัติส่งซ่อมภายนอก md":
      case "รออนุมัติส่งซ่อมภายนอก (md)":
      case "รออนุมัติส่งซ่อมภายนอก ผจก.ฝ่าย":
      case "รออนุมัติส่งซ่อมภายนอก (ผจก.ฝ่าย)":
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
      case "รอผู้จัดการฝ่ายอนุมัติ boq":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "ส่งซ่อมภายนอก":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "ส่งซ่อมงานโครงการ":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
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
      case "ผู้จัดการฝ่ายไม่อนุมัติส่งซ่อมภายนอก":
      case "ไม่อนุมัติส่งซ่อมภายนอก":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "คืนงาน":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "ส่งกลับ":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      // สถานะคำขอเบิกอะไหล่ (รหัสจากฝั่ง SAP: A / N / W / W1 / W1Y)
      case "อนุมัติแล้ว":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "บันทึกร่าง":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      case "สร้างเอกสาร":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "บันทึกพร้อมขออนุมัติ":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "ผจก.แผนก/ฝ่าย อนุมัติแล้ว":
        return "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300";
      case "ผจก.แผนก/ฝ่าย ไม่อนุมัติ":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "เสร็จสมบูรณ์":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ";
      case "ยกเลิก (โดย ผจก.สโตร์)":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "รอบันทึกส่งซ่อมภายนอก":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      default:
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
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
      case "รออนุมัติส่งซ่อมภายนอก":
      case "รออนุมัติส่งซ่อมภายนอก md":
      case "รออนุมัติส่งซ่อมภายนอก (md)":
      case "รออนุมัติส่งซ่อมภายนอก ผจก.ฝ่าย":
      case "รออนุมัติส่งซ่อมภายนอก (ผจก.ฝ่าย)":
        return faHourglassHalf;
      case "ส่งซ่อมภายนอก":
        return faHourglassHalf;
      case "ส่งซ่อมงานโครงการ":
        return faBuilding;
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
      case "ผู้จัดการฝ่ายไม่อนุมัติส่งซ่อมภายนอก":
      case "ไม่อนุมัติส่งซ่อมภายนอก":
        return faTimes;
      case "ผู้จัดการฝ่ายอำนวยการไม่อนุมัติ":
        return faTimes;
      case "คืนงาน":
        return faRetweet;
      case "ส่งกลับ":
        return faRetweet;
      // สถานะคำขอเบิกอะไหล่ (รหัสจากฝั่ง SAP: A / N / W / W1 / W1Y)
      case "อนุมัติแล้ว":
        return faCheck;
      case "บันทึกร่าง":
        return faPen;
      case "สร้างเอกสาร":
        return faFileLines;
      case "บันทึกพร้อมขออนุมัติ":
        return faHourglassHalf;
      case "ผจก.แผนก/ฝ่าย อนุมัติแล้ว":
        return faCheck;
      case "ผจก.แผนก/ฝ่าย ไม่อนุมัติ":
        return faTimes;
      case "เสร็จสมบูรณ์":
        return faCheck;
      case "ยกเลิก (โดย ผจก.สโตร์)":
        return faTimes;
      default:
        return faCheck;
    }
  };

  const statusStyles = getStatusStyles(status);

  return (
    <span
      className={`mb-1 inline-block rounded-full px-5 py-1 ${textSizeClassName} font-medium whitespace-nowrap ${statusStyles} ${className}`}
    >
      {showIcon && (
        <FontAwesomeIcon
          icon={getIconStyles(status)}
          className={`pr-2.5 w-5 h-5`}
        />
      )}
      {status}
    </span>
  );
};

export default StatusServiceBadge;
