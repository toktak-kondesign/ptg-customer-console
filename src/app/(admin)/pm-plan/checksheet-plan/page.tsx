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
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import { useAuth } from "@/context/auth/AuthContext";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

import EquipmentScheduleTable from '@/components/ui/pm/EquipmentScheduleTable';
import PMPlanEditModal from '@/components/ui/pm/PMPlanEditModal';
import PMPlanCloseModal from '@/components/ui/pm/PMPlanCloseModal';
import AddChecksheetModal from '@/components/ui/pm/AddChecksheetModal';
import UnboundPMPlanForm from '@/components/ui/pm/UnboundPMPlanForm';
import PMPlanSearchForm from '@/components/ui/pm/PMPlanSearchForm';
import IndividualSetupForm from '@/components/ui/pm/IndividualSetupForm';
import GroupSetupForm from '@/components/ui/pm/GroupSetupForm';
import PMPlanTable from '@/components/ui/pm/PMPlanTable';
import PMPlanDetailsModal from '@/components/ui/pm/PMPlanDetailsModal';
import PMPlanSettingsModal from '@/components/ui/pm/PMPlanSettingsModal';
import ErrorModal from '@/components/ui/pm/ErrorModal';
import PMPlanDeleteChecksheetModal from '@/components/ui/pm/PMPlanDeleteChecksheetModal';
import {
    CheckSheetData,
    InspectionItem,
    SparePart,
    CheckSheetFormData,
    CheckSheetConfig,
    PMPlanData,
    EquipmentSchedule
} from '@/components/ui/pm/types';

export interface Option {
    text: string;
    id: string;
}

