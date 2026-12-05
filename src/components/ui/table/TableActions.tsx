"use client";
import * as React from "react";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFloppyDisk, faCopy } from "@fortawesome/free-regular-svg-icons";
import { encryptId } from "@/utils/idEncryption";

interface TableActionProps {
  id: string | number; // Support both string (encrypted) or number IDs
  onEdit?: (id: string | number) => void;
  onDelete?: (id: string | number) => void;
  onPermissions?: (id: string | number) => void;
  onList?: (id: string | number) => void;
  onView?: (id: string | number) => void;
  onViewClose?: (id: string | number) => void;
  onRepairOutside?: (id: string | number) => void;
  onClose?: (id: string | number) => void;
  onCancel?: (id: string | number) => void;
  onApprove?: (id: string | number) => void;
  onApproveBOQ?: (id: string | number) => void;
  onAccept?: (id: string | number) => void;
  onSave?: (id: string | number) => void;
  onSaveed?: (id: string | number) => void;
  onPrint?: (id: string | number) => void;
  onRate?: (id: string | number) => void;
  onReturn?: (id: string | number) => void;
  onReturnWork?: (id: string | number) => void;
  onBreakWork?: (id: string | number) => void;
  onStartWork?: (id: string | number) => void;
  onStopWork?: (id: string | number) => void;
  onAssign?: (id: string | number) => void;
  onCheck?: (id: string | number) => void;
  onRequestSpareParts?: (id: string | number) => void;
  onCopCheckSheet?: (id: string | number) => void;
  onCloseProject?: (id: string | number) => void;
  isShowRequestSparePart?: boolean; // เพิ่ม prop สำหรับควบคุมการแสดงปุ่มเบิกอะไหล่
  editId?: string | number;
  editHref?: string;
  permissionsHref?: string;
  listHref?: string;
  viewHref?: string;
  // viewTarget?: string;
  repairOutsideHref?: string;
  printHref?: string;
  rateHref?: string;
  className?: string;
  closeHref?: string;
  approveHref?: string;
  approveBOQHref?: string;
  acceptHref?: string;
  saveHref?: string;
  saveedHref?: string;
  cancelHref?: string;
  returnHref?: string;
  returnWorkHref?: string;
  breakWorkHref?: string;
  startWorkHref?: string;
  stopWorkHref?: string;
  assignHref?: string;
  checkHref?: string;
  requestSparePartsHref?: string;
  viewType?: Record<string, string | undefined>;
  viewNo?: string;
  closeType?: Record<string, string | undefined>;
  closeNo?: string;
  approveNo?: string;
  editNo?: string;
  editTooltip?: string;
  purchaseOrderHref?: string;
  onPurchaseOrder?: (id: string | number) => void;
  purchaseOrderTooltip?: string;
  purchaseOrderNo?: string;
}

