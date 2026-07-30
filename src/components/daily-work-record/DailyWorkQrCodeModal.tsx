"use client";

import { QRCode } from "antd";
import html2canvas from "html2canvas";
import { useEffect, useRef, useState } from "react";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import { FiArrowLeft, FiDownload, FiX } from "react-icons/fi";
import { BsQrCode } from "react-icons/bs";
import Swal from "sweetalert2";
import { Modal } from "@/components/ui/modal";
import callApi, { API_BASE_URL } from "@/services/api";

export type RepairRequestOption = {
  value: string;
  label: string;
  repairRequestId: string;
  repairRequestNo: string;
  workId?: string;
  projectName?: string;
  workTitle?: string;
  fullAddress?: string;
};

type DailyWorkQrCodeModalProps = {
  open: boolean;
  onClose: () => void;
};

type ServiceReq = {
  serviceReq_id: string;
  ticket_no: string;
  problem_detail: string;
  fullAddress?: string;
  project_name?: string;
  projectName?: string;
  work_id?: string | number;
};

type QrModalStep = "select" | "preview";

const buttonBaseClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2";

export default function DailyWorkQrCodeModal({
  open,
  onClose,
}: DailyWorkQrCodeModalProps) {
  const [step, setStep] = useState<QrModalStep>("select");
  const [selectedRepairRequest, setSelectedRepairRequest] =
    useState<SingleValue<RepairRequestOption>>(null);
  const [validationMessage, setValidationMessage] = useState("");
  const [qrValue, setQrValue] = useState("");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const qrCardRef = useRef<HTMLDivElement>(null);
  const serviceOptionsTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;

    setStep("select");
    setSelectedRepairRequest(null);
    setValidationMessage("");
    setQrValue("");
    setIsGeneratingImage(false);
  }, [open]);

  useEffect(() => {
    return () => {
      if (serviceOptionsTimeoutRef.current) {
        clearTimeout(serviceOptionsTimeoutRef.current);
      }
    };
  }, []);

  const mapServiceToRepairOption = (item: ServiceReq): RepairRequestOption => ({
    value: item.serviceReq_id,
    label: `${item.ticket_no} | ${item.problem_detail}`,
    repairRequestId: item.serviceReq_id,
    repairRequestNo: item.ticket_no,
    workId: item.work_id ? String(item.work_id) : undefined,
    projectName: item.project_name || item.projectName,
    workTitle: item.problem_detail,
    fullAddress: item.fullAddress,
  });

  const loadRepairRequestOptions = (
    inputValue: string,
    callback: (options: RepairRequestOption[]) => void,
  ) => {
    if (serviceOptionsTimeoutRef.current) {
      clearTimeout(serviceOptionsTimeoutRef.current);
    }

    serviceOptionsTimeoutRef.current = setTimeout(() => {
      callApi<ServiceReq[]>(`${API_BASE_URL}v1/select/serviceReq-daily-work`, "POST", {
        search: inputValue,
        length: "-1",
      })
        .then((data) => {
          const options = (data || []).map((item) => mapServiceToRepairOption(item));
          callback(options);
        })
        .catch((error) => {
          console.error("API Error:", error);
          callback([]);
        });
    }, 300);
  };

  const handleClose = () => {
    setStep("select");
    setSelectedRepairRequest(null);
    setValidationMessage("");
    setQrValue("");
    setIsGeneratingImage(false);
    onClose();
  };

  const handleCreateQrCode = async () => {
    if (!selectedRepairRequest) {
      setValidationMessage("กรุณาเลือกเลขที่ใบแจ้งซ่อม");
      return;
    }

    try {
      const response = await fetch("/web-api/mobile/access/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repairRequestId: selectedRepairRequest.repairRequestId,
          repairRequestNo: selectedRepairRequest.repairRequestNo,
          ...(selectedRepairRequest.workId
            ? { workId: selectedRepairRequest.workId }
            : {}),
          projectName: selectedRepairRequest.projectName,
          workTitle: selectedRepairRequest.workTitle,
          fullAddress: selectedRepairRequest.fullAddress,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.access) {
        throw new Error(result.message || "ไม่สามารถสร้าง QR Code ได้");
      }

      const query = new URLSearchParams({ access: result.access });
      const url = `${window.location.origin}/mobile/login?${query.toString()}`;
      setValidationMessage("");
      setQrValue(url);
      setStep("preview");
    } catch (error) {
      setValidationMessage(
        error instanceof Error ? error.message : "ไม่สามารถสร้าง QR Code ได้",
      );
    }
  };

  const handleDownload = async () => {
    if (!qrCardRef.current || !selectedRepairRequest) return;

    setIsGeneratingImage(true);

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const images = Array.from(qrCardRef.current.querySelectorAll("img"));
      await Promise.all(images.map(async (image) => {
        if (!image.complete) {
          await new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
        }
        await image.decode?.().catch(() => undefined);
      }));
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const canvas = await html2canvas(qrCardRef.current, {
        backgroundColor: "#ffffff",
        scale: 3,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement("a");
      const safeRepairRequestNo = selectedRepairRequest.repairRequestNo.replace(
        /[^a-zA-Z0-9_-]/g,
        "_",
      );

      link.download = `qr-daily-work-${safeRepairRequestNo}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      await Swal.fire({
        title: "ไม่สามารถบันทึกรูป QR Code ได้ กรุณาลองใหม่อีกครั้ง",
        icon: "error",
        confirmButtonText: "ตกลง",
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      className="max-h-[calc(100vh-2rem)] max-w-[560px] overflow-y-auto p-5 sm:p-7"
    >
      {step === "select" ? (
        <div>
          <div className="mb-6 pr-10">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BsQrCode aria-hidden="true" className="text-2xl" />
            </div>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
              สร้าง QR Code ใบแจ้งซ่อม
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              เลือกเลขที่ใบแจ้งซ่อมเพื่อสร้าง QR Code สำหรับโทรศัพท์มือถือ
            </p>
          </div>

          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            เลขที่ใบแจ้งซ่อม <span className="text-red-500">*</span>
          </label>
          <AsyncSelect<RepairRequestOption, false>
            instanceId="daily-work-qr-repair-request"
            cacheOptions
            defaultOptions
            loadOptions={loadRepairRequestOptions}
            value={selectedRepairRequest}
            onChange={(option) => {
              setSelectedRepairRequest(option);
              setValidationMessage("");
            }}
            placeholder="ค้นหาและเลือกเลขที่ใบแจ้งซ่อม"
            isClearable
            isSearchable
            noOptionsMessage={() => "ไม่พบเลขที่ใบแจ้งซ่อมจากข้อมูลตารางปัจจุบัน"}
            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
            menuPosition="fixed"
            styles={{
              menuPortal: (base) => ({ ...base, zIndex: 1000000 }),
              menu: (base) => ({ ...base, zIndex: 1000000 }),
            }}
          />
          {validationMessage && (
            <p className="mt-2 text-sm text-red-600" role="alert">
              {validationMessage}
            </p>
          )}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              className={`${buttonBaseClass} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700`}
            >
              <FiX aria-hidden="true" />
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleCreateQrCode}
              className={`${buttonBaseClass} bg-brand-500 text-white hover:bg-brand-600 focus:ring-brand-500`}
            >
              <BsQrCode aria-hidden="true" />
              สร้าง QR Code
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-5 flex items-center justify-between pr-10">
            <div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                QR Code ใบแจ้งซ่อม
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                ตรวจสอบข้อมูลก่อนบันทึกเป็นรูปภาพ
              </p>
            </div>
          </div>

          <div
            ref={qrCardRef}
            className="mx-auto w-full max-w-[380px] rounded-3xl bg-white px-5 py-7 text-center shadow-[0_12px_32px_rgba(15,23,42,0.12)]"
          >
            <div className="mx-auto flex h-[42px] w-[170px] items-center justify-center">
              <img
                src="/images/logo/logo.png"
                alt="PMS Services"
                width="170"
                height="42"
                className="block h-[42px] w-[170px] object-contain"
                crossOrigin="anonymous"
              />
            </div>
            <p className="mt-5 text-base font-medium text-gray-700">
              สแกนเพื่อเข้าสู่หน้าปฏิบัติงาน
            </p>
            <div className="mx-auto my-5 flex w-fit max-w-full items-center justify-center rounded-2xl bg-white p-2">
              <QRCode value={qrValue} size={240} bordered={false} color="#111827" bgColor="#ffffff" />
            </div>
            <p className="break-all text-base font-semibold text-gray-800">
              {selectedRepairRequest?.repairRequestNo}
            </p>
            {selectedRepairRequest?.projectName && (
              <p className="mt-1 break-words text-sm text-gray-600">
                {selectedRepairRequest.projectName}
              </p>
            )}
            {selectedRepairRequest?.workTitle && (
              <p className="mt-1 break-words text-sm text-gray-500">
                {selectedRepairRequest.workTitle}
              </p>
            )}
            <p className="mt-5 text-xs leading-5 text-gray-500">
              QR Code นี้ใช้สำหรับเข้าใช้งานระบบผ่านโทรศัพท์มือถือ
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setStep("select");
                setQrValue("");
              }}
              className={`${buttonBaseClass} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700`}
            >
              <FiArrowLeft aria-hidden="true" />
              ย้อนกลับ
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isGeneratingImage}
              className={`${buttonBaseClass} bg-brand-500 text-white hover:bg-brand-600 focus:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <FiDownload aria-hidden="true" />
              {isGeneratingImage ? "กำลังบันทึก..." : "บันทึกเป็นรูปภาพ"}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className={`${buttonBaseClass} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700`}
            >
              <FiX aria-hidden="true" />
              ปิด
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
