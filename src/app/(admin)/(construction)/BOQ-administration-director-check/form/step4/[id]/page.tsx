'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import Select, { MultiValue } from 'react-select';
import { AsyncPaginate, type LoadOptions } from 'react-select-async-paginate';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2Api';

import Radio from '@/components/form/input/Radio';
import Star from '@/components/ui/badges/StarDisplay';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from '@/services/api';
import { depwn2021Service } from '@/services/depwn2021Service';
import { useAuth } from '@/context/auth/AuthContext';
import Checkbox from '@/components/form/input/Checkbox';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faRotate } from '@fortawesome/free-solid-svg-icons';
import TextArea from 'antd/es/input/TextArea';
import { TimePicker, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import { getServiceStatusByRunningNo, REPAIR_TYPE_PJ } from '@/components/pj/constant';
import { formatThaiDateWithAbbreviation, formatThaiDateWithFullMonth } from '@/utils/dateTimeFormatUtils';
import { encrypt } from '@/lib/encryption';
import AsyncSelect from 'react-select/async';
import { SingleValue } from 'react-select';
import { EstimatedExpenseTable } from '@/components/construction/EstimatedExpenseTable';
import PaymentInstallmentSection, {
    type PaymentTermsMap,
} from '@/components/construction/PaymentInstallmentSection';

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
    description?: string;
}

interface CompanyApiResponseItem {
    id: string;
    text: string;
    code?: string;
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
    priceOrderCompleted?: number;
}

// Interface สำหรับ Child Item (รายการย่อยระดับที่ 2)
interface ChildItem {
    id: string;
    itemNo: number | string;
    // อ้างอิง cate_id จาก API (Level 2) ถ้ามี
    cateId?: number;
    // (รองรับการแสดงหัวข้อย่อย cateL1 แบบ 4 ระดับ)
    sectionItemNo?: string; // เช่น "1.1"
    sectionName?: string; // เช่น "งานโครงสร้างหลังคา"
    sectionCateL1Id?: number;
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
}

interface SyncPoL1Item {
    cateL1_id: number;
    mainCate_id: number;
    mainCateL1_no: string;
    cateL1_name: string;
    products: SyncPoProduct[];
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
    bill_company_code?: string | null;
    company_code?: string | null;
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
    reCheck_remark?: string | null;
    get_job_date: string | null;
    engineer: string | null;
    part_name_engineer: string | null;
    engineer_name: string | null;
    foreman?: number | null;
    head_technician?: number | null;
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
    project_note?: string;
    reason_code?: string;
    reason_code_description?: string;
    class_id?: string;
    class_description?: string;
}


