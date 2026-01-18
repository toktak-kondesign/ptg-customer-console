'use client';
import React, { useRef } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useReactToPrint } from "react-to-print";
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi from "@/services/api";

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
    img: string; // เก็บเป็น string (comma-separated) สำหรับ backward compatibility
    images: string[]; // Array of image URLs (split from img)
    comments: string;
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
    signature_img_url: string | null;
    doc_no: string | null;
    qty_normal: number;
    qty_abnormal: number;
    qty_na: number;
    qty_all: number;
    company_image: string | null;
}

// API Response Interfaces
interface PlanByEquipmentListItem {
    pl_id: number;
    plan_id: string;
    checksheetList_id: string;
    checkpoint_images: string | null;
    checkpoint_name: string;
    standards: string;
    inspection_methods: string;
    abnormal_behavior: string;
    data_results: number; // 0 = not selected, 1 = pass, 2 = fail
    data_values: number | string;
    data_images: string | null;
    comments: string | null;
    create_date: string;
    create_by: number;
    update_date: string;
    update_by: number;
}

interface PMPlanResultApiData {
    running_no: number;
    plan_id: string;
    ckByEquipments_id: string;
    pm_no: string;
    equipType_id: string;
    equipType_code: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    plan_date: string;
    checksheet_id: string;
    frequency_id: number;
    frequency_num_days: number;
    alert_id: number;
    alert_num_days: number;
    part_id: string;
    part_code: string | null;
    department_id: string;
    company_id: string;
    company_image :string | null;
    pm_status_id: number;
    assignee: string | null;
    recorder: string | null;
    remark: string;
    qty_normal: number;
    qty_abnormal: number;
    qty_na: number;
    qty_all: number;
    checkup_date: string;
    create_date: string | null;
    create_by: number;
    update_date: string | null;
    update_by: number | null;
    operator: string | null;
    assign_date: string | null;
    assign_by: number | null;
    assign_status: number;
    equipType_name: string;
    EquipID_value: string;
    locName: string | null;
    checksheet_name: string;
    checksheet_description: string | null;
    recorder_name: string | null;
    operator_name: string | null;
    doc_no: string | null;
    signature_img_url: string | null;
    planByEquipmentList: PlanByEquipmentListItem[];
}

interface PMPlanResultApiResponse {
    status: boolean;
    message: string;
    data: PMPlanResultApiData;
}

