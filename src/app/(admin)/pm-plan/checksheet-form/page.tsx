'use client';
import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { createPortal } from 'react-dom';
import Image from "next/image";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import Select, { MultiValue } from 'react-select';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';
import callApi from '@/services/api';
import { getAccessToken } from '@/services/authStorage';
import Swal from 'sweetalert2';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

// Helper function to decode HTML entities and preserve emoji/unicode characters
const decodeHtmlEntities = (text: string | null | undefined): string => {
    if (!text) return '';

    // Check if we're in browser environment
    if (typeof document === 'undefined') {
        // Fallback for SSR: manually decode common entities
        return text
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&nbsp;/g, ' ')
            .replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(dec))
            .replace(/&#x([a-f\d]+);/gi, (match, hex) => String.fromCharCode(parseInt(hex, 16)));
    }

    try {
        // Use DOMParser for better UTF-8 and emoji support
        const parser = new DOMParser();
        const doc = parser.parseFromString(`<!DOCTYPE html><body>${text}</body>`, 'text/html');
        const decoded = doc.body.textContent || doc.body.innerText || '';
        return decoded;
    } catch (error) {
        // Fallback to textarea method if DOMParser fails
        try {
            const textarea = document.createElement('textarea');
            textarea.innerHTML = text;
            return textarea.value;
        } catch (e) {
            // Final fallback: return as-is if both methods fail
            return text;
        }
    }
};

interface CheckSheetData {
    id: number;
    running_no?: number; // Original running_no from API
    checksheetId: string; // UUID จาก checksheet_id
    name: string;
    itemCount: number;
    useSpareParts: boolean;
    createdDate: string;
    createdBy: string; // ใช้ create_by_name
    updateDate?: string; // update_date
    updateBy?: string; // update_by (อาจเป็นชื่อผู้แก้ไข)
    docNo?: string; // เลขที่เอกสารควบคุม
    revisionNo?: string; // Revision No.
    rawData?: any; // เก็บข้อมูลเต็มจาก API สำหรับใช้ตอน edit
}

interface ImageBlob {
    blob: Blob;
    fileName: string;
    blobUrl: string;
}

interface InspectionItem {
    id: string;
    point: string;
    standard: string;
    method: string;
    abnormalAction: string;
    priority: string;
    inspectionType: string;
    // ค่าต่ำสุด/ค่าสูงสุด สำหรับกรณีผลการตรวจสอบเป็น "ระบุค่า"
    min_value?: string;
    max_value?: string;
    photo: ImageBlob | null;
    photoRequired: string;
    measurementRequired: string;
}

interface SparePart {
    id: string;
    name: string;
    quantity: number;
}

interface CheckSheetFormData {
    name: string;
    checksheet_score: string;
    revisionNo: string;
    documentNo: string;
    checksheet_description: string;
    inspectionImage: ImageBlob | null;
    inspectionItems: InspectionItem[];
    spareParts: SparePart[];
    estimatedTime: {
        hours: string;
        minutes: string;
    };
}

interface CheckSheetConfig {
    id: string;
    name: string;
    type: string;
    frequency: string;
    notification: string;
    weekdays: string[];
}

interface PMPlanData extends RowData {
    id: number;
    reasonClosePlan: string;
    autoAssign: string;
    machineType: string;
    machineName: string;
    machineLocation: string;
    startDate: string;
    checksheetName: string;
    frequency: string;
    alertBefore: string;
    dayOfRound: string;
    createDate: string;
    createBy: string;
    lastModifyDate: string;
    lastModifier: string;
}

interface EquipmentSchedule {
    id: string;
    equipCode: string;
    equipmentType: string;
    location: string;
    selectedMachine: string;
    checksheetDates: { [checksheetId: string]: string };
}

