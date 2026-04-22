'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Radio from '@/components/form/input/Radio';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import Star from '@/components/ui/badges/StarDisplay';
import { showApiErrorAlert } from '@/utils/errorHandler';
import callApi, { API_BASE_URL } from '@/services/api';
import Select, { MultiValue } from 'react-select';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import ShowImage from '@/app/(admin)/(maintenance-installation)/repair-service-waiting-approve/ShowImage';
import { Image } from 'antd';
import { RowData } from '@/components/ui/table/DataTable';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { useAuth } from '@/context/auth/AuthContext';

dayjs.extend(customParseFormat);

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
  ticket_no_assign: string;
  is_retroact: number;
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

interface Part {
  company_id?: string;
  id?: string;
  part_code: string;
  part_name: string;
  status: number;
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
interface UnderTakerOption {
  value: string;
  label: string;
  running_no: number;
}
export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const isEditMode = id !== 'new';
  const searchParams = useSearchParams();
  const isViewMode = searchParams?.get('mode') === 'view';
  const isViewModeType = searchParams?.get('type') === 'external';
  const assignNoFromQuery = searchParams?.get('no');
  const { user } = useAuth();

  const [workNotes, setWorkNotes] = useState<
    Array<{
      date: string;
      startHour: string;
      startMinute: string;
      endHour: string;
      endMinute: string;
      duration: string;
      detail: string;
      remark: string;
      image_name?: any[];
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
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [mainData, setMainData] = useState<ServiceReqData>();
  // const [assignList, setAssignList] = useState<any[]>([]);
  const [assignList, setAssignList] = useState<any>({});
  const [urlID, setUrlID] = useState<string | null>(null);
  const [userData, setUserData] = useState<User>();
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
  const [departmentData, setDepartmentData] = useState<Department>();
  const [partData, setPartData] = useState<Part>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [companyData, setCompanyData] = useState<Company>();
  const [assignedDate, setAssignedDate] = useState<string>('');
  const [estimateDate, setEstimateDate] = useState<string>('');

  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [operationalDetails, setOperationalDetails] = useState('');
  const [repairOrder, setRepairOrder] = useState('');
  const [typeOptions, setTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const [status, setStatus] = useState<string>('8');
  const statusOptions = [
    { value: '8', label: 'ส่งซ่อมภายนอก' },
    { value: '4', label: 'ดำเนินการเสร็จแล้ว' },
    { value: '7', label: 'รออนุมัติพักใบงาน' },
    { value: '9', label: 'รออนุมัติคืนงาน' },
    { value: '11', label: 'รออนุมัติปิดใบแจ้งซ่อม' },
  ];
  const [typeOption, setTypeOption] = useState<string>('1');
  // const typeOptions = [
  //   { value: '1', label: 'การติดตั้ง' },
  //   { value: '2', label: 'ซ่อมแซม' },
  //   { value: '3', label: 'แก้ไข' },
  //   { value: '4', label: 'ตรวจสอบ' },
  //   { value: '5', label: 'บำรุงรักษา' },
  // ];
  // const responsibleOptions = assignList?.staff_list?.map((staff: any) => ({
  //   value: staff.user_id,
  //   label: `${staff.firstName_th} ${staff.lastName_th}`,
  //   running_no: staff.running_no
  // })) || [];
  // const supplierOptions = assignList?.supplier_list?.map((supplier: any) => ({
  //   value: supplier.user_id,
  //   label: `${supplier.supplier_name}`,
  // })) || [];

  const [responsibleOptions, setResponsibleOptions] = useState<UnderTakerOption[]>([]);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [dataPrint, setDataPrint] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  useEffect(() => {
    if (!assignList) return;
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

    if (assignList.serviceStatus_id !== undefined && assignList.serviceStatus_id !== null) {
      setStatus(String(assignList.serviceStatus_id)); // '4'
    } else if (assignList.status) {
      /* หรือ map จากข้อความไทย → value */
      const matched = statusOptions.find((o) => o.label === assignList.status);
      if (matched) setStatus(matched.value); // '4'
    }

    /* ประเภทบริการ (ถ้ามี) */
    if (assignList.serviceType_id !== undefined && assignList.serviceType_id !== null) {
      setTypeOption(String(assignList.serviceType_id)); // '2' ฯลฯ
    }
  }, [assignList]);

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

  //   setProblemDetails([
  //     {
  //       id: 1,
  //       equipment: {
  //         registrationNumber: 'กฉ 4488 นศ',
  //         engineNumber: 'C7-11',
  //         equipmentType: 'เก๋ง',
  //         phoneNumber: '081-123-4567',
  //         brand: 'Toyota',
  //         model: 'Camry',
  //         employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
  //         name: 'พขร.วิมล ไชยศร',
  //       },
  //       description: '',
  //       additionalDetails: 'เปลี่ยนถ่ายน้ำมันเครื่อง',
  //       attachments: ['เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค2.pdf'],
  //     },
  //   ]);
  // }, []);

  const [problemDetails, setProblemDetails] = useState<Problem[]>([
    {
      id: 1,
      equipment: {
        registrationNumber: 'กก-81 สุรินทร์',
        engineNumber: 'ENG-8888',
        equipmentType: 'รถเก๋ง',
        phoneNumber: '081-123-4567',
        brand: 'Toyota',
        model: 'Camry',
        employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
        name: 'ประกาศิต ศรีมุกดา',
      },
      description: '',
      additionalDetails: 'เปลี่ยนถ่ายของเหลว',
      attachments: ['เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค2.pdf'],
    },
  ]);

  const [selectedEquipment, setSelectedEquipment] = useState<string>('');
  const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
    }
  };

