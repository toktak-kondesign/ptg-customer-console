'use client';
import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Radio from '@/components/form/input/Radio';
import TextArea from '@/components/form/input/TextArea';
import Swal from 'sweetalert2';
import { useAuth } from '@/context/auth/AuthContext';
import callApi, { API_BASE_URL } from '@/services/api';
import Select, { MultiValue } from 'react-select';
import Star from '@/components/ui/badges/StarDisplay';
import { showApiErrorAlert } from '@/utils/errorHandler';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import dayjs from 'dayjs';
import { Image } from 'antd';
import NextImage from 'next/image';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import { formatDateTime, formatDate } from '@/utils/dateUtils';
import ShowImage from '@/app/(admin)/(maintenance-installation)/repair-service-waiting-approve/ShowImage';
import LoadingScreen from '@/components/common/LoadingScreen';

dayjs.extend(customParseFormat);

interface LightboxProps {
    isOpen: boolean;
    imageUrl: string;
    onClose: () => void;
}

const Lightbox = ({ isOpen, imageUrl, onClose }: LightboxProps) => {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div className="relative max-w-4xl max-h-[90vh] overflow-auto">
                <button
                    className="absolute top-2 right-2 bg-white rounded-full p-2 text-black hover:bg-gray-200"
                    onClick={onClose}
                >
                    ✕
                </button>
                <img
                    src={imageUrl}
                    alt="Full size image"
                    className="max-w-full max-h-[90vh] object-contain"
                />
            </div>
        </div>
    );
};


interface EmployeeInfo {
    name: string;
    employeeId: string;
    position: string;
    department: string;
    section: string;
    division: string;
    company: string;
    departmentGroup: string;
}

interface User {
    running_no: number;
    user_id: string;
    prefix_id: string;
    prefix_name: string;
    firstName_th: string;
    lastName_th: string;
    firstName_en: string;
    lastName_en: string;
    fullName_th: string;
    fullName_en: string;
    company_id: string;
    company_code: string;
    company_name: string;
    is_mainCompany: number;
    part_id: string | null;
    part_name: string | null;
    department_id: string | null;
    department_name: string | null;
    subdepartment_id: string | null;
    subdepartment_name: string | null;
    positions: string | null;
    phone: string | null;
    email: string;
    password: string;
    username: string | null;
    group_id: string;
    group_name: string;
    hascode: string | null;
    status: number;
    last_visit_date: string;
    create_date: string | null;
    create_by: string | null;
    createByfullName: string | null;
    update_date: string | null;
    update_by: string | null;
    electronic_signature: string | null;
    action_name: string | null;
    empCode: string;
}