const TableActions: React.FC<TableActionProps> = ({
  id,
  onEdit,
  onDelete,
  onPermissions,
  onList,
  onView,
  onViewClose,
  onRepairOutside,
  onPrint,
  onRate,
  onClose,
  onCancel,
  onApprove,
  onApproveBOQ,
  onAccept,
  onSave,
  onSaveed,
  onReturn,
  onReturnWork,
  onBreakWork,
  onStartWork,
  onStopWork,
  onAssign,
  onCheck,
  onRequestSpareParts,
  onCopCheckSheet,
  onCloseProject,
  isShowRequestSparePart,
  editId,
  editHref,
  permissionsHref,
  listHref,
  viewHref,
  // viewTarget,
  repairOutsideHref,
  printHref,
  rateHref,
  closeHref,
  approveHref,
  approveBOQHref,
  saveHref,
  saveedHref,
  acceptHref,
  cancelHref,
  returnHref,
  returnWorkHref,
  breakWorkHref,
  startWorkHref,
  stopWorkHref,
  assignHref,
  checkHref,
  requestSparePartsHref,
  className = "",
  viewType = {},
  viewNo = "",
  closeType = {},
  closeNo = "",
  approveNo = "",
  editNo = "",
  editTooltip = "แก้ไข",
  purchaseOrderHref,
  onPurchaseOrder,
  purchaseOrderTooltip = "สร้างใบสั่งซื้อ (PO)",
  purchaseOrderNo = "",
}) => {
  const resolvedEditId = editId ?? id;

  // Handle edit click if no href provided
  const handleEditClick = (e: React.MouseEvent) => {
    if (!editHref && onEdit) {
      e.preventDefault();
      onEdit(resolvedEditId);
    }
  };

  const handlePurchaseOrderClick = (e: React.MouseEvent) => {
    if (!purchaseOrderHref && onPurchaseOrder) {
      e.preventDefault();
      onPurchaseOrder(id);
    }
  };
  // Handle permissions click if no href provided
  const handlePermissionsClick = (e: React.MouseEvent) => {
    if (!permissionsHref && onPermissions) {
      e.preventDefault();
      onPermissions(id);
    }
  };

  // Handle permissions click if no href provided
  const handleListClick = (e: React.MouseEvent) => {
    if (!listHref && onList) {
      e.preventDefault();
      onList(id);
    }
  };

  // Handle permissions click if no href provided
  const handleViewClick = (e: React.MouseEvent) => {
    if (!viewHref && onView) {
      e.preventDefault();
      onView(id);
    }
  };

  const handleViewCloseClick = (e: React.MouseEvent) => {
    if (onViewClose) {
      e.preventDefault();
      onViewClose(id);
    }
  };

  const handleRepairOutsideClick = (e: React.MouseEvent) => {
    if (!repairOutsideHref && onRepairOutside) {
      e.preventDefault();
      onRepairOutside(id);
    }
  };

  // Handle permissions click if no href provided
  const handleCloseClick = (e: React.MouseEvent) => {
    if (!closeHref && onClose) {
      e.preventDefault();
      onClose(id);
    }
  };

  const handleCancelClick = (e: React.MouseEvent) => {
    if (!cancelHref && onCancel) {
      e.preventDefault();
      onCancel(id);
    }
  };

  const handleApproveClick = (e: React.MouseEvent) => {
    if (!approveHref && onApprove) {
      e.preventDefault();
      onApprove(id);
    }
  };

  const handleApproveBOQClick = (e: React.MouseEvent) => {
    if (!approveBOQHref && onApproveBOQ) {
      e.preventDefault();
      onApproveBOQ(id);
    }
  };

  const handleAcceptClick = (e: React.MouseEvent) => {
    if (!acceptHref && onAccept) {
      e.preventDefault();
      onAccept(id);
    }
  };
  const handleSaveClick = (e: React.MouseEvent) => {
    if (!saveHref && onSave) {
      e.preventDefault();
      onSave(id);
    }
  };
  const handleSaveedClick = (e: React.MouseEvent) => {
    if (!saveedHref && onSaveed) {
      e.preventDefault();
      console.log('TableActions: handleSaveedClick called with ID:', id);
      onSaveed(id);
    }
  };
  // Handle permissions click if no href provided
  const handlePrintClick = (e: React.MouseEvent) => {
    if (!printHref && onPrint) {
      e.preventDefault();
      onPrint(id);
    }
  };

  // Handle permissions click if no href provided
  const handleRateClick = (e: React.MouseEvent) => {
    if (!rateHref && onRate) {
      e.preventDefault();
      onRate(id);
    }
  };
  // Handle delete button click
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onDelete) {
      onDelete(id);
    }
  };

  // Handle delete button click
  const handleReturnClick = (e: React.MouseEvent) => {
    if (!returnHref && onReturn) {
      e.preventDefault();
      onReturn(id);
    }
  };

  const handleReturnWorkClick = (e: React.MouseEvent) => {
    if (!returnWorkHref && onReturnWork) {
      e.preventDefault();
      onReturnWork(id);
    }
  };

  const handleBreakWorkClick = (e: React.MouseEvent) => {
    if (!breakWorkHref && onBreakWork) {
      e.preventDefault();
      onBreakWork(id);
    }
  };

  const handleStartWorkClick = (e: React.MouseEvent) => {
    if (!startWorkHref && onStartWork) {
      e.preventDefault();
      onStartWork(id);
    }
  };

  const handleStopWorkClick = (e: React.MouseEvent) => {
    if (!stopWorkHref && onStopWork) {
      e.preventDefault();
      onStopWork(id);
    }
  };

  // Handle permissions click if no href provided
  const handleAssignClick = (e: React.MouseEvent) => {
    if (!assignHref && onAssign) {
      e.preventDefault();
      onAssign(id);
    }
  };

  // Handle permissions click if no href provided
  const handleCheckClick = (e: React.MouseEvent) => {
    if (!checkHref && onCheck) {
      e.preventDefault();
      onCheck(id);
    }
  };

  const handleRequestSparePartsClick = (e: React.MouseEvent) => {
    if (!requestSparePartsHref && onRequestSpareParts) {
      e.preventDefault();
      onRequestSpareParts(id);
    }
  };

  const handleCopCheckSheetClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onCopCheckSheet) {
      onCopCheckSheet(id);
    }
  };

  const handleCloseProjectClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onCloseProject) {
      onCloseProject(id);
    }
  };

  return (
    <div className={`flex justify-center gap-1 ${className}`}>
      {/* Permissions Button */}
      {(onPermissions || permissionsHref) &&
        (permissionsHref ? (
          <Tooltip content="กำหนดสิทธิ์การใช้งาน">
            <Link
              href={`${permissionsHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-sm bg-white p-1 font-medium text-gray-700 ring-1 ring-gray-300 transition ring-inset hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
              onClick={handlePermissionsClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="กำหนดสิทธิ์การใช้งาน">
            <button
              onClick={handlePermissionsClick}
              className="mb-2 inline-flex items-center justify-center rounded-sm bg-white p-2 font-medium text-gray-700 ring-1 ring-gray-300 transition ring-inset hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* List Button */}
      {(onList || listHref) &&
        (listHref ? (
          <Tooltip content="รายการ">
            <Link
              href={`${listHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-sm bg-white p-1 font-medium text-gray-700 ring-1 ring-gray-300 transition ring-inset hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
              onClick={handleListClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="รายการ">
            <button
              onClick={handleListClick}
              className="mb-2 inline-flex items-center justify-center rounded-sm bg-white p-2 font-medium text-gray-700 ring-1 ring-gray-300 transition ring-inset hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* View Button */}
      {(onView || viewHref) &&
        (viewHref ? (
          <Tooltip content="ดู">
            <Link
              href={
                viewType
                  ? `${viewHref}/${id}?mode=view&type=${viewType?.type}&no=${viewNo}`
                  : `${viewHref}/${id}?mode=view&no=${viewNo}`
              }
              target={"_blank"} // ✅ ถ้าไม่มีค่า ส่ง _blank เป็นค่าเริ่มต้น
              rel="noopener noreferrer" // ✅ เพื่อความปลอดภัย
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleViewClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ดู">
            <button
              onClick={handleViewClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Accept Button */}
      {/* Accept Button */}
      {(onAccept || acceptHref) &&
        (acceptHref ? (
          <Tooltip content="รับงาน">
            <Link
              href={`${acceptHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleAcceptClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="รับงาน">
            <button
              onClick={handleAcceptClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Save Button */}
      {(onSave || saveHref) &&
        (saveHref ? (
          <Tooltip content="บันทึก BOQ">
            <Link
              href={`${saveHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleSaveClick}
            >
              <FontAwesomeIcon
                className="h-5 w-5"
                style={{ fontSize: "18px" }}
                icon={faFloppyDisk}
              />
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="บันทึก BOQ">
            <button
              onClick={handleSaveClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <FontAwesomeIcon className="h-5 w-5" icon={faFloppyDisk} />
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Approve Button */}
      {(onSaveed || saveedHref) &&
        (saveedHref ? (
          <Tooltip content="ช่างบันทึกส่งงาน">
            <Link
              href={`${saveedHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleSaveedClick}
            >
              <FontAwesomeIcon
                className="h-7 w-7"
                style={{ fontSize: "16px" }}
                icon={faFloppyDisk}
              />
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ช่างบันทึกส่งงาน">
            <button
              onClick={handleSaveedClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <FontAwesomeIcon className="h-7 w-7" style={{ fontSize: "16px" }} icon={faFloppyDisk} />
            </button>
          </Tooltip>
        ))}
      {(onApprove || approveHref) &&
        (approveHref ? (
          <Tooltip content="อนุมัติ">
            <Link
              href={`${approveHref}/${id}?mode=approve&no=${approveNo}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleApproveClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="อนุมัติ">
            <button
              onClick={handleApproveClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* ApproveBOQ Button */}
      {(onApproveBOQ || approveBOQHref) &&
        (approveBOQHref ? (
          <Tooltip content="อนุมัติ BOQ">
            <Link
              href={`${approveBOQHref}/${id}?type=approve&mode=view`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleApproveClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="อนุมัติ BOQ">
            <button
              onClick={handleApproveBOQClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Close Button */}
      {(onClose || closeHref) &&
        (closeHref ? (
          <Tooltip content="ปิดงาน">
            <Link
              // href={`${closeHref}/${id}`}
              href={
                closeType
                  ? `${closeHref}/${id}?mode=close&type=${closeType?.type}&no=${closeNo}`
                  : `${closeHref}/${id}?mode=close&no=${closeNo}`
              }
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleCloseClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ปิดงาน">
            <button
              onClick={handleCloseClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Close Button */}
      {(onAssign || assignHref) &&
        (assignHref ? (
          <Tooltip content="มอบหมายงาน">
            <Link
              href={`${assignHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleCloseClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ปิดงาน">
            <button
              onClick={handleAssignClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* View Button */}
      {(onRepairOutside || repairOutsideHref) &&
        (repairOutsideHref ? (
          <Tooltip content="ส่งซ่อมภายนอก">
            <Link
              href={`${repairOutsideHref}/${id}?mode=repairOutside`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleRepairOutsideClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ส่งซ่อมภายนอก">
            <button
              onClick={handleRepairOutsideClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Request Spare Parts Button */}
      {(onRequestSpareParts || requestSparePartsHref) &&
        isShowRequestSparePart &&
        (requestSparePartsHref ? (
          <Tooltip content="เบิกอะไหล่">
            <Link
              href={`${requestSparePartsHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleRequestSparePartsClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="เบิกอะไหล่">
            <button
              onClick={handleRequestSparePartsClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Print Button */}
      {(onCheck || checkHref) &&
        (checkHref ? (
          <Tooltip content="ตรวจสอบ BOQ">
            <Link
              href={`${printHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleRateClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 0 1 9 9v.375M10.125 2.25A3.375 3.375 0 0 1 13.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 0 1 3.375 3.375M9 15l2.25 2.25L15 12"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ตรวจสอบ BOQ">
            <button
              onClick={handleCheckClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 0 1 9 9v.375M10.125 2.25A3.375 3.375 0 0 1 13.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 0 1 3.375 3.375M9 15l2.25 2.25L15 12"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {(onReturnWork || returnWorkHref) &&
        (returnWorkHref ? (
          <Tooltip content="คืนงาน">
            <Link
              href={`${returnWorkHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleRateClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="คืนงาน">
            <button
              onClick={handleReturnWorkClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {(onBreakWork || breakWorkHref) &&
        (breakWorkHref ? (
          <Tooltip content="ขอพักใบงาน">
            <Link
              href={`${breakWorkHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleBreakWorkClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ขอพักใบงาน">
            <button
              onClick={handleBreakWorkClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {(onStartWork || startWorkHref) &&
        (startWorkHref ? (
          <Tooltip content="พักใบงาน">
            <Link
              href={`${startWorkHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleStartWorkClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 5.25v13.5m-7.5-13.5v13.5"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="พักใบงาน">
            <button
              onClick={handleStartWorkClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 5.25v13.5m-7.5-13.5v13.5"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {(onStopWork || stopWorkHref) &&
        (stopWorkHref ? (
          <Tooltip content="ยกเลิกพักใบงาน">
            <Link
              href={`${stopWorkHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleStopWorkClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ยกเลิกพักใบงาน">
            <button
              onClick={handleStopWorkClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Cancel Button */}
      {(onCancel || cancelHref) &&
        (cancelHref ? (
          <Tooltip content="ยกเลิก">
            <Link
              href={`${cancelHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
              onClick={handleCancelClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18 18 6M6 6l12 12"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ยกเลิก">
            <button
              onClick={handleCancelClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18 18 6M6 6l12 12"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Close Project Button */}
      {onCloseProject && (
        <Tooltip content="ดำเนินการ">
          <button
            onClick={handleCloseProjectClick}
            className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
              />
            </svg>
          </button>
        </Tooltip>
      )}

      {/* Print Button */}
      {(onPrint || printHref) &&
        (printHref ? (
          <Tooltip content="พิมพ์">
            <Link
              href={`${printHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handlePrintClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="พิมพ์">
            <button
              onClick={handlePrintClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Edit Button */}
      {(onEdit || editHref) &&
        (editHref ? (
          <Tooltip content={editTooltip || "แก้ไข"}>
            <Link
              href={
                editNo
                  ? `${editHref}/${resolvedEditId}?no=${editNo}`
                  : `${editHref}/${resolvedEditId}`
              }
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleEditClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content={editTooltip || "แก้ไข"}>
            <button
              onClick={handleEditClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Purchase Order (PO) Button */}
      {(onPurchaseOrder || purchaseOrderHref) &&
        (purchaseOrderHref ? (
          <Tooltip content={purchaseOrderTooltip || "สร้างใบสั่งซื้อ (PO)"}>
            <Link
              href={
                purchaseOrderNo
                  ? `${purchaseOrderHref}/${id}?no=${purchaseOrderNo}`
                  : `${purchaseOrderHref}/${id}`
              }
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium text-amber-500 transition hover:bg-amber-500 hover:text-white dark:text-amber-400 dark:hover:bg-amber-600 dark:hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content={purchaseOrderTooltip || "สร้างใบสั่งซื้อ (PO)"}>
            <button
              onClick={handlePurchaseOrderClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium text-amber-500 transition hover:bg-amber-500 hover:text-white dark:text-amber-400 dark:hover:bg-amber-600 dark:hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* View Close Button (Eye Slash) */}
      {onViewClose && (
        <Tooltip content="ปิดแผนงาน">
          <button
            onClick={handleViewCloseClick}
            className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
              />
            </svg>
          </button>
        </Tooltip>
      )}

      {/* Copy CheckSheet Button */}
      {onCopCheckSheet && (
        <Tooltip content="คัดลอก CheckSheet">
          <button
            onClick={handleCopCheckSheetClick}
            className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-green-600 hover:text-white dark:bg-green-600 dark:hover:bg-green-700"
          >
            <FontAwesomeIcon className="h-5 w-5" icon={faCopy} />
          </button>
        </Tooltip>
      )}

      {/* Print Button */}
      {(onReturn || returnHref) &&
        (returnHref ? (
          <Tooltip content="ส่งกลับ">
            <Link
              href={`${printHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleRateClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ส่งกลับ">
            <button
              onClick={handleReturnClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
            </button>
          </Tooltip>
        ))}

      {/* Delete Button */}
      {onDelete && (
        <Tooltip content="ลบ">
          <button
            onClick={handleDeleteClick}
            className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
              />
            </svg>
          </button>
        </Tooltip>
      )}

      {/* Print Button */}
      {(onRate || rateHref) &&
        (rateHref ? (
          <Tooltip content="ประเมินความพึงพอใจ">
            <Link
              href={`${printHref}/${id}`}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
              onClick={handleRateClick}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 0 1 9 9v.375M10.125 2.25A3.375 3.375 0 0 1 13.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 0 1 3.375 3.375M9 15l2.25 2.25L15 12"
                />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="ประเมินความพึงพอใจ">
            <button
              onClick={handleRateClick}
              className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 0 1 9 9v.375M10.125 2.25A3.375 3.375 0 0 1 13.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 0 1 3.375 3.375M9 15l2.25 2.25L15 12"
                />
              </svg>
            </button>
          </Tooltip>
        ))}
    </div>
  );
};

export default TableActions;
