'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { MultiValue, SingleValue } from 'react-select';
import { AsyncPaginate, type LoadOptions } from 'react-select-async-paginate';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2';
// import Select2 AS Select2Api from '@/components/ui/select/Select2Api';
import Select2Api from '@/components/ui/select/Select2Api';
import ProjectModal from '@/components/ui/modal/ProjectModal';
import Star from '@/components/ui/badges/StarDisplay';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import { TimePicker, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import { useAuth } from '@/context/auth/AuthContext';
import Checkbox from '@/components/form/input/Checkbox';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import callApi, { API_BASE_URL, API_APPROVE_APIX_URL } from '@/services/api';
import { formatThaiDateWithAbbreviation, formatThaiDateWithFullMonth } from '@/utils/dateTimeFormatUtils';
import { getServiceStatusByRunningNo, REPAIR_TYPE_PJ, getRepairTypeById } from '@/components/pj/constant';
import { encrypt } from '@/lib/encryption';
import AttachedFileGrid from '@/components/files/AttachedFileGrid';
import PaymentInstallmentSection, {
  type PaymentTermsMap,
} from '@/components/construction/PaymentInstallmentSection';

// Dynamic import react-select with SSR disabled to fix hydration mismatch
const Select = dynamic(() => import('react-select'), {
  ssr: false,
  loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});
const AsyncSelect = dynamic(() => import('react-select/async'), {
  ssr: false,
  loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

// API Base URL for approvalapiex
const APPROVAL_API_BASE_URL = API_APPROVE_APIX_URL;

// ตัวเลือกเวลา (ชั่วโมง:นาที) สำหรับ เวลาเริ่ม / สิ้นสุด ของประมาณการระยะเวลาทำงาน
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

interface EmployeeInfo {
  name: string;
  create_by_name: string;
  employeeId: string;
  position: string;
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
  positions?: string | null;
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

// ข้อมูลอะไหล่จาก ERP สำหรับใช้ใน dropdown รหัสสินค้า
interface PartItem {
  company?: string;
  partNum?: string;
  partDescription?: string;
  uom?: string;
  uomDesc?: string;
  ium?: string;
  // สำหรับ backward compatibility
  partNo?: string;
  code?: string;
  itemCode?: string;
  partName?: string;
  name?: string;
  itemName?: string;
  xGroup_c?: string | number;
  tier?: string | number;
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
  bill_company_id: string | null;
  estimate_start_date: string | null;
  estimate_end_date: string | null;
  estimate_days?: number | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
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
  part_name_step2: string | null;
  approve_remark_step2: string | null;
  approve_by_name_step2: string | null;
  approve_date_step3: string | null;
  approve_by_step3: string | null;
  part_name_step3: string | null;
  approve_remark_step3: string | null;
  approve_by_name_step3: string | null;
  approve_date_step4: string | null;
  approve_by_step4: string | null;
  approve_by_name_step4: string | null;
  part_name_step4: string | null;
  approve_remark_step4: string | null;
  approve_date_step5: string | null;
  approve_by_step5: string | null;
  part_name_step5: string | null;
  approve_remark_step5: string | null;
  approve_by_name_step5: string | null;
  approve_date_step6: string | null;
  approve_by_step6: string | null;
  part_name_step6: string | null;
  approve_remark_step6: string | null;
  reCheck_remark?: string | null;
  approve_by_name_step6: string | null;
  part_name_engineer: string | null;
  get_job_date: string | null;
  engineer: string | null;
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
  PJ_serviceReq_payments?: Array<{
    id: number;
    serviceReq_id: string;
    supplierId: string;
    supplierName: string;
    price_total: number;
    periodQty: number;
    periodDetail: Array<{
      period: number;
      percentage: number;
      amount: number;
      condition: string;
    }>;
    create_date?: string;
    create_by?: number;
  }>;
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

// Interface สำหรับ Grandchild Item (รายการย่อยระดับที่ 3 - ไม่มี children)
interface GrandchildItem {
  id: string;
  name: string;
  partNo: string;
  supplierId?: string;
  supplierName?: string;
  companyId?: string;
  companyName?: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  laborPricePerUnit: number;
  laborTotal: number;
  laborUnit?: string; // หน่วยของค่าแรง
  sumAllTotal: number;
  description: string;
  tier?: string; // สำหรับเก็บ tier จาก supplier
  isOther?: boolean; // สำหรับเก็บสถานะ checkbox "Other"
  purchaseCompanyCode?: string;
  purchaseCompanyId?: string;
  list_name?: string;
  ref_productDescription?: string | null;
  /** ผู้รับผิดชอบค่าแรง: 0=ไม่ระบุ, 1=คนงาน PTG, 2=ผู้รับเหมา */
  isResponsible?: number;
  /** ค่าจาก API (บาง response ส่ง snake_case) */
  is_responsible?: number | string;
  /** สอดคล้อง API: qty_order_completed (สั่งซื้อไปแล้ว), qty_balance (คงเหลือ) */
  orderedQty?: number;
  remainingQty?: number;
  /** ราคาค่าวัสดุที่สั่งซื้อไปแล้ว */
  priceOrderCompleted?: number;
  /** ค่า IUM จาก ERP (รหัสหน่วยมาตรฐาน เช่น EA, PCS) */
  ium?: string;
}

// Interface สำหรับ Child Item (รายการย่อยระดับที่ 3 - cate)
interface ChildItem {
  id: string;
  itemNo: number | string;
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
  supplierId?: string;
  supplierName?: string;
  children: GrandchildItem[];
}

// Interface สำหรับ Section Item (cateL1 - หมวดงาน เช่น งานโครงสร้างหลังคา, งานพื้น)
interface SectionItem {
  id: string;
  itemNo: number | string;
  cateL1Id?: number;
  name: string;
  children: ChildItem[];
}

// Interface สำหรับ Parent Item (รายการหลักระดับที่ 1 - mainCate)
interface ParentItem {
  id: string;
  itemNo: number | string;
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

interface CompanyApiResponseItem {
  id: string;
  text: string;
  code?: string;
}
interface SearchResultItem {
  serviceReq_id: string;
  ticket_no: string;
  type_name: string | null;
  equipInfo: string | null;
}

type ExistingFile = { id?: number; name: string; url: string };

export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = (params?.id ?? '') as string;
  const mode = searchParams?.get('mode');
  const isEditMode = id !== 'new';
  const isViewMode = mode === 'view';
  const { user } = useAuth();

  const [usePTGWorkers, setUsePTGWorkers] = useState<boolean>(true);
  const [useContractor, setUseContractor] = useState<boolean>(false);
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [selectedHeadTechnicianOptions, setSelectedHeadTechnicianOptions] = useState<UnderTakerOption[]>([]);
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
  const [attachmentFiles, setAttachmentFiles] = useState<(File | ExistingFile)[]>(
    [],
  );
  const [deletedFileIds, setDeletedFileIds] = React.useState<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isUploadingFiles, setIsUploadingFiles] = useState<boolean>(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>('');

  // State สำหรับเก็บยอดรวมทั้งหมด
  const [grandTotal, setGrandTotal] = useState<number>(0);

  // State สำหรับกำหนดงวดชำระ
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermsMap>({});

  // State สำหรับจัดการ Parent-Child Items
  const [projectItems, setProjectItems] = useState<ParentItem[]>([]);

  // เก็บรายการอะไหล่จาก ERP สำหรับ dropdown รหัสสินค้า (โหลดตอนเข้าหน้า)
  const [partItems, setPartItems] = useState<PartItem[]>([]);
  const [isLoadingParts, setIsLoadingParts] = useState<boolean>(false);
  const [companyCode, setCompanyCode] = useState<string>('PTG24'); // Default เป็น PTG24
  const companyCodeRef = useRef<string>('PTG24'); // Ref สำหรับเก็บ companyCode เพื่อให้ closure อ่านค่าใหม่ได้
  const companiesMapRef = useRef<Map<string, string>>(new Map()); // Map company_id -> code (ใช้ ref เพื่อไม่ให้ trigger re-render)

  const fileObjectURLs = React.useMemo(() => {
    return attachmentFiles.map((f) =>
      f instanceof File ? URL.createObjectURL(f) : (f as ExistingFile).url ?? undefined,
    );
  }, [attachmentFiles]);

  useEffect(() => {
    return () => {
      fileObjectURLs.forEach((u, i) => {
        if (u && attachmentFiles[i] instanceof File) {
          URL.revokeObjectURL(u);
        }
      });
    };
  }, [fileObjectURLs, attachmentFiles]);

  useEffect(() => {
    if (!fileError) return;
    const timer = setTimeout(() => {
      setFileError(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [fileError]);

  const handlePreview = (
    idx: number,
    f: File | { name: string; url?: string },
  ) => {
    const externalUrl = (f as any)?.url as string | undefined;
    const blobUrl = fileObjectURLs?.[idx];
    let urlToOpen = externalUrl ?? blobUrl;

    if (!urlToOpen && f instanceof File) {
      urlToOpen = URL.createObjectURL(f);
      setTimeout(() => URL.revokeObjectURL(urlToOpen!), 30_000);
    }

    if (urlToOpen) {
      window.open(urlToOpen, '_blank', 'noopener,noreferrer');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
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
      'text/plain',
    ];

    const next: File[] = [];
    for (const f of files) {
      if (f.size > maxSizeBytes) {
        setFileError(`ไฟล์ "${f.name}" มีขนาดเกิน 10MB`);
        continue;
      }
      if (allowedTypes.length > 0 && f.type && !allowedTypes.includes(f.type)) {
        setFileError(`ไฟล์ "${f.name}" ไม่รองรับประเภทไฟล์นี้`);
        continue;
      }
      next.push(f);
    }

    if (next.length === 0) {
      if (event.target) event.target.value = '';
      return;
    }

    if (!id || id === 'new' || id === 'view') {
      setFileError('ไม่พบ serviceReq_id สำหรับอัปโหลดไฟล์');
      if (event.target) event.target.value = '';
      return;
    }

    const serviceReqListId =
      repairRequestData?.serviceReqList?.[0]?.serviceReqList_id ||
      repairRequestData?.serviceReq_id ||
      id;

    try {
      setIsUploadingFiles(true);
      setFileError(null);

      const formData = new FormData();
      next.forEach((f) => formData.append('files[]', f));
      formData.append('serviceReq_id', id);
      formData.append('serviceReqList_id', serviceReqListId);

      await callApi('/v1/brc/upload-file', 'POST', formData);
      await fetchRepairRequestData(id);
    } catch (err: any) {
      setFileError(err?.message || 'อัปโหลดไฟล์ไม่สำเร็จ');
    } finally {
      setIsUploadingFiles(false);
      if (event.target) event.target.value = '';
    }
  };

  const removeFile = async (index: number) => {
    const target = attachmentFiles[index];
    if (!target) return;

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

    // ไฟล์ใหม่ที่ยังไม่ถูกอัปโหลด: ลบออกจาก state อย่างเดียว
    if (target instanceof File) {
      setAttachmentFiles((prev) => prev.filter((_, i) => i !== index));
      return;
    }

    // ไฟล์เดิมจากระบบ: ยิง API ลบไฟล์
    const existing = target as ExistingFile;
    if (!existing.id || !id || id === 'new' || id === 'view') {
      setFileError('ไม่สามารถลบไฟล์ได้: ไม่พบข้อมูลอ้างอิง');
      return;
    }

    try {
      setIsUploadingFiles(true);
      await callApi(`/v1/brc/delete-file/${existing.id}/${id}`, 'DELETE');
      setDeletedFileIds((ids) =>
        ids.includes(existing.id as number) ? ids : [...ids, existing.id as number],
      );
      await fetchRepairRequestData(id);
    } catch (err: any) {
      setFileError(err?.message || 'ลบไฟล์ไม่สำเร็จ');
    } finally {
      setIsUploadingFiles(false);
    }
  };

  // ไม่โหลดรายการอะไหล่ทันทีเมื่อเข้าหน้าแล้ว - ต้องพิมพ์อย่างน้อย 3 ตัวอักษรก่อนถึงจะยิง API
  // useEffect(() => {
  //     // ป้องกันการเรียก API ถ้าไม่มี user หรือ companyCode
  //     if (!user || !companyCode) {
  //         return;
  //     }

  //     const loadParts = async () => {
  //         setIsLoadingParts(true);
  //         try {
  //             const username = user?.username || user?.user_name || '';
  //             if (!username) {
  //                 setIsLoadingParts(false);
  //                 return;
  //             }

  //             const tokenVal = encrypt(username);
  //             console.log(tokenVal, "tokenVal");

  //             // เรียก API เพื่อแปลง tokenVal เป็น token จริง
  //             const authResponse = await fetch(
  //                 `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
  //                 {
  //                     method: 'POST',
  //                     headers: {
  //                         accept: '*/*',
  //                     },
  //                 }
  //             );

  //             if (!authResponse.ok) {
  //                 throw new Error(`Failed to get auth token: ${authResponse.status}`);
  //             }

  //             // ดึง token จาก response structure: { status: "true", results: { token: "..." } }
  //             const authData = await authResponse.json();
  //             const actualToken = authData?.results?.token;

  //             if (!actualToken) {
  //                 throw new Error('Token not found in auth response');
  //             }

  //             console.log(actualToken, "actualToken");

  //             const response = await fetch(
  //                 `${API_APPROVE_APIX_URL}/v1/erp/getParts/${companyCode}`,
  //                 {
  //                     method: 'POST',
  //                     headers: {
  //                         accept: '*/*',
  //                         'Content-Type': 'application/json',
  //                         Authorization: `Bearer ${actualToken}`,
  //                     },
  //                     body: JSON.stringify({
  //                         searchTerm: '',
  //                         page: 1,
  //                         pageSize: 100,
  //                     }),
  //                 }
  //             );

  //             if (!response.ok) {
  //                 throw new Error(`Failed to load parts: ${response.status}`);
  //             }

  //             const apiResponse = await response.json();

  //             // อ่าน results จาก response structure: { status: "200", results: [...] }
  //             const parts: PartItem[] = apiResponse?.results || (Array.isArray(apiResponse) ? apiResponse : []);

  //             console.log('Parts loaded via loadParts effect. Count:', parts.length, 'Company:', companyCode);
  //             if (Array.isArray(parts) && parts.length > 0) {
  //                 setPartItems(parts);
  //             } else {
  //                 setPartItems([]);
  //             }
  //         } catch (error) {
  //             console.error('Error loading parts for dropdown:', error);
  //             setPartItems([]);
  //         } finally {
  //             setIsLoadingParts(false);
  //         }
  //     };

  //     loadParts();
  // }, [companyCode]);

  // ฟังก์ชันสำหรับโหลด parts ด้วย searchTerm
  const loadPartsWithSearch = async (searchTerm: string, targetCompanyCode: string): Promise<PartItem[]> => {
    try {
      const username = user?.username || user?.user_name || '';
      if (!username) {
        return [];
      }

      const tokenVal = encrypt(username);

      // เรียก API เพื่อแปลง tokenVal เป็น token จริง
      const authResponse = await fetch(
        `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
        {
          method: 'POST',
          headers: {
            accept: '*/*',
          },
        }
      );

      if (!authResponse.ok) {
        throw new Error(`Failed to get auth token: ${authResponse.status}`);
      }

      const authData = await authResponse.json();
      const actualToken = authData?.results?.token;

      if (!actualToken) {
        throw new Error('Token not found in auth response');
      }

      const response = await fetch(
        `${API_APPROVE_APIX_URL}/v1/erp/getParts/${targetCompanyCode}`,
        {
          method: 'POST',
          headers: {
            accept: '*/*',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${actualToken}`,
          },
          body: JSON.stringify({
            searchTerm: searchTerm,
            page: 1,
            pageSize: 100,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to load parts: ${response.status}`);
      }

      const apiResponse = await response.json();
      const parts: PartItem[] = apiResponse?.results || (Array.isArray(apiResponse) ? apiResponse : []);

      return Array.isArray(parts) ? parts : [];
    } catch (error) {
      console.error('Error loading parts with search:', error);
      return [];
    }
  };

  // State สำหรับ inline editing (สำหรับอนาคต)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);

  const [repairRequestData, setRepairRequestData] = useState<RepairRequestDetailResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);


  // ข้อมูล options สำหรับ ประเภทอาคาร
  const buildingTypeOptions = [
    { value: 'work-in-progress', label: 'รออนุมัติโครงการ' },
    { value: 'in-progress', label: 'อยู่ระหว่างดำเนินการ' },
    { value: 'completed', label: 'แล้วเสร็จ' },
    { value: 'cancelled', label: 'ยกเลิก' },
  ];


  // ข้อมูล options สำหรับ โครงการ
  const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string }>>([
    { value: 'PTG6612-00003', label: 'PTG6612-00003, โครงการปรับปรุงอาคารสำนักงานใหญ่' },
    { value: 'PTG6612-00002', label: 'PTG6612-00002, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่' },
    { value: 'PTG6612-00004', label: 'PTG6612-00004, โครงการซ่อมแซมอาคารคลังสินค้า' },
    { value: 'PTG6612-00001', label: 'PTG6612-00001, โครงการติดตั้งระบบความปลอดภัย' },
    { value: 'PTG6612-00005', label: 'PTG6612-00005, โครงการปรับปรุงภูมิทัศน์' },
  ]);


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

  // เพิ่มหมวดหลักใหม่ (Level 1)
  const handleAddNewParentItem = async () => {
    const { value: formValues } = await Swal.fire({
      title: 'เพิ่มหมวดหลักใหม่',
      html: `
                <div style="text-align: left; padding: 0 10px;">
                    <div class="form-group flex grid-cols-2 gap-4 mt-4">
                        <div class="flex flex-col gap-1" style="width: 30%;">
                            <label class="form-label">หมวดเลข <span style="color: #ef4444;">*</span></label>
                            <input id="parent-no" type="number" min="1" class="compact-input" placeholder="เช่น 01" />
                        </div>
                        <div class="flex flex-col gap-1" style="width: 70%;">
                            <label class="form-label">ชื่อหมวดหลัก <span style="color: #ef4444;">*</span></label>
                            <input id="parent-item-name" class="compact-input" placeholder="ระบุชื่อหมวดหลัก" />
                        </div>
                    </div>
                </div>
            `,
      width: '500px',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'เพิ่มหมวด',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#3085d6',
      allowOutsideClick: false,
      allowEscapeKey: false,
      customClass: {
        popup: 'compact-modal',
        title: 'compact-title'
      },
      preConfirm: () => {
        const no = (document.getElementById('parent-no') as HTMLInputElement)?.value;
        const itemName = (document.getElementById('parent-item-name') as HTMLInputElement)?.value;

        if (!no || !itemName) {
          Swal.showValidationMessage('กรุณาระบุหมวดเลขและชื่อหมวดหลัก');
          return false;
        }

        // ตรวจสอบว่าเป็นตัวเลขบวกเท่านั้น
        const numNo = Number(no);
        if (isNaN(numNo) || numNo <= 0 || !Number.isInteger(numNo)) {
          Swal.showValidationMessage('หมวดเลขต้องเป็นตัวเลขจำนวนเต็มบวกเท่านั้น');
          return false;
        }

        // ตรวจสอบว่าซ้ำกับที่มีอยู่หรือไม่
        const existingNos = projectItems.map(item => String(item.itemNo));
        if (existingNos.includes(no) || existingNos.includes(String(numNo))) {
          Swal.showValidationMessage(`หมวดเลข ${no} มีอยู่แล้ว กรุณาใช้หมายเลขอื่น`);
          return false;
        }

        return { no, itemName };
      },
    });

    if (formValues) {
      const serviceReqId = repairRequestData?.serviceReq_id || id;

      if (!serviceReqId) {
        // Fallback: เพิ่มเฉพาะใน UI
        const newParentItem: ParentItem = {
          id: `parent-${Date.now()}`,
          itemNo: formValues.no,
          name: formValues.itemName,
          quantity: 0,
          unit: '',
          pricePerUnit: 0,
          total: 0,
          laborPricePerUnit: 0,
          laborTotal: 0,
          sumAllTotal: 0,
          description: '',
          children: [],
        };

        setProjectItems(prevItems => [...prevItems, newParentItem]);

        Swal.fire({
          title: 'เพิ่มหมวดหลักสำเร็จ (เฉพาะในหน้าเว็บ)',
          text: 'ไม่พบข้อมูลอ้างอิง serviceReq_id',
          icon: 'warning',
          timer: 2500,
          showConfirmButton: false,
        });
        return;
      }

      try {
        // ยิง API เพิ่มหมวดหลัก (Level 1)
        await callApi<any>(
          '/v1/boq-upload-excel/add-boq',
          'POST',
          {
            serviceReq_id: serviceReqId,
            mainCate_no: formValues.no,
            mainCate_name: formValues.itemName,
          },
        );

        // ดึงข้อมูล BOQ ทั้งชุดใหม่จาก API เพื่ออัปเดตตาราง
        try {
          const res = await callApi<any>(
            `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(serviceReqId)}`,
            'GET',
          );
          if (res?.data) {
            const mappedItems = mapBoqApiToProjectItems(res.data);
            if (mappedItems.length > 0) {
              setProjectItems(mappedItems);
            }
          }
        } catch (refreshErr) {
          console.error('Error refreshing BOQ after add-boq-l1:', refreshErr);
        }

        Swal.fire({
          title: 'เพิ่มหมวดหลักสำเร็จ!',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err: any) {
        console.error('Error calling add-boq-l1:', err);
        Swal.fire({
          title: 'เพิ่มหมวดหลักไม่สำเร็จ',
          text: err?.message || 'ไม่สามารถบันทึกหมวดหลักใหม่ได้',
          icon: 'error',
        });
      }
    }
  };

  // เพิ่ม Parent Item ใหม่ (Level 2 - หมวดงานภายใต้หมวดหลัก) และยิง API บันทึกลงฐานข้อมูล
  const handleAddParentItem = async (parent: ParentItem) => {
    const { value: formValues } = await Swal.fire({
      title: 'เพิ่มหมวดงาน',
      html: `
                <div style="text-align: left; padding: 0 10px;">
                   <h3 class="font-amber-600">${parent.itemNo} ${parent.name}</h3>
                    <div class="form-group flex grid-cols-2 gap-4 mt-4">
                        <div class="flex flex-col gap-1" style="width: 30%;">
                            <label class="form-label">หมวดเลขย่อย <span style="color: #ef4444;">*</span></label>
                            <input id="parent-no" type="number" min="1" class="compact-input" placeholder="No." />
                        </div>
                        <div class="flex flex-col gap-1" style="width: 70%;">
                            <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                            <input id="parent-item-name" class="compact-input" placeholder="ระบุชื่อรายการ" />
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
        const no = (document.getElementById('parent-no') as HTMLInputElement)?.value;
        const itemName = (document.getElementById('parent-item-name') as HTMLInputElement)?.value;

        if (!no || !itemName) {
          Swal.showValidationMessage('กรุณาระบุหมวดเลขย่อยและชื่อรายการ');
          return false;
        }

        // console.log("numNo : ", numNo);
        // ตรวจสอบว่าเป็นตัวเลขบวกเท่านั้น
        // const numNo = Number(no);
        // if (isNaN(numNo) || numNo <= 0 || !Number.isInteger(numNo)) {
        //   Swal.showValidationMessage('หมวดเลขย่อยต้องเป็นตัวเลขจำนวนเต็มบวกเท่านั้น');
        //   return false;
        // }

        // ตรวจสอบว่าซ้ำกับ sections (cateL1) ที่มีอยู่หรือไม่
        const expectedItemNo = `${parent.itemNo}.${no}`;
        const existingSectionNos = parent.children.map((sec: SectionItem) => String(sec.itemNo));
        if (existingSectionNos.includes(expectedItemNo)) {
          Swal.showValidationMessage(`หมวดเลขย่อย ${expectedItemNo} มีอยู่แล้ว กรุณาใช้หมายเลขอื่น`);
          return false;
        }

        return { no, itemName };
      },
    });

    if (formValues) {
      const serviceReqId = repairRequestData?.serviceReq_id || id;
      const mainCateId = parent.mainCateId;

      // ถ้าไม่มีข้อมูลอ้างอิงจาก API ให้ fallback เป็นการเพิ่มในหน้า UI อย่างเดียว
      if (!serviceReqId || !mainCateId) {
        const newSectionItem: SectionItem = {
          id: `section-${Date.now()}`,
          itemNo: `${parent.itemNo}.${formValues.no}`,
          name: formValues.itemName,
          children: [],
        };

        setProjectItems(prevItems =>
          prevItems.map(item =>
            item.id === parent.id
              ? { ...item, children: [...item.children, newSectionItem] }
              : item
          )
        );

        Swal.fire({
          title: 'เพิ่มรายการสำเร็จ (เฉพาะในหน้าเว็บ)',
          text: 'ไม่พบข้อมูลอ้างอิง serviceReq_id หรือ mainCate_id สำหรับบันทึกลงระบบ',
          icon: 'warning',
          timer: 2500,
          showConfirmButton: false,
        });
        return;
      }

      try {
        // ยิง API เพิ่มหมวดงานระดับ 2
        await callApi<any>(
          '/v1/boq-upload-excel/add-boq-l1',
          'POST',
          {
            serviceReq_id: serviceReqId,
            mainCate_id: mainCateId,
            // ให้รูปแบบใกล้เคียง API เดิม เช่น 01.04.
            // mainCateL1_no: `${parent.itemNo}.${formValues.no}.`,
            mainCateL1_no: `${formValues.no}`,
            cateL1_name: formValues.itemName,
            // ไม่เลือก "ประเภทผู้รับผิดชอบ" ใน modal แล้ว: set ค่าเริ่มต้นเป็น 0
            is_responsible_supplier: 0,
            is_responsible_ptg: 0,
          },
        );

        // ดึงข้อมูล BOQ ทั้งชุดใหม่จาก API เพื่ออัปเดตตาราง
        try {
          const res = await callApi<any>(
            `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(serviceReqId)}`,
            'GET',
          );
          if (res?.data) {
            const mappedItems = mapBoqApiToProjectItems(res.data);
            if (mappedItems.length > 0) {
              setProjectItems(mappedItems);
            }
          }
        } catch (refreshErr) {
          console.error('Error refreshing BOQ after add-boq-l2:', refreshErr);
        }

        Swal.fire({
          title: 'เพิ่มรายการสำเร็จ!',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err: any) {
        console.error('Error calling add-boq-l2:', err);
        Swal.fire({
          title: 'เพิ่มรายการไม่สำเร็จ',
          text: err?.message || 'ไม่สามารถบันทึกหมวดงานใหม่ได้',
          icon: 'error',
        });
      }
    }
  };

  const fetchRepairRequestData = async (serviceReqId: string) => {
    if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const url = `/v1/brc/management-list-by-servicereq_id/${serviceReqId}`;
      const response = await callApi<RepairRequestDetailResponse>(url, 'GET');

      if (response) {
        setRepairRequestData(response);
        // รายละเอียดเพิ่มเติม (backend: project_note)
        setProjectNote((response as any)?.project_note ?? '');

        // หักเวลาพัก (ชม.) — เติมค่าจาก API (have_lunch เก็บเป็นนาทีใน DB, backend แปลงเป็นชั่วโมงให้แล้ว)
        const haveLunchHours = (response as any)?.have_lunch;
        if (haveLunchHours !== null && haveLunchHours !== undefined && haveLunchHours !== '' && Number(haveLunchHours) > 0) {
          setHasBreakTime(true);
          setBreakTimeHours(String(haveLunchHours));
        } else {
          setHasBreakTime(false);
          setBreakTimeHours('');
        }

        // เอกสารแนบ (เดิมจาก backend) + รวมกับไฟล์ใหม่ที่อาจเลือกค้างไว้
        const apiFiles: ExistingFile[] = (
          (response as any)?.serviceReqList?.[0]?.fileData ?? []
        )
          .map((f: any) => {
            const name =
              (typeof f?.file_name === 'string' && f.file_name) ||
              (typeof f?.name === 'string' && f.name) ||
              (typeof f?.linkFile === 'string' ? String(f.linkFile).split('/').pop() : '') ||
              '';
            const url = typeof f?.linkFile === 'string' ? f.linkFile : '';
            const idVal =
              typeof f?.file_id === 'number'
                ? f.file_id
                : typeof f?.id === 'number'
                  ? f.id
                  : undefined;
            if (!name || !url) return null;
            return { id: idVal, name, url } as ExistingFile;
          })
          .filter(Boolean) as ExistingFile[];

        setDeletedFileIds([]);
        setAttachmentFiles(apiFiles);

        // Update employee info with API data
        // Set company_id from bill_company_id for the บริษัท dropdown
        const companyId = response.bill_company_id ?? response.company_id ?? '';
        setEmployeeInfo({
          ...(response as unknown as EmployeeInfo),
          company_id: companyId,
        });

        let code = 'PTG24';
        // Resolve and set companyCode จาก /v1/select/company
        const companyRes = await callApi<CompanyApiResponseItem[]>(
          `${API_BASE_URL}/v1/select/company`,
          'POST',
          { length: '-1', search: '' }
        );

        if (Array.isArray(companyRes)) {
          companyRes.forEach((item) => {
            const id = String(item.id);
            const c = item.code || 'PTG24';
            companiesMapRef.current.set(id, c);
            if (id === String(companyId)) {
              code = c;
            }
          });
        }
        // console.log('Resolving company code for', companyId, '->', code);
        companyCodeRef.current = code;
        setCompanyCode(code);

        // Set default project from API data
        setSelectedProject(response.project_id ?? '');

        // Update formatted dates
        if (response.create_date) {
          setFormattedRequestDate(response.create_date);
        }
        handleSelectResult(response.ticket_no);

        // Initialize payment terms from API node PJ_serviceReq_payments
        if (Array.isArray(response.PJ_serviceReq_payments) && response.PJ_serviceReq_payments.length > 0) {
          const initialPaymentTerms: PaymentTermsMap = {};
          const initialSelectedSuppliers: SupplierOption[] = [];

          response.PJ_serviceReq_payments.forEach(pay => {
            initialPaymentTerms[pay.supplierId] = {
              supplierId: pay.supplierId,
              supplierName: pay.supplierName,
              totalLabor: pay.price_total,
              orderedLabor: 0,
              remainingLabor: pay.price_total,
              installmentCount: pay.periodQty,
              installments: pay.periodDetail.map(d => ({
                period: d.period,
                percentage: Number(d.percentage),
                amount: Number(d.amount),
                condition: d.condition || ''
              }))
            };

            initialSelectedSuppliers.push({
              value: pay.supplierId,
              label: pay.supplierName,
              running_no: 0 // default for now
            });
          });

          setPaymentTerms(initialPaymentTerms);
          setSelectedSuppliers(prev => {
            const existingIds = new Set(prev.map(s => s.value));
            const filteredNew = initialSelectedSuppliers.filter(s => !existingIds.has(s.value));
            return [...prev, ...filteredNew];
          });
          setUseContractor(true);
        }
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


  // ลบ Parent Item (Level 1) (พร้อม Children) + ยิง API delete-boq-l1
  const handleDeleteParentItem = async (itemId: string) => {
    const item = projectItems.find((p) => p.id === itemId);
    if (!item) return;

    const result = await Swal.fire({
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
    });
    if (!result.isConfirmed) return;

    const serviceReqId = repairRequestData?.serviceReq_id || id;
    const mainCateId = item.mainCateId ?? extractNumericIdFromPrefixedId(itemId, 'parent-');

    if (!serviceReqId || !mainCateId) {
      setProjectItems((prev) => prev.filter((p) => p.id !== itemId));
      await Swal.fire('ลบสำเร็จ!', 'ลบเฉพาะในหน้าเว็บ (ไม่พบ id สำหรับยิง API)', 'warning');
      return;
    }

    try {
      await callApi<any>(
        `/v1/boq-upload-excel/delete-boq/${mainCateId}`,
        'DELETE',
        { id: mainCateId, mainCate_id: mainCateId, serviceReq_id: serviceReqId },
      );
      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire('ลบสำเร็จ!', 'รายการถูกลบเรียบร้อยแล้ว', 'success');
    } catch (err: any) {
      console.error('Error calling delete-boq:', err);
      Swal.fire('ลบไม่สำเร็จ', err?.message || 'ไม่สามารถลบรายการได้', 'error');
    }
  };

  // คำนวณยอดรวมของ Parent Item จาก Children
  const calculateParentTotal = (parentItem: ParentItem): number => {
    return parentItem.children.reduce((sum, sec) =>
      sum + (sec as SectionItem).children.reduce((c, ch) => c + ch.total, 0), 0);
  };

  const extractNumericIdFromPrefixedId = (value: string, prefix: string): number | null => {
    if (!value?.startsWith(prefix)) return null;
    const raw = value.slice(prefix.length);
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  };

  // ปริมาณ: ทศนิยมสูงสุด 2 ตำแหน่ง, ถ้าพิมพ์ . มาก่อนให้เป็น 0. ทันที, ตัดศูนย์นำ (03.3 → 3.3, 035 → 35)
  const applyQuantityInputBehavior = (el: HTMLInputElement | null) => {
    if (!el) return;
    el.addEventListener('input', function (this: HTMLInputElement) {
      let v = this.value;
      if (v === '.') {
        this.value = '0.';
        return;
      }
      if (v.startsWith('.') && v.length > 0) {
        this.value = '0' + v;
        v = this.value;
      }
      const m = v.match(/^\d*\.?\d{0,2}/);
      if (m) {
        v = m[0];
        if (m[0] !== this.value) this.value = v;
      }
      // ตัดศูนย์นำ: 03.3 → 3.3, 035 → 35 (ไม่แตะ 0, 0., 0.xx)
      if (v.length > 1 && v.startsWith('0') && v[1] !== '.') {
        const num = parseFloat(v);
        if (!Number.isNaN(num)) {
          const normalized = num % 1 === 0 ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
          this.value = normalized;
        }
      }
    });
  };

  const roundQty2 = (n: number) => Math.round(n * 100) / 100;

  /** แสดงตัวเลขปริมาณใน input LV3 (สูงสุด 2 ทศนิยม) */
  const formatLv3QtyInput = (n: number): string => {
    const x = roundQty2(Number.isFinite(n) ? n : 0);
    if (x === 0) return '0';
    return x % 1 === 0 ? String(x) : x.toFixed(2);
  };

  /**
   * คงเหลือ = ปริมาณ - สั่งซื้อไปแล้ว (อัปเดตอัตโนมัติ)
   * สั่งซื้อไปแล้ว จะถูกจำกัดไม่ให้เกินปริมาณ
   */
  const syncLv3QtyBalanceFields = (popup: HTMLElement) => {
    const qEl = popup.querySelector('#child-quantity') as HTMLInputElement | null;
    const oEl = popup.querySelector('#child-qty-ordered') as HTMLInputElement | null;
    const rEl = popup.querySelector('#child-qty-remaining') as HTMLInputElement | null;
    if (!qEl || !oEl || !rEl) return;
    const q = roundQty2(parseFloat(qEl.value || '0') || 0);
    let o = roundQty2(parseFloat(oEl.value || '0') || 0);
    if (o > q) {
      o = q;
      oEl.value = formatLv3QtyInput(o);
    }
    const bal = roundQty2(Math.max(0, q - o));
    rEl.value = formatLv3QtyInput(bal);
  };

  const refreshBoqByServiceReqId = async (serviceReqId: string) => {
    try {
      const res = await callApi<any>(
        `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(serviceReqId)}`,
        'GET',
      );
      if (Array.isArray(res?.data) && res.data.length > 0) {
        const mappedItems = mapBoqApiToProjectItems(res.data);
        setProjectItems(mappedItems);
      } else {
        setProjectItems([]);
      }
    } catch (err) {
      console.error('Error refreshing BOQ sum-all:', err);
    }
  };

  // เพิ่ม Child (cate) ภายใต้ Section (cateL1)
  const handleAddChildUnderSection = async (parent: ParentItem, section: SectionItem) => {

    const { value: formValues } = await Swal.fire({
      title: `เพิ่มรายการ - ${section.name}`,
      html: `
        <div style="text-align: left; padding: 0 10px;">
          <div class="form-group flex grid-cols-2 gap-4 mt-4">
            <div class="flex flex-col gap-1" style="width: 30%;">
              <label class="form-label">No. <span style="color: #ef4444;">*</span></label>
              <input id="child-no" class="compact-input" placeholder="เช่น 1.1.1" />
            </div>
            <div class="flex flex-col gap-1" style="width: 70%;">
              <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
              <input id="child-name" class="compact-input" placeholder="ระบุชื่อรายการ" />
            </div>
          </div>
          <div class="form-group flex grid-cols-2 gap-4" style="margin-top: 12px;">
            <div class="flex flex-col gap-1" style="width: 50%;">
              <label class="form-label">ปริมาณ</label>
              <input id="child-quantity-l2" type="text" inputmode="decimal" class="compact-input" placeholder="0" value="" />
            </div>
            <div class="flex flex-col gap-1" style="width: 50%;">
              <label class="form-label">หน่วย</label>
              <div id="child-unit-select-l2" style="position: relative; min-width: 0; max-width: 100%;">
                <input type="hidden" id="child-unit-l2" value="" />
                <div
                  id="child-unit-selected-l2"
                  style="
                    width: 100%;
                    max-width: 100%;
                    padding: 3px 12px;
                    border: 2px solid #d1d5db;
                    border-radius: 0.75rem;
                    background: #ffffff;
                    min-height: 44px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    color: #6b7280;
                    cursor: pointer;
                    box-sizing: border-box;
                    font-size: 14px;
                    line-height: 1.25;
                  "
                >
                  <span id="child-unit-selected-label-l2">เลือกหน่วย</span>
                  <span id="child-unit-arrow-l2">▾</span>
                </div>
                <div
                  id="child-unit-dropdown-l2"
                  style="
                    position: absolute;
                    top: calc(100% + 6px);
                    left: 0;
                    right: 0;
                    background: #ffffff;
                    border: 1px solid #e5e7eb;
                    border-radius: 0.75rem;
                    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                    z-index: 999999999;
                    display: none;
                    overflow: hidden;
                  "
                >
                  <div style="padding: 10px;">
                    <input
                      id="child-unit-search-l2"
                      placeholder="ค้นหา..."
                      style="
                        width: 100%;
                        padding: 10px 12px;
                        border: 2px solid #3b82f6;
                        border-radius: 0.75rem;
                        outline: none;
                        box-sizing: border-box;
                        font-size: 14px;
                        line-height: 1.25;
                      "
                    />
                  </div>
                  <div id="child-unit-list-l2" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                </div>
              </div>
            </div>

          </div>

          <div class="form-group text-sm" style="margin-top: 12px;">
            <label class="form-label" style="margin-bottom: 8px; display: block;">ประเภทผู้รับผิดชอบ</label>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="add-child-worker-ptg" style="width: 16px; height: 16px; cursor: pointer;" />
                <span class="text-sm">ใช้คนงานของ PTG</span>
              </label>
              <div style="display: flex; align-items: center; gap: 12px;">
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; flex-shrink: 0;">
                  <input type="checkbox" id="add-child-worker-contractor" style="width: 16px; height: 16px; cursor: pointer;" />
                  <span class="text-sm">บริษัทผู้รับเหมา</span>
                </label>
                <!-- Supplier Dropdown Wrapper -->
                <div id="child-supplier-select-wrapper" style="flex: 1; min-width: 0;">
                  <div id="child-supplier-select" style="position: relative; min-width: 0; max-width: 100%; pointer-events: none; opacity: 0.5;">
                    <input type="hidden" id="child-supplier-id" value="" />
                    <div
                      id="child-supplier-selected"
                      style="
                        width: 100%;
                        max-width: 100%;
                        padding: 3px 12px;
                        border: 2px solid #d1d5db;
                        border-radius: 0.75rem;
                        background: #f3f4f6;
                        min-height: 38px;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        color: #9ca3af;
                        cursor: not-allowed;
                        box-sizing: border-box;
                        font-size: 13px;
                        line-height: 1.25;
                      "
                    >
                      <span id="child-supplier-selected-label">เลือก Supplier</span>
                      <span id="child-supplier-arrow">▾</span>
                    </div>
                    <div
                      id="child-supplier-dropdown"
                      style="
                        position: absolute;
                        top: calc(100% + 6px);
                        left: 0;
                        right: 0;
                        background: #ffffff;
                        border: 1px solid #e5e7eb;
                        border-radius: 0.75rem;
                        box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                        z-index: 999999999;
                        display: none;
                        overflow: hidden;
                      "
                    >
                      <div style="padding: 10px;">
                        <input
                          id="child-supplier-search"
                          placeholder="ค้นหา..."
                          style="
                            width: 100%;
                            padding: 10px 12px;
                            border: 2px solid #3b82f6;
                            border-radius: 0.75rem;
                            outline: none;
                            box-sizing: border-box;
                            font-size: 13px;
                          "
                        />
                      </div>
                      <div id="child-supplier-list" style="max-height: 200px; overflow-y: auto; padding: 6px 0;"></div>
                    </div>
                  </div>
                </div>
              </div>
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
      customClass: { popup: 'compact-modal' },
      didOpen: (popup) => {
        applyQuantityInputBehavior(popup.querySelector('#child-quantity-l2') as HTMLInputElement | null);

        // --- เพิ่มตรรกะ Dropdown หน่วย ---
        const unitSelected = popup.querySelector('#child-unit-selected-l2') as HTMLElement;
        const unitSelectedLabel = popup.querySelector('#child-unit-selected-label-l2') as HTMLElement;
        const unitDropdown = popup.querySelector('#child-unit-dropdown-l2') as HTMLElement;
        const unitSearch = popup.querySelector('#child-unit-search-l2') as HTMLInputElement;
        const unitList = popup.querySelector('#child-unit-list-l2') as HTMLElement;
        const unitHidden = popup.querySelector('#child-unit-l2') as HTMLInputElement;

        let unitOptions: Array<{ value: string; label: string }> = [];

        const fetchUOM = async (searchTerm: string = ''): Promise<Array<{ value: string; label: string }>> => {
          try {
            const username = user?.username || user?.user_name || '';
            if (!username) return [];
            const tokenVal = encrypt(username);
            const authResponse = await fetch(`${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`, { method: 'POST', headers: { accept: '*/*' } });
            if (!authResponse.ok) throw new Error(`Auth failed: ${authResponse.status}`);
            const authData = await authResponse.json();
            const actualToken = authData?.results?.token;
            if (!actualToken) throw new Error('Token not found');

            const response = await fetch(`${APPROVAL_API_BASE_URL}/v1/master/getUOM`, {
              method: 'POST',
              headers: { accept: '*/*', 'Content-Type': 'application/json', Authorization: `Bearer ${actualToken}` },
              body: JSON.stringify({ searchTerm })
            });

            if (!response.ok) throw new Error(`Load UOM failed: ${response.status}`);
            const apiResponse = await response.json();
            const uoms = apiResponse?.results || apiResponse?.data || (Array.isArray(apiResponse) ? apiResponse : []);
            return Array.isArray(uoms) ? uoms.map((item: any) => ({
              value: item.uomDesc || item.uomCode || String(item),
              label: item.uomDesc || item.uomName || String(item)
            })) : [];
          } catch (error) {
            console.error('Error loading UOM:', error);
            return [];
          }
        };

        const renderUnitOptions = (options: Array<{ value: string; label: string }>) => {
          unitList.innerHTML = '';
          if (options.length === 0) {
            const div = document.createElement('div');
            div.style.padding = '10px 12px';
            div.style.color = '#9ca3af';
            div.style.textAlign = 'center';
            div.textContent = 'ไม่พบข้อมูล';
            unitList.appendChild(div);
            return;
          }
          options.forEach(opt => {
            const div = document.createElement('div');
            div.className = 'dropdown-option';
            div.style.padding = '10px 12px';
            div.style.cursor = 'pointer';
            div.style.fontSize = '14px';
            div.textContent = opt.label;
            div.onmouseover = () => { div.style.background = '#f3f4f6'; };
            div.onmouseout = () => { div.style.background = 'transparent'; };
            div.onclick = () => {
              unitHidden.value = opt.value;
              unitSelectedLabel.textContent = (opt.value || opt.label === 'ไม่ระบุ') ? (opt.label || 'เลือกหน่วย') : 'เลือกหน่วย';
              unitSelected.style.color = (opt.value || opt.label === 'ไม่ระบุ') ? '#111827' : '#6b7280';
              closeUnitDropdown();
            };
            unitList.appendChild(div);
          });
        };

        const closeUnitDropdown = () => {
          unitDropdown.style.display = 'none';
          document.body.appendChild(unitDropdown);
        };

        const openUnitDropdown = async () => {
          const rect = unitSelected.getBoundingClientRect();
          unitDropdown.style.width = `${rect.width}px`;
          unitDropdown.style.position = 'fixed';
          unitDropdown.style.top = `${rect.bottom + 6}px`;
          unitDropdown.style.left = `${rect.left}px`;
          unitDropdown.style.display = 'block';
          document.body.appendChild(unitDropdown);

          if (unitOptions.length === 0) {
            unitList.innerHTML = '<div style="padding:10px; text-align:center; color:#9ca3af;">กำลังโหลด...</div>';
            const uomList = await fetchUOM('');
            unitOptions = [{ value: '', label: 'ไม่ระบุ' }, ...uomList];
            renderUnitOptions(unitOptions);
          }
          unitSearch.focus();
        };

        unitSelected.onclick = (e) => {
          e.stopPropagation();
          if (unitDropdown.style.display === 'block') closeUnitDropdown();
          else openUnitDropdown();
        };

        unitSearch.oninput = async (e) => {
          const val = (e.target as HTMLInputElement).value;
          const filtered = await fetchUOM(val);
          renderUnitOptions([{ value: '', label: 'ไม่ระบุ' }, ...filtered]);
        };

        unitSearch.onclick = (e) => e.stopPropagation();

        // --- เพิ่มตรรกะ Dropdown Supplier ---
        const supplierSelected = popup.querySelector('#child-supplier-selected') as HTMLElement;
        const supplierSelectedLabel = popup.querySelector('#child-supplier-selected-label') as HTMLElement;
        const supplierDropdown = popup.querySelector('#child-supplier-dropdown') as HTMLElement;
        const supplierSearch = popup.querySelector('#child-supplier-search') as HTMLInputElement;
        const supplierList = popup.querySelector('#child-supplier-list') as HTMLElement;
        const supplierHidden = popup.querySelector('#child-supplier-id') as HTMLInputElement;

        let supplierOptions: Array<{ value: string; label: string }> = [];

        const fetchSuppliers = async (searchText: string = ''): Promise<Array<{ value: string; label: string }>> => {
          try {
            const username = user?.username || user?.user_name || '';
            if (!username) return [];
            const tokenVal = encrypt(username);
            const authResponse = await fetch(`${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`, { method: 'POST', headers: { accept: '*/*' } });
            if (!authResponse.ok) throw new Error(`Auth failed: ${authResponse.status}`);
            const authData = await authResponse.json();
            const actualToken = authData?.results?.token;
            if (!actualToken) throw new Error('Token not found');

            const currentCompanyCode = companyCodeRef.current || 'PTG24';
            const response = await fetch(`${APPROVAL_API_BASE_URL}/v1/supplier/supplierActive/${currentCompanyCode}`, {
              method: 'POST',
              headers: { accept: '*/*', 'Content-Type': 'application/json', Authorization: `Bearer ${actualToken}` },
              body: JSON.stringify({ page: 1, pageSize: 100, searchText })
            });

            if (!response.ok) throw new Error(`Load Suppliers failed: ${response.status}`);
            const apiResponse = await response.json();
            const suppliers = apiResponse?.results || [];
            const mapped = Array.isArray(suppliers) ? suppliers.map((item: any) => ({
              value: item.vendorID || '',
              label: `${item.vendorID} | ${item.name}`
            })) : [];
            return [{ value: '00000000', label: '00000000 | ไม่ระบุ' }, ...mapped];
          } catch (error) {
            console.error('Error loading Suppliers:', error);
            return [{ value: '00000000', label: '00000000 | ไม่ระบุ' }];
          }
        };

        const renderSupplierOptions = (options: Array<{ value: string; label: string }>) => {
          supplierList.innerHTML = '';
          if (options.length === 0) {
            const div = document.createElement('div');
            div.style.padding = '10px 12px';
            div.style.color = '#9ca3af';
            div.style.textAlign = 'center';
            div.textContent = 'ไม่พบข้อมูล';
            supplierList.appendChild(div);
            return;
          }
          options.forEach(opt => {
            const div = document.createElement('div');
            div.className = 'dropdown-option';
            div.style.padding = '10px 12px';
            div.style.cursor = 'pointer';
            div.style.fontSize = '13px';
            div.textContent = opt.label;
            div.onmouseover = () => { div.style.background = '#f3f4f6'; };
            div.onmouseout = () => { div.style.background = 'transparent'; };
            div.onclick = () => {
              const cleanName = opt.label.includes('|') ? opt.label.split('|')[1].trim() : opt.label;
              supplierHidden.value = opt.value;
              supplierHidden.setAttribute('data-supplier-name', cleanName);
              supplierSelectedLabel.textContent = opt.label;
              supplierSelected.style.color = '#111827';
              closeSupplierDropdown();
            };
            supplierList.appendChild(div);
          });
        };

        const closeSupplierDropdown = () => {
          supplierDropdown.style.display = 'none';
          document.body.appendChild(supplierDropdown);
        };

        const openSupplierDropdown = async () => {
          const rect = supplierSelected.getBoundingClientRect();
          supplierDropdown.style.width = `${rect.width}px`;
          supplierDropdown.style.position = 'fixed';
          supplierDropdown.style.top = `${rect.bottom + 6}px`;
          supplierDropdown.style.left = `${rect.left}px`;
          supplierDropdown.style.display = 'block';
          document.body.appendChild(supplierDropdown);

          if (supplierOptions.length === 0) {
            supplierList.innerHTML = '<div style="padding:10px; text-align:center; color:#9ca3af;">กำลังโหลด...</div>';
            supplierOptions = await fetchSuppliers('');
            renderSupplierOptions(supplierOptions);
          }
          supplierSearch.focus();
        };

        supplierSelected.onclick = (e) => {
          e.stopPropagation();
          if (supplierDropdown.style.display === 'block') closeSupplierDropdown();
          else openSupplierDropdown();
        };

        supplierSearch.oninput = async (e) => {
          const val = (e.target as HTMLInputElement).value;
          const filtered = await fetchSuppliers(val);
          renderSupplierOptions(filtered);
        };

        supplierSearch.onclick = (e) => e.stopPropagation();

        // --- เพิ่มตรรกะ Toggle Enable/Disable Supplier Dropdown ---
        const contractorCheckbox = popup.querySelector('#add-child-worker-contractor') as HTMLInputElement;
        const supplierSelectWrapper = popup.querySelector('#child-supplier-select') as HTMLElement;

        contractorCheckbox.onchange = (e) => {
          const isChecked = (e.target as HTMLInputElement).checked;
          if (isChecked) {
            supplierSelectWrapper.style.pointerEvents = 'auto';
            supplierSelectWrapper.style.opacity = '1';
            supplierSelected.style.background = '#ffffff';
            supplierSelected.style.color = supplierHidden.value ? '#111827' : '#6b7280';
            supplierSelected.style.cursor = 'pointer';
          } else {
            supplierSelectWrapper.style.pointerEvents = 'none';
            supplierSelectWrapper.style.opacity = '0.5';
            supplierSelected.style.background = '#f3f4f6';
            supplierSelected.style.color = '#9ca3af';
            supplierSelected.style.cursor = 'not-allowed';

            // ล้างข้อมูล Supplier เมื่อเอาติ๊กออก
            supplierHidden.value = '';
            supplierHidden.setAttribute('data-supplier-name', '');
            supplierSelectedLabel.textContent = 'เลือก Supplier';
            supplierSelected.style.color = '#6b7280';

            closeSupplierDropdown();
          }
        };

        const handleGlobalClick = (e: MouseEvent) => {
          const target = e.target as Node;
          if (!unitDropdown.contains(target) && !unitSelected.contains(target)) closeUnitDropdown();
          if (!supplierDropdown.contains(target) && !supplierSelected.contains(target)) closeSupplierDropdown();
        };
        window.addEventListener('click', handleGlobalClick);

        (popup as any)._cleanupDropdownsL2 = () => {
          window.removeEventListener('click', handleGlobalClick);
          if (unitDropdown.parentNode) unitDropdown.parentNode.removeChild(unitDropdown);
          if (supplierDropdown.parentNode) supplierDropdown.parentNode.removeChild(supplierDropdown);
        };
      },
      willClose: (popup) => {
        if ((popup as any)._cleanupUnitDropdownL2) (popup as any)._cleanupUnitDropdownL2();
      },
      preConfirm: () => {
        const no = (document.getElementById('child-no') as HTMLInputElement)?.value?.trim();
        const name = (document.getElementById('child-name') as HTMLInputElement)?.value?.trim();
        const quantityInput = (document.getElementById('child-quantity-l2') as HTMLInputElement)?.value;
        const unit = (document.getElementById('child-unit-l2') as HTMLInputElement)?.value?.trim() ?? '';
        const quantityRaw = quantityInput !== '' && quantityInput != null ? parseFloat(quantityInput) : 0;
        const quantity = Math.round(quantityRaw * 100) / 100;
        const workerPtg = (document.getElementById('add-child-worker-ptg') as HTMLInputElement)?.checked;
        const workerContractor = (document.getElementById('add-child-worker-contractor') as HTMLInputElement)?.checked;
        const supplierId = (document.getElementById('child-supplier-id') as HTMLInputElement)?.value?.trim() ?? '';
        const supplierName = (document.getElementById('child-supplier-id') as HTMLInputElement)?.getAttribute('data-supplier-name') ?? '';

        if (!no || !name) {
          Swal.showValidationMessage('กรุณาระบุ No. และชื่อรายการ');
          return false;
        }

        if (workerContractor && !supplierId) {
          Swal.showValidationMessage('กรุณาเลือก Supplier เมื่อระบุเป็นบริษัทผู้รับเหมา');
          return false;
        }

        return { no, name, quantity, unit, workerPtg, workerContractor, supplierId, supplierName };
      },
    });

    if (!formValues) return;
    const descParts: string[] = [];
    if (formValues.workerPtg) descParts.push('ใช้พนักงานของ PTG');
    if (formValues.workerContractor) {
      descParts.push('บริษัทผู้รับเหมา');
      if (formValues.supplierName && formValues.supplierName !== 'เลือก Supplier') {
        descParts.push(`(${formValues.supplierName})`);
      }
    }
    const newChild: ChildItem = {
      id: `child-${Date.now()}`,
      itemNo: formValues.no,
      name: formValues.name,
      quantity: formValues.quantity ?? 0,
      unit: formValues.unit ?? '',
      pricePerUnit: 0,
      total: 0,
      laborPricePerUnit: 0,
      laborTotal: 0,
      sumAllTotal: 0,
      description: descParts.join(' '),
      supplierId: formValues.workerContractor ? formValues.supplierId : '',
      supplierName: formValues.workerContractor ? formValues.supplierName : '',
      children: [],
    };

    // call api add-boq-l2 (payload structure aligned with edit-boq-l2)
    const serviceReqId = repairRequestData?.serviceReq_id || id;
    await callApi<any>('/v1/boq-upload-excel/add-boq-l2', 'POST', {
      serviceReq_id: serviceReqId,
      mainCate_id: parent.mainCateId,
      cateL1_id: section.cateL1Id ?? extractNumericIdFromPrefixedId(section.id, 'section-'),
      mainCate_no: normalizeNoWithTrailingDot(formValues.no),
      cate_name: formValues.name,
      quantityL2: formValues.quantity ?? 0,
      unitL2: formValues.unit ?? '',
      is_responsible_ptg: formValues.workerPtg ? 1 : 0,
      is_responsible_supplier: formValues.workerContractor ? 1 : 0,
      supplier_id: formValues.workerContractor ? formValues.supplierId : '',
      supplierName: (formValues.workerContractor && formValues.supplierName !== 'เลือก Supplier') ? formValues.supplierName : '',
    }).then(res => {

      setProjectItems(prev =>
        prev.map(p => (p.id === parent.id
          ? { ...p, children: p.children.map((sec: SectionItem) => sec.id === section.id ? { ...sec, children: [...sec.children, newChild] } : sec) }
          : p)),
      );
      Swal.fire('เพิ่มรายการสำเร็จ!', '', 'success');
      fetchBoqSumAllOnInit();
    }).catch(err => {
      console.error("error : ", err)
      Swal.fire('เพิ่มรายการไม่สำเร็จ!', err?.message || 'ไม่สามารถเพิ่มรายการได้', 'error');
    });

  };

  // แก้ไข Section (cateL1)
  const handleEditSectionItem = async (parent: ParentItem, section: SectionItem) => {
    const { value: formValues } = await Swal.fire({
      title: 'แก้ไขหมวดงาน',
      html: `
        <div style="text-align: left;">
          <div class="form-group flex gap-4 mt-4">
            <div class="flex flex-col gap-1" style="width: 35%;">
              <label class="form-label">เลขที่ <span style="color: #ef4444;">*</span></label>
              <input id="section-no" class="compact-input" value="${String(section.itemNo ?? '').replace(/"/g, '&quot;')}" />
            </div>
            <div class="flex flex-col gap-1" style="flex: 1;">
              <label class="form-label">ชื่อหมวด <span style="color: #ef4444;">*</span></label>
              <input id="section-name" class="compact-input" value="${String(section.name ?? '').replace(/"/g, '&quot;')}" />
            </div>
          </div>
        </div>
      `,
      width: '500px',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'บันทึก',
      cancelButtonText: 'ยกเลิก',
      preConfirm: () => {
        const no = (document.getElementById('section-no') as HTMLInputElement)?.value?.trim();
        const name = (document.getElementById('section-name') as HTMLInputElement)?.value?.trim();
        if (!no || !name) {
          Swal.showValidationMessage('กรุณาระบุเลขที่และชื่อหมวด');
          return false;
        }
        return { no, name };
      },
    });
    if (!formValues) return;
    const serviceReqId = repairRequestData?.serviceReq_id || id;
    const cateL1Id = section.cateL1Id ?? extractNumericIdFromPrefixedId(section.id, 'section-');
    if (serviceReqId && cateL1Id) {
      try {
        await callApi<any>('/v1/boq-upload-excel/edit-boq-l1', 'POST', {
          cateL1_id: cateL1Id,
          mainCateL1_no: normalizeNoWithTrailingDot(formValues.no),
          cateL1_name: formValues.name,
        });
        await refreshBoqByServiceReqId(serviceReqId);
        Swal.fire('บันทึกสำเร็จ!', '', 'success');
      } catch (err: any) {
        Swal.fire('บันทึกไม่สำเร็จ', err?.message || 'เกิดข้อผิดพลาด', 'error');
      }
    } else {
      setProjectItems(prev =>
        prev.map(p => (p.id === parent.id
          ? { ...p, children: p.children.map((sec: SectionItem) => sec.id === section.id ? { ...sec, itemNo: formValues.no, name: formValues.name } : sec) }
          : p)),
      );
      Swal.fire('บันทึกสำเร็จ!', '', 'success');
    }
  };

  const normalizeNoWithTrailingDot = (no: string): string => {
    const trimmed = String(no ?? '').trim();
    if (!trimmed) return '';
    const withoutTrailingDots = trimmed.replace(/\.+$/, '');
    return `${withoutTrailingDots}.`;
  };

  // ==================== Functions สำหรับจัดการ Child Items ====================

  // เพิ่ม Grandchild Item ใหม่ (Level 3)
  const handleAddChildItem = async (parent: ParentItem, child: ChildItem) => {
    // เก็บ username ไว้สำหรับใช้ใน fetchSuppliers
    const currentUsername = user?.username || user?.user_name || '';

    // เริ่มต้นด้วย array ว่าง - ไม่โหลดข้อมูลมาก่อน ต้องพิมพ์อย่างน้อย 3 ตัวอักษรก่อนถึงจะยิง API
    const partOptions: { value: string; label: string; displayLabel: string; unitText: string; iumCode: string; tier: any }[] = [];

    const { value: formValues } = await Swal.fire({
      title: `เพิ่มรายการ - ${child.name}`,
      html: `
                <div style="text-align: left;">
                    <h2 style="color: #059669; margin-bottom: 16px;">${child.itemNo} ${child.name}</h2>

                    <div class="form-group">
                        <label class="form-label">รายการ/สินค้าบริษัท <span style="color: #ef4444;">*</span></label>
                        <div id="child-company-select" style="position: relative; min-width: 0; max-width: 100%; pointer-events: none; opacity: 0.7;">
                            <input type="hidden" id="child-company" value="" />
                            <div
                                id="child-company-selected"
                                style="
                                    width: 100%;
                                    max-width: 100%;
                                    padding: 3px 12px;
                                    border: 2px solid #d1d5db;
                                    border-radius: 0.75rem;
                                    background: #e5e7eb;
                                    min-height: 44px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: space-between;
                                    color: #6b7280;
                                    cursor: not-allowed;
                                    box-sizing: border-box;
                                    font-size: 14px;
                                    line-height: 1.25;
                                    overflow: hidden;
                                    white-space: nowrap;
                                    flex-wrap: nowrap;
                                "
                            >
                                <span id="child-company-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือกรายการ/สินค้าบริษัท</span>
                                <span style="display:flex; align-items:center; gap:12px; flex-shrink: 0;">
                                    <button
                                        type="button"
                                        id="child-company-clear"
                                        aria-label="clear"
                                        style="
                                            width: 28px;
                                            height: 28px;
                                            border-radius: 9999px;
                                            border: none;
                                            background: transparent;
                                            color: #9ca3af;
                                            cursor: pointer;
                                            display: none;
                                            font-size: 16px;
                                            line-height: 28px;
                                        "
                                    >×</button>
                                    <span id="child-company-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                </span>
                            </div>
                            <div
                                id="child-company-dropdown"
                                style="
                                    position: absolute;
                                    top: calc(100% + 6px);
                                    left: 0;
                                    right: 0;
                                    background: #ffffff;
                                    border: 1px solid #e5e7eb;
                                    border-radius: 0.75rem;
                                    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                    z-index: 999999999;
                                    display: none;
                                    overflow: hidden;
                                "
                            >
                                <div style="padding: 10px;">
                                    <input
                                        id="child-company-search"
                                        placeholder="ค้นหา..."
                                        style="
                                            width: 100%;
                                            padding: 10px 12px;
                                            border: 2px solid #3b82f6;
                                            border-radius: 0.75rem;
                                            outline: none;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    />
                                </div>
                                <div id="child-company-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
                            <label class="form-label" style="margin: 0;">ชื่อรายการย่อย <span style="color: #ef4444;">*</span></label>
                            <label style="display: flex; align-items: center; gap: 6px; margin: 0; cursor: pointer; white-space: nowrap;">
                                <input type="checkbox" id="child-is-other" style="width: 16px; height: 16px; cursor: pointer;" />
                                <span style="font-size: 14px;">Other</span>
                            </label>
                        </div>
                        <input id="child-name" class="compact-input" placeholder="ระบุชื่อรายการย่อย" />
                    </div>
                    

                    <div class="form-group">
            <div class="form-group">
                            <label class="form-label">รหัสสินค้า <span style="color: #ef4444;">*</span></label>
                            <div id="child-part-select" style="position: relative; min-width: 0; max-width: 100%;">
                                <input type="hidden" id="child-code" value="" />
                                <div
                                    id="child-code-selected"
                                    style="
                                        width: 100%;
                                        max-width: 100%;
                                        padding: 3px 12px;
                                        border: 2px solid #d1d5db;
                                        border-radius: 0.75rem;
                                        background: #ffffff;
                                        min-height: 44px;
                                        display: flex;
                                        align-items: center;
                                        justify-content: space-between;
                                        color: #6b7280;
                                        cursor: pointer;
                                        box-sizing: border-box;
                                        font-size: 14px;
                                        line-height: 1.25;
                                    "
                                >
                                    <span id="child-code-selected-label" style="flex: 1; min-width: 0; display: inline-block; padding-right: 10px; word-wrap: break-word; overflow-wrap: break-word;">เลือก รหัสสินค้า</span>
                                    <span style="display:flex; align-items:center; gap:12px; flex-shrink: 0;">
                                        <button
                                            type="button"
                                            id="child-code-clear"
                                            aria-label="clear"
                                            style="
                                                width: 28px;
                                                height: 28px;
                                                border-radius: 9999px;
                                                border: none;
                                                background: transparent;
                                                color: #9ca3af;
                                                cursor: pointer;
                                                display: none;
                                                font-size: 16px;
                                                line-height: 28px;
                                            "
                                        >×</button>
                                        <span id="child-code-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                    </span>
                                </div>
                                <div
                                    id="child-code-dropdown"
                                    style="
                                        position: absolute;
                                        top: calc(100% + 6px);
                                        left: 0;
                                        right: 0;
                                        background: #ffffff;
                                        border: 1px solid #e5e7eb;
                                        border-radius: 0.75rem;
                                        box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                        z-index: 999999999;
                                        display: none;
                                        overflow: hidden;
                                    "
                                >
                                    <div style="padding: 10px;">
                                        <input
                                            id="child-code-search"
                                            placeholder="ค้นหา..."
                                            style="
                                                width: 100%;
                                                padding: 10px 12px;
                                                border: 2px solid #3b82f6;
                                                border-radius: 0.75rem;
                                                outline: none;
                                                box-sizing: border-box;
                                                font-size: 14px;
                                                line-height: 1.25;
                                            "
                                        />
                                    </div>
                                    <div id="child-code-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                </div>
                            </div>
                       </div>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px;">
                       
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="child-quantity" type="text" inputmode="decimal" class="compact-input" placeholder="0" value="0" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">สั่งซื้อไปแล้ว</label>
                            <input id="child-qty-ordered" type="text" inputmode="decimal" class="compact-input" placeholder="0" value="0" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">คงเหลือ</label>
                            <input id="child-qty-remaining" type="text" readonly tabindex="-1" class="compact-input" placeholder="0" value="0" style="background:#e5e7eb; cursor:not-allowed;" title="คำนวณจาก ปริมาณ − สั่งซื้อไปแล้ว" />
                        </div>
                        <div class="form-group">
                            <label class="form-label" id="child-unit-label">หน่วย</label>
                            <input id="child-unit" class="compact-input" placeholder="หน่วย" disabled />
                            <div id="child-unit-dropdown-container" style="display: none;">
                                <div id="child-unit-select" style="position: relative; min-width: 0; max-width: 100%;">
                                    <input type="hidden" id="child-unit-hidden" value="" />
                                    <div
                                        id="child-unit-selected"
                                        style="
                                            width: 100%;
                                            max-width: 100%;
                                            padding: 3px 12px;
                                            border: 2px solid #d1d5db;
                                            border-radius: 0.75rem;
                                            background: #ffffff;
                                            min-height: 44px;
                                            display: flex;
                                            align-items: center;
                                            justify-content: space-between;
                                            color: #6b7280;
                                            cursor: pointer;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    >
                                        <span id="child-unit-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือกหน่วย</span>
                                        <span id="child-unit-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                    </div>
                                    <div
                                        id="child-unit-dropdown"
                                        style="
                                            position: absolute;
                                            top: calc(100% + 6px);
                                            left: 0;
                                            right: 0;
                                            background: #ffffff;
                                            border: 1px solid #e5e7eb;
                                            border-radius: 0.75rem;
                                            box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                            z-index: 999999999;
                                            display: none;
                                            overflow: hidden;
                                        "
                                    >
                                        <div style="padding: 10px;">
                                            <input
                                                id="child-unit-search"
                                                placeholder="ค้นหา..."
                                                style="
                                                    width: 100%;
                                                    padding: 10px 12px;
                                                    border: 2px solid #3b82f6;
                                                    border-radius: 0.75rem;
                                                    outline: none;
                                                    box-sizing: border-box;
                                                    font-size: 14px;
                                                    line-height: 1.25;
                                                "
                                            />
                                        </div>
                                        <div id="child-unit-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Supplier <span style="color: #ef4444;">*</span></label>
                        <div id="child-supplier-select" style="position: relative; min-width: 0; max-width: 100%;">
                            <input type="hidden" id="child-supplier" value="" />
                            <div
                                id="child-supplier-selected"
                                style="
                                    width: 100%;
                                    max-width: 100%;
                                    padding: 3px 12px;
                                    border: 2px solid #d1d5db;
                                    border-radius: 0.75rem;
                                    background: #ffffff;
                                    min-height: 44px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: space-between;
                                    color: #6b7280;
                                    cursor: pointer;
                                    box-sizing: border-box;
                                    font-size: 14px;
                                    line-height: 1.25;
                                    overflow: hidden;
                                    white-space: nowrap;
                                    flex-wrap: nowrap;
                                "
                            >
                                <span id="child-supplier-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือก Supplier</span>
                                <span style="display:flex; align-items:center; gap:12px; flex-shrink: 0;">
                                    <button
                                        type="button"
                                        id="child-supplier-clear"
                                        aria-label="clear"
                                        style="
                                            width: 28px;
                                            height: 28px;
                                            border-radius: 9999px;
                                            border: none;
                                            background: transparent;
                                            color: #9ca3af;
                                            cursor: pointer;
                                            display: none;
                                            font-size: 16px;
                                            line-height: 28px;
                                        "
                                    >×</button>
                                    <span id="child-supplier-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                </span>
                            </div>
                            <div
                                id="child-supplier-dropdown"
                                style="
                                    position: absolute;
                                    top: calc(100% + 6px);
                                    left: 0;
                                    right: 0;
                                    background: #ffffff;
                                    border: 1px solid #e5e7eb;
                                    border-radius: 0.75rem;
                                    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                    z-index: 999999999;
                                    display: none;
                                    overflow: hidden;
                                "
                            >
                                <div style="padding: 10px;">
                                    <input
                                        id="child-supplier-search"
                                        placeholder="ค้นหา..."
                                        style="
                                            width: 100%;
                                            padding: 10px 12px;
                                            border: 2px solid #3b82f6;
                                            border-radius: 0.75rem;
                                            outline: none;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    />
                                </div>
                                <div id="child-supplier-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                            </div>
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title text-base">ค่าวัสดุ</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-price" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 12px 16px; margin-bottom: 8px;">
                            <div class="section-title text-base" style="margin: 0;">ราคาค่าแรง</div>
                            <label style="display: flex; align-items: center; gap: 6px; margin: 0; cursor: pointer; white-space: nowrap;">
                                <input type="checkbox" id="child-labor-responsible-ptg" style="width: 16px; height: 16px; cursor: pointer;" />
                                <span style="font-size: 14px;">คนงาน PTG</span>
                            </label>
                            <label style="display: flex; align-items: center; gap: 6px; margin: 0; cursor: pointer; white-space: nowrap;">
                                <input type="checkbox" id="child-labor-responsible-contractor" style="width: 16px; height: 16px; cursor: pointer;" />
                                <span style="font-size: 14px;">ผู้รับเหมา</span>
                            </label>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div class="form-group">
                                <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                                <input id="child-labor" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                            </div>
                            <div class="form-group">
                                <label class="form-label">หน่วย</label>
                                <div id="labor-unit-select" style="position: relative; min-width: 0; max-width: 100%;">
                                    <input type="hidden" id="labor_unit" value="" />
                                    <div
                                        id="labor-unit-selected"
                                        style="
                                            width: 100%;
                                            max-width: 100%;
                                            padding: 3px 12px;
                                            border: 2px solid #d1d5db;
                                            border-radius: 0.75rem;
                                            background: #ffffff;
                                            min-height: 44px;
                                            display: flex;
                                            align-items: center;
                                            justify-content: space-between;
                                            color: #6b7280;
                                            cursor: pointer;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    >
                                        <span id="labor-unit-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือกหน่วย</span>
                                        <span id="labor-unit-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                    </div>
                                    <div
                                        id="labor-unit-dropdown"
                                        style="
                                            position: absolute;
                                            top: calc(100% + 6px);
                                            left: 0;
                                            right: 0;
                                            background: #ffffff;
                                            border: 1px solid #e5e7eb;
                                            border-radius: 0.75rem;
                                            box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                            z-index: 999999999;
                                            display: none;
                                            overflow: hidden;
                                        "
                                    >
                                        <div style="padding: 10px;">
                                            <input
                                                id="labor-unit-search"
                                                placeholder="ค้นหา..."
                                                style="
                                                    width: 100%;
                                                    padding: 10px 12px;
                                                    border: 2px solid #3b82f6;
                                                    border-radius: 0.75rem;
                                                    outline: none;
                                                    box-sizing: border-box;
                                                    font-size: 14px;
                                                    line-height: 1.25;
                                                "
                                            />
                                        </div>
                                        <div id="labor-unit-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `,
      width: '700px',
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
      willClose: (popupEl) => {
        // cleanup event listeners ที่ผูกกับ document ตอนเปิด modal
        const p = popupEl as any;
        if (p?._onOutsidePointerDown) {
          document.removeEventListener('pointerdown', p._onOutsidePointerDown, true);
        }
        if (p?._onSupplierOutsidePointerDown) {
          document.removeEventListener('pointerdown', p._onSupplierOutsidePointerDown, true);
        }
        if (p?._onCompanyOutsidePointerDown) {
          document.removeEventListener('pointerdown', p._onCompanyOutsidePointerDown, true);
        }
        if (p?._onUnitOutsidePointerDown) {
          document.removeEventListener('pointerdown', p._onUnitOutsidePointerDown, true);
        }
        if (p?._onLaborUnitOutsidePointerDown) {
          document.removeEventListener('pointerdown', p._onLaborUnitOutsidePointerDown, true);
        }
        if (p?._onResize) {
          window.removeEventListener('resize', p._onResize);
        }
        if (p?._onLaborUnitResize) {
          window.removeEventListener('resize', p._onLaborUnitResize);
        }
        if (p?._onScroll) {
          window.removeEventListener('scroll', p._onScroll, true);
        }
        if (p?._onLaborUnitScroll) {
          window.removeEventListener('scroll', p._onLaborUnitScroll, true);
        }
        if (p?._detachDropdown) {
          p._detachDropdown();
        }
        if (p?._detachLaborUnitDropdown) {
          p._detachLaborUnitDropdown();
        }
      },
      didOpen: (popup) => {
        applyQuantityInputBehavior(popup.querySelector('#child-quantity') as HTMLInputElement | null);
        applyQuantityInputBehavior(popup.querySelector('#child-qty-ordered') as HTMLInputElement | null);
        // ให้ปุ่มบันทึกกดได้เสมอ แล้วใช้ validation message ใน preConfirm แทน
        const confirmButton = popup.querySelector('.swal2-confirm') as HTMLButtonElement | null;

        // Function เพื่อตรวจสอบว่าฟิลด์ required ครบหรือไม่
        const checkRequiredFields = () => {
          const nameInput = popup.querySelector('#child-name') as HTMLInputElement | null;
          const partNoInput = popup.querySelector('#child-code') as HTMLInputElement | null;
          const supplierInput = popup.querySelector('#child-supplier') as HTMLInputElement | null;
          const companyInput = popup.querySelector('#child-company') as HTMLInputElement | null;
          const isOtherCheckbox = popup.querySelector('#child-is-other') as HTMLInputElement | null;
          const isOther = isOtherCheckbox?.checked || false;

          const name = nameInput?.value?.trim() || '';
          const partNo = partNoInput?.value || '';
          const supplierId = supplierInput?.value || '';
          const companyId = companyInput?.value || '';

          // ถ้า Other ไม่ติ๊ก: ต้องมี name, partNo, supplierId, companyId
          // ถ้า Other ติ๊ก: ต้องมี name, supplierId (partNo และ companyId ไม่ต้อง)
          // หน่วยค่าแรงไม่บังคับ (มีตัวเลือก 'ไม่ระบุ')
          if (isOther) {
            return name && supplierId;
          } else {
            return name && partNo && supplierId && companyId;
          }
        };

        // คง helper นี้ไว้เพื่อไม่กระทบ event เดิม แต่ไม่ disable ปุ่มแล้ว
        const updateConfirmButton = () => {
          if (confirmButton) {
            confirmButton.disabled = false;
            confirmButton.style.opacity = '1';
            confirmButton.style.cursor = 'pointer';
          }
        };

        // ปุ่มบันทึกไม่ถูก disable แล้ว ให้ตรวจสอบตอนกดบันทึกใน preConfirm
        if (confirmButton) {
          confirmButton.disabled = false;
          confirmButton.style.opacity = '1';
          confirmButton.style.cursor = 'pointer';
        }

        const searchInput = popup.querySelector('#child-code-search') as HTMLInputElement | null;
        const listContainer = popup.querySelector('#child-code-list') as HTMLDivElement | null;
        const dropdown = popup.querySelector('#child-code-dropdown') as HTMLDivElement | null;
        const hiddenInput = popup.querySelector('#child-code') as HTMLInputElement | null;
        const selectedDisplay = popup.querySelector('#child-code-selected') as HTMLDivElement | null;
        const selectedLabelEl = popup.querySelector('#child-code-selected-label') as HTMLSpanElement | null;
        const clearBtn = popup.querySelector('#child-code-clear') as HTMLButtonElement | null;
        const arrowEl = popup.querySelector('#child-code-arrow') as HTMLSpanElement | null;
        const unitInput = popup.querySelector('#child-unit') as HTMLInputElement | null;
        const qtyInput = popup.querySelector('#child-quantity') as HTMLInputElement | null;
        const priceInput = popup.querySelector('#child-price') as HTMLInputElement | null;
        const laborInput = popup.querySelector('#child-labor') as HTMLInputElement | null;
        const laborUnitHiddenInput = popup.querySelector('#labor_unit') as HTMLInputElement | null;
        const laborUnitSelectedDisplay = popup.querySelector('#labor-unit-selected') as HTMLDivElement | null;
        const laborUnitSelectedLabelEl = popup.querySelector('#labor-unit-selected-label') as HTMLSpanElement | null;
        const laborUnitArrowEl = popup.querySelector('#labor-unit-arrow') as HTMLSpanElement | null;
        const laborUnitDropdown = popup.querySelector('#labor-unit-dropdown') as HTMLDivElement | null;
        const laborUnitSearchInput = popup.querySelector('#labor-unit-search') as HTMLInputElement | null;
        const laborUnitListContainer = popup.querySelector('#labor-unit-list') as HTMLDivElement | null;

        if (!searchInput || !listContainer || !dropdown || !hiddenInput || !selectedDisplay || !selectedLabelEl || !clearBtn || !arrowEl) return;

        // กันกรอกค่าติดลบในช่องตัวเลข
        const preventNegative = (el: HTMLInputElement | null) => {
          if (!el) return;
          el.setAttribute('min', '0');
          el.addEventListener('keydown', (ev: KeyboardEvent) => {
            if (ev.key === '-' || ev.key === 'Minus') {
              ev.preventDefault();
            }
          });
          el.addEventListener('input', () => {
            // ลบเครื่องหมายลบออก และ clamp ค่า < 0 เป็น 0
            if (el.value.includes('-')) {
              el.value = el.value.replace(/-/g, '');
            }
            const n = parseFloat(el.value);
            if (!Number.isNaN(n) && n < 0) {
              el.value = '0';
            }
          });
        };
        preventNegative(qtyInput);
        preventNegative(popup.querySelector('#child-qty-ordered') as HTMLInputElement | null);
        preventNegative(priceInput);
        preventNegative(laborInput);

        const onQtyOrOrderedInput = () => syncLv3QtyBalanceFields(popup);
        qtyInput?.addEventListener('input', onQtyOrOrderedInput);
        popup.querySelector('#child-qty-ordered')?.addEventListener('input', onQtyOrOrderedInput);
        syncLv3QtyBalanceFields(popup);

        const laborPtgCb = popup.querySelector('#child-labor-responsible-ptg') as HTMLInputElement | null;
        const laborContractorCb = popup.querySelector('#child-labor-responsible-contractor') as HTMLInputElement | null;
        if (laborPtgCb && laborContractorCb) {
          laborPtgCb.addEventListener('change', () => {
            if (laborPtgCb.checked) laborContractorCb.checked = false;
          });
          laborContractorCb.addEventListener('change', () => {
            if (laborContractorCb.checked) laborPtgCb.checked = false;
          });
        }

        let selectedValue = '';
        let selectedLabel = 'เลือก รหัสสินค้า';
        let filteredOptions = [...partOptions];
        let isOpen = false;

        const shortenSelectedLabel = (fullLabel: string): string => {
          const full = (fullLabel ?? '').trim();
          if (!full) return 'เลือก รหัสสินค้า';

          // ต้องการให้สั้นมาก เช่น "4370(E307..."
          // เลือกใช้ partNum (ก่อน " - ") ถ้ามี ไม่งั้นใช้ทั้ง string
          const firstPart = full.split(' - ')[0]?.trim() || full;
          const maxChars = 10;
          if (firstPart.length <= maxChars) return firstPart;
          return `${firstPart.slice(0, maxChars).trim()}...`;
        };

        const setSelected = (value: string, label: string, unitText?: string, iumCode?: string, tier?: string) => {
          selectedValue = value;
          selectedLabel = label || 'เลือก รหัสสินค้า';
          hiddenInput.value = selectedValue;
          hiddenInput.setAttribute('data-ium', selectedValue ? (iumCode || '') : '');
          hiddenInput.setAttribute('data-tier', selectedValue ? (tier || '') : '');
          // เก็บชื่อสินค้า (partName) แยกจาก label เพื่อใช้ส่งเข้า API
          let partName = '';
          const rawLabel = label || '';
          const pipeIndex = rawLabel.indexOf('|');
          if (pipeIndex >= 0) {
            partName = rawLabel.slice(pipeIndex + 1).trim();
          } else {
            const dashIndex = rawLabel.indexOf('-');
            if (dashIndex >= 0) {
              partName = rawLabel.slice(dashIndex + 1).trim();
            }
          }
          hiddenInput.setAttribute('data-part-name', selectedValue ? partName : '');
          // แสดงข้อความทั้งหมดไม่ตัดทอน
          selectedLabelEl.textContent = selectedValue ? selectedLabel : 'เลือก รหัสสินค้า';
          selectedLabelEl.style.color = selectedValue ? '#111827' : '#6b7280';
          clearBtn.style.display = selectedValue ? 'inline-block' : 'none';
          // tooltip เวลา hover (ให้เห็นชื่อเต็ม)
          const titleVal = selectedValue ? selectedLabel : '';

          selectedLabelEl.title = titleVal;
          selectedDisplay.title = titleVal;

          // เติมหน่วยให้อัตโนมัติถ้ามี
          if (unitInput) {
            unitInput.value = selectedValue ? (unitText || '') : '';
          }

          // Update confirm button state
          updateConfirmButton();
        };

        // ทำให้ dropdown ไม่โดนทับ/ไม่ถูก clip: ตอนเปิดย้าย dropdown ไปอยู่ที่ body + position fixed
        const originalDropdownParent = dropdown.parentElement;
        const originalDropdownNextSibling = dropdown.nextSibling;
        const positionDropdown = () => {
          const rect = selectedDisplay.getBoundingClientRect();
          dropdown.style.position = 'fixed';
          dropdown.style.top = `${rect.bottom + 6}px`;
          dropdown.style.left = `${rect.left}px`;
          dropdown.style.width = `${rect.width}px`;
          dropdown.style.zIndex = '999999999';
        };
        const attachDropdownToBody = () => {
          if (dropdown.parentElement !== document.body) {
            document.body.appendChild(dropdown);
          }
          positionDropdown();
        };
        const detachDropdown = () => {
          // คืน dropdown กลับที่เดิม เพื่อไม่ให้ DOM เพี้ยนเมื่อปิด modal
          if (originalDropdownParent && dropdown.parentElement === document.body) {
            if (originalDropdownNextSibling && originalDropdownParent.contains(originalDropdownNextSibling)) {
              originalDropdownParent.insertBefore(dropdown, originalDropdownNextSibling);
            } else {
              originalDropdownParent.appendChild(dropdown);
            }
          }
          dropdown.style.position = 'absolute';
          dropdown.style.top = 'calc(100% + 6px)';
          dropdown.style.left = '0';
          dropdown.style.right = '0';
          dropdown.style.width = '';
          dropdown.style.zIndex = '1000';
        };

        const handleWindowReposition = () => {
          if (isOpen) positionDropdown();
        };
        // expose cleanup hooks
        (popup as any)._detachDropdown = detachDropdown;
        (popup as any)._onResize = handleWindowReposition;
        (popup as any)._onScroll = handleWindowReposition;

        const setOpen = (open: boolean) => {
          isOpen = open;
          dropdown.style.display = open ? 'block' : 'none';
          selectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
          arrowEl.textContent = open ? '▴' : '▾';
          if (open) {
            attachDropdownToBody();
            window.addEventListener('resize', handleWindowReposition);
            window.addEventListener('scroll', handleWindowReposition, true);
            searchInput.focus();
          } else {
            window.removeEventListener('resize', handleWindowReposition);
            window.removeEventListener('scroll', handleWindowReposition, true);
            detachDropdown();
          }
        };

        // ฟังก์ชัน render list
        const renderList = () => {
          listContainer.innerHTML = '';

          if (filteredOptions.length === 0) {
            const noResult = document.createElement('div');
            noResult.style.padding = '10px 14px';
            noResult.style.color = '#6b7280';
            noResult.style.fontSize = '14px';
            noResult.style.lineHeight = '1.25';
            noResult.textContent = 'ไม่พบข้อมูล';
            listContainer.appendChild(noResult);
            return;
          }

          filteredOptions.forEach((option) => {
            const item = document.createElement('div');
            item.style.padding = '8px 12px';
            item.style.cursor = 'pointer';
            item.style.borderRadius = '10px';
            item.style.margin = '0 10px';
            item.style.fontSize = '14px';
            item.style.lineHeight = '1.25';
            item.textContent = option.displayLabel || option.label;

            if (option.value === selectedValue) {
              item.style.backgroundColor = '#3b82f6';
              item.style.color = 'white';
            } else {
              item.style.backgroundColor = 'white';
              item.style.color = '#111827';
            }

            item.addEventListener('mouseenter', () => {
              if (option.value !== selectedValue) {
                item.style.backgroundColor = '#eff6ff';
              }
            });

            item.addEventListener('mouseleave', () => {
              if (option.value !== selectedValue) {
                item.style.backgroundColor = 'white';
              }
            });

            item.addEventListener('click', () => {
              setSelected(option.value, option.label, option.unitText, option.iumCode, option.tier);
              setOpen(false);
            });

            listContainer.appendChild(item);
          });
        };

        // เปิด/ปิด dropdown เมื่อคลิกที่ selected display
        selectedDisplay.addEventListener('click', (e) => {
          e.stopPropagation();
          setOpen(!isOpen);
        });

        // Search functionality with API call when typing at least 3 characters
        let searchTimeout: NodeJS.Timeout | null = null;
        let isSearching = false;

        searchInput.addEventListener('input', async () => {
          const term = searchInput.value.trim();
          const termLower = term.toLowerCase();

          // Clear previous timeout
          if (searchTimeout) {
            clearTimeout(searchTimeout);
          }

          // ถ้าน้อยกว่า 3 ตัวอักษร: แสดงข้อความแจ้งเตือน ไม่ยิง API
          if (term.length < 3) {
            filteredOptions = [];
            const messageDiv = document.createElement('div');
            messageDiv.style.padding = '10px 14px';
            messageDiv.style.color = '#6b7280';
            messageDiv.style.fontSize = '14px';
            messageDiv.style.textAlign = 'center';
            messageDiv.textContent = term.length > 0
              ? 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษร'
              : 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา';
            listContainer.innerHTML = '';
            listContainer.appendChild(messageDiv);
            return;
          }

          // Show loading state
          if (!isSearching) {
            isSearching = true;
            const loadingDiv = document.createElement('div');
            loadingDiv.id = 'search-loading';
            loadingDiv.style.padding = '10px 14px';
            loadingDiv.style.color = '#6b7280';
            loadingDiv.style.fontSize = '14px';
            loadingDiv.style.textAlign = 'center';
            loadingDiv.textContent = 'กำลังค้นหา...';
            listContainer.innerHTML = '';
            listContainer.appendChild(loadingDiv);
          }

          // Debounce: wait 500ms before calling API
          searchTimeout = setTimeout(async () => {
            try {
              // Call API with searchTerm - ใช้ companyCodeRef.current เพื่อให้ได้ค่าใหม่ล่าสุด
              const currentCompanyCode = companyCodeRef.current || 'PTG24';
              const searchResults = await loadPartsWithSearch(term, currentCompanyCode);

              // Convert search results to options format
              const searchPartOptions = searchResults
                .map((p: PartItem) => {
                  const code = p.partNum?.trim() ?? p.partNo ?? p.code ?? p.itemCode ?? '';
                  const name = p.partDescription?.trim() ?? p.partName ?? p.name ?? p.itemName ?? '';
                  if (!code) return null;
                  const label = name ? `${code} - ${name}` : code;
                  const displayLabel = name ? `${code} | ${name}` : code;
                  const unitText = (p.uomDesc ?? p.ium ?? p.uom ?? '').trim();
                  const iumCode = (p.ium ?? '').trim() || (p.uom ?? '').trim();
                  const tier = p.xGroup_c ?? p.tier ?? '';
                  return { value: code, label, displayLabel, unitText, iumCode, tier };
                })
                .filter((item): item is { value: string; label: string; displayLabel: string; unitText: string; iumCode: string; tier: any } => item !== null);

              // Filter by search term (client-side filter for additional matching)
              filteredOptions = searchPartOptions.filter(opt =>
                (opt.displayLabel || opt.label).toLowerCase().includes(termLower) ||
                opt.value.toLowerCase().includes(termLower)
              );

              // Update partOptions to include search results
              partOptions.length = 0;
              partOptions.push(...searchPartOptions);

              renderList();
              setOpen(true);
            } catch (error) {
              console.error('Error searching parts:', error);
              filteredOptions = [];
              renderList();
            } finally {
              isSearching = false;
            }
          }, 500);
        });

        // clear selected
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setSelected('', 'เลือก รหัสสินค้า', '', '');
          searchInput.value = '';
          filteredOptions = [];
          const messageDiv = document.createElement('div');
          messageDiv.style.padding = '10px 14px';
          messageDiv.style.color = '#6b7280';
          messageDiv.style.fontSize = '14px';
          messageDiv.style.textAlign = 'center';
          messageDiv.textContent = 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา';
          listContainer.innerHTML = '';
          listContainer.appendChild(messageDiv);
          setOpen(true);
        });

        // ปิด dropdown เมื่อคลิก "นอก dropdown" (แม้จะยังอยู่ใน modal)
        // ใช้ pointerdown + capture เพื่อให้ทำงานแม้ element อื่น stopPropagation
        const onOutsidePointerDown = (e: Event) => {
          if (!isOpen) return;
          const target = e.target as Node | null;
          if (!target) return;
          // ถ้าคลิกบนกล่องเลือก หรือใน dropdown panel ให้ถือว่าไม่ใช่นอก
          if (selectedDisplay.contains(target) || dropdown.contains(target)) {
            return;
          }
          setOpen(false);
        };
        document.addEventListener('pointerdown', onOutsidePointerDown, true);
        (popup as any)._onOutsidePointerDown = onOutsidePointerDown;

        // Initial render - แสดงข้อความแจ้งเตือน
        filteredOptions = [];
        const initialMessageDiv = document.createElement('div');
        initialMessageDiv.style.padding = '10px 14px';
        initialMessageDiv.style.color = '#6b7280';
        initialMessageDiv.style.fontSize = '14px';
        initialMessageDiv.style.textAlign = 'center';
        initialMessageDiv.textContent = 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา';
        listContainer.innerHTML = '';
        listContainer.appendChild(initialMessageDiv);
        setSelected('', 'เลือก รหัสสินค้า', '');
        setOpen(false);

        // ========== Supplier Dropdown Logic ==========
        const supplierSearchInput = popup.querySelector('#child-supplier-search') as HTMLInputElement | null;
        const supplierListContainer = popup.querySelector('#child-supplier-list') as HTMLDivElement | null;
        const supplierDropdown = popup.querySelector('#child-supplier-dropdown') as HTMLDivElement | null;
        const supplierHiddenInput = popup.querySelector('#child-supplier') as HTMLInputElement | null;
        const supplierSelectedDisplay = popup.querySelector('#child-supplier-selected') as HTMLDivElement | null;
        const supplierSelectedLabelEl = popup.querySelector('#child-supplier-selected-label') as HTMLSpanElement | null;
        const supplierClearBtn = popup.querySelector('#child-supplier-clear') as HTMLButtonElement | null;
        const supplierArrowEl = popup.querySelector('#child-supplier-arrow') as HTMLSpanElement | null;

        if (!supplierSearchInput || !supplierListContainer || !supplierDropdown || !supplierHiddenInput || !supplierSelectedDisplay || !supplierSelectedLabelEl || !supplierClearBtn || !supplierArrowEl) {
          // ถ้าไม่มี supplier elements ก็ข้ามไป
        } else {
          // Function สำหรับเรียก API supplier
          const fetchSuppliers = async (searchText: string = '') => {
            try {
              // ใช้ username ที่เก็บไว้จาก closure
              if (!currentUsername) {
                console.error('No username found');
                return [];
              }

              const tokenVal = encrypt(currentUsername);

              // เรียก API เพื่อแปลง tokenVal เป็น token จริง
              const authResponse = await fetch(
                `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
                {
                  method: 'POST',
                  headers: {
                    accept: '*/*',
                  },
                }
              );

              if (!authResponse.ok) {
                throw new Error(`Failed to get auth token: ${authResponse.status}`);
              }

              const authData = await authResponse.json();
              const actualToken = authData?.results?.token;

              if (!actualToken) {
                throw new Error('Token not found in auth response');
              }

              // ใช้ companyCodeRef.current เพื่อให้ได้ค่าใหม่ล่าสุด
              const currentCompanyCode = companyCodeRef.current || 'PTG24';
              const url = `${APPROVAL_API_BASE_URL}/v1/supplier/supplierActive/${currentCompanyCode}`;

              const response = await fetch(url, {
                method: 'POST',
                headers: {
                  accept: '*/*',
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${actualToken}`
                },
                body: JSON.stringify({
                  page: 1,
                  pageSize: 100,
                  searchText: searchText,
                  vendorID: '',
                  dateStart: '',
                  dateEnd: ''
                })
              });

              if (!response.ok) {
                throw new Error('Failed to fetch suppliers');
              }

              const data = await response.json();
              if (data.status === 'success' && Array.isArray(data.results)) {
                const mapped = data.results.map((item: any) => ({
                  value: item.vendorID || '',
                  label: item.vendorID + ' | ' + item.name || '',
                  tier: item.xGroup_c || ''
                })).filter((item: any) => item.value && item.label);
                return [{ value: '00000000', label: '00000000 | ไม่ระบุ', tier: '' }, ...mapped];
              }
              return [{ value: '00000000', label: '00000000 | ไม่ระบุ', tier: '' }];
            } catch (error) {
              console.error('Error fetching suppliers:', error);
              return [{ value: '00000000', label: '00000000 | ไม่ระบุ', tier: '' }];
            }
          };

          let supplierSelectedValue = '';
          let supplierSelectedLabel = 'เลือก Supplier';
          let supplierOptions: Array<{ value: string; label: string; tier: any }> = [];
          let supplierFilteredOptions: Array<{ value: string; label: string; tier: any }> = [];
          let isSupplierOpen = false;
          let supplierLoading = false;

          const supplierSetSelected = (value: string, label: string, tier?: string) => {
            supplierSelectedValue = value;
            supplierSelectedLabel = label || 'เลือก Supplier';
            supplierHiddenInput.value = supplierSelectedValue;
            // เก็บเฉพาะชื่อ (ตัด "vendorID | " ออก) ใน data-supplier-name
            const supplierCleanName = supplierSelectedLabel.includes('|') ? supplierSelectedLabel.split('|')[1].trim() : supplierSelectedLabel;
            supplierHiddenInput.setAttribute('data-supplier-name', supplierCleanName);
            supplierHiddenInput.setAttribute('data-tier', tier || '');
            supplierSelectedLabelEl.textContent = supplierSelectedValue ? supplierSelectedLabel : 'เลือก Supplier';
            supplierSelectedLabelEl.style.color = supplierSelectedValue ? '#111827' : '#6b7280';
            supplierClearBtn.style.display = supplierSelectedValue ? 'inline-block' : 'none';
            supplierSelectedLabelEl.title = supplierSelectedValue ? supplierSelectedLabel : '';
            supplierSelectedDisplay.title = supplierSelectedValue ? supplierSelectedLabel : '';

            // Update confirm button state
            updateConfirmButton();
          };

          const supplierPositionDropdown = () => {
            const rect = supplierSelectedDisplay.getBoundingClientRect();
            supplierDropdown.style.position = 'fixed';
            supplierDropdown.style.top = `${rect.bottom + 6}px`;
            supplierDropdown.style.left = `${rect.left}px`;
            supplierDropdown.style.width = `${rect.width}px`;
            supplierDropdown.style.zIndex = '999999999';
          };

          const supplierAttachDropdownToBody = () => {
            if (supplierDropdown.parentElement !== document.body) {
              document.body.appendChild(supplierDropdown);
            }
            supplierPositionDropdown();
          };

          const supplierDetachDropdown = () => {
            const originalParent = supplierDropdown.parentElement?.parentElement;
            if (originalParent && supplierDropdown.parentElement === document.body) {
              const supplierSelectDiv = popup.querySelector('#child-supplier-select');
              if (supplierSelectDiv) {
                supplierSelectDiv.appendChild(supplierDropdown);
              }
            }
            supplierDropdown.style.position = 'absolute';
            supplierDropdown.style.top = 'calc(100% + 6px)';
            supplierDropdown.style.left = '0';
            supplierDropdown.style.right = '0';
            supplierDropdown.style.width = '';
            supplierDropdown.style.zIndex = '1000';
          };

          const supplierHandleWindowReposition = () => {
            if (isSupplierOpen) supplierPositionDropdown();
          };

          const supplierSetOpen = (open: boolean) => {
            isSupplierOpen = open;
            supplierDropdown.style.display = open ? 'block' : 'none';
            supplierSelectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
            supplierArrowEl.textContent = open ? '▴' : '▾';
            if (open) {
              supplierAttachDropdownToBody();
              window.addEventListener('resize', supplierHandleWindowReposition);
              window.addEventListener('scroll', supplierHandleWindowReposition, true);
              supplierSearchInput.focus();
            } else {
              window.removeEventListener('resize', supplierHandleWindowReposition);
              window.removeEventListener('scroll', supplierHandleWindowReposition, true);
              supplierDetachDropdown();
            }
          };

          const supplierRenderList = () => {
            supplierListContainer.innerHTML = '';

            if (supplierLoading) {
              const loading = document.createElement('div');
              loading.style.padding = '10px 14px';
              loading.style.color = '#6b7280';
              loading.style.fontSize = '14px';
              loading.style.textAlign = 'center';
              loading.textContent = 'กำลังโหลด...';
              supplierListContainer.appendChild(loading);
              return;
            }

            if (supplierFilteredOptions.length === 0) {
              const noResult = document.createElement('div');
              noResult.style.padding = '10px 14px';
              noResult.style.color = '#6b7280';
              noResult.style.fontSize = '14px';
              noResult.style.lineHeight = '1.25';
              noResult.textContent = 'ไม่พบข้อมูล';
              supplierListContainer.appendChild(noResult);
              return;
            }

            supplierFilteredOptions.forEach((option) => {
              const item = document.createElement('div');
              item.style.padding = '8px 12px';
              item.style.cursor = 'pointer';
              item.style.borderRadius = '10px';
              item.style.margin = '0 10px';
              item.style.fontSize = '14px';
              item.style.lineHeight = '1.25';
              item.textContent = option.label;

              if (option.value === supplierSelectedValue) {
                item.style.backgroundColor = '#3b82f6';
                item.style.color = 'white';
              } else {
                item.style.backgroundColor = 'white';
                item.style.color = '#111827';
              }

              item.addEventListener('mouseenter', () => {
                if (option.value !== supplierSelectedValue) {
                  item.style.backgroundColor = '#eff6ff';
                }
              });

              item.addEventListener('mouseleave', () => {
                if (option.value !== supplierSelectedValue) {
                  item.style.backgroundColor = 'white';
                }
              });

              item.addEventListener('click', () => {
                supplierSetSelected(option.value, option.label, option.tier);
                supplierSetOpen(false);
              });

              supplierListContainer.appendChild(item);
            });
          };

          // Load suppliers on open
          const loadSuppliers = async (searchText: string = '') => {
            supplierLoading = true;
            supplierRenderList();
            supplierOptions = await fetchSuppliers(searchText);
            supplierFilteredOptions = [...supplierOptions];
            supplierLoading = false;
            supplierRenderList();
          };

          supplierSelectedDisplay.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!isSupplierOpen && supplierOptions.length === 0) {
              loadSuppliers();
            }
            supplierSetOpen(!isSupplierOpen);
          });

          supplierSearchInput.addEventListener('input', async () => {
            const term = supplierSearchInput.value.trim();
            supplierLoading = true;
            supplierRenderList();
            supplierOptions = await fetchSuppliers(term);
            supplierFilteredOptions = [...supplierOptions];
            supplierLoading = false;
            supplierRenderList();
            supplierSetOpen(true);
          });

          supplierClearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            supplierSetSelected('', 'เลือก Supplier');
            supplierHiddenInput.removeAttribute('data-supplier-name');
            supplierSearchInput.value = '';
            supplierFilteredOptions = [...supplierOptions];
            supplierRenderList();
            supplierSetOpen(true);
          });

          const supplierOnOutsidePointerDown = (e: Event) => {
            if (!isSupplierOpen) return;
            const target = e.target as Node | null;
            if (!target) return;
            if (supplierSelectedDisplay.contains(target) || supplierDropdown.contains(target)) {
              return;
            }
            supplierSetOpen(false);
          };
          document.addEventListener('pointerdown', supplierOnOutsidePointerDown, true);
          (popup as any)._onSupplierOutsidePointerDown = supplierOnOutsidePointerDown;

          supplierSetSelected('', 'เลือก Supplier');
          supplierSetOpen(false);
        }

        // ========== Company Dropdown Logic ==========
        const companySearchInput = popup.querySelector('#child-company-search') as HTMLInputElement | null;
        const companyListContainer = popup.querySelector('#child-company-list') as HTMLDivElement | null;
        const companyDropdown = popup.querySelector('#child-company-dropdown') as HTMLDivElement | null;
        const companyHiddenInput = popup.querySelector('#child-company') as HTMLInputElement | null;
        const companySelectedDisplay = popup.querySelector('#child-company-selected') as HTMLDivElement | null;
        const companySelectedLabelEl = popup.querySelector('#child-company-selected-label') as HTMLSpanElement | null;
        const companyClearBtn = popup.querySelector('#child-company-clear') as HTMLButtonElement | null;
        const companyArrowEl = popup.querySelector('#child-company-arrow') as HTMLSpanElement | null;

        if (!companySearchInput || !companyListContainer || !companyDropdown || !companyHiddenInput || !companySelectedDisplay || !companySelectedLabelEl || !companyClearBtn || !companyArrowEl) {
          // ถ้าไม่มี company elements ก็ข้ามไป
        } else {
          // Function สำหรับเรียก API company
          const fetchCompanies = async (searchText: string = '') => {
            try {
              const companies = await fetchCompaniesData(searchText);
              return companies;
            } catch (error) {
              console.error('Error fetching companies:', error);
              return [];
            }
          };

          let companySelectedValue = '';
          let companySelectedLabel = 'เลือกรายการ/สินค้าบริษัท';
          let companyOptions: Array<{ value: string; label: string }> = [];
          let companyFilteredOptions: Array<{ value: string; label: string }> = [];
          let isCompanyOpen = false;
          let companyLoading = false;
          const defaultCompanyId = employeeInfo?.company_id || '';
          const defaultCompanyName = employeeInfo?.company_name || '';

          const companySetSelected = (value: string, label: string) => {
            const previousValue = companySelectedValue;
            companySelectedValue = value;
            companySelectedLabel = label || 'เลือกรายการ/สินค้าบริษัท';
            companyHiddenInput.value = companySelectedValue;
            // เก็บ companyName ใน data attribute เพื่อใช้ใน preConfirm
            companyHiddenInput.setAttribute('data-company-name', companySelectedLabel);
            companySelectedLabelEl.textContent = companySelectedValue ? companySelectedLabel : 'เลือกรายการ/สินค้าบริษัท';
            companySelectedLabelEl.style.color = companySelectedValue ? '#111827' : '#6b7280';
            // ซ่อนปุ่ม clear เสมอ (ไม่ให้เคลียร์ได้)
            companyClearBtn.style.display = 'none';
            companySelectedLabelEl.title = companySelectedValue ? companySelectedLabel : '';
            companySelectedDisplay.title = companySelectedValue ? companySelectedLabel : '';

            // ถ้าเปลี่ยน company ให้เคลียร์รหัสสินค้า
            if (value && previousValue && value !== previousValue) {
              const partSearchInput = popup.querySelector('#child-code-search') as HTMLInputElement | null;
              if (hiddenInput) hiddenInput.value = '';
              if (selectedLabelEl) {
                selectedLabelEl.textContent = 'เลือก รหัสสินค้า';
                selectedLabelEl.style.color = '#6b7280';
              }
              if (clearBtn) clearBtn.style.display = 'none';
              if (unitInput) unitInput.value = '';
              if (partSearchInput) partSearchInput.value = '';
            }

            // หา code จาก companiesMapRef และ set companyCode
            if (value) {
              const code = companiesMapRef.current.get(value) || 'PTG24';
              companyCodeRef.current = code;
              setCompanyCode(code);
            }

            // Update confirm button state
            updateConfirmButton();
          };

          const companyPositionDropdown = () => {
            const rect = companySelectedDisplay.getBoundingClientRect();
            companyDropdown.style.position = 'fixed';
            companyDropdown.style.top = `${rect.bottom + 6}px`;
            companyDropdown.style.left = `${rect.left}px`;
            companyDropdown.style.width = `${rect.width}px`;
            companyDropdown.style.zIndex = '999999999';
          };

          const companyAttachDropdownToBody = () => {
            if (companyDropdown.parentElement !== document.body) {
              document.body.appendChild(companyDropdown);
            }
            companyPositionDropdown();
          };

          const companyDetachDropdown = () => {
            const originalParent = companyDropdown.parentElement?.parentElement;
            if (originalParent && companyDropdown.parentElement === document.body) {
              const companySelectDiv = popup.querySelector('#child-company-select');
              if (companySelectDiv) {
                companySelectDiv.appendChild(companyDropdown);
              }
            }
            companyDropdown.style.position = 'absolute';
            companyDropdown.style.top = 'calc(100% + 6px)';
            companyDropdown.style.left = '0';
            companyDropdown.style.right = '0';
            companyDropdown.style.width = '';
            companyDropdown.style.zIndex = '1000';
          };

          const companyHandleWindowReposition = () => {
            if (isCompanyOpen) companyPositionDropdown();
          };

          const companySetOpen = (open: boolean) => {
            isCompanyOpen = open;
            companyDropdown.style.display = open ? 'block' : 'none';
            companySelectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
            companyArrowEl.textContent = open ? '▴' : '▾';
            if (open) {
              companyAttachDropdownToBody();
              window.addEventListener('resize', companyHandleWindowReposition);
              window.addEventListener('scroll', companyHandleWindowReposition, true);
              companySearchInput.focus();
            } else {
              window.removeEventListener('resize', companyHandleWindowReposition);
              window.removeEventListener('scroll', companyHandleWindowReposition, true);
              companyDetachDropdown();
            }
          };

          const companyRenderList = () => {
            companyListContainer.innerHTML = '';

            if (companyLoading) {
              const loading = document.createElement('div');
              loading.style.padding = '10px 14px';
              loading.style.color = '#6b7280';
              loading.style.fontSize = '14px';
              loading.style.textAlign = 'center';
              loading.textContent = 'กำลังโหลด...';
              companyListContainer.appendChild(loading);
              return;
            }

            if (companyFilteredOptions.length === 0) {
              const noResult = document.createElement('div');
              noResult.style.padding = '10px 14px';
              noResult.style.color = '#6b7280';
              noResult.style.fontSize = '14px';
              noResult.style.lineHeight = '1.25';
              noResult.textContent = 'ไม่พบข้อมูล';
              companyListContainer.appendChild(noResult);
              return;
            }

            companyFilteredOptions.forEach((option) => {
              const item = document.createElement('div');
              item.style.padding = '8px 12px';
              item.style.cursor = 'pointer';
              item.style.borderRadius = '10px';
              item.style.margin = '0 10px';
              item.style.fontSize = '14px';
              item.style.lineHeight = '1.25';
              item.textContent = option.label;

              if (option.value === companySelectedValue) {
                item.style.backgroundColor = '#3b82f6';
                item.style.color = 'white';
              } else {
                item.style.backgroundColor = 'white';
                item.style.color = '#111827';
              }

              item.addEventListener('mouseenter', () => {
                if (option.value !== companySelectedValue) {
                  item.style.backgroundColor = '#eff6ff';
                }
              });

              item.addEventListener('mouseleave', () => {
                if (option.value !== companySelectedValue) {
                  item.style.backgroundColor = 'white';
                }
              });

              item.addEventListener('click', () => {
                companySetSelected(option.value, option.label);
                companySetOpen(false);
              });

              companyListContainer.appendChild(item);
            });
          };

          // Load companies on open
          const loadCompanies = async (searchText: string = '') => {
            companyLoading = true;
            companyRenderList();
            companyOptions = await fetchCompanies(searchText);
            companyFilteredOptions = [...companyOptions];
            companyLoading = false;
            companyRenderList();
          };

          companySelectedDisplay.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!isCompanyOpen && companyOptions.length === 0) {
              loadCompanies();
            }
            companySetOpen(!isCompanyOpen);
          });

          companySearchInput.addEventListener('input', async () => {
            const term = companySearchInput.value.trim();
            companyLoading = true;
            companyRenderList();
            companyOptions = await fetchCompanies(term);
            companyFilteredOptions = [...companyOptions];
            companyLoading = false;
            companyRenderList();
            companySetOpen(true);
          });

          companyClearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            companySetSelected('', 'เลือกรายการ/สินค้าบริษัท');
            companyHiddenInput.removeAttribute('data-company-name');
            companySearchInput.value = '';
            companyFilteredOptions = [...companyOptions];
            companyRenderList();
            companySetOpen(true);
          });

          const companyOnOutsidePointerDown = (e: Event) => {
            if (!isCompanyOpen) return;
            const target = e.target as Node | null;
            if (!target) return;
            if (companySelectedDisplay.contains(target) || companyDropdown.contains(target)) {
              return;
            }
            companySetOpen(false);
          };
          document.addEventListener('pointerdown', companyOnOutsidePointerDown, true);
          (popup as any)._onCompanyOutsidePointerDown = companyOnOutsidePointerDown;

          // Initialize company dropdown with default value from employeeInfo
          if (defaultCompanyId && defaultCompanyName) {
            // Load companies first, then set default value
            loadCompanies().then(() => {
              const defaultCompany = companyOptions.find(opt => opt.value === defaultCompanyId);
              if (defaultCompany) {
                companySetSelected(defaultCompany.value, defaultCompany.label);
              } else {
                // If not found in options, set directly
                companySetSelected(defaultCompanyId, defaultCompanyName);
              }
              companySetOpen(false);
            });
          } else {
            companySetSelected('', 'เลือกรายการ/สินค้าบริษัท');
            companySetOpen(false);
          }

          // ========== Other Checkbox Logic ==========
          const otherCheckbox = popup.querySelector('#child-is-other') as HTMLInputElement | null;

          if (otherCheckbox && selectedDisplay) {
            // หา form-group ที่มี "รายการ/สินค้าบริษัท" และ "รหัสสินค้า"
            const companyFormGroup = popup.querySelector('#child-company-select')?.closest('.form-group') as HTMLElement | null;
            const partFormGroup = popup.querySelector('#child-part-select')?.closest('.form-group') as HTMLElement | null;

            // หา elements สำหรับหน่วย
            const unitInput = popup.querySelector('#child-unit') as HTMLInputElement | null;
            const unitLabel = popup.querySelector('#child-unit-label') as HTMLLabelElement | null;
            const unitDropdownContainer = popup.querySelector('#child-unit-dropdown-container') as HTMLElement | null;

            const toggleFields = (isChecked: boolean) => {
              if (isChecked) {
                // ซ่อน form-group ทั้งหมด
                if (companyFormGroup) {
                  companyFormGroup.style.display = 'none';
                }
                if (partFormGroup) {
                  partFormGroup.style.display = 'none';
                }
                // Clear values
                if (hiddenInput) hiddenInput.value = '';
                if (selectedLabelEl) {
                  selectedLabelEl.textContent = 'เลือก รหัสสินค้า';
                  selectedLabelEl.style.color = '#6b7280';
                }
                if (clearBtn) clearBtn.style.display = 'none';
                if (companyClearBtn) companyClearBtn.style.display = 'none';

                // แสดง dropdown หน่วยและซ่อน input
                if (unitInput) {
                  unitInput.style.display = 'none';
                }
                if (unitDropdownContainer) {
                  unitDropdownContainer.style.display = 'block';
                }
                // เพิ่ม * ใน label หน่วย
                if (unitLabel) {
                  // ลบ asterisk เดิมที่มี class 'unit-required-star' ออกก่อนเสมอ
                  const existingStars = unitLabel.querySelectorAll('.unit-required-star');
                  existingStars.forEach((s) => s.remove());
                  // ค้นหาแบบเดิมเผื่อมีตกค้าง
                  const oldStars = unitLabel.querySelectorAll('span[style*="color: #ef4444"], span[style*="color:#ef4444"]');
                  oldStars.forEach((s) => s.remove());

                  // เพิ่ม asterisk ใหม่พร้อมระบุ class name
                  const star = document.createElement('span');
                  star.className = 'unit-required-star';
                  star.style.color = '#ef4444';
                  star.textContent = ' *';
                  unitLabel.appendChild(star);
                }
              } else {
                // แสดง form-group ทั้งหมด
                if (companyFormGroup) {
                  companyFormGroup.style.display = '';
                }
                if (partFormGroup) {
                  partFormGroup.style.display = '';
                }

                // ซ่อน dropdown หน่วยและแสดง input
                if (unitInput) {
                  unitInput.style.display = 'block';
                }
                if (unitDropdownContainer) {
                  unitDropdownContainer.style.display = 'none';
                }
                // ลบ * ออกจาก label หน่วย
                if (unitLabel) {
                  // ลบ asterisk ทั้งหมดที่มี class name นี้
                  const stars = unitLabel.querySelectorAll('.unit-required-star');
                  stars.forEach((s) => s.remove());
                  // ค้นหาแบบเดิมเผื่อมีตกค้าง
                  const oldStars = unitLabel.querySelectorAll('span[style*="color: #ef4444"], span[style*="color:#ef4444"]');
                  oldStars.forEach((s) => s.remove());
                }
              }

              // Update confirm button state
              updateConfirmButton();
            };

            // Set initial state
            toggleFields(otherCheckbox.checked);

            // Add event listener
            otherCheckbox.addEventListener('change', (e) => {
              const isChecked = (e.target as HTMLInputElement).checked;
              toggleFields(isChecked);
            });
          }

          // ========== Unit Dropdown Logic (เมื่อ Other ติ๊ก) ==========
          const unitDropdownContainer = popup.querySelector('#child-unit-dropdown-container') as HTMLElement | null;
          const unitSearchInput = popup.querySelector('#child-unit-search') as HTMLInputElement | null;
          const unitListContainer = popup.querySelector('#child-unit-list') as HTMLDivElement | null;
          const unitDropdown = popup.querySelector('#child-unit-dropdown') as HTMLDivElement | null;
          const unitHiddenInput = popup.querySelector('#child-unit-hidden') as HTMLInputElement | null;
          const unitSelectedDisplay = popup.querySelector('#child-unit-selected') as HTMLDivElement | null;
          const unitSelectedLabelEl = popup.querySelector('#child-unit-selected-label') as HTMLSpanElement | null;
          const unitArrowEl = popup.querySelector('#child-unit-arrow') as HTMLSpanElement | null;

          // ฟังก์ชันสำหรับดึงข้อมูล UOM จาก API
          const fetchUOM = async (searchTerm: string = ''): Promise<Array<{ value: string; label: string }>> => {
            try {
              const username = user?.username || user?.user_name || '';
              if (!username) {
                return [];
              }

              const tokenVal = encrypt(username);

              // เรียก API เพื่อแปลง tokenVal เป็น token จริง
              const authResponse = await fetch(
                `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
                {
                  method: 'POST',
                  headers: {
                    accept: '*/*',
                  },
                }
              );

              if (!authResponse.ok) {
                throw new Error(`Failed to get auth token: ${authResponse.status}`);
              }

              const authData = await authResponse.json();
              const actualToken = authData?.results?.token;

              if (!actualToken) {
                throw new Error('Token not found in auth response');
              }

              // เรียก API getUOM
              const response = await fetch(
                `${APPROVAL_API_BASE_URL}/v1/master/getUOM`,
                {
                  method: 'POST',
                  headers: {
                    accept: '*/*',
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${actualToken}`,
                  },
                  body: JSON.stringify({
                    searchTerm: searchTerm,
                  }),
                }
              );

              if (!response.ok) {
                throw new Error(`Failed to load UOM: ${response.status}`);
              }

              const apiResponse = await response.json();
              const uomList = apiResponse?.results || apiResponse?.data || (Array.isArray(apiResponse) ? apiResponse : []);

              // แปลงข้อมูลเป็น format ที่ใช้ได้
              return Array.isArray(uomList)
                ? uomList.map((item: any) => ({
                  value: item.uomDesc || item.uomCode || item.uom || item.code || item.value || String(item),
                  label: item.uomDesc || item.uomName || item.name || item.label || String(item),
                }))
                : [];
            } catch (error) {
              console.error('Error loading UOM:', error);
              return [];
            }
          };

          // Setup unit dropdown (ถ้ามี)
          if (unitDropdownContainer && unitSearchInput && unitListContainer && unitDropdown && unitHiddenInput && unitSelectedDisplay && unitSelectedLabelEl && unitArrowEl) {
            let unitSelectedValue = '';
            let unitSelectedLabel = 'เลือกหน่วย';
            let unitOptions: Array<{ value: string; label: string }> = [];
            let unitFilteredOptions: Array<{ value: string; label: string }> = [];
            let isUnitOpen = false;
            let unitLoading = false;

            const unitSetSelected = (value: string, label: string) => {
              unitSelectedValue = value;
              unitSelectedLabel = label || 'เลือกหน่วย';
              unitHiddenInput.value = unitSelectedValue;
              unitHiddenInput.setAttribute('data-unit-desc', unitSelectedLabel);
              unitSelectedLabelEl.textContent = unitSelectedValue ? unitSelectedLabel : 'เลือกหน่วย';
              unitSelectedLabelEl.style.color = unitSelectedValue ? '#111827' : '#6b7280';
              unitSetOpen(false);

              // Update confirm button state
              updateConfirmButton();
            };

            const unitSetOpen = (open: boolean) => {
              isUnitOpen = open;
              unitDropdown.style.display = open ? 'block' : 'none';
            };

            const unitRenderList = () => {
              if (!unitListContainer) return;
              unitListContainer.innerHTML = '';

              if (unitLoading) {
                const loadingItem = document.createElement('div');
                loadingItem.style.padding = '12px';
                loadingItem.style.textAlign = 'center';
                loadingItem.style.color = '#6b7280';
                loadingItem.textContent = 'กำลังโหลด...';
                unitListContainer.appendChild(loadingItem);
                return;
              }

              if (unitFilteredOptions.length === 0) {
                const emptyItem = document.createElement('div');
                emptyItem.style.padding = '12px';
                emptyItem.style.textAlign = 'center';
                emptyItem.style.color = '#6b7280';
                emptyItem.textContent = 'ไม่พบข้อมูล';
                unitListContainer.appendChild(emptyItem);
                return;
              }

              unitFilteredOptions.forEach((option) => {
                const item = document.createElement('div');
                item.style.padding = '10px 12px';
                item.style.cursor = 'pointer';
                item.style.fontSize = '14px';
                item.style.borderBottom = '1px solid #f3f4f6';
                item.textContent = option.label;

                if (option.value === unitSelectedValue) {
                  item.style.backgroundColor = '#3b82f6';
                  item.style.color = 'white';
                } else {
                  item.style.backgroundColor = 'white';
                  item.style.color = '#111827';
                }

                item.addEventListener('mouseenter', () => {
                  if (option.value !== unitSelectedValue) {
                    item.style.backgroundColor = '#eff6ff';
                  }
                });

                item.addEventListener('mouseleave', () => {
                  if (option.value !== unitSelectedValue) {
                    item.style.backgroundColor = 'white';
                  }
                });

                item.addEventListener('click', () => {
                  unitSetSelected(option.value, option.label);
                });

                unitListContainer.appendChild(item);
              });
            };

            // Load UOM on open
            const loadUOM = async (searchText: string = '') => {
              unitLoading = true;
              unitRenderList();
              unitOptions = await fetchUOM(searchText);
              unitFilteredOptions = [...unitOptions];
              unitLoading = false;
              unitRenderList();
            };

            unitSelectedDisplay.addEventListener('click', (e) => {
              e.stopPropagation();
              if (!isUnitOpen && unitOptions.length === 0) {
                loadUOM();
              }
              unitSetOpen(!isUnitOpen);
            });

            // Logic สำหรับ labor unit dropdown
            let laborUnitSelectedValue = '';
            let laborUnitSelectedLabel = 'เลือกหน่วย';
            let laborUnitOptions: Array<{ value: string; label: string }> = [];
            let laborUnitFilteredOptions: Array<{ value: string; label: string }> = [];
            let isLaborUnitOpen = false;
            let laborUnitLoading = false;

            const laborUnitSetSelected = (value: string, label: string) => {
              laborUnitSelectedValue = value;
              laborUnitSelectedLabel = label || 'เลือกหน่วย';
              if (laborUnitHiddenInput) {
                laborUnitHiddenInput.value = laborUnitSelectedValue;
              }
              const hasSelection = laborUnitSelectedValue || laborUnitSelectedLabel === 'ไม่ระบุ';
              if (laborUnitSelectedLabelEl) {
                laborUnitSelectedLabelEl.textContent = hasSelection ? laborUnitSelectedLabel : 'เลือกหน่วย';
                laborUnitSelectedLabelEl.style.color = hasSelection ? '#111827' : '#6b7280';
              }
              laborUnitSetOpen(false);
              updateConfirmButton();
            };

            // Positioning + body portal สำหรับ labor unit
            const originalLaborUnitParent = laborUnitDropdown?.parentElement;
            const originalLaborUnitNextSibling = laborUnitDropdown?.nextSibling;

            const positionLaborUnitDropdown = () => {
              if (!laborUnitDropdown || !laborUnitSelectedDisplay) return;
              const rect = laborUnitSelectedDisplay.getBoundingClientRect();
              const estimatedDropdownHeight = Math.min(
                340,
                Math.max(220, laborUnitDropdown.scrollHeight || 0)
              );
              const spaceBelow = window.innerHeight - rect.bottom;
              const spaceAbove = rect.top;
              const shouldOpenUpward =
                spaceBelow < estimatedDropdownHeight + 8 && spaceAbove > spaceBelow;

              laborUnitDropdown.style.position = 'fixed';
              laborUnitDropdown.style.top = shouldOpenUpward
                ? `${Math.max(8, rect.top - estimatedDropdownHeight - 6)}px`
                : `${rect.bottom + 6}px`;
              laborUnitDropdown.style.left = `${rect.left}px`;
              laborUnitDropdown.style.width = `${rect.width}px`;
              laborUnitDropdown.style.zIndex = '999999999';
              laborUnitDropdown.style.maxHeight = shouldOpenUpward
                ? `${Math.max(180, rect.top - 16)}px`
                : `${Math.max(180, window.innerHeight - rect.bottom - 16)}px`;
            };

            const attachLaborUnitDropdownToBody = () => {
              if (laborUnitDropdown && laborUnitDropdown.parentElement !== document.body) {
                document.body.appendChild(laborUnitDropdown);
              }
              positionLaborUnitDropdown();
            };

            const detachLaborUnitDropdown = () => {
              if (laborUnitDropdown && originalLaborUnitParent && laborUnitDropdown.parentElement === document.body) {
                if (originalLaborUnitNextSibling && originalLaborUnitParent.contains(originalLaborUnitNextSibling)) {
                  originalLaborUnitParent.insertBefore(laborUnitDropdown, originalLaborUnitNextSibling);
                } else {
                  originalLaborUnitParent.appendChild(laborUnitDropdown);
                }
              }
              if (laborUnitDropdown) {
                laborUnitDropdown.style.position = 'absolute';
                laborUnitDropdown.style.top = 'calc(100% + 6px)';
                laborUnitDropdown.style.left = '0';
                laborUnitDropdown.style.right = '0';
                laborUnitDropdown.style.width = '';
                laborUnitDropdown.style.zIndex = '1000';
                laborUnitDropdown.style.maxHeight = '';
              }
            };

            const handleLaborUnitWindowReposition = () => {
              if (isLaborUnitOpen) positionLaborUnitDropdown();
            };
            (popup as any)._detachLaborUnitDropdown = detachLaborUnitDropdown;
            (popup as any)._onLaborUnitResize = handleLaborUnitWindowReposition;
            (popup as any)._onLaborUnitScroll = handleLaborUnitWindowReposition;

            const laborUnitSetOpen = (open: boolean) => {
              isLaborUnitOpen = open;
              if (laborUnitDropdown) {
                laborUnitDropdown.style.display = open ? 'block' : 'none';
              }
              if (laborUnitSelectedDisplay) {
                laborUnitSelectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
              }
              if (laborUnitArrowEl) {
                laborUnitArrowEl.textContent = open ? '▴' : '▾';
              }

              if (open) {
                attachLaborUnitDropdownToBody();
                window.addEventListener('resize', handleLaborUnitWindowReposition);
                window.addEventListener('scroll', handleLaborUnitWindowReposition, true);
                if (laborUnitSearchInput) laborUnitSearchInput.focus();
              } else {
                window.removeEventListener('resize', handleLaborUnitWindowReposition);
                window.removeEventListener('scroll', handleLaborUnitWindowReposition, true);
                detachLaborUnitDropdown();
              }
            };

            const laborUnitRenderList = () => {
              if (!laborUnitListContainer) return;
              laborUnitListContainer.innerHTML = '';
              if (laborUnitLoading) {
                const loadingItem = document.createElement('div');
                loadingItem.style.padding = '12px';
                loadingItem.style.textAlign = 'center';
                loadingItem.style.color = '#6b7280';
                loadingItem.textContent = 'กำลังโหลด...';
                laborUnitListContainer.appendChild(loadingItem);
                return;
              }
              if (laborUnitFilteredOptions.length === 0) {
                const emptyItem = document.createElement('div');
                emptyItem.style.padding = '12px';
                emptyItem.style.textAlign = 'center';
                emptyItem.style.color = '#6b7280';
                emptyItem.textContent = 'ไม่พบข้อมูล';
                laborUnitListContainer.appendChild(emptyItem);
                return;
              }
              laborUnitFilteredOptions.forEach((option) => {
                const item = document.createElement('div');
                item.style.padding = '10px 12px';
                item.style.cursor = 'pointer';
                item.style.fontSize = '14px';
                item.style.borderBottom = '1px solid #f3f4f6';
                item.textContent = option.label;
                if (option.value === laborUnitSelectedValue) {
                  item.style.backgroundColor = '#3b82f6';
                  item.style.color = 'white';
                } else {
                  item.style.backgroundColor = 'white';
                  item.style.color = '#111827';
                }
                item.addEventListener('mouseenter', () => {
                  if (option.value !== laborUnitSelectedValue) item.style.backgroundColor = '#eff6ff';
                });
                item.addEventListener('mouseleave', () => {
                  if (option.value !== laborUnitSelectedValue) item.style.backgroundColor = 'white';
                });
                item.addEventListener('click', () => {
                  laborUnitSetSelected(option.value, option.label);
                });
                laborUnitListContainer.appendChild(item);
              });
            };

            const loadLaborUOM = async (searchText: string = '') => {
              laborUnitLoading = true;
              laborUnitRenderList();
              const uomList = await fetchUOM(searchText);
              laborUnitOptions = [{ value: '', label: 'ไม่ระบุ' }, ...uomList];
              laborUnitFilteredOptions = [...laborUnitOptions];
              laborUnitLoading = false;
              laborUnitRenderList();
            };

            if (laborUnitSelectedDisplay) {
              laborUnitSelectedDisplay.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!isLaborUnitOpen && laborUnitOptions.length === 0) {
                  loadLaborUOM();
                }
                laborUnitSetOpen(!isLaborUnitOpen);
              });
            }

            if (laborUnitSearchInput) {
              laborUnitSearchInput.addEventListener('input', () => {
                const term = laborUnitSearchInput.value.toLowerCase();
                laborUnitFilteredOptions = laborUnitOptions.filter(opt =>
                  opt.value === '' || opt.label.toLowerCase().includes(term) || opt.value.toLowerCase().includes(term)
                );
                laborUnitRenderList();
              });
              laborUnitSearchInput.addEventListener('click', (e) => e.stopPropagation());
            }

            // pointerdown cleanup สำหรับ labor unit
            const onLaborUnitOutsidePointerDown = (e: PointerEvent) => {
              if (isLaborUnitOpen && laborUnitDropdown && !laborUnitDropdown.contains(e.target as Node) && laborUnitSelectedDisplay && !laborUnitSelectedDisplay.contains(e.target as Node)) {
                laborUnitSetOpen(false);
              }
            };
            (popup as any)._onLaborUnitOutsidePointerDown = onLaborUnitOutsidePointerDown;
            document.addEventListener('pointerdown', onLaborUnitOutsidePointerDown, true);


            unitSearchInput.addEventListener('input', async () => {
              const term = unitSearchInput.value.trim();
              unitLoading = true;
              unitRenderList();
              unitOptions = await fetchUOM(term);
              unitFilteredOptions = [...unitOptions];
              unitLoading = false;
              unitRenderList();
              unitSetOpen(true);
            });

            const unitOnOutsidePointerDown = (e: Event) => {
              if (!isUnitOpen) return;
              const target = e.target as Node | null;
              if (!target) return;
              if (unitSelectedDisplay.contains(target) || unitDropdown.contains(target)) {
                return;
              }
              unitSetOpen(false);
            };
            document.addEventListener('pointerdown', unitOnOutsidePointerDown, true);
            (popup as any)._onUnitOutsidePointerDown = unitOnOutsidePointerDown;
          }

          // ========== Name Input Event Listener ==========
          const nameInput = popup.querySelector('#child-name') as HTMLInputElement | null;
          if (nameInput) {
            nameInput.addEventListener('input', () => {
              updateConfirmButton();
            });
          }

          // Check initial state and enable button if valid (after default values are set)
          setTimeout(() => {
            updateConfirmButton();
          }, 100);
        }
      },
      preConfirm: () => {
        const name = (document.getElementById('child-name') as HTMLInputElement)?.value;
        const partNoEl = document.getElementById('child-code') as HTMLInputElement;
        const partNo = partNoEl?.value;
        const partName = partNoEl?.getAttribute('data-part-name') || '';
        const supplierInput = document.getElementById('child-supplier') as HTMLInputElement;
        const supplierId = supplierInput?.value || '';
        const supplierName = supplierInput?.getAttribute('data-supplier-name') || '';
        const companyInput = document.getElementById('child-company') as HTMLInputElement;
        const companyId = companyInput?.value || '';
        const companyName = companyInput?.getAttribute('data-company-name') || '';
        const isOther = (document.getElementById('child-is-other') as HTMLInputElement)?.checked || false;
        const quantityRaw = parseFloat((document.getElementById('child-quantity') as HTMLInputElement)?.value || '0');
        const quantity = Math.round(quantityRaw * 100) / 100;
        const orderedQtyRaw = parseFloat((document.getElementById('child-qty-ordered') as HTMLInputElement)?.value || '0');
        let orderedQty = Math.round(orderedQtyRaw * 100) / 100;
        if (orderedQty > quantity) {
          Swal.showValidationMessage('สั่งซื้อไปแล้วต้องไม่เกินปริมาณ');
          return false;
        }
        const remainingQty = Math.max(0, Math.round((quantity - orderedQty) * 100) / 100);

        // อ่านค่าหน่วย: ถ้า Other ติ๊กอ่านจาก dropdown, ถ้าไม่ติ๊กอ่านจาก input
        const unitInput = document.getElementById('child-unit') as HTMLInputElement;
        const unitHiddenInput = document.getElementById('child-unit-hidden') as HTMLInputElement;
        const unit = isOther ? (unitHiddenInput?.value || '') : (unitInput?.value || '');
        const unitDesc = isOther ? (unitHiddenInput?.getAttribute('data-unit-desc') || '') : '';

        const pricePerUnit = parseFloat((document.getElementById('child-price') as HTMLInputElement)?.value || '0');
        const laborPricePerUnit = parseFloat((document.getElementById('child-labor') as HTMLInputElement)?.value || '0');
        const laborUnit = (document.getElementById('labor_unit') as HTMLInputElement)?.value || '';
        const laborPtgChecked = (document.getElementById('child-labor-responsible-ptg') as HTMLInputElement)?.checked;
        const laborContractorChecked = (document.getElementById('child-labor-responsible-contractor') as HTMLInputElement)?.checked;
        let isResponsible = 0;
        if (laborPtgChecked) isResponsible = 1;
        else if (laborContractorChecked) isResponsible = 2;

        if (laborPricePerUnit > 0 && isResponsible === 0) {
          Swal.showValidationMessage('กรุณาเลือกผู้รับผิดชอบราคาค่าแรง (คนงาน PTG หรือ ผู้รับเหมา)');
          return false;
        }

        if (isResponsible !== 0 && laborPricePerUnit <= 0) {
          Swal.showValidationMessage('กรุณากรอกราคาค่าแรง');
          return false;
        }

        if (!isOther && (!name || !partNo)) {
          Swal.showValidationMessage('กรุณาระบุชื่อรายการและรหัสสินค้า');
          return false;
        }

        if (isOther && !name) {
          Swal.showValidationMessage('กรุณาระบุชื่อรายการ');
          return false;
        }

        if (!supplierId) {
          Swal.showValidationMessage('กรุณาเลือก Supplier');
          return false;
        }

        if (isOther && !unit) {
          Swal.showValidationMessage('กรุณาเลือกหน่วย');
          return false;
        }

        // ใช้ ium (รหัสหน่วย เช่น CAN) จากข้อมูลที่ผูกมากับ option ตอนเลือก part
        const iumCode = !isOther ? (partNoEl?.getAttribute('data-ium') || '').trim() : '';
        const tierStr = supplierInput?.getAttribute('data-tier') || '';
        const tier = tierStr ? Number(tierStr) : null;

        // purchaseCompanyId / purchaseCompanyCode เอามาจาก รายการ/สินค้าบริษัท (companyId ในโมดัล)
        // ถ้า Other ติ๊ก ส่ง null
        const purchaseCompanyId = isOther ? null : (companyId || null);
        const purchaseCompanyCode = isOther ? null : (purchaseCompanyId
          ? (companiesMapRef.current.get(String(purchaseCompanyId)) || companyCodeRef.current || 'PTG24')
          : (companyCodeRef.current || 'PTG24'));
        let partDescription = partNoEl?.getAttribute('data-part-name') || '';


        return {
          name: name || '',
          partNo: isOther ? null : (partNo || null),
          supplierId,
          supplierName,
          companyId: isOther ? null : (companyId || null),
          companyName: isOther ? null : (companyName || null),
          isOther,
          quantity,
          orderedQty,
          remainingQty,
          unit,
          units: isOther ? unitDesc : (unit || ''),
          ium: isOther ? unitDesc : (iumCode && iumCode !== unit ? iumCode : (iumCode || '')),
          pricePerUnit,
          laborPricePerUnit,
          laborUnit,
          isResponsible,
          purchaseCompanyId,
          purchaseCompanyCode,
          partDescription,
          tier,
        };
      },
    });

    if (formValues) {
      const serviceReqId = repairRequestData?.serviceReq_id || id;
      const mainCateId = parent.mainCateId;
      const cateId = child.cateId ?? extractNumericIdFromPrefixedId(child.id, 'child-');

      // คำนวณยอดรวม (ใช้ทั้งในกรณี fallback และเพื่อความเข้าใจ)
      const materialTotal = formValues.quantity * formValues.pricePerUnit;
      const laborTotal = formValues.quantity * formValues.laborPricePerUnit;
      const sumAllTotal = materialTotal + laborTotal;

      // ถ้าไม่มีข้อมูลอ้างอิงจาก API ให้เพิ่มเฉพาะใน UI (fallback)
      // หมายเหตุ: ต้องมี cateId (Level 2) ด้วย ไม่งั้น backend จะผูก L3 ไปผิดหมวดย่อย
      if (!serviceReqId || !mainCateId || !cateId) {
        const newGrandchildItem: GrandchildItem = {
          id: `grandchild-${Date.now()}`,
          name: formValues.name,
          partNo: formValues.partNo,
          supplierId: formValues.supplierId || undefined,
          supplierName: formValues.supplierName || undefined,
          companyId: formValues.companyId || undefined,
          companyName: formValues.companyName || undefined,
          isOther: formValues.isOther || false,
          quantity: formValues.quantity,
          orderedQty: typeof formValues.orderedQty === 'number' ? formValues.orderedQty : 0,
          remainingQty: typeof formValues.remainingQty === 'number' ? formValues.remainingQty : 0,
          unit: formValues.unit || '',
          pricePerUnit: formValues.pricePerUnit,
          total: materialTotal,
          laborPricePerUnit: formValues.laborPricePerUnit,
          laborTotal: laborTotal,
          laborUnit: formValues.laborUnit || undefined,
          sumAllTotal: sumAllTotal,
          description: '',
          isResponsible: typeof formValues.isResponsible === 'number' ? formValues.isResponsible : 0,
        };

        setProjectItems(prevItems =>
          prevItems.map(parentItem => {
            if (parentItem.id === parent.id) {
              const updatedSections = parentItem.children.map((section: SectionItem) => ({
                ...section,
                children: section.children.map(childItem => {
                  if (childItem.id === child.id) {
                    const updatedGrandchildren = [...childItem.children, newGrandchildItem];
                    const childTotal = updatedGrandchildren.reduce((sum, gc) => sum + gc.total, 0);
                    const childLaborTotal = updatedGrandchildren.reduce((sum, gc) => sum + gc.laborTotal, 0);
                    const childSumAllTotal = updatedGrandchildren.reduce((sum, gc) => sum + gc.sumAllTotal, 0);
                    return {
                      ...childItem,
                      children: updatedGrandchildren,
                      total: childTotal,
                      laborTotal: childLaborTotal,
                      sumAllTotal: childSumAllTotal,
                    };
                  }
                  return childItem;
                }),
              }));
              const parentTotal = updatedSections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + ch.total, 0), 0);
              const parentLaborTotal = updatedSections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + ch.laborTotal, 0), 0);
              const parentSumAllTotal = updatedSections.reduce((s, sec) => s + sec.children.reduce((c, ch) => c + ch.sumAllTotal, 0), 0);
              return {
                ...parentItem,
                children: updatedSections,
                total: parentTotal,
                laborTotal: parentLaborTotal,
                sumAllTotal: parentSumAllTotal,
              };
            }
            return parentItem;
          })
        );

        Swal.fire({
          title: 'เพิ่มรายการสำเร็จ (เฉพาะในหน้าเว็บ)',
          text: 'ไม่พบข้อมูลอ้างอิง serviceReq_id / mainCate_id / cate_id สำหรับบันทึกลงระบบ',
          icon: 'warning',
          timer: 2500,
          showConfirmButton: false,
        });
        return;
      }

      try {
        // เรียก API เพิ่ม BOQ Level 3
        // สร้าง payload พื้นฐาน
        const payload: any = {
          serviceReq_id: serviceReqId,
          mainCate_id: mainCateId,
          cate_id: cateId,
          list_name: formValues.name,
          // รหัสสินค้า (จาก ERP) | null ถ้า Other
          ref_productCode: formValues.isOther ? null : (formValues.partNo || null),
          // partDescription: ชื่อสินค้าจาก ERP (ถ้ามี) หรือใช้ชื่อรายการในฟอร์มเป็นค่า fallback
          partDescription: formValues.partDescription,
          quantity: formValues.quantity,
          qty_order_completed: typeof formValues.orderedQty === 'number' ? formValues.orderedQty : 0,
          qty_balance: typeof formValues.remainingQty === 'number' ? formValues.remainingQty : 0,
          units: formValues.units || formValues.unit || '',
          ium: formValues.ium || formValues.unit || '',
          tier: (formValues.tier !== null && formValues.tier !== undefined && formValues.tier !== '') ? Number(formValues.tier) : null,
          supplierId: formValues.supplierId,
          supplierName: formValues.supplierName,
          companyId: formValues.isOther ? null : (formValues.companyId || null),
          companyName: formValues.isOther ? null : (formValues.companyName || null),
          is_other: formValues.isOther ? 1 : 0,
          material_price_per_unit: formValues.pricePerUnit,
          labor_price_per_unit: formValues.laborPricePerUnit,
          labor_unit: (formValues.laborUnit && formValues.laborUnit.trim() !== '') ? formValues.laborUnit : null,
          is_responsible: typeof formValues.isResponsible === 'number' ? formValues.isResponsible : 0,
          purchaseCompanyId: formValues.isOther ? null : (formValues.purchaseCompanyId || null),
          purchaseCompanyCode: formValues.isOther ? null : (formValues.purchaseCompanyCode || null),
        };

        await callApi<any>(
          '/v1/boq-upload-excel/add-boq-l3',
          'POST',
          payload,
        );

        // ดึงข้อมูล BOQ ทั้งชุดใหม่จาก API เพื่ออัปเดตตาราง
        try {
          const res = await callApi<any>(
            `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(serviceReqId)}`,
            'GET',
          );
          if (res?.data) {
            const mappedItems = mapBoqApiToProjectItems(res.data);
            if (mappedItems.length > 0) {
              setProjectItems(mappedItems);
            }
          }
        } catch (refreshErr) {
          console.error('Error refreshing BOQ after add-boq-l3:', refreshErr);
        }

        Swal.fire({
          title: 'เพิ่มรายการสำเร็จ!',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err: any) {
        console.error('Error calling add-boq-l3:', err);
        Swal.fire({
          title: 'เพิ่มรายการไม่สำเร็จ',
          text: err?.message || 'ไม่สามารถบันทึกข้อมูลรายการย่อยได้',
          icon: 'error',
        });
      }
    }
  };

  // แก้ไข Grandchild Item (Level 3) - เปิด modal เหมือนปุ่มเพิ่ม แต่ prefill ข้อมูลเดิม
  const handleEditGrandchildItem = async (parent: ParentItem, _section: SectionItem, child: ChildItem, grandchild: GrandchildItem) => {
    // เก็บ username ไว้สำหรับใช้ใน fetchSuppliers
    const currentUsername = user?.username || user?.user_name || '';

    // เริ่มต้นด้วย array ว่าง - ไม่โหลดข้อมูลมาก่อน ต้องพิมพ์อย่างน้อย 3 ตัวอักษรก่อนถึงจะยิง API
    const partOptions: { value: string; label: string; displayLabel: string; unitText: string; iumCode: string; tier: any }[] = [];

    // สำหรับ prefill ข้อมูลเดิม: สร้าง option สำหรับ partNo ที่มีอยู่แล้ว
    let initialPart: { value: string; label: string; displayLabel: string; unitText: string; iumCode: string; tier: any } | undefined;
    if (grandchild.partNo) {
      // 1. พยายามหาจาก partItems ที่มีอยู่แล้ว (cache)
      const existingPart = partItems.find((p: PartItem) => {
        const code = p.partNum?.trim() ?? p.partNo ?? p.code ?? p.itemCode ?? '';
        return code === grandchild.partNo;
      });

      if (existingPart) {
        const code = existingPart.partNum?.trim() ?? existingPart.partNo ?? existingPart.code ?? existingPart.itemCode ?? '';
        const name = existingPart.partDescription?.trim() ?? existingPart.partName ?? existingPart.name ?? existingPart.itemName ?? '';
        const label = name ? `${code} | ${name}` : code;
        const displayLabel = name ? `${code} | ${name}` : code;
        const unitText = (existingPart.uomDesc ?? existingPart.ium ?? existingPart.uom ?? '').trim();
        const iumCode = ((existingPart.ium && existingPart.ium !== existingPart.uomDesc) ? existingPart.ium : ((existingPart.uom && existingPart.uom !== existingPart.uomDesc) ? existingPart.uom : '')).trim();
        initialPart = { value: code, label, displayLabel, unitText, iumCode, tier: (existingPart as any).xGroup_c ?? (existingPart as any).tier ?? '' };
      } else {
        // 2. ถ้าไม่เจอใน cache ให้พยายามยิง API ดึงข้อมูลจริงจาก ERP
        const targetCompanyCode = grandchild.purchaseCompanyCode || companyCodeRef.current || 'PTG24';
        try {
          // ยิง API getParts ด้วยรหัสสินค้าเพื่อเอาข้อมูลที่ถูกต้อง
          const realParts = await loadPartsWithSearch(grandchild.partNo, targetCompanyCode);
          const realPart = realParts.find(p => (p.partNum?.trim() ?? p.partNo ?? p.code ?? p.itemCode ?? '') === grandchild.partNo);

          if (realPart) {
            const code = realPart.partNum?.trim() ?? realPart.partNo ?? realPart.code ?? realPart.itemCode ?? '';
            const name = realPart.partDescription?.trim() ?? realPart.partName ?? realPart.name ?? realPart.itemName ?? '';
            const label = name ? `${code} | ${name}` : code;
            initialPart = {
              value: code,
              label,
              displayLabel: label,
              unitText: (realPart.uomDesc ?? realPart.ium ?? realPart.uom ?? '').trim(),
              iumCode: ((realPart.ium && realPart.ium !== realPart.uomDesc) ? realPart.ium : ((realPart.uom && realPart.uom !== realPart.uomDesc) ? realPart.uom : '')).trim(),
              tier: (realPart as any).xGroup_c ?? (realPart as any).tier ?? ''
            };
          }
        } catch (err) {
          console.error('Error fetching real part data:', err);
        }

        // 3. ถ้ายังไม่เจอ (API ไม่คืนค่า) ให้ใช้ข้อมูลจาก BOQ เป็น fallback
        if (!initialPart) {
          const code = grandchild.partNo;
          const name = grandchild.description || grandchild.name || '';
          initialPart = {
            value: code,
            label: name ? `${code} | ${name}` : code,
            displayLabel: name ? `${code} | ${name}` : code,
            unitText: grandchild.unit || '',
            iumCode: '',
            tier: grandchild.tier ? Number(grandchild.tier) : null
          };
        }
      }

      if (initialPart) {
        partOptions.push(initialPart);
      }
    }
    const initialUnit = grandchild.unit || initialPart?.unitText || '';
    // ให้ initialPart.iumCode (ดึงสดจาก ERP) มีค่าก่อน grandchild.ium (ค่าเก่าจาก DB ที่อาจบันทึกผิด)
    // และกรองภาษาไทยออก เพราะรหัส IUM ต้องเป็นภาษาอังกฤษเท่านั้น (เช่น U29, EA)
    const isThaiText = (s: string) => /[\u0E00-\u0E7F]/.test(s);
    const grandchildIum = isThaiText(grandchild.ium || '') ? '' : (grandchild.ium || '');
    const initialIum = (initialPart?.iumCode || grandchildIum || '').trim();
    const initialSupplierId = grandchild.supplierId || '';
    const initialSupplierName = grandchild.supplierName || '';
    const initialCompanyId = grandchild.purchaseCompanyId || grandchild.companyId || '';
    const initialCompanyName = grandchild.companyName || '';
    const initialLaborResponsible = ((): 0 | 1 | 2 => {
      const raw = grandchild.is_responsible ?? grandchild.isResponsible;
      if (raw === 1 || raw === '1') return 1;
      if (raw === 2 || raw === '2') return 2;
      return 0;
    })();
    const initialQtyBalance = Math.max(
      0,
      Math.round(
        ((Number(grandchild.quantity ?? 0) || 0) - (Number(grandchild.orderedQty ?? 0) || 0)) * 100,
      ) / 100,
    );

    // console.log('--- Edit LV3 Step 4 Start ---');
    // console.log('1. Raw grandchild data:', grandchild);
    // console.log('2. initialPart (fresh from ERP/Cache):', initialPart);
    // console.log('3. initialUnit (Label Display):', initialUnit);
    // console.log('4. initialIum (Target Code):', initialIum);

    const { value: formValues } = await Swal.fire({
      title: `แก้ไขรายการ - ${child.name}`,
      html: `
                <div style="text-align: left;">
                    <h2 style="color: #059669; margin-bottom: 16px;">${child.itemNo} ${child.name}</h2>
                    <div class="form-group">
                        <label class="form-label">รายการ/สินค้าบริษัท <span style="color: #ef4444;">*</span></label>
                        <div id="child-company-select" style="position: relative; min-width: 0; max-width: 100%; pointer-events: none; opacity: 0.7;">
                            <input type="hidden" id="child-company" value="" />
                            <div
                                id="child-company-selected"
                                style="
                                    width: 100%;
                                    max-width: 100%;
                                    padding: 3px 12px;
                                    border: 2px solid #d1d5db;
                                    border-radius: 0.75rem;
                                    background: #e5e7eb;
                                    min-height: 44px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: space-between;
                                    color: #6b7280;
                                    cursor: not-allowed;
                                    box-sizing: border-box;
                                    font-size: 14px;
                                    line-height: 1.25;
                                    overflow: hidden;
                                    white-space: nowrap;
                                    flex-wrap: nowrap;
                                "
                            >
                                <span id="child-company-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือกรายการ/สินค้าบริษัท</span>
                                <span style="display:flex; align-items:center; gap:12px; flex-shrink: 0;">
                                    <button
                                        type="button"
                                        id="child-company-clear"
                                        aria-label="clear"
                                        style="
                                            width: 28px;
                                            height: 28px;
                                            border-radius: 9999px;
                                            border: none;
                                            background: transparent;
                                            color: #9ca3af;
                                            cursor: pointer;
                                            display: none;
                                            font-size: 16px;
                                            line-height: 28px;
                                        "
                                    >×</button>
                                    <span id="child-company-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                </span>
                            </div>
                            <div
                                id="child-company-dropdown"
                                style="
                                    position: absolute;
                                    top: calc(100% + 6px);
                                    left: 0;
                                    right: 0;
                                    background: #ffffff;
                                    border: 1px solid #e5e7eb;
                                    border-radius: 0.75rem;
                                    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                    z-index: 999999999;
                                    display: none;
                                    overflow: hidden;
                                "
                            >
                                <div style="padding: 10px;">
                                    <input
                                        id="child-company-search"
                                        placeholder="ค้นหา..."
                                        style="
                                            width: 100%;
                                            padding: 10px 12px;
                                            border: 2px solid #3b82f6;
                                            border-radius: 0.75rem;
                                            outline: none;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    />
                                </div>
                                <div id="child-company-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                            </div>
                        </div>
                    </div>
                    <div class="form-group">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
                            <label class="form-label" style="margin: 0;">ชื่อรายการย่อย <span style="color: #ef4444;">*</span></label>
                            <label style="display: flex; align-items: center; gap: 6px; margin: 0; cursor: pointer; white-space: nowrap;">
                                <input type="checkbox" id="child-is-other" style="width: 16px; height: 16px; cursor: pointer;" ${grandchild.isOther ? 'checked' : ''} />
                                <span style="font-size: 14px;">Other</span>
                            </label>
                        </div>
                        <input id="child-name" class="compact-input" placeholder="ระบุชื่อรายการย่อย" value="${String(grandchild.name ?? '').replace(/"/g, '&quot;')}" />
                    </div>
                    
                    <div class="form-group">
                            <label class="form-label">รหัสสินค้า <span style="color: #ef4444;">*</span></label>
                            <div id="child-part-select" style="position: relative; min-width: 0; max-width: 100%;">
                                <input type="hidden" id="child-code" value="" />
                                <div
                                    id="child-code-selected"
                                    style="
                                        width: 100%;
                                        max-width: 100%;
                                        padding: 3px 12px;
                                        border: 2px solid #d1d5db;
                                        border-radius: 0.75rem;
                                        background: #ffffff;
                                        min-height: 44px;
                                        display: flex;
                                        align-items: center;
                                        justify-content: space-between;
                                        color: #6b7280;
                                        cursor: pointer;
                                        box-sizing: border-box;
                                        font-size: 14px;
                                        line-height: 1.25;
                                        overflow: hidden;
                                        white-space: nowrap;
                                        flex-wrap: nowrap;
                                    "
                                >
                                    <span id="child-code-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือก รหัสสินค้า</span>
                                    <span style="display:flex; align-items:center; gap:12px; flex-shrink: 0;">
                                        <button
                                            type="button"
                                            id="child-code-clear"
                                            aria-label="clear"
                                            style="
                                                width: 28px;
                                                height: 28px;
                                                border-radius: 9999px;
                                                border: none;
                                                background: transparent;
                                                color: #9ca3af;
                                                cursor: pointer;
                                                display: none;
                                                font-size: 16px;
                                                line-height: 28px;
                                            "
                                        >×</button>
                                        <span id="child-code-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                    </span>
                                </div>
                                <div
                                    id="child-code-dropdown"
                                    style="
                                        position: absolute;
                                        top: calc(100% + 6px);
                                        left: 0;
                                        right: 0;
                                        background: #ffffff;
                                        border: 1px solid #e5e7eb;
                                        border-radius: 0.75rem;
                                        box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                        z-index: 999999999;
                                        display: none;
                                        overflow: hidden;
                                    "
                                >
                                    <div style="padding: 10px;">
                                        <input
                                            id="child-code-search"
                                            placeholder="ค้นหา..."
                                            style="
                                                width: 100%;
                                                padding: 10px 12px;
                                                border: 2px solid #3b82f6;
                                                border-radius: 0.75rem;
                                                outline: none;
                                                box-sizing: border-box;
                                                font-size: 14px;
                                                line-height: 1.25;
                                            "
                                        />
                                    </div>
                                    <div id="child-code-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                </div>
                            </div>
                       </div>
                    <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px;">
                       
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="child-quantity" type="text" inputmode="decimal" class="compact-input" placeholder="0" value="${Number(grandchild.quantity ?? 0) > 0 ? Number(grandchild.quantity ?? 0).toFixed(2) : '0'}" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">สั่งซื้อไปแล้ว</label>
                            <input id="child-qty-ordered" type="text" inputmode="decimal" class="compact-input" placeholder="0" value="${Number(grandchild.orderedQty ?? 0) > 0 ? Number(grandchild.orderedQty ?? 0).toFixed(2) : '0'}" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">คงเหลือ</label>
                            <input id="child-qty-remaining" type="text" readonly tabindex="-1" class="compact-input" placeholder="0" value="${initialQtyBalance === 0 ? '0' : (initialQtyBalance % 1 === 0 ? String(initialQtyBalance) : initialQtyBalance.toFixed(2))}" style="background:#e5e7eb; cursor:not-allowed;" title="คำนวณจาก ปริมาณ − สั่งซื้อไปแล้ว" />
                        </div>
                        <div class="form-group">
                            <label class="form-label" id="child-unit-label">หน่วย</label>
                            <input id="child-unit" class="compact-input" placeholder="หน่วย" value="${String(initialUnit ?? '').replace(/"/g, '&quot;')}" disabled />
                            <div id="child-unit-dropdown-container" style="display: none;">
                                <div id="child-unit-select" style="position: relative; min-width: 0; max-width: 100%;">
                                    <input type="hidden" id="child-unit-hidden" value="${grandchild.isOther ? String(initialUnit ?? '').replace(/"/g, '&quot;') : ''}" />
                                    <div
                                        id="child-unit-selected"
                                        style="
                                            width: 100%;
                                            max-width: 100%;
                                            padding: 3px 12px;
                                            border: 2px solid #d1d5db;
                                            border-radius: 0.75rem;
                                            background: #ffffff;
                                            min-height: 44px;
                                            display: flex;
                                            align-items: center;
                                            justify-content: space-between;
                                            color: #6b7280;
                                            cursor: pointer;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    >
                                        <span id="child-unit-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">${grandchild.isOther && initialUnit ? String(initialUnit).replace(/"/g, '&quot;') : 'เลือกหน่วย'}</span>
                                        <span id="child-unit-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                    </div>
                                    <div
                                        id="child-unit-dropdown"
                                        style="
                                            position: absolute;
                                            top: calc(100% + 6px);
                                            left: 0;
                                            right: 0;
                                            background: #ffffff;
                                            border: 1px solid #e5e7eb;
                                            border-radius: 0.75rem;
                                            box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                            z-index: 999999999;
                                            display: none;
                                            overflow: hidden;
                                        "
                                    >
                                        <div style="padding: 10px;">
                                            <input
                                                id="child-unit-search"
                                                placeholder="ค้นหา..."
                                                style="
                                                    width: 100%;
                                                    padding: 10px 12px;
                                                    border: 2px solid #3b82f6;
                                                    border-radius: 0.75rem;
                                                    outline: none;
                                                    box-sizing: border-box;
                                                    font-size: 14px;
                                                    line-height: 1.25;
                                                "
                                            />
                                        </div>
                                        <div id="child-unit-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Supplier <span style="color: #ef4444;">*</span></label>
                        <div id="child-supplier-select" style="position: relative; min-width: 0; max-width: 100%;">
                            <input type="hidden" id="child-supplier" value="" />
                            <div
                                id="child-supplier-selected"
                                style="
                                    width: 100%;
                                    max-width: 100%;
                                    padding: 3px 12px;
                                    border: 2px solid #d1d5db;
                                    border-radius: 0.75rem;
                                    background: #ffffff;
                                    min-height: 44px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: space-between;
                                    color: #6b7280;
                                    cursor: pointer;
                                    box-sizing: border-box;
                                    font-size: 14px;
                                    line-height: 1.25;
                                    overflow: hidden;
                                    white-space: nowrap;
                                    flex-wrap: nowrap;
                                "
                            >
                                <span id="child-supplier-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">เลือก Supplier</span>
                                <span style="display:flex; align-items:center; gap:12px; flex-shrink: 0;">
                                    <button
                                        type="button"
                                        id="child-supplier-clear"
                                        aria-label="clear"
                                        style="
                                            width: 28px;
                                            height: 28px;
                                            border-radius: 9999px;
                                            border: none;
                                            background: transparent;
                                            color: #9ca3af;
                                            cursor: pointer;
                                            display: none;
                                            font-size: 16px;
                                            line-height: 28px;
                                        "
                                    >×</button>
                                    <span id="child-supplier-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                </span>
                            </div>
                            <div
                                id="child-supplier-dropdown"
                                style="
                                    position: absolute;
                                    top: calc(100% + 6px);
                                    left: 0;
                                    right: 0;
                                    background: #ffffff;
                                    border: 1px solid #e5e7eb;
                                    border-radius: 0.75rem;
                                    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                    z-index: 999999999;
                                    display: none;
                                    overflow: hidden;
                                "
                            >
                                <div style="padding: 10px;">
                                    <input
                                        id="child-supplier-search"
                                        placeholder="ค้นหา..."
                                        style="
                                            width: 100%;
                                            padding: 10px 12px;
                                            border: 2px solid #3b82f6;
                                            border-radius: 0.75rem;
                                            outline: none;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    />
                                </div>
                                <div id="child-supplier-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                            </div>
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title text-base">ค่าวัสดุ</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-price" type="number" class="compact-input" placeholder="0.00" step="0.01" value="${Number(grandchild.pricePerUnit ?? 0) || 0}" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 12px 16px; margin-bottom: 8px;">
                            <div class="section-title text-base" style="margin: 0;">ราคาค่าแรง</div>
                            <label style="display: flex; align-items: center; gap: 6px; margin: 0; cursor: pointer; white-space: nowrap;">
                                <input type="checkbox" id="child-labor-responsible-ptg" style="width: 16px; height: 16px; cursor: pointer;" ${initialLaborResponsible === 1 ? 'checked' : ''} />
                                <span style="font-size: 14px;">คนงาน PTG</span>
                            </label>
                            <label style="display: flex; align-items: center; gap: 6px; margin: 0; cursor: pointer; white-space: nowrap;">
                                <input type="checkbox" id="child-labor-responsible-contractor" style="width: 16px; height: 16px; cursor: pointer;" ${initialLaborResponsible === 2 ? 'checked' : ''} />
                                <span style="font-size: 14px;">ผู้รับเหมา</span>
                            </label>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div class="form-group">
                                <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                                <input id="child-labor" type="number" class="compact-input" placeholder="0.00" step="0.01" value="${Number(grandchild.laborPricePerUnit ?? 0) || 0}" />
                            </div>
                            <div class="form-group">
                                <label class="form-label">หน่วย</label>
                                <div id="labor-unit-select" style="position: relative; min-width: 0; max-width: 100%;">
                                    <input type="hidden" id="labor_unit" value="${String(grandchild.laborUnit ?? '').replace(/"/g, '&quot;')}" />
                                    <div
                                        id="labor-unit-selected"
                                        style="
                                            width: 100%;
                                            max-width: 100%;
                                            padding: 3px 12px;
                                            border: 2px solid #d1d5db;
                                            border-radius: 0.75rem;
                                            background: #ffffff;
                                            min-height: 44px;
                                            display: flex;
                                            align-items: center;
                                            justify-content: space-between;
                                            color: #6b7280;
                                            cursor: pointer;
                                            box-sizing: border-box;
                                            font-size: 14px;
                                            line-height: 1.25;
                                        "
                                    >
                                        <span id="labor-unit-selected-label" style="flex: 1; min-width: 0; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px;">${grandchild.laborUnit ? String(grandchild.laborUnit).replace(/"/g, '&quot;') : 'เลือกหน่วย'}</span>
                                        <span id="labor-unit-arrow" style="color:#111827; font-size:16px; line-height: 1;">▾</span>
                                    </div>
                                    <div
                                        id="labor-unit-dropdown"
                                        style="
                                            position: absolute;
                                            top: calc(100% + 6px);
                                            left: 0;
                                            right: 0;
                                            background: #ffffff;
                                            border: 1px solid #e5e7eb;
                                            border-radius: 0.75rem;
                                            box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                            z-index: 999999999;
                                            display: none;
                                            overflow: hidden;
                                        "
                                    >
                                        <div style="padding: 10px;">
                                            <input
                                                id="labor-unit-search"
                                                placeholder="ค้นหา..."
                                                style="
                                                    width: 100%;
                                                    padding: 10px 12px;
                                                    border: 2px solid #3b82f6;
                                                    border-radius: 0.75rem;
                                                    outline: none;
                                                    box-sizing: border-box;
                                                    font-size: 14px;
                                                    line-height: 1.25;
                                                "
                                            />
                                        </div>
                                        <div id="labor-unit-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `,
      width: '700px',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'บันทึกการแก้ไข',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#3085d6',
      allowOutsideClick: false,
      allowEscapeKey: false,
      customClass: { popup: 'compact-modal' },
      willClose: (popupEl) => {
        const p = popupEl as any;
        if (p?._onOutsidePointerDown) document.removeEventListener('pointerdown', p._onOutsidePointerDown, true);
        if (p?._onSupplierOutsidePointerDown) document.removeEventListener('pointerdown', p._onSupplierOutsidePointerDown, true);
        if (p?._onCompanyOutsidePointerDown) document.removeEventListener('pointerdown', p._onCompanyOutsidePointerDown, true);
        if (p?._onUnitOutsidePointerDown) document.removeEventListener('pointerdown', p._onUnitOutsidePointerDown, true);
        if (p?._onLaborUnitOutsidePointerDown) document.removeEventListener('pointerdown', p._onLaborUnitOutsidePointerDown, true);
        if (p?._onResize) window.removeEventListener('resize', p._onResize);
        if (p?._onLaborUnitResize) window.removeEventListener('resize', p._onLaborUnitResize);
        if (p?._onScroll) window.removeEventListener('scroll', p._onScroll, true);
        if (p?._onLaborUnitScroll) window.removeEventListener('scroll', p._onLaborUnitScroll, true);
        if (p?._detachDropdown) p._detachDropdown();
        if (p?._detachLaborUnitDropdown) p._detachLaborUnitDropdown();
      },
      didOpen: (popup) => {
        applyQuantityInputBehavior(popup.querySelector('#child-quantity') as HTMLInputElement | null);
        applyQuantityInputBehavior(popup.querySelector('#child-qty-ordered') as HTMLInputElement | null);
        // ให้ปุ่มบันทึกกดได้เสมอ แล้วใช้ validation message ใน preConfirm แทน
        const confirmButton = popup.querySelector('.swal2-confirm') as HTMLButtonElement | null;

        // Function เพื่อตรวจสอบว่าฟิลด์ required ครบหรือไม่
        const checkRequiredFields = () => {
          const nameInput = popup.querySelector('#child-name') as HTMLInputElement | null;
          const partNoInput = popup.querySelector('#child-code') as HTMLInputElement | null;
          const supplierInput = popup.querySelector('#child-supplier') as HTMLInputElement | null;
          const companyInput = popup.querySelector('#child-company') as HTMLInputElement | null;
          const isOtherCheckbox = popup.querySelector('#child-is-other') as HTMLInputElement | null;
          const isOther = isOtherCheckbox?.checked || false;

          // ตรวจสอบหน่วย (ถ้า Other ติ๊ก ต้องอ่านจาก dropdown, ถ้าไม่ติ๊กอ่านจาก input)
          const unitInput = popup.querySelector('#child-unit') as HTMLInputElement | null;
          const unitHiddenInput = popup.querySelector('#child-unit-hidden') as HTMLInputElement | null;
          const unit = isOther ? (unitHiddenInput?.value || '') : (unitInput?.value || '');

          const name = nameInput?.value?.trim() || '';
          const partNo = partNoInput?.value || '';
          const supplierId = supplierInput?.value || '';
          const companyId = companyInput?.value || '';

          // ถ้า Other ไม่ติ๊ก: ต้องมี name, partNo, supplierId, companyId
          // ถ้า Other ติ๊ก: ต้องมี name, supplierId, unit (partNo และ companyId ไม่ต้อง)
          // หน่วยค่าแรงไม่บังคับ (มีตัวเลือก 'ไม่ระบุ')
          if (isOther) {
            return name && supplierId && unit;
          } else {
            return name && partNo && supplierId && companyId;
          }
        };

        // คง helper นี้ไว้เพื่อไม่กระทบ event เดิม แต่ไม่ disable ปุ่มแล้ว
        const updateConfirmButton = () => {
          if (confirmButton) {
            confirmButton.disabled = false;
            confirmButton.style.opacity = '1';
            confirmButton.style.cursor = 'pointer';
          }
        };

        // ปุ่มบันทึกไม่ถูก disable แล้ว ให้ตรวจสอบตอนกดบันทึกใน preConfirm
        if (confirmButton) {
          confirmButton.disabled = false;
          confirmButton.style.opacity = '1';
          confirmButton.style.cursor = 'pointer';
        }

        // reuse logic โดยการ copy ส่วนสำคัญจาก add (dropdown + validations)
        const searchInput = popup.querySelector('#child-code-search') as HTMLInputElement | null;
        const listContainer = popup.querySelector('#child-code-list') as HTMLDivElement | null;
        const dropdown = popup.querySelector('#child-code-dropdown') as HTMLDivElement | null;
        const hiddenInput = popup.querySelector('#child-code') as HTMLInputElement | null;
        const selectedDisplay = popup.querySelector('#child-code-selected') as HTMLDivElement | null;
        const selectedLabelEl = popup.querySelector('#child-code-selected-label') as HTMLSpanElement | null;
        const clearBtn = popup.querySelector('#child-code-clear') as HTMLButtonElement | null;
        const arrowEl = popup.querySelector('#child-code-arrow') as HTMLSpanElement | null;
        const unitInput = popup.querySelector('#child-unit') as HTMLInputElement | null;
        const qtyInput = popup.querySelector('#child-quantity') as HTMLInputElement | null;
        const priceInput = popup.querySelector('#child-price') as HTMLInputElement | null;
        const laborInput = popup.querySelector('#child-labor') as HTMLInputElement | null;
        const laborUnitHiddenInput = popup.querySelector('#labor_unit') as HTMLInputElement | null;
        const laborUnitSelectedDisplay = popup.querySelector('#labor-unit-selected') as HTMLDivElement | null;
        const laborUnitSelectedLabelEl = popup.querySelector('#labor-unit-selected-label') as HTMLSpanElement | null;
        const laborUnitArrowEl = popup.querySelector('#labor-unit-arrow') as HTMLSpanElement | null;
        const laborUnitDropdown = popup.querySelector('#labor-unit-dropdown') as HTMLDivElement | null;
        const laborUnitSearchInput = popup.querySelector('#labor-unit-search') as HTMLInputElement | null;
        const laborUnitListContainer = popup.querySelector('#labor-unit-list') as HTMLDivElement | null;
        const marginInput = popup.querySelector('#child-margin') as HTMLInputElement | null;
        if (!searchInput || !listContainer || !dropdown || !hiddenInput || !selectedDisplay || !selectedLabelEl || !clearBtn || !arrowEl) return;

        const preventNegative = (el: HTMLInputElement | null) => {
          if (!el) return;
          el.setAttribute('min', '0');
          el.addEventListener('keydown', (ev: KeyboardEvent) => {
            if (ev.key === '-' || ev.key === 'Minus') ev.preventDefault();
          });
          el.addEventListener('input', () => {
            if (el.value.includes('-')) el.value = el.value.replace(/-/g, '');
            const n = parseFloat(el.value);
            if (!Number.isNaN(n) && n < 0) el.value = '0';
          });
        };
        preventNegative(qtyInput);
        preventNegative(popup.querySelector('#child-qty-ordered') as HTMLInputElement | null);
        preventNegative(priceInput);
        preventNegative(laborInput);
        preventNegative(marginInput);

        const onQtyOrOrderedInputEdit = () => syncLv3QtyBalanceFields(popup);
        qtyInput?.addEventListener('input', onQtyOrOrderedInputEdit);
        popup.querySelector('#child-qty-ordered')?.addEventListener('input', onQtyOrOrderedInputEdit);
        syncLv3QtyBalanceFields(popup);

        const laborPtgCbEdit = popup.querySelector('#child-labor-responsible-ptg') as HTMLInputElement | null;
        const laborContractorCbEdit = popup.querySelector('#child-labor-responsible-contractor') as HTMLInputElement | null;
        if (laborPtgCbEdit && laborContractorCbEdit) {
          laborPtgCbEdit.addEventListener('change', () => {
            if (laborPtgCbEdit.checked) laborContractorCbEdit.checked = false;
          });
          laborContractorCbEdit.addEventListener('change', () => {
            if (laborContractorCbEdit.checked) laborPtgCbEdit.checked = false;
          });
        }

        let selectedValue = '';
        let selectedLabel = 'เลือก รหัสสินค้า';
        let filteredOptions = [...partOptions];
        let isOpen = false;

        const shortenSelectedLabel = (fullLabel: string): string => {
          const full = (fullLabel ?? '').trim();
          if (!full) return 'เลือก รหัสสินค้า';
          const firstPart = full.split(' - ')[0]?.trim() || full;
          const maxChars = 10;
          if (firstPart.length <= maxChars) return firstPart;
          return `${firstPart.slice(0, maxChars).trim()}...`;
        };

        const setSelected = (value: string, label: string, unitText?: string, iumCode?: string, tier?: string) => {
          selectedValue = value;
          selectedLabel = label || 'เลือก รหัสสินค้า';
          hiddenInput.value = selectedValue;
          hiddenInput.setAttribute('data-ium', selectedValue ? (iumCode || '') : '');
          hiddenInput.setAttribute('data-tier', selectedValue ? (tier || '') : '');
          // เก็บชื่อสินค้า (partName) แยกจาก label เพื่อใช้ส่งเข้า API
          let partName = '';
          const rawLabel = label || '';
          const pipeIndex = rawLabel.indexOf('|');
          if (pipeIndex >= 0) {
            partName = rawLabel.slice(pipeIndex + 1).trim();
          } else {
            const dashIndex = rawLabel.indexOf('-');
            if (dashIndex >= 0) {
              partName = rawLabel.slice(dashIndex + 1).trim();
            }
          }
          hiddenInput.setAttribute('data-part-name', selectedValue ? partName : '');
          // แสดงข้อความทั้งหมดไม่ตัดทอน
          selectedLabelEl.textContent = selectedValue ? selectedLabel : 'เลือก รหัสสินค้า';
          selectedLabelEl.style.color = selectedValue ? '#111827' : '#6b7280';
          clearBtn.style.display = selectedValue ? 'inline-block' : 'none';
          const titleVal = selectedValue ? selectedLabel : '';
          selectedLabelEl.title = titleVal;
          selectedDisplay.title = titleVal;
          // เปลี่ยนหน่วยตามที่เลือกใหม่
          if (unitInput) {
            unitInput.value = selectedValue ? (unitText || '') : '';
          }

          // Update confirm button state
          updateConfirmButton();
        };

        // positioning + body portal
        const originalDropdownParent = dropdown.parentElement;
        const originalDropdownNextSibling = dropdown.nextSibling;
        const positionDropdown = () => {
          const rect = selectedDisplay.getBoundingClientRect();
          dropdown.style.position = 'fixed';
          dropdown.style.top = `${rect.bottom + 6}px`;
          dropdown.style.left = `${rect.left}px`;
          dropdown.style.width = `${rect.width}px`;
          dropdown.style.zIndex = '999999999';
        };
        const attachDropdownToBody = () => {
          if (dropdown.parentElement !== document.body) document.body.appendChild(dropdown);
          positionDropdown();
        };
        const detachDropdown = () => {
          if (originalDropdownParent && dropdown.parentElement === document.body) {
            if (originalDropdownNextSibling && originalDropdownParent.contains(originalDropdownNextSibling)) {
              originalDropdownParent.insertBefore(dropdown, originalDropdownNextSibling);
            } else {
              originalDropdownParent.appendChild(dropdown);
            }
          }
          dropdown.style.position = 'absolute';
          dropdown.style.top = 'calc(100% + 6px)';
          dropdown.style.left = '0';
          dropdown.style.right = '0';
          dropdown.style.width = '';
          dropdown.style.zIndex = '1000';
        };
        const handleWindowReposition = () => {
          if (isOpen) positionDropdown();
        };
        (popup as any)._detachDropdown = detachDropdown;
        (popup as any)._onResize = handleWindowReposition;
        (popup as any)._onScroll = handleWindowReposition;

        const setOpen = (open: boolean) => {
          isOpen = open;
          dropdown.style.display = open ? 'block' : 'none';
          selectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
          arrowEl.textContent = open ? '▴' : '▾';
          if (open) {
            attachDropdownToBody();
            window.addEventListener('resize', handleWindowReposition);
            window.addEventListener('scroll', handleWindowReposition, true);
            searchInput.focus();
          } else {
            window.removeEventListener('resize', handleWindowReposition);
            window.removeEventListener('scroll', handleWindowReposition, true);
            detachDropdown();
          }
        };

        const renderList = () => {
          listContainer.innerHTML = '';
          if (filteredOptions.length === 0) {
            const noResult = document.createElement('div');
            noResult.style.padding = '10px 14px';
            noResult.style.color = '#6b7280';
            noResult.style.fontSize = '14px';
            noResult.style.lineHeight = '1.25';
            noResult.textContent = 'ไม่พบข้อมูล';
            listContainer.appendChild(noResult);
            return;
          }
          filteredOptions.forEach((option) => {
            const item = document.createElement('div');
            item.style.padding = '8px 12px';
            item.style.cursor = 'pointer';
            item.style.borderRadius = '10px';
            item.style.margin = '0 10px';
            item.style.fontSize = '14px';
            item.style.lineHeight = '1.25';
            item.textContent = option.label;
            if (option.value === selectedValue) {
              item.style.backgroundColor = '#3b82f6';
              item.style.color = 'white';
            } else {
              item.style.backgroundColor = 'white';
              item.style.color = '#111827';
            }
            item.addEventListener('mouseenter', () => {
              if (option.value !== selectedValue) item.style.backgroundColor = '#eff6ff';
            });
            item.addEventListener('mouseleave', () => {
              if (option.value !== selectedValue) item.style.backgroundColor = 'white';
            });
            item.addEventListener('click', () => {
              setSelected(option.value, option.label, option.unitText, option.iumCode, option.tier);
              // เปลี่ยนหน่วยตามที่เลือกใหม่ (ถ้าไม่มี unitText จาก ERP ให้ใช้ initialUnit)
              if (unitInput) {
                unitInput.value = option.unitText || initialUnit || '';
              }
              setOpen(false);
            });
            listContainer.appendChild(item);
          });
        };

        selectedDisplay.addEventListener('click', (e) => {
          e.stopPropagation();
          setOpen(!isOpen);
        });
        // Search functionality with API call when typing at least 3 characters
        let searchTimeout: NodeJS.Timeout | null = null;
        let isSearching = false;

        searchInput.addEventListener('input', async () => {
          const term = searchInput.value.trim();
          const termLower = term.toLowerCase();

          // Clear previous timeout
          if (searchTimeout) {
            clearTimeout(searchTimeout);
          }

          // ถ้าน้อยกว่า 3 ตัวอักษร: แสดงข้อความแจ้งเตือน ไม่ยิง API
          if (term.length < 3) {
            filteredOptions = [];
            const messageDiv = document.createElement('div');
            messageDiv.style.padding = '10px 14px';
            messageDiv.style.color = '#6b7280';
            messageDiv.style.fontSize = '14px';
            messageDiv.style.textAlign = 'center';
            messageDiv.textContent = term.length > 0
              ? 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษร'
              : 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา';
            listContainer.innerHTML = '';
            listContainer.appendChild(messageDiv);
            return;
          }

          // Show loading state
          if (!isSearching) {
            isSearching = true;
            const loadingDiv = document.createElement('div');
            loadingDiv.id = 'search-loading';
            loadingDiv.style.padding = '10px 14px';
            loadingDiv.style.color = '#6b7280';
            loadingDiv.style.fontSize = '14px';
            loadingDiv.style.textAlign = 'center';
            loadingDiv.textContent = 'กำลังค้นหา...';
            listContainer.innerHTML = '';
            listContainer.appendChild(loadingDiv);
          }

          // Debounce: wait 500ms before calling API
          searchTimeout = setTimeout(async () => {
            try {
              // Call API with searchTerm - ใช้ companyCodeRef.current เพื่อให้ได้ค่าใหม่ล่าสุด
              const currentCompanyCode = companyCodeRef.current || 'PTG24';
              const searchResults = await loadPartsWithSearch(term, currentCompanyCode);

              // Convert search results to options format
              const searchPartOptions = searchResults
                .map((p: PartItem) => {
                  const code = p.partNum?.trim() ?? p.partNo ?? p.code ?? p.itemCode ?? '';
                  const name = p.partDescription?.trim() ?? p.partName ?? p.name ?? p.itemName ?? '';
                  if (!code) return null;
                  const label = name ? `${code} | ${name}` : code;
                  const displayLabel = name ? `${code} | ${name}` : code;
                  const unitText = (p.uomDesc ?? p.ium ?? p.uom ?? '').trim();
                  const iumCode = (p.ium ?? '').trim() || (p.uom ?? '').trim();
                  const tier = p.xGroup_c ?? p.tier ?? '';
                  return { value: code, label, displayLabel, unitText, iumCode, tier };
                })
                .filter((item): item is { value: string; label: string; displayLabel: string; unitText: string; iumCode: string; tier: any } => item !== null);

              // Filter by search term (client-side filter for additional matching)
              filteredOptions = searchPartOptions.filter(opt =>
                (opt.displayLabel || opt.label).toLowerCase().includes(termLower) ||
                opt.value.toLowerCase().includes(termLower)
              );

              // Update partOptions to include search results
              partOptions.length = 0;
              partOptions.push(...searchPartOptions);

              renderList();
              setOpen(true);
            } catch (error) {
              console.error('Error searching parts:', error);
              filteredOptions = [];
              renderList();
            } finally {
              isSearching = false;
            }
          }, 500);
        });
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setSelected('', 'เลือก รหัสสินค้า', '', '');
          if (unitInput) unitInput.value = '';
          searchInput.value = '';
          filteredOptions = [];
          const messageDiv = document.createElement('div');
          messageDiv.style.padding = '10px 14px';
          messageDiv.style.color = '#6b7280';
          messageDiv.style.fontSize = '14px';
          messageDiv.style.textAlign = 'center';
          messageDiv.textContent = 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา';
          listContainer.innerHTML = '';
          listContainer.appendChild(messageDiv);
          setOpen(true);
        });
        const onOutsidePointerDown = (e: Event) => {
          if (!isOpen) return;
          const target = e.target as Node | null;
          if (!target) return;
          if (selectedDisplay.contains(target) || dropdown.contains(target)) return;
          setOpen(false);
        };
        document.addEventListener('pointerdown', onOutsidePointerDown, true);
        (popup as any)._onOutsidePointerDown = onOutsidePointerDown;

        // Initial render - ถ้ามี initialPart ให้แสดงใน dropdown ถ้าไม่มีให้แสดงข้อความแจ้งเตือน
        if (initialPart && partOptions.length > 0) {
          filteredOptions = [...partOptions];
          renderList();
        } else {
          filteredOptions = [];
          const initialMessageDiv = document.createElement('div');
          initialMessageDiv.style.padding = '10px 14px';
          initialMessageDiv.style.color = '#6b7280';
          initialMessageDiv.style.fontSize = '14px';
          initialMessageDiv.style.textAlign = 'center';
          initialMessageDiv.textContent = 'กรุณาพิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา';
          listContainer.innerHTML = '';
          listContainer.appendChild(initialMessageDiv);
        }
        // preselect ค่าเดิม
        if (initialPart) {
          setSelected(initialPart.value, initialPart.label, initialPart.unitText, initialPart.iumCode);
          if (unitInput) unitInput.value = initialUnit;
        } else if (grandchild.partNo) {
          setSelected(grandchild.partNo, grandchild.partNo, initialUnit, initialIum);
          if (unitInput) unitInput.value = initialUnit;
        } else {
          setSelected('', 'เลือก รหัสสินค้า', '');
        }
        setOpen(false);

        // ========== Supplier Dropdown Logic ==========
        const supplierSearchInput = popup.querySelector('#child-supplier-search') as HTMLInputElement | null;
        const supplierListContainer = popup.querySelector('#child-supplier-list') as HTMLDivElement | null;
        const supplierDropdown = popup.querySelector('#child-supplier-dropdown') as HTMLDivElement | null;
        const supplierHiddenInput = popup.querySelector('#child-supplier') as HTMLInputElement | null;
        const supplierSelectedDisplay = popup.querySelector('#child-supplier-selected') as HTMLDivElement | null;
        const supplierSelectedLabelEl = popup.querySelector('#child-supplier-selected-label') as HTMLSpanElement | null;
        const supplierClearBtn = popup.querySelector('#child-supplier-clear') as HTMLButtonElement | null;
        const supplierArrowEl = popup.querySelector('#child-supplier-arrow') as HTMLSpanElement | null;

        if (!supplierSearchInput || !supplierListContainer || !supplierDropdown || !supplierHiddenInput || !supplierSelectedDisplay || !supplierSelectedLabelEl || !supplierClearBtn || !supplierArrowEl) {
          // ถ้าไม่มี supplier elements ก็ข้ามไป
        } else {
          // Function สำหรับเรียก API supplier
          const fetchSuppliers = async (searchText: string = '') => {
            try {
              // ใช้ username ที่เก็บไว้จาก closure
              if (!currentUsername) {
                console.error('No username found');
                return [];
              }

              const tokenVal = encrypt(currentUsername);

              // เรียก API เพื่อแปลง tokenVal เป็น token จริง
              const authResponse = await fetch(
                `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
                {
                  method: 'POST',
                  headers: {
                    accept: '*/*',
                  },
                }
              );

              if (!authResponse.ok) {
                throw new Error(`Failed to get auth token: ${authResponse.status}`);
              }

              const authData = await authResponse.json();
              const actualToken = authData?.results?.token;

              if (!actualToken) {
                throw new Error('Token not found in auth response');
              }

              // ใช้ companyCodeRef.current เพื่อให้ได้ค่าใหม่ล่าสุด
              const currentCompanyCode = companyCodeRef.current || 'PTG24';
              const url = `${APPROVAL_API_BASE_URL}/v1/supplier/supplierActive/${currentCompanyCode}`;

              const response = await fetch(url, {
                method: 'POST',
                headers: {
                  accept: '*/*',
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${actualToken}`
                },
                body: JSON.stringify({
                  page: 1,
                  pageSize: 100,
                  searchText: searchText,
                  vendorID: '',
                  dateStart: '',
                  dateEnd: ''
                })
              });

              if (!response.ok) {
                throw new Error('Failed to fetch suppliers');
              }

              const data = await response.json();
              if (data.status === 'success' && Array.isArray(data.results)) {
                const mapped = data.results.map((item: any) => ({
                  value: item.vendorID || '',
                  label: item.vendorID + ' | ' + item.name || '',
                  tier: item.xGroup_c || ''
                })).filter((item: any) => item.value && item.label);
                return [{ value: '00000000', label: '00000000 | ไม่ระบุ', tier: '' }, ...mapped];
              }
              return [{ value: '00000000', label: '00000000 | ไม่ระบุ', tier: '' }];
            } catch (error) {
              console.error('Error fetching suppliers:', error);
              return [{ value: '00000000', label: '00000000 | ไม่ระบุ', tier: '' }];
            }
          };

          let supplierSelectedValue = initialSupplierId || '';
          let supplierSelectedLabel = initialSupplierName || 'เลือก Supplier';
          let supplierOptions: Array<{ value: string; label: string; tier: any }> = [];
          let supplierFilteredOptions: Array<{ value: string; label: string; tier: any }> = [];
          let isSupplierOpen = false;
          let supplierLoading = false;

          const supplierSetSelected = (value: string, label: string, tier?: any) => {
            supplierSelectedValue = value;
            supplierSelectedLabel = label || 'เลือก Supplier';
            supplierHiddenInput.value = supplierSelectedValue;
            // เก็บเฉพาะชื่อ (ตัด "vendorID | " ออก) ใน data-supplier-name
            const supplierCleanName = supplierSelectedLabel.includes('|') ? supplierSelectedLabel.split('|')[1].trim() : supplierSelectedLabel;
            supplierHiddenInput.setAttribute('data-supplier-name', supplierCleanName);
            supplierHiddenInput.setAttribute('data-tier', tier || '');
            supplierSelectedLabelEl.textContent = supplierSelectedValue ? supplierSelectedLabel : 'เลือก Supplier';
            supplierSelectedLabelEl.style.color = supplierSelectedValue ? '#111827' : '#6b7280';
            supplierClearBtn.style.display = supplierSelectedValue ? 'inline-block' : 'none';
            supplierSelectedLabelEl.title = supplierSelectedValue ? supplierSelectedLabel : '';
            supplierSelectedDisplay.title = supplierSelectedValue ? supplierSelectedLabel : '';

            // Update confirm button state
            updateConfirmButton();
          };

          const supplierPositionDropdown = () => {
            const rect = supplierSelectedDisplay.getBoundingClientRect();
            supplierDropdown.style.position = 'fixed';
            supplierDropdown.style.top = `${rect.bottom + 6}px`;
            supplierDropdown.style.left = `${rect.left}px`;
            supplierDropdown.style.width = `${rect.width}px`;
            supplierDropdown.style.zIndex = '999999999';
          };

          const supplierAttachDropdownToBody = () => {
            if (supplierDropdown.parentElement !== document.body) {
              document.body.appendChild(supplierDropdown);
            }
            supplierPositionDropdown();
          };

          const supplierDetachDropdown = () => {
            const originalParent = supplierDropdown.parentElement?.parentElement;
            if (originalParent && supplierDropdown.parentElement === document.body) {
              const supplierSelectDiv = popup.querySelector('#child-supplier-select');
              if (supplierSelectDiv) {
                supplierSelectDiv.appendChild(supplierDropdown);
              }
            }
            supplierDropdown.style.position = 'absolute';
            supplierDropdown.style.top = 'calc(100% + 6px)';
            supplierDropdown.style.left = '0';
            supplierDropdown.style.right = '0';
            supplierDropdown.style.width = '';
            supplierDropdown.style.zIndex = '1000';
          };

          const supplierHandleWindowReposition = () => {
            if (isSupplierOpen) supplierPositionDropdown();
          };

          const supplierSetOpen = (open: boolean) => {
            isSupplierOpen = open;
            supplierDropdown.style.display = open ? 'block' : 'none';
            supplierSelectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
            supplierArrowEl.textContent = open ? '▴' : '▾';
            if (open) {
              supplierAttachDropdownToBody();
              window.addEventListener('resize', supplierHandleWindowReposition);
              window.addEventListener('scroll', supplierHandleWindowReposition, true);
              supplierSearchInput.focus();
            } else {
              window.removeEventListener('resize', supplierHandleWindowReposition);
              window.removeEventListener('scroll', supplierHandleWindowReposition, true);
              supplierDetachDropdown();
            }
          };

          const supplierRenderList = () => {
            supplierListContainer.innerHTML = '';

            if (supplierLoading) {
              const loading = document.createElement('div');
              loading.style.padding = '10px 14px';
              loading.style.color = '#6b7280';
              loading.style.fontSize = '14px';
              loading.style.textAlign = 'center';
              loading.textContent = 'กำลังโหลด...';
              supplierListContainer.appendChild(loading);
              return;
            }

            if (supplierFilteredOptions.length === 0) {
              const noResult = document.createElement('div');
              noResult.style.padding = '10px 14px';
              noResult.style.color = '#6b7280';
              noResult.style.fontSize = '14px';
              noResult.style.lineHeight = '1.25';
              noResult.textContent = 'ไม่พบข้อมูล';
              supplierListContainer.appendChild(noResult);
              return;
            }

            supplierFilteredOptions.forEach((option) => {
              const item = document.createElement('div');
              item.style.padding = '8px 12px';
              item.style.cursor = 'pointer';
              item.style.borderRadius = '10px';
              item.style.margin = '0 10px';
              item.style.fontSize = '14px';
              item.style.lineHeight = '1.25';
              item.textContent = option.label;

              if (option.value === supplierSelectedValue) {
                item.style.backgroundColor = '#3b82f6';
                item.style.color = 'white';
              } else {
                item.style.backgroundColor = 'white';
                item.style.color = '#111827';
              }

              item.addEventListener('mouseenter', () => {
                if (option.value !== supplierSelectedValue) {
                  item.style.backgroundColor = '#eff6ff';
                }
              });

              item.addEventListener('mouseleave', () => {
                if (option.value !== supplierSelectedValue) {
                  item.style.backgroundColor = 'white';
                }
              });

              item.addEventListener('click', () => {
                supplierSetSelected(option.value, option.label, option.tier);
                supplierSetOpen(false);
              });

              supplierListContainer.appendChild(item);
            });
          };

          // Load suppliers on open
          const loadSuppliers = async (searchText: string = '') => {
            supplierLoading = true;
            supplierRenderList();
            supplierOptions = await fetchSuppliers(searchText);
            supplierFilteredOptions = [...supplierOptions];
            supplierLoading = false;
            supplierRenderList();

            // ถ้ามี initialSupplierId ให้เลือก supplier นั้น
            if (initialSupplierId && supplierOptions.length > 0) {
              const initialSupplier = supplierOptions.find(opt => opt.value === initialSupplierId);
              if (initialSupplier) {
                supplierSetSelected(initialSupplier.value, initialSupplier.label, initialSupplier.tier);
              } else {
              }
            }
          };

          supplierSelectedDisplay.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!isSupplierOpen && supplierOptions.length === 0) {
              loadSuppliers();
            }
            supplierSetOpen(!isSupplierOpen);
          });

          supplierSearchInput.addEventListener('input', async () => {
            const term = supplierSearchInput.value.trim();
            supplierLoading = true;
            supplierRenderList();
            supplierOptions = await fetchSuppliers(term);
            supplierFilteredOptions = [...supplierOptions];
            supplierLoading = false;
            supplierRenderList();
            supplierSetOpen(true);
          });

          supplierClearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            supplierSetSelected('', 'เลือก Supplier');
            supplierHiddenInput.removeAttribute('data-supplier-name');
            supplierSearchInput.value = '';
            supplierFilteredOptions = [...supplierOptions];
            supplierRenderList();
            supplierSetOpen(true);
          });

          const supplierOnOutsidePointerDown = (e: Event) => {
            if (!isSupplierOpen) return;
            const target = e.target as Node | null;
            if (!target) return;
            if (supplierSelectedDisplay.contains(target) || supplierDropdown.contains(target)) {
              return;
            }
            supplierSetOpen(false);
          };
          document.addEventListener('pointerdown', supplierOnOutsidePointerDown, true);
          (popup as any)._onSupplierOutsidePointerDown = supplierOnOutsidePointerDown;

          // Initialize supplier dropdown
          if (initialSupplierId && initialSupplierName) {
            // Set supplier จากข้อมูลเดิมทันที (ไม่ต้องรอ load)
            supplierSetSelected(initialSupplierId, initialSupplierName, (grandchild.tier || ''));
            supplierSetOpen(false);
            // Load suppliers เพื่อให้สามารถค้นหาและเปลี่ยนได้
            loadSuppliers();
          } else if (initialSupplierId) {
            // ถ้ามีแค่ supplierId ให้ load suppliers และหา supplier ที่ตรงกัน
            loadSuppliers();
          } else {
            supplierSetSelected('', 'เลือก Supplier');
            supplierSetOpen(false);
          }
        }

        // ========== Company Dropdown Logic ==========
        const companySearchInput = popup.querySelector('#child-company-search') as HTMLInputElement | null;
        const companyListContainer = popup.querySelector('#child-company-list') as HTMLDivElement | null;
        const companyDropdown = popup.querySelector('#child-company-dropdown') as HTMLDivElement | null;
        const companyHiddenInput = popup.querySelector('#child-company') as HTMLInputElement | null;
        const companySelectedDisplay = popup.querySelector('#child-company-selected') as HTMLDivElement | null;
        const companySelectedLabelEl = popup.querySelector('#child-company-selected-label') as HTMLSpanElement | null;
        const companyClearBtn = popup.querySelector('#child-company-clear') as HTMLButtonElement | null;
        const companyArrowEl = popup.querySelector('#child-company-arrow') as HTMLSpanElement | null;

        if (!companySearchInput || !companyListContainer || !companyDropdown || !companyHiddenInput || !companySelectedDisplay || !companySelectedLabelEl || !companyClearBtn || !companyArrowEl) {
          // ถ้าไม่มี company elements ก็ข้ามไป
        } else {
          // Function สำหรับเรียก API company
          const fetchCompanies = async (searchText: string = '') => {
            try {
              const companies = await fetchCompaniesData(searchText);
              return companies;
            } catch (error) {
              console.error('Error fetching companies:', error);
              return [];
            }
          };

          let companySelectedValue = initialCompanyId || '';
          let companySelectedLabel = initialCompanyName || 'เลือกรายการ/สินค้าบริษัท';
          let companyOptions: Array<{ value: string; label: string }> = [];
          let companyFilteredOptions: Array<{ value: string; label: string }> = [];
          let isCompanyOpen = false;
          let companyLoading = false;
          const defaultCompanyId = (!initialCompanyId && employeeInfo?.company_id) ? employeeInfo.company_id : '';
          const defaultCompanyName = (!initialCompanyName && employeeInfo?.company_name) ? employeeInfo.company_name : '';

          const companySetSelected = (value: string, label: string) => {
            const previousValue = companySelectedValue;
            companySelectedValue = value;
            companySelectedLabel = label || 'เลือกรายการ/สินค้าบริษัท';
            companyHiddenInput.value = companySelectedValue;
            // เก็บ companyName ใน data attribute เพื่อใช้ใน preConfirm
            companyHiddenInput.setAttribute('data-company-name', companySelectedLabel);
            companySelectedLabelEl.textContent = companySelectedValue ? companySelectedLabel : 'เลือกรายการ/สินค้าบริษัท';
            companySelectedLabelEl.style.color = companySelectedValue ? '#111827' : '#6b7280';
            // ซ่อนปุ่ม clear เสมอ (ไม่ให้เคลียร์ได้)
            companyClearBtn.style.display = 'none';
            companySelectedLabelEl.title = companySelectedValue ? companySelectedLabel : '';
            companySelectedDisplay.title = companySelectedValue ? companySelectedLabel : '';

            // ถ้าเปลี่ยน company ให้เคลียร์รหัสสินค้า
            if (value && previousValue && value !== previousValue) {
              const partSearchInput = popup.querySelector('#child-code-search') as HTMLInputElement | null;
              if (hiddenInput) hiddenInput.value = '';
              if (selectedLabelEl) {
                selectedLabelEl.textContent = 'เลือก รหัสสินค้า';
                selectedLabelEl.style.color = '#6b7280';
              }
              if (clearBtn) clearBtn.style.display = 'none';
              if (unitInput) unitInput.value = '';
              if (partSearchInput) partSearchInput.value = '';
            }

            // หา code จาก companiesMapRef และ set companyCode
            // console.log(value, "valuevaluevaluevalue");
            // console.log(companiesMapRef)
            if (value) {
              const code = companiesMapRef.current.get(value) || 'PTG24';
              // console.log("codecodecodecode : ", code)
              companyCodeRef.current = code;
              setCompanyCode(code);
            }
          };

          const companyPositionDropdown = () => {
            const rect = companySelectedDisplay.getBoundingClientRect();
            companyDropdown.style.position = 'fixed';
            companyDropdown.style.top = `${rect.bottom + 6}px`;
            companyDropdown.style.left = `${rect.left}px`;
            companyDropdown.style.width = `${rect.width}px`;
            companyDropdown.style.zIndex = '999999999';
          };

          const companyAttachDropdownToBody = () => {
            if (companyDropdown.parentElement !== document.body) {
              document.body.appendChild(companyDropdown);
            }
            companyPositionDropdown();
          };

          const companyDetachDropdown = () => {
            const originalParent = companyDropdown.parentElement?.parentElement;
            if (originalParent && companyDropdown.parentElement === document.body) {
              const companySelectDiv = popup.querySelector('#child-company-select');
              if (companySelectDiv) {
                companySelectDiv.appendChild(companyDropdown);
              }
            }
            companyDropdown.style.position = 'absolute';
            companyDropdown.style.top = 'calc(100% + 6px)';
            companyDropdown.style.left = '0';
            companyDropdown.style.right = '0';
            companyDropdown.style.width = '';
            companyDropdown.style.zIndex = '1000';
          };

          const companyHandleWindowReposition = () => {
            if (isCompanyOpen) companyPositionDropdown();
          };

          const companySetOpen = (open: boolean) => {
            isCompanyOpen = open;
            companyDropdown.style.display = open ? 'block' : 'none';
            companySelectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
            companyArrowEl.textContent = open ? '▴' : '▾';
            if (open) {
              companyAttachDropdownToBody();
              window.addEventListener('resize', companyHandleWindowReposition);
              window.addEventListener('scroll', companyHandleWindowReposition, true);
              companySearchInput.focus();
            } else {
              window.removeEventListener('resize', companyHandleWindowReposition);
              window.removeEventListener('scroll', companyHandleWindowReposition, true);
              companyDetachDropdown();
            }
          };

          const companyRenderList = () => {
            companyListContainer.innerHTML = '';

            if (companyLoading) {
              const loading = document.createElement('div');
              loading.style.padding = '10px 14px';
              loading.style.color = '#6b7280';
              loading.style.fontSize = '14px';
              loading.style.textAlign = 'center';
              loading.textContent = 'กำลังโหลด...';
              companyListContainer.appendChild(loading);
              return;
            }

            if (companyFilteredOptions.length === 0) {
              const noResult = document.createElement('div');
              noResult.style.padding = '10px 14px';
              noResult.style.color = '#6b7280';
              noResult.style.fontSize = '14px';
              noResult.style.lineHeight = '1.25';
              noResult.textContent = 'ไม่พบข้อมูล';
              companyListContainer.appendChild(noResult);
              return;
            }

            companyFilteredOptions.forEach((option) => {
              const item = document.createElement('div');
              item.style.padding = '8px 12px';
              item.style.cursor = 'pointer';
              item.style.borderRadius = '10px';
              item.style.margin = '0 10px';
              item.style.fontSize = '14px';
              item.style.lineHeight = '1.25';
              item.textContent = option.label;

              if (option.value === companySelectedValue) {
                item.style.backgroundColor = '#3b82f6';
                item.style.color = 'white';
              } else {
                item.style.backgroundColor = 'white';
                item.style.color = '#111827';
              }

              item.addEventListener('mouseenter', () => {
                if (option.value !== companySelectedValue) {
                  item.style.backgroundColor = '#eff6ff';
                }
              });

              item.addEventListener('mouseleave', () => {
                if (option.value !== companySelectedValue) {
                  item.style.backgroundColor = 'white';
                }
              });

              item.addEventListener('click', () => {
                companySetSelected(option.value, option.label);
                companySetOpen(false);
              });

              companyListContainer.appendChild(item);
            });
          };

          // Load companies on open
          const loadCompanies = async (searchText: string = '') => {
            companyLoading = true;
            companyRenderList();
            companyOptions = await fetchCompanies(searchText);
            companyFilteredOptions = [...companyOptions];
            companyLoading = false;
            companyRenderList();

            // ถ้ามี initialCompanyId ให้เลือก company นั้น
            if (initialCompanyId && companyOptions.length > 0) {
              const initialCompany = companyOptions.find(opt => opt.value === initialCompanyId);
              if (initialCompany) {
                companySetSelected(initialCompany.value, initialCompany.label);
              }
            }
          };

          companySelectedDisplay.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!isCompanyOpen && companyOptions.length === 0) {
              loadCompanies();
            }
            companySetOpen(!isCompanyOpen);
          });

          companySearchInput.addEventListener('input', async () => {
            const term = companySearchInput.value.trim();
            companyLoading = true;
            companyRenderList();
            companyOptions = await fetchCompanies(term);
            companyFilteredOptions = [...companyOptions];
            companyLoading = false;
            companyRenderList();
            companySetOpen(true);
          });

          companyClearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            // ไม่ให้ clear ได้เลย
            return;
          });

          const companyOnOutsidePointerDown = (e: Event) => {
            if (!isCompanyOpen) return;
            const target = e.target as Node | null;
            if (!target) return;
            if (companySelectedDisplay.contains(target) || companyDropdown.contains(target)) {
              return;
            }
            companySetOpen(false);
          };
          document.addEventListener('pointerdown', companyOnOutsidePointerDown, true);
          (popup as any)._onCompanyOutsidePointerDown = companyOnOutsidePointerDown;

          // Initialize company dropdown
          if (initialCompanyId && initialCompanyName) {
            // Set company จากข้อมูลเดิมทันที (ไม่ต้องรอ load)
            companySetSelected(initialCompanyId, initialCompanyName);
            companySetOpen(false);
            // Load companies เพื่อให้สามารถค้นหาและเปลี่ยนได้
            loadCompanies();
          } else if (initialCompanyId) {
            // ถ้ามีแค่ companyId ให้ load companies และหา company ที่ตรงกัน
            loadCompanies();
          } else {
            // ถ้าไม่มี initialCompanyId ให้ใช้ค่า default จาก employeeInfo
            const defaultCompanyId = employeeInfo?.company_id || '';
            const defaultCompanyName = employeeInfo?.company_name || '';

            if (defaultCompanyId && defaultCompanyName) {
              // Load companies first, then set default value
              loadCompanies().then(() => {
                const defaultCompany = companyOptions.find(opt => opt.value === defaultCompanyId);
                if (defaultCompany) {
                  companySetSelected(defaultCompany.value, defaultCompany.label);
                } else {
                  // If not found in options, set directly
                  companySetSelected(defaultCompanyId, defaultCompanyName);
                }
                companySetOpen(false);
              });
            } else {
              companySetSelected('', 'เลือกรายการ/สินค้าบริษัท');
              companySetOpen(false);
            }
          }

          // ========== Other Checkbox Logic ==========
          const otherCheckbox = popup.querySelector('#child-is-other') as HTMLInputElement | null;

          if (otherCheckbox && selectedDisplay) {
            // หา form-group ที่มี "รายการ/สินค้าบริษัท" และ "รหัสสินค้า"
            const companyFormGroup = popup.querySelector('#child-company-select')?.closest('.form-group') as HTMLElement | null;
            const partFormGroup = popup.querySelector('#child-part-select')?.closest('.form-group') as HTMLElement | null;

            // หา elements สำหรับหน่วย
            const unitInput = popup.querySelector('#child-unit') as HTMLInputElement | null;
            const unitLabel = popup.querySelector('#child-unit-label') as HTMLLabelElement | null;
            const unitDropdownContainer = popup.querySelector('#child-unit-dropdown-container') as HTMLElement | null;

            const toggleFields = (isChecked: boolean) => {
              if (isChecked) {
                // ซ่อน form-group ทั้งหมด
                if (companyFormGroup) {
                  companyFormGroup.style.display = 'none';
                }
                if (partFormGroup) {
                  partFormGroup.style.display = 'none';
                }
                // Clear values if not already set
                if (!hiddenInput?.value && selectedLabelEl) {
                  selectedLabelEl.textContent = 'เลือก รหัสสินค้า';
                  selectedLabelEl.style.color = '#6b7280';
                }
                if (clearBtn) clearBtn.style.display = 'none';
                if (!companyHiddenInput?.value && companySelectedLabelEl) {
                  companySelectedLabelEl.textContent = 'เลือกรายการ/สินค้าบริษัท';
                  companySelectedLabelEl.style.color = '#6b7280';
                }
                if (companyClearBtn) companyClearBtn.style.display = 'none';

                // แสดง dropdown หน่วยและซ่อน input
                if (unitInput) {
                  unitInput.style.display = 'none';
                }
                if (unitDropdownContainer) {
                  unitDropdownContainer.style.display = 'block';
                }
                // เพิ่ม * ใน label หน่วย
                if (unitLabel) {
                  // ลบ asterisk เดิมที่มี class 'unit-required-star' ออกก่อนเสมอ
                  const existingStars = unitLabel.querySelectorAll('.unit-required-star');
                  existingStars.forEach((s) => s.remove());
                  // ค้นหาแบบเดิมเผื่อมีตกค้าง
                  const oldStars = unitLabel.querySelectorAll('span[style*="color: #ef4444"], span[style*="color:#ef4444"]');
                  oldStars.forEach((s) => s.remove());

                  // เพิ่ม asterisk ใหม่พร้อมระบุ class name
                  const star = document.createElement('span');
                  star.className = 'unit-required-star';
                  star.style.color = '#ef4444';
                  star.textContent = ' *';
                  unitLabel.appendChild(star);
                }
              } else {
                // แสดง form-group ทั้งหมด
                if (companyFormGroup) {
                  companyFormGroup.style.display = '';
                }
                if (partFormGroup) {
                  partFormGroup.style.display = '';
                }

                // ซ่อน dropdown หน่วยและแสดง input
                if (unitInput) {
                  unitInput.style.display = 'block';
                }
                if (unitDropdownContainer) {
                  unitDropdownContainer.style.display = 'none';
                }
                // ลบ * ออกจาก label หน่วย
                if (unitLabel) {
                  // ลบ asterisk ทั้งหมดที่มี class name นี้
                  const stars = unitLabel.querySelectorAll('.unit-required-star');
                  stars.forEach((s) => s.remove());
                  // ค้นหาแบบเดิมเผื่อมีตกค้าง
                  const oldStars = unitLabel.querySelectorAll('span[style*="color: #ef4444"], span[style*="color:#ef4444"]');
                  oldStars.forEach((s) => s.remove());
                }
              }

              // Update confirm button state
              updateConfirmButton();
            };

            // Set initial state based on checkbox
            toggleFields(otherCheckbox.checked);

            // Add event listener
            otherCheckbox.addEventListener('change', (e) => {
              const isChecked = (e.target as HTMLInputElement).checked;
              toggleFields(isChecked);
            });
          }

          // ========== Unit Dropdown Logic (เมื่อ Other ติ๊ก) ==========
          const unitDropdownContainer = popup.querySelector('#child-unit-dropdown-container') as HTMLElement | null;
          const unitSearchInput = popup.querySelector('#child-unit-search') as HTMLInputElement | null;
          const unitListContainer = popup.querySelector('#child-unit-list') as HTMLDivElement | null;
          const unitDropdown = popup.querySelector('#child-unit-dropdown') as HTMLDivElement | null;
          const unitHiddenInput = popup.querySelector('#child-unit-hidden') as HTMLInputElement | null;
          const unitSelectedDisplay = popup.querySelector('#child-unit-selected') as HTMLDivElement | null;
          const unitSelectedLabelEl = popup.querySelector('#child-unit-selected-label') as HTMLSpanElement | null;
          const unitArrowEl = popup.querySelector('#child-unit-arrow') as HTMLSpanElement | null;

          // ฟังก์ชันสำหรับดึงข้อมูล UOM จาก API
          const fetchUOM = async (searchTerm: string = ''): Promise<Array<{ value: string; label: string }>> => {
            try {
              const username = user?.username || user?.user_name || '';
              if (!username) {
                return [];
              }

              const tokenVal = encrypt(username);

              // เรียก API เพื่อแปลง tokenVal เป็น token จริง
              const authResponse = await fetch(
                `${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`,
                {
                  method: 'POST',
                  headers: {
                    accept: '*/*',
                  },
                }
              );

              if (!authResponse.ok) {
                throw new Error(`Failed to get auth token: ${authResponse.status}`);
              }

              const authData = await authResponse.json();
              const actualToken = authData?.results?.token;

              if (!actualToken) {
                throw new Error('Token not found in auth response');
              }

              // เรียก API getUOM
              const response = await fetch(
                `${APPROVAL_API_BASE_URL}/v1/master/getUOM`,
                {
                  method: 'POST',
                  headers: {
                    accept: '*/*',
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${actualToken}`,
                  },
                  body: JSON.stringify({
                    searchTerm: searchTerm,
                  }),
                }
              );

              if (!response.ok) {
                throw new Error(`Failed to load UOM: ${response.status}`);
              }

              const apiResponse = await response.json();
              const uomList = apiResponse?.results || apiResponse?.data || (Array.isArray(apiResponse) ? apiResponse : []);

              // แปลงข้อมูลเป็น format ที่ใช้ได้
              return Array.isArray(uomList)
                ? uomList.map((item: any) => ({
                  value: item.uomDesc || item.uomCode || item.uom || item.code || item.value || String(item),
                  label: item.uomDesc || item.uomName || item.name || item.label || String(item),
                }))
                : [];
            } catch (error) {
              console.error('Error loading UOM:', error);
              return [];
            }
          };

          // Setup unit dropdown (ถ้ามี)
          if (unitDropdownContainer && unitSearchInput && unitListContainer && unitDropdown && unitHiddenInput && unitSelectedDisplay && unitSelectedLabelEl && unitArrowEl) {
            let unitSelectedValue = grandchild.isOther ? (initialUnit || '') : '';
            let unitSelectedLabel = grandchild.isOther && initialUnit ? initialUnit : 'เลือกหน่วย';
            let unitOptions: Array<{ value: string; label: string }> = [];
            let unitFilteredOptions: Array<{ value: string; label: string }> = [];
            let isUnitOpen = false;
            let unitLoading = false;

            // Set initial value
            if (grandchild.isOther && initialUnit) {
              unitHiddenInput.value = initialUnit;
              unitHiddenInput.setAttribute('data-unit-desc', initialUnit);
              unitSelectedLabelEl.textContent = initialUnit;
              unitSelectedLabelEl.style.color = '#111827';
            }

            const unitSetSelected = (value: string, label: string) => {
              unitSelectedValue = value;
              unitSelectedLabel = label || 'เลือกหน่วย';
              unitHiddenInput.value = unitSelectedValue;
              unitHiddenInput.setAttribute('data-unit-desc', unitSelectedLabel);
              unitSelectedLabelEl.textContent = unitSelectedValue ? unitSelectedLabel : 'เลือกหน่วย';
              unitSelectedLabelEl.style.color = unitSelectedValue ? '#111827' : '#6b7280';
              unitSetOpen(false);

              // Update confirm button state
              updateConfirmButton();
            };

            const unitSetOpen = (open: boolean) => {
              isUnitOpen = open;
              unitDropdown.style.display = open ? 'block' : 'none';
            };

            const unitRenderList = () => {
              if (!unitListContainer) return;
              unitListContainer.innerHTML = '';

              if (unitLoading) {
                const loadingItem = document.createElement('div');
                loadingItem.style.padding = '12px';
                loadingItem.style.textAlign = 'center';
                loadingItem.style.color = '#6b7280';
                loadingItem.textContent = 'กำลังโหลด...';
                unitListContainer.appendChild(loadingItem);
                return;
              }

              if (unitFilteredOptions.length === 0) {
                const emptyItem = document.createElement('div');
                emptyItem.style.padding = '12px';
                emptyItem.style.textAlign = 'center';
                emptyItem.style.color = '#6b7280';
                emptyItem.textContent = 'ไม่พบข้อมูล';
                unitListContainer.appendChild(emptyItem);
                return;
              }

              unitFilteredOptions.forEach((option) => {
                const item = document.createElement('div');
                item.style.padding = '10px 12px';
                item.style.cursor = 'pointer';
                item.style.fontSize = '14px';
                item.style.borderBottom = '1px solid #f3f4f6';
                item.textContent = option.label;

                if (option.value === unitSelectedValue) {
                  item.style.backgroundColor = '#3b82f6';
                  item.style.color = 'white';
                } else {
                  item.style.backgroundColor = 'white';
                  item.style.color = '#111827';
                }

                item.addEventListener('mouseenter', () => {
                  if (option.value !== unitSelectedValue) {
                    item.style.backgroundColor = '#eff6ff';
                  }
                });

                item.addEventListener('mouseleave', () => {
                  if (option.value !== unitSelectedValue) {
                    item.style.backgroundColor = 'white';
                  }
                });

                item.addEventListener('click', () => {
                  unitSetSelected(option.value, option.label);
                });

                unitListContainer.appendChild(item);
              });
            };

            // Load UOM on open
            const loadUOM = async (searchText: string = '') => {
              unitLoading = true;
              unitRenderList();
              unitOptions = await fetchUOM(searchText);
              unitFilteredOptions = [...unitOptions];
              unitLoading = false;
              unitRenderList();
            };

            unitSelectedDisplay.addEventListener('click', (e) => {
              e.stopPropagation();
              if (!isUnitOpen && unitOptions.length === 0) {
                loadUOM();
              }
              unitSetOpen(!isUnitOpen);
            });

            unitSearchInput.addEventListener('input', async () => {
              const term = unitSearchInput.value.trim();
              unitLoading = true;
              unitRenderList();
              unitOptions = await fetchUOM(term);
              unitFilteredOptions = [...unitOptions];
              unitLoading = false;
              unitRenderList();
              unitSetOpen(true);
            });

            const unitOnOutsidePointerDown = (e: Event) => {
              if (!isUnitOpen) return;
              const target = e.target as Node | null;
              if (!target) return;
              if (unitSelectedDisplay.contains(target) || unitDropdown.contains(target)) {
                return;
              }
              unitSetOpen(false);
            };
            document.addEventListener('pointerdown', unitOnOutsidePointerDown, true);
            (popup as any)._onUnitOutsidePointerDown = unitOnOutsidePointerDown;
          }

          // Logic สำหรับ labor unit dropdown (Edit Modal)
          let laborUnitSelectedValue = String(grandchild.laborUnit ?? '');
          let laborUnitSelectedLabel = grandchild.laborUnit ? String(grandchild.laborUnit) : 'เลือกหน่วย';
          let laborUnitOptions: Array<{ value: string; label: string }> = [];
          let laborUnitFilteredOptions: Array<{ value: string; label: string }> = [];
          let isLaborUnitOpen = false;
          let laborUnitLoading = false;

          // Positioning + body portal สำหรับ labor unit (Edit Modal)
          const originalLaborUnitParent = laborUnitDropdown?.parentElement;
          const originalLaborUnitNextSibling = laborUnitDropdown?.nextSibling;

          const positionLaborUnitDropdown = () => {
            if (!laborUnitDropdown || !laborUnitSelectedDisplay) return;
            const rect = laborUnitSelectedDisplay.getBoundingClientRect();
            const estimatedDropdownHeight = Math.min(
              340,
              Math.max(220, laborUnitDropdown.scrollHeight || 0)
            );
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const shouldOpenUpward =
              spaceBelow < estimatedDropdownHeight + 8 && spaceAbove > spaceBelow;

            laborUnitDropdown.style.position = 'fixed';
            laborUnitDropdown.style.top = shouldOpenUpward
              ? `${Math.max(8, rect.top - estimatedDropdownHeight - 6)}px`
              : `${rect.bottom + 6}px`;
            laborUnitDropdown.style.left = `${rect.left}px`;
            laborUnitDropdown.style.width = `${rect.width}px`;
            laborUnitDropdown.style.zIndex = '999999999';
            laborUnitDropdown.style.maxHeight = shouldOpenUpward
              ? `${Math.max(180, rect.top - 16)}px`
              : `${Math.max(180, window.innerHeight - rect.bottom - 16)}px`;
          };

          const attachLaborUnitDropdownToBody = () => {
            if (laborUnitDropdown && laborUnitDropdown.parentElement !== document.body) {
              document.body.appendChild(laborUnitDropdown);
            }
            positionLaborUnitDropdown();
          };

          const detachLaborUnitDropdown = () => {
            if (laborUnitDropdown && originalLaborUnitParent && laborUnitDropdown.parentElement === document.body) {
              if (originalLaborUnitNextSibling && originalLaborUnitParent.contains(originalLaborUnitNextSibling)) {
                originalLaborUnitParent.insertBefore(laborUnitDropdown, originalLaborUnitNextSibling);
              } else {
                originalLaborUnitParent.appendChild(laborUnitDropdown);
              }
            }
            if (laborUnitDropdown) {
              laborUnitDropdown.style.position = 'absolute';
              laborUnitDropdown.style.top = 'calc(100% + 6px)';
              laborUnitDropdown.style.left = '0';
              laborUnitDropdown.style.right = '0';
              laborUnitDropdown.style.width = '';
              laborUnitDropdown.style.zIndex = '1000';
              laborUnitDropdown.style.maxHeight = '';
            }
          };

          const handleLaborUnitWindowReposition = () => {
            if (isLaborUnitOpen) positionLaborUnitDropdown();
          };

          (popup as any)._detachLaborUnitDropdown = detachLaborUnitDropdown;
          (popup as any)._onLaborUnitResize = handleLaborUnitWindowReposition;
          (popup as any)._onLaborUnitScroll = handleLaborUnitWindowReposition;

          const laborUnitSetSelected = (value: string, label: string) => {
            laborUnitSelectedValue = value;
            laborUnitSelectedLabel = label || 'เลือกหน่วย';
            if (laborUnitHiddenInput) {
              laborUnitHiddenInput.value = laborUnitSelectedValue;
            }
            const hasSelection = laborUnitSelectedValue || laborUnitSelectedLabel === 'ไม่ระบุ';
            if (laborUnitSelectedLabelEl) {
              laborUnitSelectedLabelEl.textContent = hasSelection ? laborUnitSelectedLabel : 'เลือกหน่วย';
              laborUnitSelectedLabelEl.style.color = hasSelection ? '#111827' : '#6b7280';
            }
            laborUnitSetOpen(false);
            updateConfirmButton();
          };

          const laborUnitSetOpen = (open: boolean) => {
            isLaborUnitOpen = open;
            if (laborUnitDropdown) {
              laborUnitDropdown.style.display = open ? 'block' : 'none';
            }
            if (laborUnitSelectedDisplay) {
              laborUnitSelectedDisplay.style.borderColor = open ? '#3b82f6' : '#d1d5db';
            }
            if (laborUnitArrowEl) {
              laborUnitArrowEl.textContent = open ? '▴' : '▾';
            }
            if (open) {
              attachLaborUnitDropdownToBody();
              window.addEventListener('resize', handleLaborUnitWindowReposition);
              window.addEventListener('scroll', handleLaborUnitWindowReposition, true);
              if (laborUnitSearchInput) laborUnitSearchInput.focus();
            } else {
              window.removeEventListener('resize', handleLaborUnitWindowReposition);
              window.removeEventListener('scroll', handleLaborUnitWindowReposition, true);
              detachLaborUnitDropdown();
            }
          };

          const laborUnitRenderList = () => {
            if (!laborUnitListContainer) return;
            laborUnitListContainer.innerHTML = '';
            if (laborUnitLoading) {
              const loadingItem = document.createElement('div');
              loadingItem.style.padding = '12px';
              loadingItem.style.textAlign = 'center';
              loadingItem.style.color = '#6b7280';
              loadingItem.textContent = 'กำลังโหลด...';
              laborUnitListContainer.appendChild(loadingItem);
              return;
            }
            if (laborUnitFilteredOptions.length === 0) {
              const emptyItem = document.createElement('div');
              emptyItem.style.padding = '12px';
              emptyItem.style.textAlign = 'center';
              emptyItem.style.color = '#6b7280';
              emptyItem.textContent = 'ไม่พบข้อมูล';
              laborUnitListContainer.appendChild(emptyItem);
              return;
            }
            laborUnitFilteredOptions.forEach((option) => {
              const item = document.createElement('div');
              item.style.padding = '10px 12px';
              item.style.cursor = 'pointer';
              item.style.fontSize = '14px';
              item.style.borderBottom = '1px solid #f3f4f6';
              item.textContent = option.label;
              if (option.value === laborUnitSelectedValue) {
                item.style.backgroundColor = '#3b82f6';
                item.style.color = 'white';
              } else {
                item.style.backgroundColor = 'white';
                item.style.color = '#111827';
              }
              item.addEventListener('mouseenter', () => {
                if (option.value !== laborUnitSelectedValue) item.style.backgroundColor = '#eff6ff';
              });
              item.addEventListener('mouseleave', () => {
                if (option.value !== laborUnitSelectedValue) item.style.backgroundColor = 'white';
              });
              item.addEventListener('click', () => {
                laborUnitSetSelected(option.value, option.label);
              });
              laborUnitListContainer.appendChild(item);
            });
          };

          const loadLaborUOM = async (searchText: string = '') => {
            laborUnitLoading = true;
            laborUnitRenderList();
            const uomData = await fetchUOM(searchText);
            laborUnitOptions = [{ value: '', label: 'ไม่ระบุ' }, ...uomData];
            laborUnitFilteredOptions = [...laborUnitOptions];
            laborUnitLoading = false;
            laborUnitRenderList();
          };

          if (laborUnitSelectedDisplay) {
            laborUnitSelectedDisplay.addEventListener('click', (e) => {
              e.stopPropagation();
              if (!isLaborUnitOpen && laborUnitOptions.length === 0) {
                loadLaborUOM();
              }
              laborUnitSetOpen(!isLaborUnitOpen);
            });
          }

          if (laborUnitSearchInput) {
            laborUnitSearchInput.addEventListener('input', () => {
              const term = laborUnitSearchInput.value.toLowerCase();
              laborUnitFilteredOptions = laborUnitOptions.filter((opt: any) =>
                opt.value === '' || opt.label.toLowerCase().includes(term) || opt.value.toLowerCase().includes(term)
              );
              laborUnitRenderList();
            });
            laborUnitSearchInput.addEventListener('click', (e) => e.stopPropagation());
          }

          const onLaborUnitOutsidePointerDown = (e: PointerEvent) => {
            if (isLaborUnitOpen && laborUnitDropdown && !laborUnitDropdown.contains(e.target as Node) && laborUnitSelectedDisplay && !laborUnitSelectedDisplay.contains(e.target as Node)) {
              laborUnitSetOpen(false);
            }
          };
          (popup as any)._onLaborUnitOutsidePointerDown = onLaborUnitOutsidePointerDown;
          document.addEventListener('pointerdown', onLaborUnitOutsidePointerDown, true);

          // ========== Name Input Event Listener ==========
          const nameInput = popup.querySelector('#child-name') as HTMLInputElement | null;
          if (nameInput) {
            nameInput.addEventListener('input', () => {
              updateConfirmButton();
            });
          }

          // Check initial state and enable button if valid
          setTimeout(() => {
            updateConfirmButton();
          }, 100);
        }
      },
      preConfirm: () => {
        const name = (document.getElementById('child-name') as HTMLInputElement)?.value;
        const partNoEl = document.getElementById('child-code') as HTMLInputElement;
        const partNo = partNoEl?.value;
        const supplierInput = document.getElementById('child-supplier') as HTMLInputElement;
        const supplierId = supplierInput?.value || '';
        const supplierName = supplierInput?.getAttribute('data-supplier-name') || '';
        const companyInput = document.getElementById('child-company') as HTMLInputElement;
        const companyId = companyInput?.value || '';
        const companyName = companyInput?.getAttribute('data-company-name') || '';
        const isOther = (document.getElementById('child-is-other') as HTMLInputElement)?.checked || false;
        const quantityRaw = parseFloat((document.getElementById('child-quantity') as HTMLInputElement)?.value || '0');
        const quantity = Math.round(quantityRaw * 100) / 100;
        const orderedQtyRawEdit = parseFloat((document.getElementById('child-qty-ordered') as HTMLInputElement)?.value || '0');
        let orderedQty = Math.round(orderedQtyRawEdit * 100) / 100;
        if (orderedQty > quantity) {
          Swal.showValidationMessage('สั่งซื้อไปแล้วต้องไม่เกินปริมาณ');
          return false;
        }
        const remainingQty = Math.max(0, Math.round((quantity - orderedQty) * 100) / 100);

        // อ่านค่าหน่วย: ถ้า Other ติ๊กอ่านจาก dropdown, ถ้าไม่ติ๊กอ่านจาก input
        const unitInput = document.getElementById('child-unit') as HTMLInputElement;
        const unitHiddenInput = document.getElementById('child-unit-hidden') as HTMLInputElement;
        const unit = isOther ? (unitHiddenInput?.value || '') : (unitInput?.value || '');
        const unitDesc = isOther ? (unitHiddenInput?.getAttribute('data-unit-desc') || '') : '';

        const pricePerUnit = parseFloat((document.getElementById('child-price') as HTMLInputElement)?.value || '0');
        const laborPricePerUnit = parseFloat((document.getElementById('child-labor') as HTMLInputElement)?.value || '0');
        const laborUnit = (document.getElementById('labor_unit') as HTMLInputElement)?.value || '';
        const laborPtgCheckedEdit = (document.getElementById('child-labor-responsible-ptg') as HTMLInputElement)?.checked;
        const laborContractorCheckedEdit = (document.getElementById('child-labor-responsible-contractor') as HTMLInputElement)?.checked;
        let isResponsibleEdit = 0;
        if (laborPtgCheckedEdit) isResponsibleEdit = 1;
        else if (laborContractorCheckedEdit) isResponsibleEdit = 2;

        if (laborPricePerUnit > 0 && isResponsibleEdit === 0) {
          Swal.showValidationMessage('กรุณาเลือกผู้รับผิดชอบราคาค่าแรง (คนงาน PTG หรือ ผู้รับเหมา)');
          return false;
        }

        if (!isOther && (!name || !partNo)) {
          Swal.showValidationMessage('กรุณาระบุชื่อรายการและรหัสสินค้า');
          return false;
        }

        if (isOther && !name) {
          Swal.showValidationMessage('กรุณาระบุชื่อรายการ');
          return false;
        }

        if (!supplierId) {
          Swal.showValidationMessage('กรุณาเลือก Supplier');
          return false;
        }

        if (isOther && !unit) {
          Swal.showValidationMessage('กรุณาเลือกหน่วย');
          return false;
        }

        // ใช้ ium (รหัสหน่วย เช่น CAN) จากข้อมูลที่ผูกมากับ option ตอนเลือก part
        const iumCode = !isOther ? (partNoEl?.getAttribute('data-ium') || '').trim() : '';
        const tierStr = supplierInput?.getAttribute('data-tier') || '';
        const tier = tierStr ? Number(tierStr) : null;

        // purchaseCompanyId / purchaseCompanyCode เอามาจาก รายการ/สินค้าบริษัท (companyId ในโมดัล)
        // ถ้า Other ติ๊ก ส่ง null
        const purchaseCompanyId = isOther ? null : (companyId || null);
        const purchaseCompanyCode = isOther ? null : (purchaseCompanyId
          ? (companiesMapRef.current.get(String(purchaseCompanyId)) || companyCodeRef.current || 'PTG24')
          : (companyCodeRef.current || 'PTG24'));
        let partDescription = partNoEl?.getAttribute('data-part-name') || '';
        if (partNo) {
          // const part =  loadPartsWithSearch(partNo, purchaseCompanyCode || '');
          // partDescription = part[0].partDescription;
        }
        const finalPayload = {
          name,
          partNo: isOther ? '' : (partNo || ''),
          supplierId,
          supplierName,
          companyId,
          companyName,
          isOther,
          quantity,
          orderedQty,
          remainingQty,
          unit,
          units: isOther ? unitDesc : (unit || ''),
          ium: isOther ? unitDesc : (iumCode && iumCode !== unit ? iumCode : (iumCode || '')),
          pricePerUnit,
          laborPricePerUnit,
          laborUnit,
          isResponsible: isResponsibleEdit,
          purchaseCompanyId,
          purchaseCompanyCode,
          partDescription,
          tier,
        };
        return finalPayload;
      },
    });

    if (!formValues) return;
    const serviceReqId = repairRequestData?.serviceReq_id || id;
    const listId = extractNumericIdFromPrefixedId(grandchild.id, 'grandchild-');
    const mainCateId = parent.mainCateId;

    if (!serviceReqId || !listId || !mainCateId) {
      Swal.fire('บันทึกไม่สำเร็จ', 'ไม่พบ id สำหรับแก้ไข (listId/mainCateId)', 'error');
      return;
    }

    Swal.fire({
      title: 'กำลังบันทึก...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      // สร้าง payload พื้นฐาน
      const payload: any = {
        list_id: listId,
        mainCate_id: mainCateId,
        list_name: formValues.name,
        // ref_productCode: รหัสสินค้า (จาก ERP) | null ถ้า Other
        ref_productCode: formValues.isOther ? null : (formValues.partNo || null),
        // partDescription: ชื่อสินค้าจาก ERP (ถ้ามี) หรือใช้ชื่อรายการในฟอร์มเป็นค่า fallback
        partDescription: formValues.partDescription,
        quantity: formValues.quantity,
        qty_order_completed: typeof formValues.orderedQty === 'number' ? formValues.orderedQty : 0,
        qty_balance: typeof formValues.remainingQty === 'number' ? formValues.remainingQty : 0,
        units: formValues.units || formValues.unit || '',
        ium: formValues.ium || formValues.unit || '',
        tier: formValues.tier || '',
        supplierId: formValues.supplierId,
        supplierName: formValues.supplierName,
        companyId: formValues.isOther ? null : (formValues.companyId || null),
        companyName: formValues.isOther ? null : (formValues.companyName || null),
        is_other: formValues.isOther ? 1 : 0,
        material_price_per_unit: formValues.pricePerUnit,
        labor_price_per_unit: formValues.laborPricePerUnit,
        labor_unit: (formValues.laborUnit && formValues.laborUnit.trim() !== '') ? formValues.laborUnit : null,
        is_responsible: typeof formValues.isResponsible === 'number' ? formValues.isResponsible : 0,
        purchaseCompanyId: formValues.isOther ? null : (formValues.purchaseCompanyId || null),
        purchaseCompanyCode: formValues.isOther ? null : (formValues.purchaseCompanyCode || null),
      };
      await callApi<any>('/v1/boq-upload-excel/edit-boq-l3', 'POST', payload);

      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire({ title: 'บันทึกสำเร็จ!', icon: 'success', timer: 1200, showConfirmButton: false });
    } catch (err: any) {
      console.error('Error calling edit-boq-l3:', err);
      Swal.fire('บันทึกไม่สำเร็จ', err?.message || 'ไม่สามารถแก้ไขรายการได้', 'error');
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

  // ลบ Section (cateL1)
  const handleDeleteSectionItem = async (parentId: string, sectionId: string) => {
    const parent = projectItems.find((p) => p.id === parentId);
    const section = parent?.children.find((c) => c.id === sectionId) as SectionItem | undefined;
    if (!section) return;
    const result = await Swal.fire({
      title: 'ยืนยันการลบ',
      html: `คุณต้องการลบหมวด "<strong>${section.name}</strong>" หรือไม่?<br/><span class="text-red-600">รายการทั้งหมดภายในจะถูกลบไปด้วย</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'ใช่, ลบเลย',
      cancelButtonText: 'ยกเลิก',
    });
    if (!result.isConfirmed) return;
    const serviceReqId = repairRequestData?.serviceReq_id || id;
    const cateL1Id = section.cateL1Id ?? extractNumericIdFromPrefixedId(sectionId, 'section-');
    if (!serviceReqId || !cateL1Id) {
      setProjectItems((prev) =>
        prev.map((p) => (p.id === parentId ? { ...p, children: p.children.filter((c) => c.id !== sectionId) } : p)),
      );
      await Swal.fire('ลบสำเร็จ!', 'ลบเฉพาะในหน้าเว็บ', 'warning');
      return;
    }
    try {
      await callApi<any>(`/v1/boq-upload-excel/delete-boq-l1/${cateL1Id}`, 'DELETE', { id: cateL1Id });
      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire('ลบสำเร็จ!', 'รายการถูกลบเรียบร้อยแล้ว', 'success');
    } catch (err: any) {
      console.error('Error calling delete-boq-l2:', err);
      Swal.fire('ลบไม่สำเร็จ', err?.message || 'ไม่สามารถลบได้', 'error');
    }
  };

  // ลบ Child Item (cate) - ต้องระบุ sectionId เพื่อหา child ใน section.children
  const handleDeleteChildItem = async (parentId: string, sectionId: string, childId: string) => {
    const parent = projectItems.find((p) => p.id === parentId);
    const section = parent?.children.find((c) => c.id === sectionId) as SectionItem | undefined;
    const child = section?.children.find((c) => c.id === childId);
    if (!child) return;

    const result = await Swal.fire({
      title: 'ยืนยันการลบ',
      html: `คุณต้องการลบรายการ "<strong>${child.name}</strong>" หรือไม่?<br/><span class="text-red-600">รายการย่อยระดับ 3 ภายในจะถูกลบไปด้วย</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'ใช่, ลบเลย',
      cancelButtonText: 'ยกเลิก',
    });
    if (!result.isConfirmed) return;

    const serviceReqId = repairRequestData?.serviceReq_id || id;
    const cateId = extractNumericIdFromPrefixedId(childId, 'child-');

    if (!serviceReqId || !cateId) {
      setProjectItems((prev) =>
        prev.map((p) => {
          if (p.id !== parentId) return p;
          const updatedSections = p.children.map((sec: SectionItem) =>
            sec.id === sectionId ? { ...sec, children: sec.children.filter((c) => c.id !== childId) } : sec,
          );
          return { ...p, children: updatedSections };
        }),
      );
      await Swal.fire('ลบสำเร็จ!', 'ลบเฉพาะในหน้าเว็บ (ไม่พบ id สำหรับยิง API)', 'warning');
      return;
    }

    try {
      await callApi<any>(`/v1/boq-upload-excel/delete-boq-l2/${cateId}`, 'DELETE', { id: cateId });
      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire('ลบสำเร็จ!', 'รายการถูกลบเรียบร้อยแล้ว', 'success');
    } catch (err: any) {
      console.error('Error calling delete-boq-l2:', err);
      Swal.fire('ลบไม่สำเร็จ', err?.message || 'ไม่สามารถลบรายการได้', 'error');
    }
  };

  // ลบ Grandchild Item (list) + ยิง API delete-boq-l3
  const handleDeleteGrandchildItem = async (parentId: string, sectionId: string, childId: string, grandchildId: string) => {
    const parent = projectItems.find((p) => p.id === parentId);
    const section = parent?.children.find((c) => c.id === sectionId) as SectionItem | undefined;
    const child = section?.children.find((c) => c.id === childId);
    const grandchild = child?.children.find((g) => g.id === grandchildId);
    if (!grandchild) return;

    const result = await Swal.fire({
      title: 'ยืนยันการลบ',
      html: `คุณต้องการลบรายการ "<strong>${grandchild.name}</strong>" หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'ใช่, ลบเลย',
      cancelButtonText: 'ยกเลิก',
    });
    if (!result.isConfirmed) return;

    const serviceReqId = repairRequestData?.serviceReq_id || id;
    const listId = extractNumericIdFromPrefixedId(grandchildId, 'grandchild-');

    if (!serviceReqId || !listId) {
      setProjectItems((prev) =>
        prev.map((p) => {
          if (p.id !== parentId) return p;
          const updatedSections = p.children.map((sec: SectionItem) =>
            sec.id === sectionId
              ? {
                ...sec, children: sec.children.map((ch) =>
                  ch.id === childId ? { ...ch, children: ch.children.filter((g) => g.id !== grandchildId) } : ch,
                )
              }
              : sec,
          );
          return { ...p, children: updatedSections };
        }),
      );
      await Swal.fire('ลบสำเร็จ!', 'ลบเฉพาะในหน้าเว็บ (ไม่พบ id สำหรับยิง API)', 'warning');
      return;
    }

    try {
      await callApi<any>(`/v1/boq-upload-excel/delete-boq-l3/${listId}`, 'DELETE', { id: listId });
      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire('ลบสำเร็จ!', 'รายการถูกลบเรียบร้อยแล้ว', 'success');
    } catch (err: any) {
      console.error('Error calling delete-boq-l3:', err);
      Swal.fire('ลบไม่สำเร็จ', err?.message || 'ไม่สามารถลบรายการได้', 'error');
    }
  };

  const handleEditParentItem = async (parent: ParentItem) => {

    const { value: formValues } = await Swal.fire({
      title: `แก้ไขหมวดงาน`,
      html: `
                <div style="text-align: left; padding: 0 10px;">
                    <div class="form-group flex grid-cols-2 gap-4 mt-4">
                        <div class="flex flex-col gap-1" style="width: 30%;">
                            <label class="form-label">No. <span style="color: #ef4444;">*</span></label>
                            <input id="edit-parent-no" class="compact-input" placeholder="No." value="${String(parent.itemNo ?? '').replace(/"/g, '&quot;')}" />
                        </div>
                        <div class="flex flex-col gap-1" style="width: 70%;">
                            <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                            <input id="edit-parent-name" class="compact-input" placeholder="ระบุชื่อรายการ" value="${String(parent.name ?? '').replace(/"/g, '&quot;')}" />
                        </div>
                    </div>
                </div>
            `,
      width: '500px',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'บันทึกการแก้ไข',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#3085d6',
      allowOutsideClick: false,
      allowEscapeKey: false,
      customClass: { popup: 'compact-modal' },
      preConfirm: () => {
        const no = (document.getElementById('edit-parent-no') as HTMLInputElement)?.value?.trim();
        const name = (document.getElementById('edit-parent-name') as HTMLInputElement)?.value?.trim();
        if (!no || !name) {
          Swal.showValidationMessage('กรุณาระบุ No. และชื่อรายการ');
          return false;
        }
        return { no, name };
      },
    });

    if (!formValues) return;
    const serviceReqId = repairRequestData?.serviceReq_id || id;
    if (!serviceReqId) {
      Swal.fire('บันทึกไม่สำเร็จ', 'ไม่พบ serviceReq_id', 'error');
      return;
    }

    Swal.fire({
      title: 'กำลังบันทึก...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      await callApi<any>('/v1/boq-upload-excel/edit-boq', 'POST', {
        serviceReq_id: serviceReqId,
        mainCate_id: parent.mainCateId,
        mainCate_no: normalizeNoWithTrailingDot(formValues.no),
        mainCate_name: formValues.name,
      });
      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire({ title: 'บันทึกสำเร็จ!', icon: 'success', timer: 1200, showConfirmButton: false });
    } catch (err: any) {
      console.error('Error calling edit-boq-l1:', err);
      Swal.fire('บันทึกไม่สำเร็จ', err?.message || 'ไม่สามารถแก้ไขหมวดงานได้', 'error');
    }
  };

  const handleEditChildItem = async (parent: ParentItem, _section: SectionItem, child: ChildItem) => {
    const currentNo = String(child.itemNo ?? '');
    const currentName = String(child.name ?? '');
    const currentQuantity = Number(child.quantity ?? 0) || 0;
    const currentUnit = String(child.unit ?? '').replace(/"/g, '&quot;');
    const desc = String(child.description ?? '');
    const isPtg = desc.includes('PTG') || desc.includes('ใช้พนักงาน');
    const isSupplier = desc.includes('ผู้รับเหมา');
    const currentSupplierId = child.supplierId || '';
    const currentSupplierName = child.supplierName || '';

    const { value: formValues } = await Swal.fire({
      title: `แก้ไขรายการย่อย`,
      html: `
                <div style="text-align: left; padding: 0 10px;">
                    <div class="form-group flex grid-cols-2 gap-4 mt-4">
                        <div class="flex flex-col gap-1" style="width: 30%;">
                            <label class="form-label">No. <span style="color: #ef4444;">*</span></label>
                            <input id="edit-child-no" class="compact-input" placeholder="เช่น 01.02." value="${currentNo.replace(/"/g, '&quot;')}" />
                        </div>
                        <div class="flex flex-col gap-1" style="width: 70%;">
                            <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                            <input id="edit-child-name" class="compact-input" placeholder="ระบุชื่อรายการ" value="${currentName.replace(/"/g, '&quot;')}" />
                        </div>
                    </div>

                    <div class="form-group flex grid-cols-2 gap-4" style="margin-top: 12px;">
                        <div class="flex flex-col gap-1" style="width: 50%;">
                            <label class="form-label">ปริมาณ</label>
                            <input id="edit-child-quantity" type="text" inputmode="decimal" class="compact-input" placeholder="0" value="${currentQuantity > 0 ? Number(currentQuantity).toFixed(2) : ''}" />
                        </div>
                        <div class="flex flex-col gap-1" style="width: 50%;">
                            <label class="form-label">หน่วย</label>
                            <div id="edit-child-unit-select" style="position: relative; min-width: 0; max-width: 100%;">
                                <input type="hidden" id="edit-child-unit" value="${currentUnit.replace(/"/g, '&quot;')}" />
                                <div
                                    id="edit-child-unit-selected"
                                    style="
                                        width: 100%;
                                        max-width: 100%;
                                        padding: 3px 12px;
                                        border: 2px solid #d1d5db;
                                        border-radius: 0.75rem;
                                        background: #ffffff;
                                        min-height: 44px;
                                        display: flex;
                                        align-items: center;
                                        justify-content: space-between;
                                        color: ${currentUnit ? '#111827' : '#6b7280'};
                                        cursor: pointer;
                                        box-sizing: border-box;
                                        font-size: 14px;
                                        line-height: 1.25;
                                    "
                                >
                                    <span id="edit-child-unit-selected-label">${currentUnit || 'เลือกหน่วย'}</span>
                                    <span id="edit-child-unit-arrow">▾</span>
                                </div>
                                <div
                                    id="edit-child-unit-dropdown"
                                    style="
                                        position: absolute;
                                        top: calc(100% + 6px);
                                        left: 0;
                                        right: 0;
                                        background: #ffffff;
                                        border: 1px solid #e5e7eb;
                                        border-radius: 0.75rem;
                                        box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                        z-index: 999999999;
                                        display: none;
                                        overflow: hidden;
                                    "
                                >
                                    <div style="padding: 10px;">
                                        <input
                                            id="edit-child-unit-search"
                                            placeholder="ค้นหา..."
                                            style="
                                                width: 100%;
                                                padding: 10px 12px;
                                                border: 2px solid #3b82f6;
                                                border-radius: 0.75rem;
                                                outline: none;
                                                box-sizing: border-box;
                                                font-size: 14px;
                                                line-height: 1.25;
                                            "
                                        />
                                    </div>
                                    <div id="edit-child-unit-list" style="max-height: 260px; overflow-y: auto; padding: 6px 0;"></div>
                                </div>
                            </div>
                        </div>

                    </div>

                    <div class="form-group text-sm" style="margin-top: 12px;">
                        <label class="form-label" style="margin-bottom: 8px; display: block;">ประเภทผู้รับผิดชอบ</label>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="checkbox" id="edit-worker-ptg" ${isPtg ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                                <span class="text-sm">ใช้คนงานของ PTG</span>
                            </label>
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; flex-shrink: 0;">
                                    <input type="checkbox" id="edit-worker-contractor" ${isSupplier ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                                    <span class="text-sm">บริษัทผู้รับเหมา</span>
                                </label>
                                <!-- Supplier Dropdown Wrapper -->
                                <div id="edit-child-supplier-select-wrapper" style="flex: 1; min-width: 0;">
                                    <div id="edit-child-supplier-select" style="position: relative; min-width: 0; max-width: 100%; ${isSupplier ? '' : 'pointer-events: none; opacity: 0.5;'}">
                                        <input type="hidden" id="edit-child-supplier-id" value="${currentSupplierId}" data-supplier-name="${currentSupplierName}" />
                                        <div
                                            id="edit-child-supplier-selected"
                                            style="
                                                width: 100%;
                                                max-width: 100%;
                                                padding: 3px 12px;
                                                border: 2px solid #d1d5db;
                                                border-radius: 0.75rem;
                                                background: ${isSupplier ? '#ffffff' : '#f3f4f6'};
                                                min-height: 38px;
                                                display: flex;
                                                align-items: center;
                                                justify-content: space-between;
                                                color: ${currentSupplierId ? '#111827' : '#9ca3af'};
                                                cursor: ${isSupplier ? 'pointer' : 'not-allowed'};
                                                box-sizing: border-box;
                                                font-size: 13px;
                                                line-height: 1.25;
                                            "
                                        >
                                            <span id="edit-child-supplier-selected-label">${currentSupplierId ? `${currentSupplierId} | ${currentSupplierName}` : 'เลือก Supplier'}</span>
                                            <span id="edit-child-supplier-arrow">▾</span>
                                        </div>
                                    <div
                                        id="edit-child-supplier-dropdown"
                                        style="
                                            position: absolute;
                                            top: calc(100% + 6px);
                                            left: 0;
                                            right: 0;
                                            background: #ffffff;
                                            border: 1px solid #e5e7eb;
                                            border-radius: 0.75rem;
                                            box-shadow: 0 12px 28px rgba(0,0,0,0.12);
                                            z-index: 999999999;
                                            display: none;
                                            overflow: hidden;
                                        "
                                    >
                                        <div style="padding: 10px;">
                                            <input
                                                id="edit-child-supplier-search"
                                                placeholder="ค้นหา..."
                                                style="
                                                    width: 100%;
                                                    padding: 10px 12px;
                                                    border: 2px solid #3b82f6;
                                                    border-radius: 0.75rem;
                                                    outline: none;
                                                    box-sizing: border-box;
                                                    font-size: 13px;
                                                "
                                            />
                                        </div>
                                        <div id="edit-child-supplier-list" style="max-height: 200px; overflow-y: auto; padding: 6px 0;"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `,
      width: '550px',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'บันทึกการแก้ไข',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#3085d6',
      allowOutsideClick: false,
      allowEscapeKey: false,
      customClass: { popup: 'compact-modal' },
      didOpen: (popup) => {
        applyQuantityInputBehavior(popup.querySelector('#edit-child-quantity') as HTMLInputElement | null);

        // --- เพิ่มตรรกะ Dropdown หน่วย ---
        const unitSelected = popup.querySelector('#edit-child-unit-selected') as HTMLElement;
        const unitSelectedLabel = popup.querySelector('#edit-child-unit-selected-label') as HTMLElement;
        const unitDropdown = popup.querySelector('#edit-child-unit-dropdown') as HTMLElement;
        const unitSearch = popup.querySelector('#edit-child-unit-search') as HTMLInputElement;
        const unitList = popup.querySelector('#edit-child-unit-list') as HTMLElement;
        const unitHidden = popup.querySelector('#edit-child-unit') as HTMLInputElement;

        let unitOptions: Array<{ value: string; label: string }> = [];

        const fetchUOM = async (searchTerm: string = ''): Promise<Array<{ value: string; label: string }>> => {
          try {
            const username = user?.username || user?.user_name || '';
            if (!username) return [];
            const tokenVal = encrypt(username);
            const authResponse = await fetch(`${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`, { method: 'POST', headers: { accept: '*/*' } });
            if (!authResponse.ok) throw new Error(`Auth failed: ${authResponse.status}`);
            const authData = await authResponse.json();
            const actualToken = authData?.results?.token;
            if (!actualToken) throw new Error('Token not found');

            const response = await fetch(`${APPROVAL_API_BASE_URL}/v1/master/getUOM`, {
              method: 'POST',
              headers: { accept: '*/*', 'Content-Type': 'application/json', Authorization: `Bearer ${actualToken}` },
              body: JSON.stringify({ searchTerm })
            });

            if (!response.ok) throw new Error(`Load UOM failed: ${response.status}`);
            const apiResponse = await response.json();
            const uoms = apiResponse?.results || apiResponse?.data || (Array.isArray(apiResponse) ? apiResponse : []);
            return Array.isArray(uoms) ? uoms.map((item: any) => ({
              value: item.uomDesc || item.uomCode || String(item),
              label: item.uomDesc || item.uomName || String(item)
            })) : [];
          } catch (error) {
            console.error('Error loading UOM:', error);
            return [];
          }
        };

        const renderOptions = (options: Array<{ value: string; label: string }>) => {
          unitList.innerHTML = '';
          if (options.length === 0) {
            const div = document.createElement('div');
            div.style.padding = '10px 12px';
            div.style.color = '#9ca3af';
            div.style.textAlign = 'center';
            div.textContent = 'ไม่พบข้อมูล';
            unitList.appendChild(div);
            return;
          }
          options.forEach(opt => {
            const div = document.createElement('div');
            div.className = 'dropdown-option';
            div.style.padding = '10px 12px';
            div.style.cursor = 'pointer';
            div.style.fontSize = '14px';
            div.textContent = opt.label;
            div.onmouseover = () => { div.style.background = '#f3f4f6'; };
            div.onmouseout = () => { div.style.background = 'transparent'; };
            div.onclick = () => {
              unitHidden.value = opt.value;
              unitSelectedLabel.textContent = opt.value === '' && opt.label === 'ไม่ระบุ' ? opt.label : (opt.label || 'เลือกหน่วย');
              unitSelected.style.color = (opt.value || opt.label === 'ไม่ระบุ') ? '#111827' : '#6b7280';
              closeUnitDropdown();
            };
            unitList.appendChild(div);
          });
        };

        const closeUnitDropdown = () => {
          unitDropdown.style.display = 'none';
          document.body.appendChild(unitDropdown);
        };

        const openUnitDropdown = async () => {
          const rect = unitSelected.getBoundingClientRect();
          unitDropdown.style.width = `${rect.width}px`;
          unitDropdown.style.position = 'fixed';
          unitDropdown.style.top = `${rect.bottom + 6}px`;
          unitDropdown.style.left = `${rect.left}px`;
          unitDropdown.style.display = 'block';
          document.body.appendChild(unitDropdown);

          if (unitOptions.length === 0) {
            unitList.innerHTML = '<div style="padding:10px; text-align:center; color:#9ca3af;">กำลังโหลด...</div>';
            const uomList = await fetchUOM('');
            unitOptions = [{ value: '', label: 'ไม่ระบุ' }, ...uomList];
            renderOptions(unitOptions);
          }
          unitSearch.focus();
        };

        unitSelected.onclick = (e) => {
          e.stopPropagation();
          if (unitDropdown.style.display === 'block') closeUnitDropdown();
          else openUnitDropdown();
        };

        unitSearch.oninput = async (e) => {
          const val = (e.target as HTMLInputElement).value;
          const filtered = await fetchUOM(val);
          renderOptions([{ value: '', label: 'ไม่ระบุ' }, ...filtered]);
        };

        unitSearch.onclick = (e) => e.stopPropagation();

        const handleGlobalClick = (e: MouseEvent) => {
          if (!unitDropdown.contains(e.target as Node) && !unitSelected.contains(e.target as Node)) closeUnitDropdown();
        };
        window.addEventListener('click', handleGlobalClick);

        (popup as any)._cleanupChildEditUnit = () => {
          window.removeEventListener('click', handleGlobalClick);
          if (unitDropdown.parentNode) unitDropdown.parentNode.removeChild(unitDropdown);
        };

        // --- เพิ่มตรรกะ Dropdown Supplier ---
        const supplierSelected = popup.querySelector('#edit-child-supplier-selected') as HTMLElement;
        const supplierSelectedLabel = popup.querySelector('#edit-child-supplier-selected-label') as HTMLElement;
        const supplierDropdown = popup.querySelector('#edit-child-supplier-dropdown') as HTMLElement;
        const supplierSearch = popup.querySelector('#edit-child-supplier-search') as HTMLInputElement;
        const supplierList = popup.querySelector('#edit-child-supplier-list') as HTMLElement;
        const supplierHidden = popup.querySelector('#edit-child-supplier-id') as HTMLInputElement;

        if (child.supplierName) {
          const cleanName = child.supplierName.includes('|') ? child.supplierName.split('|')[1].trim() : child.supplierName;
          supplierHidden.setAttribute('data-supplier-name', cleanName);
        }

        let supplierOptions: Array<{ value: string; label: string }> = [];

        const fetchSuppliers = async (searchText: string = ''): Promise<Array<{ value: string; label: string }>> => {
          try {
            const username = user?.username || user?.user_name || '';
            if (!username) return [];
            const tokenVal = encrypt(username);
            const authResponse = await fetch(`${API_APPROVE_APIX_URL}/v1/auth/employee/gentoken/${tokenVal}`, { method: 'POST', headers: { accept: '*/*' } });
            if (!authResponse.ok) throw new Error(`Auth failed: ${authResponse.status}`);
            const authData = await authResponse.json();
            const actualToken = authData?.results?.token;
            if (!actualToken) throw new Error('Token not found');

            const currentCompanyCode = companyCodeRef.current || 'PTG24';
            const response = await fetch(`${APPROVAL_API_BASE_URL}/v1/supplier/supplierActive/${currentCompanyCode}`, {
              method: 'POST',
              headers: { accept: '*/*', 'Content-Type': 'application/json', Authorization: `Bearer ${actualToken}` },
              body: JSON.stringify({ page: 1, pageSize: 100, searchText })
            });

            if (!response.ok) throw new Error(`Load Suppliers failed: ${response.status}`);
            const apiResponse = await response.json();
            const suppliers = apiResponse?.results || [];
            const mapped = Array.isArray(suppliers) ? suppliers.map((item: any) => ({
              value: item.vendorID || '',
              label: `${item.vendorID} | ${item.name}`
            })) : [];
            return [{ value: '00000000', label: '00000000 | ไม่ระบุ' }, ...mapped];
          } catch (error) {
            console.error('Error loading Suppliers:', error);
            return [{ value: '00000000', label: '00000000 | ไม่ระบุ' }];
          }
        };

        const renderSupplierOptions = (options: Array<{ value: string; label: string }>) => {
          supplierList.innerHTML = '';
          if (options.length === 0) {
            const div = document.createElement('div');
            div.style.padding = '10px 12px';
            div.style.color = '#9ca3af';
            div.style.textAlign = 'center';
            div.textContent = 'ไม่พบข้อมูล';
            supplierList.appendChild(div);
            return;
          }
          options.forEach(opt => {
            const div = document.createElement('div');
            div.className = 'dropdown-option';
            div.style.padding = '10px 12px';
            div.style.cursor = 'pointer';
            div.style.fontSize = '13px';
            div.textContent = opt.label;
            div.onmouseover = () => { div.style.background = '#f3f4f6'; };
            div.onmouseout = () => { div.style.background = 'transparent'; };
            div.onclick = () => {
              const cleanName = opt.label.includes('|') ? opt.label.split('|')[1].trim() : opt.label;
              supplierHidden.value = opt.value;
              supplierHidden.setAttribute('data-supplier-name', cleanName);
              supplierSelectedLabel.textContent = opt.label;
              supplierSelected.style.color = '#111827';
              closeSupplierDropdown();
            };
            supplierList.appendChild(div);
          });
        };

        const closeSupplierDropdown = () => {
          supplierDropdown.style.display = 'none';
          document.body.appendChild(supplierDropdown);
        };

        const openSupplierDropdown = async () => {
          const rect = supplierSelected.getBoundingClientRect();
          supplierDropdown.style.width = `${rect.width}px`;
          supplierDropdown.style.position = 'fixed';
          supplierDropdown.style.top = `${rect.bottom + 6}px`;
          supplierDropdown.style.left = `${rect.left}px`;
          supplierDropdown.style.display = 'block';
          document.body.appendChild(supplierDropdown);

          if (supplierOptions.length === 0) {
            supplierList.innerHTML = '<div style="padding:10px; text-align:center; color:#9ca3af;">กำลังโหลด...</div>';
            supplierOptions = await fetchSuppliers('');
            renderSupplierOptions(supplierOptions);
          }
          supplierSearch.focus();
        };

        supplierSelected.onclick = (e) => {
          e.stopPropagation();
          if (supplierDropdown.style.display === 'block') closeSupplierDropdown();
          else openSupplierDropdown();
        };

        supplierSearch.oninput = async (e) => {
          const val = (e.target as HTMLInputElement).value;
          const filtered = await fetchSuppliers(val);
          renderSupplierOptions(filtered);
        };

        supplierSearch.onclick = (e) => e.stopPropagation();

        // --- เพิ่มตรรกะ Toggle Enable/Disable Supplier Dropdown ---
        const contractorCheckbox = popup.querySelector('#edit-worker-contractor') as HTMLInputElement;
        const supplierSelectWrapper = popup.querySelector('#edit-child-supplier-select') as HTMLElement;

        contractorCheckbox.onchange = (e) => {
          const isChecked = (e.target as HTMLInputElement).checked;
          if (isChecked) {
            supplierSelectWrapper.style.pointerEvents = 'auto';
            supplierSelectWrapper.style.opacity = '1';
            supplierSelected.style.background = '#ffffff';
            supplierSelected.style.color = supplierHidden.value ? '#111827' : '#6b7280';
            supplierSelected.style.cursor = 'pointer';
          } else {
            supplierSelectWrapper.style.pointerEvents = 'none';
            supplierSelectWrapper.style.opacity = '0.5';
            supplierSelected.style.background = '#f3f4f6';
            supplierSelected.style.color = '#9ca3af';
            supplierSelected.style.cursor = 'not-allowed';

            // ล้างข้อมูล Supplier เมื่อเอาติ๊กออก
            supplierHidden.value = '';
            supplierHidden.setAttribute('data-supplier-name', '');
            supplierSelectedLabel.textContent = 'เลือก Supplier';
            supplierSelected.style.color = '#6b7280';

            closeSupplierDropdown();
          }
        };

        const handleGlobalClickEdit = (e: MouseEvent) => {
          const target = e.target as Node;
          if (!unitDropdown.contains(target) && !unitSelected.contains(target)) closeUnitDropdown();
          if (!supplierDropdown.contains(target) && !supplierSelected.contains(target)) closeSupplierDropdown();
        };
        window.addEventListener('click', handleGlobalClickEdit);

        // --- ดึงข้อมูล Supplier ทันทีเพื่อความถูกต้องของชื่อและเตรียม Dropdown ---
        fetchSuppliers('').then(options => {
          supplierOptions = options;
          renderSupplierOptions(options);

          if (currentSupplierId) {
            const found = options.find(opt => opt.value === currentSupplierId);
            if (found) {
              const cleanName = found.label.includes('|') ? found.label.split('|')[1].trim() : found.label;
              supplierHidden.setAttribute('data-supplier-name', cleanName);
              supplierSelectedLabel.textContent = found.label;
              if (contractorCheckbox.checked) {
                supplierSelected.style.color = '#111827';
              }
            }
          }
        });

        (popup as any)._cleanupChildEditDropdowns = () => {
          window.removeEventListener('click', handleGlobalClickEdit);
          if (unitDropdown.parentNode) unitDropdown.parentNode.removeChild(unitDropdown);
          if (supplierDropdown.parentNode) supplierDropdown.parentNode.removeChild(supplierDropdown);
        };
      },
      willClose: (popup) => {
        if ((popup as any)._cleanupChildEditDropdowns) (popup as any)._cleanupChildEditDropdowns();
      },

      preConfirm: () => {
        const no = (document.getElementById('edit-child-no') as HTMLInputElement)?.value?.trim();
        const name = (document.getElementById('edit-child-name') as HTMLInputElement)?.value?.trim();
        const quantityInput = (document.getElementById('edit-child-quantity') as HTMLInputElement)?.value;
        const unit = (document.getElementById('edit-child-unit') as HTMLInputElement)?.value?.trim() ?? '';
        const quantityRaw = quantityInput !== '' && quantityInput != null ? parseFloat(quantityInput) : 0;
        const quantity = Math.round(quantityRaw * 100) / 100;
        const workerPtg = (document.getElementById('edit-worker-ptg') as HTMLInputElement)?.checked;
        const workerContractor = (document.getElementById('edit-worker-contractor') as HTMLInputElement)?.checked;
        const supplierId = (document.getElementById('edit-child-supplier-id') as HTMLInputElement)?.value?.trim() ?? '';
        const supplierName = (document.getElementById('edit-child-supplier-id') as HTMLInputElement)?.getAttribute('data-supplier-name') ?? '';

        if (!no || !name) {
          Swal.showValidationMessage('กรุณาระบุ No. และชื่อรายการ');
          return false;
        }

        if (workerContractor && !supplierId) {
          Swal.showValidationMessage('กรุณาเลือก Supplier เมื่อระบุเป็นบริษัทผู้รับเหมา');
          return false;
        }

        return { no, name, quantityL2: quantity, unitL2: unit, workerPtg, workerContractor, supplierId, supplierName };
      },
    });

    if (!formValues) return;
    const serviceReqId = repairRequestData?.serviceReq_id || id;

    const cateId = child.cateId ?? extractNumericIdFromPrefixedId(child.id, 'child-');
    if (!serviceReqId || !cateId) {
      Swal.fire('บันทึกไม่สำเร็จ', 'ไม่พบ cateId/serviceReq_id', 'error');
      return;
    }

    Swal.fire({
      title: 'กำลังบันทึก...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      await callApi<any>('/v1/boq-upload-excel/edit-boq-l2', 'POST', {
        cate_id: cateId,
        cate_name: formValues.name,
        mainCate_no: normalizeNoWithTrailingDot(formValues.no),
        quantityL2: formValues.quantityL2,
        unitL2: formValues.unitL2 ?? '',
        is_responsible_ptg: formValues.workerPtg ? 1 : 0,
        is_responsible_supplier: formValues.workerContractor ? 1 : 0,
        supplier_id: formValues.workerContractor ? formValues.supplierId : '',
        supplierName: (formValues.workerContractor && formValues.supplierName !== 'เลือก Supplier') ? formValues.supplierName : '',
      });
      await refreshBoqByServiceReqId(serviceReqId);
      Swal.fire({ title: 'บันทึกสำเร็จ!', icon: 'success', timer: 1200, showConfirmButton: false });
    } catch (err: any) {
      console.error('Error calling edit-boq-l2:', err);
      Swal.fire('บันทึกไม่สำเร็จ', err?.message || 'ไม่สามารถแก้ไขรายการย่อยได้', 'error');
    }
  };

  // คำนวณยอดรวมทั้งหมด
  const calculateGrandTotal = (): number => {
    // return projectItems.reduce((sum, parent) => sum + parent.totalPrice, 0);
    return projectItems.reduce((sum, parent) => sum + parent.sumAllTotal, 0);
  };

  const calculateOrderedGrandTotal = (): number => {
    return projectItems.reduce((sum, parent) => {
      const parentOrderedTotal = parent.children.reduce((s, sec) => {
        return s + sec.children.reduce((c, ch) => {
          return c + ch.children.reduce((g, gc) => g + (gc.priceOrderCompleted ?? 0), 0);
        }, 0);
      }, 0);
      return sum + parentOrderedTotal;
    }, 0);
  };

  /** รวมค่าวัสดุคงเหลือขออนุมัติ = รวมจากรายการ − ยอดสั่งซื้อแล้ว (ฝั่งวัสดุ: laborPricePerUnit <= 0) — สอดคล้องแถวสีเทา */
  const calculateBudgetMaterialTotal = (): number => {
    let material = 0;
    let orderedMat = 0;
    projectItems.forEach((parent) => {
      parent.children.forEach((sec) => {
        (sec as SectionItem).children.forEach((ch) => {
          ch.children.forEach((gc) => {
            material += Number(gc.total) || 0;
            const po = Number(gc.priceOrderCompleted) || 0;
            if (gc.laborPricePerUnit <= 0) orderedMat += po;
          });
        });
      });
    });
    return material - orderedMat;
  };

  /** รวมค่าแรงคงเหลือขออนุมัติ — ฝั่งแรง: laborPricePerUnit > 0 */
  const calculateBudgetLaborTotal = (): number => {
    let labor = 0;
    let orderedLab = 0;
    projectItems.forEach((parent) => {
      parent.children.forEach((sec) => {
        (sec as SectionItem).children.forEach((ch) => {
          ch.children.forEach((gc) => {
            labor += Number(gc.laborTotal) || 0;
            const po = Number(gc.priceOrderCompleted) || 0;
            if (gc.laborPricePerUnit > 0) orderedLab += po;
          });
        });
      });
    });
    return labor - orderedLab;
  };

  // Update grandTotal state when projectItems changes
  useEffect(() => {
    const total = calculateGrandTotal();
    setGrandTotal(total);
  }, [projectItems]);

  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
    setFormattedRequestDate(formatDateThai(now));

    setEmployeeInfo(repairRequestData as unknown as EmployeeInfo);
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
      const foremanOption = options.find(opt => opt.running_no === repairRequestData.foreman);
      if (foremanOption) {
        setSelectedOptions([foremanOption]);
      }
    }
  }, [repairRequestData?.foreman, options]);

  // Effect to calculate and update payment terms for each supplier
  useEffect(() => {
    setPaymentTerms(prev => {
      const newPaymentTerms = { ...prev };
      const allGrandchildren: GrandchildItem[] = [];

      // Collect all labor items
      projectItems.forEach(parent => {
        parent.children.forEach(section => {
          section.children.forEach(child => {
            child.children.forEach(gc => {
              allGrandchildren.push(gc);
            });
          });
        });
      });

      // Filter for real suppliers with labor where supplier is responsible (is_responsible === 2)
      const suppliersWithLabor = selectedSuppliers.filter(sup => {
        const supLabourItems = allGrandchildren.filter(gc =>
          gc.supplierId === sup.value && (gc.isResponsible === 2 || String(gc.is_responsible) === '2')
        );
        const totalLabor = supLabourItems.reduce((sum, gc) => sum + (gc.laborTotal || 0), 0);
        return totalLabor > 0;
      });

      // Calculate terms for real suppliers with labor
      suppliersWithLabor.forEach(sup => {
        const supLabourItems = allGrandchildren.filter(gc =>
          gc.supplierId === sup.value && (gc.isResponsible === 2 || String(gc.is_responsible) === '2')
        );
        const totalLabor = supLabourItems.reduce((sum, gc) => sum + (gc.laborTotal || 0), 0);
        // ใช้ priceOrderCompleted โดยตรงสำหรับรายการที่เป็นของผู้รับเหมา (is_responsible: 2)
        // ตามสูตร: labor_price_total - price_order_completed
        const orderedLabor = supLabourItems.reduce((sum, gc) => sum + (gc.priceOrderCompleted || 0), 0);
        const remainingLabor = Math.max(0, totalLabor - orderedLabor);

        if (remainingLabor > 0) {
          if (!newPaymentTerms[sup.value]) {
            newPaymentTerms[sup.value] = {
              supplierId: sup.value,
              supplierName: sup.label,
              totalLabor,
              orderedLabor,
              remainingLabor,
              installmentCount: 1,
              installments: [{ period: 1, percentage: 100, amount: remainingLabor, condition: '' }]
            };
          } else {
            const existing = { ...newPaymentTerms[sup.value] };
            // sync supplier display name in case it was edited/changed
            existing.supplierName = sup.label;
            existing.totalLabor = totalLabor;
            existing.orderedLabor = orderedLabor;
            existing.remainingLabor = remainingLabor;
            existing.installments = existing.installments.map(inst => ({
              ...inst,
              amount: (remainingLabor * inst.percentage) / 100
            }));
            newPaymentTerms[sup.value] = existing;
          }
        } else {
          delete newPaymentTerms[sup.value];
        }
      });

      // Remove suppliers no longer selected
      Object.keys(newPaymentTerms).forEach(id => {
        if (!selectedSuppliers.find(sup => sup.value === id)) {
          delete newPaymentTerms[id];
        }
      });

      return newPaymentTerms;
    });
  }, [projectItems, selectedSuppliers, useContractor]);

  // NOTE: installment handlers ย้ายไปอยู่ใน <PaymentInstallmentSection /> แล้ว
  // ที่นี่แค่รับค่ามาตั้ง state ผ่าน onChange

  // Set default head technician from response.head_technician
  useEffect(() => {
    if (repairRequestData?.head_technician && options.length > 0) {
      const headTechOption = options.find(opt => opt.running_no === repairRequestData.head_technician);
      if (headTechOption) {
        setSelectedHeadTechnicianOptions([headTechOption]);
      }
    }
  }, [repairRequestData?.head_technician, options]);

  // Set mock data for View Mode
  useEffect(() => {
    if (isViewMode) {
      // Mock data for selected workers (ช่าง PTG)
      setUsePTGWorkers(true); // เลือกใช้คนงานของ PTG
      setUseContractor(false);
      setSelectedOptions([
        { value: '1', label: 'นายสมชาย ใจดี - ช่างก่อสร้าง', running_no: 1 }
      ]);
      setSelectedHeadTechnicianOptions([
        { value: '2', label: 'นายวิชัย มือดี - หัวหน้าช่าง', running_no: 2 }
      ]);

      // Mock data for documents (ส่วนที่ 2)
      setConstructionDocs({
        boq: {
          checked: true,
          file: new File([''], 'BOQ_โครงการปรับปรุงอาคาร_2024.xlsx', { type: 'application/vnd.ms-excel' }),
          existingFile: null
        },
        workPlan: {
          checked: true,
          file: new File([''], 'แผนการดำเนินงาน_ปี2568.pdf', { type: 'application/pdf' }),
          existingFile: null
        },
        safetyPlan: { checked: false, file: null, existingFile: null },
        certificate: { checked: false, file: null, existingFile: null },
        // layout: { checked: false, file: null },
        other: { checked: false, files: [] as File[], existingFiles: [], description: '' },
      });
    }
  }, [isViewMode]);

  const [equipmentType, setEquipmentType] = useState<string>('building-n-contruction');
  const [buildingType, setBuildingType] = useState<string>('work-in-progress');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [workDays, setWorkDays] = useState<string>('');
  // เวลาเริ่ม / สิ้นสุด / จำนวน (ชม.) ของประมาณการระยะเวลาทำงาน
  const [estimateStartTime, setEstimateStartTime] = useState<string>('');
  const [estimateEndTime, setEstimateEndTime] = useState<string>('');
  const [estimateTimes, setEstimateTimes] = useState<string>('');
  // หักเวลาพัก (ชม.) — ให้ผู้ใช้ระบุเวลาพักที่ต้องการหักออกจาก "จำนวน (ชม.)" ประมาณการ
  const [hasBreakTime, setHasBreakTime] = useState<boolean>(false);
  const [breakTimeHours, setBreakTimeHours] = useState<string>('');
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
    // type: 'boq',
  });
  // รายละเอียดเพิ่มเติม (อิง response.project_note)
  const [projectNote, setProjectNote] = useState<string>('');

  // ใช้ควบคุมว่าดึงข้อมูลจากไฟล์ BOQ แล้วหรือยัง (ไม่ให้กดซ้ำจนกว่าอัปโหลดไฟล์ใหม่)
  const [hasBoqImported, setHasBoqImported] = useState(false);

  // แปลงข้อมูลจาก API /v1/boq-upload-excel/sum-all ให้เป็นโครงสร้างที่ใช้แสดงในตารางค่าใช้จ่าย (projectItems)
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

    // ใช้ heuristic ชุดเดียวกับไฟล์ PDF เพื่อแยก 4-level / 3-level ให้แม่นขึ้น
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
      const sections: SectionItem[] = [];
      const cateL1List = main?.children ?? [];

      for (const cateL1 of cateL1List) {
        const cateList = is4Level(main) ? (cateL1?.children ?? []) : [cateL1];
        const childItems: ChildItem[] = [];

        for (const cate of cateList) {
          const grandChildren: GrandchildItem[] = (cate?.children ?? []).map((item: any) => {
            const quantity = Number(item?.quantity ?? 0) || 0;
            const orderedQty =
              Number(
                item?.qty_order_completed ??
                item?.ordered_qty ??
                item?.qty_ordered ??
                item?.order_qty ??
                0,
              ) || 0;
            const priceOrderCompleted = Number(item?.price_order_completed ?? 0) || 0;
            const remainingQty = Math.max(
              0,
              Math.round((quantity - orderedQty) * 100) / 100,
            );
            const materialPricePerUnit = Number(item?.material_price_per_unit ?? 0) || 0;
            const materialTotal =
              Number(item?.material_price_total ?? 0) || quantity * materialPricePerUnit;
            const laborPricePerUnit = Number(item?.labor_price_per_unit ?? 0) || 0;
            const laborTotal =
              Number(item?.labor_price_total ?? 0) || quantity * laborPricePerUnit;
            const sumAllTotal = Number(item?.total_all ?? 0) || materialTotal + laborTotal;

            const rawIsResp =
              item?.is_responsible ?? item?.Is_responsible ?? item?.IS_RESPONSIBLE;
            let isResponsible =
              rawIsResp === 1 || rawIsResp === '1' ? 1 : rawIsResp === 2 || rawIsResp === '2' ? 2 : 0;
            if (isResponsible === 0) {
              const ptg =
                item?.is_responsible_ptg === 1 ||
                item?.is_responsible_ptg === true ||
                item?.is_responsible_ptg === '1';
              const sup =
                item?.is_responsible_supplier === 1 ||
                item?.is_responsible_supplier === true ||
                item?.is_responsible_supplier === '1';
              if (ptg && !sup) isResponsible = 1;
              else if (sup && !ptg) isResponsible = 2;
              else if (ptg && sup) isResponsible = 1;
            }

            let itemDescription = item?.description ? String(item.description) : '';
            if (item?.supplierName && item?.supplierId !== '00000000') {
              // supplierName อาจเป็น "S6900083 | CHANGSHA XIANGJIA" หรือเป็นชื่อล้วน
              const parts = String(item.supplierName).split(' | ');
              const cleanName = parts.length > 1 ? parts[1] : parts[0];
              if (cleanName && cleanName !== 'ไม่ระบุ') {
                itemDescription = cleanName;
              }
            }
            return {
              id: `grandchild-${item?.list_id ?? `${main?.mainCate_id}-${cate?.cate_id}-${item?.list_name}`}`,
              name: String(item?.list_name ?? ''),
              partNo: String(item?.ref_productCode ?? item?.ref_product_code ?? ''),
              supplierId: item?.supplierId ? String(item.supplierId) : undefined,
              supplierName: item?.supplierName ? String(item.supplierName) : undefined,
              companyId: (item?.purchaseCompanyId || item?.companyId) ? String(item?.purchaseCompanyId || item?.companyId) : undefined,
              companyName: item?.companyName ? String(item.companyName) : undefined,
              isOther: item?.is_other === 1 ? true : false,
              quantity,
              orderedQty,
              priceOrderCompleted,
              remainingQty,
              unit: String(item?.units ?? ''),
              ium: String(item?.ium ?? ''),
              pricePerUnit: materialPricePerUnit,
              total: materialTotal,
              laborPricePerUnit,
              laborTotal,
              laborUnit: (item?.labor_unit != null && String(item.labor_unit).trim() !== '') ? String(item.labor_unit) : undefined,
              sumAllTotal,
              description: itemDescription,
              tier: (item?.tier || item?.xGroup_c) ? Number(item?.tier || item?.xGroup_c) : undefined,
              purchaseCompanyCode: item?.purchaseCompanyCode ? String(item.purchaseCompanyCode) : undefined,
              purchaseCompanyId: item?.purchaseCompanyId ? String(item.purchaseCompanyId) : undefined,
              list_name: item?.list_name ? String(item.list_name) : undefined,
              ref_productDescription: (item?.ref_productDescription || item?.refProductDescription) ? String(item?.ref_productDescription || item?.refProductDescription) : null,
              isResponsible,
              is_responsible: rawIsResp,
            };
          });

          const aggTotal = grandChildren.reduce((sum, gc) => sum + gc.total, 0);
          const aggLaborTotal = grandChildren.reduce((sum, gc) => sum + gc.laborTotal, 0);
          const aggSumAllTotal = grandChildren.reduce((sum, gc) => sum + gc.sumAllTotal, 0);
          const total = Number(cate?.material_price_total ?? aggTotal) || aggTotal;
          const laborTotal = Number(cate?.labor_price_total ?? aggLaborTotal) || aggLaborTotal;
          const sumAllTotal = Number(cate?.total_all ?? aggSumAllTotal) || aggSumAllTotal;
          const pricePerUnit = Number(cate?.material_price_per_unit ?? 0) || 0;
          const laborPricePerUnit = Number(cate?.labor_price_per_unit ?? 0) || 0;

          let description = '';
          const isPtg = Boolean(cate?.is_responsible_ptg);
          const isSupplier = Boolean(cate?.is_responsible_supplier);
          if (isPtg && isSupplier) description = 'ผู้รับผิดชอบ: PTG, ผู้รับเหมา';
          else if (isPtg) description = 'ใช้พนักงาน PTG';
          else if (isSupplier) description = 'บริษัทผู้รับเหมา';

          const cateSupplierName = cate?.supplier_name || cate?.supplierName || '';
          if (isSupplier && cateSupplierName) {
            // supplierName อาจเป็น "S6900XXX | ชื่อ" หรือชื่อล้วน
            const cateParts = String(cateSupplierName).split(' | ');
            const cateCleanName = cateParts.length > 1 ? cateParts[1].trim() : cateParts[0].trim();
            if (cateCleanName) description += ` (${cateCleanName})`;
          }

          childItems.push({
            id: `child-${cate?.cate_id ?? `${main?.mainCate_id}-${cate?.cate_name}`}`,
            itemNo: String(cate?.mainCate_no ?? ''),
            cateId: typeof cate?.cate_id === 'number' ? cate.cate_id : undefined,
            name: String(cate?.cate_name ?? ''),
            quantity: Number(cate?.quantityL2 ?? 0) || 0,
            unit: String(cate?.unitL2 ?? ''),
            pricePerUnit,
            total,
            laborPricePerUnit,
            laborTotal,
            sumAllTotal,
            description,
            supplierId: cate?.supplier_id ? String(cate.supplier_id) : undefined,
            supplierName: cate?.supplier_name ? String(cate.supplier_name) : undefined,
            children: grandChildren,
          });
        }

        sections.push({
          id: `section-${pick(cateL1, [...cateL1IdKeys, 'cate_id']) ?? `${main?.mainCate_id}-${pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName'])}`}`,
          itemNo: String(pick(cateL1, [...mainCateL1NoKeys, 'mainCate_no', 'mainCateNo']) ?? ''),
          cateL1Id: typeof pick(cateL1, [...cateL1IdKeys, 'cate_id']) === 'number'
            ? pick(cateL1, [...cateL1IdKeys, 'cate_id'])
            : undefined,
          name: String(pick(cateL1, [...cateL1NameKeys, 'cate_name', 'cateName', 'name']) ?? ''),
          children: childItems,
        });
      }

      const parentTotal = sections.reduce((s, sec) =>
        s + sec.children.reduce((c, ch) => c + ch.total, 0), 0);
      const parentLaborTotal = sections.reduce((s, sec) =>
        s + sec.children.reduce((c, ch) => c + ch.laborTotal, 0), 0);
      const parentSumAllTotal = sections.reduce((s, sec) =>
        s + sec.children.reduce((c, ch) => c + ch.sumAllTotal, 0), 0);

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

  // State for construction documents
  const [constructionDocs, setConstructionDocs] = useState({
    boq: { checked: false, file: null as File | null, existingFile: null as { id: number, name: string, url: string } | null },
    workPlan: { checked: false, file: null as File | null, existingFile: null as { id: number, name: string, url: string } | null },
    safetyPlan: { checked: false, file: null as File | null, existingFile: null as { id: number, name: string, url: string } | null },
    certificate: { checked: false, file: null as File | null, existingFile: null as { id: number, name: string, url: string } | null },
    other: { checked: false, files: [] as File[], existingFiles: [] as { id: number, name: string, url: string, description?: string }[], description: '' }
  });

  const [isBoqLoading, setIsBoqLoading] = useState(false);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [isCancelLoading, setIsCancelLoading] = useState(false);
  const [isDeletingDoc, setIsDeletingDoc] = useState(false);

  const handleFetchBoqData = async () => {
    if (!constructionDocs.boq.file) return;

    // ถ้ามีไฟล์ BOQ เดิมอยู่แล้ว ให้ยืนยันก่อนว่าต้องการใช้ไฟล์ใหม่ทับของเดิมหรือไม่
    if (constructionDocs.boq.existingFile) {
      const result = await Swal.fire({
        title: 'ยืนยันการดึงข้อมูลใหม่',
        html: `
                    <div style="text-align:center;">
                        <p>คุณต้องการจะดึงข้อมูลรายการจากไฟล์ใหม่ใช่ไหม</p>
                        <p class="mt-2 text-red-500">โปรดทราบว่ารายการที่มีอยู่แล้วจะแทนที่ด้วยข้อมูลใหม่</p>
                    </div>
                `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        focusCancel: true,
      });

      if (!result.isConfirmed) {
        return;
      }
    }

    setIsBoqLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', constructionDocs.boq.file);
      formData.append('is_save_data', '1');
      formData.append('serviceReq_id', id);

      // 1) ส่งไฟล์ขึ้นไปประมวลผล sum-all
      const response = await callApi<any>('/v1/boq-upload-excel/sum-all', 'POST', formData);

      // 2) ถ้าไม่มี error ให้ยิง API ดึงผลรวมตาม serviceReq_id ต่อ แล้วนำมาแทนที่ projectItems
      try {
        const sumAllView = await callApi<any>(
          `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(id)}`,
          'GET',
        );


        if (Array.isArray(sumAllView?.data) && sumAllView.data.length > 0) {
          const mappedItems = mapBoqApiToProjectItems(sumAllView.data);
          setProjectItems(mappedItems);

          // ดึงรายชื่อ Supplier ที่เป็นผู้รับเหมา (isResponsible: 2) มาเลือกให้อัตโนมัติในส่วนที่ 3
          const autoSuppliers: { value: string; label: string; running_no: number }[] = [];
          mappedItems.forEach(p => {
            p.children.forEach(sec => {
              sec.children.forEach(ch => {
                ch.children.forEach(gc => {
                  if (gc.isResponsible === 2 && gc.supplierId && gc.supplierName) {
                    if (!autoSuppliers.find(s => s.value === gc.supplierId)) {
                      autoSuppliers.push({ value: gc.supplierId, label: gc.supplierName, running_no: 0 });
                    }
                  }
                });
              });
            });
          });

          if (autoSuppliers.length > 0) {
            setUseContractor(true);
            setSelectedSuppliers(prev => {
              const next = [...prev];
              autoSuppliers.forEach(as => {
                if (!next.find(n => n.value === as.value)) next.push(as);
              });
              return next;
            });
          }
        } else {
          // ไม่พบข้อมูลจาก API แสดงหัวตาราง + ข้อความ "ไม่พบรายการค่าใช้จ่าย"
          setProjectItems([]);
        }
      } catch (innerError) {
        // แยก log ไว้ต่างหาก แต่อย่าให้ล้ม flow หลักของผู้ใช้
        console.error('Error fetching BOQ sum-all by serviceReq_id:', innerError);
      }

      // ดึงข้อมูลสำเร็จแล้ว ไม่ต้องให้กดซ้ำจนกว่าจะอัปโหลดไฟล์ใหม่
      setHasBoqImported(true);
      Swal.fire('สำเร็จ', 'ดึงข้อมูลเรียบร้อยแล้ว', 'success');
    } catch (error: any) {
      console.error('Error fetching BOQ data:', error);
      Swal.fire('เกิดข้อผิดพลาด', error.message || 'ไม่สามารถดึงข้อมูลได้', 'error');
    } finally {
      setIsBoqLoading(false);
    }
  };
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

  const fetchBoqSumAllOnInit = async () => {
    try {
      const res = await callApi<any>(
        `/v1/boq-upload-excel/sum-all?serviceReq_id=${encodeURIComponent(id)}`,
        'GET',
      );


      if (Array.isArray(res?.data) && res.data.length > 0) {
        const mappedItems = mapBoqApiToProjectItems(res.data);
        setProjectItems(mappedItems);

        // ดึงรายชื่อ Supplier ที่เป็นผู้รับเหมา (isResponsible: 2) มาเลือกให้อัตโนมัติในส่วนที่ 3
        const autoSuppliers: { value: string; label: string; running_no: number }[] = [];
        mappedItems.forEach(p => {
          p.children.forEach(sec => {
            sec.children.forEach(ch => {
              ch.children.forEach(gc => {
                if (gc.isResponsible === 2 && gc.supplierId && gc.supplierName) {
                  if (!autoSuppliers.find(s => s.value === gc.supplierId)) {
                    autoSuppliers.push({ value: gc.supplierId, label: gc.supplierName, running_no: 0 });
                  }
                }
              });
            });
          });
        });

        if (autoSuppliers.length > 0) {
          setUseContractor(true);
          setSelectedSuppliers(prev => {
            const next = [...prev];
            autoSuppliers.forEach(as => {
              if (!next.find(n => n.value === as.value)) next.push(as);
            });
            return next;
          });
        }
      } else {
        // ไม่พบข้อมูลจาก API แสดงเฉพาะหัวตาราง + ข้อความ "ไม่พบรายการค่าใช้จ่าย"
        setProjectItems([]);
      }
    } catch (err) {
      console.error('Error fetching BOQ sum-all on initial load:', err);
      setProjectItems([]);
    }
  };
  // เรียก API sum-all ตาม serviceReq_id เมื่อเข้าหน้านี้ (ในโหมดแก้ไข)
  useEffect(() => {
    if (!isEditMode || !id || id === 'new' || id === 'view') return;
    fetchBoqSumAllOnInit();
  }, [isEditMode, id]);

  // Sync รายชื่อผู้รับเหมาจากตารางรายการค่าใช้จ่าย (ส่วนที่ 4) มายังส่วนควบคุมงาน (ส่วนที่ 3) และงวดชำระอัตโนมัติ
  useEffect(() => {
    const autoSuppliers: { value: string; label: string; running_no: number }[] = [];
    projectItems.forEach(p => {
      p.children.forEach(sec => {
        sec.children.forEach(ch => {
          ch.children.forEach(gc => {
            if (gc.isResponsible === 2 && gc.supplierId && gc.supplierName) {
              if (!autoSuppliers.find(s => s.value === gc.supplierId)) {
                autoSuppliers.push({
                  value: gc.supplierId,
                  label: gc.supplierName,
                  running_no: 0
                });
              }
            }
          });
        });
      });
    });

    // Sync ทั้งขาเพิ่มและขาลบ: ให้รายชื่อที่เลือก (selectedSuppliers) ตรงกับที่มีในตาราง (projectItems)
    setSelectedSuppliers(prev => {
      // ตรวจสอบว่ามีอะไรต้องเปลี่ยนจริงไหมเพื่อป้องกัน Infinite Loop
      // ต้องเทียบทั้ง value และ label เพราะ label (supplierName) อาจเปลี่ยนจากการแก้ไขใน modal
      const norm = (arr: { value: string; label: string }[]) =>
        arr
          .map(x => `${x.value}::${x.label ?? ''}`)
          .sort()
          .join(',');
      const currentKey = norm(prev);
      const nextKey = norm(autoSuppliers);

      if (currentKey === nextKey) return prev;

      // อัปเดตให้เป็นไปตามข้อมูลในตารางล่าสุด
      return autoSuppliers;
    });

    if (autoSuppliers.length > 0) {
      if (!useContractor) setUseContractor(true);
    } else {
      // ถ้าไม่มีรายการผู้รับเหมาเหลือเลยในตาราง ให้ปิดส่วน Contractor control (ถ้าต้องการ)
      // หรือจะปล่อยให้ User ปิดเองก็ได้ แต่ในที่นี้จะล้างเพื่อให้ข้อมูลคลีนครับ
      if (useContractor) setUseContractor(false);
    }
  }, [projectItems]);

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

    // Populate Estimated Work Duration from API
    if (repairRequestData) {
      if (repairRequestData.estimate_start_date) {
        // Format expected: "DD/MM/YYYY HH:mm" (Buddhist Year)
        const parts = repairRequestData.estimate_start_date.split(' ');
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
              setStartDate(formatToBuddhistDate(d));
            }
          }
        }
      }

      if (repairRequestData.estimate_end_date) {
        // Format expected: "DD/MM/YYYY HH:mm" (Buddhist Year)
        const parts = repairRequestData.estimate_end_date.split(' ');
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
              setEndDate(formatToBuddhistDate(d));
            }
          }
        }
      }

      if (repairRequestData.estimate_days) {
        setWorkDays(repairRequestData.estimate_days.toString());
      }

      // ดึงเวลาเริ่ม/สิ้นสุด (HH:mm) จาก estimate_start_date / estimate_end_date ถ้ามี
      const extractTime = (dateTimeStr: string | null | undefined): string => {
        if (!dateTimeStr) return '';
        const parts = String(dateTimeStr).split(' ');
        const timePart = parts[1];
        return timePart && /^\d{2}:\d{2}/.test(timePart) ? timePart.slice(0, 5) : '';
      };
      setEstimateStartTime(extractTime(repairRequestData.estimate_start_date));
      setEstimateEndTime(extractTime(repairRequestData.estimate_end_date));

      // Populate Construction Documents from PJ_serviceReq_doc
      if (repairRequestData.PJ_serviceReq_doc && repairRequestData.PJ_serviceReq_doc.length > 0) {
        const docs = repairRequestData.PJ_serviceReq_doc;

        const newConstructionDocs = { ...constructionDocs };

        // Helper to remove duplicate extension if present (e.g. file.xlsx.xlsx -> file.xlsx)
        const cleanFileName = (name: string) => name.replace(/(\.[a-zA-Z0-9]+)\1$/i, '$1');

        // 1. BOQ
        const boqDoc = docs.find(d => d.docType_id === 1);
        if (boqDoc) {
          newConstructionDocs.boq = {
            ...newConstructionDocs.boq,
            checked: true,
            existingFile: { id: boqDoc.id, name: cleanFileName(boqDoc.file_name), url: boqDoc.file_url }
          };
        }

        // 2. Work Plan
        const workPlanDoc = docs.find(d => d.docType_id === 2);
        if (workPlanDoc) {
          newConstructionDocs.workPlan = {
            ...newConstructionDocs.workPlan,
            checked: true,
            existingFile: { id: workPlanDoc.id, name: cleanFileName(workPlanDoc.file_name), url: workPlanDoc.file_url }
          };
        }

        // 3. Safety Plan (แบบแปลนก่อสร้าง)
        const safetyPlanDoc = docs.find(d => d.docType_id === 3);
        if (safetyPlanDoc) {
          newConstructionDocs.safetyPlan = {
            ...newConstructionDocs.safetyPlan,
            checked: true,
            existingFile: { id: safetyPlanDoc.id, name: cleanFileName(safetyPlanDoc.file_name), url: safetyPlanDoc.file_url }
          };
        }

        // 4. Certificate (สำเนาสัญญาจ้าง)
        const certificateDoc = docs.find(d => d.docType_id === 4);
        if (certificateDoc) {
          newConstructionDocs.certificate = {
            ...newConstructionDocs.certificate,
            checked: true,
            existingFile: { id: certificateDoc.id, name: cleanFileName(certificateDoc.file_name), url: certificateDoc.file_url }
          };
        }

        // 5. Other
        const otherDocs = docs.filter(d => d.docType_id === 5);
        if (otherDocs.length > 0) {
          newConstructionDocs.other = {
            ...newConstructionDocs.other,
            checked: true,
            existingFiles: otherDocs.map(d => ({
              id: d.id,
              name: cleanFileName(d.file_name),
              url: d.file_url,
              description: d.description
            }))
          };
        }

        setConstructionDocs(newConstructionDocs);
      }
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


    if (activeCalendar === 'start') {
      setStartDate(formatToBuddhistDate(date));
      setStartDateObj(date);

    } else if (activeCalendar === 'end') {
      setEndDate(formatToBuddhistDate(date));
      setEndDateObj(date);

    }
    setCalendarOpen(false);
  };

  // Open calendar for specific input
  const openCalendar = (type: 'start' | 'end') => {
    // console.log('Opening calendar for:', type);
    // console.log('Current calendarOpen state:', calendarOpen);
    setActiveCalendar(type);
    setCalendarOpen(true);
    // console.log('Calendar should now be open');
  };

  // Handle Escape key to close calendar
  useEffect(() => {
    if (!calendarOpen) return;

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {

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

  }, [calendarOpen, activeCalendar]);

  // Store actual dayjs objects for date comparison
  const [startDateObj, setStartDateObj] = React.useState<dayjs.Dayjs | null>(null);
  const [endDateObj, setEndDateObj] = React.useState<dayjs.Dayjs | null>(null);
  const [selectedWorkDateObj, setSelectedWorkDateObj] = React.useState<dayjs.Dayjs | null>(null);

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

  // Load mock daily work data
  const loadDailyWorkData = useCallback(() => {
    const mockData = [
      { id: 1, name: 'นายวรินทร์ เมืองลาย', wageRate: 600, activities: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 8.00, wagePerActivity: 600 },
      { id: 2, name: 'นายธวัชชัย ทองสุข', wageRate: 550, activities: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 8.00, wagePerActivity: 550 },
      { id: 3, name: 'นายสำเริง ฉางวัง', wageRate: 550, activities: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 8.00, wagePerActivity: 550 },
      { id: 4, name: 'นายสุดใจ บัวเดช', wageRate: 440, activities: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 8.00, wagePerActivity: 440 },
      { id: 5, name: 'นายสมรักษ์ แก้วอุดม', wageRate: 490, activities: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 8.00, wagePerActivity: 490 },
      { id: 6, name: 'นายบรรจบ รอดสีแสน', wageRate: 400, activities: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalWage: 8.00, wagePerActivity: 400 }
    ];
    setDailyWorkData(mockData);
  }, []);

  // Auto-load daily work data when in view mode and date is selected
  useEffect(() => {
    if (isViewMode && selectedWorkDateObj) {
      loadDailyWorkData();
    }
  }, [isViewMode, selectedWorkDateObj, loadDailyWorkData]);

  // Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Mock daily work images
  const dailyWorkImages = [
    '/images/dailyWorks/test/pic01.jpg',
    '/images/dailyWorks/test/pic02.jpg',
    '/images/dailyWorks/test/pic03.jpg',
    '/images/dailyWorks/test/pic04.jpg',
    '/images/dailyWorks/test/pic05.jpg',
  ];
  const dailyWorkImagesAfter = [
    '/images/dailyWorks/test/pic06.jpg',
    '/images/dailyWorks/test/pic07.jpg',
    '/images/dailyWorks/test/pic08.jpg',
    '/images/dailyWorks/test/pic09.jpg',
    '/images/dailyWorks/test/pic10.jpg',
  ];

  // Combined all images for lightbox
  const allDailyWorkImages = [...dailyWorkImages, ...dailyWorkImagesAfter];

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

  const mockWorkDetail = `วันนี้ทีมงานได้เริ่มดำเนินการเทพื้นปูนในพื้นที่โครงการตามแผนงานที่วางไว้ โดยได้เริ่มทำการเตรียมพื้นที่ตั้งแต่เวลา 08:00 น. \n\nขั้นตอนการทำงาน:\n1. ทำความสะอาดพื้นที่และปรับระดับพื้น\n2. วางเหล็กเส้นและติดตั้งตาข่ายเหล็ก\n3. ตรวจสอบระดับความสูงก่อนเทปูน\n4. ผสมปูนตามสูตรที่กำหนด (อัตราส่วน 1:2:4)\n5. เทปูนและปาดให้เรียบ\n\nพื้นที่ที่ดำเนินการเสร็จในวันนี้ประมาณ 150 ตารางเมตร ใช้ปูนซีเมนต์ไป 45 ถุง ทราย 3 คิว และหินเล็ก 3 คิว ทีมงานทำงานด้วยความเรียบร้อย ปลอดภัย และได้มาตรฐาน คาดว่าจะทำการบ่มปูนเป็นเวลา 7 วัน ก่อนดำเนินการในขั้นตอนถัดไป`;
  // Keyboard navigation for lightbox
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


      if (startDateObj.isValid() && endDateObj.isValid()) {
        const days = endDateObj.diff(startDateObj, 'day') + 1; // +1 to include both start and end date
        setWorkDays(days.toString());

      }
    } else {
      // console.log('Missing dates:', { startDateObj: !!startDateObj, endDateObj: !!endDateObj });
    }
  }, [startDateObj, endDateObj]);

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
    // หรือ 00:00-00:00 (ยังไม่ตั้งเวลาอะไรเลย) ถือว่ายังไม่มีการระบุเวลาจริง จึงไม่ต้องคำนวณ จำนวน (ชม.) ให้
    const isUnsetTimeRange =
      estimateStartTime === '00:00' &&
      (estimateEndTime === '23:59' || estimateEndTime === '00:00');
    if (isUnsetTimeRange) {
      setEstimateTimes('');
      return;
    }

    const isSameDay = startDateObj.isSame(endDateObj, 'day');
    const startDT = dayjs(`${startDateObj.format('YYYY-MM-DD')}T${estimateStartTime}`);
    const endDT = dayjs(`${endDateObj.format('YYYY-MM-DD')}T${estimateEndTime}`);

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
  // หมายเหตุ: เช็คเฉพาะตอนที่ estimateTimes "เปลี่ยนจากมีค่า -> ไม่มีค่า" จริงๆ เท่านั้น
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
      const inputRef = activeCalendar === 'start' ? startDateRef : endDateRef;
      const inputElement = inputRef.current;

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

  // Refs สำหรับ reset ค่า <input type="file"> ของเอกสารแบบไฟล์เดียว หลังเคลียร์ไฟล์
  const singleDocFileInputRefs = useRef<Record<'boq' | 'workPlan' | 'safetyPlan' | 'certificate', HTMLInputElement | null>>({
    boq: null,
    workPlan: null,
    safetyPlan: null,
    certificate: null,
  });

  // Ref สำหรับ reset ค่า <input type="file" multiple> ของ "อื่นๆ ระบุ"
  // (input ของ browser จะโชว์ชื่อไฟล์ที่เลือกล่าสุดค้างไว้ ถ้าไม่ reset value หลังลบไฟล์ในลิสต์)
  const otherDocFileInputRef = useRef<HTMLInputElement | null>(null);

  // ลบเอกสารที่เคยบันทึกไว้แล้วออกจากระบบจริง (มี popup ยืนยันก่อน) คืนค่า true ถ้าลบสำเร็จ
  const deleteExistingServiceReqDoc = async (docId: number): Promise<boolean> => {
    const confirmResult = await Swal.fire({
      title: 'ยืนยันการลบไฟล์?',
      text: 'เมื่อลบแล้วจะไม่สามารถกู้คืนได้',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบไฟล์',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#dc2626',
    });

    if (!confirmResult.isConfirmed) return false;

    try {
      setIsDeletingDoc(true);
      await callApi(`/v1/brc/delete-service-req-doc/${docId}/${id}`, 'DELETE');
      return true;
    } catch (err: any) {
      setFileError(err?.message || 'ลบไฟล์ไม่สำเร็จ');
      return false;
    } finally {
      setIsDeletingDoc(false);
    }
  };

  // Handle construction document checkbox change
  const handleDocCheckChange = async (docType: keyof typeof constructionDocs) => {
    const isUnchecking = constructionDocs[docType].checked;

    if (isUnchecking) {
      if (docType === 'other') {
        const existingFiles = constructionDocs.other.existingFiles;
        if (existingFiles.length > 0) {
          const confirmResult = await Swal.fire({
            title: 'ยืนยันการลบเอกสาร "อื่นๆ ระบุ"?',
            text: `ไฟล์ที่บันทึกไว้แล้ว ${existingFiles.length} ไฟล์จะถูกลบออกและไม่สามารถกู้คืนได้`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'ลบไฟล์',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#dc2626',
          });
          if (!confirmResult.isConfirmed) return;

          try {
            setIsDeletingDoc(true);
            for (const f of existingFiles) {
              await callApi(`/v1/brc/delete-service-req-doc/${f.id}/${id}`, 'DELETE');
            }
          } catch (err: any) {
            setFileError(err?.message || 'ลบไฟล์ไม่สำเร็จ');
            setIsDeletingDoc(false);
            return;
          }
          setIsDeletingDoc(false);
          await fetchRepairRequestData(id);
        }
        if (otherDocFileInputRef.current) {
          otherDocFileInputRef.current.value = '';
        }
      } else {
        const existingFile = constructionDocs[docType].existingFile;
        if (existingFile) {
          const ok = await deleteExistingServiceReqDoc(existingFile.id);
          if (!ok) return;
          await fetchRepairRequestData(id);
        }
        if (singleDocFileInputRefs.current[docType]) {
          singleDocFileInputRefs.current[docType]!.value = '';
        }
      }
    }

    setConstructionDocs(prev => {
      if (docType === 'other') {
        return {
          ...prev,
          other: { checked: !prev.other.checked, files: [], existingFiles: [], description: '' }
        };
      }
      return {
        ...prev,
        [docType]: {
          ...prev[docType],
          checked: !prev[docType].checked,
          file: null,
          existingFile: null,
        }
      };
    });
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

    // ถ้าเป็นไฟล์ BOQ และมีการเลือกไฟล์ใหม่ ให้รีเซ็ตสถานะการดึงข้อมูล
    if (docType === 'boq') {
      setHasBoqImported(false);
    }
  };

  // ยกเลิกไฟล์ที่เพิ่งเลือกไว้ (ยังไม่ได้บันทึก) สำหรับเอกสารแบบไฟล์เดียว
  const handleClearPendingSingleFile = (docType: 'boq' | 'workPlan' | 'safetyPlan' | 'certificate') => {
    setConstructionDocs(prev => ({
      ...prev,
      [docType]: {
        ...prev[docType],
        file: null,
      }
    }));
    if (singleDocFileInputRefs.current[docType]) {
      singleDocFileInputRefs.current[docType]!.value = '';
    }
    if (docType === 'boq') {
      setHasBoqImported(false);
    }
  };

  // ลบไฟล์เอกสารเดิม (บันทึกไว้แล้ว) ของเอกสารแบบไฟล์เดียว ออกจากระบบจริง
  const handleRemoveExistingSingleFile = async (docType: 'boq' | 'workPlan' | 'safetyPlan' | 'certificate') => {
    const existingFile = constructionDocs[docType].existingFile;
    if (!existingFile) return;

    const ok = await deleteExistingServiceReqDoc(existingFile.id);
    if (!ok) return;

    setConstructionDocs(prev => ({
      ...prev,
      [docType]: { ...prev[docType], existingFile: null }
    }));
    await fetchRepairRequestData(id);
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

  // Remove file from "other" documents (ไฟล์ที่เพิ่งเลือก ยังไม่ได้บันทึก)
  const handleRemoveOtherFile = (index: number) => {
    setConstructionDocs(prev => ({
      ...prev,
      other: {
        ...prev.other,
        files: prev.other.files.filter((_, i) => i !== index)
      }
    }));
    // reset ค่า input ไฟล์ ไม่งั้นชื่อไฟล์ล่าสุดที่เลือกไว้จะยังค้างโชว์อยู่ข้างปุ่ม Choose Files
    if (otherDocFileInputRef.current) {
      otherDocFileInputRef.current.value = '';
    }
  };

  // Remove an already-saved "other" document from the server
  const handleRemoveExistingOtherFile = async (fileId: number) => {
    const ok = await deleteExistingServiceReqDoc(fileId);
    if (!ok) return;

    setConstructionDocs(prev => ({
      ...prev,
      other: {
        ...prev.other,
        existingFiles: prev.other.existingFiles.filter(f => f.id !== fileId)
      }
    }));
    if (otherDocFileInputRef.current) {
      otherDocFileInputRef.current.value = '';
    }
    await fetchRepairRequestData(id);
  };

  // Handle multi-select change for undertakers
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
    try {
      const serviceReqId = repairRequestData?.serviceReq_id || id;
      const ticketNo = repairRequestData?.ticket_no;

      if (!serviceReqId || !ticketNo) {
        Swal.fire({
          title: 'เกิดข้อผิดพลาด!',
          text: 'ไม่พบข้อมูล serviceReq_id หรือ ticket_no',
          icon: 'error',
          confirmButtonText: 'ตกลง',
        });
        return;
      }

      // ถ้าเลือก "ส่งตรวจสอบ" ต้องมีรหัสสินค้าให้ครบทุกรายการ
      // ยกเว้นรายการที่เป็น Other (is_other: 1 / isOther === true) ไม่ต้องบังคับกรอกรหัสสินค้า
      if (acceptTerms) {
        // ถ้าเลือก "ใช้คนงานของ PTG" ต้องเลือกพนักงานบริหารโครงการอย่างน้อย 1 คน
        if (usePTGWorkers && (!selectedOptions || selectedOptions.length === 0)) {
          Swal.fire({
            title: 'เกิดข้อผิดพลาด!',
            text: 'กรุณาเลือก พนักงานบริหารโครงการ อย่างน้อย 1 คน',
            icon: 'warning',
            confirmButtonText: 'ตกลง',
          });
          return;
        }
        if (usePTGWorkers && (!selectedHeadTechnicianOptions || selectedHeadTechnicianOptions.length === 0)) {
          Swal.fire({
            title: 'เกิดข้อผิดพลาด!',
            text: 'กรุณาเลือก หัวหน้าช่าง',
            icon: 'warning',
            confirmButtonText: 'ตกลง',
          });
          return;
        }

        const missingPartItems: Array<{ itemNo?: string; name?: string }> = [];

        projectItems.forEach((parent) => {
          parent.children.forEach((section) => {
            section.children.forEach((child) => {
              child.children.forEach((grandchild) => {
                // เช็คจาก is_other ก่อน:
                // - is_other == 1 => ไม่ต้องเช็ค partNo
                // - is_other == 0 => ต้องเช็ค partNo (แม้ isOther จะเป็น true ก็ตาม)
                const rawIsOther = (grandchild as any)?.is_other;
                const isOther =
                  rawIsOther !== null && rawIsOther !== undefined
                    ? rawIsOther === 1 || rawIsOther === '1' || rawIsOther === true
                    : grandchild?.isOther === true ||
                    (grandchild as any)?.isOther === 1 ||
                    (grandchild as any)?.isOther === '1';

                if (isOther) return;
                const code = String(grandchild?.partNo ?? '').trim();
                if (!code || code === '0') {
                  missingPartItems.push({
                    itemNo: String(child?.itemNo ?? ''),
                    name: String(grandchild?.name ?? ''),
                  });
                }
              });
            });
          });
        });

        if (missingPartItems.length > 0) {
          Swal.fire({
            title: 'เกิดข้อผิดพลาด!',
            text: 'กรุณาระบุ รหัสสินค้า ให้ครบทุกรายการ',
            icon: 'warning',
            confirmButtonText: 'ตกลง',
          });
          return;
        }
      }

      // ถ้ามีการระบุ เวลาเริ่ม/สิ้นสุด ให้ต่อท้ายวันที่เป็น "YYYY-MM-DD HH:mm"
      const estimateStartDate = startDateObj
        ? (estimateStartTime
          ? `${startDateObj.format('YYYY-MM-DD')} ${estimateStartTime}`
          : startDateObj.format('YYYY-MM-DD'))
        : '';
      const estimateEndDate = endDateObj
        ? (estimateEndTime
          ? `${endDateObj.format('YYYY-MM-DD')} ${estimateEndTime}`
          : endDateObj.format('YYYY-MM-DD'))
        : '';
      const foreman = selectedOptions[0]?.running_no;
      const headTechnician = selectedHeadTechnicianOptions[0]?.running_no;

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('serviceReq_id', serviceReqId);
      formData.append('ticket_no', ticketNo);
      formData.append('estimate_start_date', estimateStartDate || '');
      formData.append('estimate_end_date', estimateEndDate || '');
      formData.append('estimate_days', workDays);
      // จำนวน (ชม.) + หักเวลาพัก: ส่ง estimate_times ("HH:mm"), have_lunch (นาที) และ work_time_total (นาที หลังหักเวลาพัก)
      formData.append('estimate_times', estimateTimes || '');
      if (estimateTimes) {
        const [estHStr, estMStr] = estimateTimes.split(':');
        const estH = parseInt(estHStr, 10);
        const estM = parseInt(estMStr, 10);
        if (!Number.isNaN(estH) && !Number.isNaN(estM)) {
          const totalMinutes = estH * 60 + estM;
          const breakHoursNum = hasBreakTime ? parseFloat(breakTimeHours) : 0;
          const breakMinutes = Number.isNaN(breakHoursNum) ? 0 : Math.round(breakHoursNum * 60);
          const netMinutes = Math.max(0, totalMinutes - breakMinutes);
          formData.append('have_lunch', hasBreakTime && breakMinutes > 0 ? String(breakMinutes) : '');
          formData.append('work_time_total', String(netMinutes));
        }
      }
      formData.append('repair_list_id', '');
      formData.append('problem_detail', '');
      formData.append('foreman', foreman?.toString() || '');
      formData.append('head_technician', headTechnician?.toString() || '');
      formData.append('status', acceptTerms ? '6' : '5');
      // Validate payment terms total percentage
      for (const supId in paymentTerms) {
        const term = paymentTerms[supId];
        const totalPercent = term.installments.reduce((sum, i) => sum + (Number(i.percentage) || 0), 0);
        if (totalPercent !== 100) {
          Swal.fire({
            title: 'เกิดข้อผิดพลาด!',
            text: `กรุณาระบุสัดส่วนการจ่ายเงินของ ${term.supplierName} ให้ครบ 100% (ปัจจุบัน ${totalPercent}%)`,
            icon: 'warning',
            confirmButtonText: 'ตกลง',
          });
          setIsSubmitLoading(false);
          return;
        }
      }

      const totalOrdered = calculateOrderedGrandTotal();
      const totalPriceApprove = grandTotal - totalOrdered;

      formData.append('estimated_cost', grandTotal.toString() || '0');
      formData.append('total_price_order_completed', totalOrdered.toString());
      formData.append('total_price_approve', totalPriceApprove.toString());

      // Append payment terms
      const paymentTermsData = Object.values(paymentTerms);

      if (paymentTermsData.length > 0) {
        formData.append('payment_terms', JSON.stringify(paymentTermsData));
      }

      // Add construction documents to FormData
      let docIndex = 0;

      // 1. BOQ - docType_id = 1
      if (constructionDocs.boq.checked && constructionDocs.boq.file) {
        formData.append(`PJ_serviceReq_doc[${docIndex}][file]`, constructionDocs.boq.file);
        formData.append(`PJ_serviceReq_doc[${docIndex}][docType_id]`, '1');
        formData.append(`PJ_serviceReq_doc[${docIndex}][serviceReq_id]`, serviceReqId);
        docIndex++;
      }

      // 2. Work Plan - docType_id = 2
      if (constructionDocs.workPlan.checked && constructionDocs.workPlan.file) {
        formData.append(`PJ_serviceReq_doc[${docIndex}][file]`, constructionDocs.workPlan.file);
        formData.append(`PJ_serviceReq_doc[${docIndex}][docType_id]`, '2');
        formData.append(`PJ_serviceReq_doc[${docIndex}][serviceReq_id]`, serviceReqId);
        docIndex++;
      }

      // 3. Safety Plan (แบบแปลนก่อสร้าง) - docType_id = 3
      if (constructionDocs.safetyPlan.checked && constructionDocs.safetyPlan.file) {
        formData.append(`PJ_serviceReq_doc[${docIndex}][file]`, constructionDocs.safetyPlan.file);
        formData.append(`PJ_serviceReq_doc[${docIndex}][docType_id]`, '3');
        formData.append(`PJ_serviceReq_doc[${docIndex}][serviceReq_id]`, serviceReqId);
        docIndex++;
      }

      // 4. Certificate (สำเนาสัญญาจ้าง) - docType_id = 4
      if (constructionDocs.certificate.checked && constructionDocs.certificate.file) {
        formData.append(`PJ_serviceReq_doc[${docIndex}][file]`, constructionDocs.certificate.file);
        formData.append(`PJ_serviceReq_doc[${docIndex}][docType_id]`, '4');
        formData.append(`PJ_serviceReq_doc[${docIndex}][serviceReq_id]`, serviceReqId);
        docIndex++;
      }

      // 5. Other (อื่นๆ) - docType_id = 5 (หลายไฟล์)
      if (constructionDocs.other.checked && constructionDocs.other.files.length > 0) {
        constructionDocs.other.files.forEach((file) => {
          formData.append(`PJ_serviceReq_doc[${docIndex}][file]`, file);
          formData.append(`PJ_serviceReq_doc[${docIndex}][docType_id]`, '5');
          formData.append(`PJ_serviceReq_doc[${docIndex}][serviceReq_id]`, serviceReqId);
          if (constructionDocs.other.description) {
            formData.append(`PJ_serviceReq_doc[${docIndex}][description]`, constructionDocs.other.description);
          }
          docIndex++;
        });
      }
      formData.append('project_id', selectedProject || '');
      formData.append('bill_company_id', employeeInfo?.company_id || '');

      // Call API with FormData

      await callApi('/v1/brc/assign-task-inspection', 'POST', formData);

      // บันทึกแบบไม่เลือก 'ส่งตรวจสอบ' = อยู่หน้าเดิม | บันทึกแบบเลือก 'ส่งตรวจสอบ' = ไป /assign-task
      Swal.fire({
        title: 'บันทึกสำเร็จ!',
        text: acceptTerms ? 'ส่งตรวจสอบเรียบร้อยแล้ว' : `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
        icon: 'success',
        confirmButtonText: 'ตกลง',
      }).then(() => {
        if (acceptTerms) router.push('/assign-task');
      });
    } catch (err: any) {
      console.error('Error submitting form:', err);
      const { error, message } = err.response?.data || {};
      if (error == 422) {
        Swal.fire({
          title: 'เกิดข้อผิดพลาด!',
          text: message || 'ไม่สามารถบันทึกข้อมูลได้',
          icon: 'error',
          confirmButtonText: 'ตกลง',
        });
      } else {
        Swal.fire({
          title: 'เกิดข้อผิดพลาด!',
          text: err.message || 'ไม่สามารถบันทึกข้อมูลได้',
          icon: 'error',
          confirmButtonText: 'ตกลง',
        });

      }
    } finally {
      setIsSubmitLoading(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    setIsCancelLoading(true);
    router.push('/assign-task');
  };

  const handleAddProblem = () => {
    if (equipmentDetails) {
      setProblemDetails([
        ...problemDetails,
        { ...newProblem, id: problemDetails.length + 1, equipment: equipmentDetails },
      ]);
      setNewProblem({ id: 0, equipment: null, description: '', additionalDetails: '' });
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

  // Cache สำหรับ project data เพื่อลดการยิง API
  const projectDataCacheRef = useRef<Map<string, { data: SelectOption[]; timestamp: number }>>(new Map());
  const CACHE_DURATION = 5 * 60 * 1000; // 5 นาที

  const fetchProjectsData = async (query: string): Promise<SelectOption[]> => {
    try {
      // ตรวจสอบ cache ก่อน
      const cacheKey = query.toLowerCase().trim();
      const cached = projectDataCacheRef.current.get(cacheKey);
      const now = Date.now();

      if (cached && (now - cached.timestamp) < CACHE_DURATION) {
        return cached.data;
      }

      // ใช้ API_BASE_URL โดยไม่ใส่ / หน้า v1 เพราะ API_BASE_URL มี /api/ ต่อท้ายแล้ว
      const res = await callApi<any[]>(
        `${API_BASE_URL.replace(/\/$/, '')}/v1/select/project-information`,
        'POST',
        { search: query }
      );

      if (!Array.isArray(res)) {
        console.warn('Unexpected API response format.');
        return [];
      }

      const mappedData = res.map((item) => ({
        value: item.id,
        label: item.text,
      }));

      // เก็บใน cache
      projectDataCacheRef.current.set(cacheKey, {
        data: mappedData,
        timestamp: now
      });

      return mappedData;
    } catch (error) {
      console.error('Failed to fetch projects:', error);
      return [];
    }
  };

  // Fetch companies data for Select2 component
  const fetchCompaniesData = useCallback(async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/companysByLogin`,
        'POST',
        { length: '-1', search: query }
      );

      if (!Array.isArray(res)) {
        console.warn('Unexpected API response format.');
        return [];
      }

      // เก็บ code ไว้ใน ref map สำหรับใช้ภายหลัง (ไม่ trigger re-render)
      res.forEach((item) => {
        const c = item.code || '';
        if (c) {
          companiesMapRef.current.set(String(item.id), c);
        }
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
  }, [user]);


  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="วิศกรบันทึก BOQ"
        pageName={[
          'งานซ่อมอาคารและก่อสร้าง',
          'วิศกรบันทึก BOQ',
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
              <input type="hidden" name="employeeName" value={employeeInfo?.create_by_name ?? ''} />
              <input type="hidden" name="employeeId" value={employeeInfo?.empCode ?? ''} />
              <input type="hidden" name="employeePosition" value={employeeInfo?.positions ?? ''} />
              <input type="hidden" name="employeeCompany" value={employeeInfo?.company_name ?? ''} />
              <input type="hidden" name="employeeDivision" value={employeeInfo?.part_name ?? ''} />
              <input type="hidden" name="employeeSection" value={employeeInfo?.department_name ?? ''} />
              <input type="hidden" name="employeeDepartmentGroup" value={employeeInfo?.departmentGroup ?? ''} />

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
                    {/* <span className="ml-2 text-sm text-gray-900">{formattedCurrentDate}</span> */}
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
                      value={buildingType}
                      onChange={(value) => setBuildingType(value)}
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
                        <Select2Api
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
                        <Select2Api
                          value={employeeInfo?.company_id ?? ''}
                          onChange={async (value) => {
                            const prevCompanyId = employeeInfo?.company_id;

                            // ถ้าเปลี่ยนบริษัท ให้แสดง modal แจ้งเตือน
                            if (prevCompanyId && prevCompanyId !== value) {
                              const result = await Swal.fire({
                                title: 'ยืนยันการเปลี่ยนบริษัท',
                                html: `
                                  <div style="text-align: left; padding: 10px;">
                                    <p style="color: #dc2626; font-weight: 600; margin-bottom: 12px;">
                                      กรณีที่มีการเปลี่ยนบริษัทข้อมูลสินค้าที่ผูกไว้จะถูกลบทิ้ง และจะต้องเลือกรายการเพื่อผูกสินค้าใหม่
                                    </p>
                                  </div>
                                `,
                                icon: 'warning',
                                showCancelButton: true,
                                confirmButtonText: 'ยืนยันเปลี่ยน',
                                cancelButtonText: 'ยกเลิก',
                                confirmButtonColor: '#3085d6',
                                cancelButtonColor: '#d33',
                                reverseButtons: true,
                                allowOutsideClick: false,
                                allowEscapeKey: true,
                              });

                              // ถ้ายกเลิก ให้ไม่เปลี่ยนอะไร
                              if (!result.isConfirmed) {
                                return;
                              }

                              // ยิง API เพื่อเคลียร์ partnumber เมื่อเปลี่ยนบริษัท
                              try {
                                const serviceReqId = repairRequestData?.serviceReq_id || id;
                                if (serviceReqId) {
                                  await callApi('/v1/brc/engineer-clear-partnumber', 'POST', {
                                    serviceReq_id: serviceReqId,
                                  });
                                }
                              } catch (error: any) {
                                console.error('Error clearing partnumber:', error);
                                Swal.fire({
                                  title: 'เกิดข้อผิดพลาด!',
                                  text:
                                    error.response?.data?.message ||
                                    error.message ||
                                    'ไม่สามารถเคลียร์ข้อมูลสินค้าได้',
                                  icon: 'error',
                                  confirmButtonText: 'ตกลง',
                                });
                                return; // หยุดการทำงานถ้า API error
                              }
                            }

                            setEmployeeInfo((prevData) => ({
                              ...prevData,
                              company_id: value,
                            }));

                            // หา code จาก companiesMapRef และ set companyCode
                            const code = companiesMapRef.current.get(value) || 'PTG24';
                            companyCodeRef.current = code;
                            setCompanyCode(code);

                            // ถ้าเปลี่ยนบริษัท ให้เคลียร์ฟิลด์ที่เกี่ยวข้องใน projectItems
                            if (prevCompanyId && prevCompanyId !== value) {
                              setProjectItems((prevItems) =>
                                prevItems.map((parent) => ({
                                  ...parent,
                                  children: parent.children.map((section) => ({
                                    ...section,
                                    children: section.children.map((child) => ({
                                      ...child,
                                      children: child.children.map((grandchild) => ({
                                        ...grandchild,
                                        partNo: '', // ref_productCode
                                        name: grandchild.name.includes(' - ')
                                          ? grandchild.name.split(' - ')[0]
                                          : grandchild.name, // ref_productDescription - เก็บเฉพาะส่วนแรก
                                        unit: '', // units
                                        supplierId: undefined,
                                        supplierName: undefined,
                                        tier: undefined,
                                      })),
                                    })),
                                  })),
                                }))
                              );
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
                </div>

                {/* ฝั่งขวา: ประมาณการระยะเวลาทำงาน */}
                <div>
                  <div className="mb-2 border-b pb-1">
                    <span className="text-sm font-bold text-gray-700">ประมาณการระยะเวลาทำงาน</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-sm font-medium text-gray-700">เริ่มวันที่ <span className="text-red-500">*</span></label>
                      <div className="relative mt-1">
                        <input
                          type="text"
                          ref={startDateRef}
                          value={startDate}
                          // readOnly
                          onClick={() => !isViewMode && openCalendar('start')}
                          placeholder="วัน/เดือน/ปี"
                          disabled={isViewMode}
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
                      <label className="text-sm font-medium text-gray-700">สิ้นสุดวันที่ <span className="text-red-500">*</span></label>
                      <div className="relative mt-1">
                        <input
                          type="text"
                          ref={endDateRef}
                          value={endDate}
                          // readOnly
                          onClick={() => !isViewMode && openCalendar('end')}
                          placeholder="วัน/เดือน/ปี"
                          disabled={isViewMode}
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
                        value={isViewMode ? '30' : workDays}
                        readOnly
                        disabled={isViewMode}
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
                </div>
              </div>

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
                {/* <div className="mt-1 p-3 bg-gray-50 rounded-md border border-gray-200 min-h-[100px]">
                                    <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                        {newProblem.additionalDetails ||
                                            <span className="text-gray-400 italic">ไม่มีรายละเอียดเพิ่มเติม</span>}
                                    </p>
                                </div> */}
                <div className="mt-1">
                  <h3 className="text-sm font-bold text-gray-700 mt-4 mb-1">ชื่อโครงการ:</h3>
                  <textarea
                    placeholder="-"
                    value={repairRequestData?.serviceReqList?.[0]?.problem_detail || ''}
                    rows={2}
                    readOnly
                    disabled
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300"
                  ></textarea>

                  <h3 className="text-sm font-bold text-gray-700 mt-4 mb-1">รายละเอียดเพิ่มเติม:</h3>
                  <textarea
                    placeholder="-"
                    value={projectNote || ''}
                    rows={4}
                    readOnly
                    disabled
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300"
                  ></textarea>
                </div>
              </div>


              <h2 className="mb-4 text-lg font-semibold mt-4">เอกสารแนบ</h2>
              {!isViewMode && (
                <div className="mt-2">
                  <div className="flex flex-col gap-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".pdf,.xlsx,.docx,.png,.jpg,.jpeg"
                      onChange={handleFileUpload}
                      className="w-full rounded-md border p-2"
                      disabled={isUploadingFiles}
                      multiple
                    />
                    <p className="text-xs text-gray-500">
                      ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG/.JPEG
                      ขนาดไม่เกิน 10MB
                    </p>
                    {isUploadingFiles && (
                      <p className="text-xs text-blue-600 font-medium">กำลังอัปโหลดไฟล์...</p>
                    )}
                    {fileError && (
                      <p className="text-xs text-red-600 font-medium">{fileError}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4">
                {attachmentFiles.length > 0 ? (
                  <AttachedFileGrid
                    files={attachmentFiles.map((f, idx) =>
                      f instanceof File
                        ? f
                        : ({
                          id: (f as ExistingFile).id,
                          name: (f as ExistingFile).name,
                          url: fileObjectURLs[idx],
                        } as any),
                    )}
                    onItemClick={(idx, f) => handlePreview(idx, f as any)}
                    onDelete={
                      isViewMode ? undefined : (idx) => { void removeFile(idx); }
                    }
                  />
                ) : (
                  <div className="text-sm text-gray-500">ไม่มีเอกสารแนบ</div>
                )}
              </div>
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
                    <div className="flex-1 min-w-0">
                      {!isViewMode && (
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <div className="flex-1 min-w-0">
                              <input
                                type="file"
                                ref={(el) => { singleDocFileInputRefs.current.boq = el; }}
                                accept=".pdf,.doc,.docx,.xls,.xlsx"
                                onChange={(e) => handleSingleFileUpload('boq', e.target.files?.[0] || null)}
                                disabled={isBoqLoading}
                                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                              />
                            </div>
                            <button
                              type="button"
                              className={`bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 whitespace-nowrap ${isBoqLoading || !constructionDocs.boq.file || hasBoqImported ? 'opacity-50 cursor-not-allowed' : ''}`}
                              onClick={handleFetchBoqData}
                              disabled={isBoqLoading || !constructionDocs.boq.file || hasBoqImported}
                            >
                              {isBoqLoading ? 'กำลังดึงข้อมูล...' : 'ดึงข้อมูลลงรายการค่าใช้จ่าย'}
                            </button>
                          </div>
                        </div>
                      )}
                      {constructionDocs.boq.file ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          {/\.(xls|xlsx)$/i.test(constructionDocs.boq.file.name) ? (
                            <span>ไฟล์: {constructionDocs.boq.file.name}</span>
                          ) : (
                            <a href="#" target="_blank" rel="noopener noreferrer">
                              ไฟล์: {constructionDocs.boq.file.name}
                            </a>
                          )}
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleClearPendingSingleFile('boq')}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : constructionDocs.boq.existingFile ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          {/\.(xls|xlsx)$/i.test(constructionDocs.boq.existingFile.name) ? (
                            <a href={constructionDocs.boq.existingFile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                              ไฟล์: {constructionDocs.boq.existingFile.name}</a>
                          ) : (
                            <a href={constructionDocs.boq.existingFile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                              ไฟล์: {constructionDocs.boq.existingFile.name}
                            </a>
                          )}
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveExistingSingleFile('boq')}
                              disabled={isDeletingDoc}
                              className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : null}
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
                          ref={(el) => { singleDocFileInputRefs.current.workPlan = el; }}
                          accept=".pdf,.doc,.docx,.xls,.xlsx"
                          onChange={(e) => handleSingleFileUpload('workPlan', e.target.files?.[0] || null)}
                          className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                      )}
                      {constructionDocs.workPlan.file ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          <a href="#" target="_blank" rel="noopener noreferrer">
                            ไฟล์: {constructionDocs.workPlan.file.name}
                          </a>
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleClearPendingSingleFile('workPlan')}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : constructionDocs.workPlan.existingFile ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          <a href={constructionDocs.workPlan.existingFile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                            ไฟล์: {constructionDocs.workPlan.existingFile.name}
                          </a>
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveExistingSingleFile('workPlan')}
                              disabled={isDeletingDoc}
                              className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : null}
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
                          ref={(el) => { singleDocFileInputRefs.current.safetyPlan = el; }}
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => handleSingleFileUpload('safetyPlan', e.target.files?.[0] || null)}
                          className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                      )}
                      {constructionDocs.safetyPlan.file ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          <a href="#" target="_blank" rel="noopener noreferrer">
                            ไฟล์: {constructionDocs.safetyPlan.file.name}
                          </a>
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleClearPendingSingleFile('safetyPlan')}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : constructionDocs.safetyPlan.existingFile ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          <a href={constructionDocs.safetyPlan.existingFile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                            ไฟล์: {constructionDocs.safetyPlan.existingFile.name}
                          </a>
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveExistingSingleFile('safetyPlan')}
                              disabled={isDeletingDoc}
                              className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : null}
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
                          ref={(el) => { singleDocFileInputRefs.current.certificate = el; }}
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => handleSingleFileUpload('certificate', e.target.files?.[0] || null)}
                          className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                      )}
                      {constructionDocs.certificate.file ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          <a href="#" target="_blank" rel="noopener noreferrer">
                            ไฟล์: {constructionDocs.certificate.file.name}
                          </a>
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleClearPendingSingleFile('certificate')}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : constructionDocs.certificate.existingFile ? (
                        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                          <a href={constructionDocs.certificate.existingFile.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                            ไฟล์: {constructionDocs.certificate.existingFile.name}
                          </a>
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveExistingSingleFile('certificate')}
                              disabled={isDeletingDoc}
                              className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                            >
                              ลบ
                            </button>
                          )}
                        </p>
                      ) : null}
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
                      {!isViewMode && (
                        <input
                          type="file"
                          multiple
                          ref={otherDocFileInputRef}
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                          onChange={(e) => handleOtherFilesUpload(e.target.files)}
                          // text-transparent: ซ่อนชื่อไฟล์ที่ browser โชว์ต่อท้ายปุ่ม (ซ้ำกับลิสต์ไฟล์ด้านล่างอยู่แล้ว) แต่ยังเห็นปุ่ม "Choose Files" ปกติเพราะ file:text-blue-700 คุมสีปุ่มแยกต่างหาก
                          className="text-sm text-transparent file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                      )}
                      {/* Combined Files List */}
                      <div className="mt-2 space-y-1">
                        {/* Existing Other Files */}
                        {constructionDocs.other.existingFiles && constructionDocs.other.existingFiles.map((file) => (
                          <div key={file.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                            <a href={file.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline truncate">
                              {file.name} {file.description ? `(${file.description})` : ''}
                            </a>
                            {!isViewMode && (
                              <button
                                type="button"
                                onClick={() => handleRemoveExistingOtherFile(file.id)}
                                disabled={isDeletingDoc}
                                className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                              >
                                ลบ
                              </button>
                            )}
                          </div>
                        ))}

                        {/* New Other Files */}
                        {constructionDocs.other.files.map((file, index) => (
                          <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                            <span className="text-sm text-gray-600">{file.name}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveOtherFile(index)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ลบ
                            </button>
                          </div>
                        ))}
                      </div>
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
                <Checkbox
                  label="ใช้คนงานของ PTG"
                  id="usePTGWorkers"
                  checked={usePTGWorkers}
                  onChange={(checked) => !isViewMode && setUsePTGWorkers(checked)}
                  disabled={isViewMode}
                />
                <Checkbox
                  label="บริษัทผู้รับเหมา"
                  id="useContractor"
                  checked={useContractor}
                  onChange={(checked) => !isViewMode && setUseContractor(checked)}
                  disabled={isViewMode}
                />
              </div> */}

              <div className="py-4 mb-2 flex items-center space-x-4">
                <div className="flex flex-col gap-4 mb-2 relative z-100 w-full justify-items-start">
                  {usePTGWorkers && (
                    <>
                      <div className="flex flex-wrap items-start gap-2 w-full">
                        <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                          ผู้ควบคุมงาน : <span className="text-red-500">*</span>
                        </label>
                        {
                          isViewMode ? (
                            <div className="flex-1 min-w-[200px]">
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
                              options={options}
                              value={selectedOptions[0] || null}
                              onChange={(newValue) => handleAssignChange(newValue as SingleValue<UnderTakerOption>)}
                              classNamePrefix="select"
                              placeholder="เลือกผู้รับผิดชอบ..."
                              noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                              className="basic-multi-select flex-1 min-w-[200px]"
                            />
                          )}
                      </div>
                      <div className="flex flex-wrap items-start gap-2 w-full">
                        <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
                          หัวหน้าช่าง : <span className="text-red-500">*</span>
                        </label>
                        {
                          isViewMode ? (
                            <div className="flex-1 min-w-[200px]">
                              <div className="p-2 bg-gray-50 rounded border border-gray-300">
                                {selectedHeadTechnicianOptions.map((option, idx) => (
                                  <span key={idx} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-2 mb-1">
                                    {option.label}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <Select
                              options={options}
                              value={selectedHeadTechnicianOptions[0] || null}
                              onChange={(newValue) => handleHeadTechnicianChange(newValue as SingleValue<UnderTakerOption>)}
                              classNamePrefix="select"
                              placeholder="เลือกหัวหน้าช่าง..."
                              noOptionsMessage={() => 'ไม่พบข้อมูลหัวหน้าช่าง'}
                              className="basic-multi-select flex-1 min-w-[200px]"
                            />
                          )}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex mb-2 relative z-100 grid-cols-2 gap-2 w-full">
                  {/* {useContractor && (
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
                  )} */}

                </div>

              </div>

            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 4 : รายการค่าใช้จ่าย</h2>

              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-collapse border border-gray-300 text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-right w-12">No.</th>
                      <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">
                        <div className="flex items-center justify-between">
                          <span className="flex-1">รายการ</span>
                          {!isViewMode && (
                            <button
                              type="button"
                              className="text-white hover:text-blue-700 transition-colors !bg-green-600 px-1.5 py-1 rounded-full"
                              onClick={() => handleAddNewParentItem()}
                              title="เพิ่มรายการหัวข้อ"
                            >
                              <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </th>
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
                      <th colSpan={!isViewMode ? 2 : 0} rowSpan={2} className="border border-gray-300 px-1 py-1 text-center noBG_noShadow">คำอธิบาย</th>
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
                          colSpan={isViewMode ? 10 : 11}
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
                              <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">
                                {parent.itemNo}
                              </td>
                              <td className="border border-gray-300 px-2 py-2 flex bg-cyan-100">
                                <span
                                  className={`flex-1 ${!isViewMode ? 'cursor-pointer hover:text-blue-600 transition-colors' : ''}`}
                                  onClick={!isViewMode ? () => handleEditParentItem(parent) : undefined}
                                  title={!isViewMode ? 'คลิกเพื่อแก้ไขรายการ' : ''}
                                >
                                  {parent.name}
                                </span>
                                <div>
                                  {!isViewMode && (
                                    <button
                                      type="button"
                                      className="flex items-center gap-1 text-cyan-800 hover:text-blue-900 transition-colors text-sm"
                                      onClick={() => handleAddParentItem(parent)}
                                    >
                                      <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
                                      <span>เพิ่มรายการ</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="border border-gray-300 px-2 py-2 text-right  bg-cyan-100">
                                {parent.quantity > 0 ? parent.quantity.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100">{parent.unit}</td>
                              <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.pricePerUnit > 0 ? parent.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.total > 0 ? parent.total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.laborPricePerUnit > 0 ? parent.laborPricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-2 text-right bg-cyan-100">{parent.laborTotal > 0 ? parent.laborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                              <td className="border border-gray-300 px-2 py-2 text-right font-semibold  bg-cyan-100">
                                {/* {parent.totalPrice > 0 ? parent.totalPrice.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''} */}
                                {parent.sumAllTotal > 0 ? parent.sumAllTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                              </td>
                              <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-100"></td>
                              {!isViewMode && (
                                <td className=" w-[16px] px-1 py-2 text-right  !bg-cyan-100">
                                  <div className="flex items-center gap-2 justify-end">
                                    <button
                                      type="button"
                                      className="text-blue-600 hover:text-blue-800 transition-colors"
                                      onClick={() => handleEditParentItem(parent)}
                                      title="แก้ไขรายการ"
                                    >
                                      <FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" />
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

                            </tr>

                            {/* Section (cateL1) -> Child (cate) -> Grandchild (list) */}
                            {parent.children.map((section: SectionItem) => (
                              <React.Fragment key={section.id}>
                                {(() => {
                                  const firstChild = section.children[0];
                                  const isSyntheticSection =
                                    section.children.length === 1 &&
                                    !!firstChild &&
                                    String(section.itemNo ?? '').trim() === String(firstChild.itemNo ?? '').trim() &&
                                    String(section.name ?? '').trim() === String(firstChild.name ?? '').trim();

                                  return !isSyntheticSection ? (
                                    <>
                                      {/* Section Row (Level 2 - cateL1) - พื้นหลังเหมือน mainCate แต่จางลง 20%, ตัวอักษรสีดำ */}
                                      <tr className="bg-cyan-50 text-black">
                                        <td className="border border-gray-300 px-2 py-1 text-right text-black font-medium bg-cyan-50">{section.itemNo}</td>
                                        <td className="border border-gray-300 px-2 py-1 pl-3 text-black font-medium bg-cyan-50">
                                          <div className="flex items-center justify-between gap-2">
                                            <span>{section.name}</span>
                                            {!isViewMode && (
                                              <button
                                                type="button"
                                                className="text-gray-700 hover:text-gray-900 transition-colors text-xs"
                                                onClick={() => handleAddChildUnderSection(parent, section)}
                                                title="เพิ่มรายการภายใต้หมวดนี้"
                                              >
                                                <FontAwesomeIcon icon={faPlus} className="w-3 h-3" />
                                                <span>เพิ่มรายการ</span>
                                              </button>
                                            )}
                                          </div>
                                        </td>
                                        <td colSpan={7} className="border border-gray-300 px-2 py-1 bg-cyan-50"></td>
                                        <td className="border border-gray-300 px-2 py-2 text-center bg-cyan-50"></td>
                                        {!isViewMode && (
                                          <td className="w-[16px] px-1 py-1 text-right bg-cyan-50">
                                            <div className="flex items-center justify-end gap-2">
                                              <button type="button" className="text-blue-600 hover:text-blue-800 transition-colors" onClick={() => handleEditSectionItem(parent, section)} title="แก้ไขหมวด"><FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" /></button>
                                              <button type="button" className="text-red-500 hover:text-red-700 transition-colors" onClick={() => handleDeleteSectionItem(parent.id, section.id)} title="ลบหมวด"><FontAwesomeIcon icon={faTrash} className="w-4 h-4" /></button>
                                            </div>
                                          </td>
                                        )}
                                      </tr>
                                    </>
                                  ) : null;
                                })()}
                                {section.children.map((child) => (
                                  child.name && child.name !== '' && <React.Fragment key={child.id}>
                                    {/* Child Row (Level 3 - cate) */}
                                    <tr className="text-[#444]">
                                      <td className="border border-gray-300 px-2 py-1 text-right text-cyan-900">{child.itemNo}</td>
                                      <td className="border border-gray-300 px-2 py-1 pl-4 text-cyan-900 font-medium">
                                        <div className="flex items-start">
                                          <span
                                            className={`flex-1 ${!isViewMode ? 'cursor-pointer hover:text-blue-600 transition-colors' : ''}`}
                                            onClick={!isViewMode ? () => handleEditChildItem(parent, section, child) : undefined}
                                            title={!isViewMode ? 'คลิกเพื่อแก้ไขรายการย่อย' : ''}
                                          >
                                            {child.name}
                                          </span>
                                          {!isViewMode && (
                                            <button
                                              type="button"
                                              className="text-white hover:text-blue-700 transition-colors !bg-green-600 px-1.5 py-1 rounded-full"
                                              onClick={() => handleAddChildItem(parent, child)}
                                              title="เพิ่มรายการย่อย"
                                            >
                                              <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                      <td className="border border-gray-300 px-2 py-1 text-right">
                                        {child.quantity > 0 ? child.quantity.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                      </td>
                                      <td className="border border-gray-300 px-2 py-1 text-center">{child.unit}</td>
                                      <td className="border border-gray-300 px-2 py-1 text-right">
                                        {child.pricePerUnit > 0 ? child.pricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                      </td>
                                      <td className="border border-gray-300 px-2 py-1 text-right">
                                        {child.total > 0 ? child.total.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                      </td>
                                      <td className="border border-gray-300 px-2 py-1 text-right">
                                        {child.laborPricePerUnit > 0 ? child.laborPricePerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                      </td>
                                      <td className="border border-gray-300 px-2 py-1 text-right">
                                        {child.laborTotal > 0 ? child.laborTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}
                                      </td>
                                      <td className="border border-gray-300 px-2 py-1 text-right">{child.sumAllTotal > 0 ? child.sumAllTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : ''}</td>
                                      <td className="border border-gray-300 px-2 py-2 text-left text-xs">{child.description}</td>
                                      {!isViewMode && (
                                        <td className="w-[16px] px-1 py-1 text-right">
                                          <div className="flex items-center justify-end gap-2">
                                            <button type="button" className="text-blue-600 hover:text-blue-800" onClick={() => handleEditChildItem(parent, section, child)} title="แก้ไขรายการย่อย"><FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" /></button>
                                            <button type="button" className="text-red-500 hover:text-red-700" onClick={() => handleDeleteChildItem(parent.id, section.id, child.id)} title="ลบรายการย่อย"><FontAwesomeIcon icon={faTrash} className="w-4 h-4" /></button>
                                          </div>
                                        </td>
                                      )}
                                    </tr>

                                    {/* Grandchild Rows (Level 4 - list) */}
                                    {child.children.map((grandchild) => {
                                      return (
                                        <tr key={grandchild.id} className="text-[#777]">
                                          <td className="border border-gray-300 px-2 py-1"></td>
                                          <td className="border border-gray-300 px-2 py-1 pl-8 text-gray-500">
                                            <span
                                              className={!isViewMode ? 'cursor-pointer hover:text-blue-600 transition-colors' : ''}
                                              onClick={!isViewMode ? () => handleEditGrandchildItem(parent, section, child, grandchild) : undefined}
                                              title={!isViewMode ? 'คลิกเพื่อแก้ไขรายการ' : ''}
                                            >
                                              - {grandchild.name}
                                            </span>
                                            {grandchild?.isOther === true ? (
                                              <div className="text-orange-500 text-xs ml-1.5">Other</div>
                                            ) : (grandchild.partNo && String(grandchild.partNo).trim() !== '' && String(grandchild.partNo).trim() !== '0') ||
                                              (grandchild.purchaseCompanyCode && String(grandchild.purchaseCompanyCode).trim() !== '') ||
                                              (grandchild.ref_productDescription && String(grandchild.ref_productDescription).trim() !== '') ? (
                                              <div className="text-orange-500 text-xs ml-1.5">({[grandchild?.purchaseCompanyCode, grandchild.partNo, grandchild.ref_productDescription].filter(Boolean).join(' | ')})</div>
                                            ) : null}
                                            {(() => {
                                              const raw = (grandchild as any)?.is_responsible ?? (grandchild as any)?.isResponsible;
                                              const isResponsible = raw === 1 || raw === '1' ? 1 : raw === 2 || raw === '2' ? 2 : 0;
                                              const hasLabor =
                                                (Number(grandchild.laborPricePerUnit ?? 0) || 0) > 0 ||
                                                (Number(grandchild.laborTotal ?? 0) || 0) > 0;
                                              if (!hasLabor || isResponsible === 0) return null;
                                              return (
                                                <div className="text-blue-600 text-xs ml-1.5">
                                                  {isResponsible === 1 ? 'คนงาน PTG' : 'ผู้รับเหมา'}
                                                </div>
                                              );
                                            })()}
                                          </td>
                                          <td className="border border-gray-300 px-2 py-1 text-right">
                                            {grandchild.quantity > 0 ? grandchild.quantity.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                                          </td>
                                          <td className="border border-gray-300 px-2 py-1 text-center">
                                            {(() => {
                                              const laborUnit = String(grandchild.laborUnit ?? '').trim();
                                              const qtyUnit = String(grandchild.unit ?? '').trim();
                                              const fromLabor = laborUnit !== '' && laborUnit !== 'ไม่ระบุ' ? laborUnit : '';
                                              const fromQty = qtyUnit !== '' && qtyUnit !== 'ไม่ระบุ' ? qtyUnit : '';
                                              return fromLabor || fromQty || '';
                                            })()}
                                          </td>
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
                                          <td className="border border-gray-300 px-2 py-2 text-left text-xs">{grandchild.description} </td>
                                          {!isViewMode && (
                                            <td className="w-[16px] px-1 py-1 text-right">
                                              <div className="flex items-center justify-end gap-2">
                                                <button
                                                  type="button"
                                                  className="text-blue-600 hover:text-blue-800 transition-colors"
                                                  onClick={() => handleEditGrandchildItem(parent, section, child, grandchild)}
                                                  title="แก้ไขรายการ"
                                                >
                                                  <FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" />
                                                </button>
                                                <button
                                                  type="button"
                                                  className="text-red-500 hover:text-red-700 transition-colors"
                                                  onClick={() => handleDeleteGrandchildItem(parent.id, section.id, child.id, grandchild.id)}
                                                  title="ลบรายการย่อยระดับ 3"
                                                >
                                                  <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                                                </button>
                                              </div>
                                            </td>
                                          )}

                                        </tr>
                                      )
                                    })}

                                    {/* แถวสรุปยอดรวม grandchildren (ถ้ามี) */}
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
                                          {!isViewMode && (
                                            <td className="w-[16px] px-1 py-1 bg-gray-200"></td>
                                          )}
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
                                          {!isViewMode && (
                                            <td className="w-[16px] px-1 py-1 bg-gray-300"></td>
                                          )}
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
                              <>
                                <tr className="font-bold text-gray-800 !bg-yellow-100">
                                  <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                  <td className="border border-gray-300 px-2 py-2 pl-4 !bg-yellow-100">รวม {parent.name}</td>
                                  <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                  <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                  <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                  <td className="border border-gray-300 px-2 py-2 text-right !bg-yellow-100">
                                    {parent.children.reduce((sum, sec) =>
                                      sum + (sec as SectionItem).children.reduce((c, ch) => c + ch.children.reduce((g, gc) => g + gc.total, 0), 0), 0
                                    ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                  <td className="border border-gray-300 px-2 py-2 text-right !bg-yellow-100">
                                    {parent.children.reduce((sum, sec) =>
                                      sum + (sec as SectionItem).children.reduce((c, ch) => c + ch.children.reduce((g, gc) => g + gc.laborTotal, 0), 0), 0
                                    ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-2 text-right !bg-yellow-100">
                                    {parent.children.reduce((sum, sec) =>
                                      sum + (sec as SectionItem).children.reduce((c, ch) => c + ch.children.reduce((g, gc) => g + gc.sumAllTotal, 0), 0), 0
                                    ).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </td>
                                  {!isViewMode && (
                                    <td className="w-[16px] px-1 py-2 !bg-yellow-100"></td>
                                  )}
                                  <td className="border border-gray-300 px-2 py-2 !bg-yellow-100"></td>
                                </tr>
                              </>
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
                          <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-100"></td>
                        </tr>

                        {/* Requested Budget Row */}
                        <tr className="font-semibold !bg-orange-200">
                          <td colSpan={4} className="border border-gray-300 px-2 py-2 !bg-orange-200 text-gray-800">
                            งบประมาณที่ขออนุมัติ
                          </td>
                          <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200"></td>
                          <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200">
                            {calculateBudgetMaterialTotal().toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200"></td>
                          <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200">
                            {calculateBudgetLaborTotal().toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="border border-gray-300 px-2 py-2 text-right !bg-orange-200 font-bold text-gray-900">
                            {(calculateGrandTotal() - calculateOrderedGrandTotal()).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-200"></td>
                          <td className="border border-gray-300 px-2 py-2 text-right font-semibold !bg-orange-200"></td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ส่วนกำหนดงวดชำระ — ใช้ component ที่ reusable */}
            <PaymentInstallmentSection
              paymentTerms={paymentTerms}
              onChange={setPaymentTerms}
              mode={isViewMode ? 'view' : 'edit'}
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
                      onClick={loadDailyWorkData}
                      className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm"
                    >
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
                    <h5 className="text-md font-semibold mb-3">รูปภาพก่อนการปฏิบัติงาน</h5>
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
                  <div className="mt-6">
                    <h5 className="text-md font-semibold mb-3">รูปภาพหลังการปฏิบัติงาน</h5>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      {dailyWorkImagesAfter.map((image, index) => (
                        <div
                          key={index}
                          className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                          onClick={() => openLightbox(dailyWorkImages.length + index)}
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

              <div className="flex justify-end space-x-4 border-t pt-6">
                <Checkbox
                  checked={acceptTerms}
                  onChange={setAcceptTerms}
                  label="ส่งตรวจสอบ"
                />
                <button
                  type="submit"
                  disabled={isSubmitLoading || isCancelLoading || (acceptTerms && ((!startDate || !endDate) || (usePTGWorkers && ((!selectedOptions || selectedOptions.length === 0) || (!selectedHeadTechnicianOptions || selectedHeadTechnicianOptions.length === 0)))))}
                  className={`primary-root ml-4 flex items-center gap-2 rounded-lg px-6 py-2 text-sm font-medium text-white transition focus:ring-4 focus:ring-blue-300 focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed ${isSubmitLoading || (acceptTerms && ((!startDate || !endDate) || (usePTGWorkers && ((!selectedOptions || selectedOptions.length === 0) || (!selectedHeadTechnicianOptions || selectedHeadTechnicianOptions.length === 0)))))
                    ? 'opacity-50 cursor-not-allowed bg-gray-400 hover:bg-gray-400'
                    : 'hover:bg-blue-700'
                    }`}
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
                      {(repairRequestData?.serviceReqLog || ticketDetails?.reqLog || []).map((log) => (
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
              currentDate={activeCalendar === 'start' ? startDateObj : endDateObj}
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
    </div>
  );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect, minDate, currentDate }: { onSelect: (date: dayjs.Dayjs) => void; minDate?: dayjs.Dayjs, currentDate?: dayjs.Dayjs | null }) {
  const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(currentDate || dayjs());
  const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(currentDate || null);

  // Ensure Thai locale is applied
  dayjs.locale('th');

  useEffect(() => {
    if (currentDate) {
      setCurrentMonth(currentDate);
      setSelectedDate(currentDate);
    }
  }, [currentDate]);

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