export default function PMPCheckSheetPage() {
    const router = useRouter();
    const { user } = useAuth();
    // State for active tab
    const [activeTab, setActiveTab] = useState<'checksheet' | 'pmplan'>('pmplan');

    // State for PM plan setup type
    const [pmPlanSetupType, setPmPlanSetupType] = useState<'group' | 'individual' | 'usage_period'>('group');

    // State for equipment category
    const [selectedEquipmentCategory, setSelectedEquipmentCategory] = useState<any>('');
    const [selectedEquipmentCategoryValue, setSelectedEquipmentCategoryValue] = useState<any>('');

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
        startDate: '',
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
                        startDate: item.start_plan_date || '-',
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
            }>(`/v1/select/userCompanyLoginByPartId?getAll=true`, 'GET');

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
                startDate: planToEdit.startDate,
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
            start_plan_date: editFormData.newStartDate,
            pm_score: parseInt(editFormData.pm_score),
            assignee: editFormData.assignee,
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

    const handleDeletePMCkPlan = async (ckByEquipments_id: string) => {
        const result = await Swal.fire({
            title: 'ยืนยันการลบแผน PM',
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
                const response: any = await callApi(`/v1/maintenance-plan/delete-plan-pm/${ckByEquipments_id}`, 'DELETE', { reason: deleteReason });
                if (response.status) {
                    Swal.fire({
                        title: 'ลบสำเร็จ!',
                        icon: 'success',
                        showConfirmButton: false,
                        timer: 1500
                    }).then(() => {
                        fetchCheckSheetPlan({ page: page, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
                    });
                } else {
                    Swal.fire({
                        title: 'ลบไม่สำเร็จ!',
                        icon: 'error',
                        showConfirmButton: false,
                        timer: 1500
                    });
                }
            } catch (error) {
                console.error('Error deleting checksheet:', error);
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: 'เกิดข้อผิดพลาดในการลบรายการ',
                    icon: 'error',
                    confirmButtonText: 'ตกลง',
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
        if (!individualFormData.selectedEquipment || individualFormData.selectedChecksheet.length === 0 || parseInt(individualFormData.selectedScore) === 0) {
            return true;
        }
        // Schedule fields are always required (always shown)
        if (!individualFormData.startDate || !individualFormData.frequency || !individualFormData.notification) {
            return true;
        }
        // If frequency is specify_weekday, weekdays must have at least one selected
        // if (individualFormData.frequency === 'specify_weekday' && individualFormData.weekdays.length === 0) {
        //     return true;
        // }
        return false;
    };

    // Validation function for individual form
    const isUnboundFormValid = () => {
        // Check required fields
        if (unboundFormData.selectedChecksheet.length === 0 || parseInt(unboundFormData.selectedScore) === 0) {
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
                startDate: ''
            }));

            setChecksheetConfigs(mockConfigs);
        }

        setShowSettingsModal(true);
    };

    // Handle save settings
    const handleSaveSettings = async () => {
        // Validate notification days < frequency days for each config
        console.log("checksheetConfigs ====> ", checksheetConfigs)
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
                    checksheetDates: {},
                    checksheetAssignees: {}
                });
            });
        }

        // สร้าง mock data สำหรับอุปกรณ์ 1 รายการ
        const mockEquipment = equipmentList


        // Initialize dates for each checksheet
        checksheetConfigs.forEach((config) => {
            mockEquipment.forEach((equipment) => {
                equipment.checksheetDates[config.id] = config.startDate;
                equipment.checksheetAssignees[config.id] = config.assignee;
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

    // Handle date select from calendar
    const handleDateSelect = (date: string, equipmentIndex: any, configId: string) => {
        // if (!activeCalendarCell) return;

        // const { equipmentIndex, configId } = activeCalendarCell;
        const updated = [...equipmentSchedules];
        console.log("updated => ", updated)

        const realIndex = updated.findIndex(item => item.equipment_id == equipmentIndex);

        if (realIndex !== -1) {
            updated[realIndex].checksheetDates[configId] = date;
        }

        setEquipmentSchedules(updated);
    };

    const handleAssigneeSelect = (value: string, equipmentIndex: any, configId: string) => {
        const updated = [...equipmentSchedules];

        const realIndex = updated.findIndex(item => item.equipment_id == equipmentIndex);

        if (realIndex !== -1) {
            updated[realIndex].checksheetAssignees[configId] = value;
        }

        setEquipmentSchedules(updated);
    };

    // Handle toggle weekday in edit form
    const handleToggleEditWeekday = (day: string) => {
        setEditFormData(prev => ({
            ...prev,
            weekdays: prev.weekdays.includes(day)
                ? prev.weekdays.filter(d => d !== day)
                : [...prev.weekdays, day]
        }));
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

        if (user?.group_level === 5) {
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
        const startPlanDate = individualFormData.startDate;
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
        let companyId = individualFormData?.selectedCompany;
        let partId = individualFormData?.selectedPart;
        let departmentId = individualFormData?.selectedDepartment;

        if (user?.group_level !== 5) {
            companyId = user?.company_id || "";
            partId = user?.part_id || "";
        }

        const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
            company_id: companyId,
            part_id: partId,
            department_id: departmentId || null,
            data: [dataReq],
        });

        if (response.status == 200) {
            Swal.fire({
                icon: 'success',
                title: 'บันทึกสำเร็จ!',
                text: 'สร้างเช็คชีท/สร้างแผน PM สำเร็จ',
            }).then(() => {
                fetchCheckSheetPlan({ page: 1, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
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

    // Handle submit unbound form
    const handleSubmitUnboundForm = async () => {
        if (unboundFormData.selectedChecksheet.length === 0) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกชื่อเช็คชีท' });
            return;
        }

        if (user?.group_level === 5) {
            if (!unboundFormData.selectedCompany) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกบริษัท' });
                return;
            }
            if (!unboundFormData.selectedPart) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกฝ่าย' });
                return;
            }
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

        const startPlanDate = unboundFormData.startDate || null;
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
        let companyId = unboundFormData.selectedCompany;
        let partId = unboundFormData.selectedPart;
        let departmentId = unboundFormData.selectedDepartment;

        if (user?.group_level !== 5) {
            companyId = user?.company_id || "";
            partId = user?.part_id || "";
        }

        try {
            const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
                company_id: companyId,
                part_id: partId,
                department_id: departmentId || null,
                data: [dataReq],
            });

            if (response.status == 200) {
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: 'สร้างแผน PM สำเร็จ',
                }).then(() => {
                    fetchCheckSheetPlan({ page: 1, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
                    setActiveTab('pmplan');
                    handleResetFormUnbound();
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
                const date = dayjs(value);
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
                            user?.group_level !== 5 ?
                                row.plan_status_id == 2 ?
                                    <TableActions
                                        id={row.id}
                                        onView={(id) => handleOpenPmPlan(row.ckByEquipments_id)}
                                    />
                                    :
                                    <TableActions
                                        id={row.id}
                                        onViewClose={(id) => handleClosePlan(row.ckByEquipments_id)}
                                        onEdit={(id) => handleEdit(row.ckByEquipments_id)}
                                    />
                                :
                                row.plan_status_id == 2 ?
                                    <TableActions
                                        id={row.id}
                                        onView={(id) => handleOpenPmPlan(row.ckByEquipments_id)}
                                        onDelete={() => handleDeletePMCkPlan(row.ckByEquipments_id)}
                                    />
                                    :
                                    <TableActions
                                        id={row.id}
                                        onViewClose={(id) => handleClosePlan(row.ckByEquipments_id)}
                                        onEdit={(id) => handleEdit(row.ckByEquipments_id)}
                                        onDelete={() => handleDeletePMCkPlan(row.ckByEquipments_id)}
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

        if (user?.group_level !== 5) {
            fetchSelectDepartment(user?.part_id || "");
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
        if (user?.group_level === 5) {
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
        }

        let dataReq = equipmentSchedules.map((item: any) => {
            const equipTypeSelected = dataEquipType.find((type) => type.id === item.equip_type_id);

            let dataCheckSheetConfig = checksheetConfigs.map((config) => {
                const startPlanDate = item.checksheetDates[config.id]
                const assinee = item.checksheetAssignees[config.id]
                const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == config.frequency);
                const alertSelected = dataAlert.find((alert) => alert.alert_id == config.notification);

                return {
                    checksheet_id: config?.id,
                    frequency_id: frequencySelected?.frequency_id,
                    frequency_num_days: frequencySelected?.num_days,
                    alert_id: alertSelected?.alert_id,
                    alert_num_days: alertSelected?.alert_num_days,
                    start_plan_date: startPlanDate,
                    pm_score: config.pmScore * 1,
                    assignee: assinee,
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
        let companyId = selectedCompany;
        let partId = selectedPart;
        let departmentId = selectedDepartment;

        if (user?.group_level != 5) {
            companyId = user?.company_id || "";
            partId = user?.part_id || "";
        }

        // popup loading for wait api response
        Swal.fire({
            title: 'กำลังบันทึก...',
            text: 'กรุณารอสักครู่',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            },
        });

        const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
            company_id: companyId,
            part_id: partId,
            department_id: departmentId,
            data: dataReq,
        });

        Swal.close();

        if (response.status == 200) {
            Swal.fire({
                icon: 'success',
                title: 'บันทึกสำเร็จ!',
                text: 'สร้างเช็คชีท/สร้างแผน PM สำเร็จ',
            }).then(() => {
                setShowScheduleTable(false)
                setChecksheetConfigs([])
                setSelectedEquipmentCategory('')
                setSelectedChecksheets([])
                fetchCheckSheetPlan({ page: 1, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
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

    const handleResetFormUnbound = () => {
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
    }

    const handleDeleteSchedule = (equipmentId: string | undefined) => {
        setEquipmentSchedules(prev => prev.filter(item => item.equipment_id !== equipmentId));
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
                            {!showScheduleTable && (
                                <GroupSetupForm
                                    selectOptionsEquipType={selectOptionsEquipType}
                                    selectedEquipmentCategoryValue={selectedEquipmentCategoryValue}
                                    setSelectedEquipmentCategoryValue={setSelectedEquipmentCategoryValue}
                                    setSelectedEquipmentCategory={setSelectedEquipmentCategory}
                                    setChecksheetConfigs={setChecksheetConfigs}
                                    selectOptionsCheckSheet={selectOptionsCheckSheet}
                                    selectedChecksheets={selectedChecksheets}
                                    setSelectedChecksheets={setSelectedChecksheets}
                                    handleOpenSettings={handleOpenSettings}
                                />
                            )}

                            {showScheduleTable && (
                                <EquipmentScheduleTable
                                    equipmentSchedules={equipmentSchedules}
                                    keywordSearchPlanPm={keywordSearchPlanPm}
                                    setKeywordSearchPlanPm={setKeywordSearchPlanPm}
                                    checksheetConfigs={checksheetConfigs}
                                    dataFrequency={dataFrequency}
                                    dataAlert={dataAlert}
                                    handleDateSelect={handleDateSelect}
                                    handleAssigneeSelect={handleAssigneeSelect}
                                    handleDeleteSchedule={handleDeleteSchedule}
                                    assignees={assignees}
                                    isLoadingAssignees={isLoadingAssignees}
                                    user={user}
                                    selectOptionsCompany={selectOptionsCompany}
                                    selectOptionsPart={selectOptionsPart}
                                    selectOptionsDepartment={selectOptionsDepartment}
                                    selectedCompany={selectedCompany}
                                    selectedPart={selectedPart}
                                    selectedDepartment={selectedDepartment}
                                    setSelectedCompany={setSelectedCompany}
                                    setSelectedPart={setSelectedPart}
                                    setSelectedDepartment={setSelectedDepartment}
                                />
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
                        <IndividualSetupForm
                            individualFormData={individualFormData}
                            setIndividualFormData={setIndividualFormData}
                            selectOptionsEquiptments={selectOptionsEquiptments}
                            selectOptionsCheckSheet={selectOptionsCheckSheet}
                            selectOptionsFrequency={selectOptionsFrequency}
                            selectOptionsAlertFormIndividual={selectOptionsAlertFormIndividual}
                            selectOptionsPMScore={selectOptionsPMScore}
                            isLoadingAssignees={isLoadingAssignees}
                            assignees={assignees}
                            user={user}
                            selectOptionsCompany={selectOptionsCompany}
                            selectOptionsPart={selectOptionsPart}
                            selectOptionsDepartment={selectOptionsDepartment}
                            setSelectedCompany={setSelectedCompany}
                            setSelectedPart={setSelectedPart}
                            handleToggleIndividualWeekday={handleToggleIndividualWeekday}
                            handleSubmitIndividualForm={handleSubmitIndividualForm}
                            isIndividualFormValid={isIndividualFormValid}
                            disabledBtnSaveIndividual={disabledBtnSaveIndividual}
                        />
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

                    {showSearchForm && (
                        <PMPlanSearchForm
                            searchFormData={searchFormData}
                            setSearchFormData={setSearchFormData}
                            selectOptionsEquipType={selectOptionsEquipType}
                            selectOptionsEquipmentsSearch={selectOptionsEquipmentsSearch}
                            selectOptionsCheckSheet={selectOptionsCheckSheet}
                            handleSearchEquipType={handleSearchEquipType}
                            handleSubmitSearch={handleSubmitSearch}
                            handleResetFormSearch={handleResetFormSearch}
                        />
                    )}

                    <PMPlanTable
                        pmPlanColumns={pmPlanColumns}
                        pmPlanList={pmPlanList}
                        isLoadingChecksheets={isLoadingChecksheets}
                        fetchCheckSheetPlan={fetchCheckSheetPlan}
                        totalCheckSheetPlanList={totalCheckSheetPlanList}
                    />
                </div>
            ) : (
                <UnboundPMPlanForm
                    unboundFormData={unboundFormData}
                    setUnboundFormData={setUnboundFormData}
                    selectOptionsCheckSheet={selectOptionsCheckSheet}
                    selectOptionsFrequency={selectOptionsFrequency}
                    selectOptionsAlertFormIndividual={selectOptionsAlertFormIndividual}
                    selectOptionsPMScore={selectOptionsPMScore}
                    isLoadingAssignees={isLoadingAssignees}
                    assignees={assignees}
                    user={user}
                    selectOptionsCompany={selectOptionsCompany}
                    selectOptionsPart={selectOptionsPart}
                    selectOptionsDepartment={selectOptionsDepartment}
                    setSelectedCompany={setSelectedCompany}
                    setSelectedPart={setSelectedPart}
                    handleResetFormUnbound={handleResetFormUnbound}
                    handleSubmitUnboundForm={handleSubmitUnboundForm}
                    isUnboundFormValid={isUnboundFormValid}
                    disabledBtnSaveUnbound={disabledBtnSaveUnbound}
                />
            )}

            <AddChecksheetModal
                show={showModal}
                onClose={handleModalClose}
                editingChecksheetId={editingChecksheetId}
                formData={formData}
                setFormData={setFormData}
                handleSubmit={handleSubmit}
                inspectionImagePreview={inspectionImagePreview}
                handleInspectionImageChange={handleInspectionImageChange}
                removeInspectionImage={removeInspectionImage}
                addInspectionItem={addInspectionItem}
                updateInspectionItem={updateInspectionItem}
                removeInspectionItem={removeInspectionItem}
                handleInspectionItemPhotoChange={handleInspectionItemPhotoChange}
                removeInspectionItemPhoto={removeInspectionItemPhoto}
                addSparePart={addSparePart}
                updateSparePart={updateSparePart}
                removeSparePart={removeSparePart}
                isMainFormValid={isMainFormValid}
            />

            <PMPlanDetailsModal
                show={showDetailsModal}
                onClose={() => setShowDetailsModal(false)}
                selectedCheckSheet={selectedCheckSheet}
            />

            <PMPlanSettingsModal
                show={showSettingsModal}
                onClose={() => setShowSettingsModal(false)}
                checksheetConfigs={checksheetConfigs}
                handleUpdateConfig={handleUpdateConfig}
                handleDeleteConfig={handleDeleteConfig}
                handleSaveSettings={handleSaveSettings}
                hasValidationError={hasValidationError}
                dataFrequency={dataFrequency}
                dataAlert={dataAlert}
                selectOptionsFrequency={selectOptionsFrequency}
                selectOptionsPMScore={selectOptionsPMScore}
                assignees={assignees}
                isLoadingAssignees={isLoadingAssignees}
                setChecksheetConfigs={setChecksheetConfigs}
            />

            <ErrorModal
                show={showErrorModal}
                onClose={() => setShowErrorModal(false)}
                errorMessage={errorMessage}
            />

            <PMPlanCloseModal
                show={showClosePlanModal}
                onClose={() => setShowClosePlanModal(false)}
                reason={closePlanReason}
                setReason={setClosePlanReason}
                onConfirm={handleConfirmClosePlan}
            />

            <PMPlanDeleteChecksheetModal
                show={showDeleteChecksheetModal}
                onClose={() => {
                    setShowDeleteChecksheetModal(false);
                    setDeletingChecksheetId(null);
                    setDeleteReason('');
                }}
                reason={deleteReason}
                setReason={setDeleteReason}
                onConfirm={handleConfirmDeleteChecksheet}
            />

            <PMPlanEditModal
                show={showEditModal}
                onClose={() => setShowEditModal(false)}
                editingPlan={editingPlan}
                editFormData={editFormData}
                setEditFormData={setEditFormData}
                handleSaveEdit={handleSaveEdit}
                selectOptionsAlertFormEdit={selectOptionsAlertFormEdit}
                selectOptionsPMScore={selectOptionsPMScore}
                selectOptionsFrequency={selectOptionsFrequency}
                assignees={assignees}
                isLoadingAssignees={isLoadingAssignees}
                handleToggleEditWeekday={handleToggleEditWeekday}
            />
        </div>
    );
}

