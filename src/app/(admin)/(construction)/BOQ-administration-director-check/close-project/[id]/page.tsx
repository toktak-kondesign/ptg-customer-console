'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { MultiValue, ActionMeta } from 'react-select';
import { AsyncPaginate, type LoadOptions } from 'react-select-async-paginate';

// Dynamic import react-select with SSR disabled to fix hydration mismatch
const Select = dynamic(() => import('react-select'), {
    ssr: false,
    loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2Api';
import { EstimatedExpenseTable } from '@/components/construction/EstimatedExpenseTable';

import Radio from '@/components/form/input/Radio';
import Star from '@/components/ui/badges/StarDisplay';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import Checkbox from '@/components/form/input/Checkbox';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faRotate, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import TextArea from 'antd/es/input/TextArea';
import { getServiceStatusByRunningNo, REPAIR_TYPE_PJ } from '@/components/pj/constant';
import { formatThaiDateWithAbbreviation, formatThaiDateWithFullMonth } from '@/utils/dateTimeFormatUtils';
import AsyncSelect from 'react-select/async';
import { SingleValue } from 'react-select';
import { v4 as uuidv4 } from 'uuid';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface EmployeeInfo {
    name: string;
    create_by_name: string;
    employeeId: string;
    position: string;
    positions: string | null;
    department: string;
    section: string;
    division: string;
    company: string;
    departmentGroup: string;
    department_name: string;
    company_name: string;
    company_id: string;
    part_id: string;
    part_name: string;
    department_id: string;
    serviceStatus_id: number;
    repair_type_id: string;
    project_id: string | null;
    bill_company_id: string | null;
    estimate_start_date: string | null;
    estimate_end_date: string | null;
    estimate_days?: number | null;
    actual_start_date: string | null;
    actual_end_date: string | null;
    actual_days?: number | null;
    estimated_cost: number;
    actual_cost: number;
    step_done: number;
    user_prefix_name: string;
    user_firstName_th: string;
    user_lastName_th: string;
    empCode: string;
    ticket_no: string;
    assessment_star: string | number | null;
    assessment_remark: string | null;
}

interface EquipmentData {
    registrationNumber: string;
    engineNumber: string;
    equipmentType: string;
    phoneNumber: string;
    brand: string;
    model: string;
    employeeId: string;
    name: string;
}

export interface ReactSelectOption {
    value: string;
    label: string;
    option?: EquipmentOption;
    is_flagtype?: string | null;
}

export interface EquipmentOption {
    Id: number;
    ref_company: string;
    EquipID: string;
    InActive: number;
    Description: string;
    StatusID: string;
    SerialNum: string;
    Brand: string;
    Model: string;
    equipType_code: string;
    Comments: any;
    xBrand_c: string;
    xFuelType_c: any;
    xFuelType2_c: any;
    xGasTank_c: any;
    xgpS_c: any;
    xHorsepower_c: any;
    xrfiD_c: any;
    xTow_c: any;
    xTrafficCone_c: any;
    xVehicleID_c: string;
    xWheel_c: number;
    xWorkType_c: any;
    xHead_c: any;
    xTrail_c: number;
    xCarTail_c: any;
    xTypeAcc_c: any;
    xGasType_c: any;
    xIsCrane_c: number;
    create_by: any;
    create_date: any;
    update_by: any;
    update_date: any;
    xColor_c: any;
    company_id: string;
    Equipments_id: string;
    empCode: any;
    repair_type_id: string;
    xVehicleIDNGV_c: any;
    XEquipTD_c: any;
    equipType_name: string;
    empPhone: string;
    empName: string;
}

export interface Equipment {
    id: string;
    text: string;
    option: EquipmentOption;
    /** react-select compatibility fields */
    value?: string;
    label?: string;
}

export interface Option {
    id: string;
    text: string;
}
interface Problem {
    id: number;
    equipment: EquipmentData | null;
    description: string;
    additionalDetails: string;
    type: string;
}

interface UnderTakerOption {
    value: string;
    label: string;
    running_no: number;
}

interface SupplierOption {
    value: string;
    label: string;
    running_no: number;
}

interface User {
    running_no: number;
    user_id: string;
    prefix_name: string;
    firstName_th: string;
    lastName_th: string;
    company_id: string;
    company_name: string;
}

interface SelectOption {
    value: string;
    label: string;
}

interface CompanyApiResponseItem {
    id: string;
    text: string;
}

// Interface สำหรับ Grandchild Item (รายการย่อยระดับที่ 3 - ไม่มี children)
interface GrandchildItem {
    id: string;
    name: string;
    partNo: string;
    quantity: number;
    unit: string;
    pricePerUnit: number;
    total: number;
    laborPricePerUnit: number;
    laborTotal: number;
    sumAllTotal: number;
    description: string;
    isOther?: boolean;
    purchaseCompanyCode?: string;
}

// Interface สำหรับ Child Item (รายการย่อยระดับที่ 2)
interface ChildItem {
    id: string;
    itemNo: number | string;
    // อ้างอิง cate_id จาก API (Level 2) ถ้ามี
    cateId?: number;
    name: string;
    quantity: number;
    unit: string;
    pricePerUnit: number;
    total: number;
    materialPricePerUnit: number;
    materialTotal: number;
    laborPricePerUnit: number;
    laborTotal: number;
    laborExternalPricePerUnit: number;
    laborExternalTotal: number;
    otherPricePerUnit: number;
    otherTotal: number;
    sumAllTotal: number;
    description: string;
    children: GrandchildItem[];
}

// Interface สำหรับ Parent Item (รายการหลักระดับที่ 1)
interface ParentItem {
    id: string;
    itemNo: number | string;
    // อ้างอิง mainCate_id จาก API (Level 1) ถ้ามี
    mainCateId?: number;
    name: string;
    quantity: number;
    unit: string;
    pricePerUnit: number;
    total: number;
    materialPricePerUnit: number;
    materialTotal: number;
    laborPricePerUnit: number;
    laborTotal: number;
    laborExternalPricePerUnit: number;
    laborExternalTotal: number;
    otherPricePerUnit: number;
    otherTotal: number;
    sumAllTotal: number;
    totalPrice: number;
    description: string;
    children: ChildItem[];
    isEditing?: boolean;
}

interface TicketLogItem {
    running_no: number;
    serviceReqLog_id: string;
    serviceReq_id: string;
    log_date: string;
    log_by: number;
    log_by_name: string;
    log_title: string;
    log_description: string;
}

interface SyncPoProduct {
    partNum: string | number;
    partDescription: string;
    orderQty: number;
    pricePerUnit: number;
    unit: string;
    amount: number;
    vat: number;
    remark: string;
    poRef?: string;
    poStatus?: string;
    // สำหรับกรณีที่ API ส่งกลับมาพร้อมการผูกหมวด (ช่วยจัดกลุ่ม Level 2/3 ให้ตรง)
    cateL1_id?: number;
    cate_id?: number;
    uuid?: string;
}

interface SyncPoL3Item {
    list_id: number;
    cate_id: number;
    list_name: string;
    quantity: number;
    units: string;
    material_price_per_unit: number;
    material_price_total: number;
    labor_price_per_unit: number;
    labor_price_total: number;
    total_all: number;
    ref_productCode?: string | null;
    ref_productDescription?: string | null;
    supplierId?: string;
    supplierName?: string;
}

interface SyncPoL2Item {
    cate_id: number;
    cateL1_id: number;
    cate_name: string;
    mainCate_no: string;
    quantityL2: number;
    unitL2: string;
    l3_items?: SyncPoL3Item[];
    products?: SyncPoProduct[];
    total_quantity: number;
    total_amount: number;
}

interface SyncPoL1Item {
    cateL1_id: number;
    mainCate_id: number;
    mainCateL1_no: string;
    cateL1_name: string;
    l2_items?: SyncPoL2Item[];
    products?: SyncPoProduct[];
    total_quantity: number;
    total_amount: number;
}

interface SyncPoCategory {
    mainCate_name: string;
    mainCate_id: number;
    total_quantity: number;
    total_amount: number;
    products?: SyncPoProduct[];
    l1_items?: SyncPoL1Item[];
}

interface SyncPoResponse {
    success?: boolean;
    data?: {
        message?: string;
        data?: SyncPoCategory[];
    };
    status_code?: number;
}
interface TicketDetails extends SearchResultItem {
    reqLog: TicketLogItem[];
}
interface SearchResultItem {
    serviceReq_id: string;
    ticket_no: string;
    type_name: string | null;
    equipInfo: string | null;
}

interface RepairRequestDetailResponse {
    serviceReq_id: string;
    running_no: number;
    ticket_no: string;
    serviceReq_date: string;
    create_date: string;
    create_by: number;
    create_by_name: string;
    empCode: string;
    positions: string | null;
    company_id: string;
    part_id: string;
    department_id: string;
    estimate_days?: number | null;
    serviceStatus_id: number;
    repair_type_id: string;
    project_id: string | null;
    bill_company_id: string | null;
    bill_company_name: string | null;
    projectStatus_id?: number | null;
    estimate_start_date: string | null;
    estimate_end_date: string | null;
    actual_start_date: string | null;
    actual_end_date: string | null;
    actual_days?: number | null;
    estimated_cost: number;
    actual_cost: number;
    step_done: number;
    user_prefix_name: string;
    user_firstName_th: string;
    user_lastName_th: string;
    department_name: string;
    part_name: string;
    action_name: string;
    approve_date_step2: string | null;
    approve_by_step2: string | null;
    approve_by_name_step2: string | null;
    part_name_step2: string | null;
    approve_remark_step2: string | null;
    approve_date_step3: string | null;
    approve_by_step3: string | null;
    approve_by_name_step3: string | null;
    part_name_step3: string | null;
    approve_remark_step3: string | null;
    approve_date_step5: string | null;
    approve_by_step5: string | null;
    approve_by_name_step5: string | null;
    part_name_step5: string | null;
    approve_remark_step5: string | null;
    approve_date_step6: string | null;
    approve_by_step6: string | null;
    approve_by_name_step6: string | null;
    part_name_step6: string | null;
    approve_remark_step6: string | null;
    get_job_date: string | null;
    engineer: string | null;
    part_name_engineer: string | null;
    engineer_name: string | null;
    foreman?: number | null;
    serviceReqLog?: TicketLogItem[];
    PJ_serviceReq_doc?: Array<{
        id: number;
        serviceReq_id: string;
        docType_id: number;
        file_name: string;
        file_url: string;
        description?: string;
    }>;
    serviceReqList: Array<{
        running_no: number;
        serviceReqList_id: string;
        EquipID: string;
        EquipDescription: string;
        xVehicleID_c: string;
        EquipEmpCode: string | null;
        repair_list_id: string;
        problem_detail: string;
        create_date: string;
        create_by: number;
        update_date: string | null;
        update_by: number | null;
        repair_type_id: string;
        serviceReq_id: string;
        fileData: Array<{
            file_id: number;
            serviceReqList_id: string;
            file_name: string;
            create_date: string | null;
            create_by: number | null;
            update_date: string | null;
            update_by: number | null;
            file_type: string;
            file_size: number | null;
            // URL ของไฟล์จาก API (เช่น https://.../uploads/...)
            linkFile?: string | null;
        }>;
    }>;
}


export default function BuildingNConstructionFormPage() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const id = params?.id as string;
    const mode = searchParams?.get('mode');
    const isEditMode = id !== 'new';
    const isViewMode = mode === 'view';
    const { user } = useAuth();

    // Fix hydration error - only render select components on client
    const [isMounted, setIsMounted] = useState(false);
    const [usePTGWorkers, setUsePTGWorkers] = useState<boolean>(true);
    const [useContractor, setUseContractor] = useState<boolean>(false);
    const [checked, setChecked] = useState<number>(0);
    const [options, setOptions] = useState<UnderTakerOption[]>([]);
    const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
    const [selectedSuppliers, setSelectedSuppliers] = useState<SupplierOption[]>([]);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [acceptTermsEdit, setAcceptTermsEdit] = useState(false);
    const [editReason, setEditReason] = useState('');
    const editReasonRef = useRef<any>(null);
    const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({} as EmployeeInfo);


    const [repairItems, setRepairItems] = useState<Option[]>([]);
    const [repairOptions, setRepairOptions] = useState<Option[]>([]);
    const [selectedOptionRepairType, setSelectedOptionRepairType] =
        useState<SingleValue<ReactSelectOption>>(null);
    const [equipmentDetail, setEquipmentDetail] =
        useState<SingleValue<Equipment>>(null);
    const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
    const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');

    // Daily work state
    const [dailyWorkData, setDailyWorkData] = useState<Array<{
        id: number;
        name: string;
        wageRate: number;
        activities: number;
        normalStart: string;
        normalEnd: string;
        otStart: string;
        otEnd: string;
        totalWage: number;
        wagePerActivity: number;
    }>>([]);
    //   const [attachedFiles, setAttachedFiles] = useState<File[]>([]);

    const [selectedProject, setSelectedProject] = useState<string>('');

    // State สำหรับจัดการ Parent-Child Items
    const [projectItems, setProjectItems] = useState<ParentItem[]>([
        {
            id: 'parent-1',
            itemNo: '01',
            name: 'งานวิศวกรรมโครงสร้าง',
            quantity: 0,
            unit: '',
            pricePerUnit: 0,
            total: 0,
            materialPricePerUnit: 0,
            materialTotal: 0,
            laborPricePerUnit: 0,
            laborTotal: 0,
            laborExternalPricePerUnit: 0,
            laborExternalTotal: 0,
            otherPricePerUnit: 0,
            otherTotal: 0,
            sumAllTotal: 0,
            totalPrice: 0,
            description: '',
            children: [
                {
                    id: 'child-1-1',
                    itemNo: '01.02',
                    name: 'งานเสาเข็ม',
                    quantity: 0,
                    unit: '',
                    pricePerUnit: 0,
                    total: 0,
                    materialPricePerUnit: 0,
                    materialTotal: 0,
                    laborPricePerUnit: 0,
                    laborTotal: 0,
                    laborExternalPricePerUnit: 0,
                    laborExternalTotal: 0,
                    otherPricePerUnit: 0,
                    otherTotal: 0,
                    sumAllTotal: 0,
                    description: 'ใช้พนักงาน PTG',
                    children: [
                        {
                            id: 'child-1-1-1',
                            name: 'Pile 0.15x0.15',
                            partNo: 'xx-00001',
                            quantity: 604.80,
                            unit: 'm',
                            pricePerUnit: 200.00,
                            total: 120960.00,
                            laborPricePerUnit: 300.00,
                            laborTotal: 181440.00,
                            sumAllTotal: 302400.00,
                            description: '',
                        }
                    ]
                },
                {
                    id: 'child-1-2',
                    itemNo: '01.04',
                    name: 'งานคอนกรีตโครงสร้าง',
                    quantity: 0,
                    unit: '',
                    pricePerUnit: 0,
                    total: 0,
                    materialPricePerUnit: 0,
                    materialTotal: 0,
                    laborPricePerUnit: 0,
                    laborTotal: 0,
                    laborExternalPricePerUnit: 0,
                    laborExternalTotal: 0,
                    otherPricePerUnit: 0,
                    otherTotal: 0,
                    sumAllTotal: 0,
                    description: 'บริษัทผู้รับเหมา',
                    children: [
                        {
                            id: 'child-1-2-1',
                            name: 'Concrete ST.280 ksc.',
                            partNo: 'xx-00002',
                            quantity: 56.38,
                            unit: 'm3',
                            pricePerUnit: 1950.00,
                            total: 109946.85,
                            laborPricePerUnit: 550.00,
                            laborTotal: 31010.65,
                            sumAllTotal: 140957.50,
                            description: '',
                        },
                        {
                            id: 'child-1-2-2',
                            name: 'Lean Concrete',
                            partNo: 'xx-00003',
                            quantity: 9.02,
                            unit: 'm3',
                            pricePerUnit: 1760.00,
                            total: 15866.40,
                            laborPricePerUnit: 550.00,
                            laborTotal: 4958.25,
                            sumAllTotal: 20824.65,
                            description: '',
                        }
                    ]
                },
                {
                    id: 'child-1-3',
                    itemNo: '01.05',
                    name: 'งานเหล็กเสริมคอนกรีต',
                    quantity: 0,
                    unit: '',
                    pricePerUnit: 0,
                    total: 0,
                    materialPricePerUnit: 0,
                    materialTotal: 0,
                    laborPricePerUnit: 0,
                    laborTotal: 0,
                    laborExternalPricePerUnit: 0,
                    laborExternalTotal: 0,
                    otherPricePerUnit: 0,
                    otherTotal: 0,
                    sumAllTotal: 0,
                    description: 'ใช้พนักงาน PTG',
                    children: [
                        {
                            id: 'child-1-3-1',
                            name: 'DB 12mm(0.888 kg/m)',
                            partNo: 'xx-20001',
                            quantity: 0.50,
                            unit: 'm3',
                            pricePerUnit: 0,
                            total: 0,
                            laborPricePerUnit: 0,
                            laborTotal: 0,
                            sumAllTotal: 0,
                            description: '',
                        },
                    ]
                },
            ],

        },
        {
            id: 'parent-2',
            itemNo: '09',
            name: 'ค่าใช้จ่ายอื่นๆ',
            quantity: 0,
            unit: '',
            pricePerUnit: 0,
            total: 0,
            materialPricePerUnit: 0,
            materialTotal: 0,
            laborPricePerUnit: 0,
            laborTotal: 0,
            laborExternalPricePerUnit: 0,
            laborExternalTotal: 0,
            otherPricePerUnit: 0,
            otherTotal: 0,
            sumAllTotal: 0,
            totalPrice: 0,
            description: '',
            children: [
                {
                    id: 'child-2-1',
                    itemNo: '09.01',
                    name: 'ค่าดำเนินการ',
                    quantity: 0,
                    unit: '',
                    pricePerUnit: 0,
                    total: 0,
                    materialPricePerUnit: 0,
                    materialTotal: 0,
                    laborPricePerUnit: 0,
                    laborTotal: 0,
                    laborExternalPricePerUnit: 0,
                    laborExternalTotal: 0,
                    otherPricePerUnit: 0,
                    otherTotal: 0,
                    sumAllTotal: 0,
                    description: 'ใช้พนักงาน PTG',
                    children: [
                        {
                            id: 'child-2-1-1',
                            name: 'PVC. WATER STOP 6"',
                            partNo: 'xx-00541',
                            quantity: 45.67,
                            unit: 'm',
                            pricePerUnit: 200.00,
                            total: 9133.00,
                            laborPricePerUnit: 50.00,
                            laborTotal: 2283.25,
                            sumAllTotal: 11416.25,
                            description: '',
                        }
                    ]
                },
            ],
        },
    ]);
    // State สำหรับ inline editing (สำหรับอนาคต)
    const [editingItemId, setEditingItemId] = useState<string | null>(null);
    const [editingChildId, setEditingChildId] = useState<string | null>(null);

    // State สำหรับจัดการ Tab
    const [activeExpenseTab, setActiveExpenseTab] = useState<'estimated' | 'actual'>('estimated');

    // ข้อมูล options สำหรับ ประเภทอาคาร
    const buildingTypeOptions = [
        { value: '1', label: 'รออนุมัติโครงการ' },
        { value: '2', label: 'อยู่ระหว่างดำเนินงาน' },
        { value: '3', label: 'ดำเนินการแล้วเสร็จ' },
        { value: '4', label: 'ยกเลิก' },
    ];


    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [repairRequestData, setRepairRequestData] = useState<RepairRequestDetailResponse | null>(null);
    const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
    const [syncPoData, setSyncPoData] = useState<SyncPoCategory[]>([]);


    const fetchRepairRequestData = async (serviceReqId: string) => {
        if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') {
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const url = `/v1/brc/management-list-by-servicereq_id/${serviceReqId}`;
            const response = await callApi<RepairRequestDetailResponse>(url, 'GET');

            if (response && response) {
                setRepairRequestData(response);

                // Update employee info with API data
                // Set company_id from bill_company_id for the บริษัท dropdown
                setEmployeeInfo({
                    ...(response as unknown as EmployeeInfo),
                    company_id: response.bill_company_id ?? response.company_id ?? '',
                });

                // Update formatted dates
                if (response.create_date) {
                    setFormattedRequestDate(response.create_date);
                }

                // Set default building type from projectStatus_id
                if (response.projectStatus_id) {
                    setBuildingType(response.projectStatus_id);
                }

                if (response.project_id) {
                    setSelectedProject(response.project_id);
                }

                // Populate Estimated Work Duration from API
                if (response.estimate_start_date) {
                    // Format expected: "DD/MM/YYYY HH:mm" (Buddhist Year)
                    const parts = response.estimate_start_date.split(' ');
                    if (parts.length > 0) {
                        const dateParts = parts[0].split('/');
                        if (dateParts.length === 3) {
                            const day = parseInt(dateParts[0]);
                            const month = parseInt(dateParts[1]);
                            const yearBE = parseInt(dateParts[2]);
                            const yearAD = yearBE - 543;
                            const d = dayjs(`${yearAD}-${month}-${day}`);
                            if (d.isValid()) {
                                setStartDateObj(d);
                                setStartDate(d.format('DD MMMM BBBB')); // BBBB is Buddhist year in Thai
                            }
                        }
                    }
                }

                if (response.estimate_end_date) {
                    // Format expected: "DD/MM/YYYY HH:mm" (Buddhist Year)
                    const parts = response.estimate_end_date.split(' ');
                    if (parts.length > 0) {
                        const dateParts = parts[0].split('/');
                        if (dateParts.length === 3) {
                            const day = parseInt(dateParts[0]);
                            const month = parseInt(dateParts[1]);
                            const yearBE = parseInt(dateParts[2]);
                            const yearAD = yearBE - 543;
                            const d = dayjs(`${yearAD}-${month}-${day}`);
                            if (d.isValid()) {
                                setEndDateObj(d);
                                setEndDate(d.format('DD MMMM BBBB')); // BBBB is Buddhist year in Thai
                            }
                        }
                    }
                }

                if (response.estimate_days) {
                    setWorkDays(response.estimate_days.toString());
                }

                handleSelectResult(response.ticket_no);
            }
        } catch (err: any) {
            console.error('Error fetching repair request data:', err);
            setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectResult = async (ticket_no: string) => {
        try {
            const data = await callApi<TicketDetails>(
                `${API_BASE_URL}/v1/brc/track-repair-status/view/${ticket_no}`,
                'GET',
            );
            setTicketDetails(data);
        } catch (err: any) {
            // showApiErrorAlert(err);
            setTicketDetails(null);
        }
    };


    // ==================== Functions สำหรับจัดการ Parent Items ====================

    // เพิ่ม Parent Item ใหม่
    const handleAddParentItem = async () => {
        const { value: formValues } = await Swal.fire({
            title: 'เพิ่มรายการหลัก',
            html: `
                <div style="text-align: left; padding: 0 10px;">
                    <div class="form-group">
                        <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                        <input id="parent-name" class="compact-input" placeholder="ระบุชื่อรายการ" />
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="parent-quantity" type="number" class="compact-input" placeholder="0" step="0.01" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">หน่วย</label>
                            <input id="parent-unit" class="compact-input" placeholder="เช่น ตร.ว, ตร.ม" />
                        </div>
                    </div>
                </div>
            `,
            width: '500px',
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'เพิ่มรายการ',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#3085d6',
            customClass: {
                popup: 'compact-modal',
                title: 'compact-title'
            },
            preConfirm: () => {
                const name = (document.getElementById('parent-name') as HTMLInputElement)?.value;
                const quantity = parseFloat((document.getElementById('parent-quantity') as HTMLInputElement)?.value || '0');
                const unit = (document.getElementById('parent-unit') as HTMLInputElement)?.value;

                if (!name) {
                    Swal.showValidationMessage('กรุณาระบุชื่อรายการ');
                    return false;
                }

                return { name, quantity, unit };
            },
        });

        if (formValues) {
            const newItemNo = projectItems.length + 1;
            const newParentItem: ParentItem = {
                id: `parent-${Date.now()}`,
                itemNo: newItemNo,
                name: formValues.name,
                quantity: formValues.quantity,
                unit: formValues.unit || '',
                pricePerUnit: 0,
                total: 0,
                materialPricePerUnit: 0,
                materialTotal: 0,
                laborPricePerUnit: 0,
                laborTotal: 0,
                laborExternalPricePerUnit: 0,
                laborExternalTotal: 0,
                otherPricePerUnit: 0,
                otherTotal: 0,
                sumAllTotal: 0,
                totalPrice: 0,
                description: '',
                children: [],
            };
            setProjectItems([...projectItems, newParentItem]);

            Swal.fire({
                title: 'เพิ่มรายการสำเร็จ!',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
            });
        }
    };

    // แก้ไข Parent Item
    // const handleUpdateParentItem = (itemId: string, field: keyof ParentItem, value: any) => {
    //     setProjectItems(prevItems =>
    //         prevItems.map(item => {
    //             if (item.id === itemId) {
    //                 const updatedItem = { ...item, [field]: value };
    //                 // คำนวณ totalPrice ใหม่ถ้าจำเป็น
    //                 if (field === 'quantity' || field === 'unit') {
    //                     updatedItem.totalPrice = calculateParentTotal(updatedItem);
    //                 }
    //                 return updatedItem;
    //             }
    //             return item;
    //         })
    //     );
    // };

    // ลบ Parent Item (พร้อม Children)
    const handleDeleteParentItem = (itemId: string) => {
        const item = projectItems.find(p => p.id === itemId);
        if (!item) return;

        Swal.fire({
            title: 'ยืนยันการลบ',
            html: `
                <p>คุณต้องการลบรายการ "<strong>${item.name}</strong>" หรือไม่?</p>
                ${item.children.length > 0 ? `<p class="text-red-600 mt-2">รายการนี้มีรายการย่อย ${item.children.length} รายการ<br/>ซึ่งจะถูกลบไปด้วย</p>` : ''}
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'ใช่, ลบเลย',
            cancelButtonText: 'ยกเลิก',
        }).then((result) => {
            if (result.isConfirmed) {
                setProjectItems(prevItems => prevItems.filter(p => p.id !== itemId));
                Swal.fire(
                    'ลบสำเร็จ!',
                    'รายการถูกลบเรียบร้อยแล้ว',
                    'success'
                );
            }
        });
    };

    // คำนวณยอดรวมของ Parent Item จาก Children
    const calculateParentTotal = (parentItem: ParentItem): number => {
        return parentItem.children.reduce((sum, child) => sum + child.total, 0);
    };

    // ==================== Functions สำหรับจัดการ Child Items ====================

    // เพิ่ม Child Item ใหม่
    const handleAddChildItem = async (parentId: string) => {
        const parent = projectItems.find(p => p.id === parentId);
        if (!parent) return;

        const { value: formValues } = await Swal.fire({
            title: `เพิ่มรายการย่อย - ${parent.name}`,
            html: `
                <div class="scroll-container" style="text-align: left;">
                    <div class="form-group">
                        <label class="form-label">ชื่อรายการย่อย <span style="color: #ef4444;">*</span></label>
                        <input id="child-name" class="compact-input" placeholder="ระบุชื่อรายการย่อย" />
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="child-quantity" type="number" class="compact-input" placeholder="0" step="0.01" value="0" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">หน่วย</label>
                            <input id="child-unit" class="compact-input" placeholder="เช่น ตร.ว, ตร.ม" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าวัสดุ</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-price" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าแรงผู้รับเหมาภายใน (PTG)</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-labor" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าแรงผู้รับเหมาภายนอก (Outsourcing)</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-equipment" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าจ้างเหมา (วัสดุ+ค่าแรง)</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-other" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>
                </div>
            `,
            width: '550px',
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'เพิ่มรายการ',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#3085d6',
            customClass: {
                popup: 'compact-modal'
            },
            preConfirm: () => {
                const name = (document.getElementById('child-name') as HTMLInputElement)?.value;
                const quantity = parseFloat((document.getElementById('child-quantity') as HTMLInputElement)?.value || '0');
                const unit = (document.getElementById('child-unit') as HTMLInputElement)?.value;
                const pricePerUnit = parseFloat((document.getElementById('child-price') as HTMLInputElement)?.value || '0');
                const laborPricePerUnit = parseFloat((document.getElementById('child-labor') as HTMLInputElement)?.value || '0');
                const equipmentPricePerUnit = parseFloat((document.getElementById('child-equipment') as HTMLInputElement)?.value || '0');
                const otherPricePerUnit = parseFloat((document.getElementById('child-other') as HTMLInputElement)?.value || '0');

                if (!name) {
                    Swal.showValidationMessage('กรุณาระบุชื่อรายการย่อย');
                    return false;
                }

                return {
                    name,
                    quantity,
                    unit,
                    pricePerUnit,
                    laborPricePerUnit,
                    equipmentPricePerUnit,
                    otherPricePerUnit,
                };
            },
        });

        if (formValues) {
            const materialTotal = formValues.quantity * formValues.pricePerUnit;
            const laborTotal = formValues.quantity * formValues.laborPricePerUnit;
            const laborExternalTotal = formValues.quantity * formValues.equipmentPricePerUnit;
            const otherTotal = formValues.quantity * formValues.otherPricePerUnit;
            const sumAllTotal = materialTotal + laborTotal + laborExternalTotal + otherTotal;

            const newChildItem: ChildItem = {
                id: `child-${Date.now()}`,
                itemNo: '',
                name: formValues.name,
                quantity: formValues.quantity,
                unit: formValues.unit || '',
                pricePerUnit: formValues.pricePerUnit,
                total: materialTotal,
                materialPricePerUnit: formValues.pricePerUnit,
                materialTotal: materialTotal,
                laborPricePerUnit: formValues.laborPricePerUnit,
                laborTotal: laborTotal,
                laborExternalPricePerUnit: formValues.equipmentPricePerUnit,
                laborExternalTotal: laborExternalTotal,
                otherPricePerUnit: formValues.otherPricePerUnit,
                otherTotal: otherTotal,
                sumAllTotal: sumAllTotal,
                description: '',
                children: [],
            };

            setProjectItems(prevItems =>
                prevItems.map(item => {
                    if (item.id === parentId) {
                        const updatedChildren = [...item.children, newChildItem];
                        const newTotalPrice = updatedChildren.reduce((sum, child) => sum + child.total, 0);
                        return {
                            ...item,
                            children: updatedChildren,
                            totalPrice: newTotalPrice,
                        };
                    }
                    return item;
                })
            );

            Swal.fire({
                title: 'เพิ่มรายการสำเร็จ!',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
            });
        }
    };

    // แก้ไข Child Item
    // const handleUpdateChildItem = (parentId: string, childId: string, field: keyof ChildItem, value: any) => {
    //     setProjectItems(prevItems =>
    //         prevItems.map(parent => {
    //             if (parent.id === parentId) {
    //                 const updatedChildren = parent.children.map(child => {
    //                     if (child.id === childId) {
    //                         const updatedChild = { ...child, [field]: value };
    //                         // คำนวณยอดรวมอัตโนมัติ
    //                         if (field === 'quantity' || field === 'pricePerUnit') {
    //                             updatedChild.total = updatedChild.quantity * updatedChild.pricePerUnit;
    //                         }
    //                         if (field === 'quantity' || field === 'materialPricePerUnit') {
    //                             updatedChild.materialTotal = updatedChild.quantity * updatedChild.materialPricePerUnit;
    //                         }
    //                         if (field === 'quantity' || field === 'laborPricePerUnit') {
    //                             updatedChild.laborTotal = updatedChild.quantity * updatedChild.laborPricePerUnit;
    //                         }
    //                         if (field === 'quantity' || field === 'laborExternalPricePerUnit') {
    //                             updatedChild.laborExternalTotal = updatedChild.quantity * updatedChild.laborExternalPricePerUnit;
    //                         }
    //                         if (field === 'quantity' || field === 'otherPricePerUnit') {
    //                             updatedChild.otherTotal = updatedChild.quantity * updatedChild.otherPricePerUnit;
    //                         }
    //                         return updatedChild;
    //                     }
    //                     return child;
    //                 });

    //                 // อัปเดต totalPrice ของ parent
    //                 const newTotalPrice = updatedChildren.reduce((sum, child) => sum + child.total, 0);

    //                 return {
    //                     ...parent,
    //                     children: updatedChildren,
    //                     totalPrice: newTotalPrice,
    //                 };
    //             }
    //             return parent;
    //         })
    //     );
    // };

    // ลบ Child Item
    const handleDeleteChildItem = (parentId: string, childId: string) => {
        const parent = projectItems.find(p => p.id === parentId);
        const child = parent?.children.find(c => c.id === childId);

        if (!child) return;

        Swal.fire({
            title: 'ยืนยันการลบ',
            html: `คุณต้องการลบรายการ "<strong>${child.name}</strong>" หรือไม่?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'ใช่, ลบเลย',
            cancelButtonText: 'ยกเลิก',
        }).then((result) => {
            if (result.isConfirmed) {
                setProjectItems(prevItems =>
                    prevItems.map(parent => {
                        if (parent.id === parentId) {
                            const updatedChildren = parent.children.filter(c => c.id !== childId);
                            const newTotalPrice = updatedChildren.reduce((sum, child) => sum + child.total, 0);
                            return {
                                ...parent,
                                children: updatedChildren,
                                totalPrice: newTotalPrice,
                            };
                        }
                        return parent;
                    })
                );
                Swal.fire(
                    'ลบสำเร็จ!',
                    'รายการถูกลบเรียบร้อยแล้ว',
                    'success'
                );
            }
        });
    };

    // แปลงข้อมูลจาก API /v1/read-excel/sum-all ให้มาเป็นโครงสร้าง Parent/Child/Grandchild สำหรับตาราง
    const mapBoqApiToProjectItems = (apiData: any[]): ParentItem[] => {
        if (!Array.isArray(apiData)) return [];

        return apiData.map((main: any) => {
            const childItems: ChildItem[] = (main?.children ?? []).map((cate: any) => {
                const grandChildren: GrandchildItem[] = (cate?.children ?? []).map((item: any) => {
                    const quantity = Number(item?.quantity ?? 0) || 0;
                    const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
                    const materialTotal =
                        Number(item?.material_price_total ?? 0) ||
                        quantity * materialPricePerUnit;
                    const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
                    const laborTotal =
                        Number(item?.labor_price_total ?? 0) ||
                        quantity * laborPricePerUnit;
                    const sumAllTotal =
                        Number(item?.total_all ?? 0) || materialTotal + laborTotal;

                    return {
                        id: `grandchild-${item?.list_id ?? `${main?.mainCate_id}-${cate?.cate_id}-${item?.list_name}`}`,
                        name: String(item?.list_name ?? ''),
                        partNo: String(item?.ref_productCode ?? ''),
                        quantity,
                        unit: String(item?.units ?? ''),
                        pricePerUnit: materialPricePerUnit,
                        total: materialTotal,
                        laborPricePerUnit,
                        laborTotal,
                        sumAllTotal,
                        description: '',
                        isOther: item?.is_other === 1,
                        purchaseCompanyCode: item?.purchaseCompanyCode ? String(item.purchaseCompanyCode) : undefined,
                    };
                });

                const total = grandChildren.reduce((sum, gc) => sum + gc.total, 0);
                const laborTotal = grandChildren.reduce((sum, gc) => sum + gc.laborTotal, 0);
                const sumAllTotal = grandChildren.reduce(
                    (sum, gc) => sum + gc.sumAllTotal,
                    0,
                );

                // คำอธิบายผู้รับผิดชอบ
                let description = '';
                const isPtg = Boolean(cate?.is_responsible_ptg);
                const isSupplier = Boolean(cate?.is_responsible_supplier);
                if (isPtg && isSupplier) {
                    description = 'ผู้รับผิดชอบ: PTG, ผู้รับเหมา';
                } else if (isPtg) {
                    description = 'ใช้พนักงาน PTG';
                } else if (isSupplier) {
                    description = 'บริษัทผู้รับเหมา';
                }

                return {
                    id: `child-${cate?.cate_id ?? `${main?.mainCate_id}-${cate?.cate_name}`}`,
                    itemNo: String(cate?.mainCate_no ?? ''),
                    cateId: typeof cate?.cate_id === 'number' ? cate.cate_id : undefined,
                    name: String(cate?.cate_name ?? ''),
                    quantity: 0,
                    unit: '',
                    pricePerUnit: 0,
                    total,
                    materialPricePerUnit: 0,
                    materialTotal: total,
                    laborPricePerUnit: 0,
                    laborTotal,
                    laborExternalPricePerUnit: 0,
                    laborExternalTotal: 0,
                    otherPricePerUnit: 0,
                    otherTotal: 0,
                    sumAllTotal,
                    description,
                    children: grandChildren,
                };
            });

            const parentTotal = childItems.reduce((sum, c) => sum + c.total, 0);
            const parentLaborTotal = childItems.reduce((sum, c) => sum + c.laborTotal, 0);
            const parentSumAllTotal = childItems.reduce(
                (sum, c) => sum + c.sumAllTotal,
                0,
            );

            return {
                id: `parent-${main?.mainCate_id ?? main?.mainCate_name ?? 'unknown'}`,
                itemNo: String((main?.mainCate_no ?? '').replace(/\.$/, '')),
                mainCateId: typeof main?.mainCate_id === 'number' ? main.mainCate_id : undefined,
                name: String(main?.mainCate_name ?? ''),
                quantity: 0,
                unit: '',
                pricePerUnit: 0,
                total: parentTotal,
                materialPricePerUnit: 0,
                materialTotal: parentTotal,
                laborPricePerUnit: 0,
                laborTotal: parentLaborTotal,
                laborExternalPricePerUnit: 0,
                laborExternalTotal: 0,
                otherPricePerUnit: 0,
                otherTotal: 0,
                sumAllTotal: parentSumAllTotal,
                totalPrice: parentSumAllTotal,
                description: '',
                children: childItems,
            };
        });
    };

    // คำนวณยอดรวมทั้งหมด
    const calculateGrandTotal = (): number => {
        return projectItems.reduce((sum, parent) => sum + parent.sumAllTotal, 0);
    };

    // Helper: ดึง products จาก category (รองรับ 4 level: mainCate -> l1 -> l2 -> products)
    // รวม category.products (รายการที่อยู่ตรง mainCate โดยตรง) ด้วย
    // และดึงข้อมูลจากหมวด mainCate_id = 0 ที่ผูกด้วย remark (รูปแบบ: mainCateId|cateId|listId)
    const getCategoryProducts = (category: SyncPoCategory): SyncPoProduct[] => {
        // หมวด mainCate_id = 0 ใช้เป็นแหล่งข้อมูลกลางของ PO เท่านั้น ไม่ต้องแสดงตรง ๆ
        if (category.mainCate_id === 0) {
            return [];
        }

        const directProducts = category.products || [];

        // products ที่ผูกอยู่ในโครงสร้าง l1 -> l2 อยู่แล้ว
        const fromStructure = (category.l1_items && category.l1_items.length > 0)
            ? category.l1_items.flatMap((l1) => {
                if (l1.l2_items && l1.l2_items.length > 0) {
                    return l1.l2_items.flatMap((l2) => l2.products || []);
                }
                return l1.products || [];
            })
            : [];

        // ดึงรายการ PO จากหมวด mainCate_id = 0 ที่อ้างอิงมาหาหมวดนี้ผ่าน remark (mainCateId|cateId|listId)
        const otherCategory = syncPoData.find((cat) => cat.mainCate_id === 0);
        const fromOthers: SyncPoProduct[] = [];

        if (otherCategory && otherCategory.products && otherCategory.products.length > 0) {
            otherCategory.products.forEach((p) => {
                if (!p.remark) return;
                const parts = String(p.remark).split('|');
                if (parts.length < 2) return;

                const mainCateFromRemark = Number(parts[0]) || 0;
                const cateIdFromRemark = Number(parts[1]) || 0;

                if (mainCateFromRemark !== category.mainCate_id) return;

                const cloned: SyncPoProduct = { ...p };

                // เติม cate_id จาก remark ถ้ายังไม่มี
                if (typeof cloned.cate_id !== 'number' || cloned.cate_id === 0) {
                    cloned.cate_id = cateIdFromRemark;
                }

                // หา cateL1_id จากโครงสร้าง l1 -> l2 ของหมวดเป้าหมาย
                if (typeof cloned.cateL1_id !== 'number' || cloned.cateL1_id === 0) {
                    let foundCateL1Id: number | undefined;
                    (category.l1_items || []).forEach((l1) => {
                        const hasCate = (l1.l2_items || []).some((l2) => l2.cate_id === cateIdFromRemark);
                        if (hasCate && typeof l1.cateL1_id === 'number') {
                            foundCateL1Id = l1.cateL1_id;
                        }
                    });
                    if (typeof foundCateL1Id === 'number') {
                        cloned.cateL1_id = foundCateL1Id;
                    }
                }

                fromOthers.push(cloned);
            });
        }

        // รวมทั้งหมดแล้วกันข้อมูลซ้ำด้วย key (uuid หรือ poRef+partNum+partDescription)
        const map = new Map<string, SyncPoProduct>();
        [...directProducts, ...fromStructure, ...fromOthers].forEach((p) => {
            const key = p.uuid
                ? `uuid:${p.uuid}`
                : `idx:${p.poRef ?? ''}:${p.partNum}:${p.partDescription}`;
            map.set(key, p);
        });

        return Array.from(map.values());
    };

    // คำนวณยอดรวมจาก syncPoData (products เท่านั้น)
    const calculateSyncPoTotal = (): number => {
        let grandTotalMaterialWithVat = 0;
        let grandTotalLaborWithVat = 0;

        syncPoData.forEach((category: SyncPoCategory) => {
            const products = getCategoryProducts(category);
            grandTotalMaterialWithVat += products
                .filter((p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง')
                .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0) + (p.vat || 0), 0);
            grandTotalLaborWithVat += products
                .filter((p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง')
                .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0) + (p.vat || 0), 0);
        });

        return grandTotalMaterialWithVat + grandTotalLaborWithVat;
    };

    // Fetch companies data for Select2 component
    const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
        try {
            const res = await callApi<CompanyApiResponseItem[]>(
                `${API_BASE_URL}/v1/select/${user?.is_admin ? 'company' : 'companysByLogin'}`,
                'POST',
                { length: '-1', search: query }
            );

            if (!Array.isArray(res)) {
                console.warn('Unexpected API response format.');
                return [];
            }

            return res.map((item) => ({
                value: item.id,
                label: item.text,
            }));
        } catch (error) {
            if (error && typeof error === 'object' && 'response' in error) {
                const err = error as { response?: { status?: number } };
                if (err.response?.status === 404) {
                    console.error('Company data not found (404).');
                } else {
                    console.error('Failed to fetch companies:', error);
                }
            } else {
                console.error('Failed to fetch companies:', error);
            }
            return [];
        }
    };

    // Fetch projects data for Select2 component
    const fetchProjectsData = async (query: string): Promise<SelectOption[]> => {
        try {
            const res = await callApi<any[]>(
                `${API_BASE_URL}/v1/select/project-information`,
                'POST',
                { search: query }
            );

            if (!Array.isArray(res)) {
                console.warn('Unexpected API response format.');
                return [];
            }

            return res.map((item) => ({
                value: item.id,
                label: item.text,
            }));
        } catch (error) {
            console.error('Failed to fetch projects:', error);
            return [];
        }
    };

    useEffect(() => {
        const now = new Date();
        setFormattedCurrentDate(formatDateThai(now));
        setFormattedRequestDate(formatDateThai(now));

        // Set default date for daily work to today
        setSelectedWorkDateObj(dayjs());

        // Load initial daily work data
        const mockData = [
            { id: 1, name: 'นายวรินทร์ เมืองลาย', activities: 1, wageRate: 600, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 600 },
            { id: 2, name: 'นายธวัชชัย ทองสุข', activities: 1, wageRate: 550, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 550 },
            { id: 3, name: 'นายสำเริง ฉางวัง', activities: 1, wageRate: 550, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 550 },
            { id: 4, name: 'นายสุดใจ บัวเดช', activities: 1, wageRate: 440, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 440 },
            { id: 5, name: 'นายสมรักษ์ แก้วอุดม', activities: 1, wageRate: 490, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 490 },
            { id: 6, name: 'นายบรรจบ รอดสีแสน', activities: 1, wageRate: 400, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 400 }
        ];
        setDailyWorkData(mockData);

        setEmployeeInfo({} as EmployeeInfo);

        // Mark component as mounted to prevent hydration errors
        setIsMounted(true);
    }, []);

    // Clean up invalid query parameters
    useEffect(() => {
        const typeParam = searchParams?.get('type');
        const noParam = searchParams?.get('no');

        if (typeParam === 'undefined' || typeParam === 'null' || noParam === '' || noParam === null) {
            const newUrl = new URL(window.location.href);
            if (typeParam === 'undefined' || typeParam === 'null') {
                newUrl.searchParams.delete('type');
            }
            if (noParam === '' || noParam === null) {
                newUrl.searchParams.delete('no');
            }
            window.history.replaceState({}, '', newUrl.toString());
        }
    }, [searchParams]);

    // Fetch undertaker list when user is available
    useEffect(() => {
        if (user?.company_id) {
            fetchUnderTakerList();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.company_id]);

    // Set default selectedOptions based on response.foreman
    useEffect(() => {
        if (repairRequestData?.foreman && options.length > 0) {
            const foremanOption = options.find(
                (opt) => opt.running_no === repairRequestData.foreman,
            );
            if (foremanOption) {
                setSelectedOptions([foremanOption]);
            }
        }
    }, [repairRequestData?.foreman, options]);

    // Auto-toggle constructionDocs checkboxes based on PJ_serviceReq_doc from API
    useEffect(() => {
        if (!repairRequestData?.PJ_serviceReq_doc) return;

        const docs = repairRequestData.PJ_serviceReq_doc;
        const hasBoq = docs.some(d => d.docType_id === 1);
        const hasWorkPlan = docs.some(d => d.docType_id === 2);
        const hasSafety = docs.some(d => d.docType_id === 3);
        const hasCertificate = docs.some(d => d.docType_id === 4);
        const hasOther = docs.some(d => d.docType_id === 5);

        setConstructionDocs(prev => ({
            ...prev,
            boq: { ...prev.boq, checked: hasBoq || prev.boq.checked },
            workPlan: { ...prev.workPlan, checked: hasWorkPlan || prev.workPlan.checked },
            safetyPlan: { ...prev.safetyPlan, checked: hasSafety || prev.safetyPlan.checked },
            certificate: { ...prev.certificate, checked: hasCertificate || prev.certificate.checked },
            other: { ...prev.other, checked: hasOther || prev.other.checked },
        }));
    }, [repairRequestData?.PJ_serviceReq_doc]);


    const [equipmentType, setEquipmentType] = useState<string>('building-n-contruction');
    const [buildingType, setBuildingType] = useState(1);
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');
    const [actualStartDate, setActualStartDate] = useState<string>('');
    const [actualEndDate, setActualEndDate] = useState<string>('');
    const [workDays, setWorkDays] = useState<string>('');
    const [actualWorkDays, setActualWorkDays] = useState<string>('');
    const [closeRemark, setCloseRemark] = useState<string>('');
    const [actualRemark, setActualRemark] = useState<string>('');
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | 'actual-start' | 'actual-end' | 'work' | null>(null);
    const [selectedEquipment, setSelectedEquipment] = useState<string>('');

    // Refs for calendar positioning
    const startDateRef = useRef<HTMLInputElement>(null);
    const endDateRef = useRef<HTMLInputElement>(null);
    const actualStartDateRef = useRef<HTMLInputElement>(null);
    const actualEndDateRef = useRef<HTMLInputElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
    const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
    const [newProblem, setNewProblem] = useState<Problem>({
        id: 0,
        equipment: null,
        description: '',
        additionalDetails: '',
        type: 'boq',
    });
    const attachedFiles = [
        { name: 'แบบแปลนก่อสร้าง_1.pdf', path: "" },
        { name: 'แบบแปลนก่อสร้าง_2.pdf', path: "" },
        { name: 'แบบแปลนก่อสร้าง_3.pdf', path: "" },
        { name: 'บริเวณหน้าอาคาร.jpg', path: "" },
    ];

    // State for construction documents
    const [constructionDocs, setConstructionDocs] = useState({
        boq: { checked: false, file: null as File | null },
        workPlan: { checked: false, file: null as File | null },
        safetyPlan: { checked: false, file: null as File | null },
        certificate: { checked: false, file: null as File | null },
        other: { checked: false, files: [] as File[], description: '' }
    });
    // ข้อมูลอุปกรณ์สมมติ (แทนที่ด้วยข้อมูลจริงจาก API หรือฐานข้อมูล)
    const equipmentOptions = [
        { id: 'REG001', text: 'REG001 (รถเก๋ง)' },
        { id: 'ENG002', text: 'ENG002 (รถเก๋ง)' },
        // ... รายการอุปกรณ์อื่น ๆ
    ];


    const equipmentData: { [key: string]: EquipmentData } = {
        REG001: {
            registrationNumber: 'กก-81 สุรินทร์',
            engineNumber: 'ENG-8888',
            equipmentType: 'รถเก๋ง',
            phoneNumber: '081-123-4567',
            brand: 'Toyota',
            model: 'Camry',
            employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
            name: 'ประกาศิต ศรีมุกดา',
        },
        ENG002: {
            registrationNumber: 'กก-99 กรุงเทพมหานคร',
            engineNumber: 'ENG-5678',
            equipmentType: 'รถเก๋ง',
            phoneNumber: '081-123-4567',
            brand: 'Toyota',
            model: 'Yaris',
            employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
            name: 'ประกาศิต ศรีมุกดา',
        },
        // ... ข้อมูลอุปกรณ์อื่น ๆ
    };

    useEffect(() => {
        if (selectedEquipment && equipmentData[selectedEquipment]) {
            setEquipmentDetails(equipmentData[selectedEquipment]);
        } else {
            setEquipmentDetails(null);
        }
    }, [selectedEquipment, equipmentData]);

    useEffect(() => {
        if (isEditMode) {
            fetchRepairRequestData(id);
        }
    }, [isEditMode, id]);

    // โหลด BOQ จาก API sum-all มาแสดง (อ่านอย่างเดียว)
    useEffect(() => {
        if (!isEditMode || !id) return;

        const fetchBoqSumAll = async () => {
            try {
                const res = await callApi<any>(
                    `/v1/read-excel/sum-all?serviceReq_id=${encodeURIComponent(id)}`,
                    'GET',
                );
                console.log('BOQ Data (BOQ admin form sum-all by serviceReq_id):', res);

                if (Array.isArray(res?.data) && res.data.length > 0) {
                    const mappedItems = mapBoqApiToProjectItems(res.data);
                    setProjectItems(mappedItems);
                } else {
                    setProjectItems([]);
                }
            } catch (err) {
                console.error('Error fetching BOQ sum-all on BOQ admin form:', err);
            }
        };

        fetchBoqSumAll();
    }, [isEditMode, id]);

    // Fetch sync-po data
    useEffect(() => {
        if (!isEditMode || !id || id === 'new' || id === 'view') return;



        fetchSyncPoData();
    }, [isEditMode, id]);

    const fetchSyncPoData = async () => {
        try {
            const response = await callApi<SyncPoResponse>(
                '/v1/maintenance-plan/get-sync-po-data',
                'POST',
                {
                    serviceReq_id: id
                }
            );
            console.log('Sync PO response:', response);

            // เก็บข้อมูลจาก response
            // รองรับโครงสร้าง: { message: "Success", actual_remark: "...", data: [...] }
            const res = response as { data?: { data?: unknown[]; actual_remark?: string }; actual_remark?: string };
            if (res?.data?.actual_remark != null) setActualRemark(String(res.data.actual_remark));
            else if (res?.actual_remark != null) setActualRemark(String(res.actual_remark));

            if (response?.data?.data && Array.isArray(response.data.data)) {
                setSyncPoData(response.data.data);
            } else if (response?.data && Array.isArray(response.data)) {
                // กรณีที่ response.data เป็น array โดยตรง
                setSyncPoData(response.data);
            } else if (Array.isArray(response)) {
                // กรณีที่ response เป็น array โดยตรง
                setSyncPoData(response);
            } else {
                setSyncPoData([]);
            }
        } catch (err: any) {
            console.error('Error syncing PO:', err);
            setSyncPoData([]);
        }
    };

    // Fetch work IDs by service request ID for daily work (worker / engineer)
    // เรียก API ดึง work-id-by-service-req-id เมื่อเข้าหน้านี้
    useEffect(() => {
        if (!isEditMode || !id) return;

        const fetchWorkIdByServiceReqId = async (serviceReqId: string) => {
            if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') return;

            try {
                const response = await callApi<any>(
                    `/v1/daily-work-record/work-id-by-service-req-id/${serviceReqId}`,
                    'GET',
                );

                // เก็บข้อมูลไว้สำหรับใช้ใน useEffect อื่นๆ
                // (เช่น สำหรับ auto-fill วันที่เมื่อ buildingType === 3)
                console.log('Daily work records fetched:', response);
            } catch (error) {
                console.error('Error fetching work IDs by serviceReq_id:', error);
            }
        };

        fetchWorkIdByServiceReqId(id);
    }, [isEditMode, id]);

    const loadRepairTypeOptions = (
        inputValue: string,
        callback: (options: ReactSelectOption[]) => void
    ) => {
        callApi<any[]>(`${API_BASE_URL}/v1/select/repair_type`, 'POST', {
            search: inputValue,
            is_flagtype: 3,
        })
            .then((data) => {
                const options: ReactSelectOption[] = data.map((item: any) => ({
                    value: item.id,
                    label: item.text,
                    is_flagtype: item.is_flagtype ?? null,
                }));
                callback(options);
            })
            .catch(() => callback([]));
    };

    const loadEquipmentOptions = async (
        inputValue: string,
        repairTypeId: string
    ): Promise<Equipment[]> => {
        if (!repairTypeId) return [];
        const data = await callApi<Equipment[]>(
            `${API_BASE_URL}/v1/select/PJEquipmentsByRepair_list/${repairTypeId}`,
            'POST',
            { search: inputValue, length: '-1' }
        );
        return data.map((item) => ({
            ...item,
            value: item.id,
            label: `${item.text}`,
        }));
    };

    const loadRepairItemOptions = async (repairTypeId: string) => {
        if (!repairTypeId) return setRepairOptions([]);
        const data = await callApi<any[]>(
            `${API_BASE_URL}/v1/select/repairListByRepairType/${repairTypeId}`,
            'POST'
        );
        const mapped: Option[] = data.map((d) => ({
            id: String(d.id ?? d.value ?? ''),
            text: d.text,
        }));
        setRepairOptions(mapped);
    };

    // ดึง option ของประเภทซ่อมจาก API เพื่อหา label
    const resolveRepairTypeOption = async (id: string | undefined | null) => {
        if (!id) return null;
        try {
            const data = await callApi<any[]>(
                `${API_BASE_URL}/v1/select/repair_type`,
                'POST',
                { search: '', is_flagtype: 3 }
            );
            const found = (data || []).find((x: any) => (x.id ?? x.value) === id);
            if (found) {
                return {
                    value: String(found.id ?? found.value),
                    label: String(
                        found.text ?? found.label ?? found.name ?? 'ไม่ทราบชื่อ'
                    ),
                    is_flagtype: found.is_flagtype ?? null,
                } as ReactSelectOption;
            }
        } catch { }
        // fallback
        return { value: id, label: id } as ReactSelectOption;
    };

    // ดึง option ของอุปกรณ์/อาคารจาก API เพื่อหา label (ถ้าไม่มี ใช้ของเดิมจาก response)
    const resolveEquipmentOption = async (
        repairTypeId: string,
        equipId: string,
        fallbackLabel: string
    ): Promise<Equipment> => {
        try {
            const list = await loadEquipmentOptions('', repairTypeId);
            const found = list.find(
                (x) =>
                    x.option?.EquipID === equipId ||
                    x.id === equipId ||
                    x.value === equipId
            );
            if (found) return found;
        } catch { }
        // fallback สร้าง object พอให้ AsyncSelect แสดงผลได้
        return {
            id: equipId,
            text: fallbackLabel,
            option: {
                Id: 0,
                ref_company: '',
                EquipID: equipId,
                InActive: 0,
                Description: fallbackLabel,
                StatusID: '',
                SerialNum: '',
                Brand: '',
                Model: '',
                equipType_code: '',
                Comments: null,
                xBrand_c: '',
                xFuelType_c: null,
                xFuelType2_c: null,
                xGasTank_c: null,
                xgpS_c: null,
                xHorsepower_c: null,
                xrfiD_c: null,
                xTow_c: null,
                xTrafficCone_c: null,
                xVehicleID_c: '',
                xWheel_c: 0,
                xWorkType_c: null,
                xHead_c: null,
                xTrail_c: 0,
                xCarTail_c: null,
                xTypeAcc_c: null,
                xGasType_c: null,
                xIsCrane_c: 0,
                create_by: null,
                create_date: null,
                update_by: null,
                update_date: null,
                xColor_c: null,
                company_id: '',
                Equipments_id: '',
                empCode: null,
                repair_type_id: repairTypeId,
                xVehicleIDNGV_c: null,
                XEquipTD_c: null,
                equipType_name: '',
                empPhone: '',
                empName: '',
            },
            value: equipId,
            label: fallbackLabel,
        };
    };

    // Set initial values for AsyncSelect and populate Estimated / Actual Work Duration from API
    useEffect(() => {
        if (repairRequestData?.repair_type_id && repairRequestData?.serviceReqList?.[0]) {
            (async () => {
                // Resolve repair type option
                const rtype = await resolveRepairTypeOption(repairRequestData.repair_type_id);
                setSelectedOptionRepairType(rtype);

                // Load repair item options
                if (rtype?.value) {
                    await loadRepairItemOptions(rtype.value);
                }

                // Resolve equipment option
                const firstItem = repairRequestData.serviceReqList[0];
                const equipLabel = `${firstItem.EquipID} | ${firstItem.EquipDescription}`;
                const equip = await resolveEquipmentOption(
                    repairRequestData.repair_type_id,
                    firstItem.EquipID,
                    equipLabel
                );
                setEquipmentDetail(equip);
            })();
        }

        if (!repairRequestData) {
            return;
        }

        // Helper: parse "DD/MM/YYYY ..." in BE to dayjs
        const parseThaiDateTimeToDayjs = (dateTimeStr: string | null): dayjs.Dayjs | null => {
            if (!dateTimeStr) return null;
            const parts = dateTimeStr.split(' ');
            if (parts.length === 0) return null;

            const dateParts = parts[0].split('/');
            if (dateParts.length !== 3) return null;

            const day = parseInt(dateParts[0], 10);
            const month = parseInt(dateParts[1], 10);
            const yearBE = parseInt(dateParts[2], 10);
            if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(yearBE)) return null;

            const yearAD = yearBE - 543;
            const d = dayjs(`${yearAD}-${month}-${day}`);
            return d.isValid() ? d : null;
        };

        // Estimated dates
        const estStart = parseThaiDateTimeToDayjs(repairRequestData.estimate_start_date);
        if (estStart) {
            setStartDate(formatToBuddhistDate(estStart));
            setStartDateObj(estStart);
        } else {
            setStartDate('');
            setStartDateObj(null);
        }

        const estEnd = parseThaiDateTimeToDayjs(repairRequestData.estimate_end_date);
        if (estEnd) {
            setEndDate(formatToBuddhistDate(estEnd));
            setEndDateObj(estEnd);
        } else {
            setEndDate('');
            setEndDateObj(null);
        }

        if (typeof repairRequestData.estimate_days === 'number') {
            setWorkDays(repairRequestData.estimate_days.toString());
        } else {
            setWorkDays('');
        }

        // Actual dates
        const actStart = parseThaiDateTimeToDayjs(repairRequestData.actual_start_date);
        if (actStart) {
            setActualStartDateObj(actStart);
            setActualStartDate(formatToBuddhistDate(actStart));
        } else {
            setActualStartDateObj(null);
            setActualStartDate('');
        }

        const actEnd = parseThaiDateTimeToDayjs(repairRequestData.actual_end_date);
        if (actEnd) {
            setActualEndDateObj(actEnd);
            setActualEndDate(formatToBuddhistDate(actEnd));
        } else {
            setActualEndDateObj(null);
            setActualEndDate('');
        }

        if (typeof repairRequestData.actual_days === 'number') {
            setActualWorkDays(repairRequestData.actual_days.toString());
        } else {
            setActualWorkDays('');
        }
    }, [repairRequestData]);

    // Update repairItems when repairOptions are loaded
    useEffect(() => {
        if (repairRequestData?.serviceReqList?.[0]?.repair_list_id && repairOptions.length > 0) {
            const repairListId = repairRequestData.serviceReqList[0].repair_list_id;
            const repairIds = repairListId.split(/[,/]/).map(id => id.trim()).filter(id => id.length > 0);

            const selectedRepairItems: Option[] = [];
            repairIds.forEach(id => {
                const found = repairOptions.find(opt =>
                    opt.id === id ||
                    opt.id.replace(/[ID]$/i, '') === id.replace(/[ID]$/i, '')
                );
                if (found) {
                    selectedRepairItems.push(found);
                }
            });
            setRepairItems(selectedRepairItems);
        }
    }, [repairOptions, repairRequestData]);

    // Format date as Buddhist Era (BE)
    // Format date as Buddhist Era (BE)
    // State for date options dropdown
    const [dateOptions, setDateOptions] = useState<Array<{ value: string; label: string; dateObj: dayjs.Dayjs }>>([]);
    const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
        if (!date) return '';
        return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
    };

    // Generate date options after formatToBuddhistDate is available
    useEffect(() => {
        const options = [];
        for (let i = 0; i < 5; i++) {
            const date = dayjs().subtract(i, 'day');
            options.push({
                value: date.format('YYYY-MM-DD'),
                label: formatToBuddhistDate(date),
                dateObj: date
            });
        }
        setDateOptions(options);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    // Handle date selection
    const handleDateSelect = (date: dayjs.Dayjs) => {
        console.log('Date selected:', date.format('YYYY-MM-DD'), 'for:', activeCalendar);

        if (activeCalendar === 'start') {
            setStartDate(formatToBuddhistDate(date));
            setStartDateObj(date);
        } else if (activeCalendar === 'end') {
            setEndDate(formatToBuddhistDate(date));
            setEndDateObj(date);
        } else if (activeCalendar === 'actual-start') {
            setActualStartDate(formatToBuddhistDate(date));
            setActualStartDateObj(date);
        } else if (activeCalendar === 'actual-end') {
            setActualEndDate(formatToBuddhistDate(date));
            setActualEndDateObj(date);
        } else if (activeCalendar === 'work') {
            setSelectedWorkDateObj(date);
        }

        setCalendarOpen(false);
        setActiveCalendar(null);
    };

    // Open calendar for specific input
    const openCalendar = (type: 'start' | 'end' | 'actual-start' | 'actual-end' | 'work') => {
        console.log('Opening calendar for:', type);
        console.log('Current calendarOpen state:', calendarOpen);
        setActiveCalendar(type);
        setCalendarOpen(true);
        console.log('Calendar should now be open');
    };

    // Handle Escape key to close calendar
    useEffect(() => {
        if (!calendarOpen) return;

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                console.log('Escape key pressed, closing calendar');
                setCalendarOpen(false);
            }
        };

        document.addEventListener('keydown', handleEscapeKey);

        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [calendarOpen]);

    // Debug: Track calendarOpen state changes
    useEffect(() => {
        console.log('calendarOpen state changed to:', calendarOpen);
        console.log('activeCalendar:', activeCalendar);
    }, [calendarOpen, activeCalendar]);

    // Store actual dayjs objects for date comparison
    const [startDateObj, setStartDateObj] = React.useState<dayjs.Dayjs | null>(null);
    const [endDateObj, setEndDateObj] = React.useState<dayjs.Dayjs | null>(null);
    const [actualStartDateObj, setActualStartDateObj] = React.useState<dayjs.Dayjs | null>(null);
    const [actualEndDateObj, setActualEndDateObj] = React.useState<dayjs.Dayjs | null>(null);
    const [selectedWorkDateObj, setSelectedWorkDateObj] = React.useState<dayjs.Dayjs | null>(null);

    // Fetch daily work dates and set actual start/end dates automatically
    // Only for buildingType === 3 (ดำเนินการแล้วเสร็จ) and if dates are not already set
    useEffect(() => {
        if (!isEditMode || !id || isViewMode) return;
        if (buildingType !== 3) return; // Only for "ดำเนินการแล้วเสร็จ"
        if (actualStartDateObj && actualEndDateObj) return; // Skip if dates are already set

        const fetchDailyWorkDates = async () => {
            try {
                const response = await callApi<any>(
                    `/v1/daily-work-record/work-id-by-service-req-id/${id}`,
                    'GET',
                );

                const allDates: dayjs.Dayjs[] = [];

                // Collect all work dates from both work_type 1 and 2
                Object.keys(response).forEach((key) => {
                    const workList = response[key];
                    if (Array.isArray(workList)) {
                        workList.forEach((item: any) => {
                            if (item.work_date) {
                                const dateObj = dayjs(item.work_date);
                                if (dateObj.isValid()) {
                                    allDates.push(dateObj);
                                }
                            }
                        });
                    }
                });

                // Find earliest and latest dates
                if (allDates.length > 0) {
                    const sortedDates = [...allDates].sort((a, b) => a.valueOf() - b.valueOf());
                    const earliestDate = sortedDates[0];
                    const latestDate = sortedDates[sortedDates.length - 1];

                    // Set actual start date only if not already set
                    if (!actualStartDateObj) {
                        setActualStartDateObj(earliestDate);
                        setActualStartDate(formatToBuddhistDate(earliestDate));
                    }

                    // Set actual end date only if not already set
                    if (!actualEndDateObj) {
                        setActualEndDateObj(latestDate);
                        setActualEndDate(formatToBuddhistDate(latestDate));
                    }
                }
            } catch (err) {
                console.error('Error fetching daily work dates:', err);
            }
        };

        fetchDailyWorkDates();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEditMode, id, isViewMode, buildingType, actualStartDateObj, actualEndDateObj]);

    // Lightbox state for daily work images
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Mock daily work images
    const dailyWorkImages = [
        '/images/dailyWorks/test/pic01.jpg',
        '/images/dailyWorks/test/pic02.jpg',
        '/images/dailyWorks/test/pic03.jpg',
        '/images/dailyWorks/test/pic04.jpg',
        '/images/dailyWorks/test/pic05.jpg',
        '/images/dailyWorks/test/pic01.jpg',
    ];

    const openLightbox = useCallback((index: number) => {
        setCurrentImageIndex(index);
        setIsLightboxOpen(true);
    }, []);

    const closeLightbox = useCallback(() => {
        setIsLightboxOpen(false);
    }, []);

    const nextImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev + 1) % dailyWorkImages.length);
    }, [dailyWorkImages.length]);

    const prevImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev - 1 + dailyWorkImages.length) % dailyWorkImages.length);
    }, [dailyWorkImages.length]);

    const mockWorkDetail = `วันนี้ทีมงานได้เริ่มดำเนินการเทพื้นปูนในพื้นที่โครงการตามแผนงานที่วางไว้ โดยได้เริ่มทำการเตรียมพื้นที่ตั้งแต่เวลา 08:00 น. \n\nขั้นตอนการทำงาน:\n1. ทำความสะอาดพื้นที่และปรับระดับพื้น\n2. วางเหล็กเส้นและติดตั้งตาข่ายเหล็ก\n3. ตรวจสอบระดับความสูงก่อนเทปูน\n4. ผสมปูนตามสูตรที่กำหนด (อัตราส่วน 1:2:4)\n5. เทปูนและปาดให้เรียบ\n\nพื้นที่ที่ดำเนินการเสร็จในวันนี้ประมาณ 150 ตารางเมตร ใช้ปูนซีเมนต์ไป 45 ถุง ทราย 3 คิว และหินเล็ก 3 คิว ทีมงานทำงานด้วยความเรียบร้อย ปลอดภัย และได้มาตรฐาน คาดว่าจะทำการบ่มปูนเป็นเวลา 7 วัน ก่อนดำเนินการในขั้นตอนถัดไป`;

    // Keyboard navigation for lightbox (daily work images)
    useEffect(() => {
        if (!isLightboxOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                closeLightbox();
            } else if (e.key === 'ArrowLeft') {
                prevImage();
            } else if (e.key === 'ArrowRight') {
                nextImage();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isLightboxOpen, currentImageIndex, closeLightbox, prevImage, nextImage]);


    // Image attachments (เอกสารแนบ) lightbox state
    const [isAttachmentLightboxOpen, setIsAttachmentLightboxOpen] = useState(false);
    const [currentAttachmentIndex, setCurrentAttachmentIndex] = useState(0);

    // Prepare image files list from attachments (for lightbox preview)
    const attachmentImageFiles =
        (repairRequestData?.serviceReqList?.[0]?.fileData ?? []).filter(
            (file: any) => {
                const name =
                    'file_name' in file
                        ? file.file_name
                        : file.name ||
                        (file.linkFile
                            ? String(file.linkFile).split('/').pop()
                            : '');
                const extension = name
                    .split('.')
                    .pop()
                    ?.toLowerCase();
                return (
                    ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(
                        extension || '',
                    ) && !!file.linkFile
                );
            },
        );

    const openAttachmentLightbox = (index: number) => {
        if (index >= 0 && index < attachmentImageFiles.length) {
            setCurrentAttachmentIndex(index);
            setIsAttachmentLightboxOpen(true);
        }
    };

    const closeAttachmentLightbox = () => {
        setIsAttachmentLightboxOpen(false);
    };

    const nextAttachmentImage = () => {
        setCurrentAttachmentIndex(prev =>
            attachmentImageFiles.length > 0
                ? (prev + 1) % attachmentImageFiles.length
                : 0,
        );
    };

    const prevAttachmentImage = () => {
        setCurrentAttachmentIndex(prev =>
            attachmentImageFiles.length > 0
                ? (prev - 1 + attachmentImageFiles.length) %
                attachmentImageFiles.length
                : 0,
        );
    };

    // Keyboard navigation for attachment lightbox
    useEffect(() => {
        if (!isAttachmentLightboxOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                closeAttachmentLightbox();
            } else if (e.key === 'ArrowLeft') {
                prevAttachmentImage();
            } else if (e.key === 'ArrowRight') {
                nextAttachmentImage();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isAttachmentLightboxOpen, prevAttachmentImage, nextAttachmentImage]);

    // Calculate work days when both dates are selected
    useEffect(() => {
        if (startDateObj && endDateObj) {
            console.log('Calculating work days...');
            console.log('Start date:', startDateObj.format('YYYY-MM-DD'));
            console.log('End date:', endDateObj.format('YYYY-MM-DD'));

            if (startDateObj.isValid() && endDateObj.isValid()) {
                const days = endDateObj.diff(startDateObj, 'day') + 1; // +1 to include both start and end date
                setWorkDays(days.toString());
                console.log('Calculated work days:', days);
            }
        } else {
            console.log('Missing dates:', { startDateObj: !!startDateObj, endDateObj: !!endDateObj });
        }
    }, [startDateObj, endDateObj]);

    // Calculate actual work days when both actual dates are selected
    useEffect(() => {
        if (actualStartDateObj && actualEndDateObj) {
            console.log('Calculating actual work days...');
            console.log('Actual start date:', actualStartDateObj.format('YYYY-MM-DD'));
            console.log('Actual end date:', actualEndDateObj.format('YYYY-MM-DD'));

            if (actualStartDateObj.isValid() && actualEndDateObj.isValid()) {
                const days = actualEndDateObj.diff(actualStartDateObj, 'day') + 1; // +1 to include both start and end date
                setActualWorkDays(days.toString());
                console.log('Calculated actual work days:', days);
            }
        } else {
            console.log('Missing actual dates:', { actualStartDateObj: !!actualStartDateObj, actualEndDateObj: !!actualEndDateObj });
        }
    }, [actualStartDateObj, actualEndDateObj]);

    // Position the calendar popup relative to input
    useEffect(() => {
        if (!calendarOpen || !activeCalendar) {
            return;
        }

        const positionCalendar = () => {
            const calendarElement = calendarRef.current;
            // Determine which input ref to use
            let inputRef = null;
            if (activeCalendar === 'start') {
                inputRef = startDateRef;
            } else if (activeCalendar === 'end') {
                inputRef = endDateRef;
            } else if (activeCalendar === 'actual-start') {
                inputRef = actualStartDateRef;
            } else if (activeCalendar === 'actual-end') {
                inputRef = actualEndDateRef;
            }
            const inputElement = inputRef?.current;

            if (calendarElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();

                // Use viewport coordinates directly since we are using position: fixed
                calendarElement.style.top = `${inputRect.bottom}px`;
                calendarElement.style.left = `${inputRect.left}px`;
                calendarElement.style.transform = 'none';
                calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
            }
        };

        // Small delay to ensure element is rendered
        setTimeout(() => {
            positionCalendar();
        }, 10);

        window.addEventListener('resize', positionCalendar);
        window.addEventListener('scroll', positionCalendar, { capture: true });

        return () => {
            window.removeEventListener('resize', positionCalendar);
            window.removeEventListener('scroll', positionCalendar, { capture: true });
        };
    }, [calendarOpen, activeCalendar]);


    // Handle construction document checkbox change
    const handleDocCheckChange = (docType: keyof typeof constructionDocs) => {
        setConstructionDocs(prev => ({
            ...prev,
            [docType]: {
                ...prev[docType],
                checked: !prev[docType].checked
            }
        }));
    };

    // Handle file upload for single file documents
    const handleSingleFileUpload = (docType: 'boq' | 'workPlan' | 'safetyPlan' | 'certificate', file: File | null) => {
        setConstructionDocs(prev => ({
            ...prev,
            [docType]: {
                ...prev[docType],
                file: file
            }
        }));
    };

    // Handle file upload for "other" documents (multiple files)
    const handleOtherFilesUpload = (files: FileList | null) => {
        if (files) {
            const fileArray = Array.from(files);
            setConstructionDocs(prev => ({
                ...prev,
                other: {
                    ...prev.other,
                    files: [...prev.other.files, ...fileArray]
                }
            }));
        }
    };

    // Remove file from "other" documents
    const handleRemoveOtherFile = (index: number) => {
        setConstructionDocs(prev => ({
            ...prev,
            other: {
                ...prev.other,
                files: prev.other.files.filter((_, i) => i !== index)
            }
        }));
    };

    // Handle multi-select change for undertakers
    const handleMultiAssignChange = (newValue: MultiValue<UnderTakerOption>) => {
        setSelectedOptions([...newValue]);
    };

    // Handle multi-select change for suppliers
    const handleSupplierChange = (newValue: MultiValue<SupplierOption>) => {
        setSelectedSuppliers([...newValue]);
    };

    // Fetch undertaker list from API
    const fetchUnderTakerList = async () => {
        try {
            const response = await callApi<User[]>(
                `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${user?.company_id}`,
                'GET',
            );
            const formattedOptions = response.map((user) => ({
                value: user.user_id,
                label: `${user.firstName_th} ${user.lastName_th}`,
                running_no: user.running_no,
            }));
            setOptions(formattedOptions);
        } catch (error) {
            console.error('โหลดผู้รับผิดชอบล้มเหลว:', error);
        }
    };

    // Load supplier options with async paginate
    const loadSupplierOptions: LoadOptions<SupplierOption, never, { page: number } | undefined> = async (
        inputValue: string,
        loadedOptions: readonly SupplierOption[],
        additional: { page: number } | undefined
    ) => {
        const page = additional?.page ?? 1;
        const res = await callApi<any>(
            `${API_BASE_URL}/v1/supplier/list?page=${page}&perPage=100&order=running_no&sort=asc&search=${encodeURIComponent(inputValue)}`,
            'GET'
        );
        const options: SupplierOption[] = (res?.data ?? []).map((item: any) => ({
            value: item?.supplier_id ?? '',
            label: `[${item?.supplier_code || '—'}] ${item?.supplier_name?.trim() || ''}`,
            running_no: item?.running_no,
        }));
        return {
            options,
            hasMore: (res?.data?.length ?? 0) === 100,
            additional: {
                page: page + 1,
            },
        };
    };

    // handleSyncPo
    const handleSyncPo = async () => {
        // แสดง modal ยืนยันก่อนทำการ sync
        const confirmResult = await Swal.fire({
            title: 'ยืนยันการเชื่อมค่าใช้จ่าย',
            html: `
            <p style="font-size: 14px;">คุณยืนยันการเชื่อมค่าใช้จ่ายจากระบบ PO และระบบเบิกหรือไม่?</p>
            `,
            // <p style="margin-bottom: 12px; font-size: 14px;">หากเชื่อมค่าใช้จ่ายจากระบบ PO แล้ว รายการที่ถูกเพิ่มมาจะถูกลบออกทั้งหมด</p>
            icon: 'warning',
            width: '550px',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'ยืนยัน',
            cancelButtonText: 'ยกเลิก',
        });

        // ถ้าผู้ใช้ไม่ยืนยัน ให้ยกเลิก
        if (!confirmResult.isConfirmed) {
            return;
        }

        // console.log('Sync PO');
        // swal loading start
        try {
            Swal.fire({
                title: 'กำลังดึงข้อมูล...',
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading(),
            });
            // fetchSyncPoData
            const response = await callApi<SyncPoResponse>(
                '/v1/maintenance-plan/sync-po',
                'POST',
                {
                    serviceReq_id: id
                }
            );

            console.log('Sync PO response:', response);
            if (response.success) {
                Swal.fire({
                    title: 'ดึงข้อมูลสำเร็จ!',
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                });
                // call fn fetchSyncPoData
                fetchSyncPoData();
            } else {
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: response.data?.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล',
                    icon: 'error',
                    confirmButtonText: 'ตกลง',
                });
            }
        } catch (error) {
            console.error('Error syncing PO:', error);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: 'เกิดข้อผิดพลาดในการดึงข้อมูล',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
        }
    };

    // เพิ่มรายการอุปกรณ์
    const handleAddExpense = async () => {
        // สร้าง options สำหรับ select หมวดสินค้า
        const categoryOptions = syncPoData.map((category) =>
            `<option value="${category.mainCate_id}">${category.mainCate_name}</option>`
        ).join('');

        const { value: formValues } = await Swal.fire({
            title: 'เพิ่มรายการ - รายการอุปกรณ์',
            html: `
                <div style="text-align: left; padding: 0 10px;">
                   
                    <div class="form-group">
                        <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                        <input id="equipment-name" class="compact-input" placeholder="ระบุชื่อรายการ" />
                    </div>

                    <div class="form-group">
                        <label class="form-label">หมวดสินค้า (Level 1)</label>
                        <select id="equipment-category" class="compact-input">
                            <option value="">-- เลือกหมวดสินค้า (Level 1) --</option>
                            ${categoryOptions}
                        </select>
                    </div>

                    <div class="form-group" id="subcategory-form-group">
                        <label class="form-label">หมวดสินค้า (Level 2)</label>
                        <select id="equipment-subcategory" class="compact-input" disabled>
                            <option value="">-- เลือกหมวดสินค้า (Level 1) ก่อน --</option>
                        </select>
                    </div>

                    <div class="form-group" id="level3-form-group">
                        <label class="form-label">หมวดสินค้า (Level 3)</label>
                        <select id="equipment-level3" class="compact-input" disabled>
                            <option value="">-- เลือกหมวดสินค้า (Level 2) ก่อน --</option>
                        </select>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="equipment-quantity" type="number" class="compact-input" placeholder="0" step="0.01" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">หน่วย</label>
                            <input id="equipment-unit" class="compact-input" placeholder="เช่น ตร.ว, ตร.ม" />
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">ประเภท</label>
                        <div style="display: flex; gap: 24px; align-items: center;">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="radio" name="equipment-type" id="equipment-type-material" value="material" checked style="width: 16px; height: 16px; cursor: pointer;" />
                                <span class="text-sm">ค่าวัสดุ</span>
                            </label>
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="radio" name="equipment-type" id="equipment-type-labor" value="labor" style="width: 16px; height: 16px; cursor: pointer;" />
                                <span class="text-sm">ค่าแรง</span>
                            </label>
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">ราคาต่อหน่วย (บาท) <span style="color: #ef4444;">*</span></label>
                        <input id="equipment-price" type="number" class="compact-input" placeholder="0.00" step="0.01" />
                    </div>
                </div>
            `,
            width: '500px',
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'เพิ่มรายการ',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#3085d6',
            customClass: {
                popup: 'compact-modal',
                title: 'compact-title'
            },
            didOpen: () => {
                const categorySelect = document.getElementById('equipment-category') as HTMLSelectElement;
                const subcategorySelect = document.getElementById('equipment-subcategory') as HTMLSelectElement;
                const level3Select = document.getElementById('equipment-level3') as HTMLSelectElement;
                if (!categorySelect || !subcategorySelect || !level3Select) return;

                const resetLevel3 = (text: string, disabled = true) => {
                    level3Select.innerHTML = '<option value=""></option>';
                    level3Select.options[0].text = text;
                    level3Select.disabled = disabled;
                };

                const populateSubcategory = () => {
                    const categoryId = categorySelect.value;
                    subcategorySelect.innerHTML = '<option value="">-- เลือกหมวดสินค้า (Level 2) --</option>';
                    subcategorySelect.disabled = true;
                    resetLevel3('-- เลือกหมวดสินค้า (Level 2) ก่อน --', true);

                    if (!categoryId) {
                        subcategorySelect.options[0].text = '-- เลือกหมวดสินค้า (Level 1) ก่อน --';
                        return;
                    }
                    const category = syncPoData.find(cat => cat.mainCate_id === Number(categoryId));
                    const l1Items = category?.l1_items || [];
                    if (l1Items.length > 0) {
                        subcategorySelect.disabled = false;
                        subcategorySelect.options[0].text = '-- เลือกหมวดสินค้า (Level 2) --';
                        l1Items.forEach((l1: SyncPoL1Item) => {
                            const opt = document.createElement('option');
                            opt.value = String(l1.cateL1_id);
                            opt.textContent = `${l1.mainCateL1_no} ${l1.cateL1_name}`;
                            subcategorySelect.appendChild(opt);
                        });
                    } else {
                        subcategorySelect.options[0].text = '-- ไม่มีหมวดสินค้า (Level 2) --';
                    }
                };

                const populateLevel3 = () => {
                    const categoryId = categorySelect.value;
                    const subcategoryId = subcategorySelect.value;
                    resetLevel3('-- เลือกหมวดสินค้า (Level 3) --', true);

                    if (!categoryId || !subcategoryId) {
                        resetLevel3('-- เลือกหมวดสินค้า (Level 2) ก่อน --', true);
                        return;
                    }
                    const category = syncPoData.find(cat => cat.mainCate_id === Number(categoryId));
                    const l1 = (category?.l1_items || []).find((x) => x.cateL1_id === Number(subcategoryId));
                    const l2Items = l1?.l2_items || [];
                    level3Select.innerHTML = '<option value="">-- เลือกหมวดสินค้า (Level 3) --</option>';
                    level3Select.disabled = true;
                    if (l2Items.length > 0) {
                        level3Select.disabled = false;
                        l2Items.forEach((l2: SyncPoL2Item) => {
                            const opt = document.createElement('option');
                            opt.value = String(l2.cate_id);
                            opt.textContent = `${l2.mainCate_no} ${l2.cate_name}`;
                            level3Select.appendChild(opt);
                        });
                    } else {
                        level3Select.options[0].text = '-- ไม่มีหมวดสินค้า (Level 3) --';
                    }
                };

                categorySelect.addEventListener('change', () => {
                    populateSubcategory();
                    populateLevel3();
                });
                subcategorySelect.addEventListener('change', populateLevel3);

                populateSubcategory();
            },
            preConfirm: () => {
                const categoryId = (document.getElementById('equipment-category') as HTMLSelectElement)?.value;
                const subcategoryId = (document.getElementById('equipment-subcategory') as HTMLSelectElement)?.value;
                const level3Id = (document.getElementById('equipment-level3') as HTMLSelectElement)?.value;
                const name = (document.getElementById('equipment-name') as HTMLInputElement)?.value;
                const quantity = parseFloat((document.getElementById('equipment-quantity') as HTMLInputElement)?.value || '0');
                const unit = (document.getElementById('equipment-unit') as HTMLInputElement)?.value;
                const type = (document.querySelector('input[name="equipment-type"]:checked') as HTMLInputElement)?.value || 'material';
                const price = parseFloat((document.getElementById('equipment-price') as HTMLInputElement)?.value || '0');

                if (!name) {
                    Swal.showValidationMessage('กรุณาระบุชื่อรายการ');
                    return false;
                }
                if (price <= 0) {
                    Swal.showValidationMessage('กรุณาระบุราคาต่อหน่วย');
                    return false;
                }

                const selectedCategory = syncPoData.find(cat => cat.mainCate_id === Number(categoryId));

                return {
                    categoryId: Number(categoryId) || 0,
                    subcategoryId: subcategoryId ? Number(subcategoryId) : 0,
                    level3Id: level3Id ? Number(level3Id) : 0,
                    categoryName: selectedCategory?.mainCate_name || '',
                    name,
                    quantity,
                    unit,
                    type,
                    price
                };
            },
        });

        if (formValues) {
            console.log('Add Expense Submit', formValues);
            // TODO: เพิ่ม logic การบันทึกข้อมูลที่นี่
            let reqData = {}
            if (formValues.categoryId != 0) {
                // รายการที่เพิ่มจะไปอยู่ภายใต้ mainCate_id นั้น (และ cateL1_id ถ้าเลือกหมวดสินค้ารอง)
                reqData = {
                    serviceReq_id: id,
                    mergeSameMainCate: true,
                    data: [
                        {
                            mainCate_name: formValues.categoryName,
                            mainCate_id: formValues.categoryId,
                            ...(formValues.subcategoryId ? { cateL1_id: formValues.subcategoryId } : {}),
                            ...(formValues.level3Id ? { cate_id: formValues.level3Id } : {}),
                            total_quantity: 0,
                            total_amount: 0,
                            products: [
                                {
                                    uuid: uuidv4(),
                                    ...(formValues.subcategoryId ? { cateL1_id: formValues.subcategoryId } : {}),
                                    ...(formValues.level3Id ? { cate_id: formValues.level3Id } : {}),
                                    partNum: formValues.type === 'material' ? 0 : 9999999,
                                    partDescription: formValues.name,
                                    orderQty: formValues.quantity,
                                    pricePerUnit: formValues.price,
                                    unit: formValues.unit,
                                    amount: formValues.quantity * formValues.price,
                                    vat: 0,
                                    remark: formValues.type,
                                    poRef: '',
                                    poId: ''
                                }
                            ]
                        }
                    ]
                };
            } else {
                // รายการที่เพิ่มจะไปอยู่ล่างสุดไม่อยู่ภายใต้ mainCate_id ไหนเลย
                const uuid = uuidv4();
                reqData = {
                    serviceReq_id: id,
                    mergeSameMainCate: false,
                    data: [
                        {
                            mainCate_name: '',
                            mainCate_id: 0,
                            total_quantity: 0,
                            total_amount: 0,
                            uuid: uuid,
                            products: [
                                {
                                    uuid: uuid,
                                    partNum: formValues.type === 'material' ? 0 : 9999999,
                                    partDescription: formValues.name,
                                    orderQty: formValues.quantity,
                                    pricePerUnit: formValues.price,
                                    unit: formValues.unit,
                                    amount: formValues.quantity * formValues.price,
                                    vat: 0,
                                    remark: formValues.type,
                                    poRef: '',
                                    poId: ''
                                }
                            ]
                        }
                    ]
                };

            }

            await callApi<SyncPoResponse>('/v1/maintenance-plan/add-sync-po-items', 'POST', reqData).then((response) => {
                console.log('Add Sync PO Items response:', response);
                if (response.success) {
                    Swal.fire({
                        title: 'เพิ่มรายการสำเร็จ!',
                        text: 'เพิ่มรายการสำเร็จ',
                        icon: 'success',
                        confirmButtonText: 'ตกลง',
                    }).then(() => {
                        fetchSyncPoData();
                    }).catch((err) => {
                        console.error('Error fetching sync PO data:', err);
                    });
                }
            }).catch((err) => {
                console.error('Error adding sync PO items:', err);
            });
        }
    }

    const renderActionButton = (mainCateId: number, product: SyncPoProduct, remark: string) => {
        if (product.uuid) {
            return <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => handleEditProduct(product, mainCateId)}
                    className="text-blue-600 hover:text-blue-800 transition-colors"
                    title="แก้ไขรายการ"
                >
                    <FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={() => handleDeleteProduct(product, mainCateId)}
                    className="text-red-500 hover:text-red-700 transition-colors"
                    title="ลบรายการ"
                >
                    <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                </button>
            </div>
        }
        return (
            <div className="flex flex-col">
                {remark && <span>{remark}</span>}
                {product.poStatus && (
                    <span className="text-orange-500 text-xs leading-tight">{product.poStatus}</span>
                )}
            </div>
        )
    }

    const handleEditProduct = async (product: SyncPoProduct, mainCateId: number) => {
        // หา category ที่ product นี้อยู่ (รองรับ l1_items และ products โดยตรง)
        const category = syncPoData.find(cat => {
            const products = getCategoryProducts(cat);
            return products.some(p => p.uuid === product.uuid);
        });

        // ค่า default หมวดสินค้า:
        // - ใช้จากตัว product ก่อน (กันกรณี API ผูก product ไปอยู่ใต้ l2_items ผิด)
        // - ถ้าไม่มีค่อย fallback ไป scan จากโครงสร้าง category/l1/l2
        let defaultSubcategoryId = Number((product as any)?.cateL1_id ?? 0) || 0;
        let defaultLevel3Id = Number((product as any)?.cate_id ?? 0) || 0;
        if ((!defaultSubcategoryId || defaultLevel3Id === 0) && category?.l1_items && category.l1_items.length > 0) {
            for (const l1 of category.l1_items) {
                if (l1.l2_items && l1.l2_items.length > 0) {
                    const l2Containing = l1.l2_items.find((l2) => (l2.products || []).some((p) => p.uuid === product.uuid));
                    if (l2Containing) {
                        if (!defaultSubcategoryId) defaultSubcategoryId = l1.cateL1_id ?? 0;
                        if (!defaultLevel3Id) defaultLevel3Id = l2Containing.cate_id ?? 0;
                        break;
                    }
                }
                if ((l1.products || []).some((p) => p.uuid === product.uuid)) {
                    if (!defaultSubcategoryId) defaultSubcategoryId = l1.cateL1_id ?? 0;
                    // ถ้าอยู่ใน l1.products โดยตรง ให้ level3 เป็น 0
                    if (!defaultLevel3Id) defaultLevel3Id = 0;
                    break;
                }
            }
        }

        // สร้าง options สำหรับ select หมวดสินค้า
        const categoryOptions = syncPoData.map((cat) =>
            `<option value="${cat.mainCate_id}" ${category?.mainCate_id === cat.mainCate_id ? 'selected' : ''}>${cat.mainCate_name}</option>`
        ).join('');

        // กำหนดค่าเริ่มต้น
        const defaultType = product.partNum === 9999999 ? 'labor' : 'material';
        const defaultCategoryId = category?.mainCate_id || 0;

        const { value: formValues } = await Swal.fire({
            title: 'แก้ไขรายการ - รายการอุปกรณ์',
            html: `
              <div style="text-align: left; padding: 0 10px;">
                 
                  <div class="form-group">
                      <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                      <input id="equipment-name" class="compact-input" placeholder="ระบุชื่อรายการ" value="${(product.partDescription || '').replace(/"/g, '&quot;')}" />
                  </div>

                   <div class="form-group">
                      <label class="form-label">หมวดสินค้า (Level 1)</label>
                      <select id="equipment-category" class="compact-input">
                          <option value="">-- เลือกหมวดสินค้า (Level 1) --</option>
                          ${categoryOptions}
                      </select>
                  </div>

                  <div class="form-group" id="subcategory-form-group">
                      <label class="form-label">หมวดสินค้า (Level 2)</label>
                      <select id="equipment-subcategory" class="compact-input" disabled>
                          <option value="">-- เลือกหมวดสินค้า (Level 1) ก่อน --</option>
                      </select>
                  </div>

                  <div class="form-group" id="level3-form-group">
                      <label class="form-label">หมวดสินค้า (Level 3)</label>
                      <select id="equipment-level3" class="compact-input" disabled>
                          <option value="">-- เลือกหมวดสินค้า (Level 2) ก่อน --</option>
                      </select>
                  </div>

                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                      <div class="form-group">
                          <label class="form-label">ปริมาณ</label>
                          <input id="equipment-quantity" type="number" class="compact-input" placeholder="0" step="0.01" value="${product.orderQty || 0}" />
                      </div>
                      <div class="form-group">
                          <label class="form-label">หน่วย</label>
                          <input id="equipment-unit" class="compact-input" placeholder="เช่น ตร.ว, ตร.ม" value="${(product.unit || '').replace(/"/g, '&quot;')}" />
                      </div>
                  </div>
                  <div class="form-group">
                      <label class="form-label">ประเภท</label>
                      <div style="display: flex; gap: 24px; align-items: center;">
                          <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                              <input type="radio" name="equipment-type" id="equipment-type-material" value="material" ${defaultType === 'material' ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                              <span class="text-sm">ค่าวัสดุ</span>
                          </label>
                          <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                              <input type="radio" name="equipment-type" id="equipment-type-labor" value="labor" ${defaultType === 'labor' ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                              <span class="text-sm">ค่าแรง</span>
                          </label>
                      </div>
                  </div>
                  <div class="form-group">
                      <label class="form-label">ราคาต่อหน่วย (บาท) <span style="color: #ef4444;">*</span></label>
                      <input id="equipment-price" type="number" class="compact-input" placeholder="0.00" step="0.01" value="${product.pricePerUnit || 0}" />
                  </div>
              </div>
          `,
            width: '500px',
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'บันทึก',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#3085d6',
            customClass: {
                popup: 'compact-modal',
                title: 'compact-title'
            },
            didOpen: () => {
                const categorySelect = document.getElementById('equipment-category') as HTMLSelectElement;
                const subcategorySelect = document.getElementById('equipment-subcategory') as HTMLSelectElement;
                const level3Select = document.getElementById('equipment-level3') as HTMLSelectElement;
                if (!categorySelect || !subcategorySelect || !level3Select) return;

                const resetLevel3 = (text: string, disabled = true) => {
                    level3Select.innerHTML = '<option value=""></option>';
                    level3Select.options[0].text = text;
                    level3Select.disabled = disabled;
                };

                const populateSubcategory = () => {
                    const categoryId = categorySelect.value;
                    subcategorySelect.innerHTML = '<option value="">-- เลือกหมวดสินค้า (Level 2) --</option>';
                    subcategorySelect.disabled = true;
                    resetLevel3('-- เลือกหมวดสินค้า (Level 2) ก่อน --', true);
                    if (!categoryId) {
                        subcategorySelect.options[0].text = '-- เลือกหมวดสินค้า (Level 1) ก่อน --';
                        return;
                    }
                    const cat = syncPoData.find((c) => c.mainCate_id === Number(categoryId));
                    const l1Items = cat?.l1_items || [];
                    if (l1Items.length > 0) {
                        subcategorySelect.disabled = false;
                        subcategorySelect.options[0].text = '-- เลือกหมวดสินค้า (Level 2) --';
                        l1Items.forEach((l1: SyncPoL1Item) => {
                            const opt = document.createElement('option');
                            opt.value = String(l1.cateL1_id);
                            opt.textContent = `${l1.mainCateL1_no} ${l1.cateL1_name}`;
                            if (Number(categoryId) === defaultCategoryId && l1.cateL1_id === defaultSubcategoryId) {
                                opt.selected = true;
                            }
                            subcategorySelect.appendChild(opt);
                        });
                    } else {
                        subcategorySelect.options[0].text = '-- ไม่มีหมวดสินค้า (Level 2) --';
                    }
                };

                const populateLevel3 = () => {
                    const categoryId = categorySelect.value;
                    const subcategoryId = subcategorySelect.value;
                    resetLevel3('-- เลือกหมวดสินค้า (Level 3) --', true);

                    if (!categoryId || !subcategoryId) {
                        resetLevel3('-- เลือกหมวดสินค้า (Level 2) ก่อน --', true);
                        return;
                    }

                    const cat = syncPoData.find((c) => c.mainCate_id === Number(categoryId));
                    const l1 = (cat?.l1_items || []).find((x) => x.cateL1_id === Number(subcategoryId));
                    const l2Items = l1?.l2_items || [];

                    level3Select.innerHTML = '<option value="">-- เลือกหมวดสินค้า (Level 3) --</option>';
                    level3Select.disabled = true;
                    if (l2Items.length > 0) {
                        level3Select.disabled = false;
                        l2Items.forEach((l2: SyncPoL2Item) => {
                            const opt = document.createElement('option');
                            opt.value = String(l2.cate_id);
                            opt.textContent = `${l2.mainCate_no} ${l2.cate_name}`;
                            if (
                                Number(categoryId) === defaultCategoryId &&
                                Number(subcategoryId) === defaultSubcategoryId &&
                                l2.cate_id === defaultLevel3Id
                            ) {
                                opt.selected = true;
                            }
                            level3Select.appendChild(opt);
                        });
                    } else {
                        level3Select.options[0].text = '-- ไม่มีหมวดสินค้า (Level 3) --';
                    }
                };

                categorySelect.addEventListener('change', () => {
                    populateSubcategory();
                    populateLevel3();
                });
                subcategorySelect.addEventListener('change', populateLevel3);

                populateSubcategory();
                populateLevel3();
            },
            preConfirm: () => {
                const categoryId = (document.getElementById('equipment-category') as HTMLSelectElement)?.value;
                const subcategoryId = (document.getElementById('equipment-subcategory') as HTMLSelectElement)?.value;
                const level3Id = (document.getElementById('equipment-level3') as HTMLSelectElement)?.value;
                const name = (document.getElementById('equipment-name') as HTMLInputElement)?.value;
                const quantity = parseFloat((document.getElementById('equipment-quantity') as HTMLInputElement)?.value || '0');
                const unit = (document.getElementById('equipment-unit') as HTMLInputElement)?.value;
                const type = (document.querySelector('input[name="equipment-type"]:checked') as HTMLInputElement)?.value || 'material';
                const price = parseFloat((document.getElementById('equipment-price') as HTMLInputElement)?.value || '0');

                if (!name) {
                    Swal.showValidationMessage('กรุณาระบุชื่อรายการ');
                    return false;
                }
                if (price <= 0) {
                    Swal.showValidationMessage('กรุณาระบุราคาต่อหน่วย');
                    return false;
                }

                const selectedCategory = syncPoData.find(cat => cat.mainCate_id === Number(categoryId));

                return {
                    uuid: product.uuid,
                    categoryId: Number(categoryId) || 0,
                    subcategoryId: subcategoryId ? Number(subcategoryId) : 0,
                    level3Id: level3Id ? Number(level3Id) : 0,
                    categoryName: selectedCategory?.mainCate_name || '',
                    name,
                    quantity,
                    unit,
                    type,
                    price
                };
            },
        });

        if (formValues) {
            console.log('Edit Expense Submit', formValues);
            const originalCategoryId = Number(mainCateId ?? defaultCategoryId ?? 0) || 0;
            const originalSubcategoryId = Number(defaultSubcategoryId ?? 0) || 0;
            const originalLevel3Id = Number(defaultLevel3Id ?? 0) || 0;
            const targetCategoryId = Number(formValues.categoryId ?? 0) || 0;
            const targetSubcategoryId = Number(formValues.subcategoryId ?? 0) || 0;
            const targetLevel3Id = Number(formValues.level3Id ?? 0) || 0;

            const poRef = (product as any)?.poRef ?? '';
            const poId = (product as any)?.poId ?? '';
            const vat = Number((product as any)?.vat ?? 0) || 0;

            // รักษา partNum เดิมของวัสดุ (ฟอร์มไม่มีฟิลด์ partNum) — ถ้าเป็น material และ product มี partNum ที่ไม่ใช่ค่าแรง ให้ใช้ค่าจาก product
            const resolvedPartNum =
                formValues.type === 'material'
                    ? (product?.partNum !== undefined && product?.partNum !== null && Number(product?.partNum) !== 9999999
                        ? product.partNum
                        : 0)
                    : 9999999;
            const updatePayload = {
                partDescription: formValues.name,
                orderQty: formValues.quantity,
                pricePerUnit: formValues.price,
                unit: formValues.unit,
                amount: formValues.quantity * formValues.price,
                partNum: resolvedPartNum,
                vat,
                remark: formValues.type,
                poRef,
                poId,
            };

            const showSuccess = async () => {
                await Swal.fire({
                    title: 'แก้ไขรายการสำเร็จ!',
                    text: 'แก้ไขรายการสำเร็จ',
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                });
                fetchSyncPoData();
            };

            const showError = async (text: string) => {
                await Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text,
                    icon: 'error',
                    confirmButtonText: 'ตกลง',
                });
            };

            try {
                // ถ้ามีการเปลี่ยนหมวดสินค้า/หมวดสินค้ารอง ให้ทำแบบเดียวกับ "เพิ่มรายการ" (add แล้วลบของเดิม)
                const isMove =
                    targetCategoryId !== originalCategoryId ||
                    targetSubcategoryId !== originalSubcategoryId ||
                    targetLevel3Id !== originalLevel3Id;

                if (isMove) {
                    // ย้ายหมวด (Level 1/2/3): ทำแบบ "ลบก่อน แล้วค่อย add กลับเข้าเป้าหมาย" ด้วย uuid เดิม
                    // เพื่อให้ผู้ใช้เห็นเป็น "ย้าย" ไม่ใช่ "เพิ่มใหม่" และป้องกันกรณี uuid เปลี่ยนแล้วหาของเดิมไม่เจอ
                    const delUrl = originalCategoryId !== 0 ? '/v1/maintenance-plan/delete-product' : '/v1/maintenance-plan/delete-main-category';
                    const delReqData: any = {
                        serviceReq_id: id,
                        mainCate_id: originalCategoryId,
                        ...(originalSubcategoryId ? { cateL1_id: originalSubcategoryId } : {}),
                        ...(originalLevel3Id ? { cate_id: originalLevel3Id } : {}),
                        uuid: formValues.uuid,
                    };
                    const delRes = await callApi<SyncPoResponse>(delUrl, 'POST', delReqData);
                    if (!delRes?.success) {
                        await showError('ไม่สามารถลบรายการเดิมเพื่อทำการย้ายหมวดได้');
                        return;
                    }

                    // 2) add เข้าเป้าหมาย (uuid เดิม)
                    const addUrl = '/v1/maintenance-plan/add-sync-po-items';
                    const addReqData =
                        targetCategoryId !== 0
                            ? {
                                serviceReq_id: id,
                                mergeSameMainCate: true,
                                data: [
                                    {
                                        mainCate_name: formValues.categoryName || '',
                                        mainCate_id: targetCategoryId,
                                        ...(targetSubcategoryId ? { cateL1_id: targetSubcategoryId } : {}),
                                        ...(targetLevel3Id ? { cate_id: targetLevel3Id } : {}),
                                        total_quantity: 0,
                                        total_amount: 0,
                                        products: [
                                            {
                                                uuid: formValues.uuid,
                                                ...(targetSubcategoryId ? { cateL1_id: targetSubcategoryId } : {}),
                                                ...(targetLevel3Id ? { cate_id: targetLevel3Id } : {}),
                                                ...updatePayload,
                                                poStatus: (product as any)?.poStatus ?? '',
                                            },
                                        ],
                                    },
                                ],
                            }
                            : {
                                serviceReq_id: id,
                                mergeSameMainCate: false,
                                data: [
                                    {
                                        mainCate_name: '',
                                        mainCate_id: 0,
                                        total_quantity: 0,
                                        total_amount: 0,
                                        uuid: formValues.uuid,
                                        products: [
                                            {
                                                uuid: formValues.uuid,
                                                ...(targetSubcategoryId ? { cateL1_id: targetSubcategoryId } : {}),
                                                ...(targetLevel3Id ? { cate_id: targetLevel3Id } : {}),
                                                ...updatePayload,
                                                poStatus: (product as any)?.poStatus ?? '',
                                            },
                                        ],
                                    },
                                ],
                            };

                    const addRes = await callApi<SyncPoResponse>(addUrl, 'POST', addReqData);
                    if (!addRes?.success) {
                        // rollback: พยายาม add กลับเข้า "ต้นทาง" เพื่อไม่ให้ข้อมูลหาย
                        try {
                            const rollbackReqData =
                                originalCategoryId !== 0
                                    ? {
                                        serviceReq_id: id,
                                        mergeSameMainCate: true,
                                        data: [
                                            {
                                                mainCate_name: category?.mainCate_name || '',
                                                mainCate_id: originalCategoryId,
                                                ...(originalSubcategoryId ? { cateL1_id: originalSubcategoryId } : {}),
                                                ...(originalLevel3Id ? { cate_id: originalLevel3Id } : {}),
                                                total_quantity: 0,
                                                total_amount: 0,
                                                products: [
                                                    {
                                                        uuid: formValues.uuid,
                                                        ...(originalSubcategoryId ? { cateL1_id: originalSubcategoryId } : {}),
                                                        ...(originalLevel3Id ? { cate_id: originalLevel3Id } : {}),
                                                        ...updatePayload,
                                                        poStatus: (product as any)?.poStatus ?? '',
                                                    },
                                                ],
                                            },
                                        ],
                                    }
                                    : {
                                        serviceReq_id: id,
                                        mergeSameMainCate: false,
                                        data: [
                                            {
                                                mainCate_name: '',
                                                mainCate_id: 0,
                                                total_quantity: 0,
                                                total_amount: 0,
                                                uuid: formValues.uuid,
                                                products: [
                                                    {
                                                        uuid: formValues.uuid,
                                                        ...updatePayload,
                                                        poStatus: (product as any)?.poStatus ?? '',
                                                    },
                                                ],
                                            },
                                        ],
                                    };
                            await callApi<SyncPoResponse>(addUrl, 'POST', rollbackReqData as any);
                        } catch (e) {
                            console.error('Rollback move failed:', e);
                        }
                        await showError('ไม่สามารถบันทึกการย้ายหมวดสินค้าได้');
                        fetchSyncPoData();
                        return;
                    }

                    await showSuccess();
                    return;
                }

                // ไม่ได้ย้ายหมวด: อัปเดตด้วย update-product / update-main-category
                if (targetCategoryId !== 0) {
                    // หมายเหตุ: API update-product มีบางเคสที่ไปอัปเดตหลายรายการใน Level เดียวกัน
                    // เพื่อให้แก้เฉพาะ "1 รายการ" แน่นอน → ใช้วิธี replace (delete แล้ว add กลับ) ด้วย uuid เดิม
                    const addUrl = '/v1/maintenance-plan/add-sync-po-items';
                    const delUrl = '/v1/maintenance-plan/delete-product';

                    const originalPayload = {
                        partDescription: product.partDescription,
                        orderQty: product.orderQty,
                        pricePerUnit: product.pricePerUnit,
                        unit: product.unit,
                        amount:
                            Number((product as any)?.amount ?? 0) ||
                            (Number(product.orderQty ?? 0) || 0) * (Number(product.pricePerUnit ?? 0) || 0),
                        partNum: product.partNum,
                        vat: Number((product as any)?.vat ?? 0) || 0,
                        remark: (product as any)?.remark ?? '',
                        poRef: (product as any)?.poRef ?? '',
                        poId: (product as any)?.poId ?? '',
                    };

                    const delReqData: any = {
                        serviceReq_id: id,
                        mainCate_id: originalCategoryId,
                        ...(originalSubcategoryId ? { cateL1_id: originalSubcategoryId } : {}),
                        ...(originalLevel3Id ? { cate_id: originalLevel3Id } : {}),
                        uuid: formValues.uuid,
                    };
                    const delRes = await callApi<SyncPoResponse>(delUrl, 'POST', delReqData);
                    if (!delRes?.success) {
                        await showError('ไม่สามารถลบรายการเดิมเพื่อทำการแก้ไขได้');
                        return;
                    }

                    const addReqData: any = {
                        serviceReq_id: id,
                        mergeSameMainCate: true,
                        data: [
                            {
                                mainCate_name: formValues.categoryName || category?.mainCate_name || '',
                                mainCate_id: targetCategoryId,
                                ...(targetSubcategoryId ? { cateL1_id: targetSubcategoryId } : {}),
                                ...(targetLevel3Id ? { cate_id: targetLevel3Id } : {}),
                                total_quantity: 0,
                                total_amount: 0,
                                products: [
                                    {
                                        uuid: formValues.uuid,
                                        ...(targetSubcategoryId ? { cateL1_id: targetSubcategoryId } : {}),
                                        ...(targetLevel3Id ? { cate_id: targetLevel3Id } : {}),
                                        ...updatePayload,
                                        poStatus: (product as any)?.poStatus ?? '',
                                    },
                                ],
                            },
                        ],
                    };

                    const addRes = await callApi<SyncPoResponse>(addUrl, 'POST', addReqData);
                    if (!addRes?.success) {
                        // rollback: add กลับค่าเดิม (กันข้อมูลหาย)
                        try {
                            const rollbackReqData: any = {
                                serviceReq_id: id,
                                mergeSameMainCate: true,
                                data: [
                                    {
                                        mainCate_name: category?.mainCate_name || '',
                                        mainCate_id: originalCategoryId,
                                        ...(originalSubcategoryId ? { cateL1_id: originalSubcategoryId } : {}),
                                        ...(originalLevel3Id ? { cate_id: originalLevel3Id } : {}),
                                        total_quantity: 0,
                                        total_amount: 0,
                                        products: [
                                            {
                                                uuid: formValues.uuid,
                                                ...(originalSubcategoryId ? { cateL1_id: originalSubcategoryId } : {}),
                                                ...(originalLevel3Id ? { cate_id: originalLevel3Id } : {}),
                                                ...originalPayload,
                                                poStatus: (product as any)?.poStatus ?? '',
                                            },
                                        ],
                                    },
                                ],
                            };
                            await callApi<SyncPoResponse>(addUrl, 'POST', rollbackReqData);
                        } catch (e) {
                            console.error('Rollback edit failed:', e);
                        }
                        await showError('ไม่สามารถแก้ไขรายการได้');
                        fetchSyncPoData();
                        return;
                    }

                    await showSuccess();
                } else {
                    const url = '/v1/maintenance-plan/update-main-category';
                    const reqData: any = {
                        serviceReq_id: id,
                        uuid: formValues.uuid,
                        update_data: {
                            mainCate_name: '',
                            products: [
                                {
                                    uuid: formValues.uuid,
                                    ...updatePayload,
                                    poStatus: (product as any)?.poStatus ?? '',
                                },
                            ],
                        },
                    };
                    const res = await callApi<SyncPoResponse>(url, 'POST', reqData);
                    if (!res?.success) {
                        await showError('ไม่สามารถแก้ไขรายการได้');
                        return;
                    }
                    await showSuccess();
                }
            } catch (err) {
                console.error('Error updating sync PO items:', err);
                await Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: 'ไม่สามารถแก้ไขรายการได้',
                    icon: 'error',
                    confirmButtonText: 'ตกลง',
                });
            }
        }
    }

    const handleDeleteProduct = async (product: SyncPoProduct, mainCateId: number) => {
        const result = await Swal.fire({
            title: 'ยืนยันการลบ',
            html: `
      <p>คุณต้องการลบรายการ "<strong>${product.partDescription || ''}</strong>" หรือไม่?</p>
    `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'ใช่, ลบเลย',
            cancelButtonText: 'ยกเลิก',
        });

        if (!result.isConfirmed) {
            return;
        }

        let reqData = {
            serviceReq_id: id,
            mainCate_id: 0,
            uuid: product.uuid
        }
        let url = '/v1/maintenance-plan/delete-main-category'
        if (mainCateId !== 0) {
            reqData.mainCate_id = mainCateId;
            url = '/v1/maintenance-plan/delete-product'
        }

        await callApi<SyncPoResponse>(url, 'POST', reqData).then((response) => {
            console.log('Delete product response:', response);
            if (response.success) {
                Swal.fire({
                    title: 'ลบรายการสำเร็จ!',
                    text: 'ลบรายการสำเร็จ',
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                }).then(() => {
                    fetchSyncPoData();
                }).catch((err) => {
                    console.error('Error fetching sync PO data:', err);
                });
            }
            return true;
        }).catch((err) => {
            console.error('Error deleting product:', err);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: 'ไม่สามารถลบรายการได้',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
            return false;
        });
    }
    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Get user running_no from localStorage
        const userData = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
        const userRunningNo = userData ? JSON.parse(userData).running_no : null;

        if (!repairRequestData) {
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: 'ไม่พบข้อมูลการแจ้งซ่อม',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
            return;
        }

        const serviceReqId = repairRequestData.serviceReq_id;
        const ticketNo = repairRequestData.ticket_no;

        try {
            // Case 1: Normal save (no checkboxes checked)
            // if (!acceptTerms && !acceptTermsEdit) {
            //     // Handle normal save - keep existing behavior or implement normal save logic
            //     Swal.fire({
            //         title: 'บันทึกสำเร็จ!',
            //         text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
            //         icon: 'success',
            //         confirmButtonText: 'ตกลง',
            //     }).then(() => {
            //         // Navigate back to the list page
            //         router.push('/BOQ-administration-director-check');
            //     });
            //     return;
            // }

            // Validate required fields when buildingType === 3 (ดำเนินการแล้วเสร็จ)
            if (buildingType === 3) {
                if (!actualStartDateObj || !actualEndDateObj) {
                    Swal.fire({
                        title: 'เกิดข้อผิดพลาด!',
                        text: 'กรุณาระบุวันที่เริ่มต้นและวันที่สิ้นสุด',
                        icon: 'error',
                        confirmButtonText: 'ตกลง',
                    });
                    return;
                }
            }

            // Save project close data สำหรับทุกสถานะโครงการ
            // Format: YYYY-MM-DD HH:mm:ss (สำหรับ buildingType === 3)
            const actualStartDateFormatted = actualStartDateObj
                ? actualStartDateObj.format('YYYY-MM-DD HH:mm:ss')
                : '';
            const actualEndDateFormatted = actualEndDateObj
                ? actualEndDateObj.format('YYYY-MM-DD HH:mm:ss')
                : '';

            // คำนวณผลรวมทั้งสิ้น (ใช้ค่าจากแถวรวมเดิม)
            const projectTotal = calculateGrandTotal(); // จากแถวรวมในแท็บ "ประมาณการ"
            const syncPoTotal = calculateSyncPoTotal(); // จากแถวรวมในแท็บ "ค่าใช้จ่ายจริง"
            const totalAll = projectTotal + syncPoTotal; // ผลรวมทั้งสิ้น

            console.log('ผลรวมทั้งสิ้น:', {
                projectTotal: projectTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                syncPoTotal: syncPoTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                totalAll: totalAll.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            });

            let reqCloseServiceReq: any = {
                serviceReq_id: serviceReqId,
                projectStatus_id: buildingType,
                close_remark: closeRemark || '',
                actual_remark: actualRemark || '',
                actual_start_date: actualStartDateFormatted,
                actual_end_date: actualEndDateFormatted,
                actual_days: Number(actualWorkDays) || 0,
                actual_cost: syncPoTotal, // เพิ่มผลรวมทั้งสิ้นใน request
            };

            await callApi('/v1/brc/close-servicereq', 'POST', reqCloseServiceReq);

            Swal.fire({
                title: 'บันทึกสำเร็จ!',
                text: 'บันทึกข้อมูลปิดโครงการเรียบร้อยแล้ว',
                icon: 'success',
                confirmButtonText: 'ตกลง',
            }).then(() => {
                router.push('/BOQ-administration-director-check');
            });
        } catch (error: any) {
            console.error('Error saving data:', error);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: error.response?.data?.message || error.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
        }
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/BOQ-administration-director-check');
    };

    // Handle checkbox approval - เลือกได้อย่างใดอย่างหนึ่ง และยกเลิกได้
    const handleAcceptTermsEditChange = (value: boolean) => {
        if (value) {
            // ถ้าติ๊ก "ส่งกลับแก้ไข" -> ยกเลิก "ส่งอนุมัติ"
            setAcceptTermsEdit(true);
            setAcceptTerms(false);
        } else {
            // ถ้าคลิกซ้ำเพื่อยกเลิก
            setAcceptTermsEdit(false);
            setEditReason(''); // Clear เหตุผลเมื่อยกเลิก
        }
    };

    const handleAcceptTermsChange = (value: boolean) => {
        if (value) {
            // ถ้าติ๊ก "ส่งอนุมัติ" -> ยกเลิก "ส่งกลับแก้ไข"
            setAcceptTerms(true);
            setAcceptTermsEdit(false);
            setEditReason(''); // Clear เหตุผลเมื่อเลือกอนุมัติ
        } else {
            // ถ้าคลิกซ้ำเพื่อยกเลิก
            setAcceptTerms(false);
        }
    };

    // Focus TextArea เมื่อเลือก "ส่งกลับแก้ไข"
    useEffect(() => {
        if (acceptTermsEdit && editReasonRef.current) {
            setTimeout(() => {
                editReasonRef.current?.focus();
            }, 100);
        }
    }, [acceptTermsEdit]);

    const handleAddProblem = () => {
        if (equipmentDetails) {
            setProblemDetails([
                ...problemDetails,
                { ...newProblem, id: problemDetails.length + 1, equipment: equipmentDetails },
            ]);
            setNewProblem({ id: 0, equipment: null, description: '', additionalDetails: '', type: 'boq' });
        }
    };

    const handleDeleteProblem = (id: number | string) => {
        setProblemDetails(problemDetails.filter((item) => item.id !== id));
    };

    //   const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    //     if (event.target.files) {
    //       setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
    //     }
    //   };

    //   const removeFile = (index: number | string) => {
    //     setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
    //   };
    // สร้าง mock data สำหรับแสดงผลใน stepper
    const getServiceRequestSteps = (): StepData[] => {
        const stepDone = repairRequestData?.step_done || 0;

        return [
            {
                stepNumber: 1,
                title: "แจ้งซ่อม",
                name: repairRequestData?.create_by_name || undefined,
                position: repairRequestData?.part_name ? `(${repairRequestData.part_name})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.create_date),
                isActive: stepDone >= 1,
            },
            {
                stepNumber: 2,
                title: "ผู้จัดการฝ่าย",
                name: repairRequestData?.approve_by_name_step2 || undefined,
                position: repairRequestData?.part_name_step2 ? `(${repairRequestData.part_name_step2})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step2),
                isActive: stepDone >= 2,
            },
            {
                stepNumber: 3,
                title: "มอบหมายงานวิศวกร",
                name: repairRequestData?.approve_by_name_step3 || undefined,
                position: repairRequestData?.part_name_step3 ? `(${repairRequestData.part_name_step3})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step3),
                isActive: stepDone >= 3,
            },
            {
                stepNumber: 4,
                title: "วิศวกรบันทึก BOQ",
                name: repairRequestData?.engineer_name || undefined,
                position: repairRequestData?.part_name_engineer ? `(${repairRequestData.part_name_engineer})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.get_job_date),
                isActive: stepDone >= 4,
            },
            {
                stepNumber: 5,
                title: "ผู้จัดการฝ่ายอนุมัติ BOQ",
                name: repairRequestData?.approve_by_name_step5 || undefined,
                position: repairRequestData?.part_name_step5 ? `(${repairRequestData.part_name_step5})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step5),
                isActive: stepDone >= 5,
            },
            {
                stepNumber: 6,
                title: "MD อนุมัติ BOQ",
                name: repairRequestData?.approve_by_name_step6 || undefined,
                position: repairRequestData?.part_name_step6 ? `(${repairRequestData.part_name_step6})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step6),
                isActive: stepDone >= 6,
            },
        ];
    };

    const serviceRequestSteps = getServiceRequestSteps();

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ปิดโครงการ"
                pageName={[
                    'งานซ่อมอาคารและก่อสร้าง',
                    'ปิดโครงการ'
                ]}
                paths={['', '']}
            />

            <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
                <DynamicStepper steps={serviceRequestSteps} />
            </div>
            <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        {/* ข้อมูลผู้แจ้งซ่อม */}
                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-orange-100">ข้อมูลผู้แจ้งซ่อม</h2>
                            {/* Hidden inputs to store data */}
                            <input type="hidden" name="employeeName" value={employeeInfo?.create_by_name || ''} />
                            <input type="hidden" name="employeeId" value={employeeInfo?.empCode || ''} />
                            <input type="hidden" name="employeePosition" value={employeeInfo?.positions ?? ''} />
                            <input type="hidden" name="employeeCompany" value={employeeInfo?.company_name || ''} />
                            <input type="hidden" name="employeeDivision" value={employeeInfo?.part_name || ''} />
                            <input type="hidden" name="employeeSection" value={employeeInfo?.department_name || ''} />
                            <input type="hidden" name="employeeDepartmentGroup" value={employeeInfo?.departmentGroup || ''} />

                            {/* Clean text display of user information */}
                            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                <div className="mb-1 py-1">
                                    <span className="text-sm font-medium text-gray-700">ชื่อผู้แจ้งซ่อม:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.create_by_name || '-'}</span>
                                </div>
                                <div className="py-1 flex">
                                    <div className="mr-6">
                                        <span className="text-sm font-medium text-gray-700">รหัสพนักงาน:</span>
                                        <span className="ml-2 text-sm text-gray-900">{employeeInfo?.empCode || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="text-sm font-medium text-gray-700">ตำแหน่ง:</span>
                                        <span className="ml-2 text-sm text-gray-900">{employeeInfo?.positions || '-'}</span>
                                    </div>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">บริษัท:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.company_name || '-'}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">ฝ่าย:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.part_name || '-'}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">แผนก:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.department_name || '-'}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">หน่วยงาน:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.departmentGroup || '-'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                                <span>ส่วนที่ 1 : ข้อมูลโครงการ</span>
                                <span className="border-2 bg-red-50 border-red-500 px-2 py-2 rounded-sm"> สถานะ : {getServiceStatusByRunningNo(repairRequestData?.serviceStatus_id as number)?.serviceStatus_name || '-'}</span>
                            </h2>

                            {/* Hidden inputs to store project data */}
                            <input type="hidden" name="formattedCurrentDate" value={formattedCurrentDate} />
                            <input type="hidden" name="equipmentType" value={equipmentType} />
                            <input type="hidden" name="selectedProject" value={selectedProject} />
                            <input type="hidden" name="projectDetails" value={newProblem.additionalDetails} />

                            {/* Project Information Display */}
                            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                <div className="py-1">
                                    <div>
                                        <span className="text-sm font-bold text-gray-700">วันที่แจ้งซ่อม:</span>
                                        <span className="ml-2 text-sm text-gray-900">
                                            {formatThaiDateWithFullMonth(repairRequestData?.create_date) || '-'}
                                        </span>
                                    </div>
                                    <div className="mt-1">
                                        <span className="text-sm font-bold text-green-600">เลขที่แจ้งซ่อม:</span>
                                        <span className="ml-2 text-sm text-gray-900">{repairRequestData?.ticket_no || '-'}</span>
                                    </div>


                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-bold text-gray-700">สถานะโครงการ:</span>
                                    <div className="ml-2 inline-block" style={{ minWidth: '150px' }}>
                                        <Select2
                                            options={buildingTypeOptions}
                                            value={buildingType.toString()}
                                            onChange={(value) => setBuildingType(Number(value))}
                                            isClearable={false}
                                        />
                                    </div>
                                </div>

                            </div>

                            {/* Grid 2 columns: โครงการ และ ประมาณการระยะเวลาทำงาน */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
                                {/* ฝั่งซ้าย: โครงการ */}
                                <div>
                                    <div className="py-1">
                                        <div className="px-2 py-2 bg-gray-50 border border-gray-200 flex items-center gap-2">
                                            <span className="text-sm font-bold text-gray-700">โครงการ:<span className="text-red-500">*</span></span>
                                            <div className="flex-1 min-w-[250px]">
                                                <Select2
                                                    value={selectedProject}
                                                    onChange={(value) => setSelectedProject(value)}
                                                    className="w-full"
                                                    fetchOptions={fetchProjectsData}
                                                    isSearchable={true}
                                                    placeholder="เลือกโครงการ"
                                                    required={false}
                                                    disabled={true}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="py-1">
                                        <div className="px-2 py-2 bg-green-50 border border-green-200 flex items-center gap-2">
                                            <span className="text-sm font-bold text-gray-700">บริษัท:</span>
                                            <div className="flex-1 min-w-[250px]">
                                                {/* <span className="ml-2 text-sm text-gray-900">{repairRequestData?.bill_company_name || '-'}</span> */}
                                                <Select2
                                                    value={employeeInfo?.company_id ?? ''}
                                                    disabled={true}
                                                    onChange={(value) => {
                                                        setEmployeeInfo((prevData) => ({
                                                            ...prevData,
                                                            company_id: value,
                                                        }));
                                                    }}
                                                    className="w-full"
                                                    fetchOptions={fetchCompaniesData}
                                                    isSearchable={true}
                                                    placeholder="เลือกบริษัท"
                                                    required={false}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-2">
                                        <h3 className="text-sm font-bold text-gray-700 mb-1">รายละเอียดของปัญหาที่แจ้งซ่อม:</h3>
                                        <div className="space-y-2">
                                            {repairOptions.length > 0 ? (
                                                repairOptions.map((item) => {
                                                    const isChecked = repairItems.some((i) => i.id === item.id ||
                                                        i.id.replace(/[ID]$/i, '') === item.id.replace(/[ID]$/i, ''));
                                                    return (
                                                        <div key={item.id} className="flex items-start gap-4">
                                                            <div className="flex items-center min-w-[400px]">
                                                                <input
                                                                    id={`opt-${item.id}`}
                                                                    type="checkbox"
                                                                    disabled={true}
                                                                    checked={isChecked}
                                                                    className="h-4 w-4 rounded border-gray-300"
                                                                />
                                                                <label htmlFor={`opt-${item.id}`} className="ml-2 text-sm text-gray-700">
                                                                    {item.text}
                                                                </label>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            ) : (
                                                <div className="text-sm text-gray-500">ไม่มีรายการ</div>
                                            )}
                                        </div>
                                        <textarea
                                            className="mt-1 w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-base font-semibold text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300"
                                            rows={4}
                                            value={repairRequestData?.serviceReqList?.[0]?.problem_detail || ''}
                                            readOnly
                                            placeholder="-"
                                        />
                                    </div>
                                </div>

                                {/* ฝั่งขวา: ประมาณการระยะเวลาทำงาน */}
                                <div>
                                    {(buildingType === 3 || buildingType === 4) && (
                                        <div className="py-2 -mt-2 mb-2  items-center gap-2">
                                            <span className="text-xs font-medium text-gray-700">หมายเหตุ :</span>
                                            <div className="flex-1 min-w-[250px]">
                                                <textarea
                                                    placeholder="ระบุข้อความหมายเหตุ"
                                                    rows={4}
                                                    value={closeRemark}
                                                    onChange={(e) => setCloseRemark(e.target.value)}
                                                    disabled={isViewMode}
                                                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                                                ></textarea>
                                            </div>
                                        </div>
                                    )}
                                    <div className="mb-2 border-b pb-1">
                                        <span className="text-sm font-bold text-gray-700">ประมาณการระยะเวลาทำงาน</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">เริ่มวันที่</label>
                                            <div className="relative mt-1">
                                                <input
                                                    type="text"
                                                    ref={startDateRef}
                                                    value={startDate}
                                                    onClick={() => !isViewMode && openCalendar('start')}
                                                    placeholder={'วัน/เดือน/ปี'}
                                                    readOnly
                                                    disabled={true}
                                                    className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm ${isViewMode ? 'bg-gray-100 cursor-not-allowed' : 'cursor-pointer'}`}
                                                />
                                                <div
                                                    className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                    onClick={() => openCalendar('start')}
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
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">สิ้นสุดวันที่</label>
                                            <div className="relative mt-1">
                                                <input
                                                    type="text"
                                                    ref={endDateRef}
                                                    value={endDate}
                                                    onClick={() => !isViewMode && openCalendar('end')}
                                                    placeholder={'วัน/เดือน/ปี'}
                                                    readOnly
                                                    disabled={true}
                                                    className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm ${isViewMode ? 'bg-gray-100 cursor-not-allowed' : 'cursor-pointer'}`}
                                                />
                                                <div
                                                    className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                    onClick={() => openCalendar('end')}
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
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">จำนวน (วัน)</label>
                                            <input
                                                type="number"
                                                value={workDays}
                                                readOnly
                                                disabled={true}
                                                onChange={(e) => setWorkDays(e.target.value)}
                                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50"
                                            />
                                        </div>
                                    </div>

                                    {/* ระยะเวลาการทำงานจริง */}
                                    <div className="py-2 px-2 mt-4 bg-[#f0efed] rounded-sm">
                                        <div className="mb-2 border-b pb-1">
                                            <span className="text-sm font-bold text-orange-500">ระบุระยะเวลาที่ทำจริง</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                            <div>
                                                <label className="text-sm font-medium text-gray-700">
                                                    เริ่มวันที่
                                                    {buildingType === 3 && <span className="text-red-500">*</span>}
                                                </label>
                                                <div className="relative mt-1">
                                                    <input
                                                        type="text"
                                                        ref={actualStartDateRef}
                                                        value={actualStartDate}
                                                        onClick={() => !isViewMode && buildingType === 3 && openCalendar('actual-start')}
                                                        placeholder={'วัน/เดือน/ปี'}
                                                        readOnly
                                                        disabled={buildingType !== 3}
                                                        style={{
                                                            cursor: buildingType === 3 ? 'pointer' : 'not-allowed',
                                                            backgroundColor: buildingType === 3 ? '#ffffff' : '#f3f4f6'
                                                        }}
                                                        className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm ${buildingType === 3
                                                            ? 'cursor-pointer bg-white hover:bg-gray-50 hover:border-gray-400'
                                                            : 'cursor-not-allowed bg-gray-100'
                                                            } transition-colors`}
                                                    />
                                                    <div
                                                        className={`calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center ${buildingType === 3 ? 'text-gray-400 cursor-pointer' : 'text-gray-300 cursor-not-allowed'
                                                            }`}
                                                        onClick={() => buildingType === 3 && openCalendar('actual-start')}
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
                                            <div>
                                                <label className="text-sm font-medium text-gray-700">
                                                    สิ้นสุดวันที่
                                                    {buildingType === 3 && <span className="text-red-500">*</span>}
                                                </label>
                                                <div className="relative mt-1">
                                                    <input
                                                        type="text"
                                                        ref={actualEndDateRef}
                                                        value={actualEndDate}
                                                        onClick={() => !isViewMode && buildingType === 3 && openCalendar('actual-end')}
                                                        placeholder={'วัน/เดือน/ปี'}
                                                        readOnly
                                                        disabled={buildingType !== 3}
                                                        style={{
                                                            cursor: buildingType === 3 ? 'pointer' : 'not-allowed',
                                                            backgroundColor: buildingType === 3 ? '#ffffff' : '#f3f4f6'
                                                        }}
                                                        className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm ${buildingType === 3
                                                            ? 'cursor-pointer bg-white hover:bg-gray-50 hover:border-gray-400'
                                                            : 'cursor-not-allowed bg-gray-100'
                                                            } transition-colors`}
                                                    />
                                                    <div
                                                        className={`calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center ${buildingType === 3 ? 'text-gray-400 cursor-pointer' : 'text-gray-300 cursor-not-allowed'
                                                            }`}
                                                        onClick={() => buildingType === 3 && openCalendar('actual-end')}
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
                                            <div>
                                                <label className="text-sm font-medium text-gray-700">จำนวน (วัน)</label>
                                                <input
                                                    type="number"
                                                    value={actualWorkDays}
                                                    readOnly
                                                    disabled={isViewMode || buildingType !== 3}
                                                    onChange={(e) => setActualWorkDays(e.target.value)}
                                                    className={`mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm ${buildingType === 3 && !isViewMode ? 'bg-white' : 'bg-gray-50'
                                                        }`}
                                                />
                                            </div>
                                        </div>
                                        {/* ระยะเวลาการทำงานจริง */}
                                    </div>

                                    <div className="mt-4">
                                        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-2">
                                            {/* มูลค่าประมาณการ */}
                                            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 shadow-sm">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-xs text-blue-600 font-medium mb-1">มูลค่าประมาณการ</p>
                                                        <p className="text-xl font-bold text-blue-700">
                                                            ฿{repairRequestData?.estimated_cost?.toLocaleString('th-TH', {
                                                                minimumFractionDigits: 2,
                                                                maximumFractionDigits: 2
                                                            })}
                                                        </p>
                                                    </div>
                                                    <div className="bg-blue-100 rounded-full p-3">
                                                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* ค่าใช้จ่ายจริง */}
                                            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200 shadow-sm">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-xs text-purple-600 font-medium mb-1">ค่าใช้จ่ายจริง</p>
                                                        <p className="text-xl font-bold text-purple-700">
                                                            ฿{repairRequestData?.actual_cost?.toLocaleString('th-TH', {
                                                                minimumFractionDigits: 2,
                                                                maximumFractionDigits: 2
                                                            })}
                                                        </p>
                                                    </div>
                                                    <div className="bg-purple-100 rounded-full p-3">
                                                        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* กำไร/ขาดทุน */}
                                            <div className="bg-green-50 rounded-lg p-4 border border-green-200 shadow-sm">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-xs text-green-600 font-medium mb-1">กำไร/ขาดทุน</p>
                                                        {(() => {
                                                            const estimated = Number(repairRequestData?.estimated_cost) || 0;
                                                            const actual = Number(repairRequestData?.actual_cost) || 0;
                                                            const difference = estimated - actual;
                                                            const isNegative = difference < 0;
                                                            return (
                                                                <p className={`text-xl font-bold ${isNegative ? 'text-red-600' : 'text-green-700'}`}>
                                                                    ฿{difference.toLocaleString('th-TH', {
                                                                        minimumFractionDigits: 2,
                                                                        maximumFractionDigits: 2
                                                                    })}
                                                                </p>
                                                            );
                                                        })()}
                                                    </div>
                                                    <div className="bg-green-100 rounded-full p-3">
                                                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* เปอร์เซนต์ */}
                                            <div className="bg-green-50 rounded-lg p-4 border border-green-200 shadow-sm">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-xs text-green-600 font-medium mb-1">คิดเป็นเปอร์เซนต์</p>
                                                        {(() => {
                                                            const estimated = Number(repairRequestData?.estimated_cost) || 0;
                                                            const actual = Number(repairRequestData?.actual_cost) || 0;
                                                            const difference = estimated - actual;
                                                            const percentage = estimated !== 0
                                                                ? (difference / estimated) * 100
                                                                : 0;
                                                            const isNegative = percentage < 0;
                                                            return (
                                                                <p className={`text-xl font-bold ${isNegative ? 'text-red-600' : 'text-green-700'}`}>
                                                                    {percentage.toFixed(2)} %
                                                                </p>
                                                            );
                                                        })()}
                                                    </div>
                                                    <div className="bg-green-100 rounded-full p-3">
                                                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            </div>



                            <h2 className="mb-4 text-lg font-semibold mt-4">เอกสารแนบ</h2>
                            {(repairRequestData?.serviceReqList?.[0]?.fileData ?? []).length > 0 && (
                                <div className="mt-4">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3">
                                        {(repairRequestData?.serviceReqList?.[0]?.fileData ?? []).map((file: any, index: number) => {
                                            const fileName =
                                                'file_name' in file
                                                    ? file.file_name
                                                    : file.name ||
                                                    (file.linkFile
                                                        ? String(file.linkFile).split('/').pop()
                                                        : '');
                                            const fileUrl: string | undefined =
                                                (file.linkFile as string | undefined) || undefined;

                                            const extension = fileName
                                                .split('.')
                                                .pop()
                                                ?.toLowerCase();
                                            const isImage =
                                                ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(
                                                    extension || '',
                                                ) && !!fileUrl;

                                            // Determine file type and icon (for non-image files)
                                            const getFileIcon = () => {
                                                if (extension === 'pdf') {
                                                    return (
                                                        <svg
                                                            className="h-8 w-8 text-red-500"
                                                            fill="currentColor"
                                                            viewBox="0 0 20 20"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                fillRule="evenodd"
                                                                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                                                                clipRule="evenodd"
                                                            />
                                                        </svg>
                                                    );
                                                } else if (
                                                    ['doc', 'docx', 'txt', 'rtf'].includes(
                                                        extension || '',
                                                    )
                                                ) {
                                                    return (
                                                        <svg
                                                            className="h-8 w-8 text-blue-700"
                                                            fill="currentColor"
                                                            viewBox="0 0 20 20"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                fillRule="evenodd"
                                                                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                                                                clipRule="evenodd"
                                                            />
                                                        </svg>
                                                    );
                                                } else if (
                                                    ['xls', 'xlsx', 'csv'].includes(extension || '')
                                                ) {
                                                    return (
                                                        <svg
                                                            className="h-8 w-8 text-green-600"
                                                            fill="currentColor"
                                                            viewBox="0 0 20 20"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                fillRule="evenodd"
                                                                d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z"
                                                                clipRule="evenodd"
                                                            />
                                                        </svg>
                                                    );
                                                } else {
                                                    return (
                                                        <svg
                                                            className="h-8 w-8 text-gray-500"
                                                            fill="currentColor"
                                                            viewBox="0 0 20 20"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                fillRule="evenodd"
                                                                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                                                                clipRule="evenodd"
                                                            />
                                                        </svg>
                                                    );
                                                }
                                            };

                                            // If image file with URL -> show thumbnail + lightbox (no new tab)
                                            if (isImage && fileUrl) {
                                                const imageIndex = attachmentImageFiles.findIndex(
                                                    (img: any) => img.file_id === file.file_id,
                                                );

                                                return (
                                                    <Tooltip key={index} content={fileName}>
                                                        <button
                                                            type="button"
                                                            onClick={() => openAttachmentLightbox(imageIndex)}
                                                            className="block w-full"
                                                        >
                                                            <div className="bg-white border rounded-lg p-1 shadow-sm flex items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150">
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={fileName}
                                                                    className="max-h-full max-w-full object-contain"
                                                                />
                                                            </div>
                                                        </button>
                                                    </Tooltip>
                                                );
                                            }

                                            // Non-image files -> use icon + name
                                            return (
                                                <Tooltip key={index} content={fileName}>
                                                    <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-default">
                                                        {getFileIcon()}
                                                        <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
                                                            {fileName.length > 15
                                                                ? `${fileName.substring(0, 12)}...`
                                                                : fileName}
                                                        </span>
                                                    </div>
                                                </Tooltip>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 2 : เอกสารชุดบริหารงานก่อสร้าง</h2>

                            <div className="mt-4 space-y-4">
                                {/* 1. BOQ */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-boq"
                                            checked={constructionDocs.boq.checked}
                                            onChange={() => handleDocCheckChange('boq')}
                                            disabled={true}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-boq" className="ml-2 text-sm text-gray-700">
                                            แผนแสดงรายการประมาณงานและราคาก่อสร้าง (BOQ)
                                        </label>
                                    </div>
                                    {constructionDocs.boq.checked && (
                                        <div className="flex-1">
                                            {/* {!isViewMode && (
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                                    onChange={(e) => handleSingleFileUpload('boq', e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )} */}
                                            {constructionDocs.boq.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    <a href="#" target="_blank" rel="noopener noreferrer">
                                                        ไฟล์: {constructionDocs.boq.file.name}
                                                    </a>
                                                </p>
                                            )}
                                            {!constructionDocs.boq.file && (repairRequestData?.PJ_serviceReq_doc ?? []).some(d => d.docType_id === 1) && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    {(() => {
                                                        const boqDoc = (repairRequestData?.PJ_serviceReq_doc ?? []).find(d => d.docType_id === 1)!;
                                                        const cleanName = boqDoc.file_name.replace(/(\.[a-zA-Z0-9]+)\1$/i, '$1');
                                                        return (
                                                            <a
                                                                href={boqDoc.file_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-blue-600 hover:underline"
                                                            >
                                                                ไฟล์: {cleanName}
                                                            </a>
                                                        );
                                                    })()}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 2. Work Plan */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-workplan"
                                            checked={constructionDocs.workPlan.checked}
                                            onChange={() => handleDocCheckChange('workPlan')}
                                            disabled={true}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-workplan" className="ml-2 text-sm text-gray-700">
                                            แผนการดำเนินงาน
                                        </label>
                                    </div>
                                    {constructionDocs.workPlan.checked && (
                                        <div className="flex-1">
                                            {/* {!isViewMode && (
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                                    onChange={(e) => handleSingleFileUpload('workPlan', e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )} */}
                                            {constructionDocs.workPlan.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    <a href="#" target="_blank" rel="noopener noreferrer">
                                                        ไฟล์: {constructionDocs.workPlan.file.name}
                                                    </a>
                                                </p>
                                            )}
                                            {!constructionDocs.workPlan.file && (repairRequestData?.PJ_serviceReq_doc ?? []).some(d => d.docType_id === 2) && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    {(() => {
                                                        const workDoc = (repairRequestData?.PJ_serviceReq_doc ?? []).find(d => d.docType_id === 2)!;
                                                        const cleanName = workDoc.file_name.replace(/(\.[a-zA-Z0-9]+)\1$/i, '$1');
                                                        return (
                                                            <a
                                                                href={workDoc.file_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-blue-600 hover:underline"
                                                            >
                                                                ไฟล์: {cleanName}
                                                            </a>
                                                        );
                                                    })()}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 3. Safety Plan */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-safety"
                                            checked={constructionDocs.safetyPlan.checked}
                                            onChange={() => handleDocCheckChange('safetyPlan')}
                                            disabled={true}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-safety" className="ml-2 text-sm text-gray-700">
                                            แบบแปลนก่อสร้าง
                                        </label>
                                    </div>
                                    {constructionDocs.safetyPlan.checked && (
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx"
                                                onChange={(e) => handleSingleFileUpload('safetyPlan', e.target.files?.[0] || null)}
                                                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                            {constructionDocs.safetyPlan.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    <a href="#" target="_blank" rel="noopener noreferrer">
                                                        ไฟล์: {constructionDocs.safetyPlan.file.name}
                                                    </a>
                                                </p>
                                            )}
                                            {!constructionDocs.safetyPlan.file && (repairRequestData?.PJ_serviceReq_doc ?? []).some(d => d.docType_id === 3) && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    {(() => {
                                                        const safetyDoc = (repairRequestData?.PJ_serviceReq_doc ?? []).find(d => d.docType_id === 3)!;
                                                        const cleanName = safetyDoc.file_name.replace(/(\.[a-zA-Z0-9]+)\1$/i, '$1');
                                                        return (
                                                            <a
                                                                href={safetyDoc.file_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-blue-600 hover:underline"
                                                            >
                                                                ไฟล์: {cleanName}
                                                            </a>
                                                        );
                                                    })()}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 4. Certificate */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-certificate"
                                            checked={constructionDocs.certificate.checked}
                                            onChange={() => handleDocCheckChange('certificate')}
                                            disabled={true}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-certificate" className="ml-2 text-sm text-gray-700">
                                            สำเนาสัญญาจ้าง
                                        </label>
                                    </div>
                                    {constructionDocs.certificate.checked && (
                                        <div className="flex-1">
                                            {constructionDocs.certificate.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    <a href="#" target="_blank" rel="noopener noreferrer">
                                                        ไฟล์: {constructionDocs.certificate.file.name}
                                                    </a>
                                                </p>
                                            )}
                                            {!constructionDocs.certificate.file && (repairRequestData?.PJ_serviceReq_doc ?? []).some(d => d.docType_id === 4) && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    {(() => {
                                                        const certDoc = (repairRequestData?.PJ_serviceReq_doc ?? []).find(d => d.docType_id === 4)!;
                                                        const cleanName = certDoc.file_name.replace(/(\.[a-zA-Z0-9]+)\1$/i, '$1');
                                                        return (
                                                            <a
                                                                href={certDoc.file_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-blue-600 hover:underline"
                                                            >
                                                                ไฟล์: {cleanName}
                                                            </a>
                                                        );
                                                    })()}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 5. Other */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-other"
                                            checked={constructionDocs.other.checked}
                                            onChange={() => handleDocCheckChange('other')}
                                            disabled={true}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-other" className="ml-2 text-sm text-gray-700">
                                            อื่นๆ ระบุ
                                        </label>
                                        {constructionDocs.other.checked && (
                                            <input
                                                type="text"
                                                value={constructionDocs.other.description}
                                                onChange={(e) => setConstructionDocs(prev => ({
                                                    ...prev,
                                                    other: { ...prev.other, description: e.target.value }
                                                }))}
                                                disabled={true}
                                                placeholder="ระบุรายละเอียด..."
                                                className="ml-2 flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                                            />
                                        )}
                                    </div>
                                    {constructionDocs.other.checked && (
                                        <div className="flex-1">
                                            {/* Existing other docs from API */}
                                            {(repairRequestData?.PJ_serviceReq_doc ?? []).filter(d => d.docType_id === 5).length > 0 && (
                                                <div className="mt-2 space-y-1">
                                                    {(repairRequestData?.PJ_serviceReq_doc ?? [])
                                                        .filter(d => d.docType_id === 5)
                                                        .map((doc) => {
                                                            const cleanName = doc.file_name.replace(/(\.[a-zA-Z0-9]+)\1$/i, '$1');
                                                            return (
                                                                <div key={doc.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                                                                    <a
                                                                        href={doc.file_url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-sm text-blue-600 hover:underline truncate"
                                                                    >
                                                                        {cleanName} {doc.description ? `(${doc.description})` : ''}
                                                                    </a>
                                                                </div>
                                                            );
                                                        })}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 3 : การควบคุมงาน</h2>
                            <div className="py-1">
                                <span className="text-sm font-bold text-gray-700">พนักงานบริหารโครงการ : </span>
                                <span className="ml-2 text-sm text-gray-900"> {repairRequestData?.engineer_name || '-'}</span>
                            </div>
                            {/* <div className="py-4 mb-2 flex items-center space-x-4 px-4 bg-orange-50 rounded-2xl">
                                <Radio
                                    label="ใช้คนงานของ PTG"
                                    value="0"
                                    id="0"
                                    name="0"
                                    checked={checked === 0}
                                    onChange={() => !isViewMode && setChecked(0)}
                                    disabled={true}
                                />
                                <Radio
                                    label="บริษัทผู้รับเหมา"
                                    value="1"
                                    id="1"
                                    name="1"
                                    checked={checked === 1}
                                    onChange={() => !isViewMode && setChecked(1)}
                                    disabled={true}
                                />

                            </div> */}

                            {/* <div className="py-4 mb-2 flex items-center space-x-4">
                                <div className="mb-2 relative z-100 flex w-full">
                                    <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                                        {checked === 0 ? 'ผู้ควบคุมงาน :' : 'เลือกบริษัทผู้รับเหมา:'}
                                    </label>

                                    {!isMounted ? (
                                        <div className="flex-1 p-2 bg-gray-50 rounded border border-gray-300 text-sm text-gray-500">
                                            กำลังโหลด...
                                        </div>
                                    ) : checked === 0 ? (
                                        // isViewMode ? (
                                        <div className="flex-1">
                                            <div className="p-2 bg-gray-50 rounded border border-gray-300">
                                                {selectedOptions.map((option, idx) => (
                                                    <span key={idx} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-2 mb-1">
                                                        {option.label}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        // ) : (
                                        //     <Select
                                        //         instanceId="undertaker-select"
                                        //         isMulti
                                        //         options={options}
                                        //         value={selectedOptions}
                                        //         onChange={handleMultiAssignChange}
                                        //         classNamePrefix="select"
                                        //         placeholder="เลือกผู้รับผิดชอบ..."
                                        //         noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                                        //         className="basic-multi-select w-full"
                                        //         readonly
                                        //         disabled={true}
                                        //     />
                                        // )
                                    ) : (
                                        <AsyncPaginate
                                            instanceId="supplier-select"
                                            isMulti
                                            value={selectedSuppliers}
                                            loadOptions={loadSupplierOptions}
                                            onChange={handleSupplierChange}
                                            classNamePrefix="select"
                                            placeholder="เลือกบริษัท/ร้านซ่อม..."
                                            noOptionsMessage={() => 'ไม่พบข้อมูลบริษัท/ร้านซ่อม'}
                                            className="basic-multi-select w-full"
                                            additional={{ page: 1 }}
                                            isDisabled={isViewMode}
                                        />
                                    )}

                                </div>

                            </div> */}
                            <div className="py-4 mb-2 flex items-center space-x-4">
                                <div className="flex mb-2 relative z-100 grid-cols-2 gap-2 w-full justify-items-start">
                                    {usePTGWorkers && (
                                        <>
                                            <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                                                ผู้ควบคุมงาน :
                                            </label>
                                            {
                                                isViewMode ? (
                                                    <div className="flex-1">
                                                        <div className="p-2 bg-gray-50 rounded border border-gray-300">
                                                            {selectedOptions.map((option, idx) => (
                                                                <span key={idx} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-2 mb-1">
                                                                    {option.label}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <Select
                                                        instanceId="undertaker-select-view"
                                                        isDisabled
                                                        isMulti
                                                        options={options}
                                                        value={selectedOptions}
                                                        onChange={(newValue) => handleMultiAssignChange(newValue as MultiValue<UnderTakerOption>)}
                                                        classNamePrefix="select"
                                                        placeholder="เลือกผู้รับผิดชอบ..."
                                                        noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                                                        className="basic-multi-select w-full"
                                                    />
                                                )}
                                        </>
                                    )}
                                </div>
                                <div className="flex mb-2 relative z-100 grid-cols-2 gap-2 w-full">
                                    {useContractor && (
                                        <>
                                            <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                                                เลือกบริษัทผู้รับเหมา:
                                            </label>
                                            <AsyncPaginate
                                                isMulti
                                                value={selectedSuppliers}
                                                loadOptions={loadSupplierOptions}
                                                onChange={handleSupplierChange}
                                                classNamePrefix="select"
                                                placeholder="เลือกบริษัท/ร้านซ่อม..."
                                                noOptionsMessage={() => 'ไม่พบข้อมูลบริษัท/ร้านซ่อม'}
                                                className="basic-multi-select w-full"
                                                additional={{ page: 1 }}
                                                isDisabled={isViewMode}
                                            />
                                        </>
                                    )}

                                </div>

                            </div>

                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 4 : รายการค่าใช้จ่าย</h2>

                            {/* Tab Navigation */}
                            <div className="flex gap-2 border-b border-gray-200 mb-4 mt-4">
                                <button
                                    type="button"
                                    onClick={() => setActiveExpenseTab('estimated')}
                                    className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeExpenseTab === 'estimated'
                                        ? 'text-blue-600 border-b-2 border-blue-600'
                                        : 'text-gray-600 hover:text-gray-800'
                                        }`}
                                >
                                    ประมาณการมูลค่าโครงการขอเสนออนุมัติ
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveExpenseTab('actual')}
                                    className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeExpenseTab === 'actual'
                                        ? 'text-blue-600 border-b-2 border-blue-600'
                                        : 'text-gray-600 hover:text-gray-800'
                                        }`}
                                >
                                    บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
                                </button>
                            </div>

                            {/* Tab Content - Estimated (A) */}
                            {activeExpenseTab === 'estimated' && (
                                <EstimatedExpenseTable serviceReqId={id} isViewMode={isViewMode} />
                            )}

                            {/* Tab Content - Actual (B) */}
                            {activeExpenseTab === 'actual' && (
                                <div className="mt-4 overflow-x-auto">
                                    <div className='flex justify-end gap-2'>
                                        <button type="button" className="py-1 px-4 bg-gray-300 border-gray-500 rounded" onClick={() => handleSyncPo()}>
                                            <FontAwesomeIcon icon={faRotate} className='w-4 h-4 mr-2' />
                                            เชื่อมค่าใช้จ่าย
                                        </button>
                                        <button type="button" className="py-1 px-4 bg-gray-300 border-gray-500 rounded" onClick={() => handleAddExpense()}>
                                            <FontAwesomeIcon icon={faPlus} className="w-4 h-4 mr-2" />
                                            เพิ่มรายการ
                                        </button>
                                    </div>
                                    <table className="min-w-full border-collapse border border-gray-300 text-xs mt-4">
                                        <thead className="bg-red-100">
                                            <tr>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-12">No.</th>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">รายการ</th>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">ปริมาณ</th>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">หน่วย</th>
                                                <th colSpan={8} className="border border-gray-300 px-2 py-2 text-center !bg-yellow-100">
                                                    B: ค่าใช้จ่ายจริง
                                                </th>
                                            </tr>

                                            <tr>
                                                <th colSpan={3} className="border border-gray-300 px-2 py-1 text-center bg-orange-100">ค่าวัสดุ</th>

                                                <th colSpan={3} className="border border-gray-300 px-2 py-1 text-center">
                                                    ราคาค่าแรง
                                                </th>
                                                <th rowSpan={2} className="border border-gray-300 px-2 py-1 text-center !bg-gray-100">
                                                    ผลรวมทั้งสิ้น
                                                </th>
                                                <th rowSpan={2} className="border border-gray-300 px-2 py-2 text-center w-24 !bg-gray-100">คำอธิบาย</th>
                                            </tr>
                                            <tr className="bg-gray-50 text-[10px]">
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">ราคา/หน่วย</th>
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าวัสดุ</th>
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าวัสดุ+vat</th>
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">ราคา/หน่วย</th>
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าแรง</th>
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าแรง+vat</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {/* Dynamic rendering from sync-po API data */}
                                            {syncPoData.length === 0 ? (
                                                <tr>
                                                    <td colSpan={11} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                                                        ไม่มีข้อมูลแสดง
                                                    </td>
                                                </tr>
                                            ) : (
                                                <>
                                                    {/* แสดงข้อมูลจาก sync-po API */}
                                                    {syncPoData.map((category, categoryIndex) => {
                                                        const hasL1 = category.l1_items && category.l1_items.length > 0;
                                                        const directProducts = category.products || [];
                                                        // รายการที่อยู่ตรง mainCate (ไม่มี L1/L2) - แสดงก่อน l1_items
                                                        const directL1Item: SyncPoL1Item | null = directProducts.length > 0
                                                            ? {
                                                                cateL1_id: 0,
                                                                mainCate_id: category.mainCate_id,
                                                                mainCateL1_no: '',
                                                                cateL1_name: '',
                                                                l2_items: [],
                                                                products: directProducts,
                                                                total_quantity: directProducts.reduce((s, p) => s + (p.orderQty || 0), 0),
                                                                total_amount: directProducts.reduce((s, p) => s + (p.amount || 0), 0),
                                                            }
                                                            : null;
                                                        // หมวด mainCate_id === 0 (รายการอื่น/มี uuid) API ส่ง products ซ้ำทั้งใน category.products และใน l1_items[].l2_items[].products — แสดงเฉพาะจาก l1_items เพื่อไม่ให้ซ้ำ
                                                        const appendDirectL1 = directL1Item && category.mainCate_id !== 0;
                                                        const itemsToRender: SyncPoL1Item[] = hasL1
                                                            ? [...(category.l1_items || []), ...(appendDirectL1 ? [directL1Item!] : [])]
                                                            : [{ cateL1_id: 0, mainCate_id: category.mainCate_id, mainCateL1_no: '', cateL1_name: '', products: category.products || [], total_quantity: category.total_quantity, total_amount: category.total_amount }];

                                                        // คำนวณยอดรวมหมวดหลัก (จาก products เท่านั้น)
                                                        const categoryProducts = getCategoryProducts(category);
                                                        const categoryMaterialProducts = categoryProducts.filter((p: SyncPoProduct) =>
                                                            p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง'
                                                        );
                                                        const categoryLaborProducts = categoryProducts.filter((p: SyncPoProduct) =>
                                                            p.partNum === 9999999 || p.partDescription === 'ค่าแรง'
                                                        );
                                                        const totalMaterialAmount = categoryMaterialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                        const totalMaterialWithVat = categoryMaterialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0) + (p.vat || 0), 0);
                                                        const totalLaborAmount = categoryLaborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                        const totalLaborWithVat = categoryLaborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0) + (p.vat || 0), 0);
                                                        const categoryGrandTotal = totalMaterialWithVat + totalLaborWithVat;

                                                        return (
                                                            <React.Fragment key={`sync-po-category-${category.mainCate_id}-${categoryIndex}`}>
                                                                {/* Parent Row - mainCate_name */}
                                                                {category.mainCate_id != 0 && (
                                                                    <tr className="bg-yellow-50 font-bold">
                                                                        <td className="border border-gray-300 px-2 py-2 text-center">{categoryIndex + 1}</td>
                                                                        <td className="border border-gray-300 px-2 py-2">{category.mainCate_name}</td>
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                                            {category.total_quantity > 0 ? category.total_quantity.toFixed(2) : ''}
                                                                        </td>
                                                                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                                                        {/* ค่าวัสดุ */}
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                                            {totalMaterialAmount > 0 ? totalMaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                        </td>
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                                            {totalMaterialWithVat > 0 ? totalMaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                        </td>
                                                                        {/* ค่าแรง */}
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                                            {totalLaborAmount > 0 ? totalLaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                        </td>
                                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                                            {totalLaborWithVat > 0 ? totalLaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                        </td>
                                                                        {/* รวม */}
                                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">
                                                                            {categoryGrandTotal > 0 ? categoryGrandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                        </td>
                                                                        <td className="border border-gray-300 px-2 py-1 text-left !bg-yellow-50"></td>
                                                                    </tr>
                                                                )}

                                                                {/* L1 -> L2 -> L3/Products (4 level) */}
                                                                {itemsToRender.map((l1Item, l1Index) => {
                                                                    const l2ItemsToRender: SyncPoL2Item[] = (l1Item.l2_items && l1Item.l2_items.length > 0)
                                                                        ? l1Item.l2_items
                                                                        : (l1Item.products && l1Item.products.length > 0)
                                                                            ? [{ cate_id: 0, cateL1_id: l1Item.cateL1_id, cate_name: '', mainCate_no: '', quantityL2: 0, unitL2: '', l3_items: [], products: l1Item.products, total_quantity: l1Item.total_quantity, total_amount: l1Item.total_amount }]
                                                                            : [];
                                                                    // ป้องกันกรณี API ผูก product ไปผิด l1/l2: ถ้า product มี cateL1_id ให้จัดกลุ่มตาม cateL1_id ก่อน
                                                                    const l1ProductsFromStructure = l2ItemsToRender.flatMap((l2) => l2.products || []);
                                                                    const hasCateL1OnProducts = categoryProducts.some((p) => typeof p?.cateL1_id === 'number' && (p.cateL1_id ?? 0) !== 0);
                                                                    const l1Products = (() => {
                                                                        if (!hasCateL1OnProducts) return l1ProductsFromStructure;
                                                                        const targetCateL1Id = Number(l1Item.cateL1_id ?? 0) || 0;
                                                                        // ของที่มี cateL1_id ตรง (อิงจาก field บน product)
                                                                        const fromCateField = targetCateL1Id
                                                                            ? categoryProducts.filter((p) => Number(p?.cateL1_id ?? 0) === targetCateL1Id)
                                                                            : [];
                                                                        // ของที่ไม่มี cateL1_id ให้ยึดตามโครงสร้างเดิม (กันของเก่าที่ไม่มี field หายไป)
                                                                        const noCateField = l1ProductsFromStructure.filter((p) => !(typeof p?.cateL1_id === 'number' && (p.cateL1_id ?? 0) !== 0));
                                                                        const map = new Map<string, SyncPoProduct>();
                                                                        [...noCateField, ...fromCateField].forEach((p) => {
                                                                            const k = p.uuid ? `uuid:${p.uuid}` : `idx:${p.poRef ?? ''}:${p.partNum}:${p.partDescription}`;
                                                                            map.set(k, p);
                                                                        });
                                                                        return Array.from(map.values());
                                                                    })();
                                                                    const materialProducts = l1Products.filter((p: SyncPoProduct) =>
                                                                        p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง'
                                                                    );
                                                                    const laborProducts = l1Products.filter((p: SyncPoProduct) =>
                                                                        p.partNum === 9999999 || p.partDescription === 'ค่าแรง'
                                                                    );
                                                                    const l1MaterialAmount = materialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                                    const l1MaterialWithVat = materialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0) + (p.vat || 0), 0);
                                                                    const l1LaborAmount = laborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                                    const l1LaborWithVat = laborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0) + (p.vat || 0), 0);
                                                                    const l1GrandTotal = l1MaterialWithVat + l1LaborWithVat;
                                                                    const showL1Row = true //hasL1 && l1Item.mainCateL1_no && l1Item.cateL1_name;

                                                                    return (
                                                                        <React.Fragment key={`sync-po-l1-${category.mainCate_id}-${l1Index}-${l1Item.cateL1_id}`}>
                                                                            {/* L1 Row (เมื่อมี l1_items) */}
                                                                            {showL1Row && (
                                                                                <tr className="bg-gray-100 font-medium">
                                                                                    <td className="border border-gray-300 px-2 py-1 text-center"></td>
                                                                                    <td className="border border-gray-300 px-2 py-1 pl-4">{`${l1Item.mainCateL1_no} ${l1Item.cateL1_name}`}</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1Item.total_quantity > 0 ? l1Item.total_quantity.toFixed(2) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1MaterialAmount > 0 ? l1MaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1MaterialWithVat > 0 ? l1MaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1LaborAmount > 0 ? l1LaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1LaborWithVat > 0 ? l1LaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1GrandTotal > 0 ? l1GrandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-left !bg-gray-100"></td>
                                                                                </tr>
                                                                            )}

                                                                            {/* L2 items -> L3 rows + Products */}
                                                                            {l2ItemsToRender.map((l2Item, l2Index) => {
                                                                                // ป้องกันกรณี API ส่ง products ไปผูกกับ l2_items ผิด:
                                                                                // ถ้า product มี cate_id ให้จัดกลุ่มตาม cate_id (Level 3) เป็นหลัก
                                                                                const allL1Products: SyncPoProduct[] = l1Products;
                                                                                const hasCateOnProducts = allL1Products.some((p) => typeof p?.cate_id === 'number' && p.cate_id !== 0);

                                                                                const groupedByCateId =
                                                                                    hasCateOnProducts
                                                                                        ? allL1Products.filter((p) => Number(p?.cate_id ?? 0) === Number(l2Item.cate_id ?? 0))
                                                                                        : [];

                                                                                const buildProductsFromL3 = (): SyncPoProduct[] => {
                                                                                    const l3Items = l2Item.l3_items || [];
                                                                                    return l3Items.map((l3) => {
                                                                                        const isLabor = l3.list_name === 'ค่าแรง';
                                                                                        const totalAll = typeof l3.total_all === 'number'
                                                                                            ? l3.total_all
                                                                                            : (l3.material_price_total || 0) + (l3.labor_price_total || 0);
                                                                                        const pricePerUnit = (l3.material_price_per_unit || 0) + (l3.labor_price_per_unit || 0);
                                                                                        const remark = `${category.mainCate_id || 0}|${l2Item.cate_id || 0}|${l3.list_id || 0}`;

                                                                                        return {
                                                                                            partNum: l3.ref_productCode ?? '',
                                                                                            partDescription: l3.list_name || (isLabor ? 'ค่าแรง' : ''),
                                                                                            orderQty: l3.quantity,
                                                                                            pricePerUnit,
                                                                                            unit: l3.units,
                                                                                            amount: totalAll,
                                                                                            vat: 0,
                                                                                            remark,
                                                                                            cate_id: l2Item.cate_id,
                                                                                            cateL1_id: l2Item.cateL1_id,
                                                                                        } as SyncPoProduct;
                                                                                    });
                                                                                };

                                                                                const l2Products = (() => {
                                                                                    // เริ่มจาก products ที่มาจากโครงสร้างเดิมหรือจาก l3_items (หากไม่มี products)
                                                                                    const baseProducts: SyncPoProduct[] =
                                                                                        (l2Item.products && l2Item.products.length > 0)
                                                                                            ? l2Item.products
                                                                                            : buildProductsFromL3();

                                                                                    // กรณีไม่มีข้อมูล cate_id บน product เลย ให้ใช้ baseProducts ตรง ๆ
                                                                                    if (!hasCateOnProducts) return baseProducts;

                                                                                    // มี cate_id บน product (ส่วนใหญ่จาก PO / sync เพิ่มเติม)
                                                                                    const allFromOthers = allL1Products;
                                                                                    const map = new Map<string, SyncPoProduct>();

                                                                                    // 1) ใส่ baseProducts ที่ไม่มี cate_id ก่อน
                                                                                    baseProducts.forEach((p) => {
                                                                                        const hasCate = typeof (p as any)?.cate_id === 'number' && ((p as any).cate_id ?? 0) !== 0;
                                                                                        if (!hasCate) {
                                                                                            const k = p.uuid
                                                                                                ? `uuid:${p.uuid}`
                                                                                                : (p.remark
                                                                                                    ? `remark:${p.remark}`
                                                                                                    : `idx:${p.poRef ?? ''}:${p.partNum}:${p.partDescription}`);
                                                                                            map.set(k, p);
                                                                                        }
                                                                                    });

                                                                                    // 2) ใส่ product ที่มี cate_id ตรงกับ l2Item (จาก allL1Products)
                                                                                    allFromOthers
                                                                                        .filter((p) => Number(p?.cate_id ?? 0) === Number(l2Item.cate_id ?? 0))
                                                                                        .forEach((p) => {
                                                                                            const k = p.uuid
                                                                                                ? `uuid:${p.uuid}`
                                                                                                : (p.remark
                                                                                                    ? `remark:${p.remark}`
                                                                                                    : `idx:${p.poRef ?? ''}:${p.partNum}:${p.partDescription}`);
                                                                                            map.set(k, p);
                                                                                        });

                                                                                    // 3) เพิ่ม fallback จาก l3_items ถ้ายังไม่มี PO ผูกอยู่ (ดูจาก remark)
                                                                                    const otherCategory = syncPoData.find((cat) => cat.mainCate_id === 0);
                                                                                    const l3Fallback = buildProductsFromL3();
                                                                                    l3Fallback.forEach((p) => {
                                                                                        if (!p.remark) return;
                                                                                        const hasPo = (otherCategory?.products || []).some((po) => String(po.remark) === String(p.remark) && po.poStatus !== 'ยกเลิก');
                                                                                        if (hasPo) return;

                                                                                        const k = p.uuid
                                                                                            ? `uuid:${p.uuid}`
                                                                                            : (p.remark
                                                                                                ? `remark:${p.remark}`
                                                                                                : `idx:${p.poRef ?? ''}:${p.partNum}:${p.partDescription}`);
                                                                                        if (!map.has(k)) {
                                                                                            map.set(k, p);
                                                                                        }
                                                                                    });

                                                                                    return Array.from(map.values());
                                                                                })();
                                                                                const l2MaterialProducts = l2Products.filter((p: SyncPoProduct) =>
                                                                                    p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง'
                                                                                );
                                                                                const l2LaborProducts = l2Products.filter((p: SyncPoProduct) =>
                                                                                    p.partNum === 9999999 || p.partDescription === 'ค่าแรง'
                                                                                );
                                                                                const l2MaterialAmount = l2MaterialProducts.reduce((s, p) => s + (p.amount || 0), 0);
                                                                                const l2MaterialWithVat = l2MaterialProducts.reduce((s, p) => s + (p.amount || 0) + (p.vat || 0), 0);
                                                                                const l2LaborAmount = l2LaborProducts.reduce((s, p) => s + (p.amount || 0), 0);
                                                                                const l2LaborWithVat = l2LaborProducts.reduce((s, p) => s + (p.amount || 0) + (p.vat || 0), 0);
                                                                                const l2GrandTotal = l2MaterialWithVat + l2LaborWithVat;
                                                                                const showL2Row = true //l2Item.mainCate_no && l2Item.cate_name;

                                                                                return (
                                                                                    <React.Fragment key={`sync-po-l2-${l2Item.cate_id}-${l2Index}`}>
                                                                                        {/* L2 Row */}
                                                                                        {showL2Row && (
                                                                                            <tr className="bg-gray-50 font-medium">
                                                                                                <td className="border border-gray-300 px-2 py-1 text-center"></td>
                                                                                                <td className="border border-gray-300 px-2 py-1 pl-6">{`${l2Item.mainCate_no} ${l2Item.cate_name}`}</td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                    {l2Item.quantityL2 > 0 ? l2Item.quantityL2.toFixed(2) : ''}
                                                                                                </td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-center">{l2Item.unitL2 || '-'}</td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                    {l2MaterialAmount > 0 ? l2MaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                </td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                    {l2MaterialWithVat > 0 ? l2MaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                </td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                    {l2LaborAmount > 0 ? l2LaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                </td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                    {l2LaborWithVat > 0 ? l2LaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                </td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                    {l2GrandTotal > 0 ? l2GrandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                </td>
                                                                                                <td className="border border-gray-300 px-2 py-1 text-left !bg-gray-50"></td>
                                                                                            </tr>
                                                                                        )}

                                                                                        {/* Level 4: Products (วัสดุ + ค่าแรง) */}
                                                                                        {l2MaterialProducts.map((product: SyncPoProduct, productIndex: number) => {
                                                                                            const productAmount = product.amount || (product.pricePerUnit * product.orderQty);
                                                                                            const productTotal = productAmount + (product.vat || 0);
                                                                                            return (
                                                                                                <tr key={`sync-po-product-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                                                                                    <td className="border border-gray-300 px-2 py-1"></td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 pl-8">
                                                                                                        <div className="flex items-start gap-2">
                                                                                                            <span className="mt-0.5">- </span>
                                                                                                            <div className="flex flex-col">
                                                                                                                {product.uuid ? (
                                                                                                                    <span
                                                                                                                        onClick={() => handleEditProduct(product, category.mainCate_id)}
                                                                                                                        className="cursor-pointer hover:text-blue-600 hover:underline transition-colors"
                                                                                                                        title="คลิกเพื่อแก้ไข"
                                                                                                                    >
                                                                                                                        {product.partDescription}
                                                                                                                    </span>
                                                                                                                ) : (
                                                                                                                    <span>{product.partDescription}</span>
                                                                                                                )}
                                                                                                                {(product.partNum && product.partNum !== 9999999 && product.partNum !== 0) ? (
                                                                                                                    <div className="text-orange-500 text-[10px] leading-tight">({product.partNum})</div>
                                                                                                                ) : null}
                                                                                                            </div>
                                                                                                        </div>
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {product.orderQty > 0 ? product.orderQty.toFixed(2) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-center">{product.unit || '-'}</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {product.pricePerUnit > 0 ? product.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {productAmount > 0 ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-left">
                                                                                                        {renderActionButton(category.mainCate_id, product, product.poRef || '')}
                                                                                                    </td>
                                                                                                </tr>
                                                                                            );
                                                                                        })}

                                                                                        {/* แสดงค่าแรงถ้ามี */}
                                                                                        {l2LaborProducts.map((product: SyncPoProduct, productIndex: number) => {
                                                                                            const productAmount = product.amount || product.pricePerUnit;
                                                                                            const productTotal = productAmount + (product.vat || 0);
                                                                                            return (
                                                                                                <tr key={`sync-po-labor-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                                                                                    <td className="border border-gray-300 px-2 py-1"></td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 pl-8">
                                                                                                        <span className="flex items-center gap-2">
                                                                                                            <span>- </span>
                                                                                                            {product.uuid ? (
                                                                                                                <span
                                                                                                                    onClick={() => handleEditProduct(product, category.mainCate_id)}
                                                                                                                    className="cursor-pointer hover:text-blue-600 hover:underline transition-colors"
                                                                                                                    title="คลิกเพื่อแก้ไข"
                                                                                                                >
                                                                                                                    {product.partDescription || 'ค่าแรง'}
                                                                                                                </span>
                                                                                                            ) : (
                                                                                                                <span>{product.partDescription || 'ค่าแรง'}</span>
                                                                                                            )}
                                                                                                        </span>
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {product.pricePerUnit > 0 ? product.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {productAmount > 0 ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                                        {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                                    </td>
                                                                                                    <td className="border border-gray-300 px-2 py-1 text-left">
                                                                                                        {renderActionButton(category.mainCate_id, product, product.poRef || '')}
                                                                                                    </td>
                                                                                                </tr>
                                                                                            );
                                                                                        })}
                                                                                    </React.Fragment>
                                                                                );
                                                                            })}
                                                                        </React.Fragment>
                                                                    );
                                                                })}
                                                            </React.Fragment>
                                                        );
                                                    })}
                                                </>
                                            )}

                                            {/* Grand Total Row */}
                                            {(() => {
                                                let grandTotalMaterialAmount = 0;
                                                let grandTotalMaterialWithVat = 0;
                                                let grandTotalLaborAmount = 0;
                                                let grandTotalLaborWithVat = 0;

                                                syncPoData.forEach((category: SyncPoCategory) => {
                                                    const products = getCategoryProducts(category);
                                                    const materialAmount = products
                                                        .filter((p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0), 0);
                                                    const materialWithVat = products
                                                        .filter((p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0) + (p.vat || 0), 0);
                                                    const laborAmount = products
                                                        .filter((p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0), 0);
                                                    const laborWithVat = products
                                                        .filter((p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0) + (p.vat || 0), 0);

                                                    grandTotalMaterialAmount += materialAmount;
                                                    grandTotalMaterialWithVat += materialWithVat;
                                                    grandTotalLaborAmount += laborAmount;
                                                    grandTotalLaborWithVat += laborWithVat;
                                                });

                                                const syncPoTotal = grandTotalMaterialWithVat + grandTotalLaborWithVat;

                                                if (syncPoTotal === 0) return null;

                                                return (
                                                    <tr className="font-semibold bg-yellow-100">
                                                        <td colSpan={4} className="border border-gray-300 px-2 py-2 bg-yellow-100">
                                                            <div className="flex justify-between items-center">
                                                                <div className="flex items-center justify-between w-full">
                                                                    <div className="flex-1"></div>
                                                                    <span>รวม</span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        {/* ค่าวัสดุ */}
                                                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                            {grandTotalMaterialAmount > 0 ? grandTotalMaterialAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                            {grandTotalMaterialWithVat > 0 ? grandTotalMaterialWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                                                        </td>
                                                        {/* ค่าแรง */}
                                                        <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                            {grandTotalLaborAmount > 0 ? grandTotalLaborAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right">
                                                            {grandTotalLaborWithVat > 0 ? grandTotalLaborWithVat.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                                                        </td>
                                                        {/* รวม */}
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">
                                                            {syncPoTotal > 0 ? syncPoTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-left !bg-yellow-100"></td>
                                                    </tr>
                                                );
                                            })()}
                                        </tbody>
                                    </table>
                                    <div className="mt-4">
                                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">หมายเหตุ</label>
                                        <textarea
                                            value={actualRemark}
                                            onChange={(e) => setActualRemark(e.target.value)}
                                            placeholder="หมายเหตุ..."
                                            rows={3}
                                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {isViewMode && (
                            <div className="rounded-md border p-4">
                                <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                                    <span>ส่วนที่ 5 : การปฏิบัติงานประจำวัน</span>
                                </h2>

                                <div className="mt-4 mb-4">
                                    <div className="flex items-center gap-4">
                                        <label className="text-sm font-medium">เลือกวันที่:</label>
                                        <select
                                            value={selectedWorkDateObj ? selectedWorkDateObj.format('YYYY-MM-DD') : ''}
                                            onChange={(e) => {
                                                const selected = dateOptions.find(opt => opt.value === e.target.value);
                                                if (selected) {
                                                    setSelectedWorkDateObj(selected.dateObj);
                                                }
                                            }}
                                            className="border border-gray-300 rounded px-3 py-2 text-sm hover:border-blue-500 bg-white cursor-pointer"
                                        >
                                            <option value="">-- เลือกวันที่ --</option>
                                            {dateOptions.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                // TODO: Fetch data for selected date
                                                const mockData = [
                                                    { id: 1, name: 'นายวรินทร์ เมืองลาย', activities: 1, wageRate: 600, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 600 },
                                                    { id: 2, name: 'นายธวัชชัย ทองสุข', activities: 1, wageRate: 550, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 550 },
                                                    { id: 3, name: 'นายสำเริง ฉางวัง', activities: 1, wageRate: 550, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 550 },
                                                    { id: 4, name: 'นายสุดใจ บัวเดช', activities: 1, wageRate: 440, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 440 },
                                                    { id: 5, name: 'นายสมรักษ์ แก้วอุดม', activities: 1, wageRate: 490, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 490 },
                                                    { id: 6, name: 'นายบรรจบ รอดสีแสน', activities: 1, wageRate: 400, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 1.00, wagePerActivity: 400 }
                                                ];
                                                setDailyWorkData(mockData);
                                            }}
                                            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm">
                                            ดึงข้อมูล
                                        </button>

                                    </div>
                                </div>


                                {/* Daily Work Table */}
                                {dailyWorkData.length > 0 && (
                                    <div className="overflow-x-auto mt-4">
                                        <table className="w-full border-collapse border border-gray-400 text-xs">
                                            <thead className="bg-gray-100">
                                                <tr>
                                                    <th rowSpan={2} className="border border-gray-400 px-2 py-2">no.</th>
                                                    <th rowSpan={2} className="border border-gray-400 px-2 py-2">รายชื่อ</th>
                                                    <th rowSpan={2} className="border border-gray-400 px-2 py-2">ค่าแรง</th>
                                                    <th colSpan={2} className="border border-gray-400 px-2 py-2">เวลาทำงานปกติ</th>
                                                    <th colSpan={2} className="border border-gray-400 px-2 py-2">ต่อ OT</th>
                                                    <th rowSpan={2} className="border border-gray-400 px-2 py-2">จำนวน ชม.</th>
                                                    <th rowSpan={2} className="border border-gray-400 px-2 py-2">ค่าแรง / กิจกรรม</th>
                                                </tr>
                                                <tr>
                                                    <th className="border border-gray-400 px-2 py-1">เวลาเริ่ม</th>
                                                    <th className="border border-gray-400 px-2 py-1">เวลาสิ้นสุด</th>
                                                    <th className="border border-gray-400 px-2 py-1">เวลาเริ่ม</th>
                                                    <th className="border border-gray-400 px-2 py-1">เวลาสิ้นสุด</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {dailyWorkData.map((row, index) => (
                                                    <tr key={row.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">{row.id}</td>
                                                        <td className="border border-gray-400 px-2 py-2">{row.name}</td>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">{row.wageRate}</td>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">
                                                            {!isViewMode ? (
                                                                <input
                                                                    type="text"
                                                                    value={row.normalStart}
                                                                    onChange={(e) => {
                                                                        const newData = [...dailyWorkData];
                                                                        newData[index].normalStart = e.target.value;
                                                                        setDailyWorkData(newData);
                                                                    }}
                                                                    className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                                                    placeholder="8.00"
                                                                />
                                                            ) : (
                                                                row.normalStart
                                                            )}
                                                        </td>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">
                                                            {!isViewMode ? (
                                                                <input
                                                                    type="text"
                                                                    value={row.normalEnd}
                                                                    onChange={(e) => {
                                                                        const newData = [...dailyWorkData];
                                                                        newData[index].normalEnd = e.target.value;
                                                                        setDailyWorkData(newData);
                                                                    }}
                                                                    className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                                                    placeholder="17.00"
                                                                />
                                                            ) : (
                                                                row.normalEnd
                                                            )}
                                                        </td>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">
                                                            {!isViewMode ? (
                                                                <input
                                                                    type="text"
                                                                    value={row.otStart}
                                                                    onChange={(e) => {
                                                                        const newData = [...dailyWorkData];
                                                                        newData[index].otStart = e.target.value;
                                                                        setDailyWorkData(newData);
                                                                    }}
                                                                    className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                                                />
                                                            ) : (
                                                                row.otStart
                                                            )}
                                                        </td>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">
                                                            {!isViewMode ? (
                                                                <input
                                                                    type="text"
                                                                    value={row.otEnd}
                                                                    onChange={(e) => {
                                                                        const newData = [...dailyWorkData];
                                                                        newData[index].otEnd = e.target.value;
                                                                        setDailyWorkData(newData);
                                                                    }}
                                                                    className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                                                />
                                                            ) : (
                                                                row.otEnd
                                                            )}
                                                        </td>
                                                        <td className="border border-gray-400 px-2 py-2 text-center">
                                                            {row.totalWage.toFixed(2)}
                                                        </td>
                                                        <td className="border border-gray-400 px-2 py-2 text-right">
                                                            {row.wagePerActivity.toLocaleString('th-TH')}
                                                        </td>
                                                    </tr>
                                                ))}
                                                <tr className="bg-gray-200 font-semibold">
                                                    <td colSpan={8} className="border border-gray-400 px-2 py-2 text-center">รวม</td>
                                                    <td className="border border-gray-400 px-2 py-2 text-right">
                                                        {dailyWorkData.reduce((sum, row) => sum + row.wagePerActivity, 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                <div>
                                    <h4 className="mt-4 mb-4 text-lg font-semibold">รายละเอียดการปฏิบัติงาน</h4>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                            {mockWorkDetail}
                                        </p>
                                    </div>

                                    {/* Image Gallery */}
                                    <div className="mt-6">
                                        <h5 className="text-md font-semibold mb-3">รูปภาพการทำงาน</h5>
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                            {dailyWorkImages.map((image, index) => (
                                                <div
                                                    key={index}
                                                    className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                                    onClick={() => openLightbox(index)}
                                                >
                                                    <img
                                                        src={image}
                                                        alt={`งานประจำวัน ${index + 1}`}
                                                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                                    />
                                                    <div className="absolute inset-0 transition-all flex items-center justify-center">
                                                        <span className="text-white opacity-0 hover:opacity-100 text-2xl">🔍</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* {!isViewMode && (
                            <div className="rounded-md border p-4">
                                <h2 className="mb-4 text-lg font-semibold">สถานะ</h2>
                                <div className="mb-2 flex items-center space-x-4">
                                    <Radio
                                        label="รออนุมัติ"
                                        value="0"
                                        id="0"
                                        name="0"
                                        checked={checked === 0}
                                        onChange={() => setChecked(0)}
                                    />
                                    <Radio
                                        label="อนุมัติ"
                                        value="1"
                                        id="1"
                                        name="1"
                                        checked={checked === 1}
                                        onChange={() => setChecked(1)}
                                    />
                                    <Radio
                                        label="ไม่อนุมัติ"
                                        value="2"
                                        id="2"
                                        name="2"
                                        checked={checked === 2}
                                        onChange={() => setChecked(2)}
                                    />
                                </div>
                               
                                <div className="flex items-center space-x-4">
                                    <textarea
                                        placeholder="ระบุเหตุผล"
                                        rows={4}
                                        className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                                    ></textarea>
                                </div>
                            </div>
                        )} 
                        */ }

                        {!isViewMode && (
                            <>
                                <div className="flex justify-end space-x-4 border-t pt-6">
                                    <button
                                        type="submit"
                                        disabled={
                                            !selectedProject ||
                                            !employeeInfo?.company_id ||
                                            (buildingType === 3 && (!actualStartDate || !actualEndDate))
                                        }
                                        className="primary-root ml-4 flex items-center rounded-lg px-6 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        บันทึก
                                        {/* {isEditMode ? 'บันทึก' : 'บันทึก'} */}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                                    >
                                        ยกเลิก
                                    </button>
                                </div>
                            </>
                        )}

                        {/*  ติดตามสถานะงานซ่อม */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="rounded-md border p-4">
                                <div className="mt-4">
                                    <h3 className="text-md mb-2 font-semibold">
                                        ติดตามสถานะแจ้งซ่อม
                                    </h3>
                                    {(repairRequestData?.serviceReqLog && repairRequestData.serviceReqLog.length > 0) || (ticketDetails?.reqLog && ticketDetails.reqLog.length > 0) ? (
                                        <ul
                                            aria-label="Activity feed"
                                            className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                                        >
                                            {(repairRequestData?.serviceReqLog && repairRequestData.serviceReqLog.length > 0
                                                ? repairRequestData.serviceReqLog
                                                : ticketDetails?.reqLog || []
                                            ).map((log) => (
                                                <li
                                                    key={log.serviceReqLog_id}
                                                    className="relative pl-8"
                                                >
                                                    <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-blue-500 ring-2 ring-white">
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            strokeWidth="1.5"
                                                            stroke="currentColor"
                                                            className="w-5 h-5"
                                                            role="presentation"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                                                            />
                                                        </svg>
                                                    </span>
                                                    <div className="flex flex-col flex-1 gap-0">
                                                        <h4 className="text-base font-medium text-blue-500">
                                                            {log.log_title}
                                                            <span className="text-base text-green-500 ms-2">
                                                                {new Date(log.log_date).toLocaleDateString(
                                                                    "th-TH",
                                                                    {
                                                                        year: "numeric",
                                                                        month: "2-digit",
                                                                        day: "2-digit",
                                                                        hour: "2-digit",
                                                                        minute: "2-digit",
                                                                    }
                                                                )}
                                                            </span>
                                                        </h4>
                                                        <p className="text-sm text-slate-500">
                                                            โดย: {log.log_by_name}
                                                        </p>
                                                        <p className="text-sm mt-1 text-slate-600 break-words whitespace-pre-line">
                                                            {log.log_description}
                                                        </p>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <div className="py-12 text-center text-gray-500">
                                            ไม่พบข้อมูลการดำเนินการ
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-md border p-4">
                                <div className="mt-4">
                                    <h3 className="text-md mb-2 font-semibold">
                                        การประเมินความพึงพอใจ
                                    </h3>
                                    <Star rating={employeeInfo?.assessment_star ?? 0} />
                                    <p>
                                        ความเห็นของผู้รับบริการ : {employeeInfo?.assessment_remark ?? '-'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        {/*  ติดตามสถานะงานซ่อม */}
                    </div>

                </form>
            </div >



            {/* Calendar Popup - Using Portal to render at body level */}
            {
                calendarOpen && typeof document !== 'undefined' && createPortal(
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
                                minDate={
                                    activeCalendar === 'end' && startDateObj ? startDateObj :
                                        activeCalendar === 'actual-end' && actualStartDateObj ? actualStartDateObj :
                                            undefined
                                }
                            />
                        </div>
                    </>,
                    document.body
                )
            }

            {/* Lightbox for Daily Work Images */}
            {
                isLightboxOpen && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-90">
                        {/* Close button */}
                        <button
                            onClick={closeLightbox}
                            className="absolute top-4 right-4 text-white text-4xl hover:text-gray-300 z-10"
                            aria-label="Close"
                        >
                            ×
                        </button>

                        {/* Previous button */}
                        <button
                            onClick={prevImage}
                            className="absolute left-4 text-white text-6xl hover:text-gray-300 z-10"
                            aria-label="Previous"
                        >
                            ‹
                        </button>

                        {/* Image */}
                        <div className="relative max-w-7xl max-h-screen p-4">
                            <img
                                src={dailyWorkImages[currentImageIndex]}
                                alt={`รูปภาพงานประจำวัน ${currentImageIndex + 1}`}
                                className="max-w-full max-h-[90vh] object-contain"
                            />
                            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white text-lg bg-black bg-opacity-50 px-4 py-2 rounded">
                                {currentImageIndex + 1} / {dailyWorkImages.length}
                            </div>
                        </div>

                        {/* Next button */}
                        <button
                            onClick={nextImage}
                            className="absolute right-4 text-white text-6xl hover:text-gray-300 z-10"
                            aria-label="Next"
                        >
                            ›
                        </button>

                        {/* Keyboard navigation hint */}
                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm opacity-50">
                            กดลูกศร ← → เพื่อเปลี่ยนภาพ | กด ESC เพื่อปิด
                        </div>
                    </div>,
                    document.body
                )
            }

            {/* Lightbox for Attachments */}
            {isAttachmentLightboxOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-90">
                    {/* Close button */}
                    <button
                        onClick={closeAttachmentLightbox}
                        className="absolute top-4 right-4 text-white text-4xl hover:text-gray-300 z-10"
                        aria-label="Close"
                    >
                        ×
                    </button>

                    {/* Previous button */}
                    <button
                        onClick={prevAttachmentImage}
                        className="absolute left-4 text-white text-6xl hover:text-gray-300 z-10"
                        aria-label="Previous"
                    >
                        ‹
                    </button>

                    {/* Image */}
                    <div className="relative max-w-7xl max-h-screen p-4">
                        {(() => {
                            const currentFile = attachmentImageFiles[currentAttachmentIndex] as any;
                            const fileUrl = currentFile?.linkFile || '';
                            const fileName = currentFile?.file_name || currentFile?.name || '';
                            return (
                                <>
                                    <img
                                        src={fileUrl}
                                        alt={fileName}
                                        className="max-w-full max-h-[90vh] object-contain"
                                    />
                                    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white text-lg bg-black bg-opacity-50 px-4 py-2 rounded">
                                        {currentAttachmentIndex + 1} / {attachmentImageFiles.length}
                                    </div>
                                </>
                            );
                        })()}
                    </div>

                    {/* Next button */}
                    <button
                        onClick={nextAttachmentImage}
                        className="absolute right-4 text-white text-6xl hover:text-gray-300 z-10"
                        aria-label="Next"
                    >
                        ›
                    </button>

                    {/* Keyboard navigation hint */}
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm opacity-50">
                        กดลูกศร ← → เพื่อเปลี่ยนภาพ | กด ESC เพื่อปิด
                    </div>
                </div>,
                document.body
            )}
        </div >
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