export default function PMPCheckSheetPage() {
    // State for active tab
    const [activeTab, setActiveTab] = useState<'checksheet' | 'pmplan'>('checksheet');

    // State for PM plan setup type
    const [pmPlanSetupType, setPmPlanSetupType] = useState<'group' | 'individual'>('group');

    // State for equipment category
    const [selectedEquipmentCategory, setSelectedEquipmentCategory] = useState<string>('');

    // State for selected checksheets
    const [selectedChecksheets, setSelectedChecksheets] = useState<MultiValue<{ value: string; label: string }>>([]);

    // State for settings modal
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [checksheetConfigs, setChecksheetConfigs] = useState<CheckSheetConfig[]>([]);

    // State for error modal
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    // State for PM Plan list
    const [pmPlanList, setPmPlanList] = useState<PMPlanData[]>([]);

    // State for equipment schedule table
    const [showScheduleTable, setShowScheduleTable] = useState(false);
    const [equipmentSchedules, setEquipmentSchedules] = useState<EquipmentSchedule[]>([]);

    // State for calendar
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [activeCalendarCell, setActiveCalendarCell] = useState<{ equipmentIndex: number; configId: string } | null>(null);
    const [editModalCalendarOpen, setEditModalCalendarOpen] = useState<boolean>(false);
    const calendarRef = useRef<HTMLDivElement>(null);
    const editModalCalendarRef = useRef<HTMLDivElement>(null);

    // State for modal
    const [showModal, setShowModal] = useState(false);
    const [editingChecksheetId, setEditingChecksheetId] = useState<number | null>(null);
    const [editingChecksheetIdString, setEditingChecksheetIdString] = useState<string | null>(null);
    const [originalFormData, setOriginalFormData] = useState<CheckSheetFormData | null>(null);

    // State for view details modal
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedCheckSheet, setSelectedCheckSheet] = useState<CheckSheetData | null>(null);

    const [selecteOptionsEquipType, setSelecteOptionsEquipType] = useState<any[]>([]);
    const [selecteOptionsCheckSheet, setSelecteOptionsCheckSheet] = useState<any[]>([]);

    // State for edit PM plan modal
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState<PMPlanData | null>(null);
    const [editFormData, setEditFormData] = useState({
        frequency: '',
        notification: '',
        weekdays: [] as string[],
        newStartDate: ''
    });

    // State for close plan modal
    const [showClosePlanModal, setShowClosePlanModal] = useState(false);
    const [closingPlanId, setClosingPlanId] = useState<number | null>(null);
    const [closePlanReason, setClosePlanReason] = useState('');

    // State for delete checksheet modal
    const [showDeleteChecksheetModal, setShowDeleteChecksheetModal] = useState(false);
    const [deletingChecksheetId, setDeletingChecksheetId] = useState<string | null>(null);
    const [deleteReason, setDeleteReason] = useState('');

    // State for individual PM plan setup form
    const [individualFormData, setIndividualFormData] = useState({
        selectedEquipment: '',
        selectedChecksheet: '',
        enableSchedule: false,
        startDate: '',
        frequency: '',
        notification: '',
        weekdays: [] as string[]
    });
    const [individualCalendarOpen, setIndividualCalendarOpen] = useState(false);
    const individualCalendarRef = useRef<HTMLDivElement>(null);

    // State for image previews (using blobUrl from ImageBlob instead)
    const [inspectionImagePreview, setInspectionImagePreview] = useState<string | null>(null);

    // State for loading checksheet data
    const [isLoadingChecksheets, setIsLoadingChecksheets] = useState<boolean>(false);

    // State for search term (input value)
    const [searchTerm, setSearchTerm] = useState<string>('');
    // State for active search term (used for filtering after clicking search button)
    const [activeSearchTerm, setActiveSearchTerm] = useState<string>('');

    // State for form data
    const [formData, setFormData] = useState<CheckSheetFormData>({
        name: '',
        checksheet_score: '',
        revisionNo: '',
        documentNo: '',
        checksheet_description: '',
        inspectionImage: null,
        inspectionItems: [{
            id: '1',
            point: '',
            standard: '',
            method: '',
            abnormalAction: '',
            priority: '',
            inspectionType: '',
            min_value: '',
            max_value: '',
            photo: null,
            photoRequired: 'ไม่บังคับ',
            measurementRequired: 'บังคับ'
        }],
        spareParts: [{
            id: '1',
            name: '',
            quantity: 0
        }],
        estimatedTime: {
            hours: '0',
            minutes: '0'
        }
    });

    // Sample data for checksheet list
    const [checkSheets, setCheckSheets] = useState<CheckSheetData[]>([]);
    const [totalItemsChecksheets, setTotalItemsChecksheets] = useState<number>(0);
    const [tableData, setTableData] = useState<RowData[]>([]);
    const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
    const [tableKey, setTableKey] = useState<number>(0); // Key for resetting DataTable state

    // Helper function to get image URL from API path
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

    // Helper function to create ImageBlob from URL (for existing images from API)
    const createImageBlobFromUrl = async (imageUrl: string, fileName: string): Promise<ImageBlob | null> => {
        try {
            const accessToken = getAccessToken();
            const headers: HeadersInit = {};

            if (accessToken) {
                headers['Authorization'] = `Bearer ${accessToken}`;
            }

            const response = await fetch(imageUrl, {
                method: 'GET',
                headers
            });

            if (!response.ok) {
                // Return null but don't throw error - image might not be accessible
                return null;
            }

            const blob = await response.blob();

            // Check if response is actually an image
            if (!blob.type.startsWith('image/')) {
                return null;
            }

            const blobUrl = URL.createObjectURL(blob);
            return {
                blob,
                fileName,
                blobUrl
            };
        } catch (error) {
            // Return null instead of throwing - allow form to continue without image
            return null;
        }
    };

    // Fetch checksheet list from API with pagination and sorting
    const fetchChecksheetList = React.useCallback(
        async ({
            page,
            pageSize,
            sortColumn,
            sortDirection,
        }: {
            page: number;
            pageSize: number;
            sortColumn: string | null;
            sortDirection: "asc" | "desc";
        }) => {
            setIsLoadingChecksheets(true);
            try {
                // Map sortColumn to API field names
                const sortFieldMap: { [key: string]: string } = {
                    'id': 'running_no',
                    'name': 'checksheet_name',
                    'itemCount': 'checksheetList',
                    'createdDate': 'create_date',
                    'createdBy': 'create_by_name',
                };
                
                const orderField = sortColumn ? (sortFieldMap[sortColumn] || sortColumn) : 'running_no';
                const sortDir = sortDirection || 'desc';

                // Build query parameters
                const queryParams = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: orderField,
                    sort: sortDir,
                });

                // Add search parameter if provided
                if (activeSearchTerm && activeSearchTerm.trim()) {
                    queryParams.append('search', activeSearchTerm.trim());
                }

                const response = await callApi<{
                    total: number;
                    perPage: number | null;
                    page: number | null;
                    data: Array<{
                        checksheet_id: string;
                        running_no: number;
                        checksheet_name: string;
                        revision_no: string;
                        doc_no: string;
                        checksheet_score: string | null;
                        checksheet_description: string | null;
                        checkpoint_image: string;
                        is_use_spare_parts: number; // 0 or 1
                        create_date: string;
                        create_by: number;
                        create_by_name: string; // ชื่อผู้บันทึก
                        update_date: string | null;
                        update_by: number | null;
                        checksheetList: Array<any>;
                    }>;
                }>(`/v1/maintenance-plan/list-check-sheet?${queryParams.toString()}`, 'GET');

                if (response && response.data && Array.isArray(response.data)) {
                    // Transform API response to CheckSheetData format
                    const transformedData: CheckSheetData[] = response.data.map((item, index) => ({
                        id: (page - 1) * pageSize + index + 1, // Use index for display
                        running_no: item.running_no, // Keep original running_no
                        checksheetId: item.checksheet_id || '', // เก็บ UUID
                        name: item.checksheet_name || '',
                        itemCount: item.checksheetList?.length || 0, // นับจำนวนรายการจาก checksheetList array
                        useSpareParts: item.is_use_spare_parts === 1, // แปลง 1/0 เป็น boolean
                        createdDate: item.create_date || new Date().toISOString(),
                        createdBy: item.create_by_name || item.create_by?.toString() || '', // ใช้ create_by_name แทน create_by
                        updateDate: item.update_date || undefined, // update_date
                        updateBy: item.update_by ? item.update_by.toString() : undefined, // update_by (แปลงเป็น string)
                        docNo: item.doc_no || '', // เลขที่เอกสารควบคุม
                        revisionNo: item.revision_no || '', // Revision No.
                        rawData: item // เก็บข้อมูลเต็มสำหรับใช้ตอน edit
                    }));
                    
                    // Convert to RowData format for DataTable
                    const tableDataRows: RowData[] = transformedData.map(sheet => ({
                        id: sheet.id,
                        running_no: sheet.running_no || 0,
                        checksheetId: sheet.checksheetId,
                        name: sheet.name,
                        itemCount: sheet.itemCount,
                        useSpareParts: sheet.useSpareParts,
                        createdDate: sheet.createdDate,
                        createdBy: sheet.createdBy,
                        actions: ''
                    }));

                    setCheckSheets(transformedData);
                    setTableData(tableDataRows);
                    setTotalItemsChecksheets(response.total || 0);
                } else {
                    setCheckSheets([]);
                    setTableData([]);
                    setTotalItemsChecksheets(0);
                }
            } catch (error: any) {
                // Keep empty array on error, or you can show error message
                setCheckSheets([]);
                setTableData([]);
                setTotalItemsChecksheets(0);
            } finally {
                setIsLoadingChecksheets(false);
            }
        },
        [activeSearchTerm, refetchTrigger]
    );

    // Handle search button click
    const handleSearch = () => {
        // Clear saved sort state by clearing sessionStorage
        if (typeof window !== 'undefined') {
            const pathname = window.location.pathname;
            const stateKey = `datatable_checksheetTable_${pathname.replace(/\//g, '_')}_state`;
            sessionStorage.removeItem(stateKey);
        }
        // Reset table key to force DataTable to reset sort state
        setTableKey((prev) => prev + 1);
        // Update active search term - this will trigger refetch via useCallback dependency
        setActiveSearchTerm(searchTerm);
    };

    // Handle reset search
    const handleResetSearch = () => {
        // Clear search terms
        setSearchTerm('');
        setActiveSearchTerm('');
    };

    // Refetch when activeSearchTerm changes
    useEffect(() => {
        // Trigger refetch when search term changes
        // DataTableApi will call fetchChecksheetList with current pagination/sort state
    }, [activeSearchTerm, fetchChecksheetList]);

    // Fetch checksheet list on component mount
    useEffect(() => {
        fetchSelectEquipType();
        fetchSelectCheckSheet();
    }, []);

    // Mock data for PM Plan list - initialize with empty array or sample data
    React.useEffect(() => {
        // Mock data
        setPmPlanList([
            {
                id: 1,
                reasonClosePlan: '-',
                autoAssign: 'ไม่มอบหมาย',
                machineType: 'MT001 - ฟีดเดอร์',
                machineName: 'MT63060163 | MT 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
                machineLocation: 'โรงงาน 1',
                startDate: '01/01/2568',
                checksheetName: 'Boiler (ใบตรวจสอบมาตรฐาน : รายวัน)',
                frequency: 'ทุกวัน',
                alertBefore: '8 โมงเช้าของวันนั้น',
                dayOfRound: 'จ-ศ',
                createDate: '15/12/2566 06:30',
                createBy: 'สมชาย ใจดี',
                lastModifyDate: '20/12/2566 07:15',
                lastModifier: 'สมหญิง ดีมาก'
            },
            {
                id: 2,
                reasonClosePlan: '-',
                autoAssign: 'มอบหมายอัตโนมัติ',
                machineType: 'MT002 - Jaw crusher',
                machineName: 'MT63060165 | MT 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
                machineLocation: 'โรงงาน 2',
                startDate: '05/01/2568',
                checksheetName: 'FM-MT-04 Rev.01 Motor ( ทุก 7 วัน )',
                frequency: 'ทุก 7 วัน',
                alertBefore: 'ล่วงหน้า 1 วัน',
                dayOfRound: '-',
                createDate: '10/12/2566 06:30',
                createBy: 'สมศักดิ์ เก่งการ',
                lastModifyDate: '18/12/2566 07:15',
                lastModifier: 'สมชาย ใจดี'
            },
            {
                id: 3,
                reasonClosePlan: '-',
                autoAssign: 'ไม่มอบหมาย',
                machineType: 'MT003 - Cone Crusher',
                machineName: 'เครื่องจักร C',
                machineLocation: 'โรงงาน 1',
                startDate: '10/01/2568',
                checksheetName: 'PM เครื่องจักรโซ่ลำเลียง (ทุก2เดือน)',
                frequency: 'ทุก 60 วัน',
                alertBefore: 'ล่วงหน้า 7 วัน',
                dayOfRound: '-',
                createDate: '05/12/2566 06:30',
                createBy: 'สมหญิง ดีมาก',
                lastModifyDate: '15/12/2566 07:15',
                lastModifier: 'สมศักดิ์ เก่งการ'
            }
        ]);
    }, []);

    // Note: Filtering is now handled server-side via API, so filteredCheckSheets is no longer needed

    // Define columns for DataTable
    const columns: Column[] = [
        {
            id: 'id',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            sortable: true,
            sortField: 'running_no',
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'name',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            width: '300px',
            nowrap: true,
            sortable: true,
            sortField: 'checksheet_name',
            renderCell: (value) => (
                <div className="whitespace-nowrap truncate" style={{ maxWidth: '450px' }} title={String(value)}>
                    {value}
                </div>
            )
        },
        {
            id: 'itemCount',
            label: 'จำนวนรายการ',
            align: 'center',
            width: '150px',
            sortable: false,
            renderCell: (value, row) => {
                const checksheet = checkSheets.find(item => item.checksheetId === row.checksheetId);
                return (
                    <button
                        onClick={() => checksheet && handleViewDetails(checksheet)}
                        className="text-blue-600 hover:text-blue-700 underline font-medium whitespace-nowrap"
                    >
                        {value}
                    </button>
                );
            }
        },
        {
            id: 'useSpareParts',
            label: 'ใช้อะไหล่หรือไม่',
            align: 'center',
            renderCell: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs whitespace-nowrap ${value ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                    {value ? 'ใช้อะไหล่' : 'ไม่ใช้อะไหล่'}
                </span>
            )
        },
        {
            id: 'createdDate',
            label: 'วันที่บันทึก',
            align: 'center',
            sortable: true,
            sortField: 'create_date',
            renderCell: (value) => {
                // ถ้าเป็น format จาก API (DD/MM/BBBB HH:mm) แล้ว ให้ใช้ตรงๆ
                if (typeof value === 'string' && value.match(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)) {
                    return <div className="whitespace-nowrap">{value}</div>;
                }
                // ถ้าไม่ใช่ ให้แปลงด้วย dayjs
                try {
                    // ลอง parse วันที่จาก format ต่างๆ
                    let parsedDate = dayjs(value as string, 'DD/MM/BBBB HH:mm', true);
                    if (!parsedDate.isValid()) {
                        parsedDate = dayjs(value as string);
                    }
                    if (parsedDate.isValid()) {
                        return <div className="whitespace-nowrap">{parsedDate.format('DD/MM/BBBB HH:mm')}</div>;
                    }
                } catch (error) {
                }
                return <div className="whitespace-nowrap">{String(value)}</div>;
            }
        },
        {
            id: 'createdBy',
            label: 'ผู้บันทึก',
            align: 'center',
            sortable: true,
            sortField: 'create_by_name',
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            align: 'center',
            sortable: false,
            renderCell: (value, row) => (
                <div className="bg-white dark:bg-gray-800 flex justify-center">
                    <TableActions
                        id={row.id}
                        onEdit={(id) => handleEditChecksheet(Number(id), row?.checksheetId as string)}
                        onDelete={() => handleDelete(row?.checksheetId as string)}
                        onView={(id) => handleView(row.checksheetId as string)}
                        onCopCheckSheet={(id) => handleCopCheckSheet(row?.checksheetId as string)}
                    />
                </div>
            )
        }
    ];

    // tableData is now set in fetchChecksheetList

    // Handle edit
    const handleEdit = (id: number) => {
        // Find the plan to edit
        const planToEdit = pmPlanList.find(plan => plan.id === id);
        if (planToEdit) {
            setEditingPlan(planToEdit);
            setEditFormData({
                frequency: planToEdit.frequency,
                notification: planToEdit.alertBefore,
                weekdays: planToEdit.dayOfRound ? planToEdit.dayOfRound.split(',').map(d => d.trim()) : [],
                newStartDate: dayjs().format('DD/MM/YYYY')
            });
            setShowEditModal(true);
        }
    };

    // Handle save edited plan
    const handleSaveEdit = () => {
        // TODO: Save to API
        alert('บันทึกข้อมูลสำเร็จ');
        setShowEditModal(false);
        setEditingPlan(null);
    };

    // Handle close plan
    const handleClosePlan = (id: number) => {
        setClosingPlanId(id);
        setClosePlanReason('');
        setShowClosePlanModal(true);
    };

    // Handle confirm close plan
    const handleConfirmClosePlan = () => {
        if (!closePlanReason.trim()) {
            alert('กรุณากรอกเหตุผล');
            return;
        }
        // TODO: Call API to close plan
        alert('ปิดแผน PM สำเร็จ');
        setShowClosePlanModal(false);
        setClosingPlanId(null);
        setClosePlanReason('');
    };

    const handleView = (id: string | number) => {
        window.open(`/pm-plan/checksheet-form/view-checksheet/${id}`, '_blank');
        // TODO: Implement view functionality
    };

    const handleDelete = async (checksheetId: string) => {
        const result = await Swal.fire({
            title: 'ยืนยันการลบ',
            text: 'คุณแน่ใจหรือไม่ที่ต้องการลบรายการนี้?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'ตกลง',
            cancelButtonText: 'ยกเลิก',
            customClass: {
                confirmButton: 'swal2-confirm',
                cancelButton: 'swal2-cancel'
            }
        });

        if (result.isConfirmed) {
            try {
                // Call API to delete checksheet using checksheet_id
                await callApi(`/v1/maintenance-plan/delete-check-sheet/${checksheetId}`, 'DELETE');

                // Remove from local state using checksheetId
                setCheckSheets(prev => prev.filter(sheet => sheet.checksheetId !== checksheetId));

                // Show success message
                Swal.fire(
                    'ลบสำเร็จ!',
                    'รายการถูกลบเรียบร้อยแล้ว',
                    'success'
                );

                // Refresh list from API after successful deletion
                setRefetchTrigger((prev) => prev + 1);
            } catch (error) {
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด',
                    text: 'ไม่สามารถลบรายการได้',
                    icon: 'error',
                    confirmButtonText: 'ตกลง'
                });
            }
        }
    };

    // Handle confirm delete checksheet
    const handleConfirmDeleteChecksheet = async () => {
        if (!deleteReason.trim()) {
            return; // Button should be disabled, but just in case
        }

        if (deletingChecksheetId !== null) {
            try {
                // Call API to delete checksheet using checksheet_id
                await callApi(`/v1/maintenance-plan/delete-check-sheet/${deletingChecksheetId}`, 'DELETE', { reason: deleteReason });

                // Remove from local state using checksheetId
                setCheckSheets(prev => prev.filter(sheet => sheet.checksheetId !== deletingChecksheetId));

                // Refresh list from API after successful deletion
                setRefetchTrigger((prev) => prev + 1);
            } catch (error) {
                alert('เกิดข้อผิดพลาดในการลบเช็คชีท');
                return;
            }
        }

        setShowDeleteChecksheetModal(false);
        setDeletingChecksheetId(null);
        setDeleteReason('');
    };

    const handleViewDetails = (checksheet: CheckSheetData) => {
        setSelectedCheckSheet(checksheet);
        setShowDetailsModal(true);
    };

    const handleCopCheckSheet = async (id: string | number) => {
        try {
            // Swal loading
            Swal.fire({
                title: 'กำลังคัดลอกรายการ...',
                text: 'กรุณารอสักครู่',
                icon: 'info',
                showConfirmButton: false,
                showCancelButton: false,
                allowOutsideClick: false,
            });
            const response = await callApi('/v1/maintenance-plan/copy-check-sheet', 'POST', {
                checksheet_id: id
            })
            if (response) {
                // alert('คัดลอกรายการสำเร็จ');
                Swal.fire({
                    title: 'สำเร็จ!',
                    text: 'คัดลอกรายการสำเร็จ',
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                });

            } else {
                // alert('เกิดข้อผิดพลาดในการคัดลอกรายการ');
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: 'เกิดข้อผิดพลาดในการคัดลอกรายการ',
                    icon: 'error',
                    confirmButtonText: 'ตกลง',
                });
            }
            setTimeout(() => {
                setRefetchTrigger((prev) => prev + 1);
            }, 1000);
        } catch (error) {
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: 'เกิดข้อผิดพลาดในการคัดลอกรายการ',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
        }
    };

    const handleAddChecksheet = () => {
        setEditingChecksheetId(null);
        setOriginalFormData(null); // Clear original data for new entry

        // Revoke blob URLs before resetting
        if (formData.inspectionImage?.blobUrl) {
            URL.revokeObjectURL(formData.inspectionImage.blobUrl);
        }
        formData.inspectionItems.forEach(item => {
            if (item.photo?.blobUrl) {
                URL.revokeObjectURL(item.photo.blobUrl);
            }
        });

        // Reset form data
        setFormData({
            name: '',
            checksheet_score: '',
            revisionNo: '',
            documentNo: '',
            checksheet_description: '',
            inspectionImage: null,
            inspectionItems: [{
                id: '1',
                point: '',
                standard: '',
                method: '',
                abnormalAction: '',
                priority: '',
                inspectionType: '',
                min_value: '',
                max_value: '',
                photo: null,
                photoRequired: 'ไม่บังคับ',
                measurementRequired: 'บังคับ'
            }],
            spareParts: [{
                id: '1',
                name: '',
                quantity: 0
            }],
            estimatedTime: {
                hours: '0',
                minutes: '0'
            }
        });
        setInspectionImagePreview(null);
        setShowModal(true);
    };

    // Handle edit checksheet
    const handleEditChecksheet = async (id: number, checksheetId: string) => {
        const checksheetToEdit = checkSheets.find(sheet => sheet.id === id);
        if (!checksheetToEdit || !checksheetToEdit.rawData) return;

        // Set editing mode
        setEditingChecksheetId(id);
        setEditingChecksheetIdString(checksheetId);

        // ใช้ข้อมูลจริงจาก API
        const rawData = checksheetToEdit.rawData;

        // โหลดรูปภาพหลัก (checkpoint_image)
        let inspectionImageBlob: ImageBlob | null = null;
        let inspectionImagePreviewUrl: string | null = null;
        if (rawData.checkpoint_image) {
            const imageUrl = getImageUrl(rawData.checkpoint_image);
            if (imageUrl) {
                // ดึงชื่อไฟล์จาก path
                const fileName = rawData.checkpoint_image.split('/').pop() || 'checkpoint_image.jpg';

                // ใช้ URL โดยตรงสำหรับ preview (ไม่ต้องโหลด blob ถ้าไม่จำเป็น)
                inspectionImagePreviewUrl = imageUrl;

                // ถ้าต้องการให้สามารถแก้ไขได้ ต้องโหลด blob
                inspectionImageBlob = await createImageBlobFromUrl(imageUrl, fileName);

                // ถ้าโหลด blob ไม่สำเร็จ แต่มี URL ให้สร้าง ImageBlob จาก URL โดยตรง (ใช้ URL เป็น blobUrl)
                // เพื่อให้สามารถแสดงชื่อไฟล์ได้
                if (!inspectionImageBlob && imageUrl) {
                    inspectionImageBlob = {
                        blob: new Blob(),
                        fileName: fileName,
                        blobUrl: imageUrl // ใช้ URL โดยตรง
                    };
                }
            }
        }

        // แปลง inspection items จาก checksheetList และโหลดรูปภาพ
        const inspectionItemsPromises = rawData.checksheetList?.map(async (item: any, index: number) => {
            let photoBlob: ImageBlob | null = null;

            // โหลดรูปภาพของรายการตรวจสอบ
            if (item.images && item.images.trim() !== '') {
                const imageUrl = getImageUrl(item.images);

                if (imageUrl) {
                    const fileName = item.images.split('/').pop() || `checkpoint_${index + 1}.jpg`;
                    photoBlob = await createImageBlobFromUrl(imageUrl, fileName);

                    if (photoBlob) {
                    } else {
                        // ถ้าโหลด blob ไม่สำเร็จ แต่มี URL ให้ใช้ URL โดยตรง (fallback)
                        photoBlob = {
                            blob: new Blob(),
                            fileName: fileName,
                            blobUrl: imageUrl // ใช้ URL โดยตรง
                        };
                    }
                }
            }

            return {
                id: item.checksheetList_id || (index + 1).toString(),
                point: item.checkpoint_name || '',
                standard: item.standards || '',
                method: item.inspection_methods || '',
                abnormalAction: item.abnormal_behavior || '',
                priority: '', // ไม่มีข้อมูลใน API
                inspectionType: item.check_results === 1 ? 'choice' : item.check_results === 2 ? 'textNote' : 'choice',
                min_value: item.min_value ?? '',
                max_value: item.max_value ?? '',
                photo: photoBlob,
                photoRequired: item.is_require_images === 1 ? 'ไม่บังคับ' :
                    item.is_require_images === 2 ? 'บังคับเฉพาะกรณีไม่ผ่าน' :
                        item.is_require_images === 3 ? 'บังคับ' : 'ไม่บังคับ',
                measurementRequired: 'บังคับ' // Default value
            };
        }) || [];

        const inspectionItems = await Promise.all(inspectionItemsPromises);

        // TODO: ดึงข้อมูล spare parts จาก API ถ้ามี
        const spareParts: SparePart[] = checksheetToEdit.useSpareParts ? [
            {
                id: rawData.part_id || '1',
                name: rawData.part_code || '',
                quantity: 0 // TODO: ดึงจาก API ถ้ามี
            }
        ] : [{
            id: '1',
            name: '',
            quantity: 0
        }];

        const newFormData: CheckSheetFormData = {
            name: checksheetToEdit.name || '',
            checksheet_score: rawData.checksheet_score != null ? String(rawData.checksheet_score) : '',
            revisionNo: checksheetToEdit.revisionNo || rawData.revision_no || '', // ใช้จาก API
            documentNo: checksheetToEdit.docNo || rawData.doc_no || '', // ใช้จาก API
            checksheet_description: decodeHtmlEntities(rawData.checksheet_description),
            inspectionImage: inspectionImageBlob,
            inspectionItems: inspectionItems.length > 0 ? inspectionItems : [{
                id: '1',
                point: '',
                standard: '',
                method: '',
                abnormalAction: '',
                priority: '',
                inspectionType: '',
                photo: null,
                photoRequired: 'ไม่บังคับ',
                measurementRequired: 'บังคับ'
            }],
            spareParts: spareParts,
            estimatedTime: {
                hours: '0',
                minutes: '0'
            }
        };

        setFormData(newFormData);
        // Save original data for comparison
        setOriginalFormData(deepCopyFormData(newFormData));
        setInspectionImagePreview(inspectionImagePreviewUrl);
        setShowModal(true);
    };

    // Validate image file type (only JPG, PNG, GIF)
    const isValidImageType = (file: File): boolean => {
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
        const fileExtension = file.name.split('.').pop()?.toLowerCase();
        const validExtensions = ['jpg', 'jpeg', 'png', 'gif'];
        return validTypes.includes(file.type) || (fileExtension !== undefined && validExtensions.includes(fileExtension));
    };

    // Convert File to Blob and create ImageBlob object
    const createImageBlob = async (file: File): Promise<ImageBlob> => {
        const blob = new Blob([file], { type: file.type });
        const blobUrl = URL.createObjectURL(blob);
        return {
            blob,
            fileName: file.name,
            blobUrl
        };
    };

    // Convert Blob back to File for upload
    const blobToFile = (blob: Blob, fileName: string): File => {
        return new File([blob], fileName, { type: blob.type });
    };

    // Handle inspection image upload with preview
    const handleInspectionImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (!isValidImageType(file)) {
                Swal.fire({
                    icon: 'error',
                    title: 'ประเภทไฟล์ไม่ถูกต้อง',
                    text: 'รองรับแค่ไฟล์ JPG, PNG, GIF เท่านั้น',
                    confirmButtonText: 'ตกลง'
                });
                e.target.value = ''; // Reset input
                return;
            }

            // Revoke previous blob URL if exists
            if (formData.inspectionImage?.blobUrl) {
                URL.revokeObjectURL(formData.inspectionImage.blobUrl);
            }

            // Convert File to Blob
            const imageBlob = await createImageBlob(file);
            setFormData(prev => ({ ...prev, inspectionImage: imageBlob }));
            setInspectionImagePreview(imageBlob.blobUrl);
        }
    };

    // Remove inspection image
    const removeInspectionImage = () => {
        // Revoke blob URL to free memory
        if (formData.inspectionImage?.blobUrl) {
            URL.revokeObjectURL(formData.inspectionImage.blobUrl);
        }
        setFormData(prev => ({ ...prev, inspectionImage: null }));
        setInspectionImagePreview(null);
    };

    // Handle inspection item photo with preview
    const handleInspectionItemPhotoChange = async (itemId: string, file: File | null, inputElement?: HTMLInputElement) => {
        if (file) {
            if (!isValidImageType(file)) {
                Swal.fire({
                    icon: 'error',
                    title: 'ประเภทไฟล์ไม่ถูกต้อง',
                    text: 'รองรับแค่ไฟล์ JPG, PNG, GIF เท่านั้น',
                    confirmButtonText: 'ตกลง'
                });
                if (inputElement) {
                    inputElement.value = ''; // Reset input
                }
                return;
            }

            // Get current item to revoke previous blob URL
            const currentItem = formData.inspectionItems.find(item => item.id === itemId);
            if (currentItem?.photo?.blobUrl) {
                URL.revokeObjectURL(currentItem.photo.blobUrl);
            }

            // Convert File to Blob
            const imageBlob = await createImageBlob(file);
            updateInspectionItem(itemId, 'photo', imageBlob);
        }
    };

    // Remove inspection item photo
    const removeInspectionItemPhoto = (itemId: string) => {
        // Get current item to revoke blob URL
        const currentItem = formData.inspectionItems.find(item => item.id === itemId);
        if (currentItem?.photo?.blobUrl) {
            URL.revokeObjectURL(currentItem.photo.blobUrl);
        }
        updateInspectionItem(itemId, 'photo', null);
    };

    // Functions for managing inspection items
    const addInspectionItem = () => {
        const newItem: InspectionItem = {
            id: Date.now().toString(),
            point: '',
            standard: '',
            method: '',
            abnormalAction: '',
            priority: '',
            inspectionType: '',
            min_value: '',
            max_value: '',
            photo: null,
            photoRequired: 'ไม่บังคับ',
            measurementRequired: 'บังคับ'
        };
        setFormData(prev => ({
            ...prev,
            inspectionItems: [...prev.inspectionItems, newItem]
        }));
    };

    const removeInspectionItem = async (id: string) => {
        const itemToRemove = formData.inspectionItems.find(item => item.id === id);
        const itemName = itemToRemove?.point || 'รายการนี้';

        // ตรวจสอบว่าเป็นรายการเดิม (มี checksheetList_id) หรือรายการใหม่
        const isExistingItem = originalFormData?.inspectionItems.some(original => original.id === id);
        const checksheetListId = isExistingItem ? id : '';

        // ถ้าเป็นรายการเดิม (checksheetList_id มีค่า) ให้แสดง modal ยืนยัน
        // ถ้าเป็นรายการใหม่ (checksheetList_id เป็น '') ไม่ต้องแสดง modal ยืนยัน
        if (checksheetListId) {
            const result = await Swal.fire({
                title: 'ยืนยันการลบ',
                text: `คุณแน่ใจหรือไม่ที่ต้องการลบ "${itemName}"?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d33',
                cancelButtonColor: '#3085d6',
                confirmButtonText: 'ลบ',
                cancelButtonText: 'ยกเลิก',
                allowOutsideClick: false,
                allowEscapeKey: true,
                didOpen: () => {
                    // ตั้งค่า z-index หลังจาก modal เปิด
                    const container = document.querySelector('.swal2-container') as HTMLElement;
                    if (container) {
                        container.style.zIndex = '99999';
                    }
                }
            });

            if (!result.isConfirmed) {
                return; // ยกเลิกการลบ
            }

            // ยิง API เพื่อลบรายการจากฐานข้อมูล
            try {
                await callApi(`/v1/maintenance-plan/delete-check-sheet-list/${checksheetListId}`, 'DELETE');
            } catch (error: any) {
                const errorMessage = error?.response?.data?.message || error?.message || 'เกิดข้อผิดพลาดในการลบรายการ';
                Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด',
                    text: errorMessage,
                });
                return; // หยุดการลบถ้า API ล้มเหลว
            }
        }

        // Revoke blob URL if exists
        const item = formData.inspectionItems.find(item => item.id === id);
        if (item?.photo?.blobUrl) {
            URL.revokeObjectURL(item.photo.blobUrl);
        }

        // ลบรายการจาก state
        setFormData(prev => ({
            ...prev,
            inspectionItems: prev.inspectionItems.filter(item => item.id !== id)
        }));
    };

    const updateInspectionItem = (id: string, field: keyof InspectionItem, value: string | ImageBlob | null) => {
        setFormData(prev => ({
            ...prev,
            inspectionItems: prev.inspectionItems.map(item =>
                item.id === id ? { ...item, [field]: value as any } : item
            )
        }));
    };

    // จัดการค่าช่วง min / max ให้สวยงาม + ป้องกันค่าติดลบ (ไม่สลับค่าอัตโนมัติ)
    const handleMinMaxChange = (
        id: string,
        field: 'min_value' | 'max_value',
        rawValue: string,
    ) => {
        // อนุญาตเฉพาะตัวเลขกับจุดทศนิยม
        let cleaned = rawValue.replace(/[^0-9.]/g, '');

        // ถ้าลบค่าทิ้งหมด ให้เป็นค่าว่าง
        if (cleaned === '') {
            updateInspectionItem(id, field, '');
            return;
        }

        // ตรวจสอบจำนวนหลัก (นับเฉพาะตัวเลข ไม่นับจุดทศนิยม)
        const digitsOnly = cleaned.replace(/\./g, '');
        if (digitsOnly.length > 7) {
            // ถ้าเกิน 7 หลัก ให้ตัดเหลือ 7 หลักแรก
            // ต้องรักษาจุดทศนิยมไว้ด้วย
            const parts = cleaned.split('.');
            if (parts.length === 1) {
                // ไม่มีจุดทศนิยม - ตัดเหลือ 7 หลัก
                cleaned = cleaned.substring(0, 7);
            } else {
                // มีจุดทศนิยม - แบ่งส่วนก่อนและหลังจุด
                const beforeDot = parts[0];
                const afterDot = parts[1] || '';
                const totalDigits = beforeDot.length + afterDot.length;
                
                if (totalDigits > 7) {
                    if (beforeDot.length >= 7) {
                        // ถ้าตัวเลขก่อนจุดมี 7 หลักแล้ว ให้ตัดเหลือแค่ส่วนก่อนจุด
                        cleaned = beforeDot.substring(0, 7);
                    } else {
                        // ถ้าตัวเลขก่อนจุดน้อยกว่า 7 หลัก ให้แบ่งส่วนหลังจุด
                        const remainingDigits = 7 - beforeDot.length;
                        const limitedAfterDot = afterDot.substring(0, remainingDigits);
                        cleaned = `${beforeDot}.${limitedAfterDot}`;
                    }
                }
            }
        }

        let num = Number(cleaned);

        if (Number.isNaN(num)) {
            // ถ้าพิมพ์อะไรแปลก ๆ ให้ไม่อัปเดต
            return;
        }

        // ไม่อนุญาตค่าติดลบ
        if (num < 0) {
            num = 0;
        }

        // อัปเดตค่าโดยไม่สลับอัตโนมัติ
        updateInspectionItem(id, field, String(num));
    };

    // ตรวจสอบว่า min > max (ค่าสลับกัน)
    const hasMinMaxError = (item: InspectionItem): boolean => {
        if (item.inspectionType !== 'textNote') return false;
        const minValue = item.min_value ? Number(item.min_value) : null;
        const maxValue = item.max_value ? Number(item.max_value) : null;

        if (minValue !== null && maxValue !== null) {
            return minValue > maxValue;
        }
        return false;
    };

    // Functions for managing spare parts
    const addSparePart = () => {
        const newPart: SparePart = {
            id: Date.now().toString(),
            name: '',
            quantity: 0
        };
        setFormData(prev => ({
            ...prev,
            spareParts: [...prev.spareParts, newPart]
        }));
    };

    const removeSparePart = (id: string) => {
        setFormData(prev => ({
            ...prev,
            spareParts: prev.spareParts.filter(part => part.id !== id)
        }));
    };

    const updateSparePart = (id: string, field: keyof SparePart, value: string | number) => {
        setFormData(prev => ({
            ...prev,
            spareParts: prev.spareParts.map(part =>
                part.id === id ? { ...part, [field]: value } : part
            )
        }));
    };

    // Helper function to deep copy form data (handles ImageBlob properly)
    const deepCopyFormData = (data: CheckSheetFormData): CheckSheetFormData => {
        return {
            name: data.name,
            checksheet_score: data.checksheet_score,
            revisionNo: data.revisionNo,
            documentNo: data.documentNo,
            checksheet_description: data.checksheet_description,
            inspectionImage: data.inspectionImage ? {
                blob: data.inspectionImage.blob,
                fileName: data.inspectionImage.fileName,
                blobUrl: data.inspectionImage.blobUrl
            } : null,
            inspectionItems: data.inspectionItems.map(item => ({
                id: item.id,
                point: item.point,
                standard: item.standard,
                method: item.method,
                abnormalAction: item.abnormalAction,
                priority: item.priority,
                inspectionType: item.inspectionType,
                min_value: item.min_value,
                max_value: item.max_value,
                photo: item.photo ? {
                    blob: item.photo.blob,
                    fileName: item.photo.fileName,
                    blobUrl: item.photo.blobUrl
                } : null,
                photoRequired: item.photoRequired,
                measurementRequired: item.measurementRequired
            })),
            spareParts: data.spareParts.map(part => ({ ...part })),
            estimatedTime: { ...data.estimatedTime }
        };
    };

    // Validation function for main form
    const isMainFormValid = () => {
        // Check required fields: name, revisionNo
        if (!formData.name.trim() || !formData.revisionNo.trim()) {
            return false;
        }
        // Check inspectionItems: must have at least one item and each item must have all required fields filled
        if (formData.inspectionItems.length === 0) {
            return false;
        }
        // Check each inspection item has all required fields filled
        // Required fields: point, standard, method, abnormalAction, inspectionType
        for (const item of formData.inspectionItems) {
            if (!item.point.trim() ||
                // !item.standard.trim() ||
                // !item.method.trim() ||
                // !item.abnormalAction.trim() ||
                !item.inspectionType.trim()) {
                return false;
            }

            // ถ้าเลือก "ระบุค่า" ต้องกรอก min_value และ max_value และ min <= max
            if (item.inspectionType === 'textNote') {
                const minValue = item.min_value ? String(item.min_value).trim() : '';
                const maxValue = item.max_value ? String(item.max_value).trim() : '';
                if (!minValue || !maxValue) {
                    return false;
                }
                // ตรวจสอบว่า min <= max (ไม่ให้ค่าสลับกัน)
                const minNum = Number(minValue);
                const maxNum = Number(maxValue);
                if (!Number.isNaN(minNum) && !Number.isNaN(maxNum) && minNum > maxNum) {
                    return false;
                }
            }
        }
        return true;
    };

    // Function to check if form data has been modified
    const hasFormDataChanged = (): boolean => {
        if (!editingChecksheetId || !originalFormData) {
            return false; // Not in edit mode or no original data
        }

        // Compare basic fields
        if (formData.name !== originalFormData.name ||
            formData.revisionNo !== originalFormData.revisionNo ||
            formData.documentNo !== originalFormData.documentNo ||
            formData.checksheet_score !== originalFormData.checksheet_score ||
            formData.checksheet_description !== originalFormData.checksheet_description) {
            return true;
        }

        // Compare inspection items count
        if (formData.inspectionItems.length !== originalFormData.inspectionItems.length) {
            return true;
        }

        // Compare each inspection item
        for (let i = 0; i < formData.inspectionItems.length; i++) {
            const current = formData.inspectionItems[i];
            const original = originalFormData.inspectionItems[i];

            if (!original) {
                return true; // New item added
            }

            if (current.point !== original.point ||
                current.standard !== original.standard ||
                current.method !== original.method ||
                current.abnormalAction !== original.abnormalAction ||
                current.min_value !== original.min_value ||
                current.max_value !== original.max_value ||
                current.inspectionType !== original.inspectionType ||
                current.photoRequired !== original.photoRequired) {
                return true;
            }

            // ตรวจสอบการเปลี่ยนแปลงรูปภาพ (photo)
            // ตรวจสอบว่ามีรูปภาพโดยดูที่ blob size หรือ blobUrl (กรณีโหลดจาก API)
            const currentHasPhoto = current.photo !== null && (
                (current.photo.blob && current.photo.blob.size > 0) ||
                (current.photo.blobUrl && current.photo.blobUrl.trim() !== '')
            );
            const originalHasPhoto = original.photo !== null && (
                (original.photo.blob && original.photo.blob.size > 0) ||
                (original.photo.blobUrl && original.photo.blobUrl.trim() !== '')
            );

            // ถ้ามีการเพิ่ม/ลบรูปภาพ
            if (currentHasPhoto !== originalHasPhoto) {
                return true;
            }

            // ถ้าทั้งสองมีรูปภาพ ตรวจสอบว่าเปลี่ยนรูปภาพหรือไม่ (เปรียบเทียบ fileName, blob size หรือ blobUrl)
            if (currentHasPhoto && originalHasPhoto) {
                const currentPhotoBlobSize = current.photo!.blob?.size || 0;
                const originalPhotoBlobSize = original.photo!.blob?.size || 0;
                const currentPhotoBlobUrl = current.photo!.blobUrl || '';
                const originalPhotoBlobUrl = original.photo!.blobUrl || '';

                if (current.photo!.fileName !== original.photo!.fileName ||
                    currentPhotoBlobSize !== originalPhotoBlobSize ||
                    currentPhotoBlobUrl !== originalPhotoBlobUrl) {
                    return true;
                }
            }
        }

        // Compare spare parts
        if (formData.spareParts.length !== originalFormData.spareParts.length) {
            return true;
        }

        for (let i = 0; i < formData.spareParts.length; i++) {
            const current = formData.spareParts[i];
            const original = originalFormData.spareParts[i];

            if (!original) {
                return true;
            }

            if (current.name !== original.name || current.quantity !== original.quantity) {
                return true;
            }
        }

        // Compare inspection image
        // ตรวจสอบว่ามีรูปภาพโดยดูที่ blob size หรือ blobUrl (กรณีโหลดจาก API)
        const currentHasInspectionImage = formData.inspectionImage !== null && (
            (formData.inspectionImage.blob && formData.inspectionImage.blob.size > 0) ||
            (formData.inspectionImage.blobUrl && formData.inspectionImage.blobUrl.trim() !== '')
        );
        const originalHasInspectionImage = originalFormData.inspectionImage !== null && (
            (originalFormData.inspectionImage.blob && originalFormData.inspectionImage.blob.size > 0) ||
            (originalFormData.inspectionImage.blobUrl && originalFormData.inspectionImage.blobUrl.trim() !== '')
        );

        // ถ้ามีการเพิ่ม/ลบรูปภาพหลัก
        if (currentHasInspectionImage !== originalHasInspectionImage) {
            return true;
        }

        // ถ้าทั้งสองมีรูปภาพ ตรวจสอบว่าเปลี่ยนรูปภาพหรือไม่ (เปรียบเทียบ fileName, blob size หรือ blobUrl)
        if (currentHasInspectionImage && originalHasInspectionImage) {
            const currentBlobSize = formData.inspectionImage!.blob?.size || 0;
            const originalBlobSize = originalFormData.inspectionImage!.blob?.size || 0;
            const currentBlobUrl = formData.inspectionImage!.blobUrl || '';
            const originalBlobUrl = originalFormData.inspectionImage!.blobUrl || '';

            if (formData.inspectionImage!.fileName !== originalFormData.inspectionImage!.fileName ||
                currentBlobSize !== originalBlobSize ||
                currentBlobUrl !== originalBlobUrl) {
                return true;
            }
        }

        return false; // No changes detected
    };

    // Validation function for individual form
    const isIndividualFormValid = () => {
        // Check required fields
        if (!individualFormData.selectedEquipment || !individualFormData.selectedChecksheet) {
            return false;
        }
        // Schedule fields are always required (always shown)
        if (!individualFormData.startDate || !individualFormData.frequency || !individualFormData.notification) {
            return false;
        }
        // If frequency is specify_weekday, weekdays must have at least one selected
        if (individualFormData.frequency === 'specify_weekday' && individualFormData.weekdays.length === 0) {
            return false;
        }
        return true;
    };

    // Helper function to convert photoRequired string to number
    const convertPhotoRequiredToNumber = (photoRequired: string): number => {
        if (photoRequired === 'ไม่บังคับ') return 1;
        if (photoRequired === 'บังคับเฉพาะกรณีไม่ผ่าน') return 2;
        if (photoRequired === 'บังคับ') return 3;
        return 1; // default
    };

    // Helper function to convert inspectionType to check_results
    const convertInspectionTypeToCheckResults = (inspectionType: string): number => {
        if (inspectionType === 'choice') return 1; // ปกติ/ไม่ปกติ
        if (inspectionType === 'textNote') return 2; // ระบุค่า
        return 1; // default
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate min/max สำหรับรายการที่เป็น "ระบุค่า"
        for (let i = 0; i < formData.inspectionItems.length; i++) {
            const item = formData.inspectionItems[i];
            if (item.inspectionType === 'textNote') {
                const minRaw = item.min_value ?? '';
                const maxRaw = item.max_value ?? '';

                if (minRaw === '' || maxRaw === '') {
                    await Swal.fire({
                        icon: 'error',
                        title: 'กรุณากรอกช่วงค่าให้ครบ',
                        text: `แถวที่ ${i + 1} (${item.point || 'รายการตรวจสอบ'}) ต้องระบุทั้งค่า min และ max`,
                        confirmButtonText: 'ตกลง',
                    });
                    return;
                }

                const min = Number(minRaw);
                const max = Number(maxRaw);

                if (Number.isNaN(min) || Number.isNaN(max)) {
                    await Swal.fire({
                        icon: 'error',
                        title: 'รูปแบบค่าตัวเลขไม่ถูกต้อง',
                        text: `แถวที่ ${i + 1} (${item.point || 'รายการตรวจสอบ'}) กรุณากรอก min / max เป็นตัวเลข`,
                        confirmButtonText: 'ตกลง',
                    });
                    return;
                }

                if (min < 0 || max < 0) {
                    await Swal.fire({
                        icon: 'error',
                        title: 'ค่าติดลบไม่อนุญาต',
                        text: `แถวที่ ${i + 1} (${item.point || 'รายการตรวจสอบ'}) ค่า min และ max ห้ามติดลบ`,
                        confirmButtonText: 'ตกลง',
                    });
                    return;
                }

                if (max < min) {
                    await Swal.fire({
                        icon: 'error',
                        title: 'max ต้องไม่น้อยกว่า min',
                        text: `แถวที่ ${i + 1} (${item.point || 'รายการตรวจสอบ'}) ค่า max ต้องมากกว่าหรือเท่ากับค่า min`,
                        confirmButtonText: 'ตกลง',
                    });
                    return;
                }
            }
        }

        try {
            if (editingChecksheetId) {
                // TODO: Call API to update checksheet
                // curl --location 'http://localhost/v1/maintenance-plan/update-check-sheet' \
                // --header 'Content-Type: application/json' \
                // --header 'Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ1c2VyX3J1bm5pbmdfbm8iOjE2NzIsImdyb3VwX2lkIjoiMTRBODZDNjMtRDcxQy1GMDExLUI4NEItQjE3MjYyQUNEMURDIiwiZ3JvdXBfbGV2ZWwiOjUsInByb2ZpbGVfaW1hZ2UiOiIiLCJ1aWQiOiJCOTAyNDQzRS1GMzZCLTE0MTAtODk3Qy0wMDM4NTRENDdCNzMiLCJlbWFpbCI6bnVsbCwidXNlcl9uYW1lIjoiXHUwZTE5XHUwZTMyXHUwZTIyXHUwZTQwXHUwZTJhXHUwZTIzXHUwZTM1XHUwZTIwXHUwZTMyXHUwZTFlIFx1MGUxNFx1MGUzM1x1MGUxNFx1MGU0OVx1MGUyN1x1MGUwN1x1MGU0Mlx1MGUyM1x1MGUyMSIsImdyb3VwX25hbWUiOiJcdTBlMWNcdTBlMzlcdTBlNDlcdTBlMTRcdTBlMzlcdTBlNDFcdTBlMjVcdTBlMjNcdTBlMzBcdTBlMWFcdTBlMWEgKFN1cGVyIEFkbWluKSIsImlzX2FkbWluIjoxLCJkZXBhcnRtZW50X2lkIjoiRjk4M0Y2RUUtNjIzMi1GMDExLUI4NEMtREMyMDgxMTg5MzFBIiwiZGVwYXJ0bWVudF9uYW1lIjoiXHUwZTQxXHUwZTFjXHUwZTE5XHUwZTAxIElUIERldmVsb3BtZW50IiwiY29tcGFueV9pZCI6IjQxQzYwMEVBLTA4RTItNEZCMi04NzEwLUJBRTZGRURGMkY2NyIsInBhcnRfaWQiOiIxMTBBREMwQS02MDMyLUYwMTEtQjg0Qy1EQzIwODExODkzMUEiLCJjb21wYW55X25hbWUiOiJcdTBlMWFcdTBlMjNcdTBlMzRcdTBlMjlcdTBlMzFcdTBlMTcgXHUwZTFjXHUwZTMyXHUwZTE3XHUwZTJkXHUwZTA3XHUwZTE3XHUwZTM4XHUwZTQ4XHUwZTA3XHUwZTJhXHUwZTA3IFx1MGUwOFx1MGUzM1x1MGUwMVx1MGUzMVx1MGUxNCIsImlzX21haW5Db21wYW55IjoxLCJwYXJlbnRfY29tcGFueV9pZCI6bnVsbCwicGFydF9jb2RlIjoiT1UtMDAxIiwiaXNfQ29tcGFueUJ5UFRHIjoiUFRHIiwiaWF0IjoxNzYyMjU5ODQwLCJleHAiOjE3NjIyNjM0NDB9.Zy0amcTewLk58x-4o1NQSPxeZEKwYse78y11Eh4RLTk' \
                // --data '{
                //     "checksheet_id": "82FF8320-C3D4-4AB4-987A-8DD45AFB143E",
                //     "checksheet_name": "เช็คชีทตรวจสอบรถยนต์ (ปรับปรุง)",
                //     "revision_no": "Rev.02",
                //     "checksheetList": [
                //       {
                //         "checksheetList_id": "AA2CFB25-6C08-4ACF-B938-881D98118B7E",
                //         "checkpoint_name": "ตรวจสอบน้ำมันเครื่อง (แก้ไข)",
                //         "standards": "ระดับน้ำมันอยู่ระหว่างขีด Min-Max (แก้ไข)"
                //       }
                //     ]
                // }'

                // Get user data from localStorage
                let userData: any = null;
                if (typeof window !== 'undefined') {
                    const storedUser = localStorage.getItem('user');
                    if (storedUser) {
                        try {
                            userData = JSON.parse(storedUser);
                        } catch (error) {
                        }
                    }
                }

                // Prepare request body according to API format
                const hasSpareParts = formData.spareParts.some(part => part.name.trim() !== '');
                const firstSparePart = formData.spareParts.find(part => part.name.trim() !== '');

                // Convert Blob to File for upload (if needed)
                // ตรวจสอบว่ามีรูปภาพจริงๆ (inspectionImage ไม่เป็น null และ blob มีขนาดมากกว่า 0)
                const inspectionImageFile = formData.inspectionImage && formData.inspectionImage.blob && formData.inspectionImage.blob.size > 0
                    ? blobToFile(formData.inspectionImage.blob, formData.inspectionImage.fileName)
                    : null;

                // Prepare checksheetList array
                const checksheetList = formData.inspectionItems.map((item, index) => {
                    const originalItem = originalFormData?.inspectionItems[index];
                    const hadOriginalPhoto = originalItem?.photo !== null && (originalItem?.photo?.blob?.size ?? 0) > 0;
                    const hasCurrentPhoto = item.photo !== null && (item.photo?.blob?.size ?? 0) > 0;

                    // ถ้าเดิมมีรูปภาพแต่ตอนนี้ลบแล้ว ส่ง images เป็น empty string เพื่อบอก API ว่าต้องการลบ
                    const images = hadOriginalPhoto && !hasCurrentPhoto ? '' : undefined;

                    // ตรวจสอบว่าเป็นรายการเดิมหรือรายการใหม่
                    // ถ้า item.id อยู่ใน originalFormData.inspectionItems → เป็นรายการเดิม → ใช้ checksheetList_id เดิม
                    // ถ้าไม่มี → เป็นรายการใหม่ → ส่ง checksheetList_id เป็น empty string
                    const isExistingItem = originalFormData?.inspectionItems.some(original => original.id === item.id);
                    const checksheetListId = isExistingItem ? item.id : '';

                    return {
                        checksheetList_id: checksheetListId,
                        checkpoint_name: item.point,
                        standards: item.standard,
                        inspection_methods: item.method,
                        abnormal_behavior: item.abnormalAction,
                        check_results: convertInspectionTypeToCheckResults(item.inspectionType),
                        is_require_images: convertPhotoRequiredToNumber(item.photoRequired),
                        ...(item.inspectionType === 'textNote'
                            ? {
                                min_value: item.min_value ?? '',
                                max_value: item.max_value ?? '',
                            }
                            : {}),
                        ...(images !== undefined && { images }) // ส่ง images เฉพาะเมื่อต้องการลบรูปภาพ
                    };
                });

                // Create FormData object
                const formDataToSend = new FormData();
                formDataToSend.append('checksheet_id', editingChecksheetIdString || '');
                formDataToSend.append('checksheet_name', formData.name);
                formDataToSend.append('revision_no', formData.revisionNo);
                formDataToSend.append('doc_no', formData.documentNo);
                formDataToSend.append('checksheet_score', formData.checksheet_score || '');
                formDataToSend.append('checksheet_description', formData.checksheet_description || '');
                formDataToSend.append('is_use_spare_parts', hasSpareParts ? '1' : '0');

                // Append part_id if available
                if (userData?.part_id) {
                    formDataToSend.append('part_id', userData.part_id);
                }

                // Append part_code if available
                if (firstSparePart?.name) {
                    formDataToSend.append('part_code', firstSparePart.name);
                }

                // Append department_id if available
                if (userData?.department_id) {
                    formDataToSend.append('department_id', userData.department_id);
                }

                // Append company_id if available
                if (userData?.company_id) {
                    formDataToSend.append('company_id', userData.company_id);
                }

                // Append checksheetList as JSON string
                formDataToSend.append('checksheetList', JSON.stringify(checksheetList));

                // Append checkpoint_image file if available (รูปภาพหลักของเช็คชีท)
                // ตรวจสอบว่ามีการลบรูปภาพหรือไม่ (เดิมมี แต่ตอนนี้ไม่มี)
                // ตรวจสอบทั้ง blob.size และ blobUrl เพราะรูปภาพจาก API อาจมี blobUrl แต่ blob.size = 0
                const hadOriginalImage = originalFormData?.inspectionImage !== null && (
                    (originalFormData?.inspectionImage?.blob?.size ?? 0) > 0 ||
                    (originalFormData?.inspectionImage?.blobUrl && originalFormData.inspectionImage.blobUrl.trim() !== '')
                );
                const hasCurrentImage = formData.inspectionImage !== null && (
                    (formData.inspectionImage.blob?.size ?? 0) > 0 ||
                    (formData.inspectionImage.blobUrl && formData.inspectionImage.blobUrl.trim() !== '')
                );

                if (inspectionImageFile) {
                    // มีรูปภาพใหม่หรือแก้ไขรูปภาพ
                    formDataToSend.append('checkpoint_image', inspectionImageFile);
                } else if (hadOriginalImage && !hasCurrentImage) {
                    // ลบรูปภาพ (เดิมมี แต่ตอนนี้ลบแล้ว) - ส่ง empty string เพื่อบอก API ว่าต้องการลบ
                    formDataToSend.append('checkpoint_image', '');
                }
                // ถ้าเดิมไม่มีและตอนนี้ก็ไม่มี ไม่ต้องส่งอะไร

                // Append checkpoint_images for each inspection item (รูปภาพของแต่ละรายการตรวจสอบ)
                // ส่งรูปภาพตามลำดับของ checksheetList ทั้งหมด
                formData.inspectionItems.forEach((item, index) => {
                    const originalItem = originalFormData?.inspectionItems[index];
                    // ตรวจสอบทั้ง blob.size และ blobUrl เพราะรูปภาพจาก API อาจมี blobUrl แต่ blob.size = 0
                    const hadOriginalPhoto = originalItem?.photo !== null && (
                        (originalItem?.photo?.blob?.size ?? 0) > 0 ||
                        (originalItem?.photo?.blobUrl && originalItem.photo.blobUrl.trim() !== '')
                    );
                    const hasCurrentPhoto = item.photo !== null && (
                        (item.photo?.blob?.size ?? 0) > 0 ||
                        (item.photo?.blobUrl && item.photo.blobUrl.trim() !== '')
                    );

                    // ตรวจสอบว่ามีรูปภาพจริงๆ (photo ไม่เป็น null และ blob มีขนาดมากกว่า 0 หรือมี blobUrl)
                    if (hasCurrentPhoto && item.photo && item.photo.blob && item.photo.blob.size > 0) {
                        // มีรูปภาพใหม่หรือแก้ไขรูปภาพ - ส่งรูปภาพ
                        const itemPhotoFile = blobToFile(item.photo.blob, item.photo.fileName);
                        formDataToSend.append(`checkpoint_images[${index}]`, itemPhotoFile);
                    } else if (hadOriginalPhoto && !hasCurrentPhoto) {
                        // ลบรูปภาพ (เดิมมี แต่ตอนนี้ลบแล้ว) - ส่ง empty string เพื่อบอก API ว่าต้องการลบ
                        formDataToSend.append(`checkpoint_images[${index}]`, '');
                    } else {
                        // เดิมไม่มีและตอนนี้ก็ไม่มี - ไม่ต้องส่งอะไร
                    }
                });

                // Call API to update checksheet with FormData
                await callApi(`/v1/maintenance-plan/update-check-sheet`, 'POST', formDataToSend);

                // Revoke blob URLs before resetting
                if (formData.inspectionImage?.blobUrl) {
                    URL.revokeObjectURL(formData.inspectionImage.blobUrl);
                }
                formData.inspectionItems.forEach(item => {
                    if (item.photo?.blobUrl) {
                        URL.revokeObjectURL(item.photo.blobUrl);
                    }
                });

                // Close modal and reset before refresh
                setShowModal(false);
                setEditingChecksheetId(null);
                setEditingChecksheetIdString('');
                setOriginalFormData(null);
                setInspectionImagePreview(null);

                // Reset form data
                setFormData({
                    name: '',
                    checksheet_score: '',
                    revisionNo: '',
                    documentNo: '',
                    checksheet_description: '',
                    inspectionImage: null,
                    inspectionItems: [{
                        id: '1',
                        point: '',
                        standard: '',
                        method: '',
                        abnormalAction: '',
                        priority: '',
                        inspectionType: '',
                        photo: null,
                        photoRequired: 'ไม่บังคับ',
                        measurementRequired: 'บังคับ'
                    }],
                    spareParts: [{
                        id: '1',
                        name: '',
                        quantity: 0
                    }],
                    estimatedTime: {
                        hours: '',
                        minutes: ''
                    }
                });

                // Refresh list from API after successful update
                setRefetchTrigger((prev) => prev + 1);

                // Show success message
                Swal.fire({
                    title: 'สำเร็จ!',
                    text: 'บันทึกข้อมูลสำเร็จ',
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                });
            } else {
                // Get user data from localStorage
                let userData: any = null;
                if (typeof window !== 'undefined') {
                    const storedUser = localStorage.getItem('user');
                    if (storedUser) {
                        try {
                            userData = JSON.parse(storedUser);
                        } catch (error) {
                        }
                    }
                }

                // Prepare request body according to API format
                const hasSpareParts = formData.spareParts.some(part => part.name.trim() !== '');
                const firstSparePart = formData.spareParts.find(part => part.name.trim() !== '');

                // Convert Blob to File for upload (if needed)
                // ตรวจสอบว่ามีรูปภาพจริงๆ (inspectionImage ไม่เป็น null และ blob มีขนาดมากกว่า 0)
                const inspectionImageFile = formData.inspectionImage && formData.inspectionImage.blob && formData.inspectionImage.blob.size > 0
                    ? blobToFile(formData.inspectionImage.blob, formData.inspectionImage.fileName)
                    : null;

                // Prepare checksheetList array
                const checksheetList = formData.inspectionItems.map(item => {
                    return {
                        checkpoint_name: item.point,
                        standards: item.standard,
                        abnormal_behavior: item.abnormalAction,
                        check_results: convertInspectionTypeToCheckResults(item.inspectionType),
                        is_require_images: convertPhotoRequiredToNumber(item.photoRequired),
                        inspection_methods: item.method,
                        ...(item.inspectionType === 'textNote'
                            ? {
                                min_value: item.min_value ?? '',
                                max_value: item.max_value ?? '',
                            }
                            : {}),
                    };
                });

                // Create FormData object
                const formDataToSend = new FormData();
                formDataToSend.append('checksheet_name', formData.name);
                formDataToSend.append('revision_no', formData.revisionNo);
                formDataToSend.append('doc_no', formData.documentNo);
                formDataToSend.append('checksheet_score', formData.checksheet_score || '');
                formDataToSend.append('checksheet_description', formData.checksheet_description || '');
                formDataToSend.append('is_use_spare_parts', hasSpareParts ? '1' : '0');

                // Append part_id if available
                if (userData?.part_id) {
                    formDataToSend.append('part_id', userData.part_id);
                }

                // Append part_code if available
                if (firstSparePart?.name) {
                    formDataToSend.append('part_code', firstSparePart.name);
                }

                // Append department_id if available
                if (userData?.department_id) {
                    formDataToSend.append('department_id', userData.department_id);
                }

                // Append company_id if available
                if (userData?.company_id) {
                    formDataToSend.append('company_id', userData.company_id);
                }

                // Append checksheetList as JSON string
                formDataToSend.append('checksheetList', JSON.stringify(checksheetList));

                // Append checkpoint_image file if available (รูปภาพหลักของเช็คชีท)
                if (inspectionImageFile) {
                    formDataToSend.append('checkpoint_image', inspectionImageFile);
                }

                // Append checkpoint_images for each inspection item (รูปภาพของแต่ละรายการตรวจสอบ)
                // ส่งรูปภาพตามลำดับของ checksheetList ทั้งหมด (ส่งรูปภาพถ้ามี หรือส่ง empty File ถ้าไม่มี)
                formData.inspectionItems.forEach((item, index) => {
                    // ตรวจสอบว่ามีรูปภาพจริงๆ (photo ไม่เป็น null และ blob มีขนาดมากกว่า 0)
                    if (item.photo && item.photo.blob && item.photo.blob.size > 0) {
                        const itemPhotoFile = blobToFile(item.photo.blob, item.photo.fileName);
                        formDataToSend.append(`checkpoint_images[${index}]`, itemPhotoFile);
                    } else {
                        // ส่ง empty File สำหรับรายการที่ไม่มีรูปภาพ เพื่อให้ index ตรงกับ checksheetList
                        const emptyFile = new File([], '', { type: 'image/jpeg' });
                        formDataToSend.append(`checkpoint_images[${index}]`, emptyFile);
                    }
                });

                // Call API to create checksheet with FormData
                const response = await callApi<{
                    status?: boolean;
                    message?: string;
                    data?: any;
                }>('/v1/maintenance-plan/create-check-sheet', 'POST', formDataToSend);


                // Refresh list from API after successful creation
                setRefetchTrigger((prev) => prev + 1);
            }

            // Show success message
            Swal.fire({
                title: 'สำเร็จ!',
                text: 'บันทึกข้อมูลสำเร็จ',
                icon: 'success',
                confirmButtonText: 'ตกลง',
            });
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || error?.message || 'เกิดข้อผิดพลาดในการบันทึกเช็คชีท';
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: errorMessage,
            });
            return;
        }

        // Revoke blob URLs before resetting
        if (formData.inspectionImage?.blobUrl) {
            URL.revokeObjectURL(formData.inspectionImage.blobUrl);
        }
        formData.inspectionItems.forEach(item => {
            if (item.photo?.blobUrl) {
                URL.revokeObjectURL(item.photo.blobUrl);
            }
        });

        // Close modal and reset
        setShowModal(false);
        setEditingChecksheetId(null);
        setOriginalFormData(null); // Clear original data
        setInspectionImagePreview(null);
        setFormData({
            name: '',
            checksheet_score: '',
            revisionNo: '',
            documentNo: '',
            checksheet_description: '',
            inspectionImage: null,
            inspectionItems: [{
                id: '1',
                point: '',
                standard: '',
                method: '',
                abnormalAction: '',
                priority: '',
                inspectionType: '',
                photo: null,
                photoRequired: 'ไม่บังคับ',
                measurementRequired: 'บังคับ'
            }],
            spareParts: [{
                id: '1',
                name: '',
                quantity: 0
            }],
            estimatedTime: {
                hours: '0',
                minutes: '0'
            }
        });
    };

    // Handle modal close
    const handleModalClose = () => {
        // Revoke blob URLs before closing
        if (formData.inspectionImage?.blobUrl) {
            URL.revokeObjectURL(formData.inspectionImage.blobUrl);
        }
        formData.inspectionItems.forEach(item => {
            if (item.photo?.blobUrl) {
                URL.revokeObjectURL(item.photo.blobUrl);
            }
        });

        setShowModal(false);
        setEditingChecksheetId(null);
        setOriginalFormData(null); // Clear original data
        setInspectionImagePreview(null);
    };

    // Handle open settings modal
    const handleOpenSettings = () => {
        // ตรวจสอบประเภทอุปกรณ์ก่อน
        if (selectedEquipmentCategory.length === 0) {
            setErrorMessage('กรุณาเลือกประเภทอุปกรณ์');
            setShowErrorModal(true);
            return;
        }

        // ถ้า selectedChecksheets ว่าง
        if (selectedChecksheets.length === 0) {
            // ถ้า checksheetConfigs ว่างด้วย (กรณีที่ยังไม่ได้เลือกเลย หรือลบหมดแล้ว)
            if (checksheetConfigs.length === 0) {
                // ถ้ายังไม่ได้เลือกเลย (modal ยังไม่เปิด) ให้แสดง error
                setErrorMessage('กรุณาเลือกเช็คชีทอย่างน้อย 1 อย่าง');
                setShowErrorModal(true);
                return;
            } else {
                // ถ้า checksheetConfigs ยังมีรายการ แต่ selectedChecksheets ว่าง ให้แสดง error
                setErrorMessage('กรุณาเลือกเช็คชีทอย่างน้อย 1 อย่าง');
                setShowErrorModal(true);
                return;
            }
        }

        // ถ้ามี selectedChecksheets ให้สร้าง mock configs ใหม่
        if (selectedChecksheets.length > 0) {
            // Mock data - สมมติใช้ 3 เช็คชีท
            const mockConfigs: CheckSheetConfig[] = selectedChecksheets.slice(0, 3).map((sheet, index) => ({
                id: `config_${index + 1}`,
                name: sheet.label,
                type: 'PM',
                frequency: 'ไม่ระบุ',
                notification: 'ไม่ระบุ',
                weekdays: []
            }));

            setChecksheetConfigs(mockConfigs);
        }

        setShowSettingsModal(true);
    };

    // Handle save settings
    const handleSaveSettings = () => {
        // Validate notification days < frequency days for each config
        for (const config of checksheetConfigs) {
            if (hasValidationError(config)) {
                alert(`เช็คชีท "${config.name}": ความถี่ต้องไม่น้อยกว่าแจ้งเตือน`);
                return;
            }
        }


        // สร้าง mock data สำหรับอุปกรณ์ 1 รายการ
        const mockEquipment: EquipmentSchedule = {
            id: '1',
            equipCode: 'MT630601124 <div> อาคารโรงโม่ 3</div>',
            equipmentType: 'MT003 - Cone Crusher',
            location: 'MT208 อาคารสถานที่',
            selectedMachine: '',
            checksheetDates: {}
        };

        // Initialize dates for each checksheet
        checksheetConfigs.forEach(config => {
            mockEquipment.checksheetDates[config.id] = '';
        });

        setEquipmentSchedules([mockEquipment]);
        setShowSettingsModal(false);
        setShowScheduleTable(true);
    };

    // Handle update config field
    const handleUpdateConfig = (id: string, field: keyof CheckSheetConfig, value: string | string[]) => {
        setChecksheetConfigs(prev =>
            prev.map(config =>
                config.id === id ? { ...config, [field]: value } : config
            )
        );
    };

    // Open calendar for specific cell
    const openCalendar = (equipmentIndex: number, configId: string) => {
        setActiveCalendarCell({ equipmentIndex, configId });
        setCalendarOpen(true);
    };

    // Handle date select from calendar
    const handleDateSelect = (date: dayjs.Dayjs) => {
        if (!activeCalendarCell) return;

        const { equipmentIndex, configId } = activeCalendarCell;
        const updated = [...equipmentSchedules];
        updated[equipmentIndex].checksheetDates[configId] = date.format('DD/MM/YYYY');
        setEquipmentSchedules(updated);
        setCalendarOpen(false);
        setActiveCalendarCell(null);
    };

    // Handle date select from edit modal calendar
    const handleEditModalDateSelect = (date: dayjs.Dayjs) => {
        setEditFormData(prev => ({
            ...prev,
            newStartDate: date.format('DD/MM/YYYY')
        }));
        setEditModalCalendarOpen(false);
    };

    // Handle Escape key to close calendar
    useEffect(() => {
        if (!calendarOpen && !editModalCalendarOpen && !individualCalendarOpen) return;

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setCalendarOpen(false);
                setActiveCalendarCell(null);
                setEditModalCalendarOpen(false);
                setIndividualCalendarOpen(false);
            }
        };

        document.addEventListener('keydown', handleEscapeKey);

        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [calendarOpen, editModalCalendarOpen, individualCalendarOpen]);

    // Position the calendar popup at center of viewport
    useEffect(() => {
        if (!calendarOpen || !activeCalendarCell) return;

        const positionCalendar = () => {
            if (!calendarRef.current) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const calendarWidth = calendarRef.current.offsetWidth;
            const calendarHeight = calendarRef.current.offsetHeight;

            const left = (viewportWidth - calendarWidth) / 2;
            const top = (viewportHeight - calendarHeight) / 2;

            calendarRef.current.style.left = `${Math.max(10, left)}px`;
            calendarRef.current.style.top = `${Math.max(10, top)}px`;
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [calendarOpen, activeCalendarCell]);

    // Position the edit modal calendar popup at center of viewport
    useEffect(() => {
        if (!editModalCalendarOpen) return;

        const positionCalendar = () => {
            if (!editModalCalendarRef.current) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const calendarWidth = editModalCalendarRef.current.offsetWidth;
            const calendarHeight = editModalCalendarRef.current.offsetHeight;

            const left = (viewportWidth - calendarWidth) / 2;
            const top = (viewportHeight - calendarHeight) / 2;

            editModalCalendarRef.current.style.left = `${Math.max(10, left)}px`;
            editModalCalendarRef.current.style.top = `${Math.max(10, top)}px`;
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [editModalCalendarOpen]);

    // Position the individual form calendar popup at center of viewport
    useEffect(() => {
        if (!individualCalendarOpen) return;

        const positionCalendar = () => {
            if (!individualCalendarRef.current) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const calendarWidth = individualCalendarRef.current.offsetWidth;
            const calendarHeight = individualCalendarRef.current.offsetHeight;

            const left = (viewportWidth - calendarWidth) / 2;
            const top = (viewportHeight - calendarHeight) / 2;

            individualCalendarRef.current.style.left = `${Math.max(10, left)}px`;
            individualCalendarRef.current.style.top = `${Math.max(10, top)}px`;
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [individualCalendarOpen]);

    // Handle toggle weekday in edit form
    const handleToggleEditWeekday = (day: string) => {
        setEditFormData(prev => ({
            ...prev,
            weekdays: prev.weekdays.includes(day)
                ? prev.weekdays.filter(d => d !== day)
                : [...prev.weekdays, day]
        }));
    };

    // Handle toggle weekday
    const handleToggleWeekday = (id: string, day: string) => {
        setChecksheetConfigs(prev =>
            prev.map(config => {
                if (config.id === id) {
                    const weekdays = config.weekdays.includes(day)
                        ? config.weekdays.filter(d => d !== day)
                        : [...config.weekdays, day];
                    return { ...config, weekdays };
                }
                return config;
            })
        );
    };

    // Handle delete config
    const handleDeleteConfig = (id: string) => {
        setChecksheetConfigs(prev => {
            // หา config ที่ถูกลบเพื่อเอา name ไปลบใน selectedChecksheets
            const configToDelete = prev.find(config => config.id === id);
            if (configToDelete) {
                // ลบรายการใน selectedChecksheets ที่มี label ตรงกับ name ของ config
                setSelectedChecksheets(current =>
                    current.filter(sheet => sheet.label !== configToDelete.name)
                );
            }
            // ลบ config จาก checksheetConfigs
            const updatedConfigs = prev.filter(config => config.id !== id);

            // ถ้าลบหมดแล้วให้ปิด modal และเคลียร์ selectedEquipmentCategory
            if (updatedConfigs.length === 0) {
                setShowSettingsModal(false);
                setSelectedEquipmentCategory('');
            }

            return updatedConfigs;
        });
    };

    // Handle individual form date select from calendar
    const handleIndividualDateSelect = (date: dayjs.Dayjs) => {
        setIndividualFormData(prev => ({
            ...prev,
            startDate: date.format('DD/MM/YYYY')
        }));
        setIndividualCalendarOpen(false);
    };

    // Handle toggle weekday in individual form
    const handleToggleIndividualWeekday = (day: string) => {
        setIndividualFormData(prev => ({
            ...prev,
            weekdays: prev.weekdays.includes(day)
                ? prev.weekdays.filter(d => d !== day)
                : [...prev.weekdays, day]
        }));
    };

    // Handle submit individual form
    const handleSubmitIndividualForm = () => {
        // Validation
        if (!individualFormData.selectedEquipment) {
            alert('กรุณาเลือกเครื่องจักร / อุปกรณ์');
            return;
        }
        if (!individualFormData.selectedChecksheet) {
            alert('กรุณาเลือกชื่อเช็คชีท');
            return;
        }
        if (individualFormData.enableSchedule) {
            if (!individualFormData.startDate) {
                alert('กรุณาระบุวันที่เริ่มต้น');
                return;
            }
            if (!individualFormData.frequency) {
                alert('กรุณาเลือกความถี่');
                return;
            }
            if (!individualFormData.notification) {
                alert('กรุณาเลือกการแจ้งเตือน');
                return;
            }
        }

        // TODO: Call API to save
        alert('บันทึกข้อมูลสำเร็จ');

        // Reset form
        setIndividualFormData({
            selectedEquipment: '',
            selectedChecksheet: '',
            enableSchedule: false,
            startDate: '',
            frequency: '',
            notification: '',
            weekdays: []
        });
    };

    // Frequency options
    const frequencyOptions = [
        { value: 'none', label: 'ไม่ระบุ' },
        { value: 'daily', label: 'ทุกวัน' },
        { value: 'daily_weekday', label: 'ทุกวัน(ยกเว้นเสาร์-อาทิตย์)' },
        { value: 'every_2_days', label: 'ทุก 2 วัน' },
        { value: 'every_3_days', label: 'ทุก 3 วัน' },
        { value: 'every_5_days', label: 'ทุก 5 วัน' },
        { value: 'every_7_days', label: 'ทุก 7 วัน' },
        { value: 'twice_week', label: '2 ครั้งต่อสัปดาห์' },
        { value: 'specify_weekday', label: 'ระบุวันในสัปดาห์' },
        { value: 'every_14_days', label: 'ทุก 14 วัน' },
        { value: 'every_15_days', label: 'ทุก 15 วัน' },
        { value: 'every_21_days', label: 'ทุก 21 วัน' },
        { value: 'every_28_days', label: 'ทุก 4 สัปดาห์ (28 วัน)' },
        { value: 'every_30_days', label: 'ทุก 30 วัน' },
        { value: 'specify_monthly', label: 'ระบุวันที่ของทุกเดือน' }
    ];

    // Notification options
    const notificationOptions = [
        { value: '8am_same_day', label: '8 โมงเช้าของวันนั้น' },
        { value: '1_day_before', label: 'ล่วงหน้า 1 วัน' },
        { value: '2_days_before', label: 'ล่วงหน้า 2 วัน' },
        { value: '7_days_before', label: 'ล่วงหน้า 7 วัน' },
        { value: '15_days_before', label: 'ล่วงหน้า 15 วัน' },
        { value: '1_month_before', label: 'ล่วงหน้า 1 เดือน (30 วัน)' },
        { value: '2_months_before', label: 'ล่วงหน้า 2 เดือน (60 วัน)' },
        { value: '3_months_before', label: 'ล่วงหน้า 3 เดือน (90 วัน)' }
    ];

    // Helper function to convert frequency label to value
    const getFrequencyValueFromLabel = (label: string): string => {
        if (!label || label === 'ไม่ระบุ') return 'none';
        const option = frequencyOptions.find(opt => opt.label === label);
        return option ? option.value : 'none';
    };

    // Helper function to convert notification label to value
    const getNotificationValueFromLabel = (label: string): string => {
        if (!label || label === 'ไม่ระบุ') return '';
        const option = notificationOptions.find(opt => opt.label === label);
        return option ? option.value : '';
    };

    // Helper function to convert frequency value to number of days
    const getFrequencyDays = (frequencyValue: string): number => {
        const frequencyMap: { [key: string]: number } = {
            'none': 0,
            'daily': 1,
            'daily_weekday': 1,
            'every_2_days': 2,
            'every_3_days': 3,
            'every_5_days': 5,
            'every_7_days': 7,
            'twice_week': 3.5,
            'specify_weekday': 7,
            'every_14_days': 14,
            'every_15_days': 15,
            'every_21_days': 21,
            'every_28_days': 28,
            'every_30_days': 30,
            'specify_monthly': 30
        };
        return frequencyMap[frequencyValue] || 0;
    };

    // Helper function to convert notification value to number of days
    const getNotificationDays = (notificationValue: string): number => {
        const notificationMap: { [key: string]: number } = {
            '8am_same_day': 0,
            '1_day_before': 1,
            '2_days_before': 2,
            '7_days_before': 7,
            '15_days_before': 15,
            '1_month_before': 30,
            '2_months_before': 60,
            '3_months_before': 90
        };
        return notificationMap[notificationValue] || 0;
    };

    const fetchSelectEquipType = async () => {
        const response = await callApi<any>('/v1/select/equipType', 'POST');

        if (response.length > 0) {
            const optionsEquipType = response.map((item: any) => ({
                value: item.code,
                label: `${item.code}-${item.text}`
            }));
            setSelecteOptionsEquipType(optionsEquipType);
        }
    }

    const fetchSelectCheckSheet = async () => {
        const response = await callApi<any>('/v1/select/pm-check-sheet', 'POST');

        if (response.length > 0) {
            const optionsCheckSheet = response.map((item: any) => ({
                value: item.checksheet_id,
                label: `${item.checksheet_name}`
            }));
            setSelecteOptionsCheckSheet(optionsCheckSheet);
        }
    }

    // Function to check if notification days >= frequency days (validation error)
    const hasValidationError = (config: CheckSheetConfig): boolean => {
        if (!config.frequency || config.frequency === 'ไม่ระบุ') return false;
        if (!config.notification || config.notification === 'ไม่ระบุ') return false;

        const frequencyValue = getFrequencyValueFromLabel(config.frequency);
        const notificationValue = getNotificationValueFromLabel(config.notification);

        if (!frequencyValue || !notificationValue) return false;

        const frequencyDays = getFrequencyDays(frequencyValue);
        const notificationDays = getNotificationDays(notificationValue);

        return frequencyDays > 0 && notificationDays >= frequencyDays;
    };

    // PM Plan columns definition
    const pmPlanColumns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            renderCell: (value, row) => {
                const index = checkSheets.findIndex(item => item.id === row.id);
                return <div className="whitespace-nowrap">{index + 1}</div>;
            }
        },
        {
            id: 'machineType',
            label: 'ประเภทเครื่องจักร',
            align: 'left',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'machineName',
            label: 'ชื่อเครื่องจักร',
            align: 'left',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'machineLocation',
            label: 'สถานที่ตั้งเครื่องจักร / อุปกรณ์',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'startDate',
            label: 'เริ่มต้นตั้งแต่วันที่',
            renderCell: (value: string | number) => {
                const date = dayjs(value as string, 'DD/MM/BBBB', true);
                return (
                    <div className="whitespace-nowrap">
                        {date.isValid() ? date.format('DD/MM/BBBB') : value}
                    </div>
                );
            },
            sortable: true,
            nowrap: true,
            align: 'center'
        },
        {
            id: 'checksheetName',
            label: 'ชื่อเช็คชีท',
            renderCell: (value: string | number) => (
                <div className="max-w-xs truncate" title={String(value)}>
                    {value}
                </div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'frequency',
            label: 'ความถี่ (วัน)',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'alertBefore',
            label: 'แจ้งเตือนล่วงหน้า',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        // {
        //     id: 'dayOfRound',
        //     label: 'กำหนดวันในรอบ',
        //     accessor: (row: PMPlanData) => (
        //         <div className="whitespace-nowrap text-center">{row.dayOfRound}</div>
        //     ),
        //     sortable: true,
        //     nowrap: true
        // },
        {
            id: 'createDate',
            label: 'วันที่บันทึก',
            renderCell: (value: string | number) => {
                const date = dayjs(value as string, 'DD/MM/BBBB HH:mm', true);
                return (
                    <div className="whitespace-nowrap">
                        {date.isValid() ? date.format('DD/MM/BBBB HH:mm') : value}
                    </div>
                );
            },
            sortable: true,
            nowrap: true
        },
        {
            id: 'createBy',
            label: 'ผู้บันทึก',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'lastModifyDate',
            label: 'วันที่แก้ไขล่าสุด',
            renderCell: (value: string | number) => {
                const date = dayjs(value as string, 'DD/MM/BBBB HH:mm', true);
                return (
                    <div className="whitespace-nowrap">
                        {date.isValid() ? date.format('DD/MM/BBBB HH:mm') : value}
                    </div>
                );
            },
            sortable: true,
            nowrap: true
        },
        {
            id: 'lastModifier',
            label: 'ชื่อผู้แก้ไขล่าสุด',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            renderCell: (value: unknown, row: RowData) => (
                <div className="bg-white sticky dark:bg-gray-800 flex justify-center">
                    <TableActions
                        id={row.id}
                        onViewClose={(id) => handleClosePlan(Number(id))}
                        onEdit={(id) => handleEdit(Number(id))}
                    />
                </div>
            ),
            sortable: false,
            width: '100px',
            nowrap: true
        }
    ];

    return (
        <div>
            <PageBreadCrumb
                pageTitle="สร้างเช็คชีท"
                pageName={[
                    "วางแผนการบำรุงรักษา",
                    "สร้างเช็คชีท"
                ]}
                paths={[
                    '',
                    '/pm-plan',
                    '/pm-plan/checksheet-form'
                ]}
            />

            {/* Tab Navigation */}
            {/*  <div className="flex items-center gap-0.5 rounded-lg bg-orange-50 border border-orange-100 p-0.5 dark:bg-gray-900 mb-6">
                <button
                    onClick={() => setActiveTab('checksheet')}
                    className={`px-4 py-2 font-medium w-full rounded-md text-lg hover:text-gray-900 dark:hover:text-white transition-all ${activeTab === 'checksheet'
                        ? 'shadow-theme-xs text-gray-900 dark:text-white bg-cyan-500 text-white dark:bg-gray-800'
                        : 'text-gray-500 dark:text-gray-400'
                        }`}
                >
                    สร้างเช็คชีท
                </button>
                <button
                    onClick={() => setActiveTab('pmplan')}
                    className={`px-4 py-2 font-medium w-full rounded-md text-lg hover:text-gray-900 dark:hover:text-white transition-all ${activeTab === 'pmplan'
                        ? 'shadow-theme-xs text-gray-900 dark:text-white  bg-cyan-500 text-white dark:bg-gray-800'
                        : 'text-gray-500 dark:text-gray-400'
                        }`}
                >
                    สร้างแผน PM
                </button>
            </div>
            */ }

            {/* Tab Content */}
            {activeTab === 'checksheet' ? (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                    <div className="flex justify-between items-center mb-4 gap-4">
                        <div className="w-1/2 flex items-center gap-3">
                            <Label className="block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                คำค้น
                            </Label>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="ระบุชื่อเช็คชีท"
                                className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        handleSearch();
                                    }
                                }}
                            />
                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleSearch}
                                className="primary-root text-white px-6 py-2.5"
                            >
                                <svg className="w-5 h-5 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                ค้นหา
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleResetSearch}
                                className="px-6 py-2.5 !bg-orange-500 !text-white"
                            >
                                ล้างค่า
                            </Button>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleAddChecksheet}
                            startIcon={
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                </svg>
                            }
                        >
                            <Image src="/images/pm-plan/survey-rating.svg" alt="Survey Rating" width={24} height={24} />
                            เพิ่มรายการเช็คชีท
                        </Button>
                    </div>

                    {/* ตารางรายการเช็คชีท */}
                    <div className="overflow-x-auto">
                        <style dangerouslySetInnerHTML={{__html: `
                            #checksheetTable {
                                table-layout: auto !important;
                                width: 100% !important;
                                border-collapse: separate !important;
                                border-spacing: 0 !important;
                            }
                            #checksheetTable colgroup col:nth-child(2) {
                                width: 450px !important;
                                min-width: 450px !important;
                            }
                            #checksheetTable thead th:nth-child(2),
                            #checksheetTable tbody td:nth-child(2) {
                                width: 450px !important;
                                min-width: 450px !important;
                                max-width: 450px !important;
                                overflow: hidden;
                                text-overflow: ellipsis;
                                white-space: nowrap;
                            }
                            #checksheetTable thead,
                            #checksheetTable tbody {
                                position: relative !important;
                                z-index: 1 !important;
                            }
                        `}} />
                        <DataTable
                            key={tableKey}
                            id="checksheetTable"
                            columns={columns}
                            data={tableData}
                            hasPagination={true}
                            initialPageSize={10}
                            onFetchData={fetchChecksheetList}
                            totalCount={totalItemsChecksheets}
                            isLoading={isLoadingChecksheets}
                            emptyMessage="ไม่พบข้อมูลเช็คชีท"
                            defaultSortColumn="id"
                            defaultSortDirection="desc"
                            stateSave={true}
                            stateDuration={0}
                            pageSizeOptions={[10, 25, 50, 100]}
                        />
                    </div>
                </div>
            ) : (
                // แทปสร้างแผน PM
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        สร้างแผน PM
                    </h2>
                    <div className="grid w-6/12 gap-6 md:grid-cols-2">
                        <button
                            onClick={() => {
                                // ล้างข้อมูลเฉพาะรายการเมื่อเปลี่ยนไปแบบกลุ่ม
                                if (pmPlanSetupType === 'individual') {
                                    setIndividualFormData({
                                        selectedEquipment: '',
                                        selectedChecksheet: '',
                                        enableSchedule: false,
                                        startDate: '',
                                        frequency: '',
                                        notification: '',
                                        weekdays: []
                                    });
                                    setIndividualCalendarOpen(false);
                                }
                                // ล้างข้อมูลแบบกลุ่มเพื่อเริ่มต้นใหม่
                                setChecksheetConfigs([]);
                                setSelectedEquipmentCategory('');
                                setSelectedChecksheets([]);
                                setShowSettingsModal(false);
                                setPmPlanSetupType('group');
                            }}
                            className={`inline-flex items-center justify-between w-full px-5 py-2 border rounded-lg cursor-pointer transition-all ${pmPlanSetupType === 'group'
                                ? 'text-white bg-blue-600 border-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600'
                                : 'text-gray-500 bg-gray-200 border-gray-200 hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600'
                                }`}
                        >
                            <div className="block">
                                <div className={`w-full text-[11px] ${pmPlanSetupType === 'group' ? 'text-blue-100' : 'text-gray-400'}`}>
                                    คลิกเพื่อเลือก
                                </div>
                                <div className="w-full text-base">ตั้งค่าแบบกลุ่ม</div>
                            </div>
                            <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </button>
                        <button
                            onClick={() => {
                                // ล้างข้อมูลแบบกลุ่มเมื่อเปลี่ยนไปเฉพาะรายการ
                                if (pmPlanSetupType === 'group') {
                                    setChecksheetConfigs([]);
                                    setSelectedEquipmentCategory('');
                                    setSelectedChecksheets([]);
                                    setShowSettingsModal(false);
                                }
                                setPmPlanSetupType('individual');
                            }}
                            className={`inline-flex items-center justify-between w-full px-5 py-2 border rounded-lg cursor-pointer transition-all ${pmPlanSetupType === 'individual'
                                ? 'text-white bg-blue-600 border-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600'
                                : 'text-gray-500 bg-gray-200 border-gray-200 hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600'
                                }`}
                        >
                            <div className="block">
                                <div className={`w-full text-[11px] ${pmPlanSetupType === 'individual' ? 'text-blue-100' : 'text-gray-400'}`}>
                                    คลิกเพื่อเลือก
                                </div>
                                <div className="w-full text-base">ตั้งค่าเฉพาะรายการ</div>
                            </div>
                            <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </button>
                    </div>
                    {/* ตั้งค่าแบบกลุ่ม */}

                    {pmPlanSetupType === 'group' && (
                        <div className="mt-4 w-full">
                            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                    {/* ประเภทอุปกรณ์ */}
                                    <div className="md:col-span-3">
                                        <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                                        <Select2
                                            options={[
                                                { value: '', label: 'ทั้งหมด' },
                                                ...selecteOptionsEquipType
                                            ]}
                                            value={selectedEquipmentCategory}
                                            onChange={(value) => {
                                                setSelectedEquipmentCategory(value);
                                                // เคลียร์ checksheetConfigs เมื่อเปลี่ยนประเภทอุปกรณ์
                                                setChecksheetConfigs([]);
                                            }}
                                            placeholder="เลือกประเภทอุปกรณ์"
                                            isSearchable={true}
                                        />
                                    </div>

                                    {/* เลือกเช็คชีท */}
                                    <div className="md:col-span-6">
                                        <Label className="block text-sm font-medium mb-2 overflow-auto">เลือกเช็คชีทอย่างน้อย 1 อย่าง</Label>
                                        <Select
                                            isMulti
                                            options={[
                                                { value: 'boiler_daily', label: 'Boiler (ใบตรวจสอบมาตรฐาน : รายวัน)' },
                                                { value: 'furnace_daily', label: 'Furnace (ใบตรวจสอบมาตรฐาน : รายวัน)' },
                                                { value: 'pm_chain_2month', label: 'PM เครื่องจักรโซ่ลำเลียง (ทุก2เดือน)' },
                                                { value: 'fm_mt04_plant1_daily', label: 'FM-MT-04 Rev.01 โรงโม่ 1 (รายวัน)' },
                                                { value: 'fm_mt04_motor_7day', label: 'FM-MT-04 Rev.01 Motor ( ทุก 7 วัน )' },
                                                { value: 'fm_mt04_motor_monthly', label: 'FM-MT-04 Rev.01 Motor ( ทุกเดือน )' }
                                            ]}
                                            value={selectedChecksheets}
                                            onChange={(selected) => {
                                                setSelectedChecksheets(selected);
                                                // เคลียร์ checksheetConfigs เมื่อเปลี่ยนเช็คชีทที่เลือก
                                                setChecksheetConfigs([]);
                                            }}
                                            classNamePrefix="select"
                                            placeholder="เลือกเช็คชีท..."
                                            noOptionsMessage={() => 'ไม่พบข้อมูลเช็คชีท'}
                                            className="basic-multi-select w-full"
                                        />
                                    </div>



                                    {/* ปุ่มตั้งค่า */}
                                    <div className="md:col-span-2 flex items-end">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="primary-root text-white w-full h-[45px]"
                                            onClick={handleOpenSettings}
                                        >
                                            <svg className="w-5 h-5" fill="currentColor" stroke="currentColor" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M415.9 274.5C428.1 271.2 440.9 277 446.4 288.3L465 325.9C475.3 327.3 485.4 330.1 494.9 334L529.9 310.7C540.4 303.7 554.3 305.1 563.2 314L582.4 333.2C591.3 342.1 592.7 356.1 585.7 366.5L562.4 401.4C564.3 406.1 566 411 567.4 416.1C568.8 421.2 569.7 426.2 570.4 431.3L608.1 449.9C619.4 455.5 625.2 468.3 621.9 480.4L614.9 506.6C611.6 518.7 600.3 526.9 587.7 526.1L545.7 523.4C539.4 531.5 532.1 539 523.8 545.4L526.5 587.3C527.3 599.9 519.1 611.3 507 614.5L480.8 621.5C468.6 624.8 455.9 619 450.3 607.7L431.7 570.1C421.4 568.7 411.3 565.9 401.8 562L366.8 585.3C356.3 592.3 342.4 590.9 333.5 582L314.3 562.8C305.4 553.9 304 540 311 529.5L334.3 494.5C332.4 489.8 330.7 484.9 329.3 479.8C327.9 474.7 327 469.6 326.3 464.6L288.6 446C277.3 440.4 271.6 427.6 274.8 415.5L281.8 389.3C285.1 377.2 296.4 369 309 369.8L350.9 372.5C357.2 364.4 364.5 356.9 372.8 350.5L370.1 308.7C369.3 296.1 377.5 284.7 389.6 281.5L415.8 274.5zM448.4 404C424.1 404 404.4 423.7 404.5 448.1C404.5 472.4 424.2 492 448.5 492C472.8 492 492.5 472.3 492.5 448C492.4 423.6 472.7 404 448.4 404zM224.9 18.5L251.1 25.5C263.2 28.8 271.4 40.2 270.6 52.7L267.9 94.5C276.2 100.9 283.5 108.3 289.8 116.5L331.8 113.8C344.3 113 355.7 121.2 359 133.3L366 159.5C369.2 171.6 363.5 184.4 352.2 190L314.5 208.6C313.8 213.7 312.8 218.8 311.5 223.8C310.2 228.8 308.4 233.8 306.5 238.5L329.8 273.5C336.8 284 335.4 297.9 326.5 306.8L307.3 326C298.4 334.9 284.5 336.3 274 329.3L239 306C229.5 309.9 219.4 312.7 209.1 314.1L190.5 351.7C184.9 363 172.1 368.7 160 365.5L133.8 358.5C121.6 355.2 113.5 343.8 114.3 331.3L117 289.4C108.7 283 101.4 275.6 95.1 267.4L53.1 270.1C40.6 270.9 29.2 262.7 25.9 250.6L18.9 224.4C15.7 212.3 21.4 199.5 32.7 193.9L70.4 175.3C71.1 170.2 72.1 165.2 73.4 160.1C74.8 155 76.4 150.1 78.4 145.4L55.1 110.5C48.1 100 49.5 86.1 58.4 77.2L77.6 58C86.5 49.1 100.4 47.7 110.9 54.7L145.9 78C155.4 74.1 165.5 71.3 175.8 69.9L194.4 32.3C200 21 212.7 15.3 224.9 18.5zM192.4 148C168.1 148 148.4 167.7 148.4 192C148.4 216.3 168.1 236 192.4 236C216.7 236 236.4 216.3 236.4 192C236.4 167.7 216.7 148 192.4 148z" /></svg>
                                            ตั้งค่า
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* ตารางบันทึกวันที่เริ่มทำแผน PM */}
                            {showScheduleTable && (
                                <div className="mt-6 bg-yellow-50 border border-orange-100 shadow-md dark:bg-gray-800 rounded-lg shadow p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                            เลือกวันที่เริ่มทำแผน PM
                                        </h3>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-gray-600 dark:text-gray-400">ค้นหา:</span>
                                            <input
                                                type="text"
                                                placeholder="ค้นหา..."
                                                className="px-3 py-2 border border-gray-300 rounded-lg text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="w-full overflow-x-auto">
                                        <table className="w-full text-sm text-left border-collapse">
                                            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                                <tr>
                                                    <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                                        <div className="flex items-center gap-1">
                                                            <span>อุปกรณ์</span>
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                                                            </svg>
                                                        </div>
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                                        <div className="flex items-center gap-1">
                                                            <span>ประเภทอุปกรณ์/เครื่องจักร</span>
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                                                            </svg>
                                                        </div>
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                                        <div className="flex items-center gap-1">
                                                            <span>สถานที่ตั้งเครื่องจักร/อุปกรณ์</span>
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                                                            </svg>
                                                        </div>
                                                    </th>

                                                    {checksheetConfigs.map((config) => (
                                                        <th
                                                            key={config.id}
                                                            scope="col"
                                                            className="px-4 py-3 border border-gray-300 dark:border-gray-600 text-center bg-blue-50 dark:bg-blue-900/20"
                                                            colSpan={1}
                                                        >
                                                            {config.name}
                                                        </th>
                                                    ))}
                                                </tr>
                                                <tr>
                                                    {checksheetConfigs.map((config) => (
                                                        <th
                                                            key={`${config.id}-details`}
                                                            className="px-4 py-3 border border-gray-300 dark:border-gray-600 text-left bg-blue-50 dark:bg-blue-900/20"
                                                        >
                                                            <div className="text-xs font-normal text-red-600 dark:text-red-400">
                                                                ความถี่ : {config.frequency}
                                                            </div>
                                                            <div className="text-xs font-normal text-red-600 dark:text-red-400">
                                                                แจ้งเตือน : {config.notification}
                                                            </div>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {equipmentSchedules.map((equipment, index) => (
                                                    <tr key={equipment.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                                                        <td
                                                            className="px-4 py-3 border border-gray-300 dark:border-gray-600"
                                                            dangerouslySetInnerHTML={{ __html: equipment.equipCode }}
                                                        />
                                                        <td className="px-4 py-3 border border-gray-300 dark:border-gray-600">
                                                            {equipment.equipmentType}
                                                        </td>
                                                        <td className="px-4 py-3 border border-gray-300 dark:border-gray-600">
                                                            {equipment.location}
                                                        </td>

                                                        {checksheetConfigs.map((config) => {
                                                            const storedDate = equipment.checksheetDates[config.id] || '';

                                                            return (
                                                                <td
                                                                    key={`${equipment.id}-${config.id}`}
                                                                    className="px-4 py-3 border border-gray-300 dark:border-gray-600"
                                                                >
                                                                    <div className="relative">
                                                                        <input
                                                                            type="text"
                                                                            value={storedDate}
                                                                            readOnly
                                                                            onClick={() => openCalendar(index, config.id)}
                                                                            placeholder="วัน/เดือน/ปี"
                                                                            className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                                        />
                                                                        <div
                                                                            className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                                            onClick={() => openCalendar(index, config.id)}
                                                                        >
                                                                            <svg
                                                                                xmlns="http://www.w3.org/2000/svg"
                                                                                width="16"
                                                                                height="16"
                                                                                fill="currentColor"
                                                                                viewBox="0 0 16 16"
                                                                            >
                                                                                <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                                                            </svg>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            );
                                                        })}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between">
                                        <div className="text-sm text-gray-600 dark:text-gray-400">
                                            แสดง 1 ถึง {equipmentSchedules.length} แถว
                                        </div>
                                        <div className="flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setShowScheduleTable(false)}
                                                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                                            >
                                                ย้อนกลับ
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    alert('บันทึกข้อมูลสำเร็จ');
                                                    setShowScheduleTable(false);
                                                }}
                                                className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                                            >
                                                บันทึก
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ตารางประวัติรายการ */}
                            <div className="mt-6">
                                <div className="w-full overflow-x-auto">
                                    <DataTable
                                        columns={pmPlanColumns}
                                        data={pmPlanList}
                                        initialPageSize={10}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                    {/* ตั้งค่าแบบกลุ่ม */}

                    {/* ตั้งค่าเฉพาะรายการ */}
                    {pmPlanSetupType === 'individual' && (
                        <div className="mt-4 w-full">
                            <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg">
                                <div className="space-y-6">
                                    {/* เครื่องจักร / อุปกรณ์ */}
                                    <div>
                                        <Label className="block text-sm font-medium mb-2">
                                            เครื่องจักร / อุปกรณ์ <span className="text-red-500">*</span>
                                        </Label>
                                        <Select2
                                            options={[
                                                { value: '', label: 'เลือกเครื่องจักร / อุปกรณ์' },
                                                { value: 'MT63060163', label: 'MT63060163 | MT 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM' },
                                                { value: 'MT63060165', label: 'MT63060165 | MT 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM' },
                                                { value: 'MT630601124', label: 'MT630601124 | อาคารโรงโม่ 3' }
                                            ]}
                                            value={individualFormData.selectedEquipment}
                                            onChange={(value) => setIndividualFormData(prev => ({ ...prev, selectedEquipment: value }))}
                                            placeholder="เลือกเครื่องจักร / อุปกรณ์"
                                            isSearchable={true}
                                        />
                                    </div>

                                    {/* ชื่อเช็คชีท */}
                                    <div>
                                        <Label className="block text-sm font-medium mb-2">
                                            ชื่อเช็คชีท <span className="text-red-500">*</span>
                                        </Label>
                                        <Select2
                                            options={[
                                                { value: '', label: 'เลือกเช็คชีท' },
                                                { value: 'boiler_daily', label: 'Boiler (ใบตรวจสอบมาตรฐาน : รายวัน)' },
                                                { value: 'furnace_daily', label: 'Furnace (ใบตรวจสอบมาตรฐาน : รายวัน)' },
                                                { value: 'pm_chain_2month', label: 'PM เครื่องจักรโซ่ลำเลียง (ทุก2เดือน)' },
                                                { value: 'fm_mt04_plant1_daily', label: 'FM-MT-04 Rev.01 โรงโม่ 1 (รายวัน)' },
                                                { value: 'fm_mt04_motor_7day', label: 'FM-MT-04 Rev.01 Motor ( ทุก 7 วัน )' },
                                                { value: 'fm_mt04_motor_monthly', label: 'FM-MT-04 Rev.01 Motor ( ทุกเดือน )' }
                                            ]}
                                            value={individualFormData.selectedChecksheet}
                                            onChange={(value) => setIndividualFormData(prev => ({ ...prev, selectedChecksheet: value }))}
                                            placeholder="เลือกเช็คชีท"
                                            isSearchable={true}
                                        />
                                    </div>

                                    {/* กำหนดวันที่ Checkbox */}
                                    {/* <div>
                                        <div className="flex items-center">
                                            <input
                                                type="checkbox"
                                                id="enableSchedule"
                                                checked={individualFormData.enableSchedule}
                                                onChange={(e) => setIndividualFormData(prev => ({ ...prev, enableSchedule: e.target.checked }))}
                                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                                            />
                                            <label htmlFor="enableSchedule" className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300">
                                                กำหนดวันที่
                                            </label>
                                        </div>
                                    </div> */}

                                    {/* Schedule Fields - แสดงเมื่อติ๊ก checkbox */}
                                    {/* {individualFormData.enableSchedule && ( */}
                                    <div className="bg-white dark:bg-gray-700 p-6 rounded-lg border border-gray-300 dark:border-gray-600 space-y-6">
                                        {/* เริ่มต้นตั้งแต่วันที่ */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                เริ่มต้นตั้งแต่วันที่ <span className="text-red-500">*</span>
                                            </Label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    value={individualFormData.startDate}
                                                    readOnly
                                                    onClick={() => setIndividualCalendarOpen(true)}
                                                    placeholder="เลือกวันที่"
                                                    className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2.5 text-sm cursor-pointer dark:bg-gray-600 dark:border-gray-500 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                />
                                                <div
                                                    className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                                    onClick={() => setIndividualCalendarOpen(true)}
                                                >
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="20"
                                                        height="20"
                                                        fill="currentColor"
                                                        viewBox="0 0 16 16"
                                                    >
                                                        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>

                                        {/* ความถี่ (วัน) */}
                                        <div className="space-y-2 grid grid-cols-2 gap-4">
                                            <div>
                                                <Label className="block text-sm font-medium mb-2">
                                                    ความถี่ (วัน) <span className="text-red-500">*</span>
                                                </Label>
                                                <Select2
                                                    options={frequencyOptions}
                                                    value={individualFormData.frequency}
                                                    onChange={(value) => setIndividualFormData(prev => ({ ...prev, frequency: value }))}
                                                    placeholder="เลือกความถี่"
                                                    isSearchable={false}
                                                />
                                            </div>

                                            {/* แจ้งเตือน */}
                                            <div>
                                                <Label className="block text-sm font-medium mb-2">
                                                    แจ้งเตือน <span className="text-red-500">*</span>
                                                </Label>
                                                <Select2
                                                    options={notificationOptions}
                                                    value={individualFormData.notification}
                                                    onChange={(value) => setIndividualFormData(prev => ({ ...prev, notification: value }))}
                                                    placeholder="เลือกการแจ้งเตือน"
                                                    isSearchable={false}
                                                />
                                            </div>
                                        </div>
                                        {/* กำหนดวันในรอบ - แสดงเมื่อเลือก specify_weekday */}
                                        {individualFormData.frequency === 'specify_weekday' && (
                                            <div>
                                                <Label className="block text-sm font-medium mb-2">
                                                    กำหนดวันในรอบ <span className="text-red-500">*</span>
                                                </Label>
                                                <div className="flex flex-wrap gap-2">
                                                    {[
                                                        { value: 'Monday', label: 'จ' },
                                                        { value: 'Tuesday', label: 'อ' },
                                                        { value: 'Wednesday', label: 'พ' },
                                                        { value: 'Thursday', label: 'พฤ' },
                                                        { value: 'Friday', label: 'ศ' },
                                                        { value: 'Saturday', label: 'ส' },
                                                        { value: 'Sunday', label: 'อา' }
                                                    ].map((day) => (
                                                        <button
                                                            key={day.value}
                                                            type="button"
                                                            onClick={() => handleToggleIndividualWeekday(day.value)}
                                                            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${individualFormData.weekdays.includes(day.value)
                                                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500'
                                                                }`}
                                                        >
                                                            {day.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    {/* )} */}

                                    {/* Submit Button */}
                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setIndividualFormData({
                                                    selectedEquipment: '',
                                                    selectedChecksheet: '',
                                                    enableSchedule: false,
                                                    startDate: '',
                                                    frequency: '',
                                                    notification: '',
                                                    weekdays: []
                                                });
                                            }}
                                            className="px-6 py-2.5"
                                        >
                                            ล้างข้อมูล
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            onClick={handleSubmitIndividualForm}
                                            disabled={!isIndividualFormValid()}
                                            className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            บันทึก
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* ตารางประวัติรายการ */}
                            <div className="mt-6">
                                <div className="w-full overflow-x-auto">
                                    <DataTable
                                        columns={pmPlanColumns}
                                        data={pmPlanList}
                                        initialPageSize={10}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                    {/* ตั้งค่าเฉพาะรายการ */}


                </div>
            )}

            {/* Full Screen Modal for Adding Checksheet */}
            {showModal && (
                <div className="fixed inset-0 z-[9999] flex items-start justify-center bg-gray-900/50 backdrop-blur-sm overflow-y-auto">
                    <div className="w-full max-w-[98%] min-h-screen bg-white dark:bg-gray-800 p-6 m-4">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between mb-6 border-b pb-4">
                            <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">
                                {editingChecksheetId ? 'แก้ไขเช็คชีท' : 'เพิ่มเช็คชีทใหม่'}
                            </h3>
                            <button
                                type="button"
                                onClick={handleModalClose}
                                className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Row 1: Name, Revision No, Document No, Score */}
                            <div className="grid grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                        ชื่อเช็คชีท <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        value={formData.name}
                                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                        onBlur={(e) => setFormData(prev => ({ ...prev, name: e.target.value.trim() }))}
                                        required
                                        placeholder="ระบุชื่อเช็คชีท"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                        Revision No. <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        value={formData.revisionNo}
                                        onChange={(e) => setFormData(prev => ({ ...prev, revisionNo: e.target.value }))}
                                        onBlur={(e) => setFormData(prev => ({ ...prev, revisionNo: e.target.value.trim() }))}
                                        required
                                        placeholder="ระบุ Revision No."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                        เลขที่เอกสารควบคุม <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        value={formData.documentNo}
                                        onChange={(e) => setFormData(prev => ({ ...prev, documentNo: e.target.value }))}
                                        onBlur={(e) => setFormData(prev => ({ ...prev, documentNo: e.target.value.trim() }))}
                                        required
                                        placeholder="ระบุ เลขที่ควบคุมเอกสาร"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                        คะแนน
                                    </label>
                                    <Select2
                                        options={Array.from({ length: 101 }, (_, i) => ({
                                            value: i.toString(),
                                            label: i.toString()
                                        }))}
                                        value={formData.checksheet_score || ''}
                                        onChange={(value) => setFormData(prev => ({ ...prev, checksheet_score: value || '' }))}
                                        placeholder="เลือกคะแนน"
                                        isSearchable={true}
                                        isClearable={true}
                                    />
                                </div>
                            </div>

                            {/* Row 2: Inspection Image */}
                            <div>
                                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                    ภาพจุดตรวจสอบ
                                </label>
                                {inspectionImagePreview ? (
                                    <div className="flex items-start gap-4">
                                        <div className="relative">
                                            <Image
                                                src={inspectionImagePreview}
                                                alt="Preview"
                                                width={200}
                                                height={200}
                                                className="rounded-lg border border-gray-300 object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={removeInspectionImage}
                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm text-gray-600 dark:text-gray-400">{formData.inspectionImage?.fileName}</p>
                                            <button
                                                type="button"
                                                onClick={removeInspectionImage}
                                                className="text-sm text-red-600 hover:text-red-700 mt-2"
                                            >
                                                เปลี่ยนรูปภาพ
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/jpg,image/png,image/gif"
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            onChange={handleInspectionImageChange}
                                        />
                                        <p className="text-xs text-gray-500 mt-1">รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, GIF)</p>
                                    </>
                                )}
                            </div>

                            {/* Row 2.5: Description */}
                            <div>
                                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                    คำอธิบาย
                                </label>
                                <textarea
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 resize-y"
                                    value={formData.checksheet_description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, checksheet_description: e.target.value }))}
                                    rows={4}
                                    placeholder="ระบุคำอธิบาย"
                                />
                            </div>

                            {/* Row 3: Inspection Items */}
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="block text-base font-semibold text-gray-900 dark:text-white">
                                        รายการตรวจสอบ <span className="text-red-500">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addInspectionItem}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        เพิ่มรายการตรวจสอบ
                                    </button>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse min-w-[1800px]">
                                        <thead>
                                            <tr className="bg-gray-100 dark:bg-gray-700">
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-12">ลำดับ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">จุดที่ต้องการตรวจสอบ <span className="text-red-500">*</span></th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">มาตรฐานการตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">วิธีการตรวจสอบและเครื่องมือ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">ข้อปฏิบัติเมื่อผิดปกติ</th>
                                                {/* <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-24">ลำดับความสำคัญ</th> */}
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[80px]">ผลการตรวจสอบ <span className="text-red-500">*</span></th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">รูปถ่าย</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[80px]">บังคับถ่ายรูป</th>
                                                {/* <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-32">บังคับระบุวัด</th> */}
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-20">ดำเนินการ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {formData.inspectionItems.map((item, index) => (
                                                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-sm text-gray-900 dark:text-white">
                                                        {index + 1}
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.point}
                                                            onChange={(e) => updateInspectionItem(item.id, 'point', e.target.value)}
                                                            onBlur={(e) => updateInspectionItem(item.id, 'point', e.target.value.trim())}
                                                            placeholder="ระบุจุดที่ต้องการตรวจสอบ"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.standard}
                                                            onChange={(e) => updateInspectionItem(item.id, 'standard', e.target.value)}
                                                            onBlur={(e) => updateInspectionItem(item.id, 'standard', e.target.value.trim())}
                                                            placeholder="ระบุมาตรฐาน"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.method}
                                                            onChange={(e) => updateInspectionItem(item.id, 'method', e.target.value)}
                                                            onBlur={(e) => updateInspectionItem(item.id, 'method', e.target.value.trim())}
                                                            placeholder="ระบุวิธีการและเครื่องมือ"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.abnormalAction}
                                                            onChange={(e) => updateInspectionItem(item.id, 'abnormalAction', e.target.value)}
                                                            onBlur={(e) => updateInspectionItem(item.id, 'abnormalAction', e.target.value.trim())}
                                                            placeholder="ระบุข้อปฏิบัติ"
                                                        />
                                                    </td>
                                                    {/* <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.priority}
                                                            onChange={(e) => updateInspectionItem(item.id, 'priority', e.target.value)}
                                                            placeholder="เช่น 1, 2, 3"
                                                        />
                                                    </td> */}
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <div className="space-y-2">
                                                            <select
                                                                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                                value={item.inspectionType}
                                                                onChange={(e) => updateInspectionItem(item.id, 'inspectionType', e.target.value)}
                                                            >
                                                                <option value="">เลือก</option>
                                                                <option value="choice">ปกติ/ไม่ปกติ</option>
                                                                <option value="textNote">ระบุค่า</option>
                                                            </select>

                                                            {item.inspectionType === 'textNote' && (
                                                                <div className="flex flex-col gap-1 pt-1 w-full">
                                                                    <div className="flex gap-2 w-full">
                                                                        <div className="flex flex-col gap-1 flex-1">
                                                                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                                                                                min <span className="text-red-500">*</span>
                                                                            </span>
                                                                            <input
                                                                                type="number"
                                                                                className={`w-full px-2 py-1.5 text-xs border rounded dark:bg-gray-700 dark:text-white ${hasMinMaxError(item)
                                                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                                                    : 'border-gray-300 dark:border-gray-600'
                                                                                    }`}
                                                                                placeholder="0"
                                                                                value={item.min_value ?? ''}
                                                                                onChange={(e) => handleMinMaxChange(item.id, 'min_value', e.target.value)}
                                                                            />
                                                                        </div>
                                                                        <div className="flex flex-col gap-1 flex-1">
                                                                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                                                                                max <span className="text-red-500">*</span>
                                                                            </span>
                                                                            <input
                                                                                type="number"
                                                                                className={`w-full px-2 py-1.5 text-xs border rounded dark:bg-gray-700 dark:text-white ${hasMinMaxError(item)
                                                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                                                    : 'border-gray-300 dark:border-gray-600'
                                                                                    }`}
                                                                                placeholder="0"
                                                                                value={item.max_value ?? ''}
                                                                                onChange={(e) => handleMinMaxChange(item.id, 'max_value', e.target.value)}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                    {hasMinMaxError(item) && (
                                                                        <p className="text-xs text-red-500 dark:text-red-400">
                                                                            ค่า min ต้องไม่มากกว่าค่า max
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        {item.photo ? (
                                                            <div className="flex items-center gap-2">
                                                                <div className="relative flex-shrink-0">
                                                                    <Image
                                                                        src={item.photo.blobUrl}
                                                                        alt="Photo preview"
                                                                        width={60}
                                                                        height={60}
                                                                        className="rounded border border-gray-300 object-cover"
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeInspectionItemPhoto(item.id)}
                                                                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                                                                    >
                                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                        </svg>
                                                                    </button>
                                                                </div>
                                                                <span className="text-xs text-gray-600 dark:text-gray-400 truncate">{item.photo.fileName}</span>
                                                            </div>
                                                        ) : (
                                                            <input
                                                                type="file"
                                                                accept="image/jpeg,image/jpg,image/png,image/gif"
                                                                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                                onChange={(e) => handleInspectionItemPhotoChange(item.id, e.target.files?.[0] || null, e.target)}
                                                            />
                                                        )}
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <select
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.photoRequired}
                                                            onChange={(e) => updateInspectionItem(item.id, 'photoRequired', e.target.value)}
                                                        >
                                                            <option value="ไม่บังคับ">ไม่บังคับ</option>
                                                            <option value="บังคับเฉพาะกรณีไม่ผ่าน">บังคับเฉพาะกรณีไม่ผ่าน</option>
                                                            <option value="บังคับ">บังคับ</option>
                                                        </select>
                                                    </td>
                                                    {/* <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 w-[75px]">
                                                        <select
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.measurementRequired}
                                                            onChange={(e) => updateInspectionItem(item.id, 'measurementRequired', e.target.value)}
                                                        >
                                                            <option value="บังคับ">บังคับ</option>
                                                            <option value="ไม่บังคับ">ไม่บังคับ</option>
                                                        </select>
                                                    </td> */}
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center">
                                                        {formData.inspectionItems.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => removeInspectionItem(item.id)}
                                                                className="text-red-600 hover:text-red-700 p-1"
                                                                title="ลบรายการ"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Row 4: Spare Parts */}
                            {/* <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="block text-base font-semibold text-gray-900 dark:text-white">
                                        อะไหล่ที่ใช้
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addSparePart}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        เพิ่มอะไหล่
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {formData.spareParts.map((part) => (
                                        <div key={part.id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                                            <div className="flex-1">
                                                <label className="block text-xs font-medium mb-1 text-gray-700 dark:text-gray-300">อะไหล่ที่ใช้</label>
                                                <input
                                                    type="text"
                                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={part.name}
                                                    onChange={(e) => updateSparePart(part.id, 'name', e.target.value)}
                                                    onBlur={(e) => updateSparePart(part.id, 'name', e.target.value.trim())}
                                                    placeholder="ระบุชื่ออะไหล่"
                                                />
                                            </div>
                                            <div className="w-40">
                                                <label className="block text-xs font-medium mb-1 text-gray-700 dark:text-gray-300">จำนวน</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={part.quantity}
                                                    onChange={(e) => updateSparePart(part.id, 'quantity', parseInt(e.target.value) || 0)}
                                                    placeholder="0"
                                                />
                                            </div>
                                            {formData.spareParts.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeSparePart(part.id)}
                                                    className="text-red-600 hover:text-red-700 mt-5"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div> */}

                            {/* Row 5: Estimated Time */}
                            {/* <div>
                                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                    เวลาที่คาดว่าจะทำเสร็จ (ชั่วโมง : นาที)
                                </label>
                                <div className="flex gap-3 items-center">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="ชั่วโมง"
                                            className="w-32 px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                            value={formData.estimatedTime.hours}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                estimatedTime: { ...prev.estimatedTime, hours: e.target.value }
                                            }))}
                                        />
                                        <span className="text-gray-600 dark:text-gray-400">ชั่วโมง</span>
                                    </div>
                                    <span className="text-gray-600 dark:text-gray-400 font-bold">:</span>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            placeholder="นาที"
                                            className="w-32 px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                            value={formData.estimatedTime.minutes}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                estimatedTime: { ...prev.estimatedTime, minutes: e.target.value }
                                            }))}
                                        />
                                        <span className="text-gray-600 dark:text-gray-400">นาที</span>
                                    </div>
                                </div>
                            </div> */}

                            {/* Form Actions */}
                            <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    type="submit"
                                    disabled={!isMainFormValid() || (editingChecksheetId !== null && !hasFormDataChanged())}
                                    className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-400"
                                >
                                    {editingChecksheetId ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleModalClose}
                                    className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
                                >
                                    ยกเลิก
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Details Modal - View Checksheet Items */}
            {showDetailsModal && selectedCheckSheet && (
                <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-[95%] max-h-[90vh] bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden flex flex-col">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                                รายละเอียดเช็คชีท
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowDetailsModal(false)}
                                className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-y-auto px-6 py-4">
                            {/* Checksheet Info */}
                            <div className="mb-4">
                                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                    {selectedCheckSheet.name}
                                </h4>
                                <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                                    <span>จำนวนรายการ: <strong className="text-gray-900 dark:text-white">{selectedCheckSheet.itemCount}</strong></span>
                                    <span>สร้างโดย: <strong className="text-gray-900 dark:text-white">{selectedCheckSheet.createdBy}</strong></span>
                                    <span>วันที่สร้าง: <strong className="text-gray-900 dark:text-white">
                                        {(() => {
                                            // ถ้าเป็น format จาก API (DD/MM/BBBB HH:mm) แล้ว ให้ใช้ตรงๆ
                                            if (typeof selectedCheckSheet.createdDate === 'string' && selectedCheckSheet.createdDate.match(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)) {
                                                return selectedCheckSheet.createdDate;
                                            }
                                            // ถ้าไม่ใช่ ให้แปลงด้วย dayjs
                                            try {
                                                let parsedDate = dayjs(selectedCheckSheet.createdDate, 'DD/MM/BBBB HH:mm', true);
                                                if (!parsedDate.isValid()) {
                                                    parsedDate = dayjs(selectedCheckSheet.createdDate);
                                                }
                                                if (parsedDate.isValid()) {
                                                    return parsedDate.format('DD/MM/BBBB HH:mm');
                                                }
                                            } catch (error) {
                                            }
                                            return selectedCheckSheet.createdDate;
                                        })()}
                                    </strong></span>
                                </div>
                            </div>

                            {/* Inspection Items Table */}
                            <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="bg-gray-100 dark:bg-gray-700">
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[250px]">
                                                จุดที่ต้องการตรวจสอบ
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[200px]">
                                                มาตรฐานการตรวจสอบ
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[250px]">
                                                วิธีการตรวจสอบและเครื่องจักร/อุปกรณ์ที่ใช้
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[200px]">
                                                ข้อปฏิบัติเมื่อผิดปกติ
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-center w-[200px]">
                                                รูปถ่าย
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-center w-[250px]">
                                                บังคับถ่ายรูป
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* ใช้ข้อมูลจริงจาก checksheetList */}
                                        {selectedCheckSheet.rawData?.checksheetList && selectedCheckSheet.rawData.checksheetList.length > 0 ? (
                                            selectedCheckSheet.rawData.checksheetList.map((item: any, index: number) => {
                                                // แปลง is_require_images เป็นข้อความ
                                                const getPhotoRequiredText = (value: number): string => {
                                                    if (value === 1) return 'ไม่บังคับ';
                                                    if (value === 2) return 'บังคับเฉพาะกรณีไม่ผ่าน';
                                                    if (value === 3) return 'บังคับ';
                                                    return 'ไม่บังคับ';
                                                };

                                                return (
                                                    <tr key={item.checksheetList_id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                            {item.checkpoint_name || '-'}
                                                        </td>
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                            {item.standards || '-'}
                                                        </td>
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                            {item.inspection_methods || '-'}
                                                        </td>
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                            {item.abnormal_behavior || '-'}
                                                        </td>
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-center">
                                                            {item.images && item.images.trim() !== '' ? (
                                                                <div className="flex justify-center">
                                                                    <Image
                                                                        src={getImageUrl(item.images) || ''}
                                                                        alt={`Photo for ${item.checkpoint_name}`}
                                                                        width={80}
                                                                        height={80}
                                                                        className="rounded border border-gray-300 object-cover cursor-pointer hover:opacity-80"
                                                                        onError={(e) => {
                                                                            // Hide image on error
                                                                            e.currentTarget.style.display = 'none';
                                                                        }}
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <span className="text-gray-400">-</span>
                                                            )}
                                                        </td>
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white text-center">
                                                            {getPhotoRequiredText(item.is_require_images || 1)}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan={6} className="border border-gray-300 dark:border-gray-600 px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                                    ไม่มีรายการตรวจสอบ
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Additional Info */}
                            {selectedCheckSheet.useSpareParts && (
                                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <p className="text-sm text-blue-800 dark:text-blue-300">
                                        <span className="font-semibold">หมายเหตุ:</span> เช็คชีทนี้ใช้อะไหล่ในการบำรุงรักษา
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                            <button
                                type="button"
                                onClick={() => setShowDetailsModal(false)}
                                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                            >
                                ปิด
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Settings Modal ตั้งค่าแบบกลุ่ม หน้าสร้างแผน PM */}
            {showSettingsModal && (
                <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm">
                    <div className="w-full max-w-[95%] bg-white dark:bg-gray-800 rounded-lg shadow-xl m-4 max-h-[90vh] overflow-hidden flex flex-col">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                                ข้อมูลเช็คชีท
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowSettingsModal(false)}
                                className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-y-auto px-6 py-4">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                        <tr>
                                            <th scope="col" className="px-4 py-3">ชื่อเช็คชีท</th>
                                            <th scope="col" className="px-4 py-3">ความถี่</th>
                                            <th scope="col" className="px-4 py-3">แจ้งเตือน</th>
                                            {/* <th scope="col" className="px-4 py-3">กำหนดวันในสัปดาห์</th> */}
                                            <th scope="col" className="px-4 py-3 text-center">ลบ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {checksheetConfigs.map((config) => {
                                            const hasError = hasValidationError(config);
                                            return (
                                                <tr key={config.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                                                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white align-top">
                                                        <div className={`${hasError ? 'min-h-[60px]' : ''} flex items-center`}>
                                                            {config.name}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 align-top">
                                                        <div className={hasError ? 'min-h-[60px]' : ''}>
                                                            <select
                                                                value={config.frequency}
                                                                onChange={(e) => handleUpdateConfig(config.id, 'frequency', e.target.value)}
                                                                className={`w-full px-2 py-1 border rounded text-sm dark:bg-gray-700 dark:text-white ${hasError
                                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                                    : 'border-gray-300 dark:border-gray-600'
                                                                    }`}
                                                            >
                                                                {frequencyOptions.map(opt => (
                                                                    <option key={opt.value} value={opt.label}>{opt.label}</option>
                                                                ))}
                                                            </select>
                                                            {hasError && (
                                                                <p className="text-red-500 text-xs mt-1">
                                                                    ความถี่ต้องไม่น้อยกว่าแจ้งเตือน
                                                                </p>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 align-top">
                                                        <div className={hasError ? 'min-h-[60px]' : ''}>
                                                            <select
                                                                value={config.notification}
                                                                onChange={(e) => handleUpdateConfig(config.id, 'notification', e.target.value)}
                                                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            >
                                                                <option value="ไม่ระบุ">ไม่ระบุ</option>
                                                                {notificationOptions.map(opt => (
                                                                    <option key={opt.value} value={opt.label}>{opt.label}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    </td>
                                                    {/* <td className="px-4 py-3">
                                                        {config.frequency === 'ทุกวัน(ยกเว้นเสาร์-อาทิตย์)' || config.frequency === 'ระบุวันในสัปดาห์' ? (
                                                            <div className="flex gap-2 flex-wrap">
                                                                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
                                                                    <button
                                                                        key={day}
                                                                        type="button"
                                                                        onClick={() => handleToggleWeekday(config.id, day)}
                                                                        className={`px-3 py-1 text-xs rounded border ${config.weekdays.includes(day)
                                                                            ? 'bg-blue-500 text-white border-blue-500'
                                                                            : 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600'
                                                                            }`}
                                                                    >
                                                                        {day.substring(0, 3)}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <div className="flex justify-center">
                                                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </div>
                                                        )}
                                                    </td> */}
                                                    <td className="px-4 py-3 text-center align-top">
                                                        <div className={`${hasError ? 'min-h-[60px]' : ''} flex items-center justify-center`}>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteConfig(config.id)}
                                                                className="text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                                    แสดง 1 ถึง {checksheetConfigs.length} จาก {checksheetConfigs.length} แถว
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                            <button
                                type="button"
                                onClick={() => setShowSettingsModal(false)}
                                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                            >
                                ปิด
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveSettings}
                                disabled={checksheetConfigs.some(config => hasValidationError(config))}
                                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-400"
                            >
                                ตกลง
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Error Modal */}
            {showErrorModal && (
                <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
                        {/* Header */}
                        <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                แจ้งเตือน
                            </h2>
                            <button
                                onClick={() => setShowErrorModal(false)}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6">
                            <div className="flex items-start gap-3">
                                <svg className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p className="text-gray-700 dark:text-gray-300">
                                    {errorMessage}
                                </p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end gap-3 p-3  border-t border-gray-200 dark:border-gray-700">
                            <button
                                type="button"
                                onClick={() => setShowErrorModal(false)}
                                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                            >
                                ตกลง
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Close Plan Modal ปิดแผน หน้าสร้างแผน PM */}
            {showClosePlanModal && (
                <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                โปรดกรอกเหตุผล
                            </h2>
                            <button
                                onClick={() => setShowClosePlanModal(false)}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6">
                            <textarea
                                value={closePlanReason}
                                onChange={(e) => setClosePlanReason(e.target.value)}
                                onBlur={(e) => setClosePlanReason(e.target.value.trim())}
                                placeholder="กรอกเหตุผล..."
                                rows={4}
                                className="w-full px-3 py-2 border border-blue-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white resize-none"
                            />
                        </div>

                        {/* Footer */}
                        <div className="flex justify-center gap-3 p-6 pt-0">
                            <button
                                type="button"
                                onClick={handleConfirmClosePlan}
                                className="px-8 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                            >
                                บันทึก
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowClosePlanModal(false)}
                                className="px-8 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                            >
                                ยกเลิก
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Checksheet Modal ลบเช็คชีท */}
            {showDeleteChecksheetModal && (
                <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                โปรดกรอกเหตุผล
                            </h2>
                            <button
                                onClick={() => {
                                    setShowDeleteChecksheetModal(false);
                                    setDeletingChecksheetId(null);
                                    setDeleteReason('');
                                }}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6">
                            <textarea
                                value={deleteReason}
                                onChange={(e) => setDeleteReason(e.target.value)}
                                onBlur={(e) => setDeleteReason(e.target.value.trim())}
                                placeholder="กรอกเหตุผล..."
                                rows={4}
                                className="w-full px-3 py-2 border border-blue-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white resize-none"
                            />
                        </div>

                        {/* Footer */}
                        <div className="flex justify-center gap-3 p-6 pt-0">
                            <button
                                type="button"
                                onClick={handleConfirmDeleteChecksheet}
                                disabled={!deleteReason.trim()}
                                className="px-8 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-400"
                            >
                                บันทึก
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowDeleteChecksheetModal(false);
                                    setDeletingChecksheetId(null);
                                    setDeleteReason('');
                                }}
                                className="px-8 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                            >
                                ยกเลิก
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit PM Plan Modal Modal แก้ไขหน้า สร้างแผน PM */}
            {showEditModal && editingPlan && (
                <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                แก้ไขแผน PM
                            </h2>
                            <button
                                onClick={() => setShowEditModal(false)}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6 space-y-4">

                            {/* เครื่องจักร / อุปกรณ์ - Disabled */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    เครื่องจักร / อุปกรณ์
                                </label>
                                <input
                                    type="text"
                                    value={editingPlan.machineName}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600"
                                />
                            </div>

                            {/* ชื่อเช็คชีท - Disabled */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    ชื่อเช็คชีท
                                </label>
                                <input
                                    type="text"
                                    value={editingPlan.checksheetName}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600"
                                />
                            </div>

                            {/* เริ่มต้นตั้งแต่วันที่ - Disabled */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        เริ่มต้นตั้งแต่วันที่
                                    </label>
                                    <input
                                        type="text"
                                        value={editingPlan.startDate}
                                        disabled
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600"
                                    />
                                </div>

                                {/* แจ้งเตือน - Editable */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        แจ้งเตือน
                                    </label>
                                    <select
                                        value={editFormData.notification}
                                        onChange={(e) => setEditFormData(prev => ({ ...prev, notification: e.target.value }))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    >
                                        <option value="ไม่ระบุ">ไม่ระบุ</option>
                                        {notificationOptions.map(opt => (
                                            <option key={opt.value} value={opt.label}>{opt.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* ความถี่ (วัน) - Editable */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        ความถี่ (วัน)
                                    </label>
                                    <select
                                        value={editFormData.frequency}
                                        onChange={(e) => setEditFormData(prev => ({ ...prev, frequency: e.target.value }))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    >
                                        {frequencyOptions.map(opt => (
                                            <option key={opt.value} value={opt.label}>{opt.label}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* กำหนดวันในรอบ - Editable */}
                                {/* <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        กำหนดวันในรอบ
                                    </label>
                                    <div className="flex gap-2 flex-wrap border border-gray-300 rounded-lg p-2 dark:border-gray-600">
                                        {editFormData.weekdays.length === 0 ? (
                                            <span className="text-gray-400 text-sm">ไม่ระบุ</span>
                                        ) : (
                                            editFormData.weekdays.map((day) => (
                                                <span
                                                    key={day}
                                                    className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs flex items-center gap-1"
                                                >
                                                    {day}
                                                    <button
                                                        onClick={() => handleToggleEditWeekday(day)}
                                                        className="hover:text-red-600"
                                                    >
                                                        ×
                                                    </button>
                                                </span>
                                            ))
                                        )}
                                    </div>
                                </div> */}
                            </div>

                            {/* Weekday toggle buttons */}
                            {(editFormData.frequency === 'ทุกวัน(ยกเว้นเสาร์-อาทิตย์)' || editFormData.frequency === 'ระบุวันในสัปดาห์') && (
                                <div className="flex gap-2 flex-wrap">
                                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
                                        <button
                                            key={day}
                                            type="button"
                                            onClick={() => handleToggleEditWeekday(day)}
                                            className={`px-3 py-1 text-xs rounded border ${editFormData.weekdays.includes(day)
                                                ? 'bg-blue-500 text-white border-blue-500'
                                                : 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600'
                                                }`}
                                        >
                                            {day}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Warning Message */}
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                <p className="text-sm text-red-600">
                                    * ระบบจะลบงานที่ยังไม่เสร็จและวางแผนใหม่ กรุณาเลือกทันที่เริ่มใหม่
                                </p>
                            </div>

                            {/* เลือกวันที่เริ่มใหม่ - Editable */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    เลือกวันที่เริ่มใหม่
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={editFormData.newStartDate}
                                        readOnly
                                        onClick={() => setEditModalCalendarOpen(true)}
                                        placeholder="วัน/เดือน/ปี"
                                        className="w-full px-3 py-2 border border-gray-300 !bg-white rounded-lg cursor-pointer bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    />
                                    <div
                                        className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                        onClick={() => setEditModalCalendarOpen(true)}
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="16"
                                            height="16"
                                            fill="currentColor"
                                            viewBox="0 0 16 16"
                                        >
                                            <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            {/* Info Message */}
                            <div className="space-y-1">
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    วันที่แผนสุดท้ายที่ทำเสร็จ : {editingPlan.startDate}
                                </p>
                                <p className="text-sm text-orange-600">
                                    ระบบจะปรับแผน PM รอบถัดไปภายในเวลา 14.30 น. - 16.30 น.
                                </p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
                            <button
                                type="button"
                                onClick={() => setShowEditModal(false)}
                                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                            >
                                ยกเลิก
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveEdit}
                                className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                            >
                                บันทึก
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Calendar Popup - Using Portal to render at body level */}
            {calendarOpen && typeof document !== 'undefined' && createPortal(
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setCalendarOpen(false)}
                    />
                    {/* Calendar */}
                    <div
                        ref={calendarRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '280px' }}
                    >
                        <DatePickerCalendar
                            onSelect={handleDateSelect}
                        />
                    </div>
                </>,
                document.body
            )}

            {/* Edit Modal Calendar Popup - Using Portal to render at body level */}
            {editModalCalendarOpen && typeof document !== 'undefined' && createPortal(
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setEditModalCalendarOpen(false)}
                    />
                    {/* Calendar */}
                    <div
                        ref={editModalCalendarRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '280px' }}
                    >
                        <DatePickerCalendar
                            onSelect={handleEditModalDateSelect}
                        />
                    </div>
                </>,
                document.body
            )}

            {/* Individual Form Calendar Popup - Using Portal to render at body level */}
            {individualCalendarOpen && typeof document !== 'undefined' && createPortal(
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setIndividualCalendarOpen(false)}
                    />
                    {/* Calendar */}
                    <div
                        ref={individualCalendarRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '280px' }}
                    >
                        <DatePickerCalendar
                            onSelect={handleIndividualDateSelect}
                        />
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect }: { onSelect: (date: dayjs.Dayjs) => void }) {
    const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(dayjs());
    const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(null);

    // Ensure Thai locale is applied
    dayjs.locale('th');

    // Generate calendar days
    const generateCalendarDays = () => {
        const startOfMonth = currentMonth.startOf('month');
        const endOfMonth = currentMonth.endOf('month');
        const startDay = startOfMonth.day(); // Day of week (0-6)
        const daysInMonth = endOfMonth.date();

        const calendarDays = [];

        // Add empty cells for days before the first day of month
        for (let i = 0; i < startDay; i++) {
            calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
        }

        // Add cells for each day in the month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = currentMonth.date(day);
            const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
            const isSelected =
                selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');

            calendarDays.push(
                <div
                    key={`day-${day}`}
                    className={`
                        flex items-center justify-center h-8 w-8 rounded-full cursor-pointer
                        ${isToday ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''}
                        ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}
                    `}
                    onClick={() => {
                        setSelectedDate(date);
                        onSelect(date);
                    }}
                >
                    {day}
                </div>,
            );
        }

        return calendarDays;
    };

    // Previous month
    const prevMonth = () => {
        setCurrentMonth(currentMonth.subtract(1, 'month'));
    };

    // Next month
    const nextMonth = () => {
        setCurrentMonth(currentMonth.add(1, 'month'));
    };

    // Thai month names manually defined
    const thMonths = [
        'มกราคม',
        'กุมภาพันธ์',
        'มีนาคม',
        'เมษายน',
        'พฤษภาคม',
        'มิถุนายน',
        'กรกฎาคม',
        'สิงหาคม',
        'กันยายน',
        'ตุลาคม',
        'พฤศจิกายน',
        'ธันวาคม',
    ];

    // Day names
    const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

    return (
        <div className="select-none">
            <div className="flex justify-between items-center mb-4">
                <button
                    data-calendar-nav="prev"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        prevMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                    >
                        <path
                            fillRule="evenodd"
                            d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
                        />
                    </svg>
                </button>

                <h3 className="text-lg font-medium">
                    {/* Display month name and Buddhist year */}
                    {thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}
                </h3>

                <button
                    data-calendar-nav="next"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        nextMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                    >
                        <path
                            fillRule="evenodd"
                            d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
                        />
                    </svg>
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
                {dayNames.map((day, index) => (
                    <div
                        key={`dayname-${index}`}
                        className="text-center text-xs text-gray-500 dark:text-gray-400"
                    >
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>

            <div className="mt-4 text-right">
                <button
                    data-calendar-nav="today"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        const today = dayjs();
                        setSelectedDate(today);
                        onSelect(today);
                    }}
                    className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                    วันนี้
                </button>
            </div>
        </div>
    );
}