"use client";

import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";
import callApi, { API_BASE_URL } from "@/services/api";

interface ImportDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess?: () => void;
}

export const ImportDataModal: React.FC<ImportDataModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [step, setStep] = useState<number>(1);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setVerifyResult(null); // Reset on new file
      setStep(1);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel": [".xls"],
    },
    maxFiles: 1,
  });

  const handleDownloadTemplate = () => {
    const wsData = [
      ["part_SKU", "part_name", "part_price", "part_unit", "status"],
      ["TEST-001", "อะไหล่ทดสอบ 1", 1500, "ชิ้น", 0],
      ["TEST-002", "อะไหล่ทดสอบ 2", 200, "กล่อง", 0],
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "ServicePart_Template.xlsx");
  };

  const handleVerify = async () => {
    if (!file) {
      Swal.fire("แจ้งเตือน", "กรุณาเลือกไฟล์ Excel ก่อน", "warning");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = (await callApi(
        `${API_BASE_URL}/v1/service-parts/import-verify`,
        "POST",
        formData,
        {
          "Content-Type": "multipart/form-data",
        }
      )) as any;

      setVerifyResult(response);
      setStep(2);
      setLoading(false);
    } catch (error) {
      console.error(error);
      Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถตรวจสอบข้อมูลได้", "error");
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!verifyResult || !verifyResult.data) return;

    setLoading(true);
    try {
      const payload = {
        items: verifyResult.data.map((item: any) => ({
          part_SKU: item.part_SKU,
          part_name: item.part_name,
          part_price: String(item.part_price),
          part_unit: item.part_unit,
          status: item.status !== undefined ? Number(item.status) : 1,
        })),
      };

      await callApi(
        `${API_BASE_URL}/v1/service-parts/import`,
        "POST",
        payload,
        {
          "Content-Type": "application/json",
        }
      );

      Swal.fire("สำเร็จ", "นำเข้าข้อมูลสำเร็จ", "success");
      if (onImportSuccess) onImportSuccess();
      resetStateAndClose();
    } catch (error) {
      console.error(error);
      Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถนำเข้าข้อมูลได้", "error");
    } finally {
      setLoading(false);
    }
  };

  const resetStateAndClose = () => {
    setFile(null);
    setVerifyResult(null);
    setStep(1);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetStateAndClose}
      className="max-w-4xl w-full p-0 overflow-hidden"
    >
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">
          นำเข้าข้อมูล (Import)
        </h2>
      </div>

      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
        <div className="flex items-center justify-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold text-sm ${step >= 1 ? 'bg-brand-500 text-white' : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>
              1
            </div>
            <span className={`text-sm font-medium ${step >= 1 ? 'text-brand-500 dark:text-brand-400' : 'text-gray-500 dark:text-gray-400'}`}>
              อัปโหลดและตรวจสอบ
            </span>
          </div>
          <div className="w-16 h-px bg-gray-300 dark:bg-gray-600"></div>
          <div className="flex items-center gap-2">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold text-sm ${step >= 2 ? 'bg-brand-500 text-white' : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>
              2
            </div>
            <span className={`text-sm font-medium ${step >= 2 ? 'text-brand-500 dark:text-brand-400' : 'text-gray-500 dark:text-gray-400'}`}>
              ยืนยันการบันทึก
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 p-6">
        {step === 1 && (
          <>
            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                ดาวน์โหลด Template
              </h2>
              <Button
                className="w-full bg-green-500 hover:bg-green-600 text-white flex justify-center items-center gap-2"
                onClick={handleDownloadTemplate}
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
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                  />
                </svg>
                ดาวน์โหลดไฟล์ Template Excel
              </Button>
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                เอกสารนำเข้าข้อมูล <span className="text-red-500">*</span>
              </h2>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-10 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                  isDragActive
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                    : "border-gray-300 hover:border-brand-500 bg-gray-50 dark:bg-gray-800 dark:border-gray-600"
                }`}
              >
                <input {...getInputProps()} />
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-12 h-12 text-gray-400 mb-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
                {file ? (
                  <p className="text-gray-700 dark:text-gray-300 text-center font-medium">
                    {file.name}
                  </p>
                ) : (
                  <>
                    <p className="text-gray-600 dark:text-gray-400 text-center mb-2">
                      คลิกเพื่อเลือกไฟล์ หรือ ลากไฟล์มาวางที่นี่
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-500 text-center">
                      รองรับเฉพาะไฟล์ Excel (.xlsx, .xls)
                    </p>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Show verify result summary if available */}
        {/* Show verify result summary if available in Step 2 */}
        {step === 2 && verifyResult && (
          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-2">
              สรุปผลการตรวจสอบข้อมูล
            </h3>
            <div className="flex gap-4 mb-4">
              <div className="bg-blue-100 text-blue-800 px-3 py-2 rounded-md">
                ทั้งหมด: <strong>{verifyResult.total}</strong> รายการ
              </div>
              <div className="bg-green-100 text-green-800 px-3 py-2 rounded-md">
                ถูกต้อง (ไม่ซ้ำ): <strong>{verifyResult.valid}</strong> รายการ
              </div>
              <div className="bg-red-100 text-red-800 px-3 py-2 rounded-md">
                ข้อมูลซ้ำ: <strong>{verifyResult.duplicates}</strong> รายการ
              </div>
            </div>

            {/* Table to display returned data */}
            {verifyResult.data && verifyResult.data.length > 0 && (
              <div className="overflow-x-auto max-h-[300px] border border-gray-200 rounded-lg">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">รหัสสินค้า</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ชื่อสินค้า</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ราคา</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">สถานะการตรวจสอบ</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200">
                    {verifyResult.data.map((row: any, index: number) => (
                      <tr key={index} className={row.is_duplicate ? "bg-red-50 dark:bg-red-900/10" : ""}>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{row.part_SKU}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{row.part_name}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{row.part_price}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                          {row.is_duplicate ? (
                            <span className="text-red-600 dark:text-red-400 flex items-center gap-1">
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              ข้อมูลซ้ำ
                            </span>
                          ) : (
                            <span className="text-green-600 dark:text-green-400 flex items-center gap-1">
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                              </svg>
                              ผ่าน
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-2 border-t border-gray-200 dark:border-gray-700 pt-4">
          {step === 1 && (
            <Button
              variant="primary"
              className="bg-brand-500 hover:bg-brand-600 text-white min-w-[120px]"
              onClick={handleVerify}
              disabled={loading || !file}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  กำลังตรวจสอบ...
                </div>
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5 mr-1"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  ตรวจสอบข้อมูล
                </>
              )}
            </Button>
          )}

          {step === 2 && (
            <>
              <Button
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={() => setStep(1)}
                disabled={loading}
              >
                ย้อนกลับ
              </Button>
              <Button
                variant="primary"
                className="bg-brand-500 hover:bg-brand-600 text-white min-w-[120px]"
                onClick={handleImport}
                disabled={loading || !verifyResult || verifyResult.valid === 0}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    กำลังบันทึก...
                  </div>
                ) : (
                  "ยืนยันการบันทึก"
                )}
              </Button>
            </>
          )}

          <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700" onClick={resetStateAndClose}>
            ยกเลิก
          </Button>
        </div>
      </div>
    </Modal>
  );
};
