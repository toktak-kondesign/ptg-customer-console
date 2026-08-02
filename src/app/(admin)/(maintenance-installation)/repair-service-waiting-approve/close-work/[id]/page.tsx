'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import Select, { MultiValue } from 'react-select';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import Radio from '@/components/form/input/Radio';
import callApi, { API_BASE_URL } from '@/services/api';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import { showApiErrorAlert } from '@/utils/errorHandler';
import { calculateScoreNotisFinished, calculateScoreFromAssignDates } from '@/utils/scoreUtils';
import dayjs from 'dayjs';
import DateThaiPicker from '@/components/form/input/DateThaiPicker';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import ShowImage from '../../ShowImage';
import { Image } from "antd";
import { Modal } from '@/components/ui/modal';
import ImageUpload from './component/ImageUpload';
import { RowData } from '@/components/ui/table/DataTable';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { useAuth } from '@/context/auth/AuthContext';
dayjs.extend(buddhistEra);
dayjs.locale('th');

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
  image_name?: string;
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
  equipment: EquipmentData | null;
  description: string;
  additionalDetails: string;
  attachments: string[];
}

interface UnderTakerOption {
  value: string;
  label: string;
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
  const id = params?.id as string;
  const isEditMode = id !== 'new';
  const [checked, setChecked] = useState<number>(0);
  const searchParams = useSearchParams();
  const assignNoFromQuery = searchParams?.get('no');
  const { user } = useAuth();

  const [userData, setUserData] = useState<User>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(
    null
  );
  const [mainData, setMainData] = useState<ServiceReqData>();
  const [ticketNoAssign, setTicketNoAssign] = useState<string>('');
  const [ticketNo, setTicketNo] = useState<string>('');
  const [isRetroact, setIsRetroact] = useState<number>(0);
  const [workNotes, setWorkNotes] = useState<Array<{
    date: string;
    startHour: string;
    startMinute: string;
    endHour: string;
    endMinute: string;
    duration: string;
    detail: string;
    remark: string;
  }>>([]);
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