  const removeFile = (index: number | string) => {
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
    if (isEditMode) {
      fetchData();
      // fetchAssignList()
    }
    if (id) {
      fetchData();
      // fetchAssignList()
      setUrlID(id);
    }
    if (isEditMode && assignList?.serviceReqAssign_id) {
      fetchWorkNotes();
      fetchSuspensionList(assignList.serviceReqAssign_id);
    }
  }, [isEditMode, id, assignList?.serviceReqAssign_id]);

  const fetchServiceTypeOptions = async () => {
    try {
      const res = await callApi<any>(`${API_BASE_URL}/v1/servicetype/get-service-type-list`, 'GET');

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

  const fetchData = async () => {
    const res = await callApi<any>(
      `${API_BASE_URL}/v1/repair-service-assign-records/list?serviceReqAssign_id=${id}&is_assign_work=1`,
      // `${API_BASE_URL}/v1/repair-service-waiting-records/view/${id}`,
      'GET',
    );
    const list = res?.data ?? [];
    const matchedRow = assignNoFromQuery
      ? list.find((item: any) => item.ticket_no_assign === assignNoFromQuery)
      : null;
    const response = matchedRow || list[0];
    // const response = res?.data[0]
    if (response) {
      console.log('🔎 assign-work fetchData response', response);
      console.log('🔎 assign-work create_by / department_id', {
        create_by: response?.create_by,
        department_id: response?.department_id,
      });
      setFormattedCurrentDate(response?.create_date);
      const reqDateOnly = response?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);
      setAssignedDate(response?.assigned_date);
      setEstimateDate(response?.estimate_date);
      // setFormattedRequestDate(response?.serviceReq_date);
      handleSelectResult(response?.ticket_no);
      setMainData(response);
      if (response?.create_by) {
        fetchUserData(response?.create_by);
      }
      if (response?.department_id) {
        fetchDepartmentData(response?.department_id);
      }
      // if (id) {
      //   fetchServiceReqList(id)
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
    console.log('🔎 fetchUserData user_id', user_id);
    try {
      const responseEditData = await callApi<User>(
        `${API_BASE_URL}/v1/users/view-by-running-no/${user_id}`,
        'GET',
      );
      console.log('🔎 fetchUserData response', responseEditData);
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

  const fetchAssignList = async () => {
    try {
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?perPage=10&page=1&serviceReq_id=${id}`,
        'GET',
      );
      if (response?.data) {
        setAssignList(response.data);
      }
    } catch (error) {
      console.error('Error fetching assign list:', error);
    }
  };

  const fetchDepartmentData = async (id: string) => {
    try {
      console.log('🔎 fetchDepartmentData id', id);
      const responseDepartmentData = await callApi<Department>(
        `${API_BASE_URL}/v1/departments/view/${id}`,
        'GET',
      );
      console.log('🔎 fetchDepartmentData response', responseDepartmentData);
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
  const fetchPartData = async (id: string) => {
    try {
      console.log('🔎 fetchPartData id', id);
      const responsePartData = await callApi<Part>(`${API_BASE_URL}/v1/parts/view/${id}`, 'GET');
      console.log('🔎 fetchPartData response', responsePartData);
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
  const fetchSubDepartmentData = async (id: string) => {
    try {
      console.log('🔎 fetchSubDepartmentData id', id);
      const responseDepartmentData = await callApi<SubDepartment>(
        `${API_BASE_URL}/v1/subdepartment/view/${id}`,
        'GET',
      );
      console.log('🔎 fetchSubDepartmentData response', responseDepartmentData);
      setSubDepartmentData(responseDepartmentData);

      // setLoading(false);
    } catch (error) {
      console.error('Error loading user data:', error);
      // router.push('/users');
    }
  };

  const handleMultiAssignChange = (newValue: MultiValue<UnderTakerOption>) => {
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

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form data submitted:');

    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      // text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/assign-work');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/assign-work');
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="ปิดงานซ่อม"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'งานที่ได้รับมอบหมาย', 'ปิดงานซ่อม']}
        paths={['', '/assign-work']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="rounded-md border p-4 bg-[#cbf2ff]" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="mb-1 block text-sm font-medium"><span style={{ fontWeight: 'bold' }}>ใบแจ้งซ่อมเลขที่:</span> {assignList?.ticket_no_assign ? assignList?.ticket_no_assign : assignList?.ticket_no} {assignList?.is_retroact === 1 ? '[แจ้งซ่อมย้อนหลัง]' : ''}</label>
              <button
                type="button"
                onClick={() => handlePrint(assignList?.ticket_no_assign ? assignList?.ticket_no_assign : assignList?.ticket_no || '')}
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
                    readOnly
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
                    value={companyData?.company_name || userData?.company_name || ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={partData?.part_name || userData?.part_name || ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={departmentData?.department_name || userData?.department_name || ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={subDepartmentData?.subdepartment_name || userData?.subdepartment_name || ''}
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
                    <table className="w-full text-sm table-fixed">
                      <thead>
                        <tr>
                          {/* {isEditMode && (
                          <th className="border bg-gray-200 p-2 w-10"></th>
                        )} */}
                          <th className="border bg-gray-200 p-2 text-center w-8">ลำดับ</th>
                          <th className="border bg-gray-200 p-2 text-center min-w-[180px] w-1/4">
                            เลขทะเบียนรถ/เลขเครื่องยนต์
                          </th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[500px] w-1/2">
                            รายละเอียดของปัญหาที่แจ้งซ่อม
                          </th>
                          <th className="border bg-gray-200 p-2 text-center w-32">เอกสารแนบ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignList?.serviceReq_assignList?.length > 0 ? (
                          assignList.serviceReq_assignList.map((problem: any, index: number) => (
                            <tr key={problem.serviceReq_assignList_id || `assign-${index}`}>
                              <td className="border p-2 text-center w-8">{index + 1}</td>
                              <td className="border p-2 align-top min-w-[180px] w-1/4">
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
                                {/* {problem?.EquipEmpCode} */}
                              </td>
                              <td className="border p-2 align-top max-w-[500px] w-1/2 break-all break-words whitespace-pre-line">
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

            {isViewMode ? (
              <div className="mt-6 rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">ข้อมูลปิดงาน</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* บริษัท/ร้านซ่อม (แสดงรายละเอียดห้ามแก้) */}
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      ผู้รับผิดชอบ : <span className="text-red-500">*</span>
                    </label>
                    {isViewModeType ? (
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
                    ) : (
                      <Select
                        options={responsibleOptions}
                        value={selectedOptions}
                        isDisabled
                        classNamePrefix="select"
                        placeholder="ไม่พบข้อมูล"
                      />
                    )}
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
                      placeholder={assignList.diagnosis ? assignList.diagnosis : 'ไม่พบข้อมูล'}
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

                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      วัน/เวลา ที่เริ่มให้บริการ : <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      defaultValue={assignedDate}
                      readOnly
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      วัน/เวลา ที่บริการเสร็จ : <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      defaultValue={estimateDate}
                      readOnly
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  {assignList?.status != 'รออนุมัติคืนงาน' ? (
                    <>
                      <div className="mb-2 md:col-span-2">
                        <label className="mb-1 block text-sm font-medium">
                          ประเภทบริการ <span className="text-red-500">*</span>
                        </label>
                        <Select
                          value={typeOptions.find((o) => o.value === typeOption)}
                          options={typeOptions}
                          placeholder="ประเภทบริการ"
                          onChange={(opt) => opt && setTypeOption(opt.value)}
                          classNamePrefix="select"
                          isDisabled
                        />
                      </div>
                    </>
                  ) : (
                    <></>
                  )}
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      รายละเอียดการดำเนินงาน <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      value={assignList?.solution_detail}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      placeholder="กรอกรายละเอียด..."
                      disabled={true}
                      required
                    />{' '}
                  </div>
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      สถานะ <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={statusOptions.find((o) => o.value === status)}
                      options={statusOptions}
                      placeholder="สถานะ"
                      onChange={(opt) => opt && setStatus(opt.value)}
                      isDisabled
                      classNamePrefix="select"
                    />
                    {/* <select className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" disabled required>
                    <option value="ส่งซ่อมภายนอก">ดำเนินการเสร็จแล้ว</option>
                    <option value="ส่งซ่อมภายนอก">ส่งซ่อมภายนอก</option>
                  </select> */}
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
                              isDelete={false}
                              serviceReqAssign_id={assignList?.serviceReq_assignList_id}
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
            ) : (
              <div className="mt-6 rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">ข้อมูลปิดงาน</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* บริษัท/ร้านซ่อม (แสดงรายละเอียดห้ามแก้) */}
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      ผู้รับผิดชอบ : <span className="text-red-500">*</span>
                    </label>
                    {isViewModeType ? (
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
                    ) : (
                      <Select
                        options={responsibleOptions}
                        value={selectedOptions}
                        isDisabled
                        classNamePrefix="select"
                        placeholder="ไม่พบข้อมูล"
                      />
                    )}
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
                      placeholder={assignList.diagnosis ? assignList.diagnosis : 'ไม่พบข้อมูล'}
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

                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      วัน/เวลา ที่เริ่มให้บริการ : <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      defaultValue={assignedDate}
                      readOnly
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      วัน/เวลา ที่บริการเสร็จ : <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      defaultValue={estimateDate}
                      readOnly
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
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
                      isDisabled
                    />
                  </div>
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      รายละเอียดการดำเนินงาน <span className="text-red-500">*</span>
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
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      สถานะ <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={statusOptions.find((o) => o.value === status)}
                      options={statusOptions}
                      placeholder="สถานะ"
                      onChange={(option) => option && setStatus(option.value)}
                      isDisabled
                      classNamePrefix="select"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          {isViewMode && workNotes.length > 0 && (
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
                      {item?.image_name && item.image_name.length > 0 && (
                        <div className="flex flex-wrap gap-2" style={{ height: '50px' }}>
                          <Image.PreviewGroup>
                            {item.image_name.map((image: any, idx: number) => (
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
                    <div className="w-40 p-2 break-words whitespace-pre-line">{item.remark}</div>
                  </div>
                ))}
              </div>
              <div ref={workNotesEndRef}></div>
            </div>
          )}

          {/* รายการพักใบงาน */}
          {isViewMode && suspensionList.length > 0 && (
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
          {isViewMode && (
            <div className="grid mt-6 mb-6 grid-cols-1 gap-4 md:grid-cols-2">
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

          {!isViewMode ? (
            <div className="flex justify-end space-x-4 border-t pt-6">
              <button
                type="submit"
                className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
              >
                {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                ยกเลิก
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
