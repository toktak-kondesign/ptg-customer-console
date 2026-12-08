'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Radio from '@/components/form/input/Radio';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import { useAuth } from '@/context/auth/AuthContext';
import callApi, { API_BASE_URL } from '@/services/api';
import Select, { MultiValue } from 'react-select';
import Star from '@/components/ui/badges/StarDisplay';
import { showApiErrorAlert } from '@/utils/errorHandler';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import dayjs from 'dayjs';
import { Image } from 'antd';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import ShowImage from '@/app/(admin)/(maintenance-installation)/repair-service-waiting-approve/ShowImage';
import Datepicker from '@/components/form/Datepicker';
import DateThaiPicker from '@/components/form/input/DateThaiPicker';
import ContractorEvaluationPDF from '@/components/pdf/ContractorEvaluationPDF';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { RowData } from '@/components/ui/table/DataTableApi';
import PoRequestDetailCard from '@/app/(admin)/(maintenance-installation)/external-repair-approve/form/[id]/PoRequestDetailCard';
dayjs.extend(customParseFormat);

// ฟังก์ชันแปลงวันที่ไทยเป็น ISO format
const convertThaiDateToISO = (thaiDateString: string): string => {
  if (!thaiDateString) return '';

  // รูปแบบ "13/07/2568 15:27"
  const dateRegex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
  const match = thaiDateString.match(dateRegex);

  if (match) {
    const [, day, month, buddhistYear, hour, minute] = match;
    const gregorianYear = parseInt(buddhistYear, 10) - 543;
    const isoDate = `${gregorianYear}-${month}-${day}`;
    return isoDate;
  }

  return '';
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
  approve_status: number;
  send_back_date: string;
  send_back_by: number;
  send_back_reason: string;
  assessment_remark: string;
  assessment_star: string | number | null;
  serviceReqListData: ServiceReqListData[];
  ticket_no_assign: string;
  is_retroact: number;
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

// Interface สำหรับข้อมูลการประเมินจาก API
interface EvaluationChoice {
  choice_id: number;
  question_id: number;
  choice_name: string;
  score: number;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
}

interface EvaluationQuestion {
  question_id: number;
  question_name: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  question_choice: EvaluationChoice[];
}

interface EvaluationResponse {
  total: number;
  perPage: any;
  page: any;
  data: EvaluationQuestion[];
}

interface EvaluationAnswerItem {
  question_id: number;
  question_name: string;
  choice_id: number;
  choice_name: string;
  score: number;
  max_score?: number;
}

interface EvaluationAnswerResponse {
  data: EvaluationAnswerItem[];
  total_score?: number;
  grade?: string;
}

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const searchParams = useSearchParams();
  const isEditMode = id !== 'new';
  const isViewMode = searchParams?.get('mode') === 'view';
  const isCloseMode = searchParams?.get('mode') === 'close';
  const { user } = useAuth();
  const [assignList, setAssignList] = useState<any>({});
  const assignNoFromQuery = searchParams?.get('no');
  const poTempFromQuery = searchParams?.get('po_temp');
  const poNumberTemp =
    poTempFromQuery ||
    assignList?.poNumber_temp ||
    assignList?.po_number_temp ||
    assignList?.poNumberTemp ||
    assignList?.po_temp ||
    assignList?.poNumber ||
    '';
  const isViewModeType =
    searchParams?.get('type') === 'external' ||
    (Array.isArray(assignList?.supplier_list) && assignList?.supplier_list.length > 0) ||
    Boolean(assignList?.supplier_id) ||
    assignList?.is_external_repair == 1 ||
    !searchParams?.get('type') ||
    true;

  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [mainData, setMainData] = useState<ServiceReqData>();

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

  // State สำหรับรายการพักใบงาน
  const [suspensionList, setSuspensionList] = useState<
    Array<{
      date: string;
      endDate: string;
      time_range: string;
      duration: string;
      solution_detail: string;
      status: string;
      remark: string;
    }>
  >([]);

  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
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
  const [status, setStatus] = useState<string>('4');

  const MAX_ASSIGNABLE_DATE = dayjs().add(365, 'day').format('YYYY-MM-DD'); // เลือกได้ล่วงหน้า 1 ปี

  // State สำหรับข้อมูลการประเมินจาก API
  const [evaluationData, setEvaluationData] = useState<EvaluationQuestion[]>([]);
  const [evaluationScores, setEvaluationScores] = useState<Record<number, number>>({});
  const [evaluationCompleted, setEvaluationCompleted] = useState<Record<number, boolean>>({});
  const [totalScore, setTotalScore] = useState(0);
  const [grade, setGrade] = useState('');
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [isEvalLoading, setIsEvalLoading] = useState(false);
  const [evalAnswers, setEvalAnswers] = useState<EvaluationAnswerItem[]>([]);
  const [evalTotalScore, setEvalTotalScore] = useState<number | null>(null);
  const [evalGrade, setEvalGrade] = useState<string | null>(null);
  const [selectedChoiceByQ, setSelectedChoiceByQ] = useState<
    Record<number, { choiceId: number; score: number }>
  >({});
  const [typeOption, setTypeOption] = useState<string>('');
  const [typeOptions, setTypeOptions] = useState<{ value: string; label: string }[]>([]);


  const [finishDate, setFinishDate] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false); // State สำหรับการสร้าง PDF

  // เก็บสถานะก่อนหน้าเพื่อตรวจสอบการเปลี่ยนแปลง
  const [previousStatus, setPreviousStatus] = useState<string>('8');
  const [finishHour, setFinishHour] = useState<string>('');
  const [finishMinute, setFinishMinute] = useState<string>('');
  const [finishError, setFinishError] = useState<string>('');
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [dataPrint, setDataPrint] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  // ฟังก์ชันรีเซ็ตข้อมูลประเมิน
  const resetEvaluation = () => {
    const initialScores: Record<number, number> = {};
    const initialCompleted: Record<number, boolean> = {};

    evaluationData.forEach((question) => {
      initialScores[question.question_id] = 0;
      initialCompleted[question.question_id] = false;
    });

    setEvaluationScores(initialScores);
    setEvaluationCompleted(initialCompleted);
    setTotalScore(0);
    setGrade('');
  };

  // ฟังก์ชันแปลง approve_status เป็นข้อความภาษาไทย
  const getApproveStatusText = (approveStatus: number | undefined): string => {
    switch (approveStatus) {
      case 1:
        return 'รออนุมัติ';
      case 2:
        return 'อนุมัติ';
      case 3:
        return 'ไม่อนุมัติ';
      default:
        return '-';
    }
  };

  // ฟังก์ชันคำนวณคะแนนรวมและเกรด
  const calculateTotalScore = (scores: Record<number, number>) => {
    const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
    setTotalScore(total);

    // คำนวณเกรดตามระบบการจัดกลุ่มผู้รับเหมา
    let calculatedGrade = '';
    if (total === 100) calculatedGrade = 'A';
    else if (total === 75) calculatedGrade = 'B';
    else if (total === 50) calculatedGrade = 'C';
    else if (total < 50) calculatedGrade = 'D';
    else {
      // กรณีคะแนนไม่ตรงกับเกณฑ์ที่กำหนด ให้คำนวณตามช่วงคะแนน
      if (total >= 90) calculatedGrade = 'A';
      else if (total >= 75) calculatedGrade = 'B';
      else if (total >= 50) calculatedGrade = 'C';
      else calculatedGrade = 'D';
    }

    setGrade(calculatedGrade);
  };

  // ฟังก์ชันจัดการการเปลี่ยนแปลงคะแนน
  const handleScoreChange = (questionId: number, score: number) => {
    const newScores = { ...evaluationScores, [questionId]: score };
    const newCompleted = { ...evaluationCompleted, [questionId]: true };
    setEvaluationScores(newScores);
    setEvaluationCompleted(newCompleted);
    calculateTotalScore(newScores);
  };

  // ฟังก์ชันตรวจสอบว่าการประเมินครบถ้วนหรือไม่
  const isEvaluationComplete = () => {
    // ตรวจสอบว่ามีการเลือกตัวเลือกแล้วทุกหัวข้อ
    return Object.values(evaluationCompleted).every((completed) => completed === true);
  };

  // ฟังก์ชันดึงข้อมูลการประเมินจาก API
  const fetchEvaluationData = async () => {
    try {
      const response = await callApi<EvaluationResponse>(
        `${API_BASE_URL}/v1/evaluation/list`,
        'GET',
      );

      if (response?.data) {
        setEvaluationData(response.data);

        // ตั้งค่าเริ่มต้นสำหรับคะแนนและสถานะการประเมิน
        const initialScores: Record<number, number> = {};
        const initialCompleted: Record<number, boolean> = {};

        response.data.forEach((question) => {
          initialScores[question.question_id] = 0;
          initialCompleted[question.question_id] = false;
        });

        setEvaluationScores(initialScores);
        setEvaluationCompleted(initialCompleted);
      }
    } catch (error) {
      console.error('Error fetching evaluation data:', error);
    }
  };

  const statusOptions = [
    { value: '4', label: 'ดำเนินการเสร็จแล้ว' },
    { value: '8', label: 'ส่งซ่อมภายนอก' },
  ];
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [responsibleOptions, setResponsibleOptions] = useState<UnderTakerOption[]>([]);
  useEffect(() => {
    if (assignList?.supplier_list && Array.isArray(assignList.supplier_list) && assignList.supplier_list.length > 0) {
      const options = assignList.supplier_list.map((supplier: any) => ({
        value: supplier.supplier_id,
        label: `[${supplier?.supplier_code || '—'}] ${supplier?.supplier_name?.trim() || ''}`,
        running_no: supplier.running_no,
      }));
      setResponsibleOptions(options);
      setSelectedOptions(options);
    } else if (assignList?.staff_list && Array.isArray(assignList.staff_list) && assignList.staff_list.length > 0) {
      const options = assignList.staff_list.map((staff: any) => ({
        value: staff.user_id,
        label: `${staff.firstName_th} ${staff.lastName_th}`,
        running_no: staff.running_no,
      }));
      setResponsibleOptions(options);
      setSelectedOptions(options); // ตั้งค่าที่เลือกเริ่มต้น
    }
  }, [assignList]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(dayjs());
    }, 60000); // อัปเดตทุก 1 นาที

    return () => clearInterval(interval);
  }, []);

  // ตั้งค่าเริ่มต้นของวันที่ดำเนินการเสร็จเป็นวันปัจจุบัน
  useEffect(() => {
    if (!finishDate) {
      // ถ้ามีข้อมูลจาก assignList ให้ใช้ข้อมูลนั้น ถ้าไม่มีให้ใช้วันปัจจุบัน
      if (assignList?.finish_date) {
        const dateObj = dayjs(assignList.finish_date);
        if (dateObj.isValid()) {
          setFinishDate(dateObj.format('YYYY-MM-DD'));
        } else {
          setFinishDate(assignList.finish_date);
        }
      } else {
        const today = dayjs().format('YYYY-MM-DD');
        setFinishDate(today);
      }
    }
  }, [finishDate, assignList?.finish_date]);

  useEffect(() => {
    if (!finishHour && !finishMinute) {
      const d = dayjs(assignList?.finish_date);
      if (assignList?.finish_date && d.isValid() && assignList.finish_date.match(/\d{2}:\d{2}/)) {
        setFinishHour(d.format('HH'));
        setFinishMinute(d.format('mm'));
      } else {
        const now = dayjs();
        setFinishHour(now.format('HH'));
        setFinishMinute(now.format('mm'));
      }
    }
  }, [assignList?.finish_date, finishHour, finishMinute]);

  // ติดตามการเปลี่ยนแปลงสถานะและรีเซ็ตข้อมูลประเมิน
  useEffect(() => {
    // ถ้าเปลี่ยนจากสถานะ 4 ไปเป็นสถานะอื่น ให้รีเซ็ตข้อมูลประเมิน
    if (previousStatus === '4' && status !== '4') {
      resetEvaluation();
    }
    setPreviousStatus(status);
  }, [status, previousStatus]);

  const parseAssignedDateTime = (s?: string) => {
    if (!s) return null;

    // ตัวอย่างรูปแบบ: "30/07/2568 12:24" หรือ "30/07/2568"
    const re = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/;
    const m = s.match(re);

    if (m) {
      const [, dd, MM, buddhistY, hh = '00', mm = '00'] = m;
      // แปลง พ.ศ. → ค.ศ.
      const yyyy = String(parseInt(buddhistY, 10) - 543);
      return dayjs(`${yyyy}-${MM}-${dd} ${hh}:${mm}`, 'YYYY-MM-DD HH:mm');
    }

    // fallback: ให้ dayjs แปลงเองถ้ารูปแบบไม่ตรง regex
    return dayjs(s);
  };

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

  // useEffect(() => {
  //   const now = new Date();
  //   const isoDate = now.toISOString().slice(0, 16);
  //   setCurrentDate(isoDate);
  //   setFormattedCurrentDate(formatDateThai(now));
  //   setFormattedRequestDate(formatDateThai(now));

  //   setEmployeeInfo({
  //     name: 'John Doe',
  //     employeeId: '12345',
  //     position: 'Manager',
  //     department: 'IT',
  //     section: 'Development',
  //     division: 'Software',
  //     departmentGroup: '',
  //     company: 'บริษัท ผาทองทุ่งสง จำกัด',
  //   });

  //   // setProblemDetails([
  //   //   {
  //   //     id: 1,
  //   //     equipment: {
  //   //       registrationNumber: 'กฉ 4488 นศ',
  //   //       engineNumber: 'C7-11',
  //   //       equipmentType: 'เก๋ง',
  //   //       phoneNumber: '081-123-4567',
  //   //       brand: 'Toyota',
  //   //       model: 'Camry',
  //   //       employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
  //   //       name: 'พขร.วิมล ไชยศร',
  //   //     },
  //   //     description: '',
  //   //     additionalDetails: 'เปลี่ยนถ่ายน้ำมันเครื่อง',
  //   //     attachments: ['เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค2.pdf'],
  //   //   },
  //   // ]);
  // }, []);

  // const [problemDetails, setProblemDetails] = useState<Problem[]>([
  //   {
  //     id: 1,
  //     equipment: {
  //       registrationNumber: 'กก-81 สุรินทร์',
  //       engineNumber: 'ENG-8888',
  //       equipmentType: 'รถเก๋ง',
  //       phoneNumber: '081-123-4567',
  //       brand: 'Toyota',
  //       model: 'Camry',
  //       employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
  //       name: 'ประกาศิต ศรีมุกดา',
  //     },
  //     description: '',
  //     additionalDetails: 'เปลี่ยนถ่ายของเหลว',
  //     attachments: ['เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค1.pdf'],
  //   },
  // ]);

  const [selectedEquipment, setSelectedEquipment] = useState<string>('');
  const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
  // const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
  //   if (event.target.files) {
  //     setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
  //   }
  // };
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const file = fileList[0];

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'image/jpeg',
    ];

    const maxSizeMB = 25;

    if (!allowedTypes.includes(file.type)) {
      setFileError('ไฟล์ไม่รองรับ กรุณาเลือก .PDF .XLSX .DOCX .PNG .JPG');
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      setFileError(`ขนาดไฟล์ต้องไม่เกิน ${maxSizeMB}MB`);
      return;
    }

    if (attachedFiles.length > 0) {
      setFileError('สามารถแนบได้ครั้งละ 1 ไฟล์เท่านั้น กรุณาลบไฟล์ก่อนเพิ่มใหม่');
      return;
    }

    setFileError('');
    setAttachedFiles([file]);
    // setAttachedFiles((prev) => [...prev, file]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
  };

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
      fetchSuspensionList(assignList.serviceReqAssign_id);
    }
    fetchData();
  }, [isEditMode, id, assignList?.serviceReqAssign_id]);

  // useEffect สำหรับดึงข้อมูลการประเมิน
  useEffect(() => {
    fetchEvaluationData();
  }, []);

  const fetchData = async () => {
    const res = await callApi<any>(
      // `${API_BASE_URL}/v1/repair-service-waiting-records/view/${id}`,
      // `${API_BASE_URL}/v1/repair-service-assign-records/list?serviceReq_id=${id}`,
      `${API_BASE_URL}/v1/repair-service-assign-records/list?ticket_no_assign=${assignNoFromQuery}`,
      'GET',
    );
    const list = res?.data ?? [];
    const matchedRow = assignNoFromQuery
      ? list.find((item: any) => item.ticket_no_assign === assignNoFromQuery)
      : null;
    const response = matchedRow || list[0];
    // const response = res?.data[0]
    if (response) {
      // setFormattedCurrentDate(formatDateThai(response?.create_date));
      // setFormattedRequestDate(formatDateThai(response?.assigned_date));
      setFormattedCurrentDate(response?.create_date);
      // setFormattedRequestDate(response?.serviceReq_date);
      const reqDateOnly = response?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);

      // Set service type if available
      if (response?.serviceType_id) {
        setTypeOption(response.serviceType_id.toString());
      }

      handleSelectResult(response?.ticket_no);
      setMainData(response);

      if (response?.create_by) {
        fetchUserData(response?.create_by);
      }
      // if (response?.company_id) {
      //   fetchCompanyData(response?.company_id);
      // }
      // if (response?.part_id) {
      //   fetchPartData(response?.part_id);
      // }
      if (response?.department_id) {
        fetchDepartmentData(response?.department_id);
      }
      // if (response?.serviceReq_id) {
      //   fetchServiceReqList(response?.serviceReq_id)
      // }
      // if (response?.serviceReqAssign_id) {
      //   fetchAssignList(response?.serviceReqAssign_id)
      // }
      setAssignList(response ?? {});
      // setData(response);
    }
  };

  const handlePrint = (ticketNo: string | number) => {
    setSelectedRecord(mainData);
    setIsOpenPrint(true);
    console.log('HANDLE PRINT CLICKED :::', ticketNo);
  };

  const fetchDataForPrint = useCallback(async () => {
    try {
      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?is_supplier=1&page=1&perPage=1000`
      );

      const enrichedData = response.data.map((item, idx) => {
        const start = dayjs(item.start_date);
        const end = dayjs(item.end_date);
        const diff = end.diff(start, 'minute');

        let repairDuration = '';
        if (diff > 0) {
          const d = Math.floor(diff / 1440);
          const h = Math.floor((diff % 1440) / 60);
          const m = diff % 60;
          repairDuration = `${d > 0 ? d + ' วัน ' : ''}${h} ชม. ${m} นาที`;
        }

        return {
          ...item,
          id: idx + 1,
          create_date: item.create_date,
          service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
          detail: item.detail || '',
          solution_detail: (() => {
            const resultText = item.solution_detail ?? '';
            const cost = item.expenses ?? "";
            if (cost && !isNaN(Number(cost))) {
              const formattedCost = Number(cost).toLocaleString();
              return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
            }
            return resultText;
          })(),
          assigned_date: item.assigned_date || '',
          estimate_date: item.estimate_date || '',
          service_progress: Number(item.service_progress ?? 0),
        };
      });

      setDataPrint(enrichedData);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูลสำหรับพิมพ์', error);
    }
  }, []);

  useEffect(() => {
    fetchDataForPrint();
  }, [fetchDataForPrint]);

  useEffect(() => {
    if (isEditMode && assignList) {
      // หน้าปิดงานส่งซ่อมภายนอก ให้กำหนดสถานะเป็น '4' (ดำเนินการเสร็จแล้ว)
      setStatus('4');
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

  const fetchServiceReqList = async (serviceReq_id: string) => {
    try {
      const responseData = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-waiting-records/servicereq-list?perPage=10&page=1&serviceReq_id=${serviceReq_id}`,
        'GET',
      );

      setServiceReqList(Array.isArray(responseData?.data) ? responseData?.data : []);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // const fetchAssignList = async (serviceReq_id: string) => {
  //   console.log(serviceReq_id)
  //   try {
  //     const response = await callApi<any>(
  //       `${API_BASE_URL}/v1/repair-service-assign-records/find=${serviceReq_id}`,
  //       'GET'
  //     );
  //     if (response?.data) {
  //       setAssignList(response.data);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching assign list:', error);
  //   }
  // };
  // console.log(assignList)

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

  const handleExpenseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // ตรวจสอบว่าเป็นตัวเลขทศนิยมเท่านั้น
    if (/^\d*\.?\d{0,2}$/.test(value)) {
      // ลบ 0 ตัวหน้า ถ้าไม่ได้ตามด้วยจุด
      if (/^0\d+/.test(value)) {
        value = value.replace(/^0+/, ''); // ลบ 0 ตัวหน้า
      }

      // แต่ถ้าเป็น 0 ตามด้วย ., ให้คงไว้
      if (value.startsWith('.')) {
        value = '0' + value; // ป้องกัน .5 กลายเป็น invalid
      }

      setExpense(value);
    }
  };

  const handleFinishDateChange = (date: string) => {
    setFinishDate(date);
  };

  const fetchWorkNotes = async () => {
    if (!assignList?.serviceReqAssign_id) return;

    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/assign-task/list?page=1&perPage=10&serviceReq_assign=${assignList.serviceReqAssign_id}`,
        'GET',
      );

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

  const fetchSuspensionList = async (serviceReqAssignId: string) => {
    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/suspend-list?serviceReqAssign_id=${serviceReqAssignId}`,
        'GET'
      );

      const suspensionData = res?.data ?? [];
      const formattedSuspensionData = suspensionData.map((item: any) => {
        // แปลงวันที่เริ่มต้น
        const startDate = dayjs(item.suspend_StartDate);
        const startDateBuddhist = startDate.isValid()
          ? startDate.add(543, 'year').format('DD/MM/YYYY')
          : '';

        // แปลงวันที่สิ้นสุด (ถ้ามี)
        const endDate = item.suspend_EndDate ? dayjs(item.suspend_EndDate) : null;
        const endDateBuddhist = endDate && endDate.isValid()
          ? endDate.add(543, 'year').format('DD/MM/YYYY')
          : '';

        // คำนวณเวลา
        const startTime = startDate.format('HH:mm');
        const endTime = endDate ? endDate.format('HH:mm') : '';
        const timeRange = endTime ? `${startTime}-${endTime}` : `${startTime}-`;

        // คำนวณระยะเวลา
        let duration = '';
        if (endDate && endDate.isValid()) {
          const diffMinutes = endDate.diff(startDate, 'minute');
          const hours = Math.floor(diffMinutes / 60);
          const minutes = diffMinutes % 60;
          duration = `${hours} ชั่วโมง ${minutes} นาที`;
        }

        return {
          date: startDateBuddhist,
          endDate: endDateBuddhist,
          time_range: timeRange,
          duration,
          solution_detail: item.suspend_remark || '',
          status: getApproveStatusText(item.approve_status),
          remark: item.suspend_remark_id === 1 ? 'เบิกอะไหล่' : item.suspend_remark_id === 2 ? 'อื่นๆ' : 'พักงาน',
        };
      });

      setSuspensionList(formattedSuspensionData);
    } catch (error) {
      console.error('Error fetching suspension list:', error);
      setSuspensionList([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const hasRequired = isEditMode
      ? operationalDetails.trim() !== '' && status && finishDate && typeOption && typeOption !== '' // *edit*  
      : diagnosis.trim() !== '' &&
      repairOrder.trim() !== '' &&
      operationalDetails.trim() !== '' &&
      status &&
      finishDate &&
      typeOption &&
      typeOption !== '';

    if (!hasRequired) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
      });
      return;
    }

    // ตรวจสอบการประเมินถ้าสถานะเป็น 'ดำเนินการเสร็จแล้ว'
    if (status === '4' && !isEvaluationComplete()) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณาประเมินคุณภาพงานให้ครบถ้วนทุกหัวข้อ',
      });
      return;
    }

    try {
      const formData = new FormData();
      const safeHH = String(Math.min(23, Math.max(0, Number(finishHour || '0')))).padStart(2, '0');
      const safeMM = String(Math.min(59, Math.max(0, Number(finishMinute || '0')))).padStart(
        2,
        '0',
      );
      const finishDateTime = finishDate ? `${finishDate} ${safeHH}:${safeMM}` : '';

      if (isEditMode) {
        // Edit: ส่งเฉพาะฟิลด์ที่แก้จริง ๆ
        formData.append('serviceReqAssign_id', assignList?.serviceReqAssign_id);
        if (operationalDetails.trim() !== '') {
          formData.append('solution_detail', operationalDetails);
        }
        formData.append('status_id', status); // 8 หรือ 4
        formData.append('expenses', expense || '0');
        formData.append('serviceType_id', typeOption);
        if (finishDateTime) {
          formData.append('finish_date', finishDateTime);
        }
        if (status === '4' && isEvaluationComplete()) {
          formData.append('evaluation_grade', grade);
          formData.append('evaluation_score', totalScore.toString());
        }
      } else {
        // Create: ส่งครบ
        formData.append('diagnosis', diagnosis);
        formData.append('repairOrder', repairOrder);
        formData.append('solution_detail', operationalDetails);
        formData.append('status_id', status);
        formData.append('expenses', expense || '0');
        formData.append('serviceType_id', typeOption);
        if (finishDateTime) {
          formData.append('finish_date', finishDateTime);
        }
        if (status === '4' && isEvaluationComplete()) {
          formData.append('evaluation_grade', grade);
          formData.append('evaluation_score', totalScore.toString());
        }
      }

      attachedFiles.forEach((file) => formData.append('Image', file));

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/supplier-approve`,
        'POST',
        formData,
      );

      if (response?.status === true) {
        if (status === '4' && isEvaluationComplete()) {
          const evaluationPayload = Object.entries(evaluationScores).map(([questionId, score]) => {
            const qId = Number(questionId);
            const selectedChoice = evaluationData
              .find((q) => q.question_id === qId)
              ?.question_choice.find((c) => c.score === score);

            return {
              serviceReqAssign_id: assignList?.serviceReqAssign_id,
              question_id: qId,
              choice_id: selectedChoice?.choice_id ?? null,
              score,
            };
          });

          try {
            await callApi<any>(`${API_BASE_URL}/v1/evaluation/answer`, 'POST', {
              data: evaluationPayload,
            });
          } catch (evalError) {
            console.error('Error submitting evaluation:', evalError);
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาดในการส่งผลการประเมิน',
              text: 'ไม่สามารถส่งข้อมูลการประเมินได้',
            });
            return;
          }
        }

        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: `${isEditMode && isViewModeType
            ? 'บันทึกปิดงานซ่อมภายนอกเรียบร้อยแล้ว'
            : 'บันทึกข้อมูลเรียบร้อยแล้ว'
            }`,
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          if (id) {
            fetchServiceReqList(id);
          }
          setSelectedProblems([]);
          setDiagnosis('');
          setRepairOrder('');
          setOperationalDetails('');
          setFinishDate(dayjs().format('YYYY-MM-DD'));
          router.push('/external-repair-list');
        });
      } else {
        throw new Error('บันทึกไม่สำเร็จ');
      }
    } catch (error) {
      console.error('Submit Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกข้อมูลได้',
      });
    }
  };
  // Handle cancel
  const handleCancel = () => {
    router.push('/external-repair-list');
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

  const openEvaluationModal = async () => {
    if (!assignList?.serviceReqAssign_id) return;

    setIsEvalModalOpen(true);
    setIsEvalLoading(true);

    try {
      // 1) โหลดรายการคำถามก่อน
      let questions = evaluationData;
      if (!questions || questions.length === 0) {
        const listRes = await callApi<EvaluationResponse>(
          `${API_BASE_URL}/v1/evaluation/list`,
          'GET',
        );
        questions = listRes?.data ?? [];
        setEvaluationData(questions);
      }

      // 2) โหลดคำตอบ (ถ้าของจริงเป็น /answer/list ให้แก้ path ตามนั้น)
      const ansRes = await callApi<any>(
        `${API_BASE_URL}/v1/evaluation/answer-form?serviceReqAssign_id=${assignList.serviceReqAssign_id}`,
        'GET',
      );

      // รองรับหลายรูปแบบ response
      const rawRows: any[] = Array.isArray(ansRes?.data)
        ? ansRes.data
        : Array.isArray(ansRes)
          ? ansRes
          : Array.isArray(ansRes?.rows)
            ? ansRes.rows
            : [];

      // 3) map คำตอบเป็น question_id -> { choice_id, score }
      const answersByQ = new Map<number, { choice_id: number; score: number }>();

      rawRows.forEach((r) => {
        const qid = Number(r.question_id ?? r.questionId);
        const cid = Number(r.choice_id ?? r.choiceId ?? r.evaluation_choice_id);
        const score = Number(r.score ?? r.choice_score ?? 0);
        if (qid) answersByQ.set(qid, { choice_id: cid, score });
      });

      // 4) merge: เดินทุกคำถาม แล้วเติมตัวเลือกที่ "ถูกเลือก" (ถ้าไม่มีคำตอบ ให้ใส่ -)
      const merged = questions.map((q): EvaluationAnswerItem => {
        const ans = answersByQ.get(q.question_id);
        if (!ans) {
          return {
            question_id: q.question_id,
            question_name: q.question_name,
            choice_id: 0,
            choice_name: '-',
            score: 0,
          };
        }
        // หา choice ที่ตรง (เทียบ choice_id ก่อน, ไม่ได้ค่อยเทียบ score)
        const matched =
          q.question_choice.find((c) => c.choice_id === ans.choice_id) ||
          q.question_choice.find((c) => c.score === ans.score);

        return {
          question_id: q.question_id,
          question_name: q.question_name,
          choice_id: matched?.choice_id ?? ans.choice_id ?? 0,
          choice_name: matched?.choice_name ?? '-',
          score: Number.isFinite(ans.score) ? ans.score : 0,
        };
      });
      const obj = Object.fromEntries(
        Array.from(answersByQ.entries()).map(([qid, v]) => [
          qid,
          { choiceId: v.choice_id, score: v.score },
        ]),
      );
      setSelectedChoiceByQ(obj);
      setEvalAnswers(merged);

      // 5) รวมคะแนน/เกรด (ถ้า API ไม่ส่งมาให้คำนวณเอง)
      const total =
        typeof ansRes?.total_score === 'number'
          ? ansRes.total_score
          : typeof ansRes?.data?.total_score === 'number'
            ? ansRes.data.total_score
            : merged.reduce((s, r) => s + (Number.isFinite(r.score) ? r.score : 0), 0);

      const grd = (ansRes?.grade ?? ansRes?.data?.grade ?? assignList?.evaluation_grade ?? null) as
        | string
        | null;

      setEvalTotalScore(total);
      setEvalGrade(grd);
    } catch (e) {
      console.error('[openEvaluationModal] error:', e);
      // fallback: อย่างน้อยให้เห็นหัวข้อทั้งหมด แม้ไม่มีคำตอบ
      const fallback = (evaluationData || []).map((q) => ({
        question_id: q.question_id,
        question_name: q.question_name,
        choice_id: 0,
        choice_name: '-',
        score: 0,
      }));
      setEvalAnswers(fallback);
      setEvalTotalScore(assignList?.evaluation_score ?? null);
      setEvalGrade(assignList?.evaluation_grade ?? null);
    } finally {
      setIsEvalLoading(false);
    }
  };

  const closeEvaluationModal = () => {
    setIsEvalModalOpen(false);
  };

  const canSave = isEditMode
    ? operationalDetails.trim() !== '' &&
    status &&
    finishDate &&
    typeOption &&
    typeOption !== '' &&
    (status !== '4' || isEvaluationComplete()) // ถ้าสถานะเป็น '4' ต้องประเมินครบถ้วน
    : diagnosis.trim() !== '' &&
    repairOrder.trim() !== '' &&
    operationalDetails.trim() !== '' &&
    status &&
    finishDate &&
    typeOption &&
    typeOption !== '' &&
    (status !== '4' || isEvaluationComplete()) &&
    !finishError;

  useEffect(() => {
    if (isEvalModalOpen) {
      // กัน scroll ด้านหลัง
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      // กันปิดด้วยปุ่ม Escape
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      document.addEventListener('keydown', onKeyDown);

      return () => {
        document.body.style.overflow = prev;
        document.removeEventListener('keydown', onKeyDown);
      };
    }
  }, [isEvalModalOpen]);

  useEffect(() => {
    const safeHH = String(Math.min(23, Math.max(0, Number(finishHour || '0')))).padStart(2, '0');
    const safeMM = String(Math.min(59, Math.max(0, Number(finishMinute || '0')))).padStart(2, '0');

    const startDT = parseAssignedDateTime(assignList?.assigned_date);
    const finishDT = dayjs(`${finishDate || ''} ${safeHH}:${safeMM}`, 'YYYY-MM-DD HH:mm', true);

    // รีเซ็ตก่อน
    setFinishError('');

    // ยังกรอกไม่ครบ ไม่ต้องฟ้อง
    if (!finishDate || !finishHour || !finishMinute) return;

    // รูปแบบไม่ถูกต้อง
    if (!finishDT.isValid()) {
      setFinishError('รูปแบบวัน/เวลาไม่ถูกต้อง');
      return;
    }

    // ถ้ามีวันเริ่มงาน และเป็นวันเดียวกัน ต้องมากกว่าเวลาเริ่ม
    if (startDT?.isValid()) {
      const sameDay = startDT.format('YYYY-MM-DD') === finishDT.format('YYYY-MM-DD');
      if (sameDay && !finishDT.isAfter(startDT)) {
        setFinishError('เมื่อเป็นวันเดียวกัน เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น');
        return;
      }

      // ป้องกันเลือก "ก่อนวันเริ่ม" (เผื่อ UI อนุญาต)
      if (finishDT.isBefore(startDT.startOf('day'))) {
        setFinishError('วันที่สิ้นสุดต้องไม่ก่อนวันเริ่มงาน');
        return;
      }
    }
  }, [finishDate, finishHour, finishMinute, assignList?.assigned_date]);

  const fetchServiceTypeOptions = async () => {
    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/servicetype/get-service-type-list?status=0`,
        'GET',
      );

      const options =
        res?.data?.map((item: any) => ({
          value: item.serviceTypeID.toString(),
          label: item.serviceType_name,
        })) ?? [];

      setTypeOptions(options);
    } catch (error) {
      console.error('Error fetching service type options:', error);
    }
  };

  useEffect(() => {
    fetchServiceTypeOptions();
  }, []);


  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle={
          (isViewMode || isCloseMode) && isViewModeType
            ? 'ปิดงานส่งซ่อมภายนอก'
            : 'รายการซ่อมส่งงานช่าง'
        }
        pageName={
          (isViewMode || isCloseMode) && isViewModeType
            ? ['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการส่งซ่อมภายนอก', 'ปิดงานส่งซ่อมภายนอก']
            : ['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการซ่อมส่งงานช่าง']
        }
        paths={['', '/external-repair-list']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="rounded-md border p-4 bg-[#cbf2ff]" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="mb-1 block text-sm font-medium"><span style={{ fontWeight: 'bold' }}>ใบแจ้งซ่อมเลขที่:</span> {mainData?.ticket_no_assign ? mainData?.ticket_no_assign : mainData?.ticket_no} {mainData?.is_retroact === 1 ? '[แจ้งซ่อมย้อนหลัง]' : ''}</label>
              <button
                type="button"
                onClick={() => handlePrint(mainData?.ticket_no_assign ? mainData?.ticket_no_assign : mainData?.ticket_no || '')}
                className="flex items-center rounded-lg border border-gray-300 bg-green-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-green-700"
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
                    d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z"
                  />
                </svg>
              </button>
            </div>
            {/* <div className="w-full max-w-2xl"> */}
            <div className="rounded-md border p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">วันที่แจ้งซ่อม :</label>
                  <input
                    type="text"
                    value={formattedCurrentDate}
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    วันที่ต้องการเข้ารับบริการ :
                  </label>
                  <input
                    type="text"
                    defaultValue={formattedRequestDate}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    disabled={isViewMode}
                    readOnly
                  />
                </div>
              </div>
            </div>

            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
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
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">รายการที่ขอรับบริการ</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mt-4">
                  <div className="overflow-x-auto">
                    {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
                    <table className="w-max min-w-full text-sm table-fixed">
                      <thead>
                        <tr>
                          <th className="border bg-gray-200 p-2 w-8">ลำดับ</th>
                          <th className="border bg-gray-200 p-2 max-w-[200px] w-[300px]">
                            เลขทะเบียนรถ/เลขเครื่องยนต์
                          </th>
                          <th className="border bg-gray-200 p-2 max-w-[500px] w-[500px]">
                            รายละเอียดของปัญหาที่แจ้งซ่อม
                          </th>
                          <th className="border bg-gray-200 p-2 ">เอกสาร</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignList?.serviceReq_assignList?.length > 0 ? (
                          assignList.serviceReq_assignList.map((problem: any, index: number) => (
                            <tr key={problem.serviceReq_assignList_id || `assign-${index}`}>
                              <td className="border p-2 text-center">{index + 1}</td>
                              <td className="border p-2">
                                <strong>ทะเบียน:</strong> {problem?.xVehicleID_c}
                                <br />
                                <strong>อุปกรณ์:</strong> {problem?.EquipDescription}
                                <br />
                                {problem?.latest_mileage !== null &&
                                  problem.latest_mileage !== '' &&
                                  problem.latest_mileage !== undefined &&
                                  problem.latest_mileage !== 0 &&
                                  problem.latest_mileage !== '0' && (
                                    <>
                                      <strong>เลขไมล์ก่อนหน้า:</strong> {problem.latest_mileage}
                                      <br />
                                    </>
                                  )}
                                {problem?.actual_mileage !== null &&
                                  problem.actual_mileage !== '' &&
                                  problem.actual_mileage !== undefined &&
                                  problem.actual_mileage !== 0 &&
                                  problem.actual_mileage !== '0' && (
                                    <>
                                      <strong>เลขไมล์ปัจจุบัน:</strong> {problem.actual_mileage}
                                      <br />
                                    </>
                                  )}
                                {problem?.working_hours !== null &&
                                  problem.working_hours !== '' &&
                                  problem.working_hours !== undefined &&
                                  problem.working_hours !== 0 &&
                                  problem.working_hours !== '0' && (
                                    <>
                                      <strong>ชั่วโมงการทำงาน:</strong> {problem.working_hours}
                                      <br />
                                    </>
                                  )}
                                <strong>ผู้รับผิดชอบ:</strong> {problem?.empName ?? '-'}
                                {/* {problem?.EquipEmpCode} */}
                              </td>
                              <td className="border p-2 align-top max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">
                                {Array.isArray(problem.repair_list) &&
                                  problem.repair_list.length > 0 && (
                                    <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                      {problem.repair_list.map((item: any, idx: number) => (
                                        <li key={idx}>{item.repair_list_name}</li>
                                      ))}
                                    </ul>
                                  )}
                                <strong>รายละเอียดเพิ่มเติม:</strong>{' '}
                                {problem.problem_detail ?? '-'}
                              </td>
                              <td className="border border-gray-300 p-2 ">
                                {problem.FileData?.length > 0
                                  ? problem.FileData.map((att: any, idx: number) => (
                                    <a
                                      key={idx}
                                      href={att?.linkFile}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block text-blue-600 underline hover:text-blue-800 cursor-pointer"
                                    >
                                      {att.file_name}
                                    </a>
                                  ))
                                  : ''}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="border p-4 text-center text-gray-500">
                              ไม่พบข้อมูล
                            </td>
                          </tr>
                        )}
                      </tbody>
                      {/* <tbody>
                      {problemDetails.length > 0 &&
                        problemDetails.map((problem) => (
                          <tr key={problem.id}>
                            <td className="border p-2 text-center text-sm">{problem.id}</td>
                            <td className="border p-2 text-sm">
                              {problem.equipment?.registrationNumber}
                              <br />
                              {problem.equipment?.engineNumber} : {problem.equipment?.equipmentType}
                              <br />
                              {problem.equipment?.name}
                            </td>
                            <td className="border p-2 text-sm">{problem.additionalDetails}</td>
                            <td className="border p-2 text-sm">{problem.attachments}</td>
                          </tr>
                        ))}
                    </tbody> */}
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {Boolean(String(poNumberTemp).trim()) && (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">รายการสินค้าที่จัดซื้อ</h2>
                <PoRequestDetailCard poNumberTemp={poNumberTemp} />
              </div>
            )}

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
                        value={assignList?.diagnosis || ''}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        placeholder={assignList?.diagnosis ? assignList.diagnosis : 'ไม่พบข้อมูล'}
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
                        value={assignList?.carry_out_repairs || ''}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        placeholder={
                          assignList?.carry_out_repairs
                            ? assignList?.carry_out_repairs
                            : 'ไม่พบข้อมูล'
                        }
                        disabled
                        required
                      />
                      {/* <textarea
                      rows={4}
                      value={repairOrder}
                      onChange={(e) => setRepairOrder(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="กรอกรายละเอียด..."
                      required
                    /> */}
                      {/* <div className="min-h-28 bg-gray-50 px-3 py-2 text-gray-500 text-sm">sample data mockup (ไม่พบข้อมูล)</div> */}
                    </div>

                    <div className="mb-2 md:col-span-2">
                      <label className="mb-1 block text-sm font-medium">
                        ประเภทบริการ <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={typeOptions.find((o) => o.value === typeOption)}
                        options={typeOptions}
                        placeholder="ประเภทบริการ"
                        onChange={(option) => option && setTypeOption(option.value)}
                        classNamePrefix="select"
                      />
                    </div>

                    {/* รายละเอียดการดำเนินงาน */}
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
                        required
                      />
                    </div>

                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        วันที่เริ่ม <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={assignList?.assigned_date || ''}
                        readOnly
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      />
                    </div>
                    {/* <div id="finish-date-wrapper" className="mb-2 relative">
                    <label className="mb-1 block text-sm font-medium">
                      วันที่ดำเนินการเสร็จ <span className="text-red-500">*</span>
                    </label>

                    <DateThaiPicker
                      key={finishDate || 'empty-date'}
                      selectedDate={finishDate}
                      onDateChange={setFinishDate}
                      clearable={false}
                      isRequired
                      minDate={convertThaiDateToISO(assignList?.assigned_date) || ''}
                      maxDate={MAX_ASSIGNABLE_DATE}
                    />
                  </div> */}
                    {/* <div id="finish-date-wrapper" className="mb-2 relative">
                    <label className="mb-1 block text-sm font-medium">
                      วันที่ดำเนินการเสร็จ <span className="text-red-500">*</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <DateThaiPicker
                        key={finishDate || 'empty-date'}
                        selectedDate={finishDate}
                        onDateChange={(d: string) => {
                          setFinishDate(d);
                        }}
                        clearable={false}
                        isRequired
                        minDate={convertThaiDateToISO(assignList?.assigned_date) || ''}
                        maxDate={MAX_ASSIGNABLE_DATE}
                      />
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={finishHour}
                          onKeyDown={(e) => {
                            if (
                              ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                              (e.key.length === 1 && !/[0-9]/.test(e.key))
                            ) e.preventDefault();
                          }}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                            setFinishHour(raw);
                          }}
                          onBlur={() => {
                            const n = Math.min(23, Math.max(0, Number(finishHour || '0')));
                            setFinishHour(String(n).padStart(2, '0'));
                          }}
                          className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                          placeholder="HH"
                        />
                        <span>:</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={finishMinute}
                          onKeyDown={(e) => {
                            if (
                              ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                              (e.key.length === 1 && !/[0-9]/.test(e.key))
                            ) e.preventDefault();
                          }}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                            setFinishMinute(raw);
                          }}
                          onBlur={() => {
                            const n = Math.min(59, Math.max(0, Number(finishMinute || '0')));
                            setFinishMinute(String(n).padStart(2, '0'));
                          }}
                          className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                          placeholder="MM"
                        />
                        <span>น.</span>
                      </div>
                    </div>
                  </div> */}
                    <div id="finish-date-wrapper" className="mb-2 relative">
                      <label className="mb-1 block text-sm font-medium">
                        วันที่ดำเนินการเสร็จ <span className="text-red-500">*</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <div className="flex-shrink-0" style={{ width: '180px' }}>
                          <DateThaiPicker
                            key={finishDate || 'empty-date'}
                            selectedDate={finishDate}
                            onDateChange={(d: string) => {
                              setFinishDate(d);
                            }}
                            clearable={false}
                            isRequired
                            minDate={convertThaiDateToISO(assignList?.assigned_date) || ''}
                            maxDate={MAX_ASSIGNABLE_DATE}
                          />
                        </div>

                        {/* ช่องเวลา */}
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={2}
                            value={finishHour}
                            onKeyDown={(e) => {
                              if (
                                ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                                (e.key.length === 1 && !/[0-9]/.test(e.key))
                              )
                                e.preventDefault();
                            }}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                              setFinishHour(raw);
                            }}
                            onBlur={() => {
                              const n = Math.min(23, Math.max(0, Number(finishHour || '0')));
                              setFinishHour(String(n).padStart(2, '0'));
                            }}
                            className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                            placeholder="HH"
                          />
                          <span>:</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={2}
                            value={finishMinute}
                            onKeyDown={(e) => {
                              if (
                                ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                                (e.key.length === 1 && !/[0-9]/.test(e.key))
                              )
                                e.preventDefault();
                            }}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                              setFinishMinute(raw);
                            }}
                            onBlur={() => {
                              const n = Math.min(59, Math.max(0, Number(finishMinute || '0')));
                              setFinishMinute(String(n).padStart(2, '0'));
                            }}
                            className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                            placeholder="MM"
                          />
                          <span>น.</span>
                          <button
                            type="button"
                            className="ml-2 rounded bg-blue-500 hover:bg-blue-600 px-3 py-1 text-xs text-white"
                            onClick={() => {
                              const now = dayjs();
                              setFinishHour(now.format('HH'));
                              setFinishMinute(now.format('mm'));
                              setFinishDate(now.format('YYYY-MM-DD'));
                            }}
                            title="เลือกวันและเวลาปัจจุบัน"
                          >
                            ปัจจุบัน
                          </button>
                        </div>
                      </div>
                      {finishError && <p className="mt-1 text-xs text-red-500">{finishError}</p>}
                    </div>
                    {/* ค่าใช้จ่าย */}
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">ค่าใช้จ่าย (บาท):</label>
                      <input
                        type="text"
                        value={expense}
                        onChange={handleExpenseChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        placeholder="0"
                        inputMode="decimal"
                      />
                    </div>

                    {/* สถานะ */}
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        สถานะ <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={statusOptions.find((o) => o.value === status)}
                        options={statusOptions}
                        placeholder="สถานะ"
                        onChange={(option) => option && setStatus(option.value)} // เก็บ value (8 หรือ 4)
                        classNamePrefix="select"
                      />
                      {/* <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      required
                    >
                      <option value="ส่งซ่อมภายนอก">ส่งซ่อมภายนอก</option>
                    </select> */}
                    </div>
                  </div>
                </div>
                <div className="rounded-md border p-4">
                  <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
                  <div className="mt-4">
                    {/* <label className="block text-sm font-medium">เอกสารแนบ:</label> */}
                    <div className="flex items-center gap-2">
                      {/* <input
                      type="file"
                      onChange={handleFileUpload}
                      className="w-full rounded-md border p-2 text-sm"
                      placeholder="เลือกไฟล์"
                    /> */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFileUpload}
                        accept=".pdf,.xlsx,.docx,.png,.jpg"
                        disabled={attachedFiles.length > 0}
                        className="w-full rounded-md border p-2 text-sm"
                      />
                      {fileError && <p className="mt-1 text-xs text-red-500">{fileError}</p>}
                    </div>
                    <p className="mt-1 text-xs text-red-500">
                      ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG ขนาดไม่เกิน 25MB
                    </p>
                    <ul className="mt-5 space-y-2">
                      {attachedFiles.map((file, index) => (
                        <li key={index} className="flex items-center rounded-lg p-1">
                          <span className="truncate py-1 text-sm font-medium text-gray-700">
                            {index + 1}. {file.name}
                          </span>

                          <Tooltip content="ลบ">
                            <button
                              onClick={() => removeFile(index)}
                              className="ml-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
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
                        </li>
                      ))}
                    </ul>
                    {/* <ul className="mt-5">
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
                  </ul> */}
                  </div>
                </div>

                {status === '4' && (
                  <div className="rounded-md border p-4">
                    <h2 className="mb-4 text-lg font-semibold">แบบประเมินคุณภาพงาน</h2>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-gray-300">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                              หัวข้อประเมิน
                            </th>
                            <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                              หลักเกณฑ์การให้คะแนน
                            </th>
                            <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                              คะแนน
                            </th>
                            <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                              คะแนนที่ได้
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {evaluationData.map((question, questionIndex) => (
                            <React.Fragment key={question.question_id}>
                              {question.question_choice.map((choice, choiceIndex) => (
                                <tr key={choice.choice_id}>
                                  {choiceIndex === 0 && (
                                    <td
                                      className="border border-gray-300 px-3 py-2 text-xs font-medium align-top"
                                      rowSpan={question.question_choice.length}
                                    >
                                      {questionIndex + 1}. {question.question_name}
                                    </td>
                                  )}
                                  <td className="border border-gray-300 px-3 py-2 text-xs">
                                    <label className="flex items-center space-x-2">
                                      <input
                                        type="radio"
                                        name={`question_${question.question_id}`}
                                        value={choice.score.toString()}
                                        className="text-blue-600"
                                        onChange={(e) => {
                                          const score = parseInt(e.target.value);
                                          handleScoreChange(question.question_id, score);
                                        }}
                                      />
                                      <span>
                                        {choiceIndex + 1}) {choice.choice_name}
                                      </span>
                                    </label>
                                  </td>
                                  <td className="border border-gray-300 px-3 py-2 text-center text-xs align-middle">
                                    {choice.score}
                                  </td>
                                  {choiceIndex === 0 && (
                                    <td
                                      className="border border-gray-300 px-3 py-2 align-middle"
                                      rowSpan={question.question_choice.length}
                                    >
                                      <input
                                        type="number"
                                        className="w-full border-0 text-center text-xs focus:outline-none"
                                        min="0"
                                        max="20"
                                        placeholder="0"
                                        value={evaluationScores[question.question_id] || 0}
                                        readOnly
                                      />
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 flex justify-end space-x-8">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-medium">เกรด:</span>
                        <input
                          type="text"
                          className="w-20 border border-gray-300 px-2 py-1 text-center text-xs"
                          maxLength={2}
                          value={grade}
                          readOnly
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-medium">คะแนน:</span>
                        <input
                          type="number"
                          className="w-20 border border-gray-300 px-2 py-1 text-center text-xs"
                          min="0"
                          max="100"
                          value={totalScore}
                          readOnly
                        />
                      </div>
                    </div>
                    {status === '4' && !isEvaluationComplete() && (
                      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                        <p className="text-sm text-yellow-800">
                          <strong>หมายเหตุ:</strong>{' '}
                          กรุณาประเมินคุณภาพงานให้ครบถ้วนทุกหัวข้อก่อนบันทึกข้อมูล
                        </p>
                      </div>
                    )}
                  </div>
                )}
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
                            value={assignList?.diagnosis || ''}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            placeholder={
                              assignList?.diagnosis ? assignList.diagnosis : 'ไม่พบข้อมูล'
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
                            value={assignList?.carry_out_repairs || ''}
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
                            value={assignList?.diagnosis || ''}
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
                            value={assignList?.carry_out_repairs || ''}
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

            {isEvalModalOpen && (
              <div className="fixed inset-0 z-[9999] flex items-center justify-center">
                <div className="absolute inset-0 bg-black/40" />
                {/* Modal */}
                <div
                  role="dialog"
                  aria-modal="true"
                  className="relative z-[10000] w-[95%] max-w-4xl rounded-lg bg-white p-6 shadow-xl
                 max-h-screen overflow-y-auto"
                >
                  <div className="mb-4 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold">รายละเอียดแบบประเมินคุณภาพงาน</h3>
                      <p className="text-sm text-gray-500">
                        เกรด: <span className="font-medium">{evalGrade ?? '-'}</span>
                        &nbsp;|&nbsp; คะแนนรวม:{' '}
                        <span className="font-medium">{evalTotalScore ?? '-'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-300 text-sm">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="border border-gray-300 px-3 py-2 text-left text-xs font-medium">
                            หัวข้อประเมิน
                          </th>
                          <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                            หลักเกณฑ์การให้คะแนน
                          </th>
                          <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                            คะแนน
                          </th>
                          <th className="border border-gray-300 px-3 py-2 text-center text-xs font-medium">
                            คะแนนที่ได้
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {isEvalLoading ? (
                          <tr>
                            <td colSpan={4} className="border px-3 py-6 text-center text-gray-500">
                              กำลังโหลด...
                            </td>
                          </tr>
                        ) : evaluationData.length > 0 ? (
                          evaluationData.map((q, qIndex) => (
                            <React.Fragment key={q.question_id}>
                              {q.question_choice.map((c, cIndex) => {
                                const selected = selectedChoiceByQ[q.question_id];
                                const isChecked = selected?.choiceId === c.choice_id;
                                const gotScore = selected?.score ?? 0;

                                return (
                                  <tr key={c.choice_id}>
                                    {/* หัวข้อประเมิน เฉพาะบรรทัดแรกของคำถาม */}
                                    {cIndex === 0 && (
                                      <td
                                        className="border border-gray-300 px-3 py-2 text-xs font-medium align-top"
                                        rowSpan={q.question_choice.length}
                                      >
                                        {qIndex + 1}. {q.question_name}
                                      </td>
                                    )}

                                    {/* หลักเกณฑ์การให้คะแนน (radio แค่แสดงผล) */}
                                    <td className="border border-gray-300 px-3 py-2 text-xs">
                                      <label className="flex items-center space-x-2">
                                        <input
                                          type="radio"
                                          name={`q_${q.question_id}`}
                                          checked={!!isChecked}
                                          readOnly
                                          onClick={(e) => e.preventDefault()}
                                          onKeyDown={(e) => e.preventDefault()}
                                          tabIndex={-1}
                                          className="pointer-events-none"
                                          style={{
                                            accentColor: isChecked ? '#2563eb' : '#9ca3af',
                                            filter: isChecked
                                              ? 'none'
                                              : 'grayscale(100%) opacity(50%)',
                                          }}
                                        />
                                        <span>
                                          {cIndex + 1}) {c.choice_name}
                                        </span>
                                      </label>
                                    </td>

                                    {/* คะแนนของ choice */}
                                    <td className="border border-gray-300 px-3 py-2 text-center text-xs align-middle">
                                      {c.score}
                                    </td>

                                    {/* คะแนนที่ได้ (rowspan) */}
                                    {cIndex === 0 && (
                                      <td
                                        className="border border-gray-300 px-3 py-2 text-center text-xs align-middle"
                                        rowSpan={q.question_choice.length}
                                      >
                                        {gotScore}
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}
                            </React.Fragment>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="border px-3 py-6 text-center text-gray-500">
                              ไม่พบข้อมูลการประเมิน
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-4 flex justify-end gap-2">
                    <ContractorEvaluationPDF
                      serviceReqAssign_id={assignList?.serviceReqAssign_id}
                      ticket_no_assign={assignList?.ticket_no_assign}
                      onGeneratingChange={(isGenerating) => setIsGeneratingPdf(isGenerating)}
                    />
                    <button
                      type="button"
                      onClick={closeEvaluationModal}
                      disabled={isGeneratingPdf}
                      className="rounded-md bg-gray-600 px-3 py-2 text-sm font-medium text-white hover:bg-gray-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      ปิด
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {isViewMode && (
            <>
              {isViewModeType ? (
                <div className="mt-4">
                  <div className="w-full">
                    <table className="text-sm border-collapse">
                      <tbody>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50 w-56">วันที่เริ่ม</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.assigned_date ? `${assignList.assigned_date} น.` : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">วันที่คาดการณ์ว่าจะเสร็จ</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.estimate_date ? `${assignList.estimate_date} น.` : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">เวลาพัก (ชม.)</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.have_lunch ? (
                              <span className="text-red-600 font-medium">{assignList.have_lunch}</span>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">ระยะเวลาซ่อม</td>
                          <td className="border px-3 py-1.5">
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
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">สถานะ</td>
                          <td className="border px-3 py-1.5">{assignList?.status ? `${assignList.status}` : '-'}</td>
                        </tr>
                        {assignList?.reqClose_date && (
                          <tr>
                            <td className="border px-3 py-1.5 font-medium bg-gray-50">วัน/เวลา ขอปิดงาน</td>
                            <td className="border px-3 py-1.5">
                              {assignList?.reqClose_date ? `${assignList.reqClose_date} น.` : '-'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                    {assignList?.evaluation_grade && (
                      <div className="mt-2 flex items-center gap-2">
                        <span>
                          เกรด : {assignList?.evaluation_grade ?? '-'} &nbsp; คะแนน :{' '}
                          {assignList?.evaluation_score ?? '-'}
                        </span>
                        <button
                          type="button"
                          onClick={openEvaluationModal}
                          className="bg-gray-400  hover:bg-gray-500 text-white p-1 rounded-md transition-colors"
                          title="คลิกเพื่อดูรายละเอียดการประเมิน"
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
                              d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                            />
                          </svg>
                        </button>
                      </div>
                    )}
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
                    <table className="text-sm border-collapse">
                      <tbody>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50 w-56">วันที่เริ่ม</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.assigned_date ? `${assignList.assigned_date} น.` : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">วันที่คาดการณ์ว่าจะเสร็จ</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.estimate_date ? `${assignList.estimate_date} น.` : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">เวลาพัก (ชม.)</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.have_lunch ? (
                              <span className="text-red-600 font-medium">{assignList.have_lunch}</span>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">ระยะเวลาซ่อม</td>
                          <td className="border px-3 py-1.5">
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
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">สถานะ</td>
                          <td className="border px-3 py-1.5">{assignList?.status ? `${assignList.status}` : '-'}</td>
                        </tr>
                        {assignList?.reqClose_date && (
                          <tr>
                            <td className="border px-3 py-1.5 font-medium bg-gray-50">วัน/เวลา ขอปิดงาน</td>
                            <td className="border px-3 py-1.5">
                              {assignList?.reqClose_date ? `${assignList.reqClose_date} น.` : '-'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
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

              {/* รายการพักใบงาน */}
              {suspensionList.length > 0 && (
                <div className="mt-6 rounded-md border p-4">
                  <h3 className="mb-4 text-lg font-semibold">รายการพักใบงาน</h3>
                  <div className="w-full text-sm border rounded overflow-hidden">
                    {/* หัวตาราง */}
                    <div className="flex bg-gray-100 font-medium border-b">
                      <div className="w-40 flex-none p-2 border-r text-center">วันที่ - เวลาเริ่ม</div>
                      <div className="w-40 flex-none p-2 border-r text-center">วันที่ - เวลาสิ้นสุด</div>
                      <div className="w-30 flex-none p-2 border-r text-center">รวมเวลา</div>
                      <div className="flex-1 p-2 border-r text-center">รายละเอียด</div>
                      <div className="w-24 flex-none p-2 border-r text-center">สถานะ</div>
                      <div className="w-40 flex-none p-2 text-center">หมายเหตุ</div>
                    </div>

                    {/* แถวข้อมูล */}
                    {suspensionList.map((item, idx) => (
                      <div className="flex border-b last:border-b-0" key={idx}>
                        <div className="w-40 p-2 border-r text-center">
                          {item.date} {item.time_range.split('-')[0]}
                        </div>
                        <div className="w-40 p-2 border-r text-center">
                          {item.time_range.split('-')[1] ? `${item.endDate} ${item.time_range.split('-')[1]}` : ''}
                        </div>
                        <div className="w-30 p-2 border-r text-center">{item.duration}</div>
                        <div className="flex-1 p-2 border-r break-words whitespace-pre-line">
                          {item.solution_detail}
                        </div>
                        <div className="w-24 p-2 border-r text-center">
                          <span className={`px-2 py-1 rounded text-xs ${item.status === 'อนุมัติ'
                            ? 'bg-green-100 text-green-800'
                            : item.status === 'ไม่อนุมัติ'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                            }`}>
                            {item.status}
                          </span>
                        </div>
                        <div className="w-40 p-2 break-words whitespace-pre-line">
                          {item.remark}
                        </div>
                      </div>
                    ))}
                  </div>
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
              {/* <button
                type="submit"
                className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
              > */}
              <button
                type="submit"
                disabled={!canSave}
                className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition focus:ring-4 focus:outline-none
                  ${canSave
                    ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-300'
                    : 'bg-gray-400 cursor-not-allowed'
                  }
                `}
              >
                {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
              </button>

              {/* <button
                type="button"
                onClick={handleCancel}
                className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                ยกเลิก
              </button> */}
              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
              >
                ย้อนกลับ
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

      <PrintModal_V2
        isOpen={isOpenPrint}
        onClose={() => setIsOpenPrint(false)}
        data={{
          section1: {
            id: selectedRecord?.serviceReq_id,
            create_date: selectedRecord?.create_date
              ? selectedRecord.create_date.split(' ')[0]
              : '-',
            create_time: selectedRecord?.create_date
              ? selectedRecord.create_date.split(' ')[1] || '-'
              : '-',
            username: selectedRecord?.create_by_name || '-',
            user_code: selectedRecord?.empCode || '-',
            position: selectedRecord?.positions || '-',
            part_name: selectedRecord?.part_name || '-',
            department: selectedRecord?.department_name || '-',
            phone: selectedRecord?.user_phone || '-',
            ticket_no: selectedRecord?.ticket_no || '-',
            ticket_no_assign: selectedRecord?.ticket_no_assign || '-',
            assigned_date: selectedRecord?.assigned_date || '-',
            estimate_date: selectedRecord?.estimate_date || '-',
            status: selectedRecord?.status || '-',
            serviceReq_assignList: selectedRecord?.serviceReq_assignList || [],
            diagnosis: selectedRecord?.diagnosis || '-',
            carry_out_repairs: selectedRecord?.carry_out_repairs || '-',
            serviceReq_date: selectedRecord?.serviceReq_date || '-',
            staff_list: Array.isArray(selectedRecord?.staff_list)
              ? selectedRecord.staff_list.map((staff: any) => `${staff.firstName_th} ${staff.lastName_th}`)
              : [],
            logoUrl: user?.logo,
          },
          section2: dataPrint,
        }}
      />
    </div>
  );
}
