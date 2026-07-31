"use client";

import { QRCode } from "antd";
import html2canvas from "html2canvas";
import { useEffect, useRef, useState } from "react";
import { FiDownload, FiX } from "react-icons/fi";
import { BsQrCode } from "react-icons/bs";
import Swal from "sweetalert2";
import { Modal } from "@/components/ui/modal";

type DailyWorkQrCodeModalProps = {
  open: boolean;
  onClose: () => void;
};

const buttonBaseClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2";

export default function DailyWorkQrCodeModal({
  open,
  onClose,
}: DailyWorkQrCodeModalProps) {
  const [qrValue, setQrValue] = useState("");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const qrCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    setQrValue(`${window.location.origin}/mobile/login`);
    setIsGeneratingImage(false);
  }, [open]);

  const handleClose = () => {
    setQrValue("");
    setIsGeneratingImage(false);
    onClose();
  };

  const handleDownload = async () => {
    if (!qrCardRef.current) return;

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

      link.download = "qr-mobile-login.png";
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
      <div>
        <div className="mb-5 flex items-center justify-between pr-10">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
              QR Code เข้าสู่ระบบ Mobile
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              สแกน QR Code เพื่อเปิดหน้าเข้าสู่ระบบบนโทรศัพท์มือถือ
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
          <p className="mt-5 text-xs leading-5 text-gray-500">
            QR Code นี้ใช้สำหรับเข้าใช้งานระบบผ่านโทรศัพท์มือถือ
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
    </Modal>
  );
}