  // Modal states
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [imagesModal, setImagesModal] = useState<File[]>([]);
  const [noteDate, setNoteDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [modalStartHour, setModalStartHour] = useState('00');
  const [modalStartMinute, setModalStartMinute] = useState('00');
  const [modalEndHour, setModalEndHour] = useState('00');
  const [modalEndMinute, setModalEndMinute] = useState('00');
  const [workNote, setWorkNote] = useState('');
  const [noteRemark, setNoteRemark] = useState('');
  const [duration, setDuration] = useState('');
  const [durationError, setDurationError] = useState('');
  const [timeTouched, setTimeTouched] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });
  // const [assignList, setAssignList] = useState<any[]>([]);
  const [assignList, setAssignList] = useState<any>({});
  const [assignFirstList, setAssignFirstList] = useState<any>({});
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [repairOrder, setRepairOrder] = useState('');
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [responsibleOptions, setResponsibleOptions] = useState<UnderTakerOption[]>([]);
  const [reason, setReason] = useState('');

  const [startDate, setStartDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [startHour, setStartHour] = useState<string>('00');
  const [startMinute, setStartMinute] = useState<string>('00');
  const [typeOptions, setTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [dataPrint, setDataPrint] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  // const typeOptions = [
  //   { value: '1', label: 'การติดตั้ง' },
  //   { value: '2', label: 'ซ่อมแซม' },
  //   { value: '3', label: 'แก้ไข' },
  //   { value: '4', label: 'ตรวจสอบ' },
  //   { value: '5', label: 'บำรุงรักษา' },
  // ];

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

  const parseReqCloseDate = (raw: string) => {
    const m = raw.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/);
    if (!m) return null;

    const [, d, M, beYear, hh, mm] = m;
    const adYear = Number(beYear) - 543;

    return dayjs(`${adYear}-${M}-${d} ${hh}:${mm}`, 'YYYY-MM-DD HH:mm', true);
  };

  const parseThaiBuddhistOrIsoDateTime = (input?: string) => {
    if (!input) return dayjs('');
    // "DD/MM/BBBB HH:mm" หรือ "DD/MM/BBBB HH:mm:ss" (BBBB = พ.ศ.)
    const be = input.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (be) {
      const [, dd, MM, buddhistYear, hh, mm, ss] = be;
      const yyyy = String(parseInt(buddhistYear, 10) - 543);
      const formatted = `${dd}/${MM}/${yyyy} ${hh}:${mm}${ss ? `:${ss}` : ''}`;
      return dayjs(formatted, ss ? 'DD/MM/YYYY HH:mm:ss' : 'DD/MM/YYYY HH:mm', true);
    }
    // "YYYY-MM-DD HH:mm" หรือ "YYYY-MM-DD HH:mm:ss"
    const iso = input.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (iso) {
      return dayjs(input, input.length === 19 ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD HH:mm', true);
    }
    return dayjs(input);
  };

  // Calculate score using utility function
  const calculateScore = () => {
    const isFinished = Boolean(assignList?.finish_date) || checked === 4;
    // console.table()
    // console.log("calculateScore isFinished", isFinished, assignList.estimate_work_time);
    // const scoreString = calculateScoreFromAssignList({ ...assignList, finish_date: isFinished ? assignList?.finish_date : null });
    const scoreString = calculateScoreNotisFinished(assignList?.estimate_work_time);
    return scoreString ? parseInt(scoreString) : 0;
  };

  // Modal functions
  const openNoteModal = () => setIsNoteModalOpen(true);
  const closeNoteModal = () => {
    setIsNoteModalOpen(false);
    clearNoteModalState();
  };

  // ฟังก์ชันเคลียร์ค่าทั้งหมดใน modal
  function clearNoteModalState() {
    setModalStartHour('00');
    setModalStartMinute('00');
    setModalEndHour('00');
    setModalEndMinute('00');
    setWorkNote('');
    setNoteRemark('');
    setDuration('');
    setDurationError('');
    setTimeTouched(false);
  }

  // ฟังก์ชันคำนวณเวลารวม
  useEffect(() => {
    if (!timeTouched) {
      setDuration('');
      setDurationError('');
      return;
    }

    if (modalStartHour && modalStartMinute && modalEndHour && modalEndMinute) {
      const sh = parseInt(modalStartHour, 10);
      const sm = parseInt(modalStartMinute, 10);
      const eh = parseInt(modalEndHour, 10);
      const em = parseInt(modalEndMinute, 10);

      if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
        const start = sh * 60 + sm;
        const end = eh * 60 + em;

        const isSelectedToday = dayjs(noteDate).isSame(dayjs(), 'day');

        if (end <= start) {
          setDuration('');
          setDurationError('เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม');
        } else if (
          // เช็คเวลาปัจจุบันเฉพาะกรณีเลือก "วันนี้"
          // และ (ไม่ใช่ retroact หรือ retroact แต่เลือกเป็นวันนี้)
          isSelectedToday &&
          end > nowMinutes
        ) {
          setDuration('');
          setDurationError('เวลาสิ้นสุดต้องไม่เกินเวลาปัจจุบัน');
        } else {
          const diff = end - start;
          const h = Math.floor(diff / 60);
          const m = diff % 60;
          setDuration(`${h} ชั่วโมง ${m} นาที`);
          setDurationError('');
        }
      } else {
        setDuration('');
        setDurationError('');
      }
    } else {
      setDuration('');
      setDurationError('');
    }
  }, [
    modalStartHour,
    modalStartMinute,
    modalEndHour,
    modalEndMinute,
    timeTouched,
    noteDate,
    nowMinutes, // ให้ re-run เมื่อเวลาปัจจุบันเดิน
  ]);

  function isValidTime(h: string, m: string, isEnd = false) {
    if (h === '' || m === '') return false;
    const hh = parseInt(h, 10);
    const mm = parseInt(m, 10);
    if (isNaN(hh) || isNaN(mm)) return false;
    if (hh < 0 || hh > 23) return false;
    if (mm < 0 || mm > 59) return false;
    return true;
  }

  const handleImageChangeModal = (e: { target: { name: string; value: any; files?: any[] } }) => {
    if (e.target.files && e.target.files.length > 0) {
      setImagesModal((prev) => {
        const files = Array.isArray(e.target.value) ? e.target.value : [];
        const oldUrls = prev.filter((img) => typeof img === 'string');
        const oldFiles = prev.filter((img) => img instanceof File) as File[];
        const newFiles = files.filter(
          (file: File) => !oldFiles.some((f) => f.name === file.name && f.size === file.size),
        );
        return [...oldUrls, ...oldFiles, ...newFiles];
      });
    } else {
      setImagesModal(e.target.value);
    }
  };

  const handleRemoveImageModal = (index: number) => {
    setImagesModal((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveWorkNote = async () => {
    const workingDate = dayjs(noteDate).format('YYYY-MM-DD');
    const timesStart = `${modalStartHour.padStart(2, '0')}:${modalStartMinute.padStart(2, '0')}:00`;
    const timesEnd = `${modalEndHour.padStart(2, '0')}:${modalEndMinute.padStart(2, '0')}:00`;

    const diffMinutes =
      parseInt(modalEndHour) * 60 +
      parseInt(modalEndMinute) -
      (parseInt(modalStartHour) * 60 + parseInt(modalStartMinute));

    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    const totalTimes = parseFloat(`${hours}.${minutes.toString().padStart(2, '0')}`);

    const formData = new FormData();
    formData.append('serviceReq_assign', assignList?.serviceReqAssign_id);
    formData.append('working_date', workingDate);
    formData.append('times_start', timesStart);
    formData.append('times_end', timesEnd);
    formData.append('total_times', totalTimes.toString());
    formData.append('descriptions', workNote.trim());
    formData.append('remark', noteRemark.trim());
    formData.append('serviceReq_id', assignList?.serviceReq_id);
    formData.append(
      'serviceReqList[]',
      assignList?.serviceReq_assignList?.map((item: any) => item.running_no) || [],
    );

    if (Array.isArray(imagesModal) && imagesModal.length > 0) {
      imagesModal.forEach((file) => {
        formData.append('image_name[]', file);
      });
    }

    try {
      await callApi<any>(`${API_BASE_URL}/v1/assign-task/insert`, 'POST', formData);
      await fetchWorkNotes();
      closeNoteModal();

      // หลังจากบันทึกการปฏิบัติงานเสร็จแล้ว ให้ทำการอนุมัติทันที
      await handleApproveAfterWorkNote();

    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกบันทึกการปฏิบัติงานได้',
      });
      console.error(err);
    } finally {
      setImagesModal([]);
    }
  };

  // ฟังก์ชันสำหรับทำการอนุมัติหลังจากบันทึกการปฏิบัติงานเสร็จ
  const handleApproveAfterWorkNote = async () => {
    try {
      // const score = calculateScore();
      // const finish_date = dayjs(
      //   `${startDate} ${startHour.padStart(2, '0')}:${startMinute.padStart(2, '0')}`,
      //   'YYYY-MM-DD HH:mm'
      // ).format('YYYY-MM-DD HH:mm');

      // ให้ใช้ logic แบบหน้า repair-service-waiting-send/detail:
      // อิงช่วงเวลา assigned_date -> estimate_date
      const finish_date = (() => {
        const dt = parseThaiBuddhistOrIsoDateTime(assignList?.estimate_date);
        return dt.isValid() ? dt.format('YYYY-MM-DD HH:mm') : undefined;
      })();
      const payload = {
        serviceReqAssign_id: assignList?.serviceReqAssign_id || '',
        serviceStatus_id: 4, // อนุมัติ
        detail: reason.trim(),
        score: calculateScoreFromAssignDates(
          assignList?.assigned_date,
          assignList?.estimate_date,
          assignList?.have_lunch,
        ),
        ...(finish_date && { finish_date }),
      };

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-head-mechanic/approve-close-repair`,
        'POST',
        payload
      );

      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'บันทึกการปฏิบัติงานและการอนุมัติปิดงานซ่อมเรียบร้อยแล้ว',
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          fetchServiceReqList(id);
          fetchAssignList();
          setDiagnosis('');
          setRepairOrder('');
          setSelectedOptions([]);
          setReason('');
          router.push('/repair-service-waiting-approve');
        });
      } else {
        throw new Error('บันทึกไม่สำเร็จ');
      }
    } catch (error) {
      console.error('Approve Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกการอนุมัติได้',
      });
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

  const fetchServiceReqList = async (serviceReq_id: string) => {
    try {
      const responseData = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-waiting-records/servicereq-list?perPage=10&page=1&serviceReq_id=${serviceReq_id}`,
        "GET"
      );


      setServiceReqList(Array.isArray(responseData?.data) ? responseData?.data : []);

    } catch (error) {
      console.error("Error loading user data:", error);
    }
  }

  const fetchUserData = async (user_id: string) => {
    try {
      const responseEditData = await callApi<User>(
        `${API_BASE_URL}/v1/users/view-by-running-no/${user_id}`,
        "GET"
      );
      // console.log("EDIT :: ", responseEditData);
      setUserData({
        ...responseEditData,
        password: "",
        department_id: responseEditData.department_id ?? "",
        subdepartment_id: responseEditData.subdepartment_id ?? "",
      });
      if (responseEditData.subdepartment_id) {
        fetchSubDepartmentData(responseEditData.subdepartment_id);
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  };

  const fetchSubDepartmentData = async (id: string) => {
    try {
      // setLoading(true);
      const responseDepartmentData = await callApi<SubDepartment>(
        `${API_BASE_URL}/v1/subdepartment/view/${id}`,
        "GET"
      );
      setSubDepartmentData(responseDepartmentData);

      // setLoading(false);
    } catch (error) {
      console.error("Error loading user data:", error);
      // router.push('/users');
    }
  };

  const getApproveStatusText = (status: number) => {
    switch (status) {
      case 1:
        return 'อนุมัติ';
      case 0:
        return 'ไม่อนุมัติ';
      default:
        return 'รออนุมัติ';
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

  const fetchWorkNotes = async () => {
    if (!assignList?.serviceReqAssign_id) return;

    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/assign-task/list?page=1&perPage=10&serviceReq_assign=${assignList.serviceReqAssign_id}`,
        'GET'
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
        };
      });

      setWorkNotes(formatted);
    } catch (err) {
      console.error('Error fetching work notes:', err);
    }
  };
  const fetchServiceTypeOptions = async () => {
    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/servicetype/get-service-type-list`,
        'GET'
      );

      const options = res?.data?.map((item: any) => ({
        value: item.serviceTypeID.toString(),
        label: item.serviceType_name,
      })) ?? [];

      setTypeOptions(options);
    } catch (error) {
      console.error('Error fetching service type options:', error);
    }
  };

  useEffect(() => {
    if (isEditMode) {
      fetchData()
      // fetchAssignList()
    }
  }, [isEditMode, id]);

  useEffect(() => {
    fetchServiceTypeOptions();
  }, []);

  const fetchData = async () => {
    const res = await callApi<any>(
      // `${API_BASE_URL}/v1/repair-service-waiting-records/view-by-serviceReq_id/${id}`,
      `${API_BASE_URL}/v1/repair-service-assign-records/list?serviceReq_id=${id}`,
      // `${API_BASE_URL}/v1/repair-service-waiting-records/view/${id}`,
      'GET',
    );
    const list = res?.data ?? [];
    const matchedRow = assignNoFromQuery
      ? list.find((item: any) => item.ticket_no_assign === assignNoFromQuery)
      : null;
    const response = matchedRow || list[0];
    if (response) {
      // const res_main = response
      // const res_sub = response?.serviceReq_assignList[0]
      setFormattedCurrentDate(response?.create_date);
      setTicketNoAssign(response?.ticket_no_assign);
      setTicketNo(response?.ticket_no);
      setIsRetroact(response?.is_retroact);
      const reqDateOnly = response?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);

      // setFormattedRequestDate(res_main?.serviceReq_date);
      // handleSelectResult(res_main?.ticket_no);
      // setMainData(res_main);
      handleSelectResult(response?.ticket_no);
      setMainData(response);
      if (response?.create_by) {
        fetchUserData(response?.create_by);
      }
      // if (res_sub?.department_id) {
      //   fetchDepartmentData(res_sub?.department_id);
      // }
      if (id) {
        fetchServiceReqList(id)
      }
      setAssignList(response ?? {})
    }
  };

  const fetchAssignList = async () => {
    try {
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?perPage=10&page=1&serviceReq_id=${id}`,
        'GET'
      );
      if (response?.data) {
        setAssignList(response.data);
        if (response?.data?.length > 0) {
          setAssignFirstList(response.data[0]);
        }
      }

    } catch (error) {
      console.error('Error fetching assign list:', error);
    }
  };

  const handleSelectResult = async (ticket_no: string) => {
    try {
      const data = await callApi<TicketDetails>(
        `${API_BASE_URL}/v1/track-repair-status/view/${ticket_no}`,
        "GET"
      );
      setTicketDetails(data);
    } catch (err: any) {
      showApiErrorAlert(err);
      setTicketDetails(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (checked === 0) {
      return; // ป้องกันแม้กดบังคับ submit ด้วย dev tool
    }

    if (checked === 3 && reason.trim() === '') {
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาระบุเหตุผล',
        text: 'หากเลือกไม่อนุมัติ กรุณากรอกเหตุผลประกอบ',
      });
      return;
    }

    // ตรวจสอบว่าถ้าอนุมัติ (checked === 4) และยังไม่มี workNotes
    if (checked === 4 && workNotes.length === 0) {
      const result = await Swal.fire({
        icon: 'warning',
        title: 'กรุณาบันทึกการปฏิบัติงาน',
        text: 'ก่อนอนุมัติปิดงาน กรุณาบันทึกการปฏิบัติงานก่อน',
        confirmButtonText: 'ตกลง',
        showCancelButton: false,
      });

      if (result.isConfirmed) {
        openNoteModal();
      }
      return;
    }

    // const isRetroact = Number(assignList?.is_retroact) === 1;

    let finish_date: string | undefined;
    // if (isRetroact && checked === 4) {
    if (checked === 4) {
      const dt = dayjs(
        `${startDate} ${startHour.padStart(2, '0')}:${startMinute.padStart(2, '0')}`,
        'YYYY-MM-DD HH:mm'
      );
      finish_date = dt.format('YYYY-MM-DD HH:mm');
    }

    try {
      const payload = {
        serviceReqAssign_id: assignList?.serviceReqAssign_id || '',
        serviceStatus_id: checked,
        detail: reason.trim(),
        score: calculateScoreFromAssignDates(
          assignList?.assigned_date,
          assignList?.estimate_date,
          assignList?.have_lunch,
        ),
        ...(finish_date && { finish_date }),
      };

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-head-mechanic/approve-close-repair`,
        'POST',
        payload
      );

      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'บันทึกการปิดงานซ่อมเรียบร้อยแล้ว',
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          fetchServiceReqList(id);
          fetchAssignList();
          setDiagnosis('');
          setRepairOrder('');
          setSelectedOptions([]);
          setReason('');
          router.push('/repair-service-waiting-approve');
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
    router.push('/repair-service-waiting-approve');
  };


  useEffect(() => {
    // if (Number(assignList?.is_retroact) === 1 && assignList.reqClose_date) {
    if (assignList.reqClose_date) {
      const d = parseReqCloseDate(String(assignList.reqClose_date));
      if (d) {
        setStartDate(d.format('YYYY-MM-DD'));
        setStartHour(d.format('HH'));
        setStartMinute(d.format('mm'));
      }
    }
  }, [assignList]);

  useEffect(() => {
    if (isEditMode && assignList?.serviceReqAssign_id) {
      fetchWorkNotes();
      fetchSuspensionList(assignList.serviceReqAssign_id);
    }
  }, [isEditMode, assignList?.serviceReqAssign_id]);

  // อัปเดตทุก 30 วินาทีเมื่อโมดอลเปิด
  useEffect(() => {
    if (!isNoteModalOpen) return;

    const tick = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };

    tick(); // sync ทันทีตอนเปิด
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [isNoteModalOpen]);
  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="รออนุมัติปิดใบแจ้งซ่อม"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'รายการซ่อมรออนุมัติ',
          'รออนุมัติปิดใบแจ้งซ่อม',
        ]}
        paths={['', '', '/repair-service-waiting-approve']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="rounded-md border p-4 bg-[#cbf2ff]" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="mb-1 block text-sm font-medium"><span style={{ fontWeight: 'bold' }}>ใบแจ้งซ่อมเลขที่:</span> {ticketNoAssign ? ticketNoAssign : ticketNo} {isRetroact === 1 ? '[แจ้งซ่อมย้อนหลัง]' : ''}</label>
              <button
                type="button"
                onClick={() => handlePrint(ticketNoAssign ? ticketNoAssign : ticketNo || '')}
                className="flex items-center rounded-lg border border-gray-300 bg-green-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-green-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z" />
                </svg>
              </button>
            </div>
            {/* <div className="w-full max-w-2xl"> */}
            <div className="rounded-md border p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">วันที่แจ้งซ่อม:</label>
                  <input
                    type="text"
                    value={formattedCurrentDate}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    วันที่ต้องการเข้ารับบริการ :
                  </label>
                  <input
                    type="text"
                    disabled
                    defaultValue={formattedRequestDate}
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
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
                    value={userData?.fullName_th || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      value={userData?.empCode || ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                    <input
                      type="text"
                      value={userData?.positions || ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                  <input
                    type="text"
                    value={userData?.company_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={userData?.part_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={userData?.department_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={userData?.subdepartment_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">รายการที่ขอรับบริการ</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mt-4">
                  <div className="overflow-x-auto">
                    <table className="w-max min-w-full text-sm table-fixed">
                      <thead>
                        <tr>
                          <th className="border bg-gray-200 p-2 w-8">ลำดับ</th>
                          <th className="border bg-gray-200 p-2 max-w-[200px] w-[300px]">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                          <th className="border bg-gray-200 p-2 max-w-[500px] w-[500px]">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                          <th className="border bg-gray-200 p-2 ">เอกสาร</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignList?.serviceReq_assignList?.length > 0 ? (
                          assignList.serviceReq_assignList.map((problem: any, index: number) => (
                            <tr key={problem.serviceReq_assignList_id || `assign-${index}`}>
                              <td className="border p-2 text-center">{index + 1}</td>
                              <td className="border p-2">
                                <strong>ทะเบียน:</strong> {problem?.xVehicleID_c ?? '-'}
                                <br />
                                <strong>อุปกรณ์:</strong> {problem?.EquipDescription ?? '-'}
                                <br />
                                {problem?.latest_mileage !== null && problem.latest_mileage !== "" && problem.latest_mileage !== undefined && problem.latest_mileage !== 0 && problem.latest_mileage !== "0" && (
                                  <>
                                    <strong>เลขไมล์ก่อนหน้า:</strong>{" "}
                                    {problem.latest_mileage}
                                    <br />
                                  </>
                                )}
                                {problem?.actual_mileage !== null && problem.actual_mileage !== "" && problem.actual_mileage !== undefined && problem.actual_mileage !== 0 && problem.actual_mileage !== "0" && (
                                  <>
                                    <strong>เลขไมล์ปัจจุบัน:</strong>{" "}
                                    {problem.actual_mileage}
                                    <br />
                                  </>
                                )}
                                {problem?.working_hours !== null && problem.working_hours !== "" && problem.working_hours !== undefined && problem.working_hours !== 0 && problem.working_hours !== "0" && (
                                  <>
                                    <strong>ชั่วโมงการทำงาน:</strong>{" "}
                                    {problem.working_hours}
                                    <br />
                                  </>
                                )}
                                <strong>ผู้รับผิดชอบ:</strong> {problem?.empName ?? '-'}
                                {/* {problem?.EquipEmpCode} */}
                              </td>
                              <td className="border p-2 align-top max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">

                                {Array.isArray(problem.repair_list) && problem.repair_list.length > 0 && (
                                  <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                    {problem.repair_list.map((item: any, idx: number) => (
                                      <li key={idx}>{item.repair_list_name}</li>
                                    ))}
                                  </ul>
                                )}
                                <strong>รายละเอียดเพิ่มเติม:</strong> {problem.problem_detail ?? '-'}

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
                                  : ""}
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
                    </table>
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-md border p-4">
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
                {/* การวินิจฉัย */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    การวินิจฉัย <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={assignList?.diagnosis}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder={assignList.diagnosis ? assignList.diagnosis : "ไม่พบข้อมูล"}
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
                    placeholder={assignList?.carry_out_repairs ? assignList?.carry_out_repairs : "ไม่พบข้อมูล"}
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
                          <ShowImage image={image} key={idx} isView={true} isDelete={true} serviceReqAssign_id={assignList?.serviceReqAssign_id} />
                        ))}
                      </Image.PreviewGroup>
                    ) : (
                      <p>ไม่พบข้อมูลรูปภาพ</p>
                    )}
                  </div>
                </div>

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
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">วัน/เวลา ขอปิดงาน</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.reqClose_date ? `${assignList.reqClose_date} น.` : '-'}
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
                            {assignList?.assigned_date ? (
                              (() => {
                                const { label, isOverdue } = calculateElapsedTimeWithOverdue(assignList);
                                return (
                                  <span style={{ color: '#0070f3' }}>
                                    {label}
                                    {isOverdue && <span style={{ color: 'red', marginLeft: 4 }}>⏰</span>}
                                  </span>
                                );
                              })()
                            ) : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">สถานะ</td>
                          <td className="border px-3 py-1.5">{assignList?.status ? `${assignList.status}` : '-'}</td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">ประเภทบริการ</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.serviceType_id
                              ? typeOptions.find(option => option.value === String(assignList.serviceType_id))?.label || '-'
                              : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">คะแนนที่ได้</td>
                          <td className="border px-3 py-1.5">{calculateScore() > 0 ? calculateScore() : '-'}</td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">รายละเอียดการดำเนินงาน</td>
                          <td className="border px-3 py-1.5">{assignList?.solution_detail ? `${assignList.solution_detail}` : '-'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {workNotes.length > 0 && (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">บันทึกการปฏิบัติงาน</h2>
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
                      <div className="w-28 flex-none p-2 border-r text-center">{item.date}</div>
                      <div className="w-20 flex-none p-2 border-r text-center">{item.startHour}:{item.startMinute}</div>
                      <div className="w-20 flex-none p-2 border-r text-center">{item.endHour}:{item.endMinute}</div>
                      <div className="w-30 flex-none p-2 border-r text-center">{item.duration}</div>
                      <div className="flex-1 p-2 border-r break-words whitespace-pre-line">{item.detail}</div>
                      <div className="w-40 flex-none p-2 break-words whitespace-pre-line">{item.remark}</div>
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
                  value="4"
                  id="4"
                  name="4"
                  checked={checked === 4}
                  onChange={() => setChecked(4)}
                />
                <Radio
                  label="ไม่อนุมัติ"
                  value="3"
                  id="3"
                  name="3"
                  checked={checked === 3}
                  onChange={() => setChecked(3)}
                />
              </div>
              {/* <label className="mb-4 text-lg font-semibold"></label> */}
              <div className="flex items-center space-x-4">
                <textarea
                  placeholder="ระบุเหตุผล"
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                />

              </div>

              {/* {assignList?.is_retroact === 1 && checked === 4 && ( */}
              {checked === 4 && (
                <div className="mt-4 flex gap-4 relative z-50">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      วันที่ขอปิดงาน <span className="text-red-500">*</span>
                    </label>
                    <DateThaiPicker
                      selectedDate={startDate}
                      onDateChange={setStartDate}
                      clearable={false}
                      isRequired
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      เวลา <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={startHour}
                        onChange={(e) =>
                          setStartHour(e.target.value.replace(/\D/g, '').slice(0, 2))
                        }
                        onBlur={() => setStartHour(startHour.padStart(2, '0'))}
                        className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                      />
                      <span>:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={startMinute}
                        onChange={(e) =>
                          setStartMinute(e.target.value.replace(/\D/g, '').slice(0, 2))
                        }
                        onBlur={() => setStartMinute(startMinute.padStart(2, '0'))}
                        className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                      />
                      <span>น.</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              disabled={checked === 0}
              className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition focus:outline-none focus:ring-4 ${checked === 0
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-300'
                }`}
            >
              บันทึก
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
        </form>
      </div>

      {/* Modal บันทึกการปฏิบัติงาน */}
      <Modal isOpen={isNoteModalOpen} onClose={closeNoteModal} className="max-w-[584px] p-5 lg:p-8">
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          บันทึกการปฏิบัติงาน
        </h4>
        <div className="mb-2">
          <label className="block text-sm font-medium">วันที่ :</label>
          {assignList?.is_retroact === 1 ? (
            <DateThaiPicker
              key={noteDate || 'empty-date'}
              selectedDate={noteDate}
              onDateChange={setNoteDate}
              clearable={false}
              isRequired
              maxDate={dayjs().format('YYYY-MM-DD')}
            />
          ) : (
            <input
              type="text"
              value={dayjs(noteDate).add(543, 'year').format('DD/MM/YYYY')}
              readOnly
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100"
            />
          )}
        </div>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-sm font-medium">
              เวลาที่เริ่ม : <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={modalStartHour}
                onKeyDown={(e) => {
                  if (
                    ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                    (e.key.length === 1 && !/[0-9]/.test(e.key))
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                  setModalStartHour(raw);
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = modalStartHour.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 23) num = 23;
                  setModalStartHour(num.toString().padStart(2, '0'));
                }}
                className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
              />
              <span>:</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={modalStartMinute}
                onKeyDown={(e) => {
                  if (
                    ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                    (e.key.length === 1 && !/[0-9]/.test(e.key))
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                  setModalStartMinute(raw);
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = modalStartMinute.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 59) num = 59;
                  setModalStartMinute(num.toString().padStart(2, '0'));
                }}
                className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
              />
              <span>น.</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium">
              เวลาที่สิ้นสุด : <span className="text-red-500">*</span>{' '}
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={modalEndHour}
                onKeyDown={(e) => {
                  if (
                    ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                    (e.key.length === 1 && !/[0-9]/.test(e.key))
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                  setModalEndHour(raw);
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = modalEndHour.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 23) num = 23;
                  setModalEndHour(num.toString().padStart(2, '0'));
                }}
                className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
              />
              <span>:</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={modalEndMinute}
                onKeyDown={(e) => {
                  if (
                    ['e', 'E', '+', '-', '.', ','].includes(e.key) ||
                    (e.key.length === 1 && !/[0-9]/.test(e.key))
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
                  setModalEndMinute(raw);
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = modalEndMinute.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 59) num = 59;
                  setModalEndMinute(num.toString().padStart(2, '0'));
                }}
                className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
              />
              <span>น.</span>
            </div>
          </div>
        </div>
        <div className="mb-2">
          <label className="block text-sm font-medium">รวมเวลา :</label>
          <input
            type="text"
            value={durationError ? durationError : duration}
            readOnly
            className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100 ${durationError ? 'text-red-600 border-red-400' : ''
              }`}
          />
        </div>
        <div className="mb-2">
          <label className="block text-sm font-medium">
            รายละเอียดการดำเนินการ : <span className="text-red-500">*</span>
          </label>
          <textarea
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
            rows={4}
            placeholder="กรอกรายละเอียดการดำเนินการ..."
            value={workNote}
            onChange={(e) => setWorkNote(e.target.value)}
          />
        </div>
        <div className="mb-2">
          <ImageUpload
            insertData={imagesModal}
            handleInputChange={handleImageChangeModal}
            onRemoveImage={handleRemoveImageModal}
          />
        </div>
        <div className="mb-2">
          <label className="block text-sm font-medium">หมายเหตุ :</label>
          <textarea
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
            rows={2}
            placeholder="กรอกหมายเหตุ..."
            value={noteRemark}
            onChange={(e) => setNoteRemark(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={closeNoteModal}
            className="flex items-center rounded-lg border border-gray-300 bg-gray-400 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleSaveWorkNote}
            disabled={
              !workNote.trim() ||
              !timeTouched ||
              !!durationError ||
              !isValidTime(modalStartHour, modalStartMinute) ||
              !isValidTime(modalEndHour, modalEndMinute)
            }
            className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition  ${!workNote.trim() ||
              !timeTouched ||
              !!durationError ||
              !isValidTime(modalStartHour, modalStartMinute) ||
              !isValidTime(modalEndHour, modalEndMinute)
              ? 'bg-gray-400 cursor-not-allowed text-white'
              : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'
              }`}
          >
            บันทึก
          </button>
        </div>
      </Modal>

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
