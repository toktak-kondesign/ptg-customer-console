'use client';
import * as React from "react";
import { useState, useRef, useEffect, useCallback } from "react";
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
import Swal from 'sweetalert2';
// import router from "next/router";
import type { SweetAlertResult } from "sweetalert2";
import StatusBadge from '@/components/ui/badges/StatusBadge';
import Calendar from "@/components/calendar/Calendar";
import { Select as SelectAntd } from "antd";
import { useRouter } from "next/navigation";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

interface CheckSheetData {
    id: number;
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

interface InspectionItem {
    id: string;
    point: string;
    standard: string;
    method: string;
    abnormalAction: string;
    priority: string;
    inspectionType: string;
    photo: File | null;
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
    revisionNo: string;
    documentNo: string;
    inspectionImage: File | null;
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
    pmScore: number;
    optionsAlert: any[];
    assignee: string;
    start_date: string;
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
    equip_type_name?: string;
    equipType_code?: string;
    equipment_description?: string;
    equipment_id?: string;
    equipment_vehicle_id?: string;
    equip_type_id?: string;
    location: string;
    selectedMachine: string;
    checksheetDates: { [checksheetId: string]: string };
}

export interface Option {
    text: string;
    id: string;
}

export default function PMPCheckSheetPage() {
    const router = useRouter();
    // State for active tab
    const [activeTab, setActiveTab] = useState<'checksheet' | 'pmplan'>('pmplan');

    // State for PM plan setup type
    const [pmPlanSetupType, setPmPlanSetupType] = useState<'group' | 'individual' | 'usage_period'>('group');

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
    const [perPage, setPerPage] = useState<number>(10);
    const [page, setPage] = useState<number>(1);

    // State for equipment schedule table
    const [showScheduleTable, setShowScheduleTable] = useState(false);
    const [equipmentSchedules, setEquipmentSchedules] = useState<EquipmentSchedule[]>([]);

    // State for calendar
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [activeCalendarCell, setActiveCalendarCell] = useState<{ equipmentIndex: string; configId: string } | null>(null);
    const [editModalCalendarOpen, setEditModalCalendarOpen] = useState<boolean>(false);
    const calendarRef = useRef<HTMLDivElement>(null);
    const editModalCalendarRef = useRef<HTMLDivElement>(null);

    // State for modal
    const [showModal, setShowModal] = useState(false);
    const [editingChecksheetId, setEditingChecksheetId] = useState<number | null>(null);
    const [editingChecksheetIdString, setEditingChecksheetIdString] = useState<string | null>(null);

    // State for view details modal
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedCheckSheet, setSelectedCheckSheet] = useState<CheckSheetData | null>(null);
    const [selectedCompany, setSelectedCompany] = useState<any>(null);
    const [selectedPart, setSelectedPart] = useState<any>(null);
    const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
    const [selectOptionsEquipType, setSelectOptionsEquipType] = useState<any[]>([]);
    const [selectOptionsCheckSheet, setSelectOptionsCheckSheet] = useState<any[]>([]);
    const [selectOptionsFrequency, setSelectOptionsFrequency] = useState<any[]>([]);
    const [selectOptionsAlert, setSelectOptionsAlert] = useState<any[]>([]);
    const [selectOptionsAlertFormEdit, setSelectOptionsAlertFormEdit] = useState<any[]>([]);
    const [selectOptionsAlertFormIndividual, setSelectOptionsAlertFormIndividual] = useState<any[]>([]);
    const [selectOptionsEquipmentsSearch, setSelectOptionsEquipmentsSearch] = useState<any[]>([]);
    const [startCalendarOpen, setStartCalendarOpen] = useState(false);
    const startCalendarRef = useRef<HTMLDivElement>(null);
    const startDateInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!startCalendarOpen) return;

        const positionCalendar = () => {
            const calendarElement = startCalendarRef.current;
            const inputElement = startDateInputRef.current;

            if (calendarElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                // Use fixed positioning relative to viewport (no need for scrollY/scrollX)
                calendarElement.style.top = `${inputRect.bottom}px`;
                calendarElement.style.left = `${inputRect.left}px`;
                calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
            }
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);
        window.addEventListener('scroll', positionCalendar, true); // Use capture phase to catch all scroll events

        return () => {
            window.removeEventListener('resize', positionCalendar);
            window.removeEventListener('scroll', positionCalendar, true);
        };
    }, [startCalendarOpen]);

    const [selectOptionsCompany, setSelectOptionsCompany] = useState<any[]>([]);
    const [selectOptionsPart, setSelectOptionsPart] = useState<any[]>([]);
    const [selectOptionsDepartment, setSelectOptionsDepartment] = useState<any[]>([]);
    const [selectOptionsEquiptments, setSelectOptionsEquiptments] = useState<any[]>([]);
    const [selectOptionsPMScore, setSelectOptionsPMScore] = useState<any[]>([]);

    const [disabledBtnSaveGroup, setDisabledBtnSaveGroup] = useState<boolean>(false);
    const [disabledBtnSaveIndividual, setDisabledBtnSaveIndividual] = useState<boolean>(false);
    const [dataEquipType, setDataEquipType] = useState<any[]>([]);
    const [dataCheckSheet, setDataCheckSheet] = useState<any[]>([]);
    const [dataFrequency, setDataFrequency] = useState<any[]>([]);
    const [dataAlert, setDataAlert] = useState<any[]>([]);
    const [dataEquipments, setDataEquipments] = useState<any[]>([]);
    const [totalCheckSheetPlanList, setTotalCheckSheetPlanList] = useState<number>(0);
    const [showSearchForm, setShowSearchForm] = useState(false);

    // State for edit PM plan modal
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState<PMPlanData | null>(null);
    const [editFormData, setEditFormData] = useState({
        frequency: '',
        notification: '',
        weekdays: [] as string[],
        newStartDate: '',
        ckByEquipments_id: '',
        pm_score: '',
        assignee: '',
    });

    // State for close plan modal
    const [showClosePlanModal, setShowClosePlanModal] = useState(false);
    const [closingPlanId, setClosingPlanId] = useState<string | null>(null);
    const [closePlanReason, setClosePlanReason] = useState('');

    // State for delete checksheet modal
    const [showDeleteChecksheetModal, setShowDeleteChecksheetModal] = useState(false);
    const [deletingChecksheetId, setDeletingChecksheetId] = useState<number | null>(null);
    const [deleteReason, setDeleteReason] = useState('');
    const [keywordSearchPlanPm, setKeywordSearchPlanPm] = useState('');

    // State for individual PM plan setup form
    const [individualFormData, setIndividualFormData] = useState({
        selectedEquipment: '',
        selectedChecksheet: [] as string[],
        enableSchedule: false,
        startDate: '',
        frequency: '',
        notification: '',
        selectedCompany: '',
        selectedPart: '',
        selectedDepartment: '',
        selectedScore: '0',
        assignee: '',
        weekdays: [] as string[]
    });
    const [individualCalendarOpen, setIndividualCalendarOpen] = useState(false);
    const individualCalendarRef = useRef<HTMLDivElement>(null);

    // State for unbound PM plan setup form
    const [unboundFormData, setUnboundFormData] = useState({
        selectedChecksheet: [] as any[],
        enableSchedule: false,
        startDate: '',
        frequency: '',
        notification: '',
        selectedCompany: '',
        selectedPart: '',
        selectedDepartment: '',
        selectedScore: '0',
        assignee: '',
        weekdays: [] as string[]
    });
    const [unboundCalendarOpen, setUnboundCalendarOpen] = useState(false);
    const unboundCalendarRef = useRef<HTMLDivElement>(null);
    const [disabledBtnSaveUnbound, setDisabledBtnSaveUnbound] = useState<boolean>(false);

    // State for image previews
    const [inspectionImagePreview, setInspectionImagePreview] = useState<string | null>(null);

    // State for loading checksheet data
    const [isLoadingChecksheets, setIsLoadingChecksheets] = useState<boolean>(false);

    // State for form data
    const [formData, setFormData] = useState<CheckSheetFormData>({
        name: '',
        revisionNo: '',
        documentNo: '',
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

    // Sample data for checksheet list
    const [checkSheets, setCheckSheets] = useState<CheckSheetData[]>([]);
    const [selectedAssignee, setSelectedAssignee] = useState<string | number>('');
    const [isLoadingAssignees, setIsLoadingAssignees] = useState(false);
    const [assignees, setAssignees] = useState<Array<{ id: string; name: string; running_no: number }>>([]);
    const [searchFormData, setSearchFormData] = useState({
        equip_type_id: '',
        equipment_id: '',
        checksheet_id: '',
        status: '',
    });


    useEffect(() => {
        if (editFormData.frequency != '') {
            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == editFormData.frequency)?.num_days;

            const filterAlert = dataAlert.filter((item) => {
                if (item.alert_num_days < frequencyNumDays) {
                    return {
                        value: item.alert_id,
                        label: item.alert_name
                    }
                }
            });

            const optionsAlerts = filterAlert.map((item) => {
                return {
                    value: item.alert_id,
                    label: item.alert_name
                }
            });

            setSelectOptionsAlertFormEdit(optionsAlerts);
        }
    }, [editFormData.frequency]);

    useEffect(() => {
        if (individualFormData.frequency != '') {
            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == individualFormData.frequency)?.num_days;

            const filterAlert = dataAlert.filter((item) => {
                if (item.alert_num_days < frequencyNumDays) {
                    return {
                        value: item.alert_id,
                        label: item.alert_name
                    }
                }
            });

            const optionsAlerts = filterAlert.map((item) => {
                return {
                    value: item.alert_id,
                    label: item.alert_name
                }
            });

            setSelectOptionsAlertFormIndividual(optionsAlerts);
        }
    }, [individualFormData.frequency]);

    useEffect(() => {
        if (unboundFormData.frequency != '') {
            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == unboundFormData.frequency)?.num_days;

            const filterAlert = dataAlert.filter((item) => {
                if (item.alert_num_days < frequencyNumDays) {
                    return {
                        value: item.alert_id,
                        label: item.alert_name
                    }
                }
            });

            const optionsAlerts = filterAlert.map((item) => {
                return {
                    value: item.alert_id,
                    label: item.alert_name
                }
            });

            setSelectOptionsAlertFormIndividual(optionsAlerts);
        }
    }, [unboundFormData.frequency]);

    const setOptionsScore = () => {
        const options = [];
        for (let i = 1; i <= 100; i++) {
            options.push({ value: i, label: `${i}` });
        }
        setSelectOptionsPMScore(options);
    }
    // Fetch checksheet list from API
    const fetchChecksheetList = async () => {
        setIsLoadingChecksheets(true);
        try {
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
                    checkpoint_image: string;
                    is_use_spare_parts: number; // 0 or 1
                    create_date: string;
                    create_by: number;
                    create_by_name: string; // ชื่อผู้บันทึก
                    update_date: string | null;
                    update_by: number | null;
                    checksheetList: Array<any>;
                }>;
            }>('/v1/maintenance-plan/list-check-sheet', 'GET');

            if (response && response.data && Array.isArray(response.data)) {
                // Transform API response to CheckSheetData format
                const transformedData: CheckSheetData[] = response.data.map((item) => ({
                    id: item.running_no, // ใช้ running_no เป็น id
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
                setCheckSheets(transformedData);
            } else {
                console.error('API response error: Invalid data structure');
                setCheckSheets([]);
            }
        } catch (error: any) {
            console.error('Error fetching checksheet list:', error);
            // Keep empty array on error, or you can show error message
            setCheckSheets([]);
        } finally {
            setIsLoadingChecksheets(false);
        }
    };

    const fetchCheckSheetPlan = useCallback(
        async ({
            page,
            pageSize,
            sortColumn,
            sortDirection,
            dataSearch = null
        }: {
            page: number;
            pageSize: number;
            sortColumn: string | null;
            sortDirection: "asc" | "desc";
            dataSearch?: any;
        }) => {
            try {
                setPerPage(pageSize);
                setPage(page);
                const response = await callApi<any>(
                    `/v1/maintenance-plan/get-plan-pm?page=${page}&perPage=${pageSize}&order=running_no&sort=desc&checksheet_id=${dataSearch?.checksheet_id || ''}&equipType_id=${dataSearch?.equip_type_id || ''}&plan_status_id=${dataSearch?.status || ''}&EquipID=${dataSearch?.equipment_id || ''}`,
                    'GET'
                );

                if (response && response.data && Array.isArray(response.data)) {
                    const transformedData: PMPlanData[] = response.data.map((item: any, index: number) => ({
                        id: item.pm_plan_id, // Assuming the ID field is pm_plan_id
                        index: (page - 1) * pageSize + index + 1,
                        reasonClosePlan: item.reason_close_plan || '-',
                        autoAssign: item.is_auto_assign === 1 ? 'มอบหมายอัตโนมัติ' : 'ไม่มอบหมาย',
                        machineType: !item.equipType_code && !item.equipType_name ? 'ไม่ระบุ' : `${item.equipType_code} - ${item.equipType_name}`,
                        machineName: !item.EquipID && !item.EquipDescription ? 'ไม่ระบุ' : `${item.EquipID} | ${item.EquipDescription}`,
                        machineLocation: item.location_name || 'ไม่ระบุ',
                        startDate: item.start_plan_date ? dayjs(item.start_plan_date).format('DD/MM/BBBB') : '-',
                        checksheetName: item.checksheet_name,
                        frequency: item.frequency_name,
                        alertBefore: item.alert_name,
                        dayOfRound: item.day_of_round || '-',
                        createDate: item.create_date ? dayjs(item.create_date).format('DD/MM/BBBB HH:mm') : '-',
                        createBy: item.create_by_name,
                        lastModifyDate: item.update_date ? dayjs(item.update_date).format('DD/MM/BBBB HH:mm') : '-',
                        lastModifier: item.update_by_name || '-',
                        ckByEquipments_id: item.ckByEquipments_id,
                        frequency_id: item.frequency_id,
                        alert_id: item.alert_id,
                        plan_status_id: item.plan_status_id,
                        pm_score: item.pm_score,
                        assignee: item.assignee || null,
                        close_plan_remark: item.close_plan_remark || null,
                        part_name: item.part_name || null,
                        department_name: item.department_name || null,
                    }));
                    setPmPlanList(transformedData);
                    setTotalCheckSheetPlanList(response.total);
                } else {
                    console.error('API response error: Invalid data structure for PM Plan');
                    setPmPlanList([]);
                }
            } catch (error) {
                console.error('Error fetching PM Plan list:', error);
                setPmPlanList([]);
            }
        }, []);

    // Fetch data on component mount
    useEffect(() => {
        fetchChecksheetList();
        // fetchCheckSheetPlan(); // Call the new function
        fetchSelectEquipType();
        fetchSelectCheckSheet();
        fetchSelectFrequency();
        fetchSelectAlert();
        fetchSelectCompany();
        fetchSelectEquiptments();
        setOptionsScore();
        fetchAssignees();
    }, []);

    // Define columns for DataTable
    const columns: Column[] = [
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
            id: 'name',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            width: '300px',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'itemCount',
            label: 'จำนวนรายการ',
            align: 'center',
            width: '150px',
            sortable: true,
            renderCell: (value, row) => {
                const checksheet = checkSheets.find(item => item.id === row.id);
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
                    console.error('Error parsing date:', error);
                }
                return <div className="whitespace-nowrap">{String(value)}</div>;
            }
        },
        {
            id: 'createdBy',
            label: 'ผู้บันทึก',
            align: 'center',
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            align: 'center',
            renderCell: (value, row) => (
                <div className="bg-white dark:bg-gray-800 flex justify-center">
                    <TableActions
                        id={row.id}
                        onEdit={(id) => handleEditChecksheet(Number(id), row?.checksheetId as string)}
                        onDelete={(id) => handleDelete(id)}
                        onView={(id) => handleView(row.checksheetId as string)}
                        onCopCheckSheet={(id) => handleCopCheckSheet(row?.checksheetId as string)}
                    />
                </div>
            )
        }
    ];

    // Convert data for DataTable
    const tableData: RowData[] = checkSheets.map(sheet => ({
        id: sheet.id,
        checksheetId: sheet.checksheetId,
        name: sheet.name,
        itemCount: sheet.itemCount,
        useSpareParts: sheet.useSpareParts,
        createdDate: sheet.createdDate,
        createdBy: sheet.createdBy,
        actions: ''
    }));

    // Fetch assignees from API
    const fetchAssignees = async () => {
        try {
            // Get part_id from localStorage
            if (typeof window === 'undefined') return;

            const userStr = localStorage.getItem('user');
            if (!userStr) {
                console.error('User data not found in localStorage');
                return;
            }

            const user = JSON.parse(userStr);
            const partId = user?.part_id;

            if (!partId) {
                console.error('part_id not found in user data');
                return;
            }

            setIsLoadingAssignees(true);
            const response = await callApi<Array<{
                id?: string;
                text?: string;
                running_no?: number;
                user_id?: string;
                user_name?: string;
                name?: string;
                [key: string]: any;
            }> | {
                data?: Array<{
                    id?: string;
                    text?: string;
                    running_no?: number;
                    user_id?: string;
                    user_name?: string;
                    name?: string;
                    [key: string]: any;
                }>;
            }>(`/v1/select/userCompanyLoginByPartId?part_id=${partId}`, 'GET');

            // Handle both array response and object with data property
            let dataArray: Array<any> = [];
            if (Array.isArray(response)) {
                dataArray = response;
            } else if (response && response.data && Array.isArray(response.data)) {
                dataArray = response.data;
            }

            if (dataArray.length > 0) {
                const transformedAssignees = dataArray.map((item) => ({
                    id: item.id || item.user_id || '',
                    name: item.text || item.user_name || item.name || '',
                    running_no: item.running_no || 0
                })).filter(item => item.id && item.name.trim() !== '' && item.running_no > 0); // Filter out items without id, empty name, or invalid running_no

                setAssignees(transformedAssignees);
            } else {
                console.error('API response error: Invalid data structure or empty response');
                setAssignees([]);
            }
        } catch (error: any) {
            console.error('Error fetching assignees:', error);
            setAssignees([]);
        } finally {
            setIsLoadingAssignees(false);
        }
    };

    // Handle edit
    const handleEdit = (ckByEquipments_id: string) => {
        // Find the plan to edit
        const planToEdit = pmPlanList.find((plan: any) => plan.ckByEquipments_id === ckByEquipments_id);
        console.log("planToEdit => ", planToEdit)
        if (planToEdit) {
            setEditingPlan(planToEdit);
            setEditFormData({
                frequency: planToEdit.frequency_id,
                notification: planToEdit.alert_id,
                weekdays: planToEdit.dayOfRound ? planToEdit.dayOfRound.split(',').map(d => d.trim()) : [],
                newStartDate: planToEdit.startDate,
                ckByEquipments_id: ckByEquipments_id,
                pm_score: planToEdit.pm_score,
                assignee: planToEdit.assignee,
            });
            setShowEditModal(true);
        }
    };

    // Handle save edited plan
    const handleSaveEdit = async () => {
        // TODO: Save to API
        const reqBody = {
            ckByEquipments_id: editFormData.ckByEquipments_id,
            frequency_id: parseInt(editFormData.frequency),
            alert_id: parseInt(editFormData.notification),
            start_plan_date: dayjs(editFormData.newStartDate, 'DD/MM/YYYY', 'th').format('YYYY-MM-DD'),
            pm_score: parseInt(editFormData.pm_score),
        }

        const response: any = await callApi(`/v1/maintenance-plan/update-plan-pm`, 'POST', reqBody);
        if (response.status === 200) {
            Swal.fire({
                title: 'บันทึกสำเร็จ!',
                text: 'บันทึกสำเร็จ',
                icon: 'success',
                showConfirmButton: false,
                timer: 1500
            }).then(() => {
                fetchCheckSheetPlan({ page: page, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
            });
        } else {
            Swal.fire({
                title: 'บันทึกไม่สำเร็จ!',
                text: 'บันทึกไม่สำเร็จ',
                icon: 'error',
                showConfirmButton: false,
                timer: 1500
            });
        }
        setShowEditModal(false);
        setEditingPlan(null);
    };

    // Handle close plan
    const handleClosePlan = (ckByEquipments_id: string) => {
        setClosingPlanId(ckByEquipments_id);
        setClosePlanReason('');
        setShowClosePlanModal(true);
    };

    // Handle confirm close plan
    const handleConfirmClosePlan = async () => {
        if (!closePlanReason.trim()) {
            alert('กรุณากรอกเหตุผล');
            return;
        }

        // TODO: Call API to close plan
        const reqBody = {
            remark: closePlanReason,
            ckByEquipments_id: closingPlanId
        }

        const response: any = await callApi(`/v1/maintenance-plan/close-plan-pm`, 'POST', reqBody);

        if (response.status === 201) {
            Swal.fire({
                title: 'ปิดแผน PM สำเร็จ',
                icon: 'success',
                showConfirmButton: false,
                timer: 1500
            }).then(() => {
                fetchCheckSheetPlan({ page: page, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
            });
            setShowClosePlanModal(false);
            setClosingPlanId(null);
            setClosePlanReason('');
        } else {
            Swal.fire({
                title: 'ปิดแผน PM ไม่สำเร็จ',
                icon: 'error',
                showConfirmButton: false,
                timer: 1500
            });
        }
    };

    const handleView = (id: string | number) => {
        window.open(`/pm-plan/checksheet-form/view-checksheet/${id}`, '_blank');
        // TODO: Implement view functionality
    };

    const handleDelete = async (id: string | number) => {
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
            setDeletingChecksheetId(Number(id));
            setDeleteReason('');
            // setShowDeleteChecksheetModal(true); //กรณีให้กรอกเหตุผล
        }
    };

    // Handle confirm delete checksheet
    const handleConfirmDeleteChecksheet = async () => {
        if (!deleteReason.trim()) {
            return; // Button should be disabled, but just in case
        }

        if (deletingChecksheetId !== null) {
            try {
                // TODO: Call API to delete checksheet
                // await callApi(`/v1/maintenance-plan/delete-check-sheet/${deletingChecksheetId}`, 'DELETE', { reason: deleteReason });

                // Remove from local state
                setCheckSheets(prev => prev.filter(sheet => sheet.id !== deletingChecksheetId));

                // Refresh list from API after successful deletion
                await fetchChecksheetList();
            } catch (error) {
                console.error('Error deleting checksheet:', error);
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
            setTimeout(async () => {
                await fetchChecksheetList();
            }, 1000);
        } catch (error) {
            console.error('Error copying checksheet:', error);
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
        // Reset form data
        setFormData({
            name: '',
            revisionNo: '',
            documentNo: '',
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
        setInspectionImagePreview(null);
        setShowModal(true);
    };

    // Handle edit checksheet
    const handleEditChecksheet = (id: number, checksheetId: string) => {
        const checksheetToEdit = checkSheets.find(sheet => sheet.id === id);
        if (!checksheetToEdit || !checksheetToEdit.rawData) return;

        // Set editing mode
        setEditingChecksheetId(id);
        setEditingChecksheetIdString(checksheetId);

        // ใช้ข้อมูลจริงจาก API
        const rawData = checksheetToEdit.rawData;

        // แปลง inspection items จาก checksheetList
        const inspectionItems: InspectionItem[] = rawData.checksheetList?.map((item: any, index: number) => ({
            id: item.checksheetList_id || (index + 1).toString(),
            point: item.checkpoint_name || '',
            standard: item.standards || '',
            method: item.inspection_methods || '',
            abnormalAction: item.abnormal_behavior || '',
            priority: '', // ไม่มีข้อมูลใน API
            inspectionType: item.check_results === 1 ? 'choice' : item.check_results === 2 ? 'textNote' : 'choice',
            photo: null, // TODO: ถ้ามี images จาก API
            photoRequired: item.is_require_images === 1 ? 'ไม่บังคับ' :
                item.is_require_images === 2 ? 'บังคับเฉพาะกรณีไม่ผ่าน' :
                    item.is_require_images === 3 ? 'บังคับ' : 'ไม่บังคับ',
            measurementRequired: 'บังคับ' // Default value
        })) || [];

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

        setFormData({
            name: checksheetToEdit.name || '',
            revisionNo: checksheetToEdit.revisionNo || rawData.revision_no || '', // ใช้จาก API
            documentNo: checksheetToEdit.docNo || rawData.doc_no || '', // ใช้จาก API
            inspectionImage: null, // TODO: ถ้ามี checkpoint_image จาก API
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
        });
        setInspectionImagePreview(null);
        setShowModal(true);
    };

    // Handle inspection image upload with preview
    const handleInspectionImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData(prev => ({ ...prev, inspectionImage: file }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setInspectionImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Remove inspection image
    const removeInspectionImage = () => {
        setFormData(prev => ({ ...prev, inspectionImage: null }));
        setInspectionImagePreview(null);
    };

    // Handle inspection item photo with preview
    const handleInspectionItemPhotoChange = (itemId: string, file: File | null) => {
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                updateInspectionItem(itemId, 'photo', file);
            };
            reader.readAsDataURL(file);
            updateInspectionItem(itemId, 'photo', file);
        }
    };

    // Remove inspection item photo
    const removeInspectionItemPhoto = (itemId: string) => {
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
            photo: null,
            photoRequired: 'ไม่บังคับ',
            measurementRequired: 'บังคับ'
        };
        setFormData(prev => ({
            ...prev,
            inspectionItems: [...prev.inspectionItems, newItem]
        }));
    };

    const removeInspectionItem = (id: string) => {
        setFormData(prev => ({
            ...prev,
            inspectionItems: prev.inspectionItems.filter(item => item.id !== id)
        }));
    };

    const updateInspectionItem = (id: string, field: keyof InspectionItem, value: string | File | null) => {
        setFormData(prev => ({
            ...prev,
            inspectionItems: prev.inspectionItems.map(item =>
                item.id === id ? { ...item, [field]: value } : item
            )
        }));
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
                !item.standard.trim() ||
                !item.method.trim() ||
                !item.abnormalAction.trim() ||
                !item.inspectionType.trim()) {
                return false;
            }
        }
        return true;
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

    // Validation function for individual form
    const isUnboundFormValid = () => {
        // Check required fields
        if (!unboundFormData.selectedChecksheet) {
            return false;
        }
        // Schedule fields are always required (always shown)
        if (!unboundFormData.startDate || !unboundFormData.frequency || !unboundFormData.notification) {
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

                // await callApi(`/v1/maintenance-plan/update-check-sheet/${editingChecksheetId}`, 'PUT', formData);

                let bodyData: any = {
                    checksheet_id: editingChecksheetIdString,
                    checksheet_name: formData.name,
                    revision_no: formData.revisionNo,
                    checksheetList: formData.inspectionItems.map(item => ({
                        checksheetList_id: item.id,
                        checkpoint_name: item.point,
                        standards: item.standard
                    }))
                };
                await callApi(`/v1/maintenance-plan/update-check-sheet`, 'PUT', bodyData);
                // Update existing checksheet in local state
                setCheckSheets(prev => prev.map(sheet =>
                    sheet.id === editingChecksheetId
                        ? {
                            ...sheet,
                            name: formData.name,
                            itemCount: formData.inspectionItems.length,
                            useSpareParts: formData.spareParts.some(part => part.name.trim() !== '')
                        }
                        : sheet
                ));

                // Refresh list from API after successful update
                await fetchChecksheetList();
            } else {
                // Get user data from localStorage
                let userData: any = null;
                if (typeof window !== 'undefined') {
                    const storedUser = localStorage.getItem('user');
                    if (storedUser) {
                        try {
                            userData = JSON.parse(storedUser);
                        } catch (error) {
                            console.error('Error parsing user data from localStorage:', error);
                        }
                    }
                }

                // Prepare request body according to API format
                const hasSpareParts = formData.spareParts.some(part => part.name.trim() !== '');
                const firstSparePart = formData.spareParts.find(part => part.name.trim() !== '');

                const requestBody = {
                    checksheet_name: formData.name,
                    revision_no: formData.revisionNo,
                    doc_no: formData.documentNo,
                    checkpoint_image: formData.inspectionImage ? '' : '', // TODO: Handle image upload if needed
                    is_use_spare_parts: hasSpareParts ? 1 : 0,
                    // part_id => สังกัดฝ่าย (เอามาจาก localStorage user)
                    part_id: userData?.part_id || null,
                    // part_code => รหัสอะไหล่ที่กรอกในฟอร์ม (name ของ sparePart)
                    part_code: firstSparePart?.name || null,
                    // department_id => สังกัดแผนก (เอามาจาก localStorage user)
                    department_id: userData?.department_id || null,
                    // company_id => สังกัดบริษัท (เอามาจาก localStorage user)
                    company_id: userData?.company_id || null,
                    checksheetList: formData.inspectionItems.map(item => ({
                        checkpoint_name: item.point,
                        standards: item.standard,
                        abnormal_behavior: item.abnormalAction,
                        check_results: convertInspectionTypeToCheckResults(item.inspectionType),
                        images: '', // TODO: Handle item photo upload if needed
                        is_require_images: convertPhotoRequiredToNumber(item.photoRequired),
                        inspection_methods: item.method
                    }))
                };

                // Call API to create checksheet
                const response = await callApi<{
                    status?: boolean;
                    message?: string;
                    data?: any;
                }>('/v1/maintenance-plan/create-check-sheet', 'POST', requestBody);

                // Refresh list from API after successful creation
                await fetchChecksheetList();
            }

            // Show success message
            Swal.fire({
                title: 'สำเร็จ!',
                text: 'บันทึกข้อมูลสำเร็จ',
                icon: 'success',
                confirmButtonText: 'ตกลง',
            });
        } catch (error: any) {
            console.error('Error saving checksheet:', error);
            const errorMessage = error?.response?.data?.message || error?.message || 'เกิดข้อผิดพลาดในการบันทึกเช็คชีท';
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: errorMessage,
            });
            return;
        }

        // Close modal and reset
        setShowModal(false);
        setEditingChecksheetId(null);
        setInspectionImagePreview(null);
        setFormData({
            name: '',
            revisionNo: '',
            documentNo: '',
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
        setShowModal(false);
        setEditingChecksheetId(null);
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
                id: sheet.value,
                name: sheet.label,
                type: 'PM',
                frequency: '',
                notification: '',
                weekdays: [],
                pmScore: 0,
                optionsAlert: selectOptionsAlert,
                assignee: '',
                start_date: ''
            }));

            setChecksheetConfigs(mockConfigs);
        }

        setShowSettingsModal(true);
    };

    // Handle save settings
    const handleSaveSettings = async () => {
        // Validate notification days < frequency days for each config
        for (const config of checksheetConfigs) {
            if (hasValidationError(config)) {
                alert(`เช็คชีท "${config.name}": ความถี่ต้องไม่น้อยกว่าแจ้งเตือน`);
                return;
            }
        }

        const response = await callApi<any>(`/v1/equip/get-equipments-by-type?equipTypeId=${selectedEquipmentCategory}`, 'GET');

        if (response?.data?.length === 0) {
            setShowSettingsModal(false);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่พบอุปกรณ์',
            });
            return;
        }

        let equipmentList: EquipmentSchedule[] = [];

        if (response.status === 200) {
            response.data.forEach((item: any) => {
                equipmentList.push({
                    id: item.id,
                    equipCode: item.equipment_description,
                    equipmentType: selectOptionsEquipType.find((type) => type.value === selectedEquipmentCategory)?.label,
                    location: item.equip_loc_name || 'N/A',
                    equip_type_name: item.equip_type_name,
                    equipType_code: item.equipType_code,
                    equipment_description: item.equipment_description,
                    equip_type_id: item.equip_type_id,
                    equipment_id: item.equipment_id,
                    equipment_vehicle_id: item.equipment_vehicle_id,
                    selectedMachine: '',
                    checksheetDates: {}
                });
            });
        }

        // สร้าง mock data สำหรับอุปกรณ์ 1 รายการ
        const mockEquipment = equipmentList

        // const mockEquipment: EquipmentSchedule = {
        //     id: '1',
        //     equipCode: 'MT630601124 <div> อาคารโรงโม่ 3</div>',
        //     equipmentType: 'MT003 - Cone Crusher',
        //     location: 'MT208 อาคารสถานที่',
        //     selectedMachine: '',
        //     checksheetDates: {}
        // };

        // Initialize dates for each checksheet
        checksheetConfigs.forEach((config) => {
            mockEquipment.forEach((equipment) => {
                equipment.checksheetDates[config.id] = '';
            });
        });

        setEquipmentSchedules([...mockEquipment]);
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
    const openCalendar = (equipmentIndex: any, configId: string) => {
        console.log(" equipmentIndex => ", equipmentIndex);
        setActiveCalendarCell({ equipmentIndex, configId });
        setCalendarOpen(true);
    };

    // Handle date select from calendar
    const handleDateSelect = (date: dayjs.Dayjs) => {
        if (!activeCalendarCell) return;

        const { equipmentIndex, configId } = activeCalendarCell;
        const updated = [...equipmentSchedules];
        console.log("updated => ", updated)

        const realIndex = updated.findIndex(item => item.equipment_id == equipmentIndex);

        if (realIndex !== -1) {
            updated[realIndex].checksheetDates[configId] = date.format('DD/MM/YYYY');
        }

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
        if (!calendarOpen && !editModalCalendarOpen && !individualCalendarOpen && !unboundCalendarOpen) return;

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setCalendarOpen(false);
                setActiveCalendarCell(null);
                setEditModalCalendarOpen(false);
                setIndividualCalendarOpen(false);
                setUnboundCalendarOpen(false);
            }
        };

        document.addEventListener('keydown', handleEscapeKey);

        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [calendarOpen, editModalCalendarOpen, individualCalendarOpen, unboundCalendarOpen]);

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

    useEffect(() => {
        if (!unboundCalendarOpen) return;
        console.log('unboundCalendarOpen: ', unboundCalendarOpen);

        const positionCalendar = () => {
            if (!unboundCalendarRef.current) return;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const calendarWidth = unboundCalendarRef.current.offsetWidth;
            const calendarHeight = unboundCalendarRef.current.offsetHeight;

            const left = (viewportWidth - calendarWidth) / 2;
            const top = (viewportHeight - calendarHeight) / 2;

            unboundCalendarRef.current.style.left = `${Math.max(10, left)}px`;
            unboundCalendarRef.current.style.top = `${Math.max(10, top)}px`;
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [unboundCalendarOpen]);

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
    const handleSubmitIndividualForm = async () => {
        // Validation
        if (!individualFormData.selectedEquipment) {
            alert('กรุณาเลือกเครื่องจักร / อุปกรณ์');
            return;
        }

        if (!individualFormData.selectedChecksheet) {
            alert('กรุณาเลือกชื่อเช็คชีท');
            return;
        }

        if (!individualFormData.selectedCompany) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด!',
                text: 'กรุณาเลือกบริษัท',
            });
            return;
        }
        if (!individualFormData.selectedPart) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด!',
                text: 'กรุณาเลือกฝ่าย',
            });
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
        const equipmentSelected = dataEquipments.find((equipment) => equipment.id === individualFormData.selectedEquipment);
        const startPlanDate = dayjs(individualFormData.startDate, 'DD/MM/YYYY', 'th').format('YYYY-MM-DD');
        const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == individualFormData.frequency);
        const alertSelected = dataAlert.find((alert) => alert.alert_id == individualFormData.notification);

        let dataCheckSheetConfig = individualFormData.selectedChecksheet.map((config: any) => {

            return {
                checksheet_id: config?.value,
                frequency_id: frequencySelected?.frequency_id,
                frequency_num_days: frequencySelected?.num_days,
                alert_id: alertSelected?.alert_id,
                alert_num_days: alertSelected?.alert_num_days,
                start_plan_date: startPlanDate,
                pm_score: individualFormData.selectedScore,
                assignee: individualFormData.assignee,
            }
        });

        let dataReq = {
            EquipDescription: equipmentSelected.Description,
            EquipID: equipmentSelected.EquipID,
            xVehicleID_c: equipmentSelected.equipment_vehicle_id,
            plan_status_id: 1,
            checksheet_data: dataCheckSheetConfig
        }

        setDisabledBtnSaveIndividual(true);
        const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
            company_id: individualFormData?.selectedCompany,
            part_id: individualFormData?.selectedPart,
            department_id: individualFormData?.selectedDepartment || null,
            data: [dataReq],
        });

        if (response.status == 200) {
            Swal.fire({
                icon: 'success',
                title: 'บันทึกสำเร็จ!',
                text: 'สร้างเช็คชีท/สร้างแผน PM สำเร็จ',
            }).then(() => {
                window.location.reload();
                // fetchCheckSheetPlan();
            });
        }

        setDisabledBtnSaveIndividual(false);

        // Reset form
        setIndividualFormData({
            selectedEquipment: '',
            selectedChecksheet: [],
            enableSchedule: false,
            startDate: '',
            frequency: '',
            notification: '',
            selectedCompany: '',
            selectedPart: '',
            selectedDepartment: '',
            selectedScore: '0',
            weekdays: [],
            assignee: '',
        });
    };

    // Handle unbound form date select from calendar
    const handleUnboundDateSelect = (date: dayjs.Dayjs) => {
        setUnboundFormData(prev => ({
            ...prev,
            startDate: date.format('DD/MM/YYYY')
        }));
        setUnboundCalendarOpen(false);
    };

    // Handle submit unbound form
    const handleSubmitUnboundForm = async () => {
        if (unboundFormData.selectedChecksheet.length === 0) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกชื่อเช็คชีท' });
            return;
        }
        if (!unboundFormData.selectedCompany) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกบริษัท' });
            return;
        }
        if (!unboundFormData.selectedPart) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกฝ่าย' });
            return;
        }

        if (unboundFormData.enableSchedule) {
            if (!unboundFormData.startDate) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาระบุวันที่เริ่มต้น' });
                return;
            }
            if (!unboundFormData.frequency) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกความถี่' });
                return;
            }
            if (!unboundFormData.notification) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกการแจ้งเตือน' });
                return;
            }
        }

        const startPlanDate = unboundFormData.startDate ? dayjs(unboundFormData.startDate, 'DD/MM/YYYY', 'th').format('YYYY-MM-DD') : null;
        const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == unboundFormData.frequency);
        const alertSelected = dataAlert.find((alert) => alert.alert_id == unboundFormData.notification);

        const dataCheckSheetConfig = unboundFormData.selectedChecksheet.map((config: any) => ({
            checksheet_id: config?.value,
            frequency_id: frequencySelected?.frequency_id || null,
            frequency_num_days: frequencySelected?.num_days || null,
            alert_id: alertSelected?.alert_id || null,
            alert_num_days: alertSelected?.alert_num_days || null,
            start_plan_date: startPlanDate,
            pm_score: unboundFormData.selectedScore,
            assignee: unboundFormData.assignee || null,
        }));

        const dataReq = {
            EquipDescription: null,
            EquipID: null,
            xVehicleID_c: null,
            plan_status_id: 1, // Active
            checksheet_data: dataCheckSheetConfig,
        };

        setDisabledBtnSaveUnbound(true);
        try {
            const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
                company_id: unboundFormData.selectedCompany,
                part_id: unboundFormData.selectedPart,
                department_id: unboundFormData.selectedDepartment || null,
                data: [dataReq],
            });

            if (response.status == 200) {
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: 'สร้างแผน PM สำเร็จ',
                }).then(() => {
                    window.location.reload();
                });
            } else {
                Swal.fire({ icon: 'error', title: 'บันทึกไม่สำเร็จ', text: response.message || 'An unknown error occurred' });
            }
        } catch (error: any) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: error.message || 'An exception occurred' });
        } finally {
            setDisabledBtnSaveUnbound(false);
        }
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
                value: item.id,
                label: `${item.code}-${item.text}`
            }));
            setSelectOptionsEquipType(optionsEquipType);
            setDataEquipType(response);
        }
    }

    const fetchSelectCheckSheet = async () => {
        const response = await callApi<any>('/v1/select/pm-check-sheet', 'POST');

        if (response.length > 0) {
            const optionsCheckSheet = response.map((item: any) => ({
                value: item.checksheet_id,
                label: `${item.checksheet_name}`
            }));
            setSelectOptionsCheckSheet(optionsCheckSheet);
            setDataCheckSheet(response);
        }
    }

    const fetchSelectFrequency = async () => {
        const response = await callApi<any>('/v1/select/pm-frequency', 'POST');

        if (response.length > 0) {
            const optionsFrequency = response.map((item: any) => ({
                value: item.frequency_id,
                label: `${item.frequency_name}`,
                number_days: item.num_days
            }));
            setSelectOptionsFrequency(optionsFrequency);
            setDataFrequency(response);
        }
    }

    const fetchSelectAlert = async () => {
        const response = await callApi<any>('/v1/select/pm-alert', 'POST');

        if (response.length > 0) {
            const optionsNotification = response.map((item: any) => ({
                value: item.alert_id,
                label: `${item.alert_name}`,
                number_days: item.alert_num_days
            }));
            setSelectOptionsAlert(optionsNotification);
            setDataAlert(response);
        }
    }

    const fetchSelectEquiptments = async () => {
        const response = await callApi<any>('/v1/select/equiptment-by-company-id', 'POST');

        if (response.length > 0) {
            const optionsEquiptments = response.map((item: any) => ({
                value: item.id,
                label: `${item.EquipID} | ${item.Description}`
            }));
            setSelectOptionsEquiptments(optionsEquiptments);
            setDataEquipments(response);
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
                return <div className="whitespace-nowrap">{value}</div>;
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
            renderCell: (value: string | number, row: any) => (
                <>
                    <div
                        style={{ color: "blue", cursor: "pointer", display: "inline" }}
                        className="whitespace-nowrap"
                        onClick={() => router.push(`/pm-plan/checksheet-plan/view-checksheet-pm/${row.ckByEquipments_id}`)}
                    >
                        {value}
                    </div>
                    <p style={{ marginTop: "5px", fontSize: "12px", color: "#999" }}>
                        {row.part_name ? `${row.part_name} ` : ''}
                        {row.department_name ? ` / ${row.department_name}` : ''}
                    </p>
                </>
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
            id: 'plan_status_id',
            label: 'สถานะ',
            renderCell: (value: string | number, row: any) => (
                <>
                    <StatusBadge status={value === 1 ? "ปกติ" : "ปิดแผนงาน"} />
                    {
                        value !== 1 && (
                            <div className="text-xs text-gray-500" style={{ marginTop: "5px" }}>
                                เหตุผล: {row.close_plan_remark}
                            </div>
                        )
                    }
                </>
            ),
            sortable: false,
            nowrap: true
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            renderCell: (value: unknown, row: RowData) => {
                return (
                    <div className="bg-white sticky dark:bg-gray-800 flex justify-end">
                        {
                            row.plan_status_id == 2 ?
                                <TableActions
                                    id={row.id}
                                    onView={(id) => handleOpenPmPlan(row.ckByEquipments_id)}
                                // onEdit={(id) => handleEdit(row.ckByEquipments_id)}
                                />
                                :
                                <TableActions
                                    id={row.id}
                                    onViewClose={(id) => handleClosePlan(row.ckByEquipments_id)}
                                    onEdit={(id) => handleEdit(row.ckByEquipments_id)}
                                />
                        }
                    </div>
                )
            },
            sortable: false,
            width: '100px',
            nowrap: true
        }
    ];

    const handleOpenPmPlan = async (ckByEquipments_id: string) => {
        const reqBody = {
            ckByEquipments_id: ckByEquipments_id
        }

        Swal.fire({
            title: "คุณแน่ใจหรือไม่?",
            text: "คุณต้องการที่เปิดแผนใช่หรือไม่?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#3085d6",
            cancelButtonColor: "#d33",
            confirmButtonText: "ใช่, เปิดเลย!",
            cancelButtonText: "ยกเลิก",
        }).then(async (result: SweetAlertResult) => {
            if (result.isConfirmed) {
                // Delete logic here
                const response: any = await callApi(`/v1/maintenance-plan/open-plan-pm`, 'POST', reqBody);
                if (response.status === 201) {
                    Swal.fire({
                        title: 'เปิดแผนสำเร็จ!',
                        icon: 'success',
                        showConfirmButton: false,
                        timer: 1500
                    }).then(() => {
                        fetchCheckSheetPlan({ page: page, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
                    });
                } else {
                    Swal.fire({
                        title: 'เปิดแผนไม่สำเร็จ!',
                        icon: 'error',
                        showConfirmButton: false,
                        timer: 1500
                    });
                }
            }
        });
    }

    const fetchSelectCompany = async () => {
        try {
            const res = await callApi<any>('/v1/select/company', 'POST');

            if (!Array.isArray(res)) {
                console.warn("Unexpected API response format.");
                return [];
            }

            const options = res.map((item) => ({
                value: item.id,
                label: item.text,
            }));
            setSelectOptionsCompany(options);
        } catch (error: any) {
            if (error?.response?.status === 404) {
                console.error("Company data not found (404).");
            } else {
                console.error("Failed to fetch companies:", error);
            }

            setSelectOptionsCompany([]);
        }
    };

    useEffect(() => {
        if (selectedCompany != null) {
            fetchSelectPart(selectedCompany);
        }
    }, [selectedCompany]);

    const fetchSelectPart = async (companyId: string) => {
        try {
            const responsePart = await callApi<Option>(`/v1/select/partsBycompany/${companyId}`,
                "POST"
            );

            if (!Array.isArray(responsePart)) {
                return false;
            }

            const options = responsePart.map((item: Option) => ({
                value: item.id,
                label: item.text,
            }));

            setSelectOptionsPart(options);
        } catch (error: any) {
            if (error?.response?.status === 404) {
                console.error("Part data not found (404). ");
            } else {
                console.error("Failed to fetch parts:", error);
            }

            setSelectOptionsPart([]);
        }
    };

    useEffect(() => {
        if (selectedPart != null) {
            fetchSelectDepartment(selectedPart);
        }
    }, [selectedPart]);

    const fetchSelectDepartment = async (partId: string) => {
        try {
            const responseDepartment = await callApi<Option>(`/v1/select/departmentsBypart/${partId}`,
                "POST"
            );

            if (!Array.isArray(responseDepartment)) {
                return false;
            }

            const options = responseDepartment.map((item: Option) => ({
                value: item.id,
                label: item.text,
            }));

            setSelectOptionsDepartment(options);
        } catch (error: any) {
            if (error?.response?.status === 404) {
                console.error("Department data not found (404). ");
            } else {
                console.error("Failed to fetch departments:", error);
            }

            setSelectOptionsDepartment([]);
        }
    };

    const handleSavePlanEquipment = async () => {
        if (selectedCompany == null) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณาเลือกบริษัท',
            });
            return;
        } else if (selectedPart == null) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณาเลือกฝ่าย',
            });
            return;
        }
        // else if (selectedDepartment == null) {
        //     Swal.fire({
        //         icon: 'error',
        //         title: 'เกิดข้อผิดพลาด',
        //         text: 'กรุณาเลือกแผนก',
        //     });
        //     return;
        // }

        let dataReq = equipmentSchedules.map((item: any) => {
            const equipTypeSelected = dataEquipType.find((type) => type.id === item.equip_type_id);

            let dataCheckSheetConfig = checksheetConfigs.map((config) => {
                const startPlanDate = item.checksheetDates[config.id]
                const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == config.frequency);
                const alertSelected = dataAlert.find((alert) => alert.alert_id == config.notification);

                return {
                    checksheet_id: config?.id,
                    frequency_id: frequencySelected?.frequency_id,
                    frequency_num_days: frequencySelected?.num_days,
                    alert_id: alertSelected?.alert_id,
                    alert_num_days: alertSelected?.alert_num_days,
                    start_plan_date: dayjs(startPlanDate, 'DD/MM/BBBB', 'th').format('YYYY-MM-DD'),
                    pm_score: config.pmScore * 1,
                    assignee: config.assignee,
                }
            });

            return {
                equip_type_name: item.equip_type_name,
                equipType_code: equipTypeSelected?.code,
                EquipDescription: item.equipment_description,
                EquipID: item.equipment_id,
                xVehicleID_c: item.equipment_vehicle_id,
                equipType_id: equipTypeSelected?.id,
                plan_status_id: 1,
                checksheet_data: dataCheckSheetConfig
            }
        })

        setDisabledBtnSaveGroup(true);

        const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
            company_id: selectedCompany,
            part_id: selectedPart,
            department_id: selectedDepartment,
            data: dataReq,
        });

        if (response.status == 200) {
            Swal.fire({
                icon: 'success',
                title: 'บันทึกสำเร็จ!',
                text: 'สร้างเช็คชีท/สร้างแผน PM สำเร็จ',
            }).then(() => {
                window.location.reload();
                // fetchCheckSheetPlan();
            });
            setDisabledBtnSaveGroup(false);
        }
    };

    const handleSearchEquipType = async (value: string) => {
        setSearchFormData({ ...searchFormData, equip_type_id: value });
        const response = await callApi<any>(`/v1/equip/get-equipments-by-type?equipTypeId=${value}`, 'GET');

        if (response.status == 200 && response.data.length > 0) {
            const optionsSelect = response.data.map((item: any) => {
                return {
                    value: item.equipment_id,
                    label: `${item.equipment_id} | ${item.equipment_description}`
                }
            })
            setSelectOptionsEquipmentsSearch(optionsSelect)
        } else {
            setSelectOptionsEquipmentsSearch([])
        }
    };

    useEffect(() => {
        console.log("searchFormData", searchFormData)
    }, [searchFormData])

    const handleSubmitSearch = async () => {
        fetchCheckSheetPlan({
            page: 1,
            pageSize: perPage,
            sortColumn: null,
            sortDirection: 'desc',
            dataSearch: searchFormData
        })
    }

    const handleResetFormSearch = () => {
        setSearchFormData({
            equip_type_id: '',
            equipment_id: '',
            checksheet_id: '',
            status: '',
        })

        fetchCheckSheetPlan({ page: 1, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
    }

    return (
        <div>
            <PageBreadCrumb
                pageTitle="สร้างเช็คชีท/สร้างแผน PM"
                pageName={[
                    "วางแผนการบำรุงรักษา",
                    "สร้างเช็คชีท/สร้างแผน PM"
                ]}
                paths={[
                    '',
                    '/pm-plan',
                    '/pm-plan/checksheet-form'
                ]}
            />

            {/* Tab Navigation */}
            <div className="flex items-center gap-0.5 rounded-lg bg-orange-50 border border-orange-100 p-0.5 dark:bg-gray-900 mb-6">
                <button
                    onClick={() => setActiveTab('pmplan')}
                    className={`px-4 py-2 font-medium w-full rounded-md text-lg hover:text-gray-900 dark:hover:text-white transition-all ${activeTab === 'pmplan'
                        ? 'shadow-theme-xs text-gray-900 dark:text-white bg-cyan-500 text-white dark:bg-gray-800'
                        : 'text-gray-500 dark:text-gray-400'
                        }`}
                >
                    สร้างแผนแบบผูกอุปกรณ์
                </button>
                <button
                    onClick={() => setActiveTab('checksheet')}
                    className={`px-4 py-2 font-medium w-full rounded-md text-lg hover:text-gray-900 dark:hover:text-white transition-all ${activeTab === 'checksheet'
                        ? 'shadow-theme-xs text-gray-900 dark:text-white  bg-cyan-500 text-white dark:bg-gray-800'
                        : 'text-gray-500 dark:text-gray-400'
                        }`}
                >
                    สร้างแผนแบบไม่ผูกอุปกรณ์
                </button>
            </div>

            {/* Tab Content */}
            {activeTab === 'pmplan' ? (
                // แทปสร้างแผน PM
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        สร้างแผน PM
                    </h2>
                    <div className="grid w-9/12 gap-6 md:grid-cols-3">
                        <button
                            onClick={() => {
                                // ล้างข้อมูลเฉพาะรายการเมื่อเปลี่ยนไปแบบกลุ่ม
                                if (pmPlanSetupType === 'individual') {
                                    setIndividualFormData({
                                        selectedEquipment: '',
                                        selectedChecksheet: [],
                                        enableSchedule: false,
                                        startDate: '',
                                        frequency: '',
                                        notification: '',
                                        selectedCompany: '',
                                        selectedPart: '',
                                        selectedDepartment: '',
                                        selectedScore: '0',
                                        assignee: '',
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

                        <button
                            onClick={() => {
                                router.push('/pm-plan/vehicle/');
                            }}
                            className={`inline-flex items-center justify-between w-full px-5 py-2 border rounded-lg cursor-pointer transition-all ${pmPlanSetupType === 'usage_period'
                                ? 'text-white bg-blue-600 border-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600'
                                : 'text-gray-500 bg-gray-200 border-gray-200 hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600'
                                }`}
                        >
                            <div className="block">
                                <div className={`w-full text-[11px]`} >
                                    คลิกเพื่อเลือก
                                </div>
                                <div className="w-full text-base">ตั้งค่าตามระยะการใช้งาน</div>
                            </div>
                            <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </button>
                    </div>
                    {/* ตั้งค่าแบบกลุ่ม */}

                    {pmPlanSetupType === 'group' && (
                        <div className="mt-4 w-full">
                            {
                                !showScheduleTable && (
                                    <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                            {/* ประเภทอุปกรณ์ */}
                                            <div className="md:col-span-3">
                                                <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                                                <Select2
                                                    options={[
                                                        { value: '', label: 'ทั้งหมด' },
                                                        ...selectOptionsEquipType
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
                                                    options={selectOptionsCheckSheet}
                                                    value={selectedChecksheets}
                                                    onChange={(selected) => {
                                                        if (selected.length > 3) {
                                                            Swal.fire({
                                                                icon: 'error',
                                                                title: 'เกิดข้อผิดพลาด!',
                                                                text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ',
                                                            })
                                                            return
                                                        }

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
                                )
                            }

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
                                                onChange={(e) => setKeywordSearchPlanPm(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between mb-4 grid grid-cols-1 md:grid-cols-12 gap-4">
                                        <div className="md:col-span-4">
                                            <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsCompany}
                                                value={selectedCompany}
                                                onChange={(value) => {
                                                    setSelectedCompany(value);
                                                }}
                                                placeholder="เลือกบริษัท"
                                                isSearchable={true}
                                            />
                                        </div>

                                        <div className="md:col-span-4">
                                            <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsPart}
                                                value={selectedPart}
                                                onChange={(value) => {
                                                    setSelectedPart(value);
                                                }}
                                                placeholder="เลือกฝ่าย"
                                                isSearchable={true}
                                            />
                                        </div>

                                        <div className="md:col-span-4">
                                            <Label className="block text-sm font-medium mb-2">แผนก</Label>
                                            <Select2
                                                options={selectOptionsDepartment}
                                                value={selectedDepartment}
                                                onChange={(value) => {
                                                    setSelectedDepartment(value);
                                                }}
                                                placeholder="เลือกแผนก"
                                                isSearchable={true}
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
                                                                ความถี่ : {dataFrequency.find((frequency) => frequency.frequency_id == config.frequency)?.frequency_name}
                                                            </div>
                                                            <div className="text-xs font-normal text-red-600 dark:text-red-400">
                                                                แจ้งเตือน : {dataAlert.find((alert) => alert.alert_id == config.notification)?.alert_name}
                                                            </div>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white dark:bg-gray-800">
                                                {equipmentSchedules
                                                    .filter((equipment) => {
                                                        if (keywordSearchPlanPm === '') return true;
                                                        return (
                                                            equipment.equipCode?.toLowerCase().includes(keywordSearchPlanPm.toLowerCase()) ||
                                                            equipment.equipmentType?.toLowerCase().includes(keywordSearchPlanPm.toLowerCase()) ||
                                                            equipment.location?.toLowerCase().includes(keywordSearchPlanPm.toLowerCase())
                                                        );
                                                    })
                                                    .map((equipment, index) => {

                                                        return (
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
                                                                    // console.log("equipment.id => ", equipment)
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
                                                                                    onClick={() => openCalendar(equipment.equipment_id, config.id)}
                                                                                    placeholder="วัน/เดือน/ปี"
                                                                                    className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                                                />
                                                                                <div
                                                                                    className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                                                    onClick={() => openCalendar(equipment.equipment_id, config.id)}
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
                                                        )
                                                    })}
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
                                                    handleSavePlanEquipment()
                                                }}
                                                disabled={disabledBtnSaveGroup}
                                                className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                                            >
                                                บันทึก
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ตารางประวัติรายการ */}
                            {/* <div className="mt-6">
                                <div className="w-full inline-block align-middle overflow-x-auto">
                                    <DataTable
                                        columns={pmPlanColumns}
                                        data={pmPlanList}
                                        initialPageSize={10}
                                        hasPagination={true}
                                        isLoading={isLoadingChecksheets}
                                        onFetchData={fetchCheckSheetPlan}
                                        totalCount={totalCheckSheetPlanList}
                                        stateSave={true}
                                        stateDuration={0}
                                    />
                                </div>
                            </div> */}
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
                                            options={selectOptionsEquiptments}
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
                                        <Select
                                            isMulti
                                            options={selectOptionsCheckSheet}
                                            value={individualFormData.selectedChecksheet}
                                            onChange={(selected: any) => {
                                                if (selected.length > 3) {
                                                    Swal.fire({
                                                        icon: 'error',
                                                        title: 'เกิดข้อผิดพลาด!',
                                                        text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ',
                                                    })
                                                    return
                                                }
                                                setIndividualFormData(prev => ({ ...prev, selectedChecksheet: selected }))
                                            }}
                                            classNamePrefix="select"
                                            placeholder="เลือกเช็คชีท..."
                                            noOptionsMessage={() => 'ไม่พบข้อมูลเช็คชีท'}
                                            className="basic-multi-select w-full"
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
                                        <div className="space-y-2 grid grid-cols-4 gap-4">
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
                                            <div>
                                                <Label className="block text-sm font-medium mb-2">
                                                    ความถี่ (วัน) <span className="text-red-500">*</span>
                                                </Label>
                                                <Select2
                                                    options={selectOptionsFrequency}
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
                                                    options={[
                                                        { value: '', label: 'ไม่ระบุ' },
                                                        ...selectOptionsAlertFormIndividual
                                                    ]}
                                                    value={individualFormData.notification}
                                                    onChange={(value) => setIndividualFormData(prev => ({ ...prev, notification: value }))}
                                                    placeholder="เลือกการแจ้งเตือน"
                                                    isSearchable={false}
                                                />
                                            </div>

                                            {/* คะแนน */}
                                            <div>
                                                <Label className="block text-sm font-medium mb-2">
                                                    คะแนน <span className="text-red-500">*</span>
                                                </Label>
                                                <Select2
                                                    options={selectOptionsPMScore}
                                                    value={individualFormData.selectedScore}
                                                    onChange={(value) => setIndividualFormData(prev => ({ ...prev, selectedScore: value }))}
                                                    placeholder="เลือกเช็คชีท"
                                                    isSearchable={true}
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

                                    <div className="flex items-center justify-between mb-4 grid grid-cols-1 md:grid-cols-12 gap-4">
                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsCompany}
                                                value={individualFormData.selectedCompany}
                                                onChange={(value) => {
                                                    setIndividualFormData(prev => ({ ...prev, selectedCompany: value }))
                                                    setSelectedCompany(value)
                                                }}
                                                placeholder="เลือกบริษัท"
                                                isSearchable={true}
                                            />
                                        </div>

                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsPart}
                                                value={individualFormData.selectedPart}
                                                onChange={(value) => {
                                                    setIndividualFormData(prev => ({ ...prev, selectedPart: value }))
                                                    setSelectedPart(value)
                                                }}
                                                placeholder="เลือกฝ่าย"
                                                isSearchable={true}
                                            />
                                        </div>

                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">แผนก</Label>
                                            <Select2
                                                options={selectOptionsDepartment}
                                                value={individualFormData.selectedDepartment}
                                                onChange={(value) => setIndividualFormData(prev => ({ ...prev, selectedDepartment: value }))}
                                                placeholder="เลือกแผนก"
                                                isSearchable={true}
                                            />
                                        </div>

                                        {/* Assignee Dropdown */}
                                        <div className="md:col-span-3">
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                ผู้รับผิดชอบ
                                            </label>
                                            <SelectAntd
                                                value={individualFormData.assignee || undefined}
                                                onChange={(value: string) => setIndividualFormData(prev => ({ ...prev, assignee: value }))}
                                                placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                                className="w-full"
                                                size="large"
                                                showSearch
                                                loading={isLoadingAssignees}
                                                disabled={isLoadingAssignees}
                                                getPopupContainer={(trigger) => {
                                                    const modal = trigger.closest('[class*="fixed"]');
                                                    return modal || document.body;
                                                }}
                                                filterOption={(input, option) =>
                                                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                                }
                                                options={assignees.map(assignee => ({
                                                    value: assignee.running_no,
                                                    label: assignee.name
                                                }))}
                                            />
                                        </div>
                                    </div>

                                    {/* Submit Button */}
                                    <div className="flex justify-end gap-3 pt-4">


                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setIndividualFormData({
                                                    selectedEquipment: '',
                                                    selectedChecksheet: [],
                                                    enableSchedule: false,
                                                    startDate: '',
                                                    frequency: '',
                                                    notification: '',
                                                    selectedCompany: '',
                                                    selectedPart: '',
                                                    selectedDepartment: '',
                                                    selectedScore: '0',
                                                    assignee: '',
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
                                            disabled={!isIndividualFormValid() || disabledBtnSaveIndividual}
                                            className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            บันทึก
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* ตารางประวัติรายการ */}
                            {/* <div className="mt-6">
                                <div className="w-full inline-block align-middle overflow-x-auto">
                                    <DataTable
                                        columns={pmPlanColumns}
                                        data={pmPlanList}
                                        initialPageSize={10}
                                    />
                                </div>
                            </div> */}
                        </div>
                    )}
                    {/* ตั้งค่าเฉพาะรายการ */}

                    <div className="mt-6">
                        <div className="flex justify-start mb-4 items-end">
                            <Button
                                variant="outline"
                                onClick={() => setShowSearchForm(!showSearchForm)}
                                className="flex items-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                </svg>
                                {showSearchForm ? 'ซ่อนตัวกรอง' : 'กรองข้อมูลค้นหา'}
                            </Button>
                        </div>
                    </div>

                    {
                        showSearchForm && (
                            <div className="mt-6">
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                                        ค้นหาข้อมูล
                                    </h2>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

                                        {/* ประเภทอุปกรณ์ */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                ประเภทอุปกรณ์
                                            </Label>
                                            <Select2
                                                options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsEquipType]}
                                                value={searchFormData.equip_type_id}
                                                onChange={handleSearchEquipType}
                                                placeholder="เลือกประเภทอุปกรณ์"
                                                isSearchable={true}
                                            />
                                        </div>

                                        {/* อุปกรณ์ */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                อุปกรณ์
                                            </Label>
                                            <Select2
                                                options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsEquipmentsSearch]}
                                                value={searchFormData.equipment_id}
                                                onChange={(value) => setSearchFormData({ ...searchFormData, equipment_id: value })}
                                                placeholder="เลือกอุปกรณ์"
                                                isSearchable={true}
                                            />
                                        </div>

                                        {/* CheckSheet */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                CheckSheet
                                            </Label>
                                            <Select2
                                                options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsCheckSheet]}
                                                value={searchFormData.checksheet_id}
                                                onChange={(value) => setSearchFormData({ ...searchFormData, checksheet_id: value })}
                                                placeholder="เลือก CheckSheet"
                                                isSearchable={true}
                                            />
                                        </div>

                                        {/* สถานะ */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                สถานะ
                                            </Label>
                                            <Select2
                                                options={[
                                                    { value: '', label: 'ทั้งหมด' },
                                                    { value: '1', label: 'ปกติ' },
                                                    { value: '2', label: 'ปิดแผนงาน' }
                                                ]}
                                                value={searchFormData.status}
                                                onChange={(value) => setSearchFormData({ ...searchFormData, status: value })}
                                                placeholder="เลือกสถานะ"
                                                isSearchable={false}
                                            />
                                        </div>

                                        <div></div>

                                        {/* Action Buttons */}
                                        <div className="flex justify-end gap-3 mt-6">

                                            <Button
                                                type="button"
                                                variant="primary"
                                                onClick={handleSubmitSearch}
                                                className="primary-root text-white px-6 py-2.5"
                                            >
                                                <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                </svg>
                                                ค้นหา
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleResetFormSearch}
                                                className="px-6 py-2.5 !bg-orange-500 !text-white"
                                            >
                                                ล้างข้อมูล
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    }

                    <div className="mt-6">
                        <div className="w-full inline-block align-middle overflow-x-auto">
                            <DataTable
                                columns={pmPlanColumns}
                                data={pmPlanList}
                                initialPageSize={10}
                                hasPagination={true}
                                isLoading={isLoadingChecksheets}
                                onFetchData={fetchCheckSheetPlan}
                                totalCount={totalCheckSheetPlanList}
                                stateSave={true}
                                stateDuration={0}
                            />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        สร้างแผน PM แบบไม่ผูกอุปกรณ์
                    </h2>

                    <div className="mt-4 w-full">
                        <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg">
                            <div className="space-y-6">
                                {/* ชื่อเช็คชีท */}
                                <div>
                                    <Label className="block text-sm font-medium mb-2">
                                        ชื่อเช็คชีท <span className="text-red-500">*</span>
                                    </Label>
                                    <Select
                                        isMulti
                                        options={selectOptionsCheckSheet}
                                        value={unboundFormData.selectedChecksheet}
                                        onChange={(selected: any) => {
                                            if (selected.length > 3) {
                                                Swal.fire({
                                                    icon: 'error',
                                                    title: 'เกิดข้อผิดพลาด!',
                                                    text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ',
                                                })
                                                return
                                            }
                                            setUnboundFormData(prev => ({ ...prev, selectedChecksheet: selected }))
                                        }}
                                        classNamePrefix="select"
                                        placeholder="เลือกเช็คชีท..."
                                        noOptionsMessage={() => 'ไม่พบข้อมูลเช็คชีท'}
                                        className="basic-multi-select w-full"
                                    />
                                </div>

                                <div className="bg-white dark:bg-gray-700 p-6 rounded-lg border border-gray-300 dark:border-gray-600 space-y-6">
                                    <div className="space-y-2 grid grid-cols-4 gap-4">
                                        {/* เริ่มต้นตั้งแต่วันที่ */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                เริ่มต้นตั้งแต่วันที่ <span className="text-red-500">*</span>
                                            </Label>
                                            <div
                                                ref={unboundCalendarRef}
                                                className="relative"
                                            >
                                                <input
                                                    type="text"
                                                    value={unboundFormData.startDate}
                                                    readOnly
                                                    onClick={() => setUnboundCalendarOpen(true)}
                                                    placeholder="เลือกวันที่"
                                                    className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2.5 text-sm cursor-pointer dark:bg-gray-600 dark:border-gray-500 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                />
                                                <div
                                                    className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                                    onClick={() => setUnboundCalendarOpen(true)}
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
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                ความถี่ (วัน) <span className="text-red-500">*</span>
                                            </Label>
                                            <Select2
                                                options={selectOptionsFrequency}
                                                value={unboundFormData.frequency}
                                                onChange={(value) => setUnboundFormData(prev => ({ ...prev, frequency: value }))}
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
                                                options={[
                                                    { value: '', label: 'ไม่ระบุ' },
                                                    ...selectOptionsAlertFormIndividual
                                                ]}
                                                value={unboundFormData.notification}
                                                onChange={(value) => setUnboundFormData(prev => ({ ...prev, notification: value }))}
                                                placeholder="เลือกการแจ้งเตือน"
                                                isSearchable={false}
                                            />
                                        </div>

                                        {/* คะแนน */}
                                        <div>
                                            <Label className="block text-sm font-medium mb-2">
                                                คะแนน <span className="text-red-500">*</span>
                                            </Label>
                                            <Select2
                                                options={selectOptionsPMScore}
                                                value={unboundFormData.selectedScore}
                                                onChange={(value) => setUnboundFormData(prev => ({ ...prev, selectedScore: value }))}
                                                placeholder="เลือกเช็คชีท"
                                                isSearchable={true}
                                            />
                                        </div>
                                    </div>


                                    <div className="flex items-center justify-between mb-4 grid grid-cols-1 md:grid-cols-12 gap-4">
                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsCompany}
                                                value={unboundFormData.selectedCompany}
                                                onChange={(value) => {
                                                    setUnboundFormData(prev => ({ ...prev, selectedCompany: value }))
                                                    setSelectedCompany(value)
                                                }}
                                                placeholder="เลือกบริษัท"
                                                isSearchable={true}
                                            />
                                        </div>

                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsPart}
                                                value={unboundFormData.selectedPart}
                                                onChange={(value) => {
                                                    setUnboundFormData(prev => ({ ...prev, selectedPart: value }))
                                                    setSelectedPart(value)
                                                }}
                                                placeholder="เลือกฝ่าย"
                                                isSearchable={true}
                                            />
                                        </div>

                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">แผนก</Label>
                                            <Select2
                                                options={selectOptionsDepartment}
                                                value={unboundFormData.selectedDepartment}
                                                onChange={(value) => setUnboundFormData(prev => ({ ...prev, selectedDepartment: value }))}
                                                placeholder="เลือกแผนก"
                                                isSearchable={true}
                                            />
                                        </div>

                                        {/* Assignee Dropdown */}
                                        <div className="md:col-span-3">
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                ผู้รับผิดชอบ
                                            </label>
                                            <SelectAntd
                                                value={unboundFormData.assignee || undefined}
                                                onChange={(value: string) => setUnboundFormData(prev => ({ ...prev, assignee: value }))}
                                                placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                                className="w-full"
                                                showSearch
                                                loading={isLoadingAssignees}
                                                disabled={isLoadingAssignees}
                                                getPopupContainer={(trigger) => {
                                                    const modal = trigger.closest('[class*="fixed"]');
                                                    return modal || document.body;
                                                }}
                                                filterOption={(input, option) =>
                                                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                                }
                                                options={assignees.map(assignee => ({
                                                    value: assignee.running_no,
                                                    label: assignee.name
                                                }))}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Submit Button */}
                                <div className="flex justify-end gap-3 pt-4">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setUnboundFormData({
                                                selectedChecksheet: [],
                                                enableSchedule: false,
                                                startDate: '',
                                                frequency: '',
                                                notification: '',
                                                selectedCompany: '',
                                                selectedPart: '',
                                                selectedDepartment: '',
                                                selectedScore: '0',
                                                assignee: '',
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
                                        onClick={handleSubmitUnboundForm}
                                        disabled={!isUnboundFormValid() || disabledBtnSaveUnbound}
                                        className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        บันทึก
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Full Screen Modal for Adding Checksheet */}
            {showModal && (
                <div className="fixed inset-0 z-[999999] flex items-start justify-center bg-gray-900/50 backdrop-blur-sm overflow-y-auto">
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
                            {/* Row 1: Name and Revision No */}
                            <div className="grid grid-cols-3 gap-4">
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
                                        เลขที่เอกสารควบคุม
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
                                            <p className="text-sm text-gray-600 dark:text-gray-400">{formData.inspectionImage?.name}</p>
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
                                            accept="image/*"
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            onChange={handleInspectionImageChange}
                                        />
                                        <p className="text-xs text-gray-500 mt-1">รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, GIF)</p>
                                    </>
                                )}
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
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">จุดที่ต้องการตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">มาตรฐานการตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">วิธีการตรวจสอบและเครื่องมือ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">ข้อปฏิบัติเมื่อผิดปกติ</th>
                                                {/* <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-24">ลำดับความสำคัญ</th> */}
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-32">ผลการตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">รูปถ่าย</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-40">บังคับถ่ายรูป</th>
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
                                                        <select
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.inspectionType}
                                                            onChange={(e) => updateInspectionItem(item.id, 'inspectionType', e.target.value)}
                                                        >
                                                            <option value="">เลือก</option>
                                                            <option value="choice">ปกติ/ไม่ปกติ</option>
                                                            <option value="textNote">ระบุค่า</option>
                                                        </select>
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        {item.photo ? (
                                                            <div className="flex items-center gap-2">
                                                                <div className="relative flex-shrink-0">
                                                                    <Image
                                                                        src={URL.createObjectURL(item.photo)}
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
                                                                <span className="text-xs text-gray-600 dark:text-gray-400 truncate">{item.photo.name}</span>
                                                            </div>
                                                        ) : (
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                                onChange={(e) => handleInspectionItemPhotoChange(item.id, e.target.files?.[0] || null)}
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
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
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
                            </div>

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
                                    disabled={!isMainFormValid()}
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
                                                console.error('Error parsing date:', error);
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
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-center w-[150px]">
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
                                                        <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white text-center">
                                                            {getPhotoRequiredText(item.is_require_images || 1)}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="border border-gray-300 dark:border-gray-600 px-4 py-8 text-center text-gray-500 dark:text-gray-400">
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
                                            {/* <th scope="col" className="px-4 py-3">เริ่มต้นตั้งแต่วันที่</th> */}
                                            <th scope="col" className="px-4 py-3">ผู้รับผิดชอบ</th>
                                            <th scope="col" className="px-4 py-3">คะแนน</th>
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
                                                                onChange={(e) => {
                                                                    handleUpdateConfig(config.id, 'frequency', e.target.value)

                                                                    const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == e.target.value)?.num_days;

                                                                    const filterAlert = dataAlert.filter((item) => {
                                                                        if (item.alert_num_days < frequencyNumDays) {
                                                                            return {
                                                                                value: item.alert_id,
                                                                                label: item.alert_name
                                                                            }
                                                                        }
                                                                    });

                                                                    const optionsAlerts = filterAlert.map((item) => {
                                                                        return {
                                                                            value: item.alert_id,
                                                                            label: item.alert_name
                                                                        }
                                                                    });
                                                                    setChecksheetConfigs((prev) => {
                                                                        return prev.map((item) => {
                                                                            if (item.id == config.id) {
                                                                                return {
                                                                                    ...item,
                                                                                    optionsAlert: optionsAlerts,
                                                                                }
                                                                            }
                                                                            return item;
                                                                        })
                                                                    })
                                                                }}
                                                                className={`w-full px-2 py-1 border rounded text-sm dark:bg-gray-700 dark:text-white ${hasError
                                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                                    : 'border-gray-300 dark:border-gray-600'
                                                                    }`}
                                                            >
                                                                <option key={`empty`} value={``}>{`ไม่ระบุ`}</option>
                                                                {selectOptionsFrequency.map(opt => (
                                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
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
                                                                {config.optionsAlert.map(opt => (
                                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    </td>
                                                    {/* <td>
                                                        <div>
                                                            <div className="relative">
                                                                <input
                                                                    type="text"
                                                                    value={config.start_date || ''}
                                                                    readOnly
                                                                    onClick={() => setCalendarOpen(true)}
                                                                    placeholder="วัน/เดือน/ปี"
                                                                    className="w-full px-3 py-2 border border-gray-300 !bg-white rounded-lg cursor-pointer bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                                />
                                                                <div
                                                                    className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                                    onClick={() => setCalendarOpen(true)}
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
                                                    </td> */}
                                                    <td className="px-4 py-3 align-top">
                                                        <SelectAntd
                                                            value={config.assignee || undefined}
                                                            onChange={(value: string) => handleUpdateConfig(config.id, 'assignee', value)}
                                                            placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                                            className="w-full"
                                                            showSearch
                                                            loading={isLoadingAssignees}
                                                            disabled={isLoadingAssignees}
                                                            getPopupContainer={(trigger) => {
                                                                // Find the modal container
                                                                const modal = trigger.closest('[class*="fixed"]');
                                                                return modal || document.body;
                                                            }}
                                                            dropdownStyle={{ zIndex: 1070 }}
                                                            filterOption={(input, option) =>
                                                                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                                            }
                                                            options={assignees.map(assignee => ({
                                                                value: assignee.running_no,
                                                                label: assignee.name
                                                            }))}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3 align-top">
                                                        <div className={hasError ? 'min-h-[60px]' : ''}>
                                                            <select
                                                                value={config.pmScore}
                                                                onChange={(e) => handleUpdateConfig(config.id, 'pmScore', e.target.value)}
                                                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            >
                                                                <option value="">ไม่ระบุ</option>
                                                                {selectOptionsPMScore.map(opt => (
                                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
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
                            <div className="grid grid-cols-3 gap-4">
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
                                        {
                                            selectOptionsAlertFormEdit.map(opt => {
                                                return (
                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                )
                                            })
                                        }
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        คะแนน
                                    </label>
                                    <select
                                        value={editFormData.pm_score}
                                        onChange={(e) => setEditFormData(prev => ({ ...prev, pm_score: e.target.value }))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    >
                                        {selectOptionsPMScore.map(opt => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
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
                                        {selectOptionsFrequency.map(opt => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Assignee Dropdown */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        ผู้รับผิดชอบ
                                    </label>
                                    <SelectAntd
                                        value={editFormData.assignee || undefined}
                                        onChange={(value: string) => setEditFormData(prev => ({ ...prev, assignee: value }))}
                                        placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                        className="w-full"
                                        size="large"
                                        showSearch
                                        loading={isLoadingAssignees}
                                        disabled={isLoadingAssignees}
                                        getPopupContainer={(trigger) => {
                                            const modal = trigger.closest('[class*="fixed"]');
                                            return modal || document.body;
                                        }}
                                        filterOption={(input, option) =>
                                            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                        }
                                        options={assignees.map(assignee => ({
                                            value: assignee.running_no,
                                            label: assignee.name
                                        }))}
                                    />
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
                    >
                        {/* Calendar */}
                        <div
                            ref={calendarRef}
                            className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                            style={{ position: 'fixed', minWidth: '280px' }}
                        >
                            <DatePickerCalendar
                                onSelect={handleDateSelect}
                                minDate={dayjs()}
                            />
                        </div>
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
                    >
                        {/* Calendar */}
                        <div
                            ref={editModalCalendarRef}
                            className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                            style={{ position: 'fixed', minWidth: '280px' }}
                        >
                            <DatePickerCalendar
                                onSelect={handleEditModalDateSelect}
                                minDate={dayjs()}
                            />
                        </div>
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
                    >
                        {/* Calendar */}
                        <div
                            ref={individualCalendarRef}
                            className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                            style={{ position: 'fixed', minWidth: '280px' }}
                        >
                            <DatePickerCalendar
                                onSelect={handleIndividualDateSelect}
                                minDate={dayjs()}
                            />
                        </div>
                    </div>
                </>,
                document.body
            )}

            {/* Unbound Form Calendar Popup - Using Portal to render at body level */}
            {unboundCalendarOpen && typeof document !== 'undefined' && createPortal(
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setUnboundCalendarOpen(false)}
                    >
                        {/* Calendar */}
                        <div
                            ref={unboundCalendarRef}
                            className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                            style={{ position: 'fixed', minWidth: '280px' }}
                        >
                            <DatePickerCalendar
                                onSelect={handleUnboundDateSelect}
                                minDate={dayjs()}
                            />
                        </div>
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect, minDate }: { onSelect: (date: dayjs.Dayjs) => void; minDate?: dayjs.Dayjs }) {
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

            // Check if date is before minDate
            const isDisabled = minDate && date.isBefore(minDate, 'day');

            calendarDays.push(
                <div
                    key={`day-${day}`}
                    className={`
                        flex items-center justify-center h-8 w-8 rounded-full
                        ${isDisabled
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'cursor-pointer'
                        }
                        ${isToday && !isDisabled
                            ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300'
                            : ''
                        }
                        ${isSelected && !isDisabled
                            ? 'bg-blue-500 text-white'
                            : !isDisabled ? 'hover:bg-gray-100 dark:hover:bg-gray-700' : ''
                        }
                    `}
                    onClick={() => {
                        if (!isDisabled) {
                            setSelectedDate(date);
                            onSelect(date);
                        }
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
// function DatePickerCalendar({ onSelect }: { onSelect: (date: dayjs.Dayjs) => void }) {
//     const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(dayjs());
//     const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(null);

//     // Ensure Thai locale is applied
//     dayjs.locale('th');

//     // Generate calendar days
//     const generateCalendarDays = () => {
//         const startOfMonth = currentMonth.startOf('month');
//         const endOfMonth = currentMonth.endOf('month');
//         const startDay = startOfMonth.day(); // Day of week (0-6)
//         const daysInMonth = endOfMonth.date();

//         const calendarDays = [];

//         // Add empty cells for days before the first day of month
//         for (let i = 0; i < startDay; i++) {
//             calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
//         }

//         // Add cells for each day in the month
//         for (let day = 1; day <= daysInMonth; day++) {
//             const date = currentMonth.date(day);
//             const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
//             const isSelected =
//                 selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');

//             calendarDays.push(
//                 <div
//                     key={`day-${day}`}
//                     className={`
//                         flex items-center justify-center h-8 w-8 rounded-full cursor-pointer
//                         ${isToday ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''}
//                         ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}
//                     `}
//                     onClick={() => {
//                         setSelectedDate(date);
//                         onSelect(date);
//                     }}
//                 >
//                     {day}
//                 </div>,
//             );
//         }

//         return calendarDays;
//     };

//     // Previous month
//     const prevMonth = () => {
//         setCurrentMonth(currentMonth.subtract(1, 'month'));
//     };

//     // Next month
//     const nextMonth = () => {
//         setCurrentMonth(currentMonth.add(1, 'month'));
//     };

//     // Thai month names manually defined
//     const thMonths = [
//         'มกราคม',
//         'กุมภาพันธ์',
//         'มีนาคม',
//         'เมษายน',
//         'พฤษภาคม',
//         'มิถุนายน',
//         'กรกฎาคม',
//         'สิงหาคม',
//         'กันยายน',
//         'ตุลาคม',
//         'พฤศจิกายน',
//         'ธันวาคม',
//     ];

//     // Day names
//     const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

//     return (
//         <div className="select-none">
//             <div className="flex justify-between items-center mb-4">
//                 <button
//                     data-calendar-nav="prev"
//                     onClick={(e) => {
//                         e.stopPropagation();
//                         e.preventDefault();
//                         prevMonth();
//                     }}
//                     className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
//                 >
//                     <svg
//                         xmlns="http://www.w3.org/2000/svg"
//                         width="16"
//                         height="16"
//                         fill="currentColor"
//                         viewBox="0 0 16 16"
//                     >
//                         <path
//                             fillRule="evenodd"
//                             d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
//                         />
//                     </svg>
//                 </button>

//                 <h3 className="text-lg font-medium">
//                     {/* Display month name and Buddhist year */}
//                     {thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}
//                 </h3>

//                 <button
//                     data-calendar-nav="next"
//                     onClick={(e) => {
//                         e.stopPropagation();
//                         e.preventDefault();
//                         nextMonth();
//                     }}
//                     className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
//                 >
//                     <svg
//                         xmlns="http://www.w3.org/2000/svg"
//                         width="16"
//                         height="16"
//                         fill="currentColor"
//                         viewBox="0 0 16 16"
//                     >
//                         <path
//                             fillRule="evenodd"
//                             d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
//                         />
//                     </svg>
//                 </button>
//             </div>

//             <div className="grid grid-cols-7 gap-1 mb-2">
//                 {dayNames.map((day, index) => (
//                     <div
//                         key={`dayname-${index}`}
//                         className="text-center text-xs text-gray-500 dark:text-gray-400"
//                     >
//                         {day}
//                     </div>
//                 ))}
//             </div>

//             <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>

//             <div className="mt-4 text-right">
//                 <button
//                     data-calendar-nav="today"
//                     onClick={(e) => {
//                         e.stopPropagation();
//                         e.preventDefault();
//                         const today = dayjs();
//                         setSelectedDate(today);
//                         onSelect(today);
//                     }}
//                     className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
//                 >
//                     วันนี้
//                 </button>
//             </div>
//         </div>
//     );
// }
// }