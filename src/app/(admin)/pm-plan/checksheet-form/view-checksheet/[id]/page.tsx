'use client';
import * as React from "react";
import { useParams } from "next/navigation";
import { useReactToPrint } from "react-to-print";
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from "@/services/api";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

// Helper function to decode HTML entities (handles multiple encoding)
const decodeHtmlEntities = (text: string | null | undefined): string => {
    if (!text) return '';
    
    // Check if we're in browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        // Fallback for server-side: decode multiple times to handle double/triple encoding
        let decoded = text;
        // Decode multiple times to handle cases like &amp;amp;quot;
        for (let i = 0; i < 3; i++) {
            decoded = decoded
                .replace(/&amp;amp;/g, '&amp;')
                .replace(/&amp;/g, '&')
                .replace(/&quot;/g, '"')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&#39;/g, "'")
                .replace(/&nbsp;/g, ' ')
                .replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(dec))
                .replace(/&#x([a-f\d]+);/gi, (match, hex) => String.fromCharCode(parseInt(hex, 16)));
        }
        return decoded;
    }
    
    // Use DOMParser for better UTF-8 and emoji support
    try {
        const parser = new DOMParser();
        // Decode multiple times to handle double/triple encoding
        let decoded = text;
        for (let i = 0; i < 3; i++) {
            const doc = parser.parseFromString(`<!DOCTYPE html><body>${decoded}</body>`, 'text/html');
            decoded = doc.body.textContent || doc.body.innerText || decoded;
        }
        return decoded;
    } catch (error) {
        // Fallback to textarea method
        try {
            let decoded = text;
            for (let i = 0; i < 3; i++) {
                const textarea = document.createElement('textarea');
                textarea.innerHTML = decoded;
                decoded = textarea.value;
            }
            return decoded;
        } catch (e) {
            return text;
        }
    }
};

interface InspectionItem {
    no: number;
    item: string;
    standard: string;
    method: string;
    resultName: string;
    resultValue: string;
    minValue: string;
    maxValue: string;
    result: string;
    note: string;
    img: string;
}

interface CheckupReportData {
    id: number;
    workOrderNo: string;
    equipmentCode: string;
    equipmentName: string;
    equipmentType: string;
    location: string;
    department: string;
    checksheetName: string;
    checksheetDescription: string;
    operatedBy: string;
    employee: string;
    performedBy: string;
    completionDate: string;
    startTime: string;
    endTime: string;
    usedTime: string;
    calculatedTime: string;
    inspectionItems: InspectionItem[];
    signature: string;
    doc_no: string | null;
    company_image?: string | null;
}

interface CheckpointItem {
    checksheetList_id: string;
    checkpoint_name: string;
    standards: string;
    abnormal_behavior: string;
    check_results: number;
    images: string;
    is_require_images: number;
    inspection_methods: string;
}

interface ApiResponse {
    checksheet_id: string;
    checksheet_name: string;
    checksheet_description: string | null;
    running_no: number;
    revision_no: string;
    doc_no: string;
    checkpoint_image: string;
    is_use_spare_parts: number;
    part_id: string;
    part_code: string;
    department_id: string;
    company_id: string;
    create_date: string;
    create_by: number;
    update_date: string | null;
    update_by: number | null;
    assign_by: number | null;
    checksheetList: CheckpointItem[];
    company_image: string | null;
}

