'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import Select, { MultiValue } from 'react-select';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import DateThaiPicker from '@/components/form/input/DateThaiPicker';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import TimeOnlyPicker from '@/components/form/input/TimeOnlyPicker';
import dayjs from 'dayjs';
import Star from '@/components/ui/badges/StarDisplay';
import { showApiErrorAlert } from '@/utils/errorHandler';
import ListAssignWork from './list-Assign-work';
import { RowData } from '@/components/ui/table/DataTable';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';

interface EmployeeInfo {
  name: string;
  employeeId: string;
  position: string;
  department: string;
  section: string;
  division: string;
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
  xVehicleID_c: string;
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
  is_assign: number;
  problem_detail: string;
  repair_list?: { hour: string; minute: string }[];
}

interface UnderTakerOption {
  value: string;
  label: string;
  running_no: number;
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
  send_back_date: string;
  send_back_by: number;
  send_back_reason: string;
  assessment_remark: string;
  assessment_star: string | number | null;
  serviceReqListData: ServiceReqListData[];
  is_retroact: number;
  ticket_no_assign: string;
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
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const isViewMode = searchParams?.get('mode') === 'view';

  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [usedHour, setUsedHour] = useState<string>('00');
  const [usedMinute, setUsedMinute] = useState<string>('00');
  const [isDeductBreak, setIsDeductBreak] = useState<boolean>(false);
  const [breakHour, setBreakHour] = useState<string>('00');
  const [startHour, setStartHour] = useState<string>('00');
  const [startMinute, setStartMinute] = useState<string>('00');
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [companyData, setCompanyData] = useState<Company>();
  const [partData, setPartData] = useState<Part>();
  const [userData, setUserData] = useState<User>();
  const [userDataInCompanyParent, setUserDataInCompanyParent] = useState<User[]>();
  const [departmentData, setDepartmentData] = useState<Department>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);

  const [assignList, setAssignList] = useState<any[]>([]);
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
  const [selectedProblems, setSelectedProblems] = useState<number[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [repairOrder, setRepairOrder] = useState('');
  const [isTimeManuallySet, setIsTimeManuallySet] = useState(false);
  const [urlID, setUrlID] = useState<string | null>(null);
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [mainData, setMainData] = useState<ServiceReqData>();
  const MAX_ASSIGNABLE_DATE = dayjs().add(365, 'day').format('YYYY-MM-DD'); // เลือกได้ล่วงหน้า 1 ปี
  // 1. เพิ่ม state
  const [defaultStartDate, setDefaultStartDate] = useState<string>('');
  const [defaultStartHour, setDefaultStartHour] = useState<string>('00');
  const [defaultStartMinute, setDefaultStartMinute] = useState<string>('00');
  const [isBackdate, setIsBackdate] = useState(false);
  const [listAssignWorkData, setListAssignWork] = useState<any[]>([]);

  const [dataPrint, setDataPrint] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [assignmentType, setAssignmentType] = useState<string>('1'); // 1 = มอบหมายงานช่าง, 2 = ส่งซ่อมภายนอก
  const isPtg = user?.is_CompanyByPTG === 'PTG';
  const [externalPoType, setExternalPoType] = useState<'1' | '0'>('1'); // '1' = เปิด PO, '0' = ไม่เปิด PO
  const showExternalSupplierSelect = assignmentType === '2' && (!isPtg || externalPoType === '0');
  // ช่างภายในต้องเลือกผู้รับผิดชอบเสมอ / ส่งซ่อมภายนอกต้องเลือกร้านเฉพาะเมื่อมีช่องเลือกร้าน (ไม่ใช่ PTG หรือเลือกไม่เปิด PO)
  const isAssigneeRequired = assignmentType === '1' || showExternalSupplierSelect;
  const [supplierOptions, setSupplierOptions] = useState<UnderTakerOption[]>([]);
  const [supplierSearchValue, setSupplierSearchValue] = useState<string>('');
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState<boolean>(false);
  const [undertakerSearchValue, setUndertakerSearchValue] = useState<string>('');
  const [isLoadingUndertakers, setIsLoadingUndertakers] = useState<boolean>(false);


  useEffect(() => {
    if (user?.company_id) {
      // console.log("useruser : ", user)
      // console.log("auth user : ", user?.company_id)
      fetchUserDataInCompanyAndParent(user?.company_id, ''); // เรียกครั้งแรกโดยไม่มี search
      fetchSupplierData(''); // เรียกครั้งแรกโดยไม่มี search
    }
  }, [user]);
  useEffect(() => {
    // Load car license plate data directly via import
    const loadData = async () => {
      try {
        // Dynamic import of the JSON file
        const licensePlateModule = await import('@/data/employee.json');
        const data = licensePlateModule.default;

        // Transform data to format expected by react-select
        const formattedOptions = data.map((item: { id: string; name: string }) => ({
          value: item.id,
          label: `${item.name}`,
        }));

        // setOptions(formattedOptions);
      } catch (error) {
        console.error('Error loading license plate data:', error);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (isEditMode) {
      fetchData();
      fetchAssignList();
    }
    if (id) {
      fetchData();
      fetchAssignList();
      setUrlID(id);
    }
  }, [isEditMode, id]);

  const fetchData = async () => {
    const response = await callApi<any>(
      `${API_BASE_URL}/v1/repair-service-waiting-records/view-by-serviceReq_id/${id}`,
      'GET',
    );
    if (response) {
      console.log('response', response);
      const res_main = response;
      const res_sub = response?.serviceReq_assignList?.[0];

      // 2. ตอน fetchData (หลังจากได้ res_main?.serviceReq_date)
      if (res_main?.serviceReq_date) {
        const [thaiDate, time] = res_main.serviceReq_date.split(' ');
        const [day, month, year] = thaiDate.split('/');
        const isoDate = `${+year - 543}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        setSelectedDate(isoDate);
        setDefaultStartDate(isoDate); // <--- เพิ่มบรรทัดนี้

        if (time) {
          const [hour, minute] = time.split(':');
          setStartHour(hour.padStart(2, '0'));
          setStartMinute(minute.padStart(2, '0'));
          setDefaultStartHour(hour.padStart(2, '0')); // <--- เพิ่ม
          setDefaultStartMinute(minute.padStart(2, '0')); // <--- เพิ่ม
        }
      }

      // console.log('response', response);
      // setFormattedCurrentDate(formatDateThai(response?.create_date));
      // setFormattedRequestDate(formatDateThai(response?.serviceReq_date));
      setFormattedCurrentDate(res_main?.create_date);
      const reqDateOnly = res_main?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);

      // setFormattedRequestDate(res_main?.serviceReq_date);
      handleSelectResult(res_main?.ticket_no);
      setMainData(res_main);
      if (res_sub?.create_by) {
        fetchUserData(res_sub?.create_by);
      }
      // if (response?.company_id) {
      //   fetchCompanyData(response?.company_id);
      // }
      // if (response?.part_id) {
      //   fetchPartData(response?.part_id);
      // }
      if (res_sub?.department_id) {
        fetchDepartmentData(res_sub?.department_id);
      }
      if (id) {
        fetchServiceReqList(id);
      }
      // setAssignments(response ?? {})
      // setData(response);
    }
  };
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

  const fetchUserData = async (user_id: string) => {
    // console.log('fetchUserData user_id', user_id);
    try {
      const responseEditData = await callApi<User>(
        `${API_BASE_URL}/v1/users/view-by-running-no/${user_id}`,
        'GET',
      );
      // console.log("EDIT :: ", responseEditData);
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

  const fetchUserDataInCompanyAndParent = async (company_id: string, searchText: string = '') => {
    // console.log('fetchUserData user_id', company_id);
    try {
      setIsLoadingUndertakers(true);
      const responseData = await callApi<User[]>(
        `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${company_id}&group_position=1&search=${encodeURIComponent(searchText)}`,
        'GET',
      );
      const userList = Array.isArray(responseData)
        ? responseData
        : Array.isArray((responseData as any)?.data)
          ? (responseData as any).data
          : [];
      const formattedOptions = userList
        // .filter((item) => item.is_delete === 0) // กรองเฉพาะผู้ใช้งานที่ยังไม่ถูกลบ
        .map((item: User) => ({
          value: item.user_id,
          label: `${item.firstName_th} ${item.lastName_th}`,
          running_no: item.running_no,
        }));

      setOptions(formattedOptions);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setIsLoadingUndertakers(false);
    }
  };

  const fetchSupplierData = async (searchText: string = '') => {
    try {
      setIsLoadingSuppliers(true);
      const response = await callApi<{ data: any[] }>(
        `${API_BASE_URL}/v1/supplier/list?page=1&perPage=20&order=running_no&sort=asc&search=${encodeURIComponent(searchText)}&provinceCode`,
        'GET',
      );

      const supplierList = Array.isArray(response?.data) ? response.data : [];

      const formattedOptions: UnderTakerOption[] = supplierList.map((item) => ({
        value: item?.supplier_id ?? '',
        label: `[${item?.supplier_code || '—'}] ${item?.supplier_name?.trim() || ''}`,
        running_no: item?.running_no,
      }));

      setSupplierOptions(formattedOptions);
    } catch (error) {
      console.error('Error loading supplier data:', error);
    } finally {
      setIsLoadingSuppliers(false);
    }
  };

  const fetchAssignList = async () => {
    try {
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?perPage=10&page=1&serviceReq_id=${id}`,
        'GET',
      );
      const list = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.data)
          ? response.data.data
          : Array.isArray(response?.data?.items)
            ? response.data.items
            : [];
      setAssignList(list);
    } catch (error) {
      console.error('Error fetching assign list:', error);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation สำหรับมอบหมายงานช่าง
    const isTechnicianAssignment = assignmentType === '1';
    const timeValidationRequired = isTechnicianAssignment && (
      startHour.trim() === '' ||
      startMinute.trim() === '' ||
      (usedHour.trim() === '' && usedMinute.trim() === '') ||
      (parseInt(usedHour) === 0 && parseInt(usedMinute) === 0)
    );

    if (
      selectedProblems.length === 0 ||
      (isAssigneeRequired && selectedOptions.length === 0) ||
      diagnosis.trim() === '' ||
      repairOrder.trim() === '' ||
      timeValidationRequired
    ) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
      });
      return;
    }

    try {
      // สร้าง payload พื้นฐาน
      const basePayload = {
        diagnosis,
        repairOrder,
        serviceReq_id: id,
        serviceReqList: selectedProblems,
        // ส่งพารามิเตอร์ที่แตกต่างกันตามประเภทการมอบหมาย
        ...(assignmentType === '2'
          ? {
              supplier_id: showExternalSupplierSelect
                ? selectedOptions.map((opt) => opt.value).join(',')
                : '',
              is_external_repair: 1,
              is_open_po: isPtg && externalPoType === '1' ? 1 : 0,
            }
          : { staff_id: selectedOptions.map((opt) => opt.running_no).join(',') }
        ),
        // assignment_type: assignmentType, // ลบออกเพื่อให้เหมือนกับหน้าเดิม
      };

      // เพิ่มข้อมูลเวลาสำหรับมอบหมายงานช่างเท่านั้น
      const payload = isTechnicianAssignment ? {
        ...basePayload,
        due_time: parseFloat(`${parseInt(usedHour) || 0}.${(parseInt(usedMinute) || 0).toString().padStart(2, '0')}`),
        due_date: dayjs(
          `${selectedDate} ${startHour.padStart(2, '0')}:${startMinute.padStart(2, '0')}`,
        )
          .add(Number(usedHour) || 0, 'hour')
          .add(Number(usedMinute) || 0, 'minute')
          .add(isDeductBreak ? Number(breakHour) || 0 : 0, 'hour')
          .format('YYYY-MM-DD HH:mm'),
        assigned_date: dayjs(
          `${selectedDate} ${startHour.padStart(2, '0')}:${startMinute.padStart(2, '0')}`,
        ).format('YYYY-MM-DD HH:mm'),
        is_retroact: isBackdate ? 1 : 0,
        have_lunch: isDeductBreak ? Number(breakHour) || 0 : 0,
      } : {
        ...basePayload,
        // สำหรับส่งซ่อมภายนอก ให้ส่งข้อมูลเวลาแบบเดียวกับหน้าเดิม
        due_time: 0, // ส่งค่าเริ่มต้น
        due_date: dayjs().format('YYYY-MM-DD HH:mm'), // ส่งเวลาปัจจุบัน
      };
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-waiting-records/assign`,
        'POST',
        payload,
      );
      //console.log('API Response:', response);
      //return false;
      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          fetchServiceReqList(id);
          fetchAssignList();
          setSelectedProblems([]);
          setDiagnosis('');
          setRepairOrder('');
          setSelectedOptions([]);
          // Reset ฟิลด์เวลาสำหรับมอบหมายงานช่างเท่านั้น
          if (isTechnicianAssignment) {
            setSelectedDate(defaultStartDate);
            setStartHour(defaultStartHour);
            setStartMinute(defaultStartMinute);
            setIsTimeManuallySet(false);
            setIsBackdate(false);
            setIsDeductBreak(false);
            setBreakHour('00');
          }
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
    router.push('/repair-service-waiting-assign');
  };

  // useEffect(() => {
  //   if (!isTimeManuallySet && selectedProblems.length > 0 && serviceReqList.length > 0) {
  //     let totalMinutes = 0;

  //     selectedProblems.forEach(problemId => {
  //       const problem = serviceReqList.find(p => p.running_no === problemId);
  //       if (problem && Array.isArray(problem.repair_list)) {
  //         problem.repair_list.forEach((item) => {
  //           totalMinutes += (parseInt(item.hour) || 0) * 60 + (parseInt(item.minute) || 0);
  //         });
  //       }
  //     });

  //     const hours = Math.floor(totalMinutes / 60).toString().padStart(2, '0');
  //     const minutes = (totalMinutes % 60).toString().padStart(2, '0');

  //     setHourInput(hours);
  //     setMinuteInput(minutes);
  //     setSelectedTime(`${hours}:${minutes}`);
  //   }
  // }, [selectedProblems, serviceReqList, isTimeManuallySet]);
  useEffect(() => {
    if (isTimeManuallySet) return;

    // ถ้าไม่เลือกปัญหาเลย ให้ reset เป็น 00:00
    if (selectedProblems.length === 0) {
      setUsedHour('00');
      setUsedMinute('00');
      setSelectedTime('00:00');
      return;
    }

    if (serviceReqList.length > 0) {
      let totalMinutes = 0;

      selectedProblems.forEach((problemId) => {
        const problem = serviceReqList.find((p) => +p.running_no === +problemId);
        if (problem && Array.isArray(problem.repair_list)) {
          problem.repair_list.forEach((item) => {
            totalMinutes += (parseInt(item.hour) || 0) * 60 + (parseInt(item.minute) || 0);
          });
        }
      });

      const hours = Math.floor(totalMinutes / 60)
        .toString()
        .padStart(2, '0');
      const minutes = (totalMinutes % 60).toString().padStart(2, '0');

      setUsedHour(hours);
      setUsedMinute(minutes);
      setSelectedTime(`${hours}:${minutes}`);
    }
  }, [selectedProblems, serviceReqList, isTimeManuallySet]);

  const handleDeleteAssign = (id: number | string) => {
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบรายการนี้หรือไม่',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await callApi<any>(
            `${API_BASE_URL}/v1/repair-service-assign-records/delete`,
            'POST',
            {
              serviceReqAssign_id: id,
            },
          );

          if (response?.status === true) {
            // setAssignments(prev => prev.filter(item => item.id !== id));
            await fetchAssignList();
            await fetchServiceReqList(String(urlID));
            Swal.fire({
              title: 'ลบสำเร็จ!',
              text: 'รายการถูกลบเรียบร้อยแล้ว',
              icon: 'success',
              timer: 1500,
              showConfirmButton: false,
            });
          } else {
            throw new Error(response?.message || 'ลบไม่สำเร็จ');
          }
        } catch (error) {
          console.error('Delete error:', error);
          Swal.fire({
            title: 'เกิดข้อผิดพลาด',
            text: 'ไม่สามารถลบข้อมูลได้',
            icon: 'error',
          });
        }
      }
    });
  };

  // function UndertakerMultiSelect() {
  //   return (
  //     <Select
  //       isMulti
  //       options={options}
  //       value={selectedOptions}
  //       onChange={handleMultiAssignChange}
  //       classNamePrefix="select"
  //       placeholder="เลือกผู้รับผิดชอบ..."
  //       noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
  //       className="basic-multi-select"
  //     />
  //   );
  // }

  const handleMultiAssignChange = (newValue: MultiValue<UnderTakerOption>) => {
    // Create a new array from the readonly MultiValue to avoid type errors
    setSelectedOptions([...newValue]);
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

  useEffect(() => {
    const now = dayjs();
    setStartHour(now.format('HH'));
    setStartMinute(now.format('mm'));
  }, []);
  useEffect(() => {
    if (isViewMode) {
      fetchListAssignWork(id);
    }
  }, [id]);
  const fetchListAssignWork = async (serviceReq_id: string) => {
    console.log('serviceReq_id', serviceReq_id);
    const query = new URLSearchParams({
      page: '1',
      perPage: '100',
      order: '',
      sort: 'desc',
      serviceReq_id: serviceReq_id,
    });
    const response = await callApi<{ data: any[]; total: number }>(
      `${API_BASE_URL}/v1/repair-service-assign-records/list?${query.toString()}`,
    );
    // console.log('response', response);
    const enrichedData = (Array.isArray(response?.data) ? response.data : []).map((item, idx) => ({
      ...item,
      id: idx + 1,
      ticket_no: item.ticket_no,
      ticket_no_assign: item.ticket_no_assign,
      // ticket_no_assign: `<a href="/repair-service-records/tracking/${item.ticket_no}" target="_blank" rel="noopener noreferrer" style="text-decoration: underline; color: #0070f3;">${item.ticket_no ?? "-"}</a><br/><span style="color:#0070f3">${item.ticket_no_assign ?? ""}</span>`,
      create_date: item.create_date,
      // ${item.user_prefix_name ?? ''}
      service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
      detail: item.detail || '',
      solution_detail: (() => {
        const resultText = item.solution_detail ?? '';
        const cost = item.expenses ?? '';
        if (cost && !isNaN(Number(cost))) {
          const formattedCost = Number(cost).toLocaleString();
          return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
        }
        return resultText;
      })(),
      assigned_date: item.assigned_date || '',
      estimate_date: item.estimate_date || '',
      order_repair: item.order_repair || '',
      diagnosis: item.diagnosis || '',
      carry_out_repairs: item.carry_out_repairs || '',
      responsible_person: item.action_name || '',
      // status: item.status || '',
      // estimate_work_time: item.estimate_work_time
      //   ? `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.estimate_work_time}</span>`
      //   : '',
      service_progress: Number(item.service_progress ?? 0),
    }));

    setListAssignWork(enrichedData);
  };

  const fetchDataForPrint = useCallback(async () => {
    try {
      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?is_supplier=1&page=1&perPage=1000`
      );

      const enrichedData = (Array.isArray(response?.data) ? response.data : []).map((item, idx) => {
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

  const handlePrint = (ticketNo: string | number) => {
    setSelectedRecord(mainData);
    setIsOpenPrint(true);
    console.log('HANDLE PRINT CLICKED :::', ticketNo);
  };

  useEffect(() => {
    fetchDataForPrint();
  }, [fetchDataForPrint]);

  // Clear selected options when assignment type changes
  useEffect(() => {
    setSelectedOptions([]);
    // โหลดข้อมูล supplier ทันทีเมื่อเปลี่ยนเป็นโหมดส่งซ่อมภายนอก
    if (assignmentType === '2') {
      fetchSupplierData('');
      setSupplierSearchValue('');
    } else if (assignmentType === '1' && user?.company_id) {
      // โหลดข้อมูลผู้รับผิดชอบทันทีเมื่อเปลี่ยนเป็นโหมดมอบหมายงานช่าง
      fetchUserDataInCompanyAndParent(user.company_id, '');
      setUndertakerSearchValue('');
    }
  }, [assignmentType, user?.company_id]);

  // Debounce search for suppliers
  useEffect(() => {
    if (assignmentType === '2' && supplierSearchValue !== '') {
      const timeoutId = setTimeout(() => {
        fetchSupplierData(supplierSearchValue);
      }, 500); // รอ 500ms หลังจากหยุดพิมพ์

      return () => clearTimeout(timeoutId);
    }
  }, [supplierSearchValue, assignmentType]);

  // Debounce search for undertakers
  useEffect(() => {
    if (assignmentType === '1' && undertakerSearchValue !== '' && user?.company_id) {
      const timeoutId = setTimeout(() => {
        fetchUserDataInCompanyAndParent(user.company_id, undertakerSearchValue);
      }, 500); // รอ 500ms หลังจากหยุดพิมพ์

      return () => clearTimeout(timeoutId);
    }
  }, [undertakerSearchValue, assignmentType, user?.company_id]);

  // Handler for supplier search input
  const handleSupplierInputChange = (inputValue: string) => {
    setSupplierSearchValue(inputValue);
  };

  // Handler for undertaker search input
  const handleUndertakerInputChange = (inputValue: string) => {
    setUndertakerSearchValue(inputValue);
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle={assignmentType === '2' ? 'ส่งซ่อมภายนอก' : 'รอมอบหมายงานช่าง'}
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รอมอบหมายงานช่าง', assignmentType === '2' ? 'ส่งซ่อมภายนอก' : 'บันทึกมอบหมายงานช่าง']}
        paths={['', '', '/repair-service-waiting-assign']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="rounded-md border p-4 bg-[#cbf2ff]">
              <label className="mb-1 block text-sm font-medium" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontWeight: 'bold' }}>ใบแจ้งซ่อมเลขที่:</span>{' '}
                  {mainData?.ticket_no_assign ? mainData?.ticket_no_assign : mainData?.ticket_no}{' '}
                  {mainData?.is_retroact === 1 ? '[แจ้งซ่อมย้อนหลัง]' : ''}
                </div>
                <button
                  type="button"
                  onClick={() => handlePrint(mainData?.ticket_no_assign ? mainData?.ticket_no_assign : mainData?.ticket_no || '')}
                  className="flex items-center rounded-lg border border-gray-300 bg-green-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-green-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z" />
                  </svg>
                </button>
              </label>
            </div>
            {/* <div className="w-full max-w-2xl"> */}
            <div className="rounded-md border p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">วันที่แจ้งซ่อม :</label>
                  <input
                    type="text"
                    value={formattedCurrentDate}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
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
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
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
                    <table className="w-full text-sm border border-collapse border-gray-300 table-fixed">
                      <thead>
                        <tr>
                          {!isViewMode && <th className="border bg-gray-200 p-2 w-10"></th>}
                          <th className="border bg-gray-200 p-2 text-center w-8">ลำดับ</th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[120px] w-[140px]">
                            เลขทะเบียนรถ/เลขเครื่องยนต์
                          </th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">
                            รายละเอียดของปัญหาที่แจ้งซ่อม
                          </th>
                          <th className="border bg-gray-200 p-2 text-center w-32">เอกสารแนบ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {serviceReqList.length > 0 &&
                          serviceReqList.map((problem: any, index: number) => (
                            <tr key={problem.running_no}>
                              {!isViewMode && (
                                <td className="border p-2 text-center">
                                  <input
                                    type="checkbox"
                                    value={problem.running_no}
                                    checked={selectedProblems.includes(problem.running_no)}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setSelectedProblems((prev) =>
                                        e.target.checked
                                          ? [...prev, val]
                                          : prev.filter((id) => id !== val),
                                      );
                                    }}
                                  // disabled={problem.is_assign === 1}
                                  />
                                </td>
                              )}
                              {/* <td className="border p-2 text-center">{problem.running_no}</td> */}
                              <td className="border p-2 text-center w-8">{index + 1}</td>
                              <td className="border p-2 align-top max-w-[120px] w-[140px] break-all break-words whitespace-pre-line">
                                <strong>ทะเบียน:</strong> {problem?.xVehicleID_c ?? '-'}
                                <br />
                                <strong>อุปกรณ์:</strong> {problem?.EquipDescription ?? '-'}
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
                                {/* <strong>ผู้รับผิดชอบ:</strong> {`${problem?.sys_users_firstName_th ?? ""} ${problem?.sys_users_lastName_th ?? ""}`} */}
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

                              {/* <td className="border border-gray-300 p-2 ">
                              {problem.FileData?.length > 0
                                ? problem.FileData.map((att: any, idx: number) => (
                                  <span key={idx} className="block">
                                    {att.file_name}
                                  </span>
                                ))
                                : ""}
                            </td> */}
                              <td className="border border-gray-300 p-2 w-32 break-words whitespace-pre-line">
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
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
            {isViewMode ? (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">
                  {assignmentType === '2' ? 'รายการที่ส่งซ่อมภายนอก' : 'รายการที่มอบหมายงานช่าง'}
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                  <div className="mt-4">
                    <ListAssignWork
                      data={listAssignWorkData}
                      loading={false}
                      totalCount={listAssignWorkData.length}
                      refetchTrigger={0}
                      onFetchData={() => { }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              ''
            )}
            {!isViewMode ? (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">ประเภทการมอบหมาย</h2>
                <div className="mb-4">
                  <div className="flex flex-wrap items-center gap-6">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="assignmentType"
                        value="1"
                        checked={assignmentType === '1'}
                        onChange={(e) => setAssignmentType(e.target.value)}
                        className="mr-2"
                      />
                      มอบหมายงานช่าง
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="assignmentType"
                        value="2"
                        checked={assignmentType === '2'}
                        onChange={(e) => setAssignmentType(e.target.value)}
                        className="mr-2"
                      />
                      ส่งซ่อมภายนอก
                    </label>
                    {assignmentType === '2' && isPtg && (
                      <div className="min-w-[180px]">
                        <Select
                          instanceId="repair-waiting-assign-po-type-select"
                          inputId="repair-waiting-assign-po-type-select-input"
                          isSearchable={false}
                          options={[
                            { value: '1', label: 'เปิด PO' },
                            { value: '0', label: 'ไม่เปิด PO' },
                          ]}
                          value={
                            externalPoType === '1'
                              ? { value: '1', label: 'เปิด PO' }
                              : { value: '0', label: 'ไม่เปิด PO' }
                          }
                          onChange={(opt) => {
                            const nextVal = (opt?.value as '1' | '0') || '1';
                            setExternalPoType(nextVal);
                            setSelectedOptions([]);
                            if (nextVal === '0') {
                              fetchSupplierData('');
                              setSupplierSearchValue('');
                            }
                          }}
                          styles={{
                            control: (base) => ({
                              ...base,
                              minHeight: 42,
                              borderRadius: 8,
                            }),
                            valueContainer: (base) => ({
                              ...base,
                              padding: '4px 12px',
                              overflow: 'visible',
                            }),
                            singleValue: (base) => ({
                              ...base,
                              overflow: 'visible',
                              paddingLeft: 4,
                              paddingTop: 2,
                              paddingBottom: 2,
                              lineHeight: '1.6',
                            }),
                            option: (base) => ({
                              ...base,
                              padding: '8px 14px',
                              lineHeight: '1.6',
                            }),
                            menu: (base) => ({
                              ...base,
                              zIndex: 200,
                            }),
                          }}
                          classNamePrefix="select"
                          className="text-sm"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              ''
            )}
            {!isViewMode ? (
              <div className="rounded-md border p-4">
                {assignmentType === '1' && (
                  <h2 className="mb-4 text-lg font-semibold">กำหนดผู้รับผิดชอบ</h2>)}
                <div className="mt-4">
                  {assignmentType === '1' && (
                    <div className="mb-2 relative z-100">
                      <label className="mb-1 block text-sm font-medium">
                        กำหนดผู้รับผิดชอบ
                        <span className="text-red-500">&nbsp;*</span>
                      </label>
                      {/* <select className="w-full rounded-md border border-gray-300 px-3 py-2">
                      <option value="นายผาสุข เลิศบัวบาน">นายผาสุข เลิศบัวบาน</option>
                    </select> */}
                      {/* {options.length > 0 && <UndertakerMultiSelect />} */}
                      {/* {options.length > 0 && ( */}
                      <Select
                        instanceId="repair-waiting-assign-select"
                        inputId="repair-waiting-assign-select-input"
                        isMulti
                        options={options}
                        value={selectedOptions}
                        onChange={handleMultiAssignChange}
                        onInputChange={handleUndertakerInputChange}
                        isLoading={isLoadingUndertakers}
                        classNamePrefix="select"
                        placeholder="เลือกผู้รับผิดชอบ..."
                        noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                        className="basic-multi-select"
                      />
                      {/* )} */}
                    </div>
                  )}
                  {/* บริษัท/ร้านซ่อม (แสดงเมื่อไม่ใช่ PTG หรือเลือกส่งซ่อมภายนอกแบบ ไม่เปิด PO) */}
                  {showExternalSupplierSelect && (
                    <div className="mb-2 relative z-100">
                      <label className="mb-1 block text-sm font-medium">
                        บริษัท/ร้านซ่อม
                        <span className="text-red-500">&nbsp;*</span>
                      </label>
                      <Select
                        instanceId="repair-waiting-assign-supplier-select"
                        inputId="repair-waiting-assign-supplier-select-input"
                        isMulti
                        options={supplierOptions}
                        value={selectedOptions}
                        onChange={handleMultiAssignChange}
                        onInputChange={handleSupplierInputChange}
                        isLoading={isLoadingSuppliers}
                        classNamePrefix="select"
                        placeholder="เลือกบริษัท/ร้านซ่อม..."
                        noOptionsMessage={() => 'ไม่พบข้อมูลบริษัท/ร้านซ่อม'}
                        className="basic-multi-select"
                      />
                    </div>
                  )}
                  {/* การวินิจฉัย */}
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      การวินิจฉัย <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="กรอกรายละเอียด..."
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
                      value={repairOrder}
                      onChange={(e) => setRepairOrder(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="กรอกรายละเอียด..."
                      required
                    />
                  </div>
                  {assignmentType === '1' && (
                    <>
                      <div className="mb-2 md:col-span-2">
                        <label
                          className="inline-flex items-center font-medium"
                          style={{ cursor: 'pointer' }}
                        >
                          <input
                            type="checkbox"
                            checked={isBackdate}
                            onChange={(e) => setIsBackdate(e.target.checked)}
                            className="mr-2"
                            style={{ cursor: 'pointer' }}
                          />
                          แจ้งซ่อมย้อนหลัง
                        </label>
                      </div>
                      <div className="mb-2 md:col-span-2 flex gap-2 relative z-50">
                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            กำหนดวันเริ่มงาน <span className="text-red-500">*</span>
                          </label>
                          <DateThaiPicker
                            key={selectedDate || 'empty-date'}
                            selectedDate={selectedDate}
                            onDateChange={setSelectedDate}
                            clearable={false}
                            isRequired
                            minDate={isBackdate ? undefined : dayjs().format('YYYY-MM-DD')}
                            maxDate={isBackdate ? undefined : MAX_ASSIGNABLE_DATE}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            เวลาเริ่มงาน <span className="text-red-500">*</span>
                          </label>
                          <div className="flex gap-2 items-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={2}
                              value={startHour}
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
                                setStartHour(raw);
                              }}
                              onBlur={() => {
                                const padded = startHour.padStart(2, '0');
                                setStartHour(padded);
                              }}
                              className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                            />
                            <span>:</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={2}
                              value={startMinute}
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
                                setStartMinute(raw);
                              }}
                              onBlur={() => {
                                const padded = startMinute.padStart(2, '0');
                                setStartMinute(padded);
                              }}
                              className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                            />
                            <span>น.</span>
                            <button
                              type="button"
                              className="ml-2 rounded bg-blue-500 hover:bg-blue-600 px-3 py-1 text-xs text-white"
                              onClick={() => {
                                const now = dayjs();
                                setStartHour(now.format('HH'));
                                setStartMinute(now.format('mm'));
                                setSelectedDate(now.format('YYYY-MM-DD'));
                              }}
                              title="เลือกวันและเวลาปัจจุบัน"
                            >
                              ปัจจุบัน
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 relative ">
                        <div className="mb-2 md:col-span-2 relative ">
                          <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
                            <div>
                              <label className="mb-1 block text-sm font-medium">
                                เวลาที่ใช้ทั้งหมด <span className="text-red-500">*</span>
                              </label>
                              <div className="flex gap-2 items-center">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={usedHour}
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
                                    setUsedHour(raw);
                                  }}
                                  onBlur={() => {
                                    const padded = usedHour.padStart(2, '0');
                                    setUsedHour(padded);
                                  }}
                                  className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                                />
                                <span>ชั่วโมง</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={usedMinute}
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
                                    setUsedMinute(raw);
                                  }}
                                  onBlur={() => {
                                    const padded = usedMinute.padStart(2, '0');
                                    setUsedMinute(padded);
                                  }}
                                  className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                                />
                                <span>นาที</span>
                              </div>
                            </div>
                            <div>
                              <div className="mb-1 text-sm text-red-500">
                                กรณีติดช่วงเวลาพักกรุณาระบุจำนวน ชม. ที่พัก
                              </div>
                              <div className="flex gap-2 items-center h-[42px]">
                                <label
                                  className="inline-flex items-center font-medium"
                                  style={{ cursor: 'pointer' }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isDeductBreak}
                                    onChange={(e) => {
                                      setIsDeductBreak(e.target.checked);
                                      setBreakHour('00');
                                    }}
                                    className="mr-2"
                                    style={{ cursor: 'pointer' }}
                                  />
                                  หักเวลาพักออก
                                </label>
                                {isDeductBreak && (
                                  <>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={2}
                                      value={breakHour}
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
                                        setBreakHour(raw);
                                      }}
                                      onBlur={() => {
                                        const padded = breakHour.padStart(2, '0');
                                        setBreakHour(padded);
                                      }}
                                      className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
                                    />
                                    <span>ชั่วโมง</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div>
                        {selectedProblems.length > 0 && (
                          <div>
                            วันเวลาที่คาดการณ์จะเสร็จงาน :{' '}
                            {dayjs(
                              `${selectedDate} ${startHour.padStart(2, '0')}:${startMinute.padStart(
                                2,
                                '0',
                              )}`,
                            )
                              .add(Number(usedHour) || 0, 'hour')
                              .add(Number(usedMinute) || 0, 'minute')
                              .add(isDeductBreak ? Number(breakHour) || 0 : 0, 'hour')
                              .format('DD/MM/YYYY HH:mm')}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  {/* <button type="button" className="mt-2 rounded-md bg-blue-500 px-4 py-2 text-white"> */}
                  <button
                    type="submit"
                    className={`mt-2 rounded-md px-4 py-2 text-white ${selectedProblems.length > 0 &&
                      (!isAssigneeRequired || selectedOptions.length > 0) &&
                      diagnosis &&
                      repairOrder &&
                      (assignmentType === '2' || // ส่งซ่อมภายนอกไม่ต้องตรวจสอบเวลา
                        (selectedTime && ((usedHour && parseInt(usedHour) > 0) || (usedMinute && parseInt(usedMinute) > 0))))
                      ? 'bg-blue-500 hover:bg-blue-600'
                      : 'bg-gray-400 cursor-not-allowed'
                      }`}
                    disabled={
                      selectedProblems.length === 0 ||
                      (isAssigneeRequired && selectedOptions.length === 0) ||
                      !diagnosis ||
                      !repairOrder ||
                      (assignmentType === '1' && (
                        !selectedTime ||
                        (usedHour.trim() === '' && usedMinute.trim() === '') ||
                        (parseInt(usedHour) === 0 && parseInt(usedMinute) === 0)
                      ))
                    }
                  >
                    [+] บันทึก
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                  <div className="mt-4">
                    {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
                    <div className="overflow-x-auto">
                      <table className="w-max min-w-full text-sm table-fixed">
                        <thead>
                          <tr>
                            <th className="border bg-gray-200 p-2 text-center w-8">ลำดับ</th>
                            <th className="border bg-gray-200 p-2 text-center">เลขแจ้งซ่อม</th>
                            <th className="border bg-gray-200 p-2 text-center max-w-[220px] w-[240px] whitespace-nowrap">
                              เลขทะเบียนรถ/เลขเครื่องยนต์
                            </th>
                            <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">
                              รายละเอียดของปัญหาที่แจ้งซ่อม
                            </th>
                            <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">
                              การวินิจฉัย
                            </th>
                            <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">
                              คำสั่งให้ดำเนินการซ่อม
                            </th>
                            <th className="border bg-gray-200 p-2 text-center">
                              วันที่เริ่ม
                            </th>
                            <th className="border bg-gray-200 p-2 text-center">
                              เสร็จสิ้นภายในวันที่
                            </th>
                            <th className="border bg-gray-200 p-2 text-center max-w-[160px] w-[180px]">
                              ผู้รับผิดชอบ
                            </th>
                            <th className="border bg-gray-200 p-2 text-center max-w-[200px] w-[220px]">
                              บริษัท/ร้านซ่อม
                            </th>
                            <th className="border bg-gray-200 p-2 text-center w-12 sticky right-0 bg-white z-10">
                              ลบ
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {(Array.isArray(assignList) ? assignList : [])
                            .filter((item) => item.serviceStatus_id !== 5)
                            .length > 0 ? (
                            (Array.isArray(assignList) ? assignList : [])
                              .filter((item) => item.serviceStatus_id !== 5)
                              .map((item, index) => (
                                console.log(item, "item"),
                                <tr key={item.serviceReq_assignList_id || `assign-${index}`}>
                                  <td className="border p-2 align-top text-center">{index + 1}</td>
                                  <td className="border p-2 align-top">
                                    <div style={{ lineHeight: '1.2', margin: 0, padding: 0 }}>
                                      <a
                                        href={`/repair-service-records/tracking/${item.ticket_no}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          textDecoration: 'underline',
                                          color: '#0070f3',
                                          display: 'inline-block',
                                          lineHeight: '1.2',
                                          margin: 0,
                                          padding: 0,
                                        }}
                                      >
                                        {item.ticket_no ?? '-'}
                                      </a>
                                      <br />
                                      <span
                                        style={{
                                          color: '#0070f3',
                                          lineHeight: '1.2',
                                          display: 'inline-block',
                                          margin: 0,
                                          padding: 0,
                                        }}
                                      >
                                        {item.ticket_no_assign ?? ''}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="border p-2 align-top max-w-[220px] w-[240px] break-all break-words whitespace-pre-line">
                                    {item?.serviceReq_assignList?.map((assign: any, idx: number) => (
                                      <div key={idx}>
                                        <strong>ทะเบียน:</strong> {assign?.xVehicleID_c ?? '-'}
                                        <br />
                                        <strong>อุปกรณ์:</strong> {assign?.EquipDescription ?? '-'}
                                        <br />
                                        <strong>ผู้รับผิดชอบ:</strong> {assign?.EquipEmpCode ?? '-'}
                                        {idx < item.serviceReq_assignList.length - 1 && (
                                          <hr className="my-2 border-t border-gray-200" />
                                        )}
                                      </div>
                                    ))}
                                  </td>
                                  <td className="border p-2 align-top max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">
                                    {item?.serviceReq_assignList?.map((assign: any, idx: number) => (
                                      <div key={idx} className="mb-2">
                                        <div>{assign?.problem_detail}</div>

                                        {/* แสดง bullet list ถ้ามี repair_list */}
                                        {Array.isArray(assign.repair_list) &&
                                          assign.repair_list.length > 0 && (
                                            <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                              {assign.repair_list.map((r: any, i: number) => (
                                                <li key={i}>{r.repair_list_name}</li>
                                              ))}
                                            </ul>
                                          )}

                                        {/* คั่นรายการ */}
                                        {idx < item.serviceReq_assignList.length - 1 && (
                                          <hr className="my-2 border-t border-gray-200" />
                                        )}
                                      </div>
                                    ))}
                                  </td>
                                  <td className="border p-2 align-top max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">
                                    {item?.diagnosis}
                                  </td>
                                  <td className="border p-2 align-top max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">
                                    {item?.carry_out_repairs}
                                  </td>
                                  <td className="border p-2 align-top break-all break-words whitespace-pre-line text-center">
                                    {item?.assigned_date}
                                  </td>
                                  <td className="border p-2 align-top break-all break-words whitespace-pre-line text-center">
                                    {item?.supplier_list && item.supplier_list.length > 0 ? '' : item?.estimate_date}
                                  </td>
                                  <td className="border p-2 align-top max-w-[160px] w-[180px] break-all break-words whitespace-pre-line">
                                    <div className="overflow-x-auto">
                                      {item?.staff_list
                                        ?.map(
                                          (staff: any) =>
                                            `${staff.firstName_th} ${staff.lastName_th}`,
                                        )
                                        .join(', ')}
                                    </div>
                                  </td>
                                  <td className="border p-2 align-top max-w-[200px] w-[220px] break-all break-words whitespace-pre-line">
                                    <div className="overflow-x-auto">
                                      {item?.supplier_list
                                        ?.map((supplier: any) => supplier.supplier_name)
                                        .join(', ')}
                                    </div>
                                  </td>
                                  <td className="border p-2 sticky right-0 bg-white z-10">
                                    <TableActions
                                      id={item?.serviceReqAssign_id}
                                      onDelete={(id) => handleDeleteAssign(id)}
                                    />
                                  </td>
                                </tr>
                              ))
                          ) : (
                            <tr key="no-data">
                              <td
                                colSpan={11}
                                className="border p-4 text-center relative z-[-10] opacity-100"
                              >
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
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
            )}
          </div>

          {!isViewMode ? (
            <div className="flex justify-end space-x-4 border-t pt-6">
              {/* <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
            >
              {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
            </button> */}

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
        key={
          (selectedRecord as any)?.ticket_no_assign
          || (selectedRecord as any)?.ticket_no
          || 'no-ticket'
        }
        isOpen={isOpenPrint}
        onClose={() => setIsOpenPrint(false)}
        data={{
          section1: {
            type: (selectedRecord as any)?.ticket_no_assign ? 2 : 1,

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

            // ใช้ ticket_no_assign ถ้ามี ไม่งั้น fallback ไป ticket_no เดิม
            ticket_no: (selectedRecord as any)?.ticket_no_assign
              ? (selectedRecord as any).ticket_no_assign
              : (selectedRecord as any)?.ticket_no || '-',

            // เก็บช่องนี้ไว้เผื่อ Template ภายใน PrintModal_V2 ต้องการแยกแสดง
            ticket_no_assign: (selectedRecord as any)?.ticket_no_assign || '-',
            ticket_no_assign_origin: (selectedRecord as any)?.ticket_no_assign || null,

            ticket_no_assign_alt: (selectedRecord as any)?.ticket_no_assign || undefined,

            // วันเวลาจาก assignment ถ้ามี (จะถูก set ตอน proceedPrintWithAssign)
            assigned_date: (selectedRecord as any)?.assigned_date || selectedRecord?.assigned_date || '-',
            estimate_date: (selectedRecord as any)?.estimate_date || selectedRecord?.estimate_date || '-',

            status: selectedRecord?.status || '-',

            // รายการงาน แทนที่ด้วยของ assignment ที่เลือกถ้ามี
            serviceReq_assignList: Array.isArray((selectedRecord as any)?.serviceReq_assignList)
              ? (selectedRecord as any).serviceReq_assignList
              : [],

            diagnosis: (selectedRecord as any)?.diagnosis ?? selectedRecord?.diagnosis ?? '-',
            carry_out_repairs: (selectedRecord as any)?.carry_out_repairs ?? selectedRecord?.carry_out_repairs ?? '-',

            serviceReq_date: selectedRecord?.serviceReq_date || '-',
            staff_list: Array.isArray((selectedRecord as any)?.staff_list)
              ? (selectedRecord as any).staff_list.map((staff: any) => `${staff.firstName_th} ${staff.lastName_th}`)
              : [],
          },
          section2: dataPrint,
        }}
      />
    </div>
  );
}