export default function PMCheckupReportView() {
    const params = useParams();
    const searchParams = useSearchParams();
    const id = (params && params.id) as string | undefined;
    const partId = searchParams ? searchParams.get('part_id') : null;
    const printRef = useRef<HTMLDivElement>(null);

    const [reportData, setReportData] = React.useState<CheckupReportData>({
        id: 1,
        workOrderNo: 'PM_29/10/2025_0008',
        equipmentCode: 'MT630600070',
        equipmentName: 'Feed : (3GrizzlyfeederWVF4F*16F45คิว30HP970RPM)',
        equipmentType: 'MT001 - ฟีดเดอร์',
        location: 'Example : โรงงานผลิต',
        department: 'แผนก',
        checksheetName: 'FM-MT-04 Rev.01 โซ่ไม่ 1 (รายวัน)',
        checksheetDescription: '-',
        operatedBy: '',
        employee: 'No operator',
        performedBy: '',
        completionDate: '29 ต.ค. 2568',
        startTime: '29/10/2568 10:13',
        endTime: '-',
        usedTime: '- minute',
        calculatedTime: '- minute',
        inspectionItems: [
            {
                no: 1, item: 'สายพานลำเลียง', standard: 'ไม่มีรอยฉีกขาด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: ''
            },
            { no: 2, item: 'เรือ', standard: 'ไม่มีรอยฉีกขาด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '/images/pm-plan/images/img_test001.jpg', images: ['/images/pm-plan/images/img_test001.jpg'], comments: '' },
            { no: 3, item: 'มอเตอร์', standard: 'ไม่มีรอยร้าว', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '/images/pm-plan/images/img_test002.jpg', images: ['/images/pm-plan/images/img_test002.jpg'], comments: '' },
            { no: 4, item: 'มูเล่ย์หัวคอนเวย์', standard: 'ไม่มีรอยร้าว', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'fail', note: '', img: '', images: [], comments: '' },
            { no: 5, item: 'สายพานร่อง', standard: 'ต้องตึงไม่ฉีกขาด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: '' },
            { no: 6, item: 'เกียร์ทด', standard: 'ไม่มีรอยรั่วซึม', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: '' },
            { no: 7, item: 'ลูกกลิ้งกลับ', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: '' },
            { no: 8, item: 'ลูกกลิ้งลำเลียงบนคอนเวย์', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: '' },
            { no: 9, item: 'ขารับลูกกลิ้ง', standard: 'ไม่รั่วซึม', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'fail', note: '', img: '', images: [], comments: '' },
            { no: 10, item: 'ลูกกลิ้งลำเลียงบนสวมยาง', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: '' },
            { no: 11, item: 'มูเล่ย์ท้ายคอนเวย์', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '', images: [], comments: '' },
            { no: 12, item: 'ลูกปืนตุ๊กตา', standard: 'มีจารบีหล่อลื่น', method: 'อัดจารบี', resultName: '', resultValue: '', minValue: '', maxValue: '', result: '', note: '', img: '', images: [], comments: '' }
        ],
        signature: '',
        signature_img_url: null,
        doc_no: null,
        qty_normal: 0,
        qty_abnormal: 0,
        qty_na: 0,
        qty_all: 0,
        company_image: null
    });

    const [isLoading, setIsLoading] = React.useState(false);
    const [revisionNo, setRevisionNo] = React.useState<string>('');
    const [createDate, setCreateDate] = React.useState<string>('');

    // Lightbox state
    const [lightboxOpen, setLightboxOpen] = React.useState(false);
    const [lightboxImages, setLightboxImages] = React.useState<string[]>([]);
    const [lightboxIndex, setLightboxIndex] = React.useState(0);

    // Map API response to CheckupReportData
    const mapApiDataToReportData = (apiData: PMPlanResultApiData): CheckupReportData => {
        // Map inspection items
        const inspectionItems: InspectionItem[] = (apiData.planByEquipmentList || []).map((item, index) => {
            // Map data_results: 0 = not selected, 1 = pass, 2 = fail
            let result = '';
            if (item.data_results === 1) {
                result = 'pass';
            } else if (item.data_results === 2) {
                result = 'fail';
            }

            // Split data_images by comma if it contains multiple images
            const dataImages = item.data_images || item.checkpoint_images || '';
            const imageArray = dataImages
                ? dataImages.split(',').map(img => img.trim()).filter(img => img.length > 0)
                : [];

            return {
                no: index + 1,
                item: item.checkpoint_name || '',
                standard: item.standards || '',
                method: item.inspection_methods || '',
                resultName: item.data_values !== null && item.data_values !== undefined && item.data_values !== '' ? String(item.data_values) : '',
                resultValue: item.data_values !== null && item.data_values !== undefined && item.data_values !== '' ? String(item.data_values) : '',
                minValue: '',
                maxValue: '',
                result: result,
                note: item.abnormal_behavior || '',
                img: dataImages, // Keep original string for backward compatibility
                images: imageArray, // Array of image paths
                comments: item.comments || ''
            };
        });

        // Format dates
        const planDate = apiData.plan_date ? dayjs(apiData.plan_date).format('DD MMM BBBB') : '';
        const checkupDateTime = apiData.checkup_date ? dayjs(apiData.checkup_date).format('DD MMM BBBB HH:mm') : '';

        return {
            id: apiData.running_no || 0,
            workOrderNo: apiData.pm_no || '',
            equipmentCode: apiData.EquipID || '',
            equipmentName: apiData.EquipDescription || '',
            equipmentType: `${apiData.equipType_code || ''} - ${apiData.equipType_name || ''}`.trim(),
            location: apiData.locName || '-',
            department: '', // Not available in API response
            checksheetName: apiData.checksheet_name || '',
            checksheetDescription: apiData.checksheet_description || '-',
            operatedBy: apiData.recorder_name || '', // บันทึกผลโดย = recorder_name
            employee: apiData.assign_by ? String(apiData.assign_by) : '-', // มอบหมายโดย = assign_by
            performedBy: apiData.remark || '',
            completionDate: planDate, // วันที่กำหนดการตรวจ = plan_date
            startTime: checkupDateTime, // วันเวลาที่ดำเนินการจริง = checkup_date
            endTime: '-',
            usedTime: '- minute',
            calculatedTime: '- minute',
            inspectionItems: inspectionItems,
            signature: '',
            signature_img_url: apiData.signature_img_url || null,
            doc_no: apiData.doc_no || null,
            qty_normal: apiData.qty_normal || 0,
            qty_abnormal: apiData.qty_abnormal || 0,
            qty_na: apiData.qty_na || 0,
            qty_all: apiData.qty_all || 0,
            company_image: apiData.company_image || null
        };
    };

    // Fetch data from API if part_id exists
    React.useEffect(() => {
        const fetchData = async () => {
            if (!partId) {
                return; // No part_id, use mock data
            }

            setIsLoading(true);
            try {
                const response = await callApi<PMPlanResultApiResponse>(
                    `/v1/maintenance-plan/view-pm-plan-result/${partId}`,
                    'GET'
                );

                if (response && response.status && response.data) {
                    // เก็บ revision_no และ create_date สำหรับแสดงใน footer
                    // ถ้า API response มี revision_no ให้ใช้ ถ้าไม่มีให้เป็นค่าว่าง
                    setRevisionNo((response.data as any).revision_no || '');
                    setCreateDate(response.data.create_date || '');
                    
                    const mappedData = mapApiDataToReportData(response.data);
                    setReportData(mappedData);
                }
            } catch (error) {
                console.error('Error fetching PM plan result:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [partId]);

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
                                src={getCompanyLogoImageUrl('/company/' + reportData.company_image) || ''}
                                alt="Company Logo"
                                width={0}
                                height={80}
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
                    </div> */}

                    {/* Work Order Info */}
                    <div className="mb-6 text-xs">


                        <div className="grid grid-cols-3 gap-4 mb-2">
                            <div>
                                <span className="font-medium text-cyan-600">ประเภทอุปกรณ์</span>
                                <div>{reportData.equipmentType}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">อุปกรณ์</span>
                                <div>{reportData.equipmentCode} - {reportData.equipmentName}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">ตำแหน่งที่ตั้ง</span>
                                <div>{reportData.location}</div>
                                <div className="text-gray-600">{reportData.department}</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-2">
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
                                <div>{reportData.employee || '-'}</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-2">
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

                        <div className="w-full mb-2">
                            <div className="flex-1">
                                <span className="font-medium text-cyan-600">ผลการปฏิบัติงาน/เสนอแนะ</span>
                                <div>{reportData.performedBy || '-'}</div>
                            </div>
                        </div>
                    </div>

                    {/* Inspection Table */}
                    <div className="mb-6 text-xs">
                        <table className="w-full border-collapse border border-gray-300 text-xs print-table-white-bg">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border border-gray-300 p-1 text-center">ผลลัพธ์</th>
                                    <th className="border border-gray-300 p-1 text-center">รายการ</th>
                                    <th className="border border-gray-300 p-1 text-center">มาตรฐานการตรวจสอบ</th>
                                    <th className="border border-gray-300 p-1 text-center">วิธีการตรวจสอบ</th>
                                    <th className="border border-gray-300 p-1 text-center">ค่าที่วัดได้</th>
                                </tr>

                            </thead>
                            <tbody>
                                {(reportData.inspectionItems || []).map((item) => (
                                    <tr key={item.no}>
                                        <td className="border border-gray-300 p-1 text-center align-top">
                                            {item.result === 'pass' && (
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
                                            {!item.result && <span>-</span>}
                                        </td>
                                        <td className="border border-gray-300 p-1 align-top">{item.item}

                                            {/* แสดงรูปภาพหลายรูป - แนวนอน */}
                                            {item.images && item.images.length > 0 && (
                                                <div className="mt-2">
                                                    <div className="flex flex-row gap-2">
                                                        {item.images.map((imagePath, imgIdx) => {
                                                            const imageUrl = getImageUrl(imagePath);
                                                            if (!imageUrl) return null;
                                                            
                                                            return (
                                                                <div
                                                                    key={imgIdx}
                                                                    className="relative"
                                                                >
                                                                    <Image
                                                                        src={imageUrl}
                                                                        alt={`รูปภาพ ${imgIdx + 1}`}
                                                                        width={120}
                                                                        height={120}
                                                                        className="max-w-[120px] max-h-[120px] object-contain border border-gray-300 rounded"
                                                                    />
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                            {item.comments && (
                                                <div className="flex justify-start mt-2">
                                                    <span className="text-gray-600">comments: {item.comments ?? '-'}</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="border border-gray-300 p-1 align-top">{item.standard}</td>
                                        <td className="border border-gray-300 p-1 align-top">{item.method}</td>
                                        <td className="border border-gray-300 p-1 text-center align-top">{item.resultName}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Description Section */}
                    <div className="mb-8 text-xs">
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
                    {/* แสดงทุกหน้า ยกเว้นหน้าสุดท้าย */}
                    <div className="print-signature-overlay print-hide-on-last-page"></div>

                    {/* Signature Section - แสดงเฉพาะหน้าสุดท้าย */}
                    <div className="signature-container print-signature-last-page">
                        <div className="mt-12 text-right text-xs print-signature">
                            <div className="inline-block">
                                <div className={reportData.signature_img_url ? 'mb-2' : 'mb-16'}>
                                    <div className="mb-2">ลายชื่อผู้บันทึก</div>
                                    {reportData.signature_img_url && (
                                        <div className="flex justify-end">
                                            <Image
                                                src={reportData.signature_img_url}
                                                alt="ลายชื่อ"
                                                width={120}
                                                height={60}
                                                className="object-contain max-w-[120px] max-h-[60px]"
                                            />
                                        </div>
                                    )}
                                </div>
                                <div style={{ justifySelf: 'center' }}>
                                    {reportData.operatedBy && (
                                        <div className="mb-2">{reportData.operatedBy}</div>
                                    )}
                                </div>
                                <div className="border-t border-gray-400 pt-2 w-40 mx-auto"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Lightbox Modal */}
            {lightboxOpen && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center"
                    onClick={() => setLightboxOpen(false)}
                >
                    <div className="relative max-w-7xl max-h-[90vh] w-full h-full flex items-center justify-center p-4">
                        {/* Close Button */}
                        <button
                            onClick={() => setLightboxOpen(false)}
                            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10 bg-black bg-opacity-50 rounded-full p-2"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>

                        {/* Previous Button */}
                        {lightboxImages.length > 1 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLightboxIndex((prev) => (prev > 0 ? prev - 1 : lightboxImages.length - 1));
                                }}
                                className="absolute left-4 text-white hover:text-gray-300 z-10 bg-black bg-opacity-50 rounded-full p-2"
                            >
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                        )}

                        {/* Image */}
                        <img
                            src={lightboxImages[lightboxIndex]}
                            alt={`Image ${lightboxIndex + 1}`}
                            className="max-w-full max-h-full object-contain"
                            onClick={(e) => e.stopPropagation()}
                        />

                        {/* Next Button */}
                        {lightboxImages.length > 1 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLightboxIndex((prev) => (prev < lightboxImages.length - 1 ? prev + 1 : 0));
                                }}
                                className="absolute right-4 text-white hover:text-gray-300 z-10 bg-black bg-opacity-50 rounded-full p-2"
                            >
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        )}

                        {/* Image Counter */}
                        {lightboxImages.length > 1 && (
                            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white bg-black bg-opacity-50 px-4 py-2 rounded">
                                {lightboxIndex + 1} / {lightboxImages.length}
                            </div>
                        )}
                    </div>
                </div>
            )}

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
                    
                    /* ซ่อน white overlay ในหน้าสุดท้าย */
                    .signature-container:last-child ~ .print-signature-overlay,
                    .signature-container:last-of-type ~ .print-signature-overlay {
                        display: none !important;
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
