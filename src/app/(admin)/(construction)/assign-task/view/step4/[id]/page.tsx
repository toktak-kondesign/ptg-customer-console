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
import Select2 from '@/components/ui/select/Select2';
import ProjectModal from '@/components/ui/modal/ProjectModal';
import Star from '@/components/ui/badges/StarDisplay';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import Checkbox from '@/components/form/input/Checkbox';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { formatThaiDateWithAbbreviation, formatThaiDateWithFullMonth } from '@/utils/dateTimeFormatUtils';
import { getServiceStatusByRunningNo, REPAIR_TYPE_PJ } from "@/components/pj/constant";
import AsyncSelect from 'react-select/async';
import { SingleValue } from 'react-select';
import DailyWorkTable from './DailyWorkTable';
import EngineerWorkDetail from './EngineerWorkDetail';
import DailyWorkSection from '@/components/pj/DailyWorkSection';

// Import interfaces from daily-work-record
export interface DailyWorkRecord {
    running_no: number;
    work_id: string;
    serviceReq_id: string;
    project_id: number;
    weather: number;
    preOperation_image: string;
    work_type: number;
    work_date: string;
    work_time: any;
    supplier_id: any;
    work_status: number;
    company_id: string;
    create_date: string;
    create_by: number;
    update_date: string;
    update_by: number;
    ticket_no: string;
    supplier_name: string;
    preOperation_image_array: string[];
    Projectinformation: {
        running_no: number;
        project_id: string;
        project_code: string;
        project_name: string;
        address: string;
        province_id: string;
        district_id: string;
        subdistrict_id: string;
        zipcode: string;
        create_date: string;
        create_by: number;
        update_date: string;
        update_by: any;
        is_delete: number;
        delete_date: any;
        delete_by: any;
        company_id: string;
        ref_project_id: any;
    };
    technicians: Technician[];
    workRecordsList: WorkRecordsList[];
}

export interface Technician {
    running_no: number;
    laborWork_id: string;
    work_id: string;
    serviceReq_id: string;
    project_id: number;
    work_date: string;
    staff_id: number;
    start_time: string;
    end_time: string;
    start_ot_time: string;
    end_ot_time: string;
    start_card_time: any;
    end_card_time: any;
    labor_costs: number;
    working_hours: number;
    labor_costs_day: number;
    create_date: string;
    create_by: any;
    update_date: string;
    update_by?: number;
    staff_name: string;
    action_name: string;
}

export interface WorkRecordsList {
    running_no: number;
    workList_id: string;
    work_id: string;
    cate_id: number;
    progress: number;
    description: string;
    afterWork_image: string;
    work_qty: number;
    units: string;
    create_date: string;
    create_by: any;
    update_date: string;
    update_by: any;
    afterWork_image_array: string[];
}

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
    actual_start_date: string | null;
    actual_end_date: string | null;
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
    problem_type_id: number;
    problem_type_name: string;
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

// Interface สำหรับข้อมูลจาก sync-po API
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
}

interface SyncPoCategory {
    mainCate_name: string;
    mainCate_id: number;
    total_quantity: number;
    total_amount: number;
    products: SyncPoProduct[];
}

// Interface สำหรับ Section Item (รายการย่อยระดับที่ 2 - cateL1)
interface SectionItem {
    id: string;
    itemNo: number | string;
    // อ้างอิง cateL1_id จาก API (Level 2) ถ้ามี
    cateL1Id?: number;
    name: string;
    children: ChildItem[];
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
    laborPricePerUnit: number;
    laborTotal: number;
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
    laborPricePerUnit: number;
    laborTotal: number;
    sumAllTotal: number;
    description: string;
    children: SectionItem[];
    isEditing?: boolean;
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
    serviceStatus_id: number;
    repair_type_id: string;
    project_id: string | null;
    ref_project_name?: string | null;
    bill_company_id: string | null;
    bill_company_name?: string | null;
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
    approve_by_name_step4: string | null;
    part_name_step4: string | null;
    approve_remark_step4: string | null;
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
    projectStatus_id?: number | null;
    close_remark?: string | null;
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
interface TicketDetails extends SearchResultItem {
    reqLog: TicketLogItem[];
}
interface SearchResultItem {
    serviceReq_id: string;
    ticket_no: string;
    type_name: string | null;
    equipInfo: string | null;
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

    const [usePTGWorkers, setUsePTGWorkers] = useState<boolean>(true);
    const [useContractor, setUseContractor] = useState<boolean>(false);
    const [options, setOptions] = useState<UnderTakerOption[]>([]);
    const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
    const [selectedSuppliers, setSelectedSuppliers] = useState<SupplierOption[]>([]);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({} as EmployeeInfo);

    const [repairItems, setRepairItems] = useState<Option[]>([]);
    const [repairOptions, setRepairOptions] = useState<Option[]>([]);
    const [selectedOptionRepairType, setSelectedOptionRepairType] =
        useState<SingleValue<ReactSelectOption>>(null);
    const [equipmentDetail, setEquipmentDetail] =
        useState<SingleValue<Equipment>>(null);
    const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
    const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');

    const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);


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

    // Daily work record from API
    const [dailyWorkRecord, setDailyWorkRecord] = useState<DailyWorkRecord | null>(null);

    // Daily work images from API
    const [dailyWorkImages, setDailyWorkImages] = useState<string[]>([]);
    const [dailyWorkImagesAfter, setDailyWorkImagesAfter] = useState<string[]>([]);
    const [allDailyWorkImages, setAllDailyWorkImages] = useState<string[]>([]);

    // Work detail from API
    const [workDetail, setWorkDetail] = useState<string>('');

    // Work categories and units
    const [workCategories, setWorkCategories] = useState<Array<{
        id: string;
        text: string;
    }>>([]);

    const units = [
        { id: "1", name: "ตารางเมตร (ตร.ม.)", abbr: "ตร.ม.", type: "area" },
        { id: "2", name: "เมตร (ม.)", abbr: "ม.", type: "length" },
        { id: "3", name: "ลูกบาศก์เมตร (ลบ.ม.)", abbr: "ลบ.ม.", type: "volume" },
        { id: "4", name: "จุด", abbr: "จุด", type: "count" },
        { id: "5", name: "ชุด", abbr: "ชุด", type: "set" },
        { id: "6", name: "อัน", abbr: "อัน", type: "piece" },
        { id: "7", name: "แผ่น", abbr: "แผ่น", type: "piece" },
        { id: "8", name: "ต้น", abbr: "ต้น", type: "count" },
        { id: "9", name: "กิโลกรัม (กก.)", abbr: "กก.", type: "weight" },
        { id: "10", name: "ตัน", abbr: "ตัน", type: "weight" },
        { id: "11", name: "ลิตร (ล.)", abbr: "ล.", type: "volume" },
        { id: "12", name: "ถุง", abbr: "ถุง", type: "package" },
        { id: "13", name: "กระสอบ", abbr: "กระสอบ", type: "package" },
        { id: "14", name: "เส้น", abbr: "เส้น", type: "count" },
        { id: "15", name: "งาน", abbr: "งาน", type: "task" },
    ];

    const weatherOptions = [
        {
            value: "1",
            label: "แจ่มใส",
            bgColor: "bg-yellow-300",
            textColor: "text-gray-900",
        },
        {
            value: "2",
            label: "มีเมฆเล็กน้อย",
            bgColor: "bg-gray-400",
            textColor: "text-white",
        },
        {
            value: "3",
            label: "ฝนตกน้อย",
            bgColor: "bg-blue-400",
            textColor: "text-white",
        },
        {
            value: "4",
            label: "ฝนตกหนัก",
            bgColor: "bg-red-500",
            textColor: "text-white",
        },
    ];

    const [weather, setWeather] = useState<{
        value: string;
        label: string;
        bgColor: string;
        textColor: string;
    } | null>(null);

    //   const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
    const [selectedProject, setSelectedProject] = useState<string>('PTG6612-00001');
    const [projectName, setProjectName] = useState<string>('');

    // State สำหรับจัดการ Parent-Child Items (โหลดจาก API sum-all)
    const [projectItems, setProjectItems] = useState<ParentItem[]>([]);
    // ข้อมูลจาก sync-po (ใช้ในแท็บ "ค่าใช้จ่ายจริง")
    const [syncPoData, setSyncPoData] = useState<SyncPoCategory[]>([]);
    // State สำหรับ inline editing (สำหรับอนาคต)
    const [editingItemId, setEditingItemId] = useState<string | null>(null);
    const [editingChildId, setEditingChildId] = useState<string | null>(null);
    // การปฏิบัติงานของช่าง option select
    const [dailyWorkDataOptions, setDailyWorkDataOptions] = useState<Array<{
        value: string;
        label: string;
        dateObj: dayjs.Dayjs;
        workId: string;
    }>>([]);
    // วิศวกรตรวจงานผู้รับเหมา
    const [engineerDataOptions, setEngineerDataOptions] = useState<Array<{
        value: string;
        label: string;
        dateObj: dayjs.Dayjs;
        workId: string;
    }>>([]);


    // State สำหรับจัดการ Tab ส่วนรายการค่าใช้จ่าย
    const [activeExpenseTab, setActiveExpenseTab] = useState<'estimated' | 'actual'>('estimated');

    // State สำหรับจัดการ Tab ส่วนการปฏิบัติงานประจำวัน
    const [activeDailyWorkTab, setActiveDailyWorkTab] = useState<'worker' | 'engineer' | 'safety'>('worker');

    // ข้อมูล options สำหรับ ประเภทอาคาร
    const buildingTypeOptions = [
        { value: '1', label: 'รออนุมัติโครงการ' },
        { value: '2', label: 'อยู่ระหว่างดำเนินการ' },
        { value: '3', label: 'ดำเนินการแล้วเสร็จ' },
        { value: '4', label: 'ยกเลิก' },
    ];