interface Department {
    id: number;
    running_no: number;
    department_id: string;
    part_id: string;
    department_code: string;
    department_name: string;
    status: number;
    create_date: any;
    create_by: any;
    update_date: any;
    update_by: any;
}
interface SubDepartment {
    department_id: string;
    subdepartment_code: string;
    subdepartment_name: string;
    status: number;
    create_date: any;
    create_by: any;
    update_date: any;
    update_by: any;
}
interface Company {
    company_id: string;
    parent_company_id: string;
    company_code: string;
    company_name: string;
    tax_id: string;
    contact_name: string;
    email: string;
    phone: string;
    fax: string;
    address: string;
    province_id: string;
    district_id: string;
    subdistrict_id: string;
    zipcode: string | null;
    status: number;
    is_mainCompany: number;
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

interface Problem {
    id: number;
    running_no: number;
    equipment: EquipmentData | null;
    description: string;
    additionalDetails: string;
    attachments: string[];
}

interface UnderTakerOption {
    value: string;
    label: string;
}
interface Part {
    company_id?: string;
    id?: string;
    part_code: string;
    part_name: string;
    status: number;
}

interface ServiceReqData {
    running_no: number;
    serviceReq_id: string;
    ticket_no: string;
    serviceReq_date: string;
    create_date: string;
    create_by: number;
    create_by_name: string;
    empCode: string;
    positions: string;
    company_id: string;
    part_id: string;
    department_id: string;
    update_date: string;
    update_by: any;
    cancel_date_date: any;
    cancel_date_by: any;
    cancel_reason: string;
    is_assessment: any;
    serviceStatus_id: number;
    repair_type_id: string;
    approve_date: any;
    approve_by: any;
    approve_remark: any;
    approve_external_remark?: string;
    approve_external_remark_md?: string;
    send_back_date: string;
    send_back_by: number;
    send_back_reason: string;
    assessment_remark: string;
    assessment_star: string | number | null;
    serviceReqListData: ServiceReqListData[];
}

interface ServiceReqListData {
    running_no: number;
    serviceReqList_id: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    EquipEmpCode: string;
    empName: string;
    repair_list_id: string;
    problem_detail: string;
    create_date: string;
    create_by: number;
    update_date: string;
    update_by: any;
    repair_type_id: string;
    serviceReq_id: string;
    is_assign: number;
    FileData: any[];
    repair_list: RepairList[];
    latest_mileage: number | null;
    actual_mileage: number | null;
    working_hours: number | null;
}
interface RepairList {
    running_no?: number;
    repair_list_id: string;
    repair_type_id?: string;
    repair_list_name: string;
    image_name?: string[];
    hour?: number;
    minute?: number;
    status?: number;
    create_date?: any;
    create_by?: any;
    update_date?: string;
    update_by?: number;
    is_delete?: number;
    delete_date?: any;
    delete_by?: any;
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
    type_name: string;
    equipInfo: string;
}

export default function UserGroupFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = (params?.id as string) || '';
    const { user } = useAuth();
    const [checked, setChecked] = useState<number>(1);
    const [loading, setLoading] = useState<boolean>(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
    const [submittedStatus, setSubmittedStatus] = useState<number | null>(null);
    const [reason, setReason] = useState<string>(''); // textarea value
    const searchParams = useSearchParams();
    const isEditMode = id !== 'new';
    const isViewMode = searchParams?.get('mode') === 'view';
    const isViewModeType = searchParams?.get('type') === 'external';
    const [assignList, setAssignList] = useState<any>({});
    const assignNoFromQuery = searchParams?.get('no');

    const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
    const [mainData, setMainData] = useState<ServiceReqData>();

    const isMD = user?.positionCode === 'PO-270' ||
        user?.group_name?.toLowerCase().includes('md') ||
        user?.group_name?.includes('ผู้บริหาร') ||
        user?.role?.toLowerCase() === 'md' ||
        (user?.positions || '')?.includes('กรรมการผู้จัดการ');

    const isPtg = user?.is_CompanyByPTG === 'PTG';
    // เช็กจาก poNumber_temp: ถ้ามีค่า = แบบเปิด PO (ผจก.ฝ่ายอนุมัติเป็น 17 ส่งต่อ MD), ถ้าว่าง = แบบไม่เปิด PO (อนุมัติเป็น 8 เลย ไม่ผ่าน MD)
    const hasPoTemp = Boolean(
        String(
            assignList?.poNumber_temp ||
            assignList?.po_number_temp ||
            assignList?.poNumberTemp ||
            assignList?.po_temp ||
            ''
        ).trim()
    );
    const isCurrentMDStage = mainData?.serviceStatus_id === 17;
    const isActionableForGM = mainData?.serviceStatus_id === 16 && (!isMD || user?.is_admin === 1);
    const isActionableForMD = mainData?.serviceStatus_id === 17 && (isMD || user?.is_admin === 1);
    const showApprovalForm = !isSubmitted && (isActionableForGM || isActionableForMD);
    const approveStatusValue = (!isPtg || isCurrentMDStage || !hasPoTemp) ? 8 : 17;

    const pageTitle = isSubmitted
        ? ((submittedStatus === 8 && hasPoTemp) || (isCurrentMDStage && submittedStatus !== 17)
            ? (isPtg ? 'อนุมัติใบแจ้งซ่อมภายนอก (MD)' : 'อนุมัติใบแจ้งซ่อมภายนอก')
            : (isPtg ? 'อนุมัติใบแจ้งซ่อมภายนอก (ผจก.ฝ่าย)' : 'อนุมัติใบแจ้งซ่อมภายนอก'))
        : (isCurrentMDStage || (isMD && mainData?.serviceStatus_id !== 16)
            ? (isPtg ? 'อนุมัติใบแจ้งซ่อมภายนอก (MD)' : 'อนุมัติใบแจ้งซ่อมภายนอก')
            : (isPtg ? 'อนุมัติใบแจ้งซ่อมภายนอก (ผจก.ฝ่าย)' : 'อนุมัติใบแจ้งซ่อมภายนอก'));

    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const [fileError, setFileError] = useState<string>('');
    const [workNotes, setWorkNotes] = useState<
        Array<{
            date: string;
            startHour: string;
            startMinute: string;
            image_name: any[];
            endHour: string;
            endMinute: string;
            duration: string;
            detail: string;
            remark: string;
        }>
    >([]);
    const workNotesEndRef = useRef<HTMLDivElement>(null);

    const [lightbox, setLightbox] = useState<{ isOpen: boolean, imageUrl: string }>({ isOpen: false, imageUrl: "" });
    const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
    const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
    const [currentDate, setCurrentDate] = useState<Date>(new Date());
    const [options, setOptions] = useState<UnderTakerOption[]>([]);
    const [companyData, setCompanyData] = useState<Company>();
    const [partData, setPartData] = useState<Part>();
    const [userData, setUserData] = useState<User>();
    const [departmentData, setDepartmentData] = useState<Department>();
    const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
    const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
    const [selectedProblems, setSelectedProblems] = useState<number[]>([]);
    const [diagnosis, setDiagnosis] = useState('');
    const [repairOrder, setRepairOrder] = useState('');
    const [operationalDetails, setOperationalDetails] = useState('');
    const [now, setNow] = useState(dayjs());
    // const responsibleOptions = assignList?.staff_list?.map((staff: any) => ({
    //   value: staff.user_id,
    //   label: `${staff.firstName_th} ${staff.lastName_th}`,
    // })) || [];
    // const supplierOptions = assignList?.supplier_list?.map((supplier: any) => ({
    //   value: supplier.supplier_id,
    //   label: `${supplier.supplier_name}`,
    // })) || [];
    const [expense, setExpense] = useState<string>('');
    const [poItems, setPoItems] = useState<any[]>([]);
    const [status, setStatus] = useState<string>('8');
    const statusOptions = [
        { value: '8', label: 'ส่งซ่อมภายนอก' },
        { value: '4', label: 'ดำเนินการเสร็จแล้ว' },
    ];
    const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
    const [responsibleOptions, setResponsibleOptions] = useState<UnderTakerOption[]>([]);
    useEffect(() => {
        if (assignList?.staff_list) {
            const options = assignList.staff_list.map((staff: any) => ({
                value: staff.user_id,
                label: `${staff.firstName_th} ${staff.lastName_th}`,
                running_no: staff.running_no,
            }));
            setResponsibleOptions(options);
            setSelectedOptions(options); // ตั้งค่าที่เลือกเริ่มต้น
        } else if (assignList?.supplier_list) {
            const options = assignList.supplier_list.map((supplier: any) => ({
                value: supplier.supplier_id,
                label: `[${supplier?.supplier_code || '—'}] ${supplier?.supplier_name?.trim() || ''}`,
                // label: `${supplier.supplier_name}`,
                running_no: supplier.running_no,
            }));
            setResponsibleOptions(options);
            setSelectedOptions(options);
        }
    }, [assignList]);

    useEffect(() => {
        if (formattedCurrentDate) {
            setCurrentDate(new Date(formattedCurrentDate));
            return;
        }
    }, [formattedCurrentDate]);
    useEffect(() => {
        const interval = setInterval(() => {
            setNow(dayjs());
        }, 60000); // อัปเดตทุก 1 นาที

        return () => clearInterval(interval);
    }, []);
    const calculateElapsedTime = (assignedDate: string): string => {
        const now = dayjs(); // อย่าลืมกำหนด now ด้วย

        // เช็คว่ารูปแบบตรงกับ dd/MM/yyyy HH:mm และเป็น พ.ศ.
        const buddhistDateRegex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
        const match = assignedDate.match(buddhistDateRegex);

        let parsedDate: dayjs.Dayjs;

        if (match) {
            const [, day, month, buddhistYear, hour, minute] = match;
            const gregorianYear = parseInt(buddhistYear, 10) - 543;
            const formatted = `${day}/${month}/${gregorianYear} ${hour}:${minute}`;
            parsedDate = dayjs(formatted, 'DD/MM/YYYY HH:mm');
        } else {
            // ใช้ dayjs ตามปกติถ้าไม่ได้อยู่ในรูปแบบพิเศษ
            parsedDate = dayjs(assignedDate);
        }

        if (!parsedDate.isValid()) return '-';

        const diffInMinutes = now.diff(parsedDate, 'minute');
        const days = Math.floor(diffInMinutes / 1440);
        const hours = Math.floor((diffInMinutes % 1440) / 60);
        const minutes = diffInMinutes % 60;

        return `${days} วัน ${hours} ชม. ${minutes} นาที`;
    };

    const [selectedEquipment, setSelectedEquipment] = useState<string>('');
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);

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
    }, [selectedEquipment]);

    useEffect(() => {
        if (user?.company_id) {
            fetchUserDataInCompanyAndParent(user?.company_id);
        }
    }, [user]);

    useEffect(() => {
        if (isEditMode && assignList?.serviceReqAssign_id) {
            fetchWorkNotes();
        }
        fetchData();
    }, [isEditMode, id, assignList?.serviceReqAssign_id]);

    const fetchData = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const queryParams = new URLSearchParams();
            if (assignNoFromQuery) {
                queryParams.append('ticket_no_assign', assignNoFromQuery);
            }
            if (id && id !== 'new') {
                queryParams.append('serviceReq_id', id);
            }
            const queryString = queryParams.toString() ? `?${queryParams.toString()}` : (assignNoFromQuery ? `?ticket_no_assign=${assignNoFromQuery}` : '');
            const res = await callApi<any>(
                `${API_BASE_URL}/v1/repair-service-assign-records/list${queryString}`,
                'GET',
            );
            const list = res?.data ?? [];
            const matchedRow = assignNoFromQuery
                ? list.find((item: any) => item.ticket_no_assign === assignNoFromQuery)
                : null;
            const response = matchedRow || list[0];
            if (response) {
                setFormattedCurrentDate(response?.create_date);
                const reqDateOnly = response?.serviceReq_date?.split(' ')[0] ?? '';
                setFormattedRequestDate(reqDateOnly);

                handleSelectResult(response?.ticket_no);
                setMainData(response);

                if (response?.create_by) {
                    fetchUserData(response?.create_by);
                }
                if (response?.department_id) {
                    fetchDepartmentData(response?.department_id);
                }
                setAssignList(response ?? {});
                fetchPoItems(response);
            }
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const fetchPoItems = async (itemData: any) => {
        if (!itemData) return;
        if (Array.isArray(itemData.po_items) && itemData.po_items.length > 0) {
            setPoItems(itemData.po_items);
            return;
        }
        // console.log("itemData : ", itemData)
        const targetId = id  //itemData.serviceReq_id || itemData.serviceReqAssign_id || id;
        const targetNo = assignNoFromQuery || itemData.ticket_no_assign || itemData.ticket_no || '';

        // 1) ดึงรายการสินค้าโดยตรงผ่าน API po-items (รัน query JOIN serviceReq_assign, PO_request, PO_requestList)
        try {
            const queryParams = new URLSearchParams();
            if (targetId) queryParams.append('serviceReq_id', targetId);
            if (targetNo) queryParams.append('ticket_no', targetNo);

            const res = await callApi<any>(
                `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/po-items?${queryParams.toString()}`,
                'GET'
            );
            if (res?.status && Array.isArray(res.data) && res.data.length > 0) {
                setPoItems(res.data);
                return;
            }
        } catch (err) {
            console.log('Fetch po-items API error:', err);
        }

        // 2) Fallback: เรียกด้วย poNumber_temp
        const poNum = itemData.poNumber_temp || itemData.poNumber;
        if (poNum) {
            try {
                const poRes = await callApi<any>(
                    `${API_BASE_URL}/v1/po-request/by-po-number-temp?poNumber_temp=${encodeURIComponent(poNum)}`,
                    'GET'
                );
                const items = poRes?.data?.items || poRes?.data?.PO_requestList || [];
                if (Array.isArray(items) && items.length > 0) {
                    setPoItems(items);
                    return;
                }
            } catch (err) {
                console.log('Fetch PO items by poNumber_temp error:', err);
            }
        }
    };

    useEffect(() => {
        if (isEditMode && assignList) {
            const matchedStatus = statusOptions.find((opt) => opt.label === assignList.status);
            setStatus(matchedStatus?.value || '8');
            setOperationalDetails(assignList.solution_detail || '');
            setExpense(assignList.expenses?.toString() || '');
        }
    }, [assignList, isEditMode]);

    const fetchCompanyData = async (company_id: string) => {
        try {
            const responseEditData = await callApi<Company>(
                `${API_BASE_URL}/v1/companys/view/${company_id}`,
                'GET',
            );
            setCompanyData(responseEditData);
        } catch (error) {
            console.error('Error loading user data:', error);
            // router.push('/users');
        }
    };
    const fetchPartData = async (id: string) => {
        try {
            // setLoading(true);
            const responsePartData = await callApi<Part>(`${API_BASE_URL}/v1/parts/view/${id}`, 'GET');
            setPartData(responsePartData);
            if (responsePartData.company_id) {
                fetchCompanyData(responsePartData.company_id);
            }
            // setLoading(false);
        } catch (error) {
            console.error('Error loading user data:', error);
            // router.push('/users');
        }
    };
    const fetchDepartmentData = async (id: string) => {
        try {
            // setLoading(true);
            const responseDepartmentData = await callApi<Department>(
                `${API_BASE_URL}/v1/departments/view/${id}`,
                'GET',
            );
            setDepartmentData(responseDepartmentData);
            if (responseDepartmentData.part_id) {
                fetchPartData(responseDepartmentData.part_id);
            }
            // setLoading(false);
        } catch (error) {
            console.error('Error loading user data:', error);
            // router.push('/users');
        }
    };
    const fetchSubDepartmentData = async (id: string) => {
        try {
            // setLoading(true);
            const responseDepartmentData = await callApi<SubDepartment>(
                `${API_BASE_URL}/v1/subdepartment/view/${id}`,
                'GET',
            );
            setSubDepartmentData(responseDepartmentData);

            // setLoading(false);
        } catch (error) {
            console.error('Error loading user data:', error);
            // router.push('/users');
        }
    };

    const fetchUserData = async (user_id: string) => {
        try {
            const responseEditData = await callApi<User>(
                `${API_BASE_URL}/v1/users/view-by-running-no/${user_id}`,
                'GET',
            );
            setUserData({
                ...responseEditData,
                password: '',
                department_id: responseEditData.department_id ?? '',
                subdepartment_id: responseEditData.subdepartment_id ?? '',
            });
            if (responseEditData.subdepartment_id) {
                fetchSubDepartmentData(responseEditData.subdepartment_id);
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    };

    const fetchUserDataInCompanyAndParent = async (company_id: string) => {
        try {
            const responseData = await callApi<User[]>(
                `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${company_id}`,
                'GET',
            );
            const formattedOptions = responseData.map((item) => ({
                value: item.user_id,
                label: `${item.firstName_th} ${item.lastName_th}`,
            }));

            setOptions(formattedOptions);
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    };

    const fetchWorkNotes = async () => {
        if (!assignList?.serviceReqAssign_id) return;
        setLoading(true);
        try {
            const res = await callApi<any>(
                `${API_BASE_URL}/v1/assign-task/list?page=1&perPage=10&serviceReq_assign=${assignList.serviceReqAssign_id}`,
                'GET',
            );
            setLoading(false);
            const rows = res?.data || [];
            const formatted = rows.map((item: any) => {
                const date = item.working_date
                    ? dayjs(item.working_date).add(543, 'year').format('DD/MM/YYYY')
                    : '';

                const [sh, sm] = item.times_start?.split(':') || ['00', '00'];
                const [eh, em] = item.times_end?.split(':') || ['00', '00'];

                const h = Math.floor(item.total_times);
                const m = Math.round((item.total_times - h) * 100);

                return {
                    date,
                    startHour: sh,
                    startMinute: sm,
                    endHour: eh,
                    endMinute: em,
                    duration: `${h} ชั่วโมง ${m} นาที`,
                    detail: item.descriptions,
                    remark: item.remark,
                    image_name: item.image_name,
                };
            });

            setWorkNotes(formatted);
        } catch (err) {
            console.error('Error fetching work notes:', err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        if (checked === 1) {
            Swal.fire({
                icon: 'warning',
                title: 'ระบุสถานะ',
                text: 'กรุณาระบุสถานะ อนุมัติ หรือ ไม่อนุมัติ',
            });
            return;
        }

        if (checked === 14 && !reason.trim()) {
            Swal.fire({
                icon: 'warning',
                title: 'ระบุเหตุผล',
                text: 'กรุณาระบุเหตุผลที่ไม่อนุมัติ',
            });
            return;
        }

        const isCurrentMD = mainData?.serviceStatus_id === 17;
        const finalStatus = (checked === 17 && (!isPtg || !hasPoTemp)) ? 8 : checked;
        const approveData: any = {
            status_id: finalStatus, // GM เปิด PO: 17, GM ไม่เปิด PO / Non-PTG / MD: 8, ไม่อนุมัติ: 14
            approve_external_remark: reason.trim(), // กรณีไม่อนุมัติ
        };
        if (isCurrentMD) {
            approveData.approve_external_remark_md = reason.trim();
        }

        const targetAssignId = assignList?.serviceReqAssign_id || mainData?.serviceReqAssign_id || id;
        const method = 'POST';
        const url = `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/approve/${targetAssignId}`;

        setIsSubmitting(true);
        Swal.fire({
            title: 'กำลังบันทึกข้อมูล...',
            text: 'กรุณารอสักครู่',
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            },
        });

        try {
            const response = await callApi<any>(url, method, approveData);
            if (response) {
                // อัปเดต state ทันทีเพื่อเปลี่ยนไปหน้า success (ซ่อนฟอร์มทันที)
                setIsSubmitted(true);
                setSubmittedStatus(finalStatus);
                setMainData((prev: any) => ({
                    ...prev,
                    serviceStatus_id: finalStatus,
                    approve_external_remark: reason.trim(),
                    approve_external_remark_md: reason.trim(),
                }));
                setAssignList((prev: any) => ({
                    ...prev,
                    serviceStatus_id: finalStatus,
                    approve_external_remark: reason.trim(),
                    approve_external_remark_md: reason.trim(),
                }));

                const successText = isCurrentMD
                    ? (finalStatus === 8 ? 'MD อนุมัติใบแจ้งซ่อมภายนอกเรียบร้อยแล้ว' : 'MD บันทึกสถานะไม่อนุมัติใบแจ้งซ่อมภายนอกเรียบร้อยแล้ว')
                    : (finalStatus === 17
                        ? 'อนุมัติใบแจ้งซ่อมภายนอกเรียบร้อยแล้ว (ส่งต่อ MD)'
                        : (finalStatus === 8 ? 'อนุมัติใบแจ้งซ่อมภายนอกเรียบร้อยแล้ว' : 'บันทึกสถานะไม่อนุมัติใบแจ้งซ่อมภายนอกเรียบร้อยแล้ว'));

                // ดึงข้อมูลล่าสุดจาก server ในพื้นหลัง
                fetchData(true);

                await Swal.fire({
                    title: 'สำเร็จ!',
                    text: successText,
                    icon: 'success',
                    confirmButtonText: 'ตกลง',
                    confirmButtonColor: '#2563eb',
                    timer: 2000,
                    timerProgressBar: true,
                });

                // พยายามปิดหน้าต่าง (ถ้าเปิดใน LINE LIFF)
                handleCloseWindow();
            }
        } catch (error: any) {
            showApiErrorAlert(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCloseWindow = async () => {
        try {
            // Import and check if we're in Line browser
            const liff = (await import('@line/liff')).default;
            const isInClient = await liff.isInClient();
            if (isInClient) {
                // We're in Line browser, use LIFF API
                liff.closeWindow();
            } else {
                // Regular browser
                window.close();
            }
        } catch (error) {
            console.error('Error closing window:', error instanceof Error ? error.message : 'Unknown error');
            // Fallback to window.close() if error occurs
            window.close();
        }
    };
    // Handle cancel
    const handleCancel = () => {
        handleCloseWindow();
    };

    const handleSelectResult = async (ticket_no: string) => {
        try {
            const data = await callApi<TicketDetails>(
                `${API_BASE_URL}/v1/track-repair-status/view/${ticket_no}`,
                'GET',
            );
            setTicketDetails(data);
        } catch (err: any) {
            showApiErrorAlert(err);
            setTicketDetails(null);
        }
    };

    const canSave = isEditMode
        ? checked !== 1
        : diagnosis.trim() !== '' &&
        repairOrder.trim() !== '' &&
        operationalDetails.trim() !== '' &&
        status;

    const displayPoItems = React.useMemo(() => {
        if (Array.isArray(poItems) && poItems.length > 0) return poItems;
        if (Array.isArray(assignList?.po_items) && assignList.po_items.length > 0) return assignList.po_items;
        if (Array.isArray(assignList?.PO_requestList) && assignList.PO_requestList.length > 0) return assignList.PO_requestList;

        if (assignList?.expenses && Number(assignList.expenses) > 0) {
            const expAmount = Number(assignList.expenses);
            const equipDesc = assignList?.serviceReq_assignList?.[0]?.EquipDescription;
            const vehicleId = assignList?.serviceReq_assignList?.[0]?.xVehicleID_c;
            const equipInfo = [vehicleId, equipDesc].filter(Boolean).join(' | ');

            return [{
                partDescription: equipInfo ? `งานซ่อมภายนอก (${equipInfo})` : `งานซ่อมภายนอก (${assignList?.ticket_no_assign || assignList?.ticket_no || 'ตามใบสั่งจ้าง'})`,
                poQty: 1,
                poUnit: 'งาน',
                poPrice: expAmount,
                poTotal: expAmount,
                poDescription: assignList?.diagnosis || assignList?.carry_out_repairs || assignList?.solution_detail || '',
                remark: '',
            }];
        }
        return [];
    }, [poItems, assignList]);

    const poTotalAmount = React.useMemo(() => {
        if (displayPoItems.length === 0) {
            return Number(assignList?.expenses || 0);
        }
        return displayPoItems.reduce((acc: number, item: any) => {
            const qty = Number(item.poQty ?? item.quantity ?? 1);
            const price = Number(item.poPrice ?? item.pricePerUnit ?? 0);
            const total = item.poTotal !== undefined && item.poTotal !== null
                ? Number(item.poTotal)
                : (item.total !== undefined && item.total !== null ? Number(item.total) : qty * price);
            return acc + (isNaN(total) ? 0 : total);
        }, 0);
    }, [displayPoItems, assignList?.expenses]);

    const formatCurrency = (val: number | string | undefined | null): string => {
        if (val === undefined || val === null || val === '') return '0.00';
        const num = typeof val === 'string' ? parseFloat(val.replace(/,/g, '')) : Number(val);
        if (isNaN(num)) return '0.00';
        return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const renderPoItemsSection = () => (
        <div className="mt-6 rounded-md border p-3 sm:p-4 bg-white shadow-sm dark:bg-gray-800">
            <h2 className="mb-3 text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-100">
                รายการสินค้า / ค่าใช้จ่าย
            </h2>
            <div className="w-full overflow-hidden rounded-xl border border-[#16325B]/20 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-850">
                <div className="w-full">
                    {/* Header: Dark Blue full width */}
                    <div className="flex items-center bg-[#16325B] text-white py-2.5 px-2 sm:px-4 font-semibold text-xs sm:text-sm">
                        <div className="w-7 sm:w-10 text-center flex-none">ลำดับ</div>
                        <div className="flex-1 min-w-0 text-left px-1 sm:px-2">ชื่อสินค้า</div>
                        <div className="w-7 sm:w-12 text-center flex-none whitespace-nowrap">จน.</div>
                        <div className="w-8 sm:w-14 text-center flex-none whitespace-nowrap">น.</div>
                        <div className="w-16 sm:w-24 text-right flex-none whitespace-nowrap">รค./น.</div>
                        <div className="w-16 sm:w-28 text-right flex-none whitespace-nowrap">จน.เงิน</div>
                    </div>

                    {/* Body / Rows */}
                    <div className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
                        {displayPoItems.length > 0 ? (
                            displayPoItems.map((item: any, index: number) => {
                                const itemName = item.partDescription || item.partNum || item.name || 'งานซ่อมภายนอก';
                                const itemPartNum = item.partNum || item.part_number || item.part_num || '';
                                const itemQty = item.poQty ?? item.quantity ?? 1;
                                const itemUnit = item.poUnit || item.uomDesc || item.unit || 'ROL';
                                const itemPrice = item.poPrice ?? item.pricePerUnit ?? 0;
                                const itemTotal = item.poTotal ?? item.total ?? (Number(itemQty) * Number(itemPrice));
                                const itemDesc = item.poDescription || item.remark || item.reason_note || '';

                                return (
                                    <div key={index} className="py-2.5 px-2 sm:px-4 hover:bg-gray-50/60 dark:hover:bg-gray-750 transition text-xs sm:text-sm">
                                        <div className="flex items-start">
                                            <div className="w-7 sm:w-10 text-center flex-none text-gray-700 dark:text-gray-300 pt-0.5">
                                                {index + 1}.
                                            </div>
                                            <div className="flex-1 min-w-0 text-left px-1 sm:px-2 pt-0.5">
                                                <div className="text-[11px] sm:text-xs font-medium text-gray-900 dark:text-gray-100 break-words leading-snug">
                                                    {itemName}
                                                </div>
                                                {itemPartNum && itemPartNum !== itemName && (
                                                    <div className="mt-0.5 text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400">
                                                        <span>รหัสสินค้า :</span>
                                                        <span className="font-mono text-gray-700 dark:text-gray-300 font-medium ml-1">
                                                            {itemPartNum}
                                                        </span>
                                                    </div>
                                                )}
                                                {itemDesc && (
                                                    <div className="mt-0.5 text-[10px] sm:text-[11px] leading-normal">
                                                        <span className="text-gray-500 dark:text-gray-400">คำอธิบาย :</span>
                                                        <span className="text-red-500 font-normal ml-0.5 break-words">
                                                            {itemDesc}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="w-7 sm:w-12 text-center flex-none text-gray-700 dark:text-gray-300 font-mono whitespace-nowrap pt-0.5">
                                                {itemQty}
                                            </div>
                                            <div className="w-8 sm:w-14 text-center flex-none text-gray-700 dark:text-gray-300 whitespace-nowrap truncate pt-0.5">
                                                {itemUnit}
                                            </div>
                                            <div className="w-16 sm:w-24 text-right flex-none text-gray-700 dark:text-gray-300 font-mono whitespace-nowrap pt-0.5 text-[11px] sm:text-sm">
                                                {formatCurrency(itemPrice)}
                                            </div>
                                            <div className="w-16 sm:w-28 text-right flex-none font-medium text-gray-900 dark:text-gray-100 font-mono whitespace-nowrap pt-0.5 text-[11px] sm:text-sm">
                                                {formatCurrency(itemTotal)}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="py-8 text-center text-gray-400 dark:text-gray-500 text-sm">
                                ไม่พบรายการสินค้า / ค่าใช้จ่าย
                            </div>
                        )}
                    </div>

                    {/* Footer: Full-width Dark Blue with "รวม :" right-aligned */}
                    <div className="flex justify-end items-center gap-2 sm:gap-4 bg-[#16325B] text-white py-2.5 px-3 sm:px-4 font-bold text-xs sm:text-base">
                        <span className="text-right whitespace-nowrap">รวม :</span>
                        <span className="w-16 sm:w-28 text-right font-mono text-xs sm:text-lg whitespace-nowrap">
                            {formatCurrency(poTotalAmount)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );

    if (loading) return <LoadingScreen />;

    return (
        <>
            <Lightbox
                isOpen={lightbox.isOpen}
                imageUrl={lightbox.imageUrl}
                onClose={() => setLightbox({ isOpen: false, imageUrl: "" })}
            />
            <div className="flex justify-center items-center mb-3 mt-5">
                <NextImage
                    width={154}
                    height={32}
                    className="dark:hidden"
                    src="/images/logo/logo.svg"
                    alt="Logo"
                    priority
                    style={{ height: 'auto' }}
                />
            </div>
            <h1 className="text-2xl font-bold mb-6 text-center">{pageTitle}</h1>
            {
                (mainData === undefined) ? (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-6 mb-6">
                        <div className="flex flex-col items-center text-center">
                            <div className="rounded-full bg-green-100 p-3 text-red-500 mb-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-red-700 mb-1">&quot;ไม่พบข้อมูลใบแจ้งซ่อม&quot;</h3>
                            <button
                                type="button"
                                onClick={handleCloseWindow}
                                className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                            >
                                ปิดหน้านี้
                            </button>
                        </div>
                    </div>
                ) : (mainData?.serviceStatus_id === 14 || (isSubmitted && submittedStatus === 14)) ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-6 mb-6">
                        <div className="flex flex-col items-center text-center">
                            <div className="rounded-full bg-red-100 p-3 text-red-500 mb-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-red-700 mb-1">ไม่อนุมัติ</h3>
                            <p className="text-gray-600 mb-4">ใบแจ้งซ่อมนี้ไม่ได้รับการอนุมัติ</p>
                            {(mainData?.approve_external_remark_md || mainData?.approve_external_remark || mainData?.approve_remark || reason) && (
                                <blockquote className="text-sm italic text-gray-900 dark:text-white mt-2 mb-4">
                                    <p>&ldquo;{mainData?.approve_external_remark_md || mainData?.approve_external_remark || mainData?.approve_remark || reason}&rdquo;</p>
                                </blockquote>
                            )}
                            <button
                                type="button"
                                onClick={handleCloseWindow}
                                className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                            >
                                ปิดหน้านี้
                            </button>
                        </div>
                    </div>
                ) : (mainData?.serviceStatus_id === 8 || (isSubmitted && submittedStatus === 8)) ? (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-6 mb-6">
                        <div className="flex flex-col items-center text-center">
                            <div className="rounded-full bg-green-100 p-3 text-green-500 mb-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6L9 17l-5-5"></path>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-green-700 mb-1">อนุมัติเรียบร้อยแล้ว</h3>
                            <p className="text-gray-600 mb-4">ใบแจ้งซ่อมนี้ได้รับการอนุมัติส่งซ่อมภายนอกเรียบร้อยแล้ว (โดย MD)</p>
                            <button
                                type="button"
                                onClick={handleCloseWindow}
                                className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                            >
                                ปิดหน้านี้
                            </button>
                        </div>
                    </div>
                ) : ((mainData?.serviceStatus_id === 17 && (!isActionableForMD || isSubmitted)) || (isSubmitted && submittedStatus === 17)) ? (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-6 mb-6">
                        <div className="flex flex-col items-center text-center">
                            <div className="rounded-full bg-blue-100 p-3 text-blue-500 mb-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6L9 17l-5-5"></path>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-blue-700 mb-1">ท่านได้อนุมัติรายการนี้เรียบร้อยแล้ว</h3>
                            <p className="text-gray-600 mb-4">ปัจจุบันใบแจ้งซ่อมอยู่ระหว่างรอ MD พิจารณาอนุมัติ</p>
                            <button
                                type="button"
                                onClick={handleCloseWindow}
                                className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                            >
                                ปิดหน้านี้
                            </button>
                        </div>
                    </div>
                ) : (mainData?.serviceStatus_id === 16 && !isActionableForGM) ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 mb-6">
                        <div className="flex flex-col items-center text-center">
                            <div className="rounded-full bg-amber-100 p-3 text-amber-500 mb-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <line x1="12" y1="8" x2="12" y2="12"></line>
                                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-amber-700 mb-1">อยู่ระหว่างรอ ผจก.ฝ่าย พิจารณาอนุมัติ</h3>
                            <p className="text-gray-600 mb-4">ใบแจ้งซ่อมนี้ต้องผ่านการพิจารณาจากผู้จัดการฝ่ายก่อนส่งต่อให้ MD</p>
                            <button
                                type="button"
                                onClick={handleCloseWindow}
                                className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                            >
                                ปิดหน้านี้
                            </button>
                        </div>
                    </div>
                ) : !showApprovalForm ? (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-6 mb-6">
                        <div className="flex flex-col items-center text-center">
                            <div className="rounded-full bg-green-100 p-3 text-green-500 mb-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6L9 17l-5-5"></path>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-green-700 mb-1">สถานะใบแจ้งซ่อมปัจจุบัน</h3>
                            <p className="text-gray-600 mb-4">ใบแจ้งซ่อมนี้ไม่ได้อยู่ในสถานะรออนุมัติส่งซ่อมภายนอก</p>
                            <button
                                type="button"
                                onClick={handleCloseWindow}
                                className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                            >
                                ปิดหน้านี้
                            </button>
                        </div>
                    </div>
                ) : null
            }

            {showApprovalForm && (
                <div className="p-2 md:p-6">
                    <div className="rounded-lg bg-white p-2 md:p-8 shadow dark:bg-gray-800">
                        <form onSubmit={handleSubmit}>
                            <div className="space-y-6">
                                {/* <div className="w-full max-w-2xl"> */}
                                <div className="rounded-md border p-4">
                                    <div className="grid grid-cols-1 gap-1 md:gap-4 md:grid-cols-2">
                                        <div className="mb-0">
                                            <label className="block text-sm font-medium">
                                                <h6 className="text-md mb-2 font-semibold">เลขที่เอกสาร : <span className="text-[#fa8c2a]">{mainData?.ticket_no ?? ""}</span></h6>
                                            </label>
                                        </div>
                                        <div className="mb-0">
                                            <label className="block text-sm font-medium">
                                                <span className="text-[#8E8E8EFF]">วันที่แจ้งซ่อม : </span>{formatDateTime(formattedCurrentDate)}
                                            </label>
                                        </div>
                                        <div className="mb-1">
                                            <label className="block text-sm font-medium">
                                                <span className="text-[#8E8E8EFF]">ชื่อผู้แจ้งซ่อม : </span>{mainData?.create_by_name ?? ""} [{mainData?.empCode ?? ""}]
                                            </label>
                                        </div>
                                        <div className="mb-1">
                                            <label className="block text-sm font-medium">
                                                <span className="text-[#8E8E8EFF]">อนุมัติใบแจ้งซ่อมโดย : </span>{user?.user_name ?? ""}
                                            </label>
                                        </div>
                                        <div className="mb-2">
                                            <label className="block text-sm font-medium text-[#399CFFFF]">
                                                วันที่ต้องการเข้ารับบริการ :
                                            </label>
                                            <input
                                                type="text"
                                                defaultValue={formatDateTime(formattedRequestDate)}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                disabled={isViewMode}
                                                readOnly
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* ข้อมูลผู้แจ้งซ่อม */}
                                {/* <div className="rounded-md border p-4">
                                <h2 className="mb-4 text-lg font-semibold">ข้อมูลผู้แจ้งซ่อม</h2>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="mb-2">
                                        <label className="mb-1 block text-sm font-medium">ชื่อผู้แจ้งซ่อม:</label>
                                        <input
                                            type="text"
                                            value={userData?.fullName_th || ''}
                                            disabled
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="mb-2 flex gap-4 grid-cols-2">
                                        <div>
                                            <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                                            <input
                                                type="text"
                                                value={userData?.empCode || ''}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                                            <input
                                                type="text"
                                                value={userData?.positions || ''}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                            />
                                        </div>
                                    </div>
                                    <div className="mb-2">
                                        <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                                        <input
                                            type="text"
                                            value={userData?.company_name || ''}
                                            disabled
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="mb-2">
                                        <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                                        <input
                                            type="text"
                                            value={userData?.part_name || ''}
                                            disabled
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="mb-2">
                                        <label className="mb-1 block text-sm font-medium">แผนก:</label>
                                        <input
                                            type="text"
                                            value={userData?.department_name || ''}
                                            disabled
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="mb-2">
                                        <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                                        <input
                                            type="text"
                                            value={userData?.subdepartment_name || ''}
                                            disabled
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </div>
                            </div> */}

                                <div className="rounded-md border p-4">
                                    <h2 className="mb-0 md:mb-4 text-lg font-semibold">รายการที่ขอรับบริการ</h2>
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                                        <div className="mt-4">
                                            <div className="overflow-x-auto">
                                                {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
                                                <div className="space-y-4">
                                                    {assignList?.serviceReq_assignList?.length > 0 ? (
                                                        assignList.serviceReq_assignList.map((problem: any, index: number) => (
                                                            <div key={problem.serviceReq_assignList_id || `assign-${index}`} className="bg-white rounded-lg shadow p-4 border border-gray-200">
                                                                <div className="flex justify-between items-center mb-2">
                                                                    <span className="bg-gray-100 text-gray-700 text-sm font-medium px-2 py-1 rounded-full">
                                                                        ลำดับที่ {index + 1}
                                                                    </span>
                                                                </div>

                                                                <div className="space-y-3">
                                                                    {/* ข้อมูลทะเบียนและอุปกรณ์ */}
                                                                    <div className="bg-gray-50 p-3 rounded">
                                                                        <h3 className="font-semibold text-gray-800 mb-2 text-sm">ข้อมูลยานพาหนะ/อุปกรณ์</h3>
                                                                        <div className="text-sm space-y-1">
                                                                            <p>
                                                                                <strong className="text-gray-600">ทะเบียน:</strong> {problem?.xVehicleID_c || '-'}
                                                                            </p>
                                                                            <p>
                                                                                <strong className="text-gray-600">อุปกรณ์:</strong> {problem?.EquipDescription || '-'}
                                                                            </p>
                                                                            {problem?.latest_mileage !== null &&
                                                                                problem.latest_mileage !== '' &&
                                                                                problem.latest_mileage !== undefined &&
                                                                                problem.latest_mileage !== 0 &&
                                                                                problem.latest_mileage !== '0' && (
                                                                                    <p>
                                                                                        <strong className="text-gray-600">เลขไมล์ก่อนหน้า:</strong> {problem.latest_mileage}
                                                                                    </p>
                                                                                )}
                                                                            {problem?.actual_mileage !== null &&
                                                                                problem.actual_mileage !== '' &&
                                                                                problem.actual_mileage !== undefined &&
                                                                                problem.actual_mileage !== 0 &&
                                                                                problem.actual_mileage !== '0' && (
                                                                                    <p>
                                                                                        <strong className="text-gray-600">เลขไมล์ปัจจุบัน:</strong> {problem.actual_mileage}
                                                                                    </p>
                                                                                )}
                                                                            {problem?.working_hours !== null &&
                                                                                problem.working_hours !== '' &&
                                                                                problem.working_hours !== undefined &&
                                                                                problem.working_hours !== 0 &&
                                                                                problem.working_hours !== '0' && (
                                                                                    <p>
                                                                                        <strong className="text-gray-600">ชั่วโมงการทำงาน:</strong> {problem.working_hours}
                                                                                    </p>
                                                                                )}
                                                                            <p>
                                                                                <strong className="text-gray-600">ผู้รับผิดชอบ:</strong> {problem?.empName ?? '-'}
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    {/* รายละเอียดของปัญหา */}
                                                                    <div className="bg-gray-50 p-3 rounded">
                                                                        <h3 className="font-semibold text-gray-800 mb-2 text-sm">รายละเอียดของปัญหาที่แจ้งซ่อม</h3>
                                                                        <div className="text-sm">
                                                                            {Array.isArray(problem.repair_list) &&
                                                                                problem.repair_list.length > 0 && (
                                                                                    <ul className="list-disc pl-5 mt-1 text-sm text-gray-700 mb-2">
                                                                                        {problem.repair_list.map((item: any, idx: number) => (
                                                                                            <li key={idx}>{item.repair_list_name}</li>
                                                                                        ))}
                                                                                    </ul>
                                                                                )}
                                                                            <p>
                                                                                <strong className="text-gray-600">รายละเอียดเพิ่มเติม:</strong> {problem.problem_detail ?? '-'}
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    {/* เอกสารแนบ */}
                                                                    {problem.FileData && problem.FileData.length > 0 && (
                                                                        <div>
                                                                            <h4 className="font-medium text-sm mb-2">เอกสารแนบ</h4>
                                                                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                                                                {problem.FileData.map((att: any, idx: number) => {
                                                                                    // Check if file is an image
                                                                                    const isImage = att.file_type?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/i);

                                                                                    return (
                                                                                        <div key={idx} className="flex flex-col items-center">
                                                                                            {isImage ? (
                                                                                                // For images
                                                                                                <>
                                                                                                    <div
                                                                                                        className="cursor-pointer w-full h-24 relative overflow-hidden rounded border border-gray-200"
                                                                                                        onClick={() => setLightbox({ isOpen: true, imageUrl: att.linkFile })}
                                                                                                    >
                                                                                                        <img
                                                                                                            src={att.linkFile}
                                                                                                            alt={att.file_name}
                                                                                                            className="w-full h-full object-cover"
                                                                                                        />
                                                                                                    </div>
                                                                                                    <span className="text-xs mt-1 text-center line-clamp-1 w-full">
                                                                                                        {att.file_name}
                                                                                                    </span>
                                                                                                </>
                                                                                            ) : (
                                                                                                // For documents
                                                                                                <>
                                                                                                    <a
                                                                                                        href={att.linkFile}
                                                                                                        target="_blank"
                                                                                                        rel="noopener noreferrer"
                                                                                                        className="w-full flex flex-col items-center"
                                                                                                    >
                                                                                                        <div className="w-full h-20 relative overflow-hidden rounded border border-gray-200 flex items-center justify-center bg-gray-50">
                                                                                                            <img
                                                                                                                src="/images/filesAttach.jpg"
                                                                                                                alt="Document"
                                                                                                                className="w-10 h-10 object-contain"
                                                                                                            />
                                                                                                        </div>
                                                                                                        <span className="text-xs mt-1 text-center line-clamp-1 w-full text-blue-600">
                                                                                                            {att.file_name}
                                                                                                        </span>
                                                                                                    </a>
                                                                                                </>
                                                                                            )}
                                                                                        </div>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="bg-white rounded-lg shadow p-4 border border-gray-200 text-center text-gray-500">
                                                            ไม่พบข้อมูล
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {!isViewMode && (
                                    <>
                                        <div className="mt-6 rounded-md border p-4">
                                            <h2 className="mb-4 text-lg font-semibold">ข้อมูลการดำเนินงาน</h2>
                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                {/* บริษัท/ร้านซ่อม (แสดงรายละเอียดห้ามแก้) */}
                                                <div className="mb-2 md:col-span-2">
                                                    <label className="mb-1 block text-sm font-medium">บริษัท/ร้านซ่อม:</label>
                                                    {/* <input
                      type="text"
                      value="บริษัท แสงชัยเซอร์วิส จำกัด"
                      disabled
                      className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-gray-700 text-sm"
                    /> */}
                                                    <Select
                                                        options={responsibleOptions}
                                                        value={selectedOptions}
                                                        isDisabled
                                                        classNamePrefix="select"
                                                        placeholder="ไม่พบข้อมูล"
                                                    />
                                                </div>

                                                {/* การวินิจฉัย */}
                                                <div className="mb-2 md:col-span-2">
                                                    <label className="mb-1 block text-sm font-medium">
                                                        การวินิจฉัย <span className="text-red-500">*</span>
                                                    </label>
                                                    {/* <textarea
                      rows={4}
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="กรอกรายละเอียด..."
                      required
                    /> */}
                                                    <textarea
                                                        rows={4}
                                                        value={assignList?.diagnosis}
                                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                        placeholder={assignList.diagnosis ? assignList.diagnosis : 'ไม่พบข้อมูล'}
                                                        disabled
                                                        required
                                                    />
                                                    {/* <div className="min-h-28 bg-gray-50 px-3 py-2 text-gray-500 text-sm">
                    sample data mockup (ไม่พบข้อมูล)
                  </div> */}
                                                </div>

                                                {/* คำสั่งให้ดำเนินการซ่อม */}
                                                <div className="mb-2 md:col-span-2">
                                                    <label className="mb-1 block text-sm font-medium">
                                                        คำสั่งให้ดำเนินการซ่อม <span className="text-red-500">*</span>
                                                    </label>
                                                    <textarea
                                                        rows={4}
                                                        value={assignList?.carry_out_repairs}
                                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                        placeholder={
                                                            assignList?.carry_out_repairs
                                                                ? assignList?.carry_out_repairs
                                                                : 'ไม่พบข้อมูล'
                                                        }
                                                        disabled
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* รายการสินค้า / ค่าใช้จ่ายสำหรับเปิด PO (บน สถานะ) */}
                                        {renderPoItemsSection()}

                                        <div className="rounded-md mt-5 border p-4">
                                            <h2 className="mb-4 text-lg font-semibold">สถานะ</h2>
                                            <div className="mb-2 flex items-center space-x-4">
                                                <Radio
                                                    label="รออนุมัติ"
                                                    value="1"
                                                    id="1"
                                                    name="1"
                                                    checked={checked === 1}
                                                    onChange={() => setChecked(1)}
                                                />
                                                <Radio
                                                    label="อนุมัติ"
                                                    value="2"
                                                    id="2"
                                                    name="2"
                                                    checked={checked === approveStatusValue}
                                                    onChange={() => setChecked(approveStatusValue)}
                                                />
                                                <Radio
                                                    label="ไม่อนุมัติ"
                                                    value="10"
                                                    id="10"
                                                    name="10"
                                                    checked={checked === 14}
                                                    onChange={() => setChecked(14)}
                                                />
                                            </div>
                                            {/* <label className="mb-4 text-lg font-semibold"></label> */}

                                            <TextArea
                                                className="mt-2 w-full px-3 py-2"
                                                placeholder="ระบุเหตุผล"
                                                rows={4}
                                                value={reason}
                                                onChange={(value) => setReason(value)}
                                            />
                                        </div>
                                    </>
                                )}
                                {isViewMode && (
                                    <>
                                        {isViewModeType ? (
                                            <>
                                                <div className="mt-6 rounded-md border p-4">
                                                    <h2 className="mb-4 text-lg font-semibold">ข้อมูลการดำเนินงาน</h2>
                                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                        {/* บริษัท/ร้านซ่อม (แสดงรายละเอียดห้ามแก้) */}
                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">บริษัท/ร้านซ่อม:</label>

                                                            <Select
                                                                options={responsibleOptions}
                                                                value={selectedOptions}
                                                                isDisabled
                                                                classNamePrefix="select"
                                                                placeholder="ไม่พบข้อมูล"
                                                            />
                                                        </div>

                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">
                                                                การวินิจฉัย <span className="text-red-500">*</span>
                                                            </label>
                                                            <textarea
                                                                rows={4}
                                                                value={assignList?.diagnosis}
                                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                                placeholder={
                                                                    assignList.diagnosis ? assignList.diagnosis : 'ไม่พบข้อมูล'
                                                                }
                                                                disabled
                                                                required
                                                            />
                                                        </div>

                                                        {/* คำสั่งให้ดำเนินการซ่อม */}
                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">
                                                                คำสั่งให้ดำเนินการซ่อม <span className="text-red-500">*</span>
                                                            </label>
                                                            <textarea
                                                                rows={4}
                                                                value={assignList?.carry_out_repairs}
                                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                                placeholder={
                                                                    assignList?.carry_out_repairs
                                                                        ? assignList?.carry_out_repairs
                                                                        : 'ไม่พบข้อมูล'
                                                                }
                                                                disabled
                                                                required
                                                            />
                                                        </div>

                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">
                                                                รายละเอียดการดำเนินงาน <span className="text-red-500">*</span>
                                                            </label>
                                                            <textarea
                                                                rows={4}
                                                                value={operationalDetails}
                                                                onChange={(e) => setOperationalDetails(e.target.value)}
                                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                                placeholder="กรอกรายละเอียด..."
                                                                disabled
                                                                required
                                                            />
                                                        </div>

                                                        {/* <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      รายละเอียดการดำเนินงาน <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      value={operationalDetails}
                      onChange={(e) => setOperationalDetails(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="กรอกรายละเอียด..."
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">ค่าใช้จ่าย (บาท):</label>
                    <input
                      type="number"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="0"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      สถานะ <span className="text-red-500">*</span>
                    </label>
                    <select className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" required>
                      <option value="ส่งซ่อมภายนอก">ส่งซ่อมภายนอก</option>
                    </select>
                  </div> */}
                                                    </div>
                                                </div>
                                                {/* <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
                <div className="mt-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      onChange={handleFileUpload}
                      className="w-full rounded-md border p-2 text-sm"
                      placeholder="เลือกไฟล์"
                    />
                  </div>
                  <p className="mt-1 text-xs text-red-500">
                    ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG ขนาดไม่เกิน 25MB
                  </p>
                  <ul className="mt-5">
                    <ul className="mt-2 space-y-2">
                      {attachedFiles.map((file, index) => (
                        <li key={index} className="justify-left flex items-center rounded-lg p-1">
                          <span className="truncate py-1 text-sm font-medium text-gray-700">
                            {++index}. {file.name} &nbsp;&nbsp;
                          </span>

                          <div className={`flex justify-center gap-2`}>
                            <Tooltip content="ลบ">
                              <button
                                onClick={() => removeFile(index)}
                                className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  strokeWidth={1.5}
                                  stroke="currentColor"
                                  className="h-5 w-5"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                  />
                                </svg>
                              </button>
                            </Tooltip>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </ul>
                </div>
              </div> */}
                                            </>
                                        ) : (
                                            <>
                                                <div className="mt-6 rounded-md border p-4">
                                                    <h2 className="mb-4 text-lg font-semibold">ผู้รับผิดชอบ</h2>
                                                    <div className="mt-4">
                                                        <div className="mb-2">
                                                            <label className="mb-1 block text-sm font-medium">ผู้รับผิดชอบ:</label>
                                                            <Select
                                                                isMulti
                                                                options={responsibleOptions}
                                                                value={selectedOptions}
                                                                isDisabled
                                                                classNamePrefix="select"
                                                                placeholder="ไม่มีผู้รับผิดชอบ"
                                                                className="basic-multi-select"
                                                                noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                                                            />
                                                        </div>
                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">
                                                                การวินิจฉัย <span className="text-red-500">*</span>
                                                            </label>
                                                            <textarea
                                                                rows={4}
                                                                value={assignList?.diagnosis}
                                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                                placeholder={
                                                                    assignList?.diagnosis ? assignList?.diagnosis : 'ไม่พบข้อมูล'
                                                                }
                                                                disabled
                                                                required
                                                            />
                                                        </div>

                                                        {/* คำสั่งให้ดำเนินการซ่อม */}
                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">
                                                                คำสั่งให้ดำเนินการซ่อม <span className="text-red-500">*</span>
                                                            </label>
                                                            <textarea
                                                                rows={4}
                                                                value={assignList?.carry_out_repairs}
                                                                // onChange={(e) => setRepairOrder(e.target.value)}
                                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                                                placeholder={
                                                                    assignList?.carry_out_repairs
                                                                        ? assignList?.carry_out_repairs
                                                                        : 'ไม่พบข้อมูล'
                                                                }
                                                                disabled
                                                                required
                                                            />
                                                        </div>
                                                        <div className="mb-2 md:col-span-2">
                                                            <label className="mb-1 block text-sm font-medium">รูปภาพ :</label>
                                                            <div className="mt-4 flex flex-wrap gap-4">
                                                                {assignList?.image_name?.length > 0 ? (
                                                                    <Image.PreviewGroup>
                                                                        {assignList?.image_name?.map((image: any, idx: number) => (
                                                                            <ShowImage
                                                                                image={image}
                                                                                key={idx}
                                                                                isView={true}
                                                                                isDelete={true}
                                                                                serviceReqAssign_id={assignList?.serviceReqAssign_id}
                                                                            />
                                                                        ))}
                                                                    </Image.PreviewGroup>
                                                                ) : (
                                                                    <p>ไม่พบข้อมูลรูปภาพ</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>

                            {isViewMode && (
                                <>
                                    {renderPoItemsSection()}
                                    {isViewModeType ? (
                                        <div className="mt-4">
                                            <div className="w-full">
                                                <p>
                                                    วันที่เริ่ม :{' '}
                                                    {assignList?.assigned_date ? `${assignList.assigned_date} น.` : '-'}
                                                </p>
                                                {/* <p>เสร็จสิ้นภายในวันที่ : {assignList?.estimate_date ? `${assignList.estimate_date} น.` : '-'}</p> */}
                                                <p>
                                                    วันที่คาดการณ์ว่าจะเสร็จ&nbsp;:{' '}
                                                    {assignList?.estimate_date ? `${assignList.estimate_date} น.` : '-'}
                                                </p>
                                                {assignList?.reqClose_date && (
                                                    <p>
                                                        วัน/เวลา ขอปิดงาน&nbsp;:
                                                        {assignList?.reqClose_date ? `${assignList.reqClose_date} น.` : '-'}
                                                    </p>
                                                )}
                                                <p>
                                                    ระยะเวลาซ่อม :{' '}
                                                    {assignList?.assigned_date
                                                        ? (() => {
                                                            const { label, isOverdue } =
                                                                calculateElapsedTimeWithOverdue(assignList);
                                                            return (
                                                                <span style={{ color: '#0070f3' }}>
                                                                    {label}
                                                                    {isOverdue && (
                                                                        <span style={{ color: 'red', marginLeft: 4 }}>⏰</span>
                                                                    )}
                                                                </span>
                                                            );
                                                        })()
                                                        : '-'}
                                                </p>{' '}
                                                <p>สถานะ : {assignList?.status ? `${assignList.status}` : '-'}</p>
                                                <p>
                                                    ค่าใช้จ่าย (บาท) : {assignList?.expenses ? `${assignList.expenses}` : '-'}
                                                </p>
                                                <p className="mb-2">
                                                    เอกสารแนบ&nbsp;:
                                                    {assignList?.file_name ? (
                                                        <a
                                                            href={assignList.file_path} // ลิงก์ไปยังไฟล์
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="ml-1 text-blue-600 underline hover:text-blue-800"
                                                        >
                                                            {assignList.file_name}
                                                        </a>
                                                    ) : (
                                                        ' -'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mt-4">
                                            <div className="w-full">
                                                <p>
                                                    วันที่เริ่ม :{' '}
                                                    {assignList?.assigned_date ? `${assignList.assigned_date} น.` : '-'}
                                                </p>
                                                {/* <p>เสร็จสิ้นภายในวันที่ : {assignList?.estimate_date ? `${assignList.estimate_date} น.` : '-'}</p> */}
                                                <p>
                                                    วันที่คาดการณ์ว่าจะเสร็จ&nbsp;:{' '}
                                                    {assignList?.estimate_date ? `${assignList.estimate_date} น.` : '-'}
                                                </p>
                                                {assignList?.reqClose_date && (
                                                    <p>
                                                        วัน/เวลา ขอปิดงาน&nbsp;:
                                                        {assignList?.reqClose_date ? `${assignList.reqClose_date} น.` : '-'}
                                                    </p>
                                                )}
                                                <p>
                                                    ระยะเวลาซ่อม :{' '}
                                                    {assignList?.assigned_date
                                                        ? (() => {
                                                            const { label, isOverdue } =
                                                                calculateElapsedTimeWithOverdue(assignList);
                                                            return (
                                                                <span style={{ color: '#0070f3' }}>
                                                                    {label}
                                                                    {isOverdue && (
                                                                        <span style={{ color: 'red', marginLeft: 4 }}>⏰</span>
                                                                    )}
                                                                </span>
                                                            );
                                                        })()
                                                        : '-'}
                                                </p>
                                                <p>สถานะ : {assignList?.status ? `${assignList.status}` : '-'}</p>
                                            </div>
                                        </div>
                                    )}
                                    {workNotes.length > 0 && (
                                        <div className="mt-6 rounded-md border p-4">
                                            <h3 className="mb-4 text-lg font-semibold">บันทึกการปฏิบัติงาน</h3>
                                            <div className="w-full text-sm border rounded overflow-hidden">
                                                {/* หัวตาราง */}
                                                <div className="flex bg-gray-100 font-medium border-b">
                                                    <div className="w-28 flex-none p-2 border-r text-center">วันที่</div>
                                                    <div className="w-20 flex-none p-2 border-r text-center">เวลาเริ่ม</div>
                                                    <div className="w-20 flex-none p-2 border-r text-center">เวลาสิ้นสุด</div>
                                                    <div className="w-30 flex-none p-2 border-r text-center">รวมเวลา</div>
                                                    <div className="flex-1 p-2 border-r text-center">รายละเอียด</div>
                                                    <div className="w-40 flex-none p-2 text-center">หมายเหตุ</div>
                                                </div>

                                                {/* แถวข้อมูล */}
                                                {workNotes.map((item, idx) => (
                                                    <div className="flex border-b last:border-b-0" key={idx}>
                                                        <div className="w-28 p-2 border-r text-center">{item.date}</div>
                                                        <div className="w-20 p-2 border-r text-center">
                                                            {item.startHour}:{item.startMinute}
                                                        </div>
                                                        <div className="w-20 p-2 border-r text-center">
                                                            {item.endHour}:{item.endMinute}
                                                        </div>
                                                        <div className="w-30 p-2 border-r text-center">{item.duration}</div>
                                                        <div className="flex-1 p-2 border-r break-words whitespace-pre-line">
                                                            {item.detail}
                                                            {item?.image_name?.length > 0 && (
                                                                <div className="flex flex-wrap gap-2" style={{ height: '50px' }}>
                                                                    <Image.PreviewGroup>
                                                                        {item?.image_name.map((image: any, idx: number) => (
                                                                            <ShowImage
                                                                                image={image}
                                                                                key={idx}
                                                                                isView={true}
                                                                                isDelete={false}
                                                                                style={{ height: '50px', width: '50px' }}
                                                                            />
                                                                        ))}
                                                                    </Image.PreviewGroup>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="w-40 p-2 break-words whitespace-pre-line">
                                                            {item.remark}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div ref={workNotesEndRef}></div>
                                        </div>
                                    )}
                                    <div className="mt-6 mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="rounded-md border p-4">
                                            <div className="mt-4">
                                                <h3 className="text-md mb-2 font-semibold">ติดตามสถานะแจ้งซ่อม</h3>
                                                {ticketDetails?.reqLog && ticketDetails.reqLog.length > 0 ? (
                                                    <ul
                                                        aria-label="Activity feed"
                                                        className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                                                    >
                                                        {ticketDetails.reqLog.map((log) => (
                                                            <li key={log.serviceReqLog_id} className="relative pl-8">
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
                                                                            {new Date(log.log_date).toLocaleDateString('th-TH', {
                                                                                year: 'numeric',
                                                                                month: '2-digit',
                                                                                day: '2-digit',
                                                                                hour: '2-digit',
                                                                                minute: '2-digit',
                                                                            })}
                                                                        </span>
                                                                    </h4>
                                                                    {log.log_by_name && (
                                                                        <p className="text-sm text-slate-500">โดย: {log.log_by_name}</p>
                                                                    )}
                                                                    {log.log_description && (
                                                                        <p className="text-sm mt-1 text-slate-600 break-words whitespace-pre-line">
                                                                            {log.log_description}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <div className="py-12 text-center text-gray-500">ไม่พบข้อมูลการดำเนินการ</div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="rounded-md border p-4">
                                            <div className="mt-4">
                                                <h3 className="text-md mb-2 font-semibold">การประเมินความพึงพอใจ</h3>
                                                <Star rating={mainData?.assessment_star ?? 0} />
                                                <p>ความเห็นของผู้รับบริการ : {mainData?.assessment_remark ?? '-'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}

                            {!isViewMode ? (
                                <div className="flex justify-end space-x-4 border-t pt-6">

                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        className="flex items-center w-1/3 rounded-lg border border-gray-300 bg-gray-600 px-3 py-3 text-sm font-medium text-white justify-center transition hover:bg-gray-500"
                                    >

                                        <img
                                            src="/images/cancel.svg"
                                            width={24}
                                            height={24}
                                            alt="Cancel"
                                            className="mr-2"
                                        />

                                        ยกเลิก
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={!canSave || isSubmitting}
                                        className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition focus:ring-4 focus:outline-none
                  ${canSave && !isSubmitting
                                                ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-300'
                                                : 'bg-gray-400 cursor-not-allowed'
                                            }
                `}
                                    >
                                        <img
                                            src="/images/approved.svg"
                                            width={24}
                                            height={24}
                                            alt="Approved"
                                            className="mr-2"
                                        />
                                        {isSubmitting ? 'กำลังบันทึก...' : (isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก')}
                                    </button>

                                </div>
                            ) : (
                                <div className="flex justify-end space-x-4 border-t pt-6">
                                    {/* <button
                type="button"
                onClick={() => router.back()}
                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
              >
                ย้อนกลับ
              </button> */}
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            )}

            {!showApprovalForm && mainData && (
                <div className="p-2 md:p-6">
                    <div className="rounded-lg bg-white p-4 md:p-8 shadow dark:bg-gray-800">
                        {/* Summary Header */}
                        <div className="rounded-md border p-4 bg-gray-50/50 dark:bg-gray-750">
                            <div className="grid grid-cols-1 gap-2 md:gap-4 md:grid-cols-2">
                                <div>
                                    <span className="text-sm font-semibold text-gray-500">เลขที่เอกสาร : </span>
                                    <span className="text-sm font-bold text-[#fa8c2a]">{mainData?.ticket_no ?? assignList?.ticket_no_assign ?? ""}</span>
                                </div>
                                <div>
                                    <span className="text-sm font-semibold text-gray-500">วันที่แจ้งซ่อม : </span>
                                    <span className="text-sm text-gray-800 dark:text-gray-200">{formatDateTime(formattedCurrentDate)}</span>
                                </div>
                                <div>
                                    <span className="text-sm font-semibold text-gray-500">ผู้แจ้งซ่อม : </span>
                                    <span className="text-sm text-gray-800 dark:text-gray-200">{mainData?.create_by_name ?? ""} [{mainData?.empCode ?? ""}]</span>
                                </div>
                                <div>
                                    <span className="text-sm font-semibold text-gray-500">สถานะปัจจุบัน : </span>
                                    <span className="text-sm font-semibold text-blue-600">
                                        {mainData?.serviceStatus_id === 8 ? 'อนุมัติเรียบร้อยแล้ว (โดย MD)' :
                                         mainData?.serviceStatus_id === 17 ? 'ผจก.ฝ่ายอนุมัติแล้ว (รอ MD)' :
                                         mainData?.serviceStatus_id === 14 ? 'ไม่อนุมัติ' :
                                         (assignList?.status || 'อยู่ระหว่างดำเนินการ')}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* รายการสินค้า / ค่าใช้จ่าย */}
                        {renderPoItemsSection()}
                    </div>
                </div>
            )}
        </>
    );
}
