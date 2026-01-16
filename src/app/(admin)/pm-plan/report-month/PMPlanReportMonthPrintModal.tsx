'use client';

import * as React from 'react';
import { useRef } from 'react';
import { Modal } from '@/components/ui/modal';
import Button from '@/components/ui/button/Button';
import { useReactToPrint } from 'react-to-print';
import dayjs from 'dayjs';

interface PMPlanReportMonthPrintModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: {
        company: string;
        equipmentType: string;
        equipment: string;
        location: string;
        checksheetName: string;
        part: string;
        department: string;
        monthYear: string;
        rows: Array<{
            item: string;
            method: string;
            standard: string;
            dayResults: Record<number, 'pass' | 'fail' | string>;
        }>;
    } | null;
}

export default function PMPlanReportMonthPrintModal({ isOpen, onClose, data }: PMPlanReportMonthPrintModalProps) {
    const printRef = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `PM_Plan_Report_${data?.equipment || ''}_${data?.monthYear || ''}`,
        pageStyle: `
            @page {
                size: landscape;
                margin: 0;
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            }
        `,
    });

    if (!data) return null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            className="max-w-[1200px] w-[95vw] p-0"
            showCloseButton={false}
        >
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden flex flex-col h-[90vh]">
                {/* Header */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900 sticky top-0 z-10">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">ตัวอย่างก่อนพิมพ์</h3>
                    <div className="flex gap-2">
                        <Button
                            variant="primary"
                            onClick={() => handlePrint()}
                            className="primary-root text-white px-4 py-2 flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            พิมพ์
                        </Button>
                        <Button
                            variant="outline"
                            onClick={onClose}
                            className="px-4 py-2"
                        >
                            ปิด
                        </Button>
                    </div>
                </div>

                {/* Print Content Scrollable Area */}
                <div className="flex-1 overflow-auto bg-gray-100 p-8">
                    <div
                        ref={printRef}
                        className="print-root w-full min-w-[297mm] mx-auto bg-white shadow-sm p-8 print:p-0 print:m-0 print:shadow-none print:min-w-0"
                        style={{ minHeight: '210mm' }}
                    >
                        {/* Styles for printing */}
                        <style dangerouslySetInnerHTML={{
                            __html: `
                            @media print {
                                body {
                                    margin: 0;
                                }
                                .no-print {
                                    display: none !important;
                                }
                                /* แถบหัวกระดาษสีขาวคงที่ทุกหน้า */
                                .print-header {
                                    position: fixed;
                                    top: 0;
                                    left: 0;
                                    right: 0;
                                    height: 1.0cm;
                                    background: #fff;
                                    z-index: 9999;
                                    display: flex;
                                    align-items: center;
                                    justify-content: flex-end;
                                    padding-right: 0.5cm;
                                }

                                /* เว้นระยะขอบกระดาษและระยะหัวกระดาษหน้าแรก */
                                .print-root {
                                    padding: 1.5cm 1cm; /* ใช้ padding แทน margin ของ @page เพื่อลบ header/footer browser */
                                }

                                /* แถบวันที่พิมพ์ */
                                .print-header span {
                                    font-size: 10px;
                                    color: #999;
                                    margin-top: 0.5cm;
                                }

                                /* แถวเว้นระยะสำหรับหน้า 2, 3... (แสดงเฉพาะในโหมด print) */
                                .print-spacer-row {
                                    display: table-row;
                                }
                                
                                /* ใช้ thead::before เพื่อสร้างแถวเว้นระยะในหน้าถัดไป (หน้า 2, 3...) */
                                thead::before {
                                    content: '';
                                    display: table-row;
                                    height: 1.0cm;
                                    background: #fff;
                                }
                                
                                /* ซ่อน thead::before ในหน้าแรก - ใช้วิธีตรวจสอบว่าตารางอยู่ที่จุดเริ่มต้นของหน้าแรก */
                                .print-root > *:first-child table thead::before {
                                    display: none !important;
                                }
                                
                                /* ซ่อนแถวเว้นระยะในหน้าแรก (แถวแรกของ thead) */
                                thead tr.print-spacer-row:first-child {
                                    display: none !important;
                                }
                            }
                            
                            /* ซ่อนแถวเว้นระยะในโหมดปกติ (ไม่ใช่ print) */
                            .print-spacer-row {
                                display: none;
                            }
                        `}} />

                        {/* Repeated Header for Print (ทุกหน้า) */}
                        <div className="hidden print:flex print-header">
                            <span className="text-[10px] text-gray-400">
                                พิมพ์เอกสารวันที่ {dayjs().add(543, 'year').format('DD/MM/YYYY HH.mm')} น.
                            </span>
                        </div>

                        {/* Report Header */}
                        <div className="text-center mb-6 relative">
                            <h1 className="text-2xl font-bold text-[#1a2231] mb-2">{data.company}</h1>
                            <h2 className="text-xl font-bold flex justify-center items-center gap-2 text-[#4e89a8]">
                                <span>ใบบันทึกผล PM</span>
                                <span>เดือน {data.monthYear}</span>
                            </h2>
                        </div>

                        {/* Info Grid */}
                        <div className="grid grid-cols-3 gap-x-8 gap-y-4 mb-8 text-xs">
                            <div>
                                <div className="text-[#4e89a8] font-semibold mb-1">ประเภทอุปกรณ์</div>
                                <div className="text-gray-900">{data.equipmentType || '-'}</div>
                            </div>
                            <div>
                                <div className="text-[#4e89a8] font-semibold mb-1">อุปกรณ์</div>
                                <div className="text-gray-900">{data.equipment || '-'}</div>
                            </div>
                            <div>
                                <div className="text-[#4e89a8] font-semibold mb-1">ตำแหน่งที่ตั้ง</div>
                                <div className="text-gray-900">{data.location || '-'}</div>
                            </div>
                            <div>
                                <div className="text-[#4e89a8] font-semibold mb-1">ชื่อเช็คชีท</div>
                                <div className="text-gray-900">{data.checksheetName || '-'}</div>
                            </div>
                            <div>
                                <div className="text-[#4e89a8] font-semibold mb-1">ฝ่าย</div>
                                <div className="text-gray-900">{data.part || '-'}</div>
                            </div>
                            <div>
                                <div className="text-[#4e89a8] font-semibold mb-1">แผนก</div>
                                <div className="text-gray-900">{data.department || '-'}</div>
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="flex items-center gap-6 mb-4 text-xs">
                            <div className="flex items-center gap-1.5">
                                <div className="w-[14px] h-[14px] rounded-full border-2 border-gray-400 bg-gray-200"></div>
                                <span className="font-medium text-gray-700">แผน</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <img src="/images/approved.svg" alt="ปกติ" className="w-[14px] h-[14px] brightness-75" />
                                <span className="font-medium text-gray-700">ปกติ</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <img src="/images/cancel.svg" alt="ผิดปกติ" className="w-[14px] h-[14px]" />
                                <span className="font-medium text-gray-700">ผิดปกติ</span>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="w-full overflow-hidden">
                            <table className="w-full text-[10px] border-separate border-spacing-0">
                                <thead>
                                    {/* แถวเว้นระยะสำหรับหน้า 2, 3... (ป้องกันเนื้อหาโดนวันที่พิมพ์บัง) */}
                                    <tr className="print-spacer-row">
                                        <th colSpan={35} style={{ height: '1.0cm', border: 'none', background: '#fff', padding: 0 }}></th>
                                    </tr>
                                    <tr className="bg-gray-100">
                                        <th className="border-l border-t border-r border-b border-gray-400 p-1 text-center w-[30px]">ที่</th>
                                        <th className="border-t border-r border-b border-gray-400 p-1 text-left min-w-[120px]">รายการ</th>
                                        {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                                            <th key={day} className="border-t border-r border-b border-gray-400 p-0 text-center w-[20px]">{day}</th>
                                        ))}
                                        <th className="border-t border-r border-b border-gray-400 p-1 text-left w-[80px]">วิธีการ</th>
                                        <th className="border-t border-r border-b border-gray-400 p-1 text-left w-[100px]">มาตรฐาน</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.rows.map((row, index) => (
                                        <tr key={index}>
                                            <td className="border-l border-r border-b border-gray-400 p-1 text-center">{index + 1}</td>
                                            <td className="border-r border-b border-gray-400 p-1">{row.item}</td>
                                            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                                                <td key={day} className="border-r border-b border-gray-400 p-0 text-center align-middle h-6">
                                                    {row.dayResults && row.dayResults[day] === 'pass' && (
                                                        <div className="flex justify-center items-center">
                                                            <img src="/images/approved.svg" alt="ผ่าน" className="w-[12px] h-[12px] brightness-75" />
                                                        </div>
                                                    )}
                                                    {row.dayResults && row.dayResults[day] === 'fail' && (
                                                        <div className="flex justify-center items-center">
                                                            <img src="/images/cancel.svg" alt="ไม่ผ่าน" className="w-[12px] h-[12px]" />
                                                        </div>
                                                    )}
                                                    {(!row.dayResults || !row.dayResults[day]) && (
                                                        <div className="flex justify-center items-center">
                                                            <div className="w-[10px] h-[10px] rounded-full border border-gray-400 bg-gray-100"></div>
                                                        </div>
                                                    )}
                                                </td>
                                            ))}
                                            <td className="border-r border-b border-gray-400 p-1 align-top">{row.method}</td>
                                            <td className="border-r border-b border-gray-400 p-1 align-top">{row.standard}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Print Date (Modal Preview) */}
                        <div className="text-right text-[10px] text-gray-400 mb-2 print:hidden">
                            พิมพ์เอกสารวันที่ {dayjs().add(543, 'year').format('DD/MM/YYYY HH.mm')} น.
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