// Time picker แบบ 2 คอลัมน์ (ชั่วโมง/นาที) พร้อมปุ่ม Now/OK ของ antd
// ใช้แทน native <input type="time"> เพราะ globals.css ซ่อนไอคอน picker ของ browser ไว้
const HourMinuteSelect = ({
    value,
    onChange,
    disabled = false,
}: {
    value: string; // "HH:mm"
    onChange: (value: string) => void;
    disabled?: boolean;
}) => {
    // แปลง "HH:mm" -> dayjs โดยไม่พึ่ง plugin customParseFormat
    const toDayjs = (time: string) => {
        if (!time) return null;
        const [h, m] = time.split(':').map((v) => parseInt(v, 10));
        if (Number.isNaN(h) || Number.isNaN(m)) return null;
        return dayjs().hour(h).minute(m).second(0).millisecond(0);
    };

    return (
        <ConfigProvider locale={enUS}>
            <TimePicker
                value={toDayjs(value)}
                onChange={(d) => onChange(d ? d.format('HH:mm') : '00:00')}
                format="HH:mm"
                minuteStep={1}
                disabled={disabled}
                placeholder="เลือกเวลา"
                allowClear={false}
                className="w-full"
            />
        </ConfigProvider>
    );
};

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
    const [selectedHeadTechnicianOptions, setSelectedHeadTechnicianOptions] = useState<UnderTakerOption[]>([]);
    const [selectedSuppliers, setSelectedSuppliers] = useState<SupplierOption[]>([]);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [acceptTermsEdit, setAcceptTermsEdit] = useState(false);
    const [editReason, setEditReason] = useState('');
    const editReasonRef = useRef<any>(null);
    const [isSubmitLoading, setIsSubmitLoading] = useState(false);
    const [isCancelLoading, setIsCancelLoading] = useState(false);
    const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({} as EmployeeInfo);
    const companiesMapRef = useRef<Map<string, string>>(new Map());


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
                    name: 'PartNum | PartName',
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
                    name: 'PartNum | PartName',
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
                    name: 'PartNum | PartName',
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

    // ใช้เปิด/ปิดตารางประมาณการแบบเดิม (read-excel) — ปัจจุบันใช้ component กลางเหมือน assign-task/view
    const USE_LEGACY_ESTIMATED_TABLE = false;

    // ข้อมูล options สำหรับ ประเภทอาคาร
    const buildingTypeOptions = [
        { value: '1', label: 'รออนุมัติโครงการ' },
        { value: '2', label: 'อยู่ระหว่างดำเนินงาน' },
        { value: '3', label: 'แล้วเสร็จ' },
        { value: '4', label: 'ยกเลิก' },
    ];


    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [repairRequestData, setRepairRequestData] = useState<RepairRequestDetailResponse | null>(null);

    // งวดชำระของผู้รับเหมา (รองรับทั้งโหมด view/edit)
    const [paymentTerms, setPaymentTerms] = useState<PaymentTermsMap>({});
    const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
    const [problemDetail, setProblemDetail] = useState<string>('');
    const [projectNote, setProjectNote] = useState<string>('');
    const [syncPoData, setSyncPoData] = useState<SyncPoCategory[]>([]);

    // State สำหรับประเภทการเบิก (Reason Code / PartClass)
    const [reasonCodeOptions, setReasonCodeOptions] = useState<SelectOption[]>([]);
    const [selectedReasonCode, setSelectedReasonCode] = useState<SelectOption | null>(null);
    const [partClassOptions, setPartClassOptions] = useState<SelectOption[]>([]);
    const [selectedPartClass, setSelectedPartClass] = useState<SelectOption | null>(null);

    const fetchReasonCodeData = useCallback(async (companyCode: string) => {
        try {
            const formData = {
                company: companyCode || 'PTG',
                filter: '',
                userID: user?.username || user?.user_name || 'sereephapd'
            };
            const result = await depwn2021Service.getReasonCodeByQuery(formData);
            const data = (result as { data?: any[] })?.data;
            if (Array.isArray(data)) {
                const options = data.map((item: any) => ({
                    value: item.ReasonCode || item.reasonCode || item.id || '',
                    label: item.Description ? `${item.ReasonCode || item.reasonCode} - ${item.Description}` : (item.ReasonCode || item.reasonCode || 'Unknown'),
                    description: item.Description || ''
                }));
                setReasonCodeOptions(options);
            } else {
                setReasonCodeOptions([]);
            }
        } catch (error) {
            console.error('Error fetching Reason Code data:', error);
            setReasonCodeOptions([]);
        }
    }, [user]);

    const fetchPartClassData = useCallback(async (companyCode: string) => {
        try {
            const approvalApiUrl = process.env.NEXT_PUBLIC_API_APPROVE_APIX_URL || 'https://www.ptg.co.th/approvalapiex';

            // ส่วนที่ 1: ขอ Token พิเศษ (gentoken)
            const username = user?.username || user?.user_name || "sereephapd";
            const tokenVal = encrypt(username);
            const authResponse = await fetch(
                `${approvalApiUrl}/v1/auth/employee/gentoken/${tokenVal}`,
                {
                    method: 'POST',
                    headers: {
                        accept: '*/*',
                    },
                }
            );

            if (!authResponse.ok) throw new Error(`Auth failed: ${authResponse.status}`);
            const authData = await authResponse.json();
            const actualToken = authData?.results?.token;
            if (!actualToken) throw new Error('Token not found');

            // ส่วนที่ 2: ดึงข้อมูล PartClass ด้วย Token ที่ได้
            const url = `${approvalApiUrl}/v1/erp/getPartClass/${companyCode || "PTG24"}/ALL`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'accept': '*/*',
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${actualToken}`,
                },
                body: JSON.stringify({})
            });

            if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);

            const data = await response.json();
            // รองรับทั้ง status: "success", true, หรือ 200 และลองหา data/results ทั้งตัวเล็กตัวใหญ่
            const results = data?.results || data?.data || (Array.isArray(data) ? data : []);

            if (Array.isArray(results) && results.length > 0) {
                const options = results.map((item: any) => ({
                    value: item.classID || item.class_id || item.id || '',
                    label: (item.description || item.Description)
                        ? `${item.classID || item.class_id} - ${item.description || item.Description}`
                        : (item.classID || item.class_id || item.id || 'Unknown'),
                    description: item.description || item.Description || ''
                }));
                setPartClassOptions(options);
            } else {
                setPartClassOptions([]);
            }
        } catch (error) {
            console.error('Error fetching Part Class data:', error);
            setPartClassOptions([]);
        }
    }, [user]);

    // เพิ่ม useEffect เพื่อเก็บ company map ตอนโหลดหน้า
    useEffect(() => {
        const fetchCompanyMap = async () => {
            try {
                const res = await callApi<CompanyApiResponseItem[]>(
                    `${API_BASE_URL}/v1/select/${user?.is_admin ? 'company' : 'companysByLogin'}`,
                    'POST',
                    { length: '-1', search: '' }
                );
                if (Array.isArray(res)) {
                    res.forEach((item) => {
                        // เก็บ mapping โดยแปลง id เป็น string เสมอ 
                        // และ priority: item.code (เช่น PTG24) -> item.text -> 'PTG'
                        companiesMapRef.current.set(String(item.id), item.code ?? 'PTG');
                    });
                }
            } catch (error) {
                console.error('Failed to fetch company map:', error);
            }
        };

        if (user) {
            fetchCompanyMap();
        }
    }, [user]);

    useEffect(() => {
        // ใช้ company จาก dropdown (บริษัท:) เท่านั้น — ส่ง code ให้ API ไม่ใช่ id (UUID)
        const companyRaw = employeeInfo?.company;
        if (!companyRaw) return;
        const companyCode = companiesMapRef.current.get(String(companyRaw)) ?? companyRaw;
        fetchReasonCodeData(companyCode);
        fetchPartClassData(companyCode);
    }, [employeeInfo?.company, fetchReasonCodeData, fetchPartClassData]);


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

                // หักเวลาพัก (ชม.) — เติมค่าจาก API (have_lunch เก็บเป็นนาทีใน DB, backend แปลงเป็นชั่วโมงให้แล้ว)
                const haveLunchHours = (response as any)?.have_lunch;
                if (haveLunchHours !== null && haveLunchHours !== undefined && haveLunchHours !== '' && Number(haveLunchHours) > 0) {
                    setHasBreakTime(true);
                    setBreakTimeHours(String(haveLunchHours));
                } else {
                    setHasBreakTime(false);
                    setBreakTimeHours('');
                }

                // Update employee info with API data
                // Set company_id from bill_company_id for the บริษัท dropdown
                const companyId = response.bill_company_id ?? response.company_id ?? '';
                const companyCodeFromMap = companyId ? companiesMapRef.current.get(String(companyId)) : undefined;
                setEmployeeInfo({
                    ...(response as unknown as EmployeeInfo),
                    company_id: companyId,
                    // เก็บ code (เช่น PTG) ไว้ใน field company — ใช้ code ไม่ใช่ id ตอนเรียก get-reason-code
                    company: response.bill_company_code || response.company_code || companyCodeFromMap || 'PTG'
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

                // Set problem detail from API
                if (response.serviceReqList?.[0]?.problem_detail) {
                    setProblemDetail(response.serviceReqList[0].problem_detail);
                }

                // Set project note from API
                if (response.project_note) {
                    setProjectNote(response.project_note);
                }

                // Set Reason Code from API
                if (response.reason_code) {
                    setSelectedReasonCode({
                        value: response.reason_code,
                        label: response.reason_code_description ? `${response.reason_code} - ${response.reason_code_description}` : response.reason_code,
                        description: response.reason_code_description
                    });
                }

                // Set Part Class from API
                if (response.class_id) {
                    setSelectedPartClass({
                        value: response.class_id,
                        label: response.class_description ? `${response.class_id} - ${response.class_description}` : response.class_id,
                        description: response.class_description
                    });
                }

                // Initialize payment terms from API node PJ_serviceReq_payments
                const payments = (response as any)?.PJ_serviceReq_payments;
                if (Array.isArray(payments) && payments.length > 0) {
                    const initialPaymentTerms: PaymentTermsMap = {};
                    payments.forEach((pay: any) => {
                        initialPaymentTerms[pay.supplierId] = {
                            supplierId: pay.supplierId,
                            supplierName: pay.supplierName,
                            totalLabor: Number(pay.price_total) || 0,
                            orderedLabor: 0,
                            remainingLabor: Number(pay.price_total) || 0,
                            installmentCount: Number(pay.periodQty) || (Array.isArray(pay.periodDetail) ? pay.periodDetail.length : 1),
                            installments: Array.isArray(pay.periodDetail)
                                ? pay.periodDetail.map((d: any) => ({
                                    period: Number(d.period),
                                    percentage: Number(d.percentage) || 0,
                                    amount: Number(d.amount) || 0,
                                    condition: d.condition || '',
                                }))
                                : [],
                        };
                    });
                    setPaymentTerms(initialPaymentTerms);
                } else {
                    setPaymentTerms({});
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

        const pick = (obj: any, keys: string[]) => {
            for (const k of keys) {
                const v = obj?.[k];
                if (v !== null && v !== undefined) return v;
            }
            return undefined;
        };

        const hasAny = (obj: any, keys: string[]) =>
            keys.some((k) => obj?.[k] !== null && obj?.[k] !== undefined);

        const cateL1IdKeys = ['cateL1_id', 'cateL1Id', 'cate_l1_id', 'cate_l1Id'];
        const cateL1NameKeys = ['cateL1_name', 'cateL1Name', 'cate_l1_name', 'cate_l1Name'];
        const mainCateL1NoKeys = ['mainCateL1_no', 'mainCateL1No', 'mainCate_l1_no', 'mainCate_l1No'];

        const normalizePurchaseCompanyCode = (item: any): string | undefined => {
            const raw =
                item?.purchaseCompanyCode ??
                item?.purchase_company_code ??
                item?.purchaseCompany_code ??
                item?.companyCode ??
                item?.company_code ??
                null;
            const normalized =
                raw === null || raw === undefined ? undefined : String(raw).trim();
            return normalized && normalized !== '' && normalized !== '0' && normalized.toLowerCase() !== 'null'
                ? normalized
                : undefined;
        };

        // ตรวจสอบโครงสร้าง: 4 ระดับ (mainCate->cateL1->cate->list) หรือ 3 ระดับ (mainCate->cate->list)
        const is4Level = (main: any) => {
            const firstChild = main?.children?.[0];
            const firstGrand = firstChild?.children?.[0];
            if (!firstChild) return false;
            return (
                hasAny(firstChild, cateL1IdKeys) ||
                hasAny(firstChild, cateL1NameKeys) ||
                hasAny(firstChild, mainCateL1NoKeys) ||
                (firstGrand && (firstGrand?.cate_id != null || firstGrand?.cateId != null))
            );
        };

        return apiData.map((main: any) => {
            const childItems: ChildItem[] = [];
            const rawChildren = main?.children ?? [];

            // flatten 4-level ให้กลายเป็น children (cate) พร้อมข้อมูล section (cateL1)
            if (is4Level(main)) {
                for (const cateL1 of rawChildren) {
                    const sectionItemNo = String(
                        pick(cateL1, [...mainCateL1NoKeys, 'mainCate_no', 'mainCateNo']) ?? '',
                    );
                    const sectionName = String(
                        pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName', 'name']) ?? '',
                    );
                    const sectionCateL1IdRaw = pick(cateL1, cateL1IdKeys);
                    const sectionCateL1Id = typeof sectionCateL1IdRaw === 'number' ? sectionCateL1IdRaw : undefined;

                    const cateList = cateL1?.children ?? [];
                    for (const cate of cateList) {
                        const grandChildren: GrandchildItem[] = (cate?.children ?? []).map((item: any) => {
                            const quantity = Number(item?.quantity ?? 0) || 0;
                            const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
                            const materialTotal =
                                Number(item?.material_price_total ?? 0) || quantity * materialPricePerUnit;
                            const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
                            const laborTotal =
                                Number(item?.labor_price_total ?? 0) || quantity * laborPricePerUnit;
                            const sumAllTotal =
                                Number(item?.total_all ?? 0) || materialTotal + laborTotal;
                            const priceOrderCompleted = Number(item?.price_order_completed ?? 0) || 0;

                            return {
                                id: `grandchild-${item?.list_id ?? `${main?.mainCate_id}-${cate?.cate_id}-${item?.list_name}`}`,
                                name: String(pick(item, ['list_name', 'listName']) ?? ''),
                                partNo: String(pick(item, ['ref_productCode', 'refProductCode', 'productCode']) ?? ''),
                                quantity,
                                unit: String(pick(item, ['units', 'unit']) ?? ''),
                                pricePerUnit: materialPricePerUnit,
                                total: materialTotal,
                                laborPricePerUnit,
                                laborTotal,
                                sumAllTotal,
                                description: (() => {
                                    let d = item?.description ? String(item.description) : '';
                                    if (item?.supplierName && item?.supplierId !== '00000000') {
                                        const parts = String(item.supplierName).split(' | ');
                                        const cleanName = parts.length > 1 ? parts[1].trim() : parts[0].trim();
                                        if (cleanName && cleanName !== 'ไม่ระบุ') d = cleanName;
                                    }
                                    return d;
                                })(),
                                isOther: item?.is_other === 1,
                                purchaseCompanyCode: normalizePurchaseCompanyCode(item),
                                priceOrderCompleted,
                            };
                        });

                        const total = grandChildren.reduce((sum, gc) => sum + gc.total, 0);
                        const laborTotal = grandChildren.reduce((sum, gc) => sum + gc.laborTotal, 0);
                        const sumAllTotal = grandChildren.reduce((sum, gc) => sum + gc.sumAllTotal, 0);

                        // คำอธิบายผู้รับผิดชอบ
                        let description = '';
                        const isPtg = Boolean(cate?.is_responsible_ptg);
                        const isSupplier = Boolean(cate?.is_responsible_supplier);
                        if (isPtg && isSupplier) description = 'ผู้รับผิดชอบ: PTG, ผู้รับเหมา';
                        else if (isPtg) description = 'ใช้พนักงาน PTG';
                        else if (isSupplier) description = 'บริษัทผู้รับเหมา';
                        const cateSupplierName1 = cate?.supplier_name || cate?.supplierName || '';
                        if (isSupplier && cateSupplierName1) {
                            const cateParts = String(cateSupplierName1).split(' | ');
                            const cateCleanName = cateParts.length > 1 ? cateParts[1].trim() : cateParts[0].trim();
                            if (cateCleanName) description += ` (${cateCleanName})`;
                        }

                        childItems.push({
                            id: `child-${pick(cate, ['cate_id', 'cateId']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cate, ['cate_name', 'cateName', 'name'])}`}`,
                            itemNo: String(pick(cate, ['mainCate_no', 'mainCateNo']) ?? ''),
                            cateId: typeof pick(cate, ['cate_id', 'cateId']) === 'number' ? pick(cate, ['cate_id', 'cateId']) : undefined,
                            sectionItemNo,
                            sectionName,
                            sectionCateL1Id,
                            name: String(pick(cate, ['cate_name', 'cateName', 'name']) ?? ''),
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
                        });
                    }
                }
            } else {
                // 3-level: mainCate -> cate -> list
                for (const cate of rawChildren) {
                    const grandChildren: GrandchildItem[] = (cate?.children ?? []).map((item: any) => {
                        const quantity = Number(item?.quantity ?? 0) || 0;
                        const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
                        const materialTotal =
                            Number(item?.material_price_total ?? 0) || quantity * materialPricePerUnit;
                        const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
                        const laborTotal =
                            Number(item?.labor_price_total ?? 0) || quantity * laborPricePerUnit;
                        const sumAllTotal =
                            Number(item?.total_all ?? 0) || materialTotal + laborTotal;
                        const priceOrderCompleted = Number(item?.price_order_completed ?? 0) || 0;

                        return {
                            id: `grandchild-${item?.list_id ?? `${main?.mainCate_id}-${cate?.cate_id}-${item?.list_name}`}`,
                            name: String(pick(item, ['list_name', 'listName']) ?? ''),
                            partNo: String(pick(item, ['ref_productCode', 'refProductCode', 'productCode']) ?? ''),
                            quantity,
                            unit: String(pick(item, ['units', 'unit']) ?? ''),
                            pricePerUnit: materialPricePerUnit,
                            total: materialTotal,
                            laborPricePerUnit,
                            laborTotal,
                            sumAllTotal,
                            description: (() => {
                                let d = item?.description ? String(item.description) : '';
                                if (item?.supplierName && item?.supplierId !== '00000000') {
                                    const parts = String(item.supplierName).split(' | ');
                                    const cleanName = parts.length > 1 ? parts[1].trim() : parts[0].trim();
                                    if (cleanName && cleanName !== 'ไม่ระบุ') d = cleanName;
                                }
                                return d;
                            })(),
                            isOther: item?.is_other === 1,
                            purchaseCompanyCode: normalizePurchaseCompanyCode(item),
                            priceOrderCompleted,
                        };
                    });

                    const total = grandChildren.reduce((sum, gc) => sum + gc.total, 0);
                    const laborTotal = grandChildren.reduce((sum, gc) => sum + gc.laborTotal, 0);
                    const sumAllTotal = grandChildren.reduce((sum, gc) => sum + gc.sumAllTotal, 0);

                    // คำอธิบายผู้รับผิดชอบ
                    let description = '';
                    const isPtg = Boolean(cate?.is_responsible_ptg);
                    const isSupplier = Boolean(cate?.is_responsible_supplier);
                    if (isPtg && isSupplier) description = 'ผู้รับผิดชอบ: PTG, ผู้รับเหมา';
                    else if (isPtg) description = 'ใช้พนักงาน PTG';
                    else if (isSupplier) description = 'บริษัทผู้รับเหมา';
                    const cateSupplierName2 = cate?.supplier_name || cate?.supplierName || '';
                    if (isSupplier && cateSupplierName2) {
                        const cateParts = String(cateSupplierName2).split(' | ');
                        const cateCleanName = cateParts.length > 1 ? cateParts[1].trim() : cateParts[0].trim();
                        if (cateCleanName) description += ` (${cateCleanName})`;
                    }

                    childItems.push({
                        id: `child-${pick(cate, ['cate_id', 'cateId']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cate, ['cate_name', 'cateName', 'name'])}`}`,
                        itemNo: String(pick(cate, ['mainCate_no', 'mainCateNo']) ?? ''),
                        cateId: typeof pick(cate, ['cate_id', 'cateId']) === 'number' ? pick(cate, ['cate_id', 'cateId']) : undefined,
                        name: String(pick(cate, ['cate_name', 'cateName', 'name']) ?? ''),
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
                    });
                }
            }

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

    const calculateOrderedGrandTotal = (): number => {
        return projectItems.reduce((sum, parent) => {
            const parentOrderedTotal = (parent.children ?? []).reduce((s, ch) => {
                return s + (ch.children ?? []).reduce((g, gc: any) => g + (Number(gc.priceOrderCompleted) || 0), 0);
            }, 0);
            return sum + parentOrderedTotal;
        }, 0);
    };

    const groupChildrenBySection = (children: ChildItem[]) => {
        const groups: Array<{ key: string; itemNo?: string; name?: string; children: ChildItem[] }> = [];
        const map = new Map<string, { key: string; itemNo?: string; name?: string; children: ChildItem[] }>();

        const parseSectionNoFromItemNo = (itemNo: number | string): string | undefined => {
            const str = String(itemNo ?? '').trim();
            if (!str) return undefined;
            const parts = str.split('.');
            if (parts.length < 2) return undefined;
            return `${parts[0]}.${parts[1]}`;
        };

        for (const child of children ?? []) {
            const sectionNo = (child.sectionItemNo && String(child.sectionItemNo).trim() !== '')
                ? String(child.sectionItemNo).trim()
                : parseSectionNoFromItemNo(child.itemNo);
            const key = sectionNo || '__no_section__';

            const existing = map.get(key);
            if (!existing) {
                const entry = {
                    key,
                    itemNo: sectionNo,
                    name: child.sectionName,
                    children: [child],
                };
                map.set(key, entry);
                groups.push(entry);
            } else {
                // เติมชื่อหมวดถ้าเจอชื่อที่ยังว่าง
                if ((!existing.name || String(existing.name).trim() === '') && child.sectionName) {
                    existing.name = child.sectionName;
                }
                existing.children.push(child);
            }
        }

        return groups;
    };

    // Fetch companies data for Select2 component
    // ต้อง memo ไว้ เพราะ Select2Api ใช้ fetchOptions เป็น dependency ของ useEffect
    // ถ้าสร้างใหม่ทุก render จะยิง API ซ้ำทุกครั้งที่ component re-render
    const fetchCompaniesData = useCallback(async (query: string): Promise<SelectOption[]> => {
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

            // เก็บ mapping company_id -> company_code เพื่อใช้ resolve ตอนเปลี่ยน dropdown
            res.forEach((item) => {
                companiesMapRef.current.set(item.id, item.code ?? 'PTG');
            });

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
    }, [user?.is_admin]);

    // Fetch projects data for Select2 component (รายการแรก: ไม่ระบุโครงการหลัก)
    const fetchProjectsData = useCallback(async (query: string): Promise<SelectOption[]> => {
        try {
            const res = await callApi<any[]>(
                `${API_BASE_URL}/v1/select/project-information`,
                'POST',
                { search: query }
            );

            if (!Array.isArray(res)) {
                console.warn('Unexpected API response format.');
                return [{ value: '', label: 'ไม่ระบุโครงการหลัก' }];
            }

            const list = res.map((item) => ({
                value: item.id,
                label: item.text,
            }));
            return [{ value: '', label: 'ไม่ระบุโครงการหลัก' }, ...list];
        } catch (error) {
            console.error('Failed to fetch projects:', error);
            return [{ value: '', label: 'ไม่ระบุโครงการหลัก' }];
        }
    }, []);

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
    // NOTE: Next.js (app router) patch window.history.replaceState ไว้ ทำให้ทุกครั้งที่เรียก
    // จะ dispatch router update → useSearchParams() คืน object ใหม่ → effect ที่ dep [searchParams]
    // จะรันซ้ำ → เรียก replaceState อีก → วน loop ไม่รู้จบจนหน้าค้าง
    // จึงต้อง (1) ใช้ string เป็น dep แทน object และ (2) เรียก replaceState เฉพาะตอน URL เปลี่ยนจริง
    const searchParamsString = searchParams?.toString() ?? '';
    useEffect(() => {
        const newUrl = new URL(window.location.href);
        const typeParam = newUrl.searchParams.get('type');
        const noParam = newUrl.searchParams.get('no');

        if (typeParam === 'undefined' || typeParam === 'null') {
            newUrl.searchParams.delete('type');
        }
        // ลบเฉพาะกรณีมี key แต่ค่าว่าง (ถ้าไม่มี key อยู่แล้วไม่ต้องทำอะไร)
        if (noParam === '') {
            newUrl.searchParams.delete('no');
        }

        if (newUrl.toString() !== window.location.href) {
            window.history.replaceState({}, '', newUrl.toString());
        }
    }, [searchParamsString]);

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

    // Set default head technician from response.head_technician
    useEffect(() => {
        if (repairRequestData?.head_technician && options.length > 0) {
            const headTechOption = options.find(
                (opt) => opt.running_no === repairRequestData.head_technician,
            );
            if (headTechOption) {
                setSelectedHeadTechnicianOptions([headTechOption]);
            }
        }
    }, [repairRequestData?.head_technician, options]);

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
    const [estimateStartTime, setEstimateStartTime] = useState<string>('');
    const [estimateEndTime, setEstimateEndTime] = useState<string>('');
    const [estimateTimes, setEstimateTimes] = useState<string>('');
    // หักเวลาพัก (ชม.) — ให้ผู้ใช้ระบุเวลาพักที่ต้องการหักออกจาก "จำนวน (ชม.)" ประมาณการ
    const [hasBreakTime, setHasBreakTime] = useState<boolean>(false);
    const [breakTimeHours, setBreakTimeHours] = useState<string>('');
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
        if (!USE_LEGACY_ESTIMATED_TABLE) return;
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

        const fetchSyncPoData = async () => {
            try {
                const response = await callApi<SyncPoResponse>(
                    '/v1/maintenance-plan/sync-po',
                    'POST',
                    {
                        serviceReq_id: id
                    }
                );
                console.log('Sync PO response:', response);

                // เก็บข้อมูลจาก response
                // รองรับโครงสร้าง: { success: true, data: { message: "Success", data: [...] }, status_code: 200 }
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

        fetchSyncPoData();
    }, [isEditMode, id]);

    // ตั้งค่า activeExpenseTab เป็น 'estimated' เสมอเมื่อ component mount (เพราะซ่อน tab actual)
    useEffect(() => {
        setActiveExpenseTab('estimated');
    }, []);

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

        // ดึงเวลาเริ่ม/สิ้นสุด (HH:mm) จาก estimate_start_date / estimate_end_date ถ้ามี
        const extractTime = (dateTimeStr: string | null): string => {
            if (!dateTimeStr) return '';
            const parts = dateTimeStr.split(' ');
            const timePart = parts[1];
            return timePart && /^\d{2}:\d{2}/.test(timePart) ? timePart.slice(0, 5) : '';
        };
        setEstimateStartTime(extractTime(repairRequestData.estimate_start_date));
        setEstimateEndTime(extractTime(repairRequestData.estimate_end_date));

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

    // เอกสารแนบ (เพิ่ม/ลบไฟล์)
    const attachmentFileInputRef = useRef<HTMLInputElement | null>(null);
    const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
    const [attachmentFileError, setAttachmentFileError] = useState<string | null>(null);

    useEffect(() => {
        if (!attachmentFileError) return;
        const timer = setTimeout(() => setAttachmentFileError(null), 5000);
        return () => clearTimeout(timer);
    }, [attachmentFileError]);

    const handleAttachmentFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files ? Array.from(event.target.files) : [];
        if (files.length === 0) return;

        const maxSizeBytes = 10 * 1024 * 1024; // 10MB
        const allowedTypes = [
            'application/pdf',
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ];

        const next: File[] = [];
        for (const f of files) {
            if (f.size > maxSizeBytes) {
                setAttachmentFileError(`ไฟล์ "${f.name}" มีขนาดเกิน 10MB`);
                continue;
            }
            if (allowedTypes.length > 0 && f.type && !allowedTypes.includes(f.type)) {
                setAttachmentFileError(`ไฟล์ "${f.name}" ไม่รองรับประเภทไฟล์นี้`);
                continue;
            }
            next.push(f);
        }

        if (next.length === 0) {
            if (event.target) event.target.value = '';
            return;
        }

        const serviceReqListId = repairRequestData?.serviceReqList?.[0]?.serviceReqList_id;
        if (!id || id === 'new' || id === 'view' || !serviceReqListId) {
            setAttachmentFileError('ไม่พบข้อมูลอ้างอิงสำหรับอัปโหลดไฟล์');
            if (event.target) event.target.value = '';
            return;
        }

        try {
            setIsUploadingAttachments(true);
            setAttachmentFileError(null);

            const formData = new FormData();
            next.forEach((f) => formData.append('files[]', f));
            formData.append('serviceReq_id', id);
            formData.append('serviceReqList_id', serviceReqListId);

            await callApi('/v1/brc/upload-file', 'POST', formData);
            await fetchRepairRequestData(id);
        } catch (err: any) {
            setAttachmentFileError(err?.message || 'อัปโหลดไฟล์ไม่สำเร็จ');
        } finally {
            setIsUploadingAttachments(false);
            if (event.target) event.target.value = '';
        }
    };

    const handleDeleteAttachmentFile = async (fileId: number) => {
        if (!fileId || !id || id === 'new' || id === 'view') return;

        const confirm = await Swal.fire({
            title: 'ยืนยันการลบไฟล์?',
            text: 'เมื่อลบแล้วจะไม่สามารถกู้คืนได้',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'ลบไฟล์',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#dc2626',
        });

        if (!confirm.isConfirmed) return;

        try {
            setIsUploadingAttachments(true);
            await callApi(`/v1/brc/delete-file/${fileId}/${id}`, 'DELETE');
            await fetchRepairRequestData(id);
        } catch (err: any) {
            setAttachmentFileError(err?.message || 'ลบไฟล์ไม่สำเร็จ');
        } finally {
            setIsUploadingAttachments(false);
        }
    };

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

    // Calculate estimate_times (ชั่วโมง) จาก เวลาเริ่ม/เวลาสิ้นสุด โดยอ้างอิงวันที่ประมาณการด้านบน
    useEffect(() => {
        if (!estimateStartTime || !estimateEndTime || !startDateObj || !endDateObj) {
            setEstimateTimes('');
            return;
        }
        if (!startDateObj.isValid() || !endDateObj.isValid()) {
            setEstimateTimes('');
            return;
        }

        // เคสพิเศษ: 00:00-23:59 (ค่า default ที่ระบบเติมให้ตอนยังไม่เคยตั้งเวลาจริง)
        // หรือ 00:00-00:00 (ยังไม่ตั้งเวลาอะไรเลย) ถือว่ายังไม่มีการระบุเวลาจริง
        // จึงไม่ต้องคำนวณ จำนวน (ชม.) ให้
        const isUnsetTimeRange =
            estimateStartTime === '00:00' &&
            (estimateEndTime === '23:59' || estimateEndTime === '00:00');
        if (isUnsetTimeRange) {
            setEstimateTimes('');
            return;
        }

        const isSameDay = startDateObj.isSame(endDateObj, 'day');
        const startDT = dayjs(`${startDateObj.format('YYYY-MM-DD')}T${estimateStartTime}`);
        let endDT = dayjs(`${endDateObj.format('YYYY-MM-DD')}T${estimateEndTime}`);

        if (!startDT.isValid() || !endDT.isValid()) {
            setEstimateTimes('');
            return;
        }

        // ถ้าเป็นวันเดียวกัน และเวลาเริ่มมากกว่าเวลาสิ้นสุด ให้สลับเวลากันอัตโนมัติ
        if (isSameDay && endDT.isBefore(startDT)) {
            const temp = estimateStartTime;
            setEstimateStartTime(estimateEndTime);
            setEstimateEndTime(temp);
            return; // useEffect จะรันใหม่อีกครั้งด้วยค่าที่สลับแล้ว
        }

        const diffMinutes = endDT.diff(startDT, 'minute');
        if (diffMinutes < 0) {
            setEstimateTimes('');
            return;
        }
        // แสดงเป็นรูปแบบ HH:mm (เช่น 72:30 = 72 ชม. 30 นาที)
        const hh = Math.floor(diffMinutes / 60).toString().padStart(2, '0');
        const mm = (diffMinutes % 60).toString().padStart(2, '0');
        setEstimateTimes(`${hh}:${mm}`);
    }, [estimateStartTime, estimateEndTime, startDateObj, endDateObj]);

    // ถ้า "จำนวน (ชม.)" กลายเป็นค่าว่าง (เช่น เข้าเงื่อนไข 00:00-23:59 / 00:00-00:00) ระหว่างที่ติ๊ก
    // "หักเวลาพัก" ไว้อยู่ก่อนแล้ว ให้ยกเลิกติ๊กและเคลียร์ค่าที่กรอกทิ้ง ป้องกันค่าค้าง
    // หมายเหตุ: เช็คเฉพาะตอนที่ estimateTimes "เปลี่ยนจากมีค่า -> ไม่มีค่า" จริงๆ เท่านั้น (ไม่เช็คตอนโหลดข้อมูลครั้งแรก
    // ที่ estimateTimes ยังคำนวณไม่เสร็จ ซึ่งจะมาไล่ล้างค่า hasBreakTime/breakTimeHours ที่เพิ่งดึงมาจาก API ทิ้งไปโดยไม่ตั้งใจ)
    const prevEstimateTimesRef = useRef<string>('');
    useEffect(() => {
        if (prevEstimateTimesRef.current && !estimateTimes && hasBreakTime) {
            setHasBreakTime(false);
            setBreakTimeHours('');
        }
        prevEstimateTimesRef.current = estimateTimes;
    }, [estimateTimes, hasBreakTime]);

    // ข้อความแสดงผล "จำนวน (ชม.)" ในรูปแบบ "73 ชม. 40 นาที" (ค่าจริงที่ส่งไป backend ยังเป็น HH:mm เดิม)
    const estimateTimesDisplay = (() => {
        if (!estimateTimes) return '';
        const [hStr, mStr] = estimateTimes.split(':');
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        if (Number.isNaN(h) || Number.isNaN(m)) return '';
        return `${h} ชม. ${m} นาที`;
    })();

    // "จำนวน (ชม.) ทำงาน" = จำนวน (ชม.) ประมาณการ หักด้วยเวลาพัก (ถ้าติ๊ก "หักเวลาพัก" และระบุจำนวนไว้)
    const workingHoursAfterBreakDisplay = (() => {
        if (!hasBreakTime) return '';
        if (!estimateTimes) return '';
        const [hStr, mStr] = estimateTimes.split(':');
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        if (Number.isNaN(h) || Number.isNaN(m)) return '';
        const totalMinutes = h * 60 + m;

        const breakHoursNum = parseFloat(breakTimeHours);
        const breakMinutes = Number.isNaN(breakHoursNum) ? 0 : Math.round(breakHoursNum * 60);

        const netMinutes = Math.max(0, totalMinutes - breakMinutes);
        const netH = Math.floor(netMinutes / 60);
        const netM = netMinutes % 60;
        return `${netH} ชม. ${netM} นาที`;
    })();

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

    // Handle select change for undertaker (single value)
    const handleAssignChange = (newValue: SingleValue<UnderTakerOption>) => {
        setSelectedOptions(newValue ? [newValue] : []);
    };

    const handleHeadTechnicianChange = (newValue: SingleValue<UnderTakerOption>) => {
        setSelectedHeadTechnicianOptions(newValue ? [newValue] : []);
    };

    // Handle multi-select change for suppliers
    const handleSupplierChange = (newValue: MultiValue<SupplierOption>) => {
        setSelectedSuppliers([...newValue]);
    };

    const handleRepairItemChange = (item: Option) => {
        setRepairItems(prev => {
            const isExist = prev.some(i => i.id === item.id);
            if (isExist) {
                return prev.filter(i => i.id !== item.id);
            } else {
                return [...prev, item];
            }
        });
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

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitLoading(true);
        // Get user running_no from localStorage
        const userData = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
        const userRunningNo = userData ? JSON.parse(userData).running_no : null;

        if (!repairRequestData) {
            setIsSubmitLoading(false);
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

        if (usePTGWorkers && (acceptTerms || acceptTermsEdit)) {
            if (!selectedOptions?.length) {
                setIsSubmitLoading(false);
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: 'กรุณาเลือก ผู้ควบคุมงาน',
                    icon: 'warning',
                    confirmButtonText: 'ตกลง',
                });
                return;
            }
            if (!selectedHeadTechnicianOptions?.length) {
                setIsSubmitLoading(false);
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: 'กรุณาเลือก หัวหน้าช่าง',
                    icon: 'warning',
                    confirmButtonText: 'ตกลง',
                });
                return;
            }
        }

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

            // Case 2: Send back for revision (ส่งกลับแก้ไข BOQ)
            if (acceptTermsEdit) {
                if (!editReason.trim()) {
                    Swal.fire({
                        title: 'เกิดข้อผิดพลาด!',
                        text: 'กรุณาระบุเหตุผลในการส่งกลับแก้ไข',
                        icon: 'error',
                        confirmButtonText: 'ตกลง',
                    });
                    return;
                }

                // Prepare payload with problem_detail
                const payload: any = {
                    serviceReq_id: serviceReqId,
                    ticket_no: ticketNo,
                    approve_remark: editReason.trim(),
                    reCheck_by: userRunningNo,
                    foreman: selectedOptions[0]?.running_no || null,
                    head_technician: selectedHeadTechnicianOptions[0]?.running_no || null,
                    project_note: projectNote.trim(),
                };

                // Add repair_list_id to payload
                const repairListId = repairItems.map(item => item.id).join(',');

                // Add problem_detail in serviceReqList array if serviceReqList_id exists
                if (repairRequestData?.serviceReqList?.[0]?.serviceReqList_id) {
                    payload.serviceReqList = [
                        {
                            serviceReqList_id: repairRequestData.serviceReqList[0].serviceReqList_id,
                            problem_detail: problemDetail.trim(),
                            repair_list_id: repairListId
                        }
                    ];
                }

                await callApi('/v1/brc/assign-task-reinspection', 'POST', payload);

                Swal.fire({
                    title: 'บันทึกสำเร็จ!',
                    text: 'ส่งกลับแก้ไข BOQ เรียบร้อยแล้ว',
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                }).then(() => {
                    router.push('/BOQ-administration-director-check');
                });
                return;
            }

            // Case 3: Send for approval (ส่งอนุมัติ BOQ) หรือ บันทึกข้อมูลเฉยๆ
            const actualStartDateFormatted = actualStartDateObj && actualStartDateObj.format('YYYY-MM-DD');
            const actualEndDateFormatted = actualEndDateObj && actualEndDateObj.format('YYYY-MM-DD');
            const estimateStartDateTimeFormatted =
                startDateObj && estimateStartTime
                    ? `${startDateObj.format('YYYY-MM-DD')} ${estimateStartTime}`
                    : '';
            const estimateEndDateTimeFormatted =
                endDateObj && estimateEndTime
                    ? `${endDateObj.format('YYYY-MM-DD')} ${estimateEndTime}`
                    : '';

            // Prepare payload with problem_detail
            let reqBoyApprove: any = {
                serviceReq_id: serviceReqId,
                ticket_no: ticketNo,
                project_id: selectedProject || '',
                bill_company_id: employeeInfo?.company_id || '',
                projectStatus_id: buildingType || 1,
                actual_start_date: actualStartDateFormatted || '',
                actual_end_date: actualEndDateFormatted || '',
                actual_days: Number(actualWorkDays),
                estimate_start_date: estimateStartDateTimeFormatted,
                estimate_end_date: estimateEndDateTimeFormatted,
                estimate_times: estimateTimes,
                reason_code: selectedReasonCode?.value || '',
                reason_code_description: selectedReasonCode?.description || selectedReasonCode?.label || '',
                class_id: selectedPartClass?.value || '',
                class_description: selectedPartClass?.description || selectedPartClass?.label || '',
                foreman: selectedOptions[0]?.running_no || null,
                head_technician: selectedHeadTechnicianOptions[0]?.running_no || null,
                project_note: projectNote.trim(),
            };

            // หักเวลาพัก: ส่ง have_lunch (นาที) และ work_time_total (นาที หลังหักเวลาพัก) ไปบันทึกด้วย
            if (estimateTimes) {
                const [estHStr, estMStr] = estimateTimes.split(':');
                const estH = parseInt(estHStr, 10);
                const estM = parseInt(estMStr, 10);
                if (!Number.isNaN(estH) && !Number.isNaN(estM)) {
                    const totalMinutes = estH * 60 + estM;
                    const breakHoursNum = hasBreakTime ? parseFloat(breakTimeHours) : 0;
                    const breakMinutes = Number.isNaN(breakHoursNum) ? 0 : Math.round(breakHoursNum * 60);
                    const netMinutes = Math.max(0, totalMinutes - breakMinutes);
                    reqBoyApprove.have_lunch = hasBreakTime && breakMinutes > 0 ? breakMinutes : null;
                    reqBoyApprove.work_time_total = netMinutes;
                }
            }

            // Add repair_list_id to payload
            const currentRepairListId = repairItems.map(item => item.id).join(',');

            // Add problem_detail in serviceReqList array if serviceReqList_id exists
            if (repairRequestData?.serviceReqList?.[0]?.serviceReqList_id) {
                reqBoyApprove.serviceReqList = [
                    {
                        serviceReqList_id: repairRequestData.serviceReqList[0].serviceReqList_id,
                        problem_detail: problemDetail.trim(),
                        repair_list_id: currentRepairListId
                    }
                ];
            }

            if (acceptTerms) {
                reqBoyApprove.serviceStatus_id = 7;
                reqBoyApprove.estimated_cost = repairRequestData.estimated_cost != 0 ? Number(repairRequestData.estimated_cost) : 999;
            } else {
                // หากไม่ได้เลือก "ส่งอนุมัติ" ให้ใช้สถานะปัจจุบัน เพื่อเป็นการบันทึกข้อมูลเฉยๆ
                reqBoyApprove.serviceStatus_id = repairRequestData.serviceStatus_id;
            }

            await callApi('/v1/brc/assign-task-request-approve', 'POST', reqBoyApprove);

            Swal.fire({
                title: 'บันทึกสำเร็จ!',
                text: acceptTerms ? 'ส่งอนุมัติ BOQ เรียบร้อยแล้ว' : 'บันทึกข้อมูลเรียบร้อยแล้ว',
                icon: 'success',
                confirmButtonText: 'ตกลง',
            }).then(() => {
                router.push('/BOQ-administration-director-check');
            });
            return;
        } catch (error: any) {
            console.error('Error saving data:', error);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: error.response?.data?.message || error.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
        } finally {
            setIsSubmitLoading(false);
        }
    };

    // Handle cancel
    const handleCancel = () => {
        setIsCancelLoading(true);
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
        const isNoBoq = Number((repairRequestData as any)?.is_boq) === 1;

        const baseSteps: StepData[] = [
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
                title: isNoBoq ? "มอบหมายงานช่าง" : "มอบหมายงานวิศวกร",
                name: repairRequestData?.approve_by_name_step3 || undefined,
                position: repairRequestData?.part_name_step3 ? `(${repairRequestData.part_name_step3})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step3),
                isActive: stepDone >= 3 || isNoBoq,
            },
        ];

        if (isNoBoq) {
            return baseSteps;
        }

        return [
            ...baseSteps,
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
                remark: getServiceStatusByRunningNo(repairRequestData?.serviceStatus_id as number)?.serviceStatus_name === "อนุมัติ"
                    ? undefined
                    : (repairRequestData?.approve_date_step6 && repairRequestData?.reCheck_remark)
                        ? repairRequestData.reCheck_remark
                        : undefined,
                isActive: stepDone >= 6,
            },
        ];
    };

    const serviceRequestSteps = getServiceRequestSteps();

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ตรวจสอบ BOQ"
                pageName={[
                    'งานซ่อมอาคารและก่อสร้าง',
                    'ตรวจสอบ BOQ',
                    'เจ้าหน้าที่ตรวจสอบ BOQ'
                ]}
                paths={['', '/assign-task/', '']}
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
                            <input type="hidden" name="employeeName" value={employeeInfo?.create_by_name} />
                            <input type="hidden" name="employeeId" value={employeeInfo?.empCode} />
                            <input type="hidden" name="employeePosition" value={employeeInfo?.positions ?? ''} />
                            <input type="hidden" name="employeeCompany" value={employeeInfo?.company_name} />
                            <input type="hidden" name="employeeDivision" value={employeeInfo?.part_name} />
                            <input type="hidden" name="employeeSection" value={employeeInfo?.department_name} />
                            <input type="hidden" name="employeeDepartmentGroup" value={employeeInfo?.departmentGroup} />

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
                                    <div className="mt-1">
                                        <span className="text-sm font-bold text-gray-700">อุปกรณ์:</span>
                                        <span className="ml-2 text-sm text-gray-900">
                                            {repairRequestData?.serviceReqList?.[0]?.EquipID &&
                                            repairRequestData?.serviceReqList?.[0]?.EquipDescription
                                                ? `${repairRequestData.serviceReqList[0].EquipID} | ${repairRequestData.serviceReqList[0].EquipDescription}`
                                                : '-'}
                                        </span>
                                    </div>


                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-bold text-gray-700">สถานะโครงการ:</span>
                                    <div className="ml-2 inline-block" style={{ minWidth: '150px' }}>
                                        <Select2
                                            options={buildingTypeOptions}
                                            value={buildingType.toString()}
                                            onChange={(value) => setBuildingType(Number(value))}
                                            disabled={true}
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
                                            <span className="text-sm font-bold text-gray-700">โครงการ:</span>
                                            <div className="flex-1 min-w-[250px]">
                                                <Select2
                                                    value={selectedProject}
                                                    onChange={(value) => setSelectedProject(value)}
                                                    className="w-full"
                                                    fetchOptions={fetchProjectsData}
                                                    isSearchable={true}
                                                    placeholder="ไม่ระบุโครงการหลัก"
                                                    required={false}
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
                                                    onChange={(value) => {
                                                        const prevCompanyId = employeeInfo?.company_id;
                                                        // Resolve company code from companiesMapRef
                                                        const companyCode = companiesMapRef.current.get(String(value)) || 'PTG';
                                                        setEmployeeInfo((prevData) => ({
                                                            ...prevData,
                                                            company_id: value,
                                                            company: companyCode,
                                                        }));
                                                        // ถ้าเปลี่ยนบริษัท ให้เคลียร์ Reason Code / PartClass แล้ว fetch ใหม่
                                                        if (prevCompanyId && String(prevCompanyId) !== String(value)) {
                                                            setSelectedReasonCode(null);
                                                            setSelectedPartClass(null);
                                                            fetchReasonCodeData(companyCode);
                                                            fetchPartClassData(companyCode);
                                                        }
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

                                                                    checked={isChecked}
                                                                    onChange={() => handleRepairItemChange(item)}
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
                                        <h3 className="text-sm font-bold text-gray-700 mt-4 mb-1">ชื่อโครงการ:</h3>
                                        <textarea
                                            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            rows={2}
                                            value={problemDetail}
                                            onChange={(e) => setProblemDetail(e.target.value)}
                                            placeholder="-"
                                        />

                                        <h3 className="text-sm font-bold text-gray-700 mt-4 mb-1">รายละเอียดเพิ่มเติม:</h3>
                                        <textarea
                                            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            rows={4}
                                            value={projectNote}
                                            onChange={(e) => setProjectNote(e.target.value)}
                                            placeholder="-"

                                        />

                                        {/* ประเภทการเบิก (ERP) - วางใต้ TextArea */}
                                        <div className="mt-4 border border-gray-300 rounded-lg p-4">
                                            <h3 className="mb-3 text-sm font-bold text-gray-800">ประเภทการเบิก</h3>
                                            <div className="grid grid-cols-1 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">Reason Code</label>
                                                    <div title={selectedReasonCode?.label || ''}>
                                                        <Select
                                                            options={reasonCodeOptions}
                                                            value={selectedReasonCode}
                                                            onChange={setSelectedReasonCode}
                                                            placeholder="เลือก Reason Code"
                                                            isClearable
                                                            className="text-sm"
                                                            onMenuOpen={() => {
                                                                const company = employeeInfo?.company;
                                                                if (company) {
                                                                    fetchReasonCodeData(company);
                                                                }
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">PartClass</label>
                                                    <div title={selectedPartClass?.label || ''}>
                                                        <Select
                                                            options={partClassOptions}
                                                            value={selectedPartClass}
                                                            onChange={setSelectedPartClass}
                                                            placeholder="เลือก PartClass"
                                                            isClearable
                                                            className="text-sm"
                                                            onMenuOpen={() => {
                                                                const company = employeeInfo?.company;
                                                                if (company) {
                                                                    fetchPartClassData(company);
                                                                }
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* ฝั่งขวา: ประมาณการระยะเวลาทำงาน */}
                                <div>
                                    {(buildingType === 3 || buildingType === 4) && (
                                        <div className="py-2 -mt-2 mb-2 bg-gray-50 items-center gap-2">
                                            <span className="text-xs font-medium text-gray-700">บันทึกข้อความ :</span>
                                            <div className="flex-1 min-w-[250px]">
                                                <textarea
                                                    placeholder="ระบุข้อความที่ต้องการบันทึกโน๊ต"
                                                    rows={4}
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
                                                    placeholder={'วัน/เดือน/ปี'}
                                                    readOnly
                                                    disabled={true}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">สิ้นสุดวันที่</label>
                                            <div className="relative mt-1">
                                                <input
                                                    type="text"
                                                    ref={endDateRef}
                                                    value={endDate}
                                                    placeholder={'วัน/เดือน/ปี'}
                                                    readOnly
                                                    disabled={true}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                                                />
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

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">เวลาเริ่ม</label>
                                            <div className="mt-1">
                                                <HourMinuteSelect
                                                    value={estimateStartTime}
                                                    onChange={setEstimateStartTime}
                                                    disabled={isViewMode}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">สิ้นสุด</label>
                                            <div className="mt-1">
                                                <HourMinuteSelect
                                                    value={estimateEndTime}
                                                    onChange={setEstimateEndTime}
                                                    disabled={isViewMode}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">จำนวน (ชม.) รวม</label>
                                            <input
                                                type="text"
                                                value={estimateTimesDisplay}
                                                readOnly
                                                disabled
                                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>

                                    {/* หักเวลาพัก */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                                        <div>
                                            <label htmlFor="hasBreakTime" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                                <input
                                                    type="checkbox"
                                                    id="hasBreakTime"
                                                    checked={hasBreakTime}
                                                    onChange={(e) => {
                                                        const checked = e.target.checked;
                                                        setHasBreakTime(checked);
                                                        // ยกเลิกติ๊กแล้ว ให้เคลียร์จำนวนชั่วโมงที่กรอกไว้ด้วย
                                                        if (!checked) {
                                                            setBreakTimeHours('');
                                                        }
                                                    }}
                                                    disabled={isViewMode || !estimateTimes}
                                                    className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500 disabled:cursor-not-allowed"
                                                />
                                                หักเวลาพัก
                                            </label>
                                            <div className="mt-1 flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.5"
                                                    value={breakTimeHours}
                                                    onChange={(e) => setBreakTimeHours(e.target.value)}
                                                    disabled={isViewMode || !hasBreakTime || !estimateTimes}
                                                    placeholder="0"
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                                                />
                                                <span className="text-sm text-gray-700 whitespace-nowrap">ชม.</span>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">จำนวน (ชม.) ทำงาน</label>
                                            <input
                                                type="text"
                                                value={workingHoursAfterBreakDisplay}
                                                readOnly
                                                disabled
                                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>

                                    {/* ระยะเวลาการทำงานจริง */}
                                    <div className="py-2 px-2 mt-4 bg-[#f0efed] rounded-sm">
                                        <div className="mb-2 border-b pb-1">
                                            <span className="text-sm font-bold text-orange-500">ระยะเวลาตามจริง</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                            <div>
                                                <label className="text-sm font-medium text-gray-700">เริ่มวันที่</label>
                                                <div className="relative mt-1">
                                                    <input
                                                        type="text"
                                                        ref={actualStartDateRef}
                                                        value={actualStartDate}
                                                        placeholder={'วัน/เดือน/ปี'}
                                                        readOnly
                                                        disabled={true}
                                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-700">สิ้นสุดวันที่</label>
                                                <div className="relative mt-1">
                                                    <input
                                                        type="text"
                                                        ref={actualEndDateRef}
                                                        value={actualEndDate}
                                                        placeholder={'วัน/เดือน/ปี'}
                                                        readOnly
                                                        disabled={true}
                                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-700">จำนวน (วัน)</label>
                                                <input
                                                    type="number"
                                                    value={actualWorkDays}
                                                    readOnly
                                                    disabled={isViewMode}
                                                    onChange={(e) => setActualWorkDays(e.target.value)}
                                                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50"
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
                                                            ฿{(repairRequestData?.estimated_cost ?? 0).toLocaleString('th-TH', {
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
                                                            ฿{(repairRequestData?.actual_cost ?? 0).toLocaleString('th-TH', {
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
                                                        <p className="text-xl font-bold text-green-700">
                                                            ฿{(() => {
                                                                const estimated = Number(repairRequestData?.estimated_cost) || 0;
                                                                const actual = Number(repairRequestData?.actual_cost) || 0;
                                                                const rawDiff = estimated - actual;
                                                                const difference = Math.abs(rawDiff) < 1e-9 ? 0 : rawDiff;
                                                                return difference.toLocaleString('th-TH', {
                                                                    minimumFractionDigits: 2,
                                                                    maximumFractionDigits: 2
                                                                });
                                                            })()}
                                                        </p>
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
                                                        <p className="text-xl font-bold text-green-700">
                                                            {(() => {
                                                                const estimated = Number(repairRequestData?.estimated_cost) || 0;
                                                                const actual = Number(repairRequestData?.actual_cost) || 0;
                                                                const rawDiff = estimated - actual;
                                                                const difference = Math.abs(rawDiff) < 1e-9 ? 0 : rawDiff;
                                                                const percentageRaw =
                                                                    estimated !== 0 ? (difference / estimated) * 100 : 0;
                                                                const percentage = Math.abs(percentageRaw) < 1e-9 ? 0 : percentageRaw;
                                                                return percentage.toFixed(2) + ' %';
                                                            })()}
                                                        </p>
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
                            {!isViewMode && (
                                <div className="mt-2">
                                    <div className="flex flex-col gap-1">
                                        <input
                                            type="file"
                                            ref={attachmentFileInputRef}
                                            accept=".pdf,.xlsx,.docx,.png,.jpg,.jpeg"
                                            onChange={handleAttachmentFileUpload}
                                            className="w-full rounded-md border p-2"
                                            disabled={isUploadingAttachments}
                                            multiple
                                        />
                                        <p className="text-xs text-gray-500">
                                            ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG/.JPEG ขนาดไม่เกิน 10MB
                                        </p>
                                        {isUploadingAttachments && (
                                            <p className="text-xs text-blue-600 font-medium">กำลังดำเนินการ...</p>
                                        )}
                                        {attachmentFileError && (
                                            <p className="text-xs text-red-600 font-medium">{attachmentFileError}</p>
                                        )}
                                    </div>
                                </div>
                            )}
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
                                                        <div className="relative">
                                                            {!isViewMode && file.file_id && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDeleteAttachmentFile(file.file_id);
                                                                    }}
                                                                    className="absolute top-1 right-1 z-10 bg-white text-red-600 border border-gray-200 hover:text-red-800 rounded-full p-1.5 shadow-md hover:shadow-xl transition"
                                                                    title="ลบไฟล์นี้"
                                                                    aria-label="ลบไฟล์นี้"
                                                                >
                                                                    <FontAwesomeIcon icon={faTrash} className="text-xs" />
                                                                </button>
                                                            )}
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
                                                        </div>
                                                    </Tooltip>
                                                );
                                            }

                                            // Non-image files -> use icon + name
                                            return (
                                                <Tooltip key={index} content={fileName}>
                                                    <div className="relative bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-default">
                                                        {!isViewMode && file.file_id && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteAttachmentFile(file.file_id);
                                                                }}
                                                                className="absolute top-1 right-1 z-10 bg-white text-red-600 border border-gray-200 hover:text-red-800 rounded-full p-1.5 shadow-md hover:shadow-xl transition"
                                                                title="ลบไฟล์นี้"
                                                                aria-label="ลบไฟล์นี้"
                                                            >
                                                                <FontAwesomeIcon icon={faTrash} className="text-xs" />
                                                            </button>
                                                        )}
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
                                <div className="flex flex-col gap-4 mb-2 relative z-100 w-full justify-items-start">
                                    {usePTGWorkers && (
                                        <>
                                            <div className="flex flex-wrap items-start gap-2 w-full">
                                                <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                                                    ผู้ควบคุมงาน : <span className="text-red-500">*</span>
                                                </label>
                                                <Select
                                                    options={options}
                                                    value={selectedOptions[0] || null}
                                                    onChange={handleAssignChange}
                                                    classNamePrefix="select"
                                                    placeholder="เลือกผู้รับผิดชอบ..."
                                                    noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                                                    className="basic-multi-select flex-1 min-w-[200px] w-full"
                                                />
                                            </div>
                                            <div className="flex flex-wrap items-start gap-2 w-full">
                                                <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                                                    หัวหน้าช่าง : <span className="text-red-500">*</span>
                                                </label>
                                                <Select
                                                    options={options}
                                                    value={selectedHeadTechnicianOptions[0] || null}
                                                    onChange={handleHeadTechnicianChange}
                                                    classNamePrefix="select"
                                                    placeholder="เลือกหัวหน้าช่าง..."
                                                    noOptionsMessage={() => 'ไม่พบข้อมูลหัวหน้าช่าง'}
                                                    className="basic-multi-select flex-1 min-w-[200px]"
                                                />
                                            </div>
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
                                {/* ซ่อน tab "บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง" ชั่วคราว */}
                                {/* <button
                                        type="button"
                                        onClick={() => setActiveExpenseTab('actual')}
                                        className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeExpenseTab === 'actual'
                                            ? 'text-blue-600 border-b-2 border-blue-600'
                                            : 'text-gray-600 hover:text-gray-800'
                                            }`}
                                    >
                                        บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง
                                </button> */}
                            </div>

                            {/* Tab Content - Estimated (A) */}
                            {activeExpenseTab === 'estimated' && (
                                <React.Fragment>
                                    <EstimatedExpenseTable
                                        serviceReqId={id}
                                        isViewMode={isViewMode}
                                    />
                                    {USE_LEGACY_ESTIMATED_TABLE && (
                                        <div className="mt-4 overflow-x-auto">
                                            <table className="min-w-full border-collapse border border-gray-300 text-sm">
                                                <thead className="bg-gray-100">
                                                    <tr>
                                                        <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-12">No.</th>
                                                        <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">รายการ</th>
                                                        <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">ปริมาณ</th>
                                                        <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">หน่วย</th>

                                                        <th colSpan={!isViewMode ? 7 : 6} className="border border-gray-300 px-2 py-2 text-center bg-green-100">
                                                            A: ประมาณการมูลค่าโครงการขอเสนออนุมัติ
                                                        </th>
                                                    </tr>
                                                    <tr>
                                                        <th colSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-blue-50">ค่าวัสดุ</th>
                                                        <th colSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-green-50">
                                                            ราคาค่าแรง
                                                        </th>
                                                        <th rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">ผลรวมทั้งสิ้น</th>
                                                        <th colSpan={1} rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">คำอธิบาย</th>
                                                    </tr>

                                                    <tr className="bg-gray-50 text-[10px]">
                                                        <th className="border border-gray-300 px-1 py-1 text-center">ราคา/หน่วย</th>
                                                        <th className="border border-gray-300 px-1 py-1 text-center">รวมค่าวัสดุ</th>
                                                        <th className="border border-gray-300 px-1 py-1 text-center">ราคา/หน่วย</th>
                                                        <th className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">รวมค่าแรง</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {/* Dynamic rendering of parent items and children */}
                                                    {projectItems.map((parent) => (
                                                        <React.Fragment key={parent.id}>
                                                            {/* Parent Row */}
                                                            <tr className="bg-gray-50 font-bold">
                                                                <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100">
                                                                    {parent.itemNo}
                                                                </td>
                                                                <td className="border border-gray-300 px-2 py-2 flex bg-cyan-100">
                                                                    <span className="flex-1">{parent.name}</span>
                                                                    <div>

                                                                    </div>
                                                                </td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right  bg-cyan-100">
                                                                    {parent.quantity > 0 ? parent.quantity.toFixed(2) : ''}
                                                                </td>
                                                                <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100">{parent.unit}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.pricePerUnit > 0 ? parent.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.total > 0 ? parent.total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.laborPricePerUnit > 0 ? parent.laborPricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.laborTotal > 0 ? parent.laborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right font-semibold  bg-cyan-100">
                                                                    {parent.totalPrice > 0 ? parent.totalPrice.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                </td>
                                                                <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100"></td>


                                                            </tr>

                                                            {/* Child Rows with Grandchildren (รองรับการแทรกแถวหัวข้อย่อย cateL1) */}
                                                            {groupChildrenBySection(parent.children).map((group) => (
                                                                <React.Fragment key={`${parent.id}-${group.key}`}>
                                                                    {group.key !== '__no_section__' && (
                                                                        <tr className="bg-cyan-50 text-black">
                                                                            <td className="border border-gray-300 px-2 py-1 text-black font-medium bg-cyan-50">
                                                                                {group.itemNo}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 pl-3 text-black font-medium bg-cyan-50">
                                                                                {group.name}
                                                                            </td>
                                                                            <td colSpan={8} className="border border-gray-300 px-2 py-1 bg-cyan-50"></td>
                                                                        </tr>
                                                                    )}

                                                                    {group.children.map((child) => (
                                                                        <React.Fragment key={child.id}>
                                                                            {/* Child Row (Level 2) */}
                                                                            <tr className="text-[#444]">
                                                                                <td className="border border-gray-300 px-2 py-1 text-cyan-900">{child.itemNo}</td>
                                                                                <td className="border border-gray-300 px-2 py-1 pl-2 text-cyan-900 font-medium">
                                                                                    <div className="flex">
                                                                                        <span className="flex-1">{child.name}</span>

                                                                                    </div>
                                                                                </td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                    {child.quantity > 0 ? child.quantity.toFixed(2) : ''}
                                                                                </td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-center">{child.unit}</td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                    {child.pricePerUnit > 0 ? child.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                </td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                    {child.pricePerUnit > 0 && child.total > 0 ? child.total.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                </td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                    {child.laborPricePerUnit > 0 ? child.laborPricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                </td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                    {child.laborTotal > 0 ? child.laborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                </td>
                                                                                <td className="border border-gray-300 px-2 py-1 text-right">{child.total > 0 ? child.total.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                                                                <td className="border border-gray-300 px-2 py-2 text-center whitespace-nowrap">{child.description}</td>


                                                                            </tr>

                                                                            {/* Grandchild Rows (Level 3) */}
                                                                            {child.children.map((grandchild) => (
                                                                                <tr key={grandchild.id} className="text-[#777]">
                                                                                    <td className="border border-gray-300 px-2 py-1"></td>
                                                                                    <td className="border border-gray-300 px-2 py-1 pl-6 text-gray-500">
                                                                                        <div className="flex flex-col">
                                                                                            <span>- {grandchild.name}</span>
                                                                                            {grandchild?.isOther !== true && grandchild.partNo &&
                                                                                                String(grandchild.partNo).trim() !== '' &&
                                                                                                String(grandchild.partNo).trim() !== '0' ? (
                                                                                                <div className="text-orange-500 text-xs ml-1.5">
                                                                                                    ({grandchild?.purchaseCompanyCode ? `${grandchild.purchaseCompanyCode} | ` : ''}{grandchild.partNo})
                                                                                                </div>
                                                                                            ) : null}
                                                                                        </div>
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {grandchild.quantity > 0 ? grandchild.quantity.toFixed(2) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-center">{grandchild.unit}</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {grandchild.pricePerUnit > 0 ? grandchild.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {grandchild.pricePerUnit > 0 && grandchild.total > 0 ? grandchild.total.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {grandchild.laborPricePerUnit > 0 ? grandchild.laborPricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {grandchild.laborTotal > 0 ? grandchild.laborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">{grandchild.sumAllTotal > 0 ? grandchild.sumAllTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                                                                    <td className="border border-gray-300 px-2 py-2 text-center">{grandchild.description}</td>


                                                                                </tr>
                                                                            ))}

                                                                            {child.children.length > 0 && (
                                                                                <>
                                                                                    <tr className="bg-gray-200 font-semibold text-gray-800">
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-200"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 pl-6 text-center bg-gray-200">รวมราคา {child.name}</td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-200"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-200"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-200"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right bg-gray-200">
                                                                                            {child.children.reduce((sum, gc) => sum + gc.total, 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-200"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right bg-gray-200">
                                                                                            {child.children.reduce((sum, gc) => sum + gc.laborTotal, 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right bg-gray-200">
                                                                                            {child.children.reduce((sum, gc) => sum + gc.sumAllTotal, 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                                        </td>

                                                                                        <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                                                                    </tr>
                                                                                    <tr className="bg-gray-300 font-semibold text-gray-800">
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-300"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 pl-6 text-center bg-gray-300 text-sm">รวมราคา {child.name}ที่สั่งซื้อไปแล้ว</td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-300"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-300"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-300"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right bg-gray-300">
                                                                                            {child.children.reduce((sum, gc) => sum + (gc.laborPricePerUnit <= 0 ? (gc.priceOrderCompleted ?? 0) : 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 bg-gray-300"></td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right bg-gray-300">
                                                                                            {child.children.reduce((sum, gc) => sum + (gc.laborPricePerUnit > 0 ? (gc.priceOrderCompleted ?? 0) : 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right bg-gray-300">
                                                                                            {child.children.reduce((sum, gc) => sum + (gc.priceOrderCompleted ?? 0), 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                                        </td>

                                                                                        <td className="border border-gray-300 px-2 py-1 !bg-gray-300"></td>
                                                                                    </tr>
                                                                                </>
                                                                            )}

                                                                        </React.Fragment>
                                                                    ))}
                                                                </React.Fragment>
                                                            ))}

                                                            {/* แถวสรุปยอดรวมของ Parent (ถ้ามี children) */}
                                                            {parent.children.length > 0 && (
                                                                <tr className="bg-blue-100 font-bold text-gray-800">
                                                                    <td className="border border-gray-300 px-2 py-2 bg-yellow-100"></td>
                                                                    <td className="border border-gray-300 px-2 py-2 pl-4 bg-yellow-100">รวม {parent.name}</td>
                                                                    <td className="border border-gray-300 px-2 py-2 bg-yellow-100"></td>
                                                                    <td className="border border-gray-300 px-2 py-2 bg-yellow-100"></td>
                                                                    <td className="border border-gray-300 px-2 py-2 bg-yellow-100"></td>
                                                                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                                                                        {parent.children.reduce((sum, child) =>
                                                                            sum + child.children.reduce((childSum, gc) => childSum + gc.total, 0), 0
                                                                        ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                    </td>
                                                                    <td className="border border-gray-300 px-2 py-2 bg-yellow-100"></td>
                                                                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                                                                        {parent.children.reduce((sum, child) =>
                                                                            sum + child.children.reduce((childSum, gc) => childSum + gc.laborTotal, 0), 0
                                                                        ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                    </td>
                                                                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                                                                        {parent.children.reduce((sum, child) =>
                                                                            sum + child.children.reduce((childSum, gc) => childSum + gc.sumAllTotal, 0), 0
                                                                        ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                    </td>

                                                                    <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                                                </tr>
                                                            )}
                                                        </React.Fragment>
                                                    ))}

                                                    {/* Grand Total Row */}
                                                    <tr className="font-semibold !bg-orange-100 text-gray-800">
                                                        <td colSpan={4} className="border border-gray-300 px-2 py-2 !bg-orange-100">
                                                            รวม
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-center !bg-orange-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-center !bg-orange-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-100 font-bold text-gray-900">
                                                            {calculateGrandTotal().toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-100"></td>
                                                    </tr>

                                                    <tr className="font-semibold !bg-orange-200">
                                                        <td colSpan={4} className="border border-gray-300 px-2 py-2 !bg-orange-200 text-gray-800">
                                                            งบประมาณที่ขออนุมัติ
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-center !bg-orange-200"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-center !bg-orange-200"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200 font-bold text-gray-900">
                                                            {(calculateGrandTotal() - calculateOrderedGrandTotal()).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-200"></td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </React.Fragment>
                            )}

                            {/* Tab Content - Actual (B) */}
                            {activeExpenseTab === 'actual' && (
                                <div className="mt-4 overflow-x-auto">
                                    <div className='flex justify-end gap-2'>
                                        <button className="py-1 px-4 bg-gray-300 border-gray-500 rounded">
                                            <FontAwesomeIcon icon={faRotate} className='w-4 h-4 mr-2' />
                                            เชื่อมค่าใช้จ่ายจากระบบ PO
                                        </button>
                                        <button className="py-1 px-4 bg-gray-300 border-gray-500 rounded">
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
                                                <th colSpan={7} className="border border-gray-300 px-2 py-2 text-center !bg-yellow-100">
                                                    B: ค่าใช้จ่ายจริง
                                                </th>
                                            </tr>

                                            <tr>
                                                <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center bg-orange-100">ค่าวัสดุ</th>

                                                <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center">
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
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">ราคา/หน่วย</th>
                                                <th className="border border-gray-300 px-1 py-1 text-center !bg-gray-50">รวมค่าแรง</th>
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
                                                        const itemsToRender: SyncPoL1Item[] = hasL1
                                                            ? category.l1_items!
                                                            : [{
                                                                cateL1_id: 0,
                                                                mainCate_id: category.mainCate_id,
                                                                mainCateL1_no: '',
                                                                cateL1_name: '',
                                                                products: category.products ?? [],
                                                                total_quantity: category.total_quantity,
                                                                total_amount: category.total_amount,
                                                            }];

                                                        const categoryProducts: SyncPoProduct[] =
                                                            hasL1
                                                                ? category.l1_items!.flatMap((l1) => l1.products || [])
                                                                : (category.products ?? []);

                                                        // แยก products เป็นวัสดุและค่าแรง (ระดับหมวดหลัก)
                                                        const categoryMaterialProducts = categoryProducts.filter((p: SyncPoProduct) =>
                                                            p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง'
                                                        );
                                                        const categoryLaborProducts = categoryProducts.filter((p: SyncPoProduct) =>
                                                            p.partNum === 9999999 || p.partDescription === 'ค่าแรง'
                                                        );

                                                        // คำนวณยอดรวมวัสดุ
                                                        const totalMaterial = categoryMaterialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                        // คำนวณยอดรวมค่าแรง
                                                        const totalLabor = categoryLaborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                        const grandTotal = totalMaterial + totalLabor;

                                                        return (
                                                            <React.Fragment key={`sync-po-category-${category.mainCate_id}-${categoryIndex}`}>
                                                                {/* Parent Row - mainCate_name */}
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
                                                                        {totalMaterial > 0 ? totalMaterial.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                    </td>
                                                                    {/* ค่าแรง */}
                                                                    <td className="border border-gray-300 px-2 py-2 text-right">-</td>
                                                                    <td className="border border-gray-300 px-2 py-2 text-right">
                                                                        {totalLabor > 0 ? totalLabor.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                    </td>
                                                                    {/* รวม */}
                                                                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">
                                                                        {grandTotal > 0 ? grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                    </td>
                                                                    <td className="border border-gray-300 px-2 py-1 text-left !bg-yellow-50"></td>
                                                                </tr>

                                                                {/* L1 items (หมวดสินค้ารอง) หรือ products โดยตรง */}
                                                                {itemsToRender.map((l1Item, l1Index) => {
                                                                    const products = l1Item.products || [];
                                                                    const materialProducts = products.filter((p: SyncPoProduct) =>
                                                                        p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง'
                                                                    );
                                                                    const laborProducts = products.filter((p: SyncPoProduct) =>
                                                                        p.partNum === 9999999 || p.partDescription === 'ค่าแรง'
                                                                    );
                                                                    const l1Material = materialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                                    const l1Labor = laborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                                    const l1GrandTotal = l1Material + l1Labor;
                                                                    const showL1Row = hasL1 && l1Item.mainCateL1_no && l1Item.cateL1_name;
                                                                    const indentClass = showL1Row ? 'pl-8' : 'pl-6';

                                                                    return (
                                                                        <React.Fragment key={`sync-po-l1-${category.mainCate_id}-${l1Index}-${l1Item.cateL1_id}`}>
                                                                            {/* L1 Row (เมื่อมี l1_items) */}
                                                                            {showL1Row && (
                                                                                <tr className="bg-gray-100 font-medium">
                                                                                    <td className="border border-gray-300 px-2 py-1 text-center">{l1Item.mainCateL1_no}</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 pl-4">{l1Item.cateL1_name}</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1Item.total_quantity > 0 ? l1Item.total_quantity.toFixed(2) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                                                                                    {/* ค่าวัสดุ */}
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1Material > 0 ? l1Material.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    {/* ค่าแรง */}
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1Labor > 0 ? l1Labor.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    {/* รวม */}
                                                                                    <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                        {l1GrandTotal > 0 ? l1GrandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                                    </td>
                                                                                    <td className="border border-gray-300 px-2 py-1 text-left !bg-gray-100"></td>
                                                                                </tr>
                                                                            )}

                                                                            {/* Child Rows - Products (วัสดุ) */}
                                                                            {materialProducts.map((product: SyncPoProduct, productIndex: number) => {
                                                                                const productTotal = product.amount || (product.pricePerUnit * product.orderQty);
                                                                                return (
                                                                                    <tr key={`sync-po-product-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                                                                        <td className="border border-gray-300 px-2 py-1"></td>
                                                                                        <td className={`border border-gray-300 px-2 py-1 ${indentClass}`}>
                                                                                            - {product.partDescription}
                                                                                            {product.partNum && product.partNum !== 9999999 && (
                                                                                                <div className="text-orange-500 text-xs ml-1.5">({product.partNum})</div>
                                                                                            )}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {product.orderQty > 0 ? product.orderQty.toFixed(2) : ''}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-center">{product.unit || '-'}</td>
                                                                                        {/* ค่าวัสดุ */}
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {product.pricePerUnit > 0 ? product.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                        </td>
                                                                                        {/* ค่าแรง */}
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                        {/* รวม */}
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-left">
                                                                                            {product.remark || ''}
                                                                                        </td>
                                                                                    </tr>
                                                                                );
                                                                            })}

                                                                            {/* แสดงค่าแรงถ้ามี */}
                                                                            {laborProducts.map((product: SyncPoProduct, productIndex: number) => {
                                                                                const productTotal = product.amount || product.pricePerUnit;
                                                                                return (
                                                                                    <tr key={`sync-po-labor-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                                                                        <td className="border border-gray-300 px-2 py-1"></td>
                                                                                        <td className={`border border-gray-300 px-2 py-1 ${indentClass}`}>
                                                                                            - {product.partDescription || 'ค่าแรง'}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                                                                                        {/* ค่าวัสดุ */}
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                                        {/* ค่าแรง */}
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {product.pricePerUnit > 0 ? product.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                        </td>
                                                                                        {/* รวม */}
                                                                                        <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                            {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                                        </td>
                                                                                        <td className="border border-gray-300 px-2 py-1 text-left">
                                                                                            {product.remark || ''}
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
                                                </>
                                            )}

                                            {/* Grand Total Row */}
                                            {(() => {
                                                // คำนวณยอดรวมจาก sync-po data
                                                const syncPoTotal = syncPoData.reduce((sum: number, category: SyncPoCategory) => {
                                                    const products: SyncPoProduct[] =
                                                        (category.l1_items && category.l1_items.length > 0)
                                                            ? category.l1_items.flatMap((l1) => l1.products || [])
                                                            : (category.products ?? []);
                                                    const materialTotal = products
                                                        .filter((p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0), 0);
                                                    const laborTotal = products
                                                        .filter((p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0), 0);
                                                    return sum + materialTotal + laborTotal;
                                                }, 0);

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
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">
                                                            {syncPoTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-left !bg-yellow-100"></td>
                                                    </tr>
                                                );
                                            })()}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* กำหนดแบ่งงวดชำระ (โหมด view) */}
                        <PaymentInstallmentSection
                            paymentTerms={paymentTerms}
                            mode="view"
                        />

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
                                {acceptTermsEdit && (
                                    <div className="mb-4 rounded-md border border-yellow-300 bg-yellow-50 p-4">
                                        <label className="mb-2 block text-sm font-medium text-gray-700">
                                            เหตุผลในการส่งกลับแก้ไข <span className="text-red-500">*</span>
                                        </label>
                                        <TextArea
                                            ref={editReasonRef}
                                            value={editReason}
                                            onChange={(e) => setEditReason(e.target.value)}
                                            placeholder="กรุณาระบุเหตุผลในการส่งกลับแก้ไข BOQ..."
                                            rows={4}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            required
                                        />
                                        {editReason.trim() === '' && acceptTermsEdit && (
                                            <p className="mt-1 text-xs text-red-500">* กรุณาระบุเหตุผล</p>
                                        )}
                                    </div>
                                )}

                                <div className="flex justify-end space-x-4 border-t pt-6">
                                    <Checkbox
                                        checked={acceptTermsEdit}
                                        onChange={handleAcceptTermsEditChange}
                                        label="ส่งกลับแก้ไข BOQ"
                                    />
                                    <Checkbox
                                        checked={acceptTerms}
                                        onChange={handleAcceptTermsChange}
                                        label="ส่งอนุมัติ BOQ"
                                    />
                                    <button
                                        type="submit"
                                        disabled={
                                            isSubmitLoading ||
                                            isCancelLoading ||
                                            (acceptTermsEdit && editReason.trim() === '') ||
                                            (!acceptTerms && !acceptTermsEdit && !employeeInfo?.company_id) ||
                                            (usePTGWorkers &&
                                                (acceptTerms || acceptTermsEdit) &&
                                                (!selectedOptions?.length || !selectedHeadTechnicianOptions?.length))
                                        }
                                        className="primary-root ml-4 flex items-center gap-2 rounded-lg px-6 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isSubmitLoading && (
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                        )}
                                        บันทึก
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        disabled={isSubmitLoading || isCancelLoading}
                                        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {isCancelLoading && (
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                        )}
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