export default function PMCheckupReportView() {
    const params = useParams();
    const id = (params && params.id) as string | undefined;
    const [isLoading, setIsLoading] = React.useState(true);
    const printRef = React.useRef<HTMLDivElement>(null);
    const [revisionNo, setRevisionNo] = React.useState<string>('');
    const [createDate, setCreateDate] = React.useState<string>('');
    const [reportData, setReportData] = React.useState<CheckupReportData>({
        id: 0,
        workOrderNo: '-',
        equipmentCode: '-',
        equipmentName: '-',
        equipmentType: '-',
        location: '-',
        department: 'แผนก',
        checksheetName: 'กำลังโหลด...',
        checksheetDescription: '-',
        operatedBy: '-',
        employee: '-',
        performedBy: '',
        completionDate: '-',
        startTime: '-',
        endTime: '-',
        usedTime: '-',
        calculatedTime: '-',
        inspectionItems: [],
        signature: '',
        doc_no: null,
        company_image: null
    });

    React.useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await callApi<ApiResponse>(
                    `${API_BASE_URL}/v1/maintenance-plan/view-check-sheet/${id}`,
                    "GET"
                );

                console.log('res:', response);
                if (response) {
                    // เก็บ revision_no และ create_date สำหรับแสดงใน footer
                    setRevisionNo(response.revision_no || '');
                    setCreateDate(response.create_date || '');

                    // Transform API response to match your CheckupReportData type
                    setReportData({
                        id: response.running_no || 0,
                        workOrderNo: response.doc_no || '-',
                        company_image: response.company_image || null,
                        equipmentCode: '',
                        equipmentName: '',
                        equipmentType: '-',
                        location: '-',
                        department: '',
                        checksheetName: response.checksheet_name || 'ไม่ระบุ',
                        checksheetDescription: response.checksheet_description || '-',
                        operatedBy: '-',
                        employee: response.assign_by ? String(response.assign_by) : '-',
                        performedBy: '-',
                        completionDate: '-',
                        startTime: '-',
                        endTime: '-',
                        usedTime: '-',
                        calculatedTime: '-',
                        inspectionItems: response.checksheetList?.map((item, index) => {
                            // Map check_results: 0 = not selected, 1 = pass, 2 = fail
                            let result = '';
                            if (item.check_results === 1) {
                                result = 'pass';
                            } else if (item.check_results === 2) {
                                result = 'fail';
                            }

                            return {
                                no: index + 1,
                                item: item.checkpoint_name || '',
                                standard: item.standards || '',
                                method: item.inspection_methods || '',
                                resultName: '',
                                resultValue: '',
                                minValue: '',
                                maxValue: '',
                                result: result,
                                note: item.abnormal_behavior || '',
                                img: item.images || ''
                            };
                        }) || [],
                        signature: response.create_by ? `User ${response.create_by}` : '',
                        doc_no: response.doc_no || null
                    });
                }
            } catch (error) {
                console.error('Error fetching check sheet data:', error);
                // Optionally set some error state here
            } finally {
                setIsLoading(false);
            }
        };

        if (id) {
            fetchData();
        } else {
            setIsLoading(false);
        }
    }, [id]);

        const handlePrint = useReactToPrint({
            contentRef: printRef,
            documentTitle: "ใบรับรถเข้าซ่อม",
            pageStyle: `
                   @page {
                       size: A4;
                       margin: 3mm;
                   }
                   @media print {
                       body {
                       -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                       }
                   }
               `,
        });

    const handleClose = () => {
        window.close();
    };

    // Helper function to format equipment display
    const formatEquipment = (code: string, name: string): string => {
        const hasCode = code && code !== '-';
        const hasName = name && name !== '-';

        if (!hasCode && !hasName) {
            return '-';
        }

        if (hasCode && hasName) {
            return `${code} - ${name}`;
        }

        return hasCode ? code : name;
    };

    // Helper function to get image URL
    const getImageUrl = (imagePath: string | null | undefined): string | null => {
        if (!imagePath || imagePath.trim() === '') return null;

        // Get API base URL
        const getApiBaseUrl = () => {
            if (typeof window !== "undefined") {
                const hostname = window.location.hostname;
                const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || "kdsdev.ptgpms.com";
                const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || "ptgpms.com";

                if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
                    return `https://www.${DOMAIN_DEV}/api/`;
                } else if (hostname.includes(DOMAIN_DEV)) {
                    return `https://www.${DOMAIN_DEV}/api/`;
                } else {
                    return `https://www.${DOMAIN_PROD}/api/`;
                }
            }
            return process.env.NEXT_PUBLIC_ENV === "development"
                ? `https://www.${process.env.NEXT_PUBLIC_DOMAIN_DEV || "kdsdev.ptgpms.com"}/api/`
                : `https://www.${process.env.NEXT_PUBLIC_DOMAIN_PROD || "ptgpms.com"}/api/`;
        };

        const baseUrl = getApiBaseUrl();
        // Ensure baseUrl ends with /api/
        const cleanBaseUrl = baseUrl.endsWith('/api/') ? baseUrl : baseUrl.replace(/\/$/, '') + '/api/';

        // Handle image path - if it's already a full URL, return it
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }

        // Remove leading slash from imagePath if exists
        const cleanImagePath = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;

        // API serves images from /api/uploads/PmPlan/{path}
        // Example: "PmPlan/20251113114812-xxx.jpg" -> "https://www.domain.com/api/uploads/PmPlan/20251113114812-xxx.jpg"
        return `${cleanBaseUrl}uploads/${cleanImagePath}`;
    };

    const getCompanyLogoImageUrl = (imagePath: string | null | undefined): string | null => {
        if (!imagePath || imagePath.trim() === '') return null;

        // Get API base URL
        const getApiBaseUrl = () => {
            if (typeof window !== "undefined") {
                const hostname = window.location.hostname;
                const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || "kdsdev.ptgpms.com";
                const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || "ptgpms.com";

                if (hostname === "localhost" || hostname.includes("127.0.0.1")) {
                    return `https://www.${DOMAIN_DEV}/api/`;
                } else if (hostname.includes(DOMAIN_DEV)) {
                    return `https://www.${DOMAIN_DEV}/api/`;
                } else {
                    return `https://www.${DOMAIN_PROD}/api/`;
                }
            }
            return process.env.NEXT_PUBLIC_ENV === "development"
                ? `https://www.${process.env.NEXT_PUBLIC_DOMAIN_DEV || "kdsdev.ptgpms.com"}/api/`
                : `https://www.${process.env.NEXT_PUBLIC_DOMAIN_PROD || "ptgpms.com"}/api/`;
        };

        const baseUrl = getApiBaseUrl();
        // Ensure baseUrl ends with /api/
        const cleanBaseUrl = baseUrl.endsWith('/api/') ? baseUrl : baseUrl.replace(/\/$/, '') + '/api/public/';

        // Handle image path - if it's already a full URL, return it
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }

        // Remove leading slash from imagePath if exists
        const cleanImagePath = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;

        // API serves images from /api/uploads/PmPlan/{path}
        // Example: "PmPlan/20251113114812-xxx.jpg" -> "https://www.domain.com/api/uploads/PmPlan/20251113114812-xxx.jpg"
        return `${cleanBaseUrl}public/uploads/${cleanImagePath}`;
    };
    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    <p className="text-gray-600">กำลังโหลดข้อมูล...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100">
            {/* Print Controls - Hidden when printing */}
            <div className="bg-white shadow-sm p-4 no-print sticky top-0 z-10">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <h1 className="text-lg font-semibold text-gray-900">ใบบันทึกผล PM</h1>
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={handleClose}
                            className="px-4 py-2"
                        >
                            ปิด
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePrint}
                            className="primary-root text-white px-4 py-2"
                        >
                            <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            พิมพ์
                        </Button>
                    </div>
                </div>
            </div>

            {/* Report Content */}
            <div ref={printRef} className="max-w-[210mm] mx-auto bg-white shadow-lg my-8 print:my-0 print:shadow-none print:max-w-full print-content-wrapper">
                <div className="pdfPMHeader !z-0 !h-[50px]"></div>
                                                <div className="flex justify-between items-start">
                                                    {reportData.company_image && (
                                                        <div className="p-3 px-4 z-1 mt-4 ml-1" style={{clipPath: 'polygon(100% -5.42%, 85% 100.00%, 0% 100%, 0% 0%)', background: '#fff'}}>
                                                            <Image
                                                                src={reportData.company_image}
                                                                alt="Company Logo"
                                                                width={0}
                                                                height={20}
                                                                sizes="auto"
                                                                className="h-[20px] w-auto object-contain"
                                                            />
                                                        </div>
                                                    )}
                                                    <h1 className=" px-4  py-1 z-1 text-white text-lg font-semibold text-center mt-4">ใบบันทึกผลการบำรุงรักษาตามแผน</h1>
                                                    <div className="p-3 text-xs text-end mt-4">
                                                        <span className="font-medium">เลขที่ใบ PM : </span>
                                                        <div className="whitespace-nowrap">{reportData.workOrderNo}</div>
                                                    </div>
                                                </div>
                <div className="-mt-3 p-8 print:p-6">
                    {/* Header */}
                    {/* <div className="text-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">ผาทองทุ่งสง จำกัด</h1>
                        <h2 className="text-lg font-semibold text-cyan-600">ใบบันทึกผล PM</h2>
                    </div> */}

                    {/* Work Order Info */}
                    <div className="mb-6 text-xs">


                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <span className="font-medium text-cyan-600">ประเภทอุปกรณ์</span>
                                <div>{reportData.equipmentType || '-'}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">อุปกรณ์</span>
                                <div>{formatEquipment(reportData.equipmentCode || '-', reportData.equipmentName || '-')}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">ตำแหน่งที่ตั้ง</span>
                                <div>{reportData.location || '-'}</div>
                                {reportData.department && reportData.department !== '-' && (
                                    <div className="text-gray-600">{reportData.department}</div>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <span className="font-medium text-cyan-600">ชื่อเช็คชีท</span>
                                <div>{reportData.checksheetName || '-'}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">บันทึกผลโดย</span>
                                <div>{reportData.operatedBy || '-'}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">มอบหมายโดย</span>
                                {/* <div>{reportData.employee && reportData.employee.trim() !== '' ? reportData.employee : '-'}</div> */}
                                <div>-</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <span className="font-medium text-cyan-600">วันที่กำหนดการตรวจ</span>
                                <div>{reportData.completionDate || '-'}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">วันเวลาที่ดำเนินการจริง</span>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><span className="text-blue-600"></span> {reportData.startTime || '-'}</div>
                                </div>
                            </div>
                            <div></div>
                        </div>

                        <div className="w-full mb-3">
                            <div className="flex-1">
                                <span className="font-medium text-cyan-600">ผลการปฏิบัติงาน/เสนอแนะ</span>
                                <div>{reportData.performedBy || '-'}</div>
                            </div>
                        </div>
                    </div>

                    {/* Inspection Table */}
                    <div className="mb-6 text-xs contents">
                        <table className="w-full border-collapse border border-gray-300 text-xs print-table-white-bg">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border border-gray-300 p-2 text-center">ผลลัพธ์</th>
                                    <th className="border border-gray-300 p-2 text-center">รายการ</th>
                                    <th className="border border-gray-300 p-2 text-center">มาตรฐานการตรวจสอบ</th>
                                    <th className="border border-gray-300 p-2 text-center">วิธีการตรวจสอบ</th>
                                    <th className="border border-gray-300 p-2 text-center">ค่าที่วัดได้</th>
                                </tr>

                            </thead>
                            <tbody>
                                {(reportData.inspectionItems || []).map((item) => (
                                    <tr key={item.no}>
                                        <td className="border border-gray-300 p-2 text-center align-top">
                                            {/* {item.result === 'pass' && (
                                                <div className="flex justify-center">
                                                    <Image
                                                        src="/images/approved.svg"
                                                        alt="ผ่าน"
                                                        width={18}
                                                        height={18}
                                                        className="brightness-75"
                                                    />
                                                </div>
                                            )}
                                            {item.result === 'fail' && (
                                                <div className="flex justify-center">
                                                    <Image
                                                        src="/images/cancel.svg"
                                                        alt="ไม่ผ่าน"
                                                        width={18}
                                                        height={18}
                                                    />
                                                </div>
                                            )}
                                            {!item.result && <span>-</span>} */}
                                            <span>-</span>
                                        </td>
                                        <td className="border border-gray-300 p-2 align-top">{item.item || '-'}

                                            {item.img && getImageUrl(item.img) && (
                                                <div className="flex justify-center">
                                                    <Image
                                                        src={getImageUrl(item.img) || ''}
                                                        alt="รูปภาพ"
                                                        width={100}
                                                        height={100}
                                                        className="max-w-full max-h-24 object-contain mt-2"
                                                    />
                                                </div>
                                            )}
                                        </td>
                                        <td className="border border-gray-300 p-2 align-top">{item.standard || '-'}</td>
                                        <td className="border border-gray-300 p-2 align-top">{item.method || '-'}</td>
                                        <td className="border border-gray-300 p-2 text-center align-top">{item.resultName || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Description Section */}
                    <div className="mt-6 mb-8 text-xs">
                        <div className="font-medium text-cyan-600 mb-1">คำอธิบาย</div>
                        <div className="text-gray-800">{decodeHtmlEntities(reportData.checksheetDescription)}</div>
                    </div>

                    {/* Footer - แสดงทุกหน้า (doc_no, revision_no) */}
                    <div className="print-footer-every-page">
                        <div className="text-left text-xs print-footer-left">
                            {(() => {
                                // Format: {doc_no}, {revision_no}
                                const docNo = reportData.doc_no || '';
                                const rev = revisionNo ? `${revisionNo.padStart(2, '0')}` : '';
                                
                                const parts = [docNo, rev].filter(Boolean);
                                return parts.join(', ') || '';
                            })()}
                        </div>
                    </div>

                    {/* White overlay เพื่อซ่อน signature ที่แสดงผิดในหน้าทั่วไป */}
                    <div className="print-signature-overlay print-hide-on-last-page"></div>

                    {/* Signature Section - แสดงเฉพาะหน้าสุดท้าย */}
                    <div className="signature-container print-signature-last-page">
                        <div className="mt-12 text-right text-xs print-signature">
                            <div className="inline-block">
                                <div className="mb-16">
                                    <div className="mb-2">ลายชื่อผู้บันทึก</div>
                                </div>
                                <div style={{ justifySelf: 'center' }}>
                                    {reportData.operatedBy && reportData.operatedBy !== '-' && (
                                        <div className="mb-2">{reportData.operatedBy}</div>
                                    )}
                                </div>
                                <div className="border-t border-gray-400 pt-2 w-40 mx-auto"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Print Styles */}
            <style jsx global>{`
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                    @page {
                        margin: 0.5cm;
                        size: A4;
                    }
                    
                    /* ตาราง - พื้นหลังสีขาวเพื่อไม่ให้ทะลุเห็นข้างหลัง */
                    .print-table-white-bg {
                        background-color: white !important;
                    }
                    .print-table-white-bg thead,
                    .print-table-white-bg tbody,
                    .print-table-white-bg tr,
                    .print-table-white-bg td,
                    .print-table-white-bg th {
                        background-color: white !important;
                    }
                    
                    /* Footer - แสดงทุกหน้า (doc_no, revision_no) - ตำแหน่งท้ายกระดาษซ้าย */
                    .print-footer-every-page {
                        position: fixed;
                        bottom: 10px;
                        left: 10px;
                        z-index: 1000;
                    }
                    .print-footer-left {
                        font-size: 10px;
                    }
                    
                    /* White overlay เพื่อซ่อน signature ที่แสดงผิดในหน้าทั่วไป */
                    /* แสดงทุกหน้า ยกเว้นหน้าสุดท้าย */
                    .print-signature-overlay {
                        position: fixed;
                        bottom: 0;
                        right: 0;
                        width: 250px;
                        height: 120px;
                        background-color: white;
                        z-index: 999;
                        /* แสดงทุกหน้า */
                        display: block;
                    }
                    
                    /* ซ่อน white overlay ในหน้าสุดท้าย */
                    /* ใช้ trick: เมื่อ signature-container อยู่ท้ายสุด overlay จะถูกซ่อน */
                    .signature-container:last-child ~ .print-hide-on-last-page,
                    .signature-container:last-of-type ~ .print-hide-on-last-page,
                    .print-content-wrapper:has(.signature-container:last-child) .print-hide-on-last-page {
                        display: none !important;
                    }
                    
                    /* Signature container - แสดงเฉพาะหน้าสุดท้าย */
                    /* วางไว้ท้ายสุดของ content เพื่อให้ไปอยู่หน้าสุดท้าย */
                    .signature-container {
                        page-break-inside: avoid;
                        break-inside: avoid-page;
                        display: block;
                        position: relative;
                        /* ใช้ margin-top เพื่อให้มีพื้นที่ว่างก่อนหน้า signature */
                        margin-top: 2cm;
                        /* ใช้ min-height เพื่อให้มีพื้นที่สำหรับ signature */
                        min-height: 5cm;
                        /* ใช้ page-break-before: auto เพื่อให้ไปหน้าใหม่ถ้าจำเป็น */
                        page-break-before: auto;
                    }
                    
                    /* Signature - ใช้ absolute position เพื่อให้ไปอยู่ท้ายสุดของ container */
                    /* เนื่องจาก signature-container อยู่ท้ายสุดของ document มันจะไปอยู่หน้าสุดท้าย */
                    .print-signature {
                        position: absolute;
                        bottom: 10px;
                        right: 10px;
                        page-break-inside: avoid;
                        break-inside: avoid-page;
                        z-index: 1001;
                    }
                }
                
                /* สำหรับหน้าปกติ (ไม่ใช่ print) */
                .print-footer-every-page {
                    display: none;
                }
                
                @media print {
                    .print-footer-every-page {
                        display: block;
                    }
                }
            `}</style>
        </div>
    );
}