    // ข้อมูล options สำหรับ โครงการ
    const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string }>>([
        { value: 'PTG6612-00003', label: 'PTG6612-00003, โครงการปรับปรุงอาคารสำนักงานใหญ่' },
        { value: 'PTG6612-00002', label: 'PTG6612-00002, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่' },
        { value: 'PTG6612-00004', label: 'PTG6612-00004, โครงการซ่อมแซมอาคารคลังสินค้า' },
        { value: 'PTG6612-00001', label: 'PTG6612-00001, โครงการติดตั้งระบบความปลอดภัย' },
        { value: 'PTG6612-00005', label: 'PTG6612-00005, โครงการปรับปรุงภูมิทัศน์' },
    ]);

    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [repairRequestData, setRepairRequestData] = useState<RepairRequestDetailResponse | null>(null);

    // เงื่อนไขแสดงแท็บ "บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง" เฉพาะเมื่อสถานะเป็น "อนุมัติ"
    const isActualExpenseApproved = React.useMemo(() => {
        if (!repairRequestData?.serviceStatus_id) return false;
        const status = getServiceStatusByRunningNo(repairRequestData.serviceStatus_id);
        return status?.serviceStatus_name === 'อนุมัติ';
    }, [repairRequestData?.serviceStatus_id]);

    // ถ้าไม่เข้าเงื่อนไข ให้เด้งกลับไปแท็บ estimated อัตโนมัติ (กันกรณีถูกเปิดค้างไว้)
    useEffect(() => {
        if (activeExpenseTab === 'actual' && !isActualExpenseApproved) {
            setActiveExpenseTab('estimated');
        }
    }, [activeExpenseTab, isActualExpenseApproved]);


    // ดึงข้อมูล project name จาก API
    const fetchProjectName = async (projectId: string) => {
        if (!projectId) {
            setProjectName('');
            return;
        }

        try {
            const res = await callApi<any[]>(
                `${API_BASE_URL}/v1/select/project-information`,
                'POST',
                { search: '' }
            );

            if (Array.isArray(res)) {
                const project = res.find((item: any) => item.id === projectId);
                if (project) {
                    setProjectName(project.text || '');
                } else {
                    setProjectName('');
                }
            }
        } catch (error) {
            console.error('Failed to fetch project name:', error);
            setProjectName('');
        }
    };

    // Function to fetch repair request data from API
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
                setEmployeeInfo(response as unknown as EmployeeInfo);

                // Update formatted dates
                if (response.create_date) {
                    setFormattedRequestDate(response.create_date);
                }

                // Set building type from projectStatus_id
                if (response.projectStatus_id) {
                    setBuildingType(response.projectStatus_id);
                }

                // Set close remark from API
                if (response.close_remark) {
                    setCloseRemark(response.close_remark);
                }
                // handleSelectResult(response.ticket_no);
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

    // ฟังก์ชันสำหรับการเพิ่มโครงการใหม่
    const handleAddNewProject = (projectData: { name: string; code: string }) => {
        // สร้าง project ใหม่และเพิ่มลงใน options
        const newProjectValue = `project-${Date.now()}`;
        const newOption = {
            value: newProjectValue,
            label: `${projectData.name} (${projectData.code})`,
        };

        // Update projectOptions และ select โครงการใหม่
        // หมายเหตุ: ในการพัฒนาจริงคุณควรใช้ API เพื่อบันทึกข้อมูลลงฐานข้อมูล
        // จากนั้นค่อยดึงข้อมูลมาแสดงใหม่
        setProjectOptions([...projectOptions, newOption]);
        setSelectedProject(newProjectValue);

        // แสดงข้อความแจ้งเตือนการเพิ่มโครงการสำเร็จ
        Swal.fire({
            title: 'เพิ่มโครงการสำเร็จ',
            text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง',
        });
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
                    <div class="form-group text-sm" style="margin-top: 12px;">
                        <label class="form-label" style="margin-bottom: 8px; display: block;">ประเภทผู้รับผิดชอบ</label>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="checkbox" id="worker-ptg" value="ptg" style="width: 16px; height: 16px; cursor: pointer;" />
                                <span class="text-sm">ใช้คนงานของ PTG</span>
                            </label>
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="checkbox" id="worker-contractor" value="contractor" style="width: 16px; height: 16px; cursor: pointer;" />
                                <span class="text-sm">บริษัทผู้รับเหมา</span>
                            </label>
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
            allowOutsideClick: false,
            allowEscapeKey: false,
            customClass: {
                popup: 'compact-modal',
                title: 'compact-title'
            },
            preConfirm: () => {
                const name = (document.getElementById('parent-name') as HTMLInputElement)?.value;
                const quantity = parseFloat((document.getElementById('parent-quantity') as HTMLInputElement)?.value || '0');
                const unit = (document.getElementById('parent-unit') as HTMLInputElement)?.value;
                const workerPtg = (document.getElementById('worker-ptg') as HTMLInputElement)?.checked;
                const workerContractor = (document.getElementById('worker-contractor') as HTMLInputElement)?.checked;

                if (!name) {
                    Swal.showValidationMessage('กรุณาระบุชื่อรายการ');
                    return false;
                }

                return { name, quantity, unit, workerPtg, workerContractor };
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
                laborPricePerUnit: 0,
                laborTotal: 0,
                sumAllTotal: 0,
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
    const handleUpdateParentItem = (itemId: string, field: keyof ParentItem, value: any) => {
        setProjectItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId) {
                    const updatedItem = { ...item, [field]: value };
                    // คำนวณ sumAllTotal ใหม่ถ้าจำเป็น
                    if (field === 'quantity' || field === 'pricePerUnit' || field === 'laborPricePerUnit') {
                        updatedItem.total = updatedItem.quantity * updatedItem.pricePerUnit;
                        updatedItem.laborTotal = updatedItem.quantity * updatedItem.laborPricePerUnit;
                        updatedItem.sumAllTotal = calculateParentTotal(updatedItem);
                    }
                    return updatedItem;
                }
                return item;
            })
        );
    };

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
        return parentItem.children.reduce(
            (sum, section) => sum + section.children.reduce((s, child) => s + child.sumAllTotal, 0),
            0,
        );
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
                    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;">
                       <div class="form-group">
                            <label class="form-label">รหัสสินค้า <span style="color: #ef4444;">*</span></label>
                            <input id="child-code" class="compact-input" placeholder="ระบุรหัสสินค้า" />
                       </div>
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
            allowOutsideClick: false,
            allowEscapeKey: false,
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
            const total = formValues.quantity * formValues.pricePerUnit;
            const laborTotal = formValues.quantity * formValues.laborPricePerUnit;
            const newChildItem: ChildItem = {
                id: `child-${Date.now()}`,
                itemNo: 0,
                name: formValues.name,
                quantity: formValues.quantity,
                unit: formValues.unit || '',
                pricePerUnit: formValues.pricePerUnit,
                total: total,
                laborPricePerUnit: formValues.laborPricePerUnit,
                laborTotal: laborTotal,
                sumAllTotal: total + laborTotal,
                description: '',
                children: [],
            };

            setProjectItems(prevItems =>
                prevItems.map(item => {
                    if (item.id === parentId) {
                        // ใส่รายการย่อยลง section แรก (ถ้าไม่มี section ให้สร้าง section เริ่มต้น)
                        const updatedSections: SectionItem[] = item.children.length > 0
                            ? item.children.map((sec, idx) =>
                                idx === 0 ? { ...sec, children: [...sec.children, newChildItem] } : sec,
                            )
                            : [{
                                id: `section-${Date.now()}`,
                                itemNo: `${item.itemNo}.1`,
                                name: 'หัวข้อย่อย',
                                children: [newChildItem],
                            }];

                        const newSumAllTotal = updatedSections.reduce(
                            (sum, sec) => sum + sec.children.reduce((s, c) => s + c.sumAllTotal, 0),
                            0,
                        );
                        return {
                            ...item,
                            children: updatedSections,
                            sumAllTotal: newSumAllTotal,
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
    const handleUpdateChildItem = (parentId: string, childId: string, field: keyof ChildItem, value: any) => {
        setProjectItems(prevItems =>
            prevItems.map(parent => {
                if (parent.id === parentId) {
                    const updatedSections = parent.children.map((section) => {
                        const updatedChildren = section.children.map((child) => {
                            if (child.id !== childId) return child;

                            const updatedChild = { ...child, [field]: value };
                            // คำนวณยอดรวมอัตโนมัติ
                            if (field === 'quantity' || field === 'pricePerUnit') {
                                updatedChild.total = updatedChild.quantity * updatedChild.pricePerUnit;
                            }
                            if (field === 'quantity' || field === 'laborPricePerUnit') {
                                updatedChild.laborTotal = updatedChild.quantity * updatedChild.laborPricePerUnit;
                            }
                            // คำนวณ sumAllTotal จาก grandchildren
                            updatedChild.sumAllTotal = updatedChild.children.reduce((sum, grandchild) => sum + grandchild.sumAllTotal, 0);
                            return updatedChild;
                        });
                        return { ...section, children: updatedChildren };
                    });

                    const newSumAllTotal = updatedSections.reduce(
                        (sum, sec) => sum + sec.children.reduce((s, c) => s + c.sumAllTotal, 0),
                        0,
                    );

                    return {
                        ...parent,
                        children: updatedSections,
                        sumAllTotal: newSumAllTotal,
                    };
                }
                return parent;
            })
        );
    };

    // ลบ Child Item
    const handleDeleteChildItem = (parentId: string, childId: string) => {
        const parent = projectItems.find(p => p.id === parentId);
        const child = parent?.children.flatMap(s => s.children).find(c => c.id === childId);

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
                            const updatedSections = parent.children.map((section) => ({
                                ...section,
                                children: section.children.filter(c => c.id !== childId),
                            }));
                            const newSumAllTotal = updatedSections.reduce(
                                (sum, sec) => sum + sec.children.reduce((s, c) => s + c.sumAllTotal, 0),
                                0,
                            );
                            return {
                                ...parent,
                                children: updatedSections,
                                sumAllTotal: newSumAllTotal,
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

    // ลบ Grandchild Item (Level 3)
    const handleDeleteGrandchildItem = (parentId: string, childId: string, grandchildId: string) => {
        const parent = projectItems.find(p => p.id === parentId);
        const child = parent?.children.flatMap(s => s.children).find(c => c.id === childId);
        const grandchild = child?.children.find(g => g.id === grandchildId);

        if (!grandchild) return;

        Swal.fire({
            title: 'ยืนยันการลบ',
            html: `คุณต้องการลบรายการ "<strong>${grandchild.name}</strong>" หรือไม่?`,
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
                            const updatedSections = parent.children.map((section) => {
                                const updatedChildren = section.children.map((child) => {
                                    if (child.id !== childId) return child;
                                    const updatedGrandchildren = child.children.filter(g => g.id !== grandchildId);
                                    const newSumAllTotal = updatedGrandchildren.reduce((sum, gc) => sum + gc.sumAllTotal, 0);
                                    return { ...child, children: updatedGrandchildren, sumAllTotal: newSumAllTotal };
                                });
                                return { ...section, children: updatedChildren };
                            });
                            const newParentSumAllTotal = updatedSections.reduce(
                                (sum, sec) => sum + sec.children.reduce((s, c) => s + c.sumAllTotal, 0),
                                0,
                            );
                            return {
                                ...parent,
                                children: updatedSections,
                                sumAllTotal: newParentSumAllTotal,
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

    // คำนวณยอดรวมทั้งหมด
    const calculateGrandTotal = (): number => {
        return projectItems.reduce((sum, parent) => sum + parent.sumAllTotal, 0);
    };

    // แปลงข้อมูลจาก API /v1/read-excel/sum-all ให้เป็นโครงสร้างที่ใช้แสดงในตารางค่าใช้จ่าย (projectItems)
    // รองรับโครงสร้าง 4 ระดับ: mainCate -> cateL1 -> cate -> list
    // รองรับโครงสร้าง 3 ระดับเดิม: mainCate -> cate -> list (จะ wrap cate เป็น Section เดียว)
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

        // ตรวจสอบโครงสร้าง: 4 ระดับ (mainCate->cateL1->cate->list) หรือ 3 ระดับ (mainCate->cate->list)
        // หมายเหตุ: รองรับ key ที่เป็น camelCase / snake_case
        const is4Level = (main: any) => {
            const firstChild = main?.children?.[0];
            const firstGrand = firstChild?.children?.[0];
            if (!firstChild) return false;

            return (
                hasAny(firstChild, cateL1IdKeys) ||
                hasAny(firstChild, cateL1NameKeys) ||
                hasAny(firstChild, mainCateL1NoKeys) ||
                // ถ้าลูกของ child แรกมี cate_id แปลว่าชั้นนี้น่าจะเป็น cateL1
                (firstGrand && (firstGrand?.cate_id != null || firstGrand?.cateId != null))
            );
        };

        return apiData.map((main: any) => {
            const sections: SectionItem[] = [];
            const cateL1List = main?.children ?? [];

            for (const cateL1 of cateL1List) {
                const cateList = is4Level(main) ? (cateL1?.children ?? []) : [cateL1];
                const childItems: ChildItem[] = [];

                for (const cate of cateList) {
                    const grandChildren: GrandchildItem[] = (cate?.children ?? []).map((item: any) => {
                        const quantity = Number(item?.quantity ?? 0) || 0;
                        const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
                        const materialTotal =
                            Number(item?.material_price_total ?? 0) || quantity * materialPricePerUnit;
                        const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
                        const laborTotal =
                            Number(item?.labor_price_total ?? 0) || quantity * laborPricePerUnit;
                        const sumAllTotal = Number(item?.total_all ?? 0) || materialTotal + laborTotal;

                        // normalize purchaseCompanyCode (บาง env ส่งชื่อ field ต่างกัน)
                        const rawPurchaseCompanyCode =
                            item?.purchaseCompanyCode ??
                            item?.purchase_company_code ??
                            item?.purchaseCompany_code ??
                            item?.companyCode ??
                            item?.company_code ??
                            null;
                        const normalizedPurchaseCompanyCode =
                            rawPurchaseCompanyCode === null || rawPurchaseCompanyCode === undefined
                                ? undefined
                                : String(rawPurchaseCompanyCode).trim();
                        const purchaseCompanyCode =
                            normalizedPurchaseCompanyCode &&
                                normalizedPurchaseCompanyCode !== '' &&
                                normalizedPurchaseCompanyCode !== '0' &&
                                normalizedPurchaseCompanyCode.toLowerCase() !== 'null'
                                ? normalizedPurchaseCompanyCode
                                : undefined;

                        return {
                            id: `grandchild-${item?.list_id ?? `${main?.mainCate_id}-${cate?.cate_id}-${item?.list_name}`}`,
                            name: String(pick(item, ['list_name', 'listName']) ?? ''),
                            partNo: String(pick(item, ['ref_productCode', 'refProductCode', 'productCode']) ?? ''),
                            isOther: item?.is_other === 1 ? true : false,
                            purchaseCompanyCode,
                            quantity,
                            unit: String(pick(item, ['units', 'unit']) ?? ''),
                            pricePerUnit: materialPricePerUnit,
                            total: materialTotal,
                            laborPricePerUnit,
                            laborTotal,
                            sumAllTotal,
                            description: item?.description ? String(item.description) : '',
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

                    childItems.push({
                        id: `child-${pick(cate, ['cate_id', 'cateId']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cate, ['cate_name', 'cateName', 'name'])}`}`,
                        itemNo: String(pick(cate, ['mainCate_no', 'mainCateNo']) ?? ''),
                        cateId: typeof pick(cate, ['cate_id', 'cateId']) === 'number' ? pick(cate, ['cate_id', 'cateId']) : undefined,
                        name: String(pick(cate, ['cate_name', 'cateName', 'name']) ?? ''),
                        quantity: Number(cate?.quantityL2 ?? 0) || 0,
                        unit: String(cate?.unitL2 ?? ''),
                        pricePerUnit: 0,
                        total,
                        laborPricePerUnit: 0,
                        laborTotal,
                        sumAllTotal,
                        description,
                        children: grandChildren,
                    });
                }

                sections.push({
                    id: `section-${pick(cateL1, [...cateL1IdKeys, 'cate_id', 'cateId']) ?? `${pick(main, ['mainCate_id', 'mainCateId'])}-${pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName', 'name'])}`}`,
                    itemNo: String(pick(cateL1, [...mainCateL1NoKeys, 'mainCate_no', 'mainCateNo']) ?? ''),
                    cateL1Id: typeof pick(cateL1, cateL1IdKeys) === 'number' ? pick(cateL1, cateL1IdKeys) : undefined,
                    name: String(pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName', 'name']) ?? ''),
                    children: childItems,
                });
            }

            const parentTotal = sections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + ch.total, 0), 0);
            const parentLaborTotal = sections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + ch.laborTotal, 0), 0);
            const parentSumAllTotal = sections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + ch.sumAllTotal, 0), 0);

            return {
                id: `parent-${main?.mainCate_id ?? main?.mainCate_name ?? 'unknown'}`,
                itemNo: String((main?.mainCate_no ?? '').replace(/\.$/, '')),
                mainCateId: typeof main?.mainCate_id === 'number' ? main.mainCate_id : undefined,
                name: String(main?.mainCate_name ?? ''),
                quantity: 0,
                unit: '',
                pricePerUnit: 0,
                total: parentTotal,
                laborPricePerUnit: 0,
                laborTotal: parentLaborTotal,
                sumAllTotal: parentSumAllTotal,
                description: '',
                children: sections,
            };
        });
    };

    useEffect(() => {
        const now = new Date();
        setFormattedCurrentDate(formatDateThai(now));
        setFormattedRequestDate(formatDateThai(now));

        setEmployeeInfo({} as EmployeeInfo);
    }, []);

    // Fetch undertaker list when user is available
    useEffect(() => {
        if (user?.company_id) {
            fetchUnderTakerList();
        }
    }, [user]);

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
    // ดึงข้อมูล project name เมื่อมี project_id จาก repairRequestData
    useEffect(() => {
        if (repairRequestData?.project_id) {
            setSelectedProject(repairRequestData.project_id);
            fetchProjectName(repairRequestData.project_id);
        }
    }, [repairRequestData?.project_id]);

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

    useEffect(() => {
        console.log('ididididid ', id);
        fetchWorkIdByServiceReqId(id);
    }, [id]);

    // curl --location 'localhost/v1/daily-work-record/work-id-by-service-req-id/F9FF5C90-B372-41A4-837C-003A6FCE56EF' \
    // --header 'Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ1c2VyX3J1bm5pbmdfbm8iOjE3NjksImdyb3VwX2lkIjoiMTRBODZDNjMtRDcxQy1GMDExLUI4NEItQjE3MjYyQUNEMURDIiwiZ3JvdXBfbGV2ZWwiOjUsInByb2ZpbGVfaW1hZ2UiOiIiLCJ1aWQiOiJCMTdBNEYzOC1FMkEyLUYwMTEtQjg0Qy1EQzIwODExODkzMUEiLCJlbWFpbCI6ImtvbmRlc2lnbi50ZWFtQGdtYWlsLmNvbSIsInVzZXJfbmFtZSI6Ilx1MGUxOVx1MGUzMlx1MGUyMlx1MGUxY1x1MGUzMlx1MGUyYVx1MGUzOFx1MGUwMiBcdTBlNDBcdTBlMjVcdTBlMzRcdTBlMjhcdTBlMWFcdTBlMzFcdTBlMjdcdTBlMWFcdTBlMzJcdTBlMTkiLCJncm91cF9uYW1lIjoiXHUwZTFjXHUwZTM5XHUwZTQ5XHUwZTE0XHUwZTM5XHUwZTQxXHUwZTI1XHUwZTIzXHUwZTMwXHUwZTFhXHUwZTFhIChTdXBlciBBZG1pbikiLCJpc19hZG1pbiI6MSwiZGVwYXJ0bWVudF9pZCI6IkY5ODNGNkVFLTYyMzItRjAxMS1CODRDLURDMjA4MTE4OTMxQSIsImRlcGFydG1lbnRfbmFtZSI6Ilx1MGU0MVx1MGUxY1x1MGUxOVx1MGUwMSBJVCBEZXZlbG9wbWVudCIsImNvbXBhbnlfaWQiOiI0MUM2MDBFQS0wOEUyLTRGQjItODcxMC1CQUU2RkVERjJGNjciLCJjb21wYW55X2NvZGUiOiJQVEciLCJwYXJ0X2lkIjoiMTEwQURDMEEtNjAzMi1GMDExLUI4NEMtREMyMDgxMTg5MzFBIiwiY29tcGFueV9uYW1lIjoiXHUwZTFhXHUwZTIzXHUwZTM0XHUwZTI5XHUwZTMxXHUwZTE3IFx1MGUxY1x1MGUzMlx1MGUxN1x1MGUyZFx1MGUwN1x1MGUxN1x1MGUzOFx1MGU0OFx1MGUwN1x1MGUyYVx1MGUwNyBcdTBlMDhcdTBlMzNcdTBlMDFcdTBlMzFcdTBlMTQiLCJpc19tYWluQ29tcGFueSI6MSwicGFyZW50X2NvbXBhbnlfaWQiOm51bGwsInBhcnRfY29kZSI6Ik9VLTAwMSIsImlzX0NvbXBhbnlCeVBURyI6IlBURyIsImlhdCI6MTc2NDk0NzczNiwiZXhwIjoxNzY0OTUxMzM2fQ.eeo-EM8CZXhKIaCsQFWgxsVSArFJS-gU09tx4S-eHcE'
    const fetchWorkIdByServiceReqId = async (serviceReqId: string) => {
        const response = await callApi<any>(
            `/v1/daily-work-record/work-id-by-service-req-id/${serviceReqId}`,
            'GET',
        );
        // loop response
        // {
        //     "1": [
        //         {
        //             "running_no": 5,
        //             "work_id": "BD23489F-F7F9-4AB4-B928-CC99BD163F87",
        //             "serviceReq_id": "AA6D510C-0605-4517-BB25-D4F91BA2D10C",
        //             "project_id": 46,
        //             "weather": 1,
        //             "preOperation_image": "20251204203742-images.jpg",
        //             "work_type": 1,
        //             "work_date": "2025-12-03",
        //             "work_time": null,
        //             "supplier_id": null,
        //             "work_status": 1,
        //             "company_id": "41C600EA-08E2-4FB2-8710-BAE6FEDF2F67",
        //             "create_date": "2025-12-04 20:37:42.000",
        //             "create_by": 1769,
        //             "update_date": "2025-12-04 20:37:42.000",
        //             "update_by": null,
        //             "ticket_no": "DR-6812-0002"
        //         }
        //     ],
        //     "2": [
        //         {
        //             "running_no": 3,
        //             "work_id": "76475A01-5DC8-477E-98C2-6E4147ABD750",
        //             "serviceReq_id": "AA6D510C-0605-4517-BB25-D4F91BA2D10C",
        //             "project_id": 46,
        //             "weather": 1,
        //             "preOperation_image": "20251204203742-images.jpg",
        //             "work_type": 2,
        //             "work_date": "2025-12-04",
        //             "work_time": null,
        //             "supplier_id": null,
        //             "work_status": 1,
        //             "company_id": "41C600EA-08E2-4FB2-8710-BAE6FEDF2F67",
        //             "create_date": "2025-12-04 20:37:42.000",
        //             "create_by": 1769,
        //             "update_date": "2025-12-04 20:37:42.000",
        //             "update_by": null,
        //             "ticket_no": "DR-6812-0002"
        //         },
        //         {
        //             "running_no": 4,
        //             "work_id": "D80304A7-8322-44D2-A625-4289EFFA8E02",
        //             "serviceReq_id": "AA6D510C-0605-4517-BB25-D4F91BA2D10C",
        //             "project_id": 46,
        //             "weather": 1,
        //             "preOperation_image": "20251204203742-images.jpg",
        //             "work_type": 2,
        //             "work_date": "2025-12-03",
        //             "work_time": null,
        //             "supplier_id": null,
        //             "work_status": 1,
        //             "company_id": "41C600EA-08E2-4FB2-8710-BAE6FEDF2F67",
        //             "create_date": "2025-12-04 20:37:42.000",
        //             "create_by": 1769,
        //             "update_date": "2025-12-04 20:37:42.000",
        //             "update_by": null,
        //             "ticket_no": "DR-6812-0002"
        //         }
        //     ]
        // }
        Object.keys(response).forEach((key) => {
            const workId = response[key];
            if (key === '1') {
                workId.forEach((item: any) => {
                    const dateObj = dayjs(item.work_date);
                    setDailyWorkDataOptions(prev => [...prev, {
                        value: dateObj.format('YYYY-MM-DD'),
                        label: formatToBuddhistDate(dateObj),
                        dateObj: dateObj,
                        workId: item.work_id
                    }]);
                });
            } else if (key === '2') {
                workId.forEach((item: any) => {
                    const dateObj = dayjs(item.work_date);
                    setEngineerDataOptions(prev => [...prev, {
                        value: dateObj.format('YYYY-MM-DD'),
                        label: formatToBuddhistDate(dateObj),
                        dateObj: dateObj,
                        workId: item.work_id
                    }]);
                });
            }

        });
        console.log('Work ID by Service Request ID:', response);
    };

    const [equipmentType, setEquipmentType] = useState<string>('building-n-contruction');
    const [buildingType, setBuildingType] = useState<number>(1);
    const [closeRemark, setCloseRemark] = useState<string>(''); // หมายเหตุ
    // ระยะเวลาตามจริง
    const [startDate, setStartDate] = useState<string>(''); // ใช้กับส่วนอื่น (คำนวณวัน) ถ้าต้องการ
    const [endDate, setEndDate] = useState<string>('');     // ใช้กับส่วนอื่น (คำนวณวัน) ถ้าต้องการ
    const [workDays, setWorkDays] = useState<string>('');   // ใช้กับส่วนอื่น (คำนวณวัน) ถ้าต้องการ
    const [actualStartDate, setActualStartDate] = useState<string>('');   // ระยะเวลาตามจริง - เริ่มวันที่ (แสดงผล)
    const [actualEndDate, setActualEndDate] = useState<string>('');       // ระยะเวลาตามจริง - สิ้นสุดวันที่ (แสดงผล)
    const [actualWorkDays, setActualWorkDays] = useState<string>('');     // ระยะเวลาตามจริง - จำนวนวัน (แสดงผล)
    // ระยะเวลาประมาณการ
    const [estimatedStartDate, setEstimatedStartDate] = useState<string>(''); // ประมาณการ - เริ่มวันที่
    const [estimatedEndDate, setEstimatedEndDate] = useState<string>('');     // ประมาณการ - สิ้นสุดวันที่
    const [estimatedWorkDays, setEstimatedWorkDays] = useState<string>('');   // ประมาณการ - จำนวนวัน
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);
    const [selectedEquipment, setSelectedEquipment] = useState<string>('');

    // Refs for calendar positioning
    const startDateRef = useRef<HTMLInputElement>(null);
    const endDateRef = useRef<HTMLInputElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
    const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
    const [newProblem, setNewProblem] = useState<Problem>({
        id: 0,
        equipment: null,
        description: '',
        additionalDetails: '',
        problem_type_id: 0,
        problem_type_name: '',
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

    // โหลดรายการ BOQ จาก API sum-all ตาม serviceReq_id (ใช้เส้นเดียวกับหน้า form)
    useEffect(() => {
        if (!isEditMode || !id) return;

        const fetchBoqSumAll = async () => {
            try {
                const res = await callApi<any>(
                    `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(id)}`,
                    'GET',
                );
                console.log('BOQ Data (view step4 sum-all by serviceReq_id):', res);

                if (Array.isArray(res?.data) && res.data.length > 0) {
                    const mappedItems = mapBoqApiToProjectItems(res.data);
                    setProjectItems(mappedItems);
                } else {
                    // ไม่พบข้อมูลจาก API ให้แสดงหัวตาราง + ข้อความ "ไม่พบรายการค่าใช้จ่าย"
                    setProjectItems([]);
                }
            } catch (err) {
                console.error('Error fetching BOQ sum-all on view page:', err);
            }
        };

        fetchBoqSumAll();
    }, [isEditMode, id]);

    useEffect(() => {
        if (isEditMode) {
            fetchRepairRequestData(id);
        }
    }, [isEditMode, id]);

    // เรียก API sync-po เมื่อมี serviceReq_id และเก็บข้อมูล (เหมือนหน้า BOQ-administration-director-check/view)
    useEffect(() => {
        if (!isEditMode || !id || id === 'new' || id === 'view') return;

        const fetchSyncPoData = async () => {
            try {
                const response = await callApi<any>(
                    '/v1/maintenance-plan/get-sync-po-data',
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
                console.error('Error fetching sync PO data:', err);
                setSyncPoData([]);
            }
        };

        fetchSyncPoData();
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

    // Set initial values for AsyncSelect when repairRequestData is loaded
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
    const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
        if (!date) return '';
        return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
    };

    const [dateOptions, setDateOptions] = useState<Array<{ value: string; label: string; dateObj: dayjs.Dayjs }>>([]);

    // Handle date selection
    const handleDateSelect = (date: dayjs.Dayjs) => {
        console.log('Date selected:', date.format('YYYY-MM-DD'), 'for:', activeCalendar);

        if (activeCalendar === 'start') {
            setStartDate(formatToBuddhistDate(date));
            setStartDateObj(date);
            console.log('Set start date:', date.format('YYYY-MM-DD'));
        } else if (activeCalendar === 'end') {
            setEndDate(formatToBuddhistDate(date));
            setEndDateObj(date);
            console.log('Set end date:', date.format('YYYY-MM-DD'));
        }
        setCalendarOpen(false);
    };

    // Open calendar for specific input
    const openCalendar = (type: 'start' | 'end') => {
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
    const [selectedWorkDateObj, setSelectedWorkDateObj] = React.useState<any | null>(null);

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

        // Set current date as default for view mode
        if (isViewMode && options.length > 0) {
            setSelectedWorkDateObj(options[0].dateObj);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isViewMode]);

    // Populate Estimated / Actual Work Duration from API
    useEffect(() => {
        if (!repairRequestData) return;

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

        // ประมาณการ: ใช้ state แยก ไม่ให้กระทบ "ระยะเวลาตามจริง"
        const estStart = parseThaiDateTimeToDayjs(repairRequestData.estimate_start_date);
        if (estStart) {
            setEstimatedStartDate(formatToBuddhistDate(estStart));
        } else {
            setEstimatedStartDate('');
        }

        const estEnd = parseThaiDateTimeToDayjs(repairRequestData.estimate_end_date);
        if (estEnd) {
            setEstimatedEndDate(formatToBuddhistDate(estEnd));
        } else {
            setEstimatedEndDate('');
        }

        if (typeof repairRequestData.estimate_days === 'number') {
            setEstimatedWorkDays(repairRequestData.estimate_days.toString());
        } else {
            setEstimatedWorkDays('');
        }

        // ระยะเวลาตามจริง
        const actStart = parseThaiDateTimeToDayjs(repairRequestData.actual_start_date);
        if (actStart) {
            setActualStartDate(formatToBuddhistDate(actStart));
        } else {
            setActualStartDate('');
        }

        const actEnd = parseThaiDateTimeToDayjs(repairRequestData.actual_end_date);
        if (actEnd) {
            setActualEndDate(formatToBuddhistDate(actEnd));
        } else {
            setActualEndDate('');
        }

        if (typeof repairRequestData.actual_days === 'number') {
            setActualWorkDays(repairRequestData.actual_days.toString());
        } else {
            setActualWorkDays('');
        }
    }, [repairRequestData]);


    // Load daily work data from API
    const loadDailyWorkData = useCallback(async () => {
        if (!selectedWorkDateObj) {
            Swal.fire({
                icon: 'warning',
                title: 'กรุณาเลือกวันที่',
                text: 'กรุณาเลือกวันที่ก่อนดึงข้อมูล',
            });
            return;
        }

        // Use the correct options based on active tab
        const options = activeDailyWorkTab === 'worker' ? dailyWorkDataOptions : engineerDataOptions;

        // Find workId from selected date
        const selectedOption = options.find(
            opt => opt.dateObj.format('YYYY-MM-DD') === selectedWorkDateObj.format('YYYY-MM-DD')
        );

        if (!selectedOption || !selectedOption.workId) {
            Swal.fire({
                icon: 'error',
                title: 'ไม่พบข้อมูล',
                text: 'ไม่พบ workId สำหรับวันที่ที่เลือก',
            });
            return;
        }

        try {
            const workId = selectedOption.workId;
            // Construct API URL - API_BASE_URL already includes trailing slash
            const apiUrl = `v1/daily-work-record/view/${workId}`;

            const response = await callApi<DailyWorkRecord>(apiUrl, 'GET');

            // Store full record
            setDailyWorkRecord(response);

            // Load work categories if serviceReq_id is available
            if (response.serviceReq_id) {
                try {
                    const categories = await callApi<Array<{
                        id: string;
                        text: string;
                    }>>(
                        `v1/select/PJserviceReqBOQL2`,
                        'POST',
                        {
                            search: '',
                            serviceReq_id: response.serviceReq_id,
                        }
                    );
                    setWorkCategories(categories);
                } catch (error) {
                    console.error('Error loading work categories:', error);
                }
            }

            // Set weather
            const selectedWeather = weatherOptions.find(
                (option) => option.value === String(response.weather)
            );
            setWeather(selectedWeather || null);

            // Map technicians to dailyWorkData format for table display
            const mappedData = response.technicians.map((tech, index) => {
                // Format time strings (remove seconds if present, e.g., "08:00:00" -> "8.00")
                const formatTime = (timeStr: string) => {
                    if (!timeStr) return '';
                    const parts = timeStr.split(':');
                    if (parts.length >= 2) {
                        const hour = parseInt(parts[0], 10);
                        const minute = parseInt(parts[1], 10);
                        return `${hour}.${minute.toString().padStart(2, '0')}`;
                    }
                    return timeStr;
                };

                // Calculate wagePerActivity (labor_costs_day / activities, default activities = 1)
                const activities = 1; // Default to 1 if not provided
                const wagePerActivity = activities > 0 ? tech.labor_costs_day / activities : tech.labor_costs_day;

                return {
                    id: tech.running_no || index + 1,
                    name: tech.staff_name || '',
                    wageRate: tech.labor_costs || 0,
                    activities: activities,
                    normalStart: formatTime(tech.start_time || ''),
                    normalEnd: formatTime(tech.end_time || ''),
                    otStart: formatTime(tech.start_ot_time || ''),
                    otEnd: formatTime(tech.end_ot_time || ''),
                    totalWage: tech.working_hours || 0,
                    wagePerActivity: wagePerActivity,
                };
            });

            setDailyWorkData(mappedData);

            // Update images from API
            const preImages = response.preOperation_image_array ?? [];
            setDailyWorkImages(preImages);

            // Collect all after-work images from all workRecordsList
            const afterImages = response.workRecordsList
                ? response.workRecordsList.flatMap(
                    (record) => record.afterWork_image_array ?? []
                )
                : [];
            setDailyWorkImagesAfter(afterImages);

            // Combine all images for lightbox
            setAllDailyWorkImages([...preImages, ...afterImages]);

            // Update work detail from first workRecordsList if available
            if (response.workRecordsList && response.workRecordsList.length > 0) {
                const firstRecord = response.workRecordsList[0];
                if (firstRecord.description) {
                    setWorkDetail(firstRecord.description);
                }
            } else {
                setWorkDetail('');
            }

        } catch (error: any) {
            console.error('Error loading daily work data:', error);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: error?.response?.data?.message || error?.message || 'ไม่สามารถดึงข้อมูลได้',
            });
        }
    }, [selectedWorkDateObj, dailyWorkDataOptions, engineerDataOptions, activeDailyWorkTab]);

    // Clear data when switching tabs
    useEffect(() => {
        // Clear all daily work data when tab changes
        setDailyWorkData([]);
        setDailyWorkRecord(null);
        setDailyWorkImages([]);
        setDailyWorkImagesAfter([]);
        setAllDailyWorkImages([]);
        setWorkDetail('');
        setSelectedWorkDateObj(null);
    }, [activeDailyWorkTab]);

    // Auto-load daily work data when in view mode and date is selected
    useEffect(() => {
        if (isViewMode && selectedWorkDateObj) {
            // Don't auto-load, wait for user to click button
            // loadDailyWorkData();
        }
    }, [isViewMode, selectedWorkDateObj, loadDailyWorkData]);

    // Lightbox state for daily work images
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Images are now managed in state from API (see above)

    const openLightbox = useCallback((index: number) => {
        setCurrentImageIndex(index);
        setIsLightboxOpen(true);
    }, []);

    const closeLightbox = useCallback(() => {
        setIsLightboxOpen(false);
    }, []);

    const nextImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev + 1) % allDailyWorkImages.length);
    }, [allDailyWorkImages.length]);

    const prevImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev - 1 + allDailyWorkImages.length) % allDailyWorkImages.length);
    }, [allDailyWorkImages.length]);

    // Work detail is now managed in state from API (see above)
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
    }, [isLightboxOpen, closeLightbox, prevImage, nextImage]);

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

    // Position the calendar popup at center of viewport
    useEffect(() => {
        if (!calendarOpen || !activeCalendar) {
            console.log('Calendar positioning skipped:', { calendarOpen, activeCalendar });
            return;
        }

        console.log('Positioning calendar at center...');
        const positionCalendar = () => {
            const calendarElement = calendarRef.current;

            console.log('Calendar element:', !!calendarElement);

            if (calendarElement) {
                // Center the calendar on screen
                const top = '50%';
                const left = '50%';

                console.log('Setting centered position');

                calendarElement.style.top = top;
                calendarElement.style.left = left;
                calendarElement.style.transform = 'translate(-50%, -50%)';
                calendarElement.style.width = '320px';
            }
        };

        // Small delay to ensure element is rendered
        setTimeout(() => {
            positionCalendar();
        }, 10);

        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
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

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Show success message
        Swal.fire({
            title: 'บันทึกสำเร็จ!',
            text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง',
        }).then(() => {
            // Navigate back to the list page
            router.push('/approve-repair-request');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/approve-repair-request');
    };

    const handleAddProblem = () => {
        if (equipmentDetails) {
            setProblemDetails([
                ...problemDetails,
                { ...newProblem, id: problemDetails.length + 1, equipment: equipmentDetails },
            ]);
            setNewProblem({ id: 0, equipment: null, description: '', additionalDetails: '', problem_type_id: 0, problem_type_name: '' });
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
                title: "ผู้จัดการฝ่ายอำนวยการ",
                name: repairRequestData?.approve_by_name_step3 || undefined,
                position: repairRequestData?.part_name_step3 ? `(${repairRequestData.part_name_step3})` : undefined,
                dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step3),
                isActive: stepDone >= 3,
            },
            {
                stepNumber: 4,
                title: "วิศวกรที่ได้รับมอบหมาย",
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
                pageTitle="วิศกรรับงาน/มอบหมายงาน/บันทึก BOQ"
                pageName={[
                    'งานซ่อมอาคารและก่อสร้าง',
                    'วิศกรรับงาน/มอบหมายงาน/บันทึก BOQ',
                    'วิศกรที่ได้รับมอบหมาย',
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
                                </div>

                                <div className="py-1">
                                    <span className="text-sm font-bold text-gray-700">สถานะโครงการ:</span>
                                    <div className="ml-2 inline-block" style={{ minWidth: '150px' }}>
                                        <Select2
                                            options={buildingTypeOptions}
                                            value={buildingType.toString()}
                                            onChange={(value) => setBuildingType(Number(value))}
                                            disabled={isViewMode}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Grid 2 columns: โครงการ และ ประมาณการระยะเวลาทำงาน */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
                                {/* ฝั่งซ้าย: โครงการ */}
                                <div>
                                    <div className="py-1">
                                        <span className="text-sm font-bold text-gray-700">โครงการ:</span>
                                        <div className="mt-1">
                                            {/* <span className="text-sm text-amber-500">
                                                [{selectedProject ? projectOptions.find(p => p.value === selectedProject)?.label.split(',')[0] : '-'}]
                                            </span>
                                            <span className="ml-2 text-sm text-gray-900">
                                                {selectedProject ?
                                                    projectOptions.find(p => p.value === selectedProject)?.label.split(',')[1] || '-'
                                                    : '-'}
                                            </span> */}

                                            {projectName ? (
                                                projectName.includes(',') ? (
                                                    <>
                                                        <span className="text-sm text-amber-500">
                                                            {projectName.split(',')[0]}
                                                        </span>
                                                        <span className="ml-2 text-sm text-gray-900">
                                                            [{projectName.split(',').slice(1).join(',').trim()}]
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="text-sm text-gray-900">
                                                        {projectName}
                                                    </span>
                                                )
                                            ) : (
                                                <span className="text-sm text-gray-500">-</span>
                                            )}
                                        </div>
                                    </div>
                                    {repairRequestData?.ref_project_name ? (
                                        <div className="py-1">
                                            <span className="text-sm font-bold text-gray-700">อยู่ภายใต้โครงการ:</span>
                                            <div className='mt-1'>{repairRequestData.ref_project_name}</div>
                                        </div>
                                    ) : null}

                                    <div className="py-1">
                                        <div className="px-2 py-2 bg-green-50 border border-green-200">
                                            <span className="text-sm font-bold text-gray-700">บริษัท:</span>
                                            <span className="ml-2 text-sm text-gray-900">    {repairRequestData?.bill_company_name || '-'}</span>
                                        </div>
                                    </div>

                                    {/* รายละเอียดของปัญหาที่แจ้งซ่อม */}
                                    <div className="mt-4">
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
                                            className="mt-1 w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900"
                                            rows={4}
                                            value={repairRequestData?.serviceReqList?.[0]?.problem_detail || ''}
                                            readOnly
                                            placeholder="-"
                                        />
                                    </div>
                                    {/* รายละเอียดของปัญหาที่แจ้งซ่อม */}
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
                                                    readOnly
                                                    disabled={true}
                                                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 bg-gray-100 cursor-not-allowed"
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
                                                    value={estimatedStartDate}
                                                    placeholder="วัน/เดือน/ปี"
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
                                                    value={estimatedEndDate}
                                                    placeholder="วัน/เดือน/ปี"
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
                                                value={estimatedWorkDays}
                                                readOnly
                                                disabled={true}
                                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50"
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
                                                        value={actualStartDate}
                                                        placeholder="วัน/เดือน/ปี"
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
                                                        value={actualEndDate}
                                                        placeholder="วัน/เดือน/ปี"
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
                                                    disabled={true}
                                                    onChange={(e) => setWorkDays(e.target.value)}
                                                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    {/* ระยะเวลาการทำงานจริง */}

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

                                            // Non-image files -> use icon + name, open in new tab if URL exists
                                            const content = (
                                                <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150">
                                                    {getFileIcon()}
                                                    <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
                                                        {fileName.length > 15
                                                            ? `${fileName.substring(0, 12)}...`
                                                            : fileName}
                                                    </span>
                                                </div>
                                            );

                                            return (
                                                <Tooltip key={index} content={fileName}>
                                                    {fileUrl ? (
                                                        <a
                                                            href={fileUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="block"
                                                        >
                                                            {content}
                                                        </a>
                                                    ) : (
                                                        content
                                                    )}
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
                                            disabled={isViewMode}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-boq" className="ml-2 text-sm text-gray-700">
                                            แผนแสดงรายการประมาณงานและราคาก่อสร้าง (BOQ)
                                        </label>
                                    </div>
                                    {constructionDocs.boq.checked && (
                                        <div className="flex-1">
                                            {!isViewMode && (
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                                    onChange={(e) => handleSingleFileUpload('boq', e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )}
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
                                            disabled={isViewMode}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-workplan" className="ml-2 text-sm text-gray-700">
                                            แผนการดำเนินงาน
                                        </label>
                                    </div>
                                    {constructionDocs.workPlan.checked && (
                                        <div className="flex-1">
                                            {!isViewMode && (
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                                    onChange={(e) => handleSingleFileUpload('workPlan', e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )}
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
                                            disabled={isViewMode}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-safety" className="ml-2 text-sm text-gray-700">
                                            แบบแปลนก่อสร้าง
                                        </label>
                                    </div>
                                    {constructionDocs.safetyPlan.checked && (
                                        <div className="flex-1">
                                            {!isViewMode && (
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx"
                                                    onChange={(e) => handleSingleFileUpload('safetyPlan', e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )}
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
                                            disabled={isViewMode}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-certificate" className="ml-2 text-sm text-gray-700">
                                            สำเนาสัญญาจ้าง
                                        </label>
                                    </div>
                                    {constructionDocs.certificate.checked && (
                                        <div className="flex-1">
                                            {!isViewMode && (
                                                <input
                                                    type="file"
                                                    accept=".pdf,.jpg,.jpeg,.png"
                                                    onChange={(e) => handleSingleFileUpload('certificate', e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )}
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
                                            disabled={isViewMode}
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
                                                disabled={isViewMode}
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
                                <span className="text-sm font-bold text-gray-700">ผู้ควบคุมงาน :</span>
                                <span className="ml-2 text-sm text-gray-900"> {repairRequestData?.engineer_name || '-'}</span>
                            </div>
                            {/* <div className="py-4 mb-2 flex items-center space-x-4 px-4 bg-orange-50 rounded-2xl">
                                <Checkbox
                                    label="ใช้คนงานของ PTG"
                                    id="usePTGWorkers"
                                    name="usePTGWorkers"
                                    checked={usePTGWorkers}
                                    onChange={(checked) => !isViewMode && setUsePTGWorkers(checked)}
                                    disabled={isViewMode}
                                />
                                <Checkbox
                                    label="บริษัทผู้รับเหมา"
                                    id="useContractor"
                                    name="useContractor"
                                    checked={useContractor}
                                    onChange={(checked) => !isViewMode && setUseContractor(checked)}
                                    disabled={isViewMode}
                                />

                            </div> */}

                            <div className="py-4 mb-2 flex items-center space-x-4">
                                <div className="flex mb-2 relative z-100 grid-cols-2 gap-2 w-full justify-items-start">
                                    {usePTGWorkers && (
                                        <>
                                            <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                                                พนักงานบริหารโครงการ:
                                            </label>
                                            {
                                                isViewMode ? (
                                                    <div className="flex-1">
                                                        <div className="p-2 bg-gray-50 rounded border border-gray-300 min-h-[38px] flex flex-wrap items-center gap-1">
                                                            {selectedOptions.length > 0 ? (
                                                                selectedOptions.map((option, idx) => (
                                                                    <span
                                                                        key={idx}
                                                                        className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-2 mb-1"
                                                                    >
                                                                        {option.label}
                                                                    </span>
                                                                ))
                                                            ) : (
                                                                <span className="text-xs text-gray-400">
                                                                    เลือกผู้รับผิดชอบ...
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <Select
                                                        isMulti
                                                        options={options}
                                                        value={selectedOptions}
                                                        onChange={handleMultiAssignChange}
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
                                {/* แสดงแท็บ "บัญชีแสดงรายการค่าวัสดุและแรงงานตามค่าใช้จ่ายจริง" เฉพาะเมื่อสถานะเป็น "อนุมัติ" */}
                                {isActualExpenseApproved && (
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
                                )}
                            </div>

                            {/* Tab Content - Estimated (A) */}
                            {activeExpenseTab === 'estimated' && (
                                <div className="mt-4 overflow-x-auto">
                                    <table className="min-w-full border-collapse border border-gray-300 text-sm">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-12">No.</th>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">รายการ</th>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">ปริมาณ</th>
                                                <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">หน่วย</th>

                                                <th colSpan={!isViewMode ? 6 : 7} className="border border-gray-300 px-2 py-2 text-center bg-green-100">
                                                    A: ประมาณการมูลค่าโครงการขอเสนออนุมัติ
                                                </th>
                                            </tr>
                                            <tr>
                                                <th colSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-blue-50">ค่าวัสดุ</th>
                                                <th colSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-green-50">
                                                    ราคาค่าแรง
                                                </th>
                                                <th colSpan={!isViewMode ? 2 : 0} rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">ผลรวมทั้งสิ้น</th>
                                                <th colSpan={2} rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">คำอธิบาย</th>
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
                                            {projectItems.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={10}
                                                        className="border border-gray-300 px-4 py-6 text-center text-gray-500"
                                                    >
                                                        ไม่พบรายการค่าใช้จ่าย
                                                    </td>
                                                </tr>
                                            ) : (
                                                <>
                                                    {projectItems.map((parent) => (
                                                        <React.Fragment key={parent.id}>
                                                            {/* Parent Row */}
                                                            <tr className="bg-gray-50 font-bold">
                                                                <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100">{parent.itemNo}</td>
                                                                <td className="border border-gray-300 px-2 py-2  bg-cyan-100">{parent.name}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right  bg-cyan-100">
                                                                    {parent.quantity > 0 ? parent.quantity.toFixed(2) : ''}
                                                                </td>
                                                                <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100">{parent.unit}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.pricePerUnit > 0 ? parent.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.total > 0 ? parent.total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.laborPricePerUnit > 0 ? parent.laborPricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.laborTotal > 0 ? parent.laborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                                                <td className="border border-gray-300 px-2 py-2 text-right font-semibold  bg-cyan-100">
                                                                    {parent.total > 0 ? parent.total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                </td>
                                                                {!isViewMode && (
                                                                    <td className=" w-[16px] px-1 py-2 text-right  bg-cyan-100">
                                                                        <div className="flex items-center gap-2 justify-end">
                                                                            <button
                                                                                type="button"
                                                                                className="text-blue-500 hover:text-blue-700 transition-colors"
                                                                                onClick={() => handleAddChildItem(parent.id)}
                                                                                title="เพิ่มรายการย่อย"
                                                                            >
                                                                                <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                className="text-red-500 hover:text-red-700 transition-colors"
                                                                                onClick={() => handleDeleteParentItem(parent.id)}
                                                                                title="ลบรายการ"
                                                                            >
                                                                                <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                )}
                                                                <td className="border border-gray-300 px-2 py-2 text-center !bg-cyan-100"></td>
                                                            </tr>

                                                            {/* Section (cateL1) -> Child (cate) -> Grandchild (list) */}
                                                            {parent.children.map((section: SectionItem) => (
                                                                <React.Fragment key={section.id}>
                                                                    {/* Section Row (Level 2 - cateL1) */}
                                                                    <tr className="bg-cyan-50 text-black">
                                                                        <td className="border border-gray-300 px-2 py-1 text-black font-medium bg-cyan-50">{section.itemNo}</td>
                                                                        <td className="border border-gray-300 px-2 py-1 pl-3 text-black font-medium bg-cyan-50">
                                                                            {section.name}
                                                                        </td>
                                                                        <td colSpan={7} className="border border-gray-300 px-2 py-1 bg-cyan-50"></td>
                                                                        {!isViewMode && (
                                                                            <td className="w-[16px] px-1 py-1 text-right bg-cyan-50"></td>
                                                                        )}
                                                                        <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-50"></td>
                                                                    </tr>

                                                                    {section.children.map((child) => (
                                                                        child.name && child.name !== '' && <React.Fragment key={child.id}>
                                                                            {/* Child Row (Level 3 - cate) */}
                                                                            <tr className="text-[#444]">
                                                                                <td className="border border-gray-300 px-2 py-1 text-cyan-900">{child.itemNo}</td>
                                                                                <td className="border border-gray-300 px-2 py-1 pl-4 text-cyan-900 font-medium">{child.name}</td>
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
                                                                                {!isViewMode && (
                                                                                    <td className="w-[16px] px-1 py-1 text-right">
                                                                                        <button
                                                                                            type="button"
                                                                                            className="text-red-500 hover:text-red-700 transition-colors"
                                                                                            onClick={() => handleDeleteChildItem(parent.id, child.id)}
                                                                                            title="ลบรายการย่อย"
                                                                                        >
                                                                                            <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                                                                                        </button>
                                                                                    </td>
                                                                                )}
                                                                                <td className="border border-gray-300 px-2 py-2 text-center">{child.description}</td>
                                                                            </tr>

                                                                            {/* Grandchild Rows (Level 4 - list) */}
                                                                            {child.children.map((grandchild) => (
                                                                                <tr key={grandchild.id} className="text-[#777]">
                                                                                    <td className="border border-gray-300 px-2 py-1"></td>
                                                                                    <td className="border border-gray-300 px-2 py-1 pl-6 text-gray-500">
                                                                                        <div className="flex flex-col">
                                                                                            <span>- {grandchild.name}</span>
                                                                                            {grandchild?.isOther !== true && grandchild.partNo &&
                                                                                                String(grandchild.partNo).trim() !== '' &&
                                                                                                String(grandchild.partNo).trim() !== '0' ? (
                                                                                                <div className="text-orange-500 text-[10px] leading-tight ml-3">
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
                                                                                    {!isViewMode && (
                                                                                        <td className="w-[16px] px-1 py-1 text-right">
                                                                                            <button
                                                                                                type="button"
                                                                                                className="text-red-500 hover:text-red-700 transition-colors"
                                                                                                onClick={() => handleDeleteGrandchildItem(parent.id, child.id, grandchild.id)}
                                                                                                title="ลบรายการย่อยระดับ 3"
                                                                                            >
                                                                                                <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                                                                                            </button>
                                                                                        </td>
                                                                                    )}
                                                                                    <td className="border border-gray-300 px-2 py-2 text-center">{grandchild.description}</td>
                                                                                </tr>
                                                                            ))}

                                                                            {/* แถวสรุปยอดรวม grandchildren (ถ้ามี) */}
                                                                            {child.children.length > 0 && (
                                                                                <tr className="bg-gray-200 font-semibold text-gray-700">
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
                                                                                    {!isViewMode && (
                                                                                        <td className="w-[16px] px-1 py-1 bg-gray-200"></td>
                                                                                    )}
                                                                                    <td className="border border-gray-300 px-2 py-1 !bg-gray-200"></td>
                                                                                </tr>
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
                                                                        {parent.children.reduce((sum, section) =>
                                                                            sum + section.children.reduce((sectionSum, child) => sectionSum + child.children.reduce((childSum, gc) => childSum + gc.total, 0), 0), 0
                                                                        ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                    </td>
                                                                    <td className="border border-gray-300 px-2 py-2 bg-yellow-100"></td>
                                                                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                                                                        {parent.children.reduce((sum, section) =>
                                                                            sum + section.children.reduce((sectionSum, child) => sectionSum + child.children.reduce((childSum, gc) => childSum + gc.laborTotal, 0), 0), 0
                                                                        ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                    </td>
                                                                    <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100">
                                                                        {parent.children.reduce((sum, section) =>
                                                                            sum + section.children.reduce((sectionSum, child) => sectionSum + child.children.reduce((childSum, gc) => childSum + gc.sumAllTotal, 0), 0), 0
                                                                        ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                                                    </td>
                                                                    {!isViewMode && (
                                                                        <td className="w-[16px] px-1 py-2 bg-yellow-100"></td>
                                                                    )}
                                                                    <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                                                </tr>
                                                            )}
                                                        </React.Fragment>
                                                    ))}

                                                    {/* Grand Total Row */}
                                                    <tr className="font-semibold bg-gray-100">
                                                        <td colSpan={4} className="border border-gray-300 px-2 py-2">
                                                            <div className="flex justify-between items-center">
                                                                <div className="flex items-center justify-between w-full">
                                                                    <div className="flex-1">
                                                                        {!isViewMode && (
                                                                            <button
                                                                                type="button"
                                                                                className="flex items-center gap-1 text-blue-500 hover:text-blue-700 transition-colors"
                                                                                onClick={handleAddParentItem}
                                                                            >
                                                                                <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
                                                                                <span>เพิ่มรายการ</span>
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                    <span>รวม</span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                                        <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">
                                                            {calculateGrandTotal().toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </td>
                                                        <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-gray-100"></td>
                                                    </tr>
                                                </>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Tab Content - Actual (B) */}
                            {activeExpenseTab === 'actual' && isActualExpenseApproved && (
                                <div className="mt-4 overflow-x-auto">
                                    <table className="min-w-full border-collapse border border-gray-300 text-xs">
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
                                            {syncPoData.length === 0 ? (
                                                <tr>
                                                    <td colSpan={11} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                                                        ไม่มีข้อมูลแสดง
                                                    </td>
                                                </tr>
                                            ) : (
                                                <>
                                                    {syncPoData.map((category, categoryIndex) => {
                                                        const materialProducts = category.products.filter((p: SyncPoProduct) =>
                                                            p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง'
                                                        );
                                                        const laborProducts = category.products.filter((p: SyncPoProduct) =>
                                                            p.partNum === 9999999 || p.partDescription === 'ค่าแรง'
                                                        );

                                                        // คำนวณยอดรวมวัสดุ (แยกก่อน VAT และรวม VAT)
                                                        const totalMaterialAmount = materialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                        const totalMaterialWithVat = materialProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0) + (p.vat || 0), 0);

                                                        // คำนวณยอดรวมค่าแรง (แยกก่อน VAT และรวม VAT)
                                                        const totalLaborAmount = laborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0), 0);
                                                        const totalLaborWithVat = laborProducts.reduce((sum: number, p: SyncPoProduct) => sum + (p.amount || 0) + (p.vat || 0), 0);

                                                        const grandTotal = totalMaterialWithVat + totalLaborWithVat;

                                                        // นับลำดับเฉพาะ category ที่ mainCate_id != 0
                                                        const validCategoryIndex = syncPoData.slice(0, categoryIndex).filter(cat => cat.mainCate_id != 0).length;

                                                        return (
                                                            <React.Fragment key={`sync-po-category-${category.mainCate_id}-${categoryIndex}`}>
                                                                {/* Parent Row - mainCate_name */}
                                                                {category.mainCate_id != 0 ? (
                                                                    <tr className="bg-gray-50 font-bold">
                                                                        <td className="border border-gray-300 px-2 py-2 text-center">{validCategoryIndex + 1}</td>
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
                                                                            {grandTotal > 0 ? grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                                                        </td>
                                                                        <td className="border border-gray-300 px-2 py-1 text-left"></td>
                                                                    </tr>
                                                                ) : null}

                                                                {materialProducts.map((product: SyncPoProduct, productIndex: number) => {
                                                                    const productAmount = product.amount || (product.pricePerUnit * product.orderQty);
                                                                    const productTotal = productAmount + (product.vat || 0);
                                                                    return (
                                                                        <tr key={`sync-po-product-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                                                            <td className="border border-gray-300 px-2 py-1"></td>
                                                                            <td className="border border-gray-300 px-2 py-1 pl-6">
                                                                                <div className="flex items-start gap-2">
                                                                                    <span className="mt-0.5">- </span>
                                                                                    <div className="flex flex-col">
                                                                                        <span>{product.partDescription}</span>
                                                                                        {product.partNum &&
                                                                                            String(product.partNum).trim() !== '' &&
                                                                                            Number(product.partNum) !== 9999999 &&
                                                                                            Number(product.partNum) !== 0 ? (
                                                                                            <div className="text-orange-500 text-[10px] leading-tight">
                                                                                                ({product.partNum})
                                                                                            </div>
                                                                                        ) : null}
                                                                                    </div>
                                                                                </div>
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
                                                                                {productAmount > 0 ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            {/* ค่าแรง */}
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            {/* รวม */}
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-left">
                                                                                <div className="flex flex-col">
                                                                                    {product.poRef && <span>{product.poRef}</span>}
                                                                                    {product.poStatus && (
                                                                                        <span className="text-orange-500 text-[10px] leading-tight">{product.poStatus}</span>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}

                                                                {laborProducts.map((product: SyncPoProduct, productIndex: number) => {
                                                                    const productAmount = product.amount || product.pricePerUnit;
                                                                    const productTotal = productAmount + (product.vat || 0);
                                                                    return (
                                                                        <tr key={`sync-po-labor-${product.poRef || productIndex}-${productIndex}`} className="text-[#777]">
                                                                            <td className="border border-gray-300 px-2 py-1"></td>
                                                                            <td className="border border-gray-300 px-2 py-1 pl-6">
                                                                                - {product.partDescription || 'ค่าแรง'}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-center">-</td>
                                                                            {/* ค่าวัสดุ */}
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">-</td>
                                                                            {/* ค่าแรง */}
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                {product.pricePerUnit > 0 ? product.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                {productAmount > 0 ? productAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            {/* รวม */}
                                                                            <td className="border border-gray-300 px-2 py-1 text-right">
                                                                                {productTotal > 0 ? productTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                                                            </td>
                                                                            <td className="border border-gray-300 px-2 py-1 text-left">
                                                                                <div className="flex flex-col">
                                                                                    {product.poRef && <span>{product.poRef}</span>}
                                                                                    {product.poStatus && (
                                                                                        <span className="text-orange-500 text-[10px] leading-tight">{product.poStatus}</span>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </React.Fragment>
                                                        );
                                                    })}
                                                </>
                                            )}

                                            {(() => {
                                                // คำนวณยอดรวมจาก sync-po data (amount/vat แยกกันเพื่อทำแถว +VAT)
                                                let grandTotalMaterialAmount = 0;
                                                let grandTotalMaterialWithVat = 0;
                                                let grandTotalLaborAmount = 0;
                                                let grandTotalLaborWithVat = 0;

                                                syncPoData.forEach((category: SyncPoCategory) => {
                                                    const materialAmount = category.products
                                                        .filter((p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0), 0);
                                                    const materialWithVat = category.products
                                                        .filter((p: SyncPoProduct) => p.partNum !== 9999999 && p.partDescription !== 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0) + (p.vat || 0), 0);

                                                    const laborAmount = category.products
                                                        .filter((p: SyncPoProduct) => p.partNum === 9999999 || p.partDescription === 'ค่าแรง')
                                                        .reduce((s: number, p: SyncPoProduct) => s + (p.amount || 0), 0);
                                                    const laborWithVat = category.products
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
                                                    <tr className="font-semibold bg-gray-100">
                                                        <td colSpan={4} className="border border-gray-300 px-2 py-2">
                                                            <span className="block text-right">รวม</span>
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
                                                        <td className="border border-gray-300 px-2 py-2 text-left"></td>
                                                    </tr>
                                                );
                                            })()}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {isViewMode && (
                            //     <div className="rounded-md border p-4">
                            //     <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                            //         <span>ส่วนที่ 5 : การปฏิบัติงานประจำวัน</span>
                            //     </h2>

                            //     {/* Tab Navigation */}
                            //     <div className="mt-4 border-b border-gray-200">
                            //         <nav className="flex space-x-4" aria-label="Tabs">
                            //             <button
                            //                 type="button"
                            //                 onClick={() => setActiveDailyWorkTab('worker')}
                            //                 className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeDailyWorkTab === 'worker'
                            //                     ? 'border-blue-500 text-blue-600'
                            //                     : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            //                     }`}
                            //             >
                            //                 การปฏิบัติงานของช่าง
                            //             </button>
                            //             <button
                            //                 type="button"
                            //                 onClick={() => setActiveDailyWorkTab('engineer')}
                            //                 className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeDailyWorkTab === 'engineer'
                            //                     ? 'border-blue-500 text-blue-600'
                            //                     : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            //                     }`}
                            //             >
                            //                 วิศวกรตรวจงานผู้รับเหมา
                            //             </button>
                            //             <button
                            //                 type="button"
                            //                 onClick={() => setActiveDailyWorkTab('safety')}
                            //                 className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeDailyWorkTab === 'safety'
                            //                     ? 'border-blue-500 text-blue-600'
                            //                     : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            //                     }`}
                            //             >
                            //                 จป. บันทึกตรวจงาน
                            //             </button>
                            //         </nav>
                            //     </div>

                            //     {/* Tab Content: Worker */}
                            //     {activeDailyWorkTab === 'worker' && (
                            //         <div className="mt-4 mb-4">
                            //             <div className="flex items-center gap-4">
                            //                 <label className="text-sm font-medium">เลือกวันที่:</label>
                            //                 <select
                            //                     value={selectedWorkDateObj ? selectedWorkDateObj.format('YYYY-MM-DD') : ''}
                            //                     onChange={(e) => {
                            //                         const selected = dailyWorkDataOptions.find(opt => opt.value === e.target.value);
                            //                         if (selected) {
                            //                             setSelectedWorkDateObj(selected.dateObj);
                            //                         }
                            //                     }}
                            //                     className="border border-gray-300 rounded px-3 py-2 text-sm hover:border-blue-500 bg-white cursor-pointer"
                            //                 >
                            //                     <option value="">-- เลือกวันที่ --</option>
                            //                     {dailyWorkDataOptions.map((option) => (
                            //                         <option key={option.value} value={option.value}>
                            //                             {option.label}
                            //                         </option>
                            //                     ))}
                            //                 </select>
                            //                 <button
                            //                     type="button"
                            //                     onClick={loadDailyWorkData}
                            //                     className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm"
                            //                 >
                            //                     ดึงข้อมูล
                            //                 </button>

                            //             </div>

                            //             {dailyWorkRecord && dailyWorkData.length > 0 && (
                            //                 <DailyWorkTable
                            //                     dailyWorkData={dailyWorkData}
                            //                     setDailyWorkData={setDailyWorkData}
                            //                     isViewMode={isViewMode}
                            //                     dailyWorkImages={dailyWorkImages}
                            //                     dailyWorkImagesAfter={dailyWorkImagesAfter}
                            //                     openLightbox={openLightbox}
                            //                     workDetail={workDetail}
                            //                     workRecordsList={dailyWorkRecord.workRecordsList}
                            //                     workCategories={workCategories}
                            //                     units={units}
                            //                     weather={weather}
                            //                     preOperationImageArray={dailyWorkRecord.preOperation_image_array}
                            //                 />
                            //             )}
                            //         </div>
                            //     )}

                            //     {/* Tab Content: Engineer */}
                            //     {activeDailyWorkTab === 'engineer' && (
                            //         <div className="mt-4 mb-4">
                            //             <div className="flex items-center gap-4">
                            //                 <label className="text-sm font-medium">เลือกวันที่:</label>
                            //                 <select
                            //                     value={selectedWorkDateObj ? selectedWorkDateObj.format('YYYY-MM-DD') : ''}
                            //                     onChange={(e) => {
                            //                         const selected = engineerDataOptions.find(opt => opt.value === e.target.value);
                            //                         if (selected) {
                            //                             setSelectedWorkDateObj(selected.dateObj);
                            //                         }
                            //                     }}
                            //                     className="border border-gray-300 rounded px-3 py-2 text-sm hover:border-blue-500 bg-white cursor-pointer"
                            //                 >
                            //                     <option value="">-- เลือกวันที่ --</option>
                            //                     {engineerDataOptions.map((option) => (
                            //                         <option key={option.value} value={option.value}>
                            //                             {option.label}
                            //                         </option>
                            //                     ))}
                            //                 </select>
                            //                 <button
                            //                     type="button"
                            //                     onClick={loadDailyWorkData}
                            //                     className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm"
                            //                 >
                            //                     ดึงข้อมูล
                            //                 </button>
                            //             </div>

                            //             {dailyWorkRecord && (
                            //                 <EngineerWorkDetail
                            //                     selectedWorkDateObj={selectedWorkDateObj}
                            //                     setSelectedWorkDateObj={setSelectedWorkDateObj}
                            //                     engineerDataOptions={engineerDataOptions}
                            //                     loadDailyWorkData={loadDailyWorkData}
                            //                     dailyWorkImages={dailyWorkImages}
                            //                     dailyWorkImagesAfter={dailyWorkImagesAfter}
                            //                     openLightbox={openLightbox}
                            //                     workDetail={workDetail}
                            //                     workRecordsList={dailyWorkRecord.workRecordsList}
                            //                     workCategories={workCategories}
                            //                     supplierName={dailyWorkRecord.supplier_name}
                            //                     preOperationImageArray={dailyWorkRecord.preOperation_image_array}
                            //                 />
                            //             )}
                            //         </div>
                            //     )}

                            //     {/* Tab Content: Safety */}
                            //     {activeDailyWorkTab === 'safety' && (
                            //         <div className="mt-4 mb-4">
                            //             <div className="bg-gray-50 p-8 rounded-lg text-center">
                            //                 <p className="text-gray-500">เนื้อหาส่วน &ldquo;จป. บันทึกตรวจงาน&rdquo; จะแสดงที่นี่</p>
                            //             </div>
                            //         </div>
                            //     )}
                            // </div>
                            <DailyWorkSection
                                activeDailyWorkTab={activeDailyWorkTab}
                                onTabChange={setActiveDailyWorkTab}
                                selectedWorkDateObj={selectedWorkDateObj}
                                setSelectedWorkDateObj={setSelectedWorkDateObj}
                                dailyWorkDataOptions={dailyWorkDataOptions}
                                engineerDataOptions={engineerDataOptions}
                                loadDailyWorkData={loadDailyWorkData}
                                dailyWorkRecord={dailyWorkRecord}
                                dailyWorkData={dailyWorkData}
                                setDailyWorkData={setDailyWorkData}
                                isViewMode={isViewMode}
                                dailyWorkImages={dailyWorkImages}
                                dailyWorkImagesAfter={dailyWorkImagesAfter}
                                openLightbox={openLightbox}
                                workDetail={workDetail}
                                workRecordsList={dailyWorkRecord?.workRecordsList || []}
                                workCategories={workCategories}
                                units={units}
                                weather={weather}
                                preOperationImageArray={dailyWorkRecord?.preOperation_image_array}
                                supplierName={dailyWorkRecord?.supplier_name || repairRequestData?.bill_company_name || undefined}
                            />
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

                            <div className="flex justify-end space-x-4 border-t pt-6">
                                <Checkbox
                                    checked={acceptTerms}
                                    onChange={setAcceptTerms}
                                    label="ส่งตรวจสอบ"
                                />
                                <button
                                    type="submit"
                                    className="primary-root ml-4 flex items-center rounded-lg px-6 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
                                >
                                    {isEditMode ? 'บันทึก' : 'บันทึก'}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                                >
                                    ยกเลิก
                                </button>
                            </div>
                        )}
                        {/*  ติดตามสถานะงานซ่อม */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="rounded-md border p-4">
                                <div className="mt-4">
                                    <h3 className="text-md mb-2 font-semibold">
                                        ติดตามสถานะแจ้งซ่อม
                                    </h3>
                                    {(repairRequestData?.serviceReqLog && repairRequestData.serviceReqLog.length > 0) ? (
                                        <ul
                                            aria-label="Activity feed"
                                            className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                                        >
                                            {(repairRequestData?.serviceReqLog && repairRequestData.serviceReqLog.length > 0
                                                ? repairRequestData.serviceReqLog
                                                : []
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
            </div>

            {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                onSave={handleAddNewProject}
            />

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
                            minDate={activeCalendar === 'end' && startDateObj ? startDateObj : undefined}
                        />
                    </div>
                </>,
                document.body
            )}

            {/* Lightbox for Daily Work Images */}
            {isLightboxOpen && typeof document !== 'undefined' && createPortal(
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
                            src={allDailyWorkImages[currentImageIndex]}
                            alt={`รูปภาพงานประจำวัน ${currentImageIndex + 1}`}
                            className="max-w-full max-h-[90vh] object-contain"
                        />
                        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white text-lg bg-black bg-opacity-50 px-4 py-2 rounded">
                            {currentImageIndex + 1} / {allDailyWorkImages.length}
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
            )}

            {/* Lightbox for Attachment Images */}
            {isAttachmentLightboxOpen &&
                attachmentImageFiles.length > 0 &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-black bg-opacity-90">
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
                            <img
                                src={attachmentImageFiles[currentAttachmentIndex]?.linkFile as string}
                                alt={`ไฟล์แนบ ${currentAttachmentIndex + 1}`}
                                className="max-w-full max-h-[90vh] object-contain"
                            />
                            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white text-lg bg-black bg-opacity-50 px-4 py-2 rounded">
                                {currentAttachmentIndex + 1} / {attachmentImageFiles.length}
                            </div>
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
