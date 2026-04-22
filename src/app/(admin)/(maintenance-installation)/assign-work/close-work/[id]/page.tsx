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
import { Modal } from '@/components/ui/modal';
import DateThaiPicker from '@/components/form/input/DateThaiPicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import ImageUpload from './component/ImageUpload';
import ShowImage from '../../../repair-service-waiting-approve/ShowImage';
import { Image } from 'antd';
import { RowData } from '@/components/ui/table/DataTable';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { useAuth } from '@/context/auth/AuthContext';
dayjs.extend(customParseFormat);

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

interface WorkNote {
  id: string;
  date: string;
  startHour: string;
  startMinute: string;
  endHour: string;
  endMinute: string;
  duration: string;
  detail: string;
  remark: string;
  image_name: any[];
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
  const [images, setImages] = useState<File[]>([]);
  const [imagesModal, setImagesModal] = useState<File[]>([]);
  const [checked, setChecked] = useState<number>(0);
  const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({
    name: 'John Doe',
    employeeId: '12345',
    position: 'Manager',
    department: 'IT',
    section: 'Development',
    division: 'Software',
    departmentGroup: '',
    company: 'บริษัท ผาทองทุ่งสง จำกัด',
  });
  const [currentDate, setCurrentDate] = useState<string>('');
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [assignedDate, setAssignedDate] = useState<string>('');
  const [estimateDate, setEstimateDate] = useState<string>('');
  const [reqCloseDate, setReqCloseDate] = useState<string>('');
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [ticketNoAssign, setTicketNoAssign] = useState<string>('');
  const [isRetroact, setIsRetroact] = useState<number>(0);
  const [ticketNo, setTicketNo] = useState<string>('');

  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [mainData, setMainData] = useState<ServiceReqData>();
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [repairOrder, setRepairOrder] = useState('');
  // const [assignList, setAssignList] = useState<any[]>([]);
  const [assignList, setAssignList] = useState<any>({});
  const [urlID, setUrlID] = useState<string | null>(null);
  const [userData, setUserData] = useState<User>();
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
  const [departmentData, setDepartmentData] = useState<Department>();
  const [partData, setPartData] = useState<Part>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [companyData, setCompanyData] = useState<Company>();
  const [status, setStatus] = useState<string>('11');
  const [operationalDetails, setOperationalDetails] = useState('');
  const [typeOptions, setTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const statusOptions = [
    { value: '8', label: 'ส่งซ่อมภายนอก' },
    { value: '4', label: 'ดำเนินการเสร็จแล้ว' },
    { value: '11', label: 'รออนุมัติปิดใบแจ้งซ่อม' },
  ];
  const [typeOption, setTypeOption] = useState<string>('');

  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  const [responsibleOptions, setResponsibleOptions] = useState<UnderTakerOption[]>([]);
  const [workNotes, setWorkNotes] = useState<WorkNote[]>([]);
  const workNotesEndRef = useRef<HTMLDivElement>(null);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [dataPrint, setDataPrint] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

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
        // label: `${supplier.supplier_name}`,
        label: `[${supplier?.supplier_code || '—'}] ${supplier?.supplier_name?.trim() || ''}`,
        running_no: supplier.running_no,
      }));
      setResponsibleOptions(options);
      setSelectedOptions(options);
    }
  }, [assignList]);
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
  }, [isEditMode, id]);

  useEffect(() => {
    fetchServiceTypeOptions();
  }, []);

  useEffect(() => {
    if (isEditMode && assignList?.serviceReqAssign_id) {
      fetchWorkNotes();
    }
  }, [isEditMode, assignList?.serviceReqAssign_id]);

  useEffect(() => {
    if (assignList?.solution_detail) {
      setOperationalDetails(assignList.solution_detail);
    }
  }, [assignList?.solution_detail]);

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

  const fetchData = async () => {
    const res = await callApi<any>(
      // `${API_BASE_URL}/v1/repair-service-waiting-records/view/${id}`,
      `${API_BASE_URL}/v1/repair-service-assign-records/list?serviceReqAssign_id=${id}&is_assign_work=1`,
      'GET',
    );
    const list = res?.data ?? [];
    const matchedRow = assignNoFromQuery
      ? list.find((item: any) => item.ticket_no_assign === assignNoFromQuery)
      : null;
    const response = matchedRow || list[0];
    // const response = res?.data[0]
    if (response) {
      setFormattedCurrentDate(response?.create_date);
      setTicketNoAssign(response?.ticket_no_assign);
      setIsRetroact(response?.is_retroact);
      setTicketNo(response?.ticket_no);
      const reqDateOnly = response?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);
      setAssignedDate(response?.assigned_date);
      setEstimateDate(response?.estimate_date);
      setReqCloseDate(response?.reqClose_date);
      if (response?.serviceType_id) {
        setTypeOption(response.serviceType_id.toString());
      }
      handleSelectResult(response?.ticket_no);
      setMainData(response);

      if (response?.create_by) {
        fetchUserData(response?.create_by);
      }
      if (response?.department_id) {
        fetchDepartmentData(response?.department_id);
      }
      // if (response?.serviceReq_id) {
      //   fetchServiceReqList(response?.serviceReq_id)
      // }
      setAssignList(response ?? {});
      // setData(response);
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

  const fetchAssignList = async () => {
    try {
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?perPage=10&page=1&serviceReqAssign_id=${id}`,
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

  const canSave = isEditMode && operationalDetails.trim() !== '' && typeOption.trim() !== '';

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // console.log('images', images);
    // return;
    if (typeOption.trim() === '') {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณาเลือกประเภทบริการ',
      });
      return;
    }
    if (operationalDetails.trim() === '') {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
      });
      return;
    }

    // ตรวจสอบว่ามีการบันทึกการปฏิบัติงานหรือไม่
    if (workNotes.length === 0) {
      const result = await Swal.fire({
        icon: 'warning',
        title: 'กรุณาบันทึกการปฏิบัติงาน',
        text: 'ก่อนปิดงาน กรุณาบันทึกการปฏิบัติงานอย่างน้อย 1 รายการ',
        confirmButtonText: 'บันทึกการปฏิบัติงาน',
        showCancelButton: true,
        cancelButtonText: 'ยกเลิก',
      });

      if (result.isConfirmed) {
        openNoteModal(true);
      }
      return;
    }

    try {
      // const payload = {
      //   serviceReqAssign_id: assignList?.serviceReqAssign_id,
      //   serviceType_id: typeOption,
      //   solution_detail: operationalDetails,
      // };
      const formData = new FormData();
      formData.append('serviceReqAssign_id', assignList?.serviceReqAssign_id);
      formData.append('serviceType_id', typeOption);
      formData.append('solution_detail', operationalDetails);
      // check images is array and is not empty
      if (Array.isArray(images) && images.length > 0) {
        images.forEach((file) => {
          formData.append('image_name[]', file);
        });
      }

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/close-repair-upload`,
        'POST',
        formData,
      );

      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: `${isEditMode ? 'แก้ไข' : 'บันทึก'}การปิดงานซ่อมเรียบร้อยแล้ว`,
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          fetchServiceReqList(id);
          fetchAssignList();
          setDiagnosis('');
          setRepairOrder('');
          setSelectedOptions([]);
          router.push('/assign-work');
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
    // .then(() => {
    //   // Navigate back to the list page
    //   router.push('/assign-work');
    // });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/assign-work');
  };

  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isFromCloseWork, setIsFromCloseWork] = useState(false); // เพิ่ม state เพื่อติดตามว่ามาจากการปิดงานหรือไม่
  // เพิ่ม useState สำหรับ modal
  // const [noteDate, setNoteDate] = useState(() => {
  //   const now = new Date();
  //   const day = String(now.getDate()).padStart(2, '0');
  //   const month = String(now.getMonth() + 1).padStart(2, '0');
  //   const year = now.getFullYear() + 543;
  //   return `${day}/${month}/${year}`;
  // });
  const [noteDate, setNoteDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [workNote, setWorkNote] = useState('');
  const [noteRemark, setNoteRemark] = useState('');
  const [duration, setDuration] = useState('');
  const [durationError, setDurationError] = useState('');

  const [startHour, setStartHour] = useState('00');
  const [startMinute, setStartMinute] = useState('00');
  const [endHour, setEndHour] = useState('00');
  const [endMinute, setEndMinute] = useState('00');
  const [timeTouched, setTimeTouched] = useState(false);

  // ฟังก์ชันเคลียร์ค่าทั้งหมดใน modal
  function clearNoteModalState() {
    setStartHour('00');
    setStartMinute('00');
    setEndHour('00');
    setEndMinute('00');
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

    if (startHour && startMinute && endHour && endMinute) {
      const sh = parseInt(startHour, 10);
      const sm = parseInt(startMinute, 10);
      const eh = parseInt(endHour, 10);
      const em = parseInt(endMinute, 10);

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
    startHour,
    startMinute,
    endHour,
    endMinute,
    timeTouched,
    noteDate,
    nowMinutes, // ให้ re-run เมื่อเวลาปัจจุบันเดิน
  ]);

  const openNoteModal = (fromCloseWork = false) => {
    setIsFromCloseWork(fromCloseWork);
    setIsNoteModalOpen(true);
  };
  const closeNoteModal = () => {
    setIsNoteModalOpen(false);
    setIsFromCloseWork(false);
    clearNoteModalState();
  };
  // const handleSaveWorkNote = () => {
  //   setWorkNotes(prev => [
  //     ...prev,
  //     {
  //       date: noteDate,
  //       startHour,
  //       startMinute,
  //       endHour,
  //       endMinute,
  //       duration,
  //       detail: workNote,
  //       remark: noteRemark,
  //     }
  //   ]);
  //   setIsNoteModalOpen(false);
  //   clearNoteModalState();
  //   setTimeout(() => {
  //     workNotesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  //   }, 100); // รอให้ render เสร็จก่อน
  // };
  const handleSaveWorkNote = async () => {
    // const workingDate = dayjs(noteDate, 'DD/MM/YYYY').subtract(543, 'year').format('YYYY-MM-DD');
    const workingDate = dayjs(noteDate).format('YYYY-MM-DD');
    const timesStart = `${startHour.padStart(2, '0')}:${startMinute.padStart(2, '0')}:00`;
    const timesEnd = `${endHour.padStart(2, '0')}:${endMinute.padStart(2, '0')}:00`;

    const diffMinutes =
      parseInt(endHour) * 60 +
      parseInt(endMinute) -
      (parseInt(startHour) * 60 + parseInt(startMinute));

    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    const totalTimes = parseFloat(`${hours}.${minutes.toString().padStart(2, '0')}`);

    // const payload = {
    //   serviceReq_assign: assignList?.serviceReqAssign_id,
    //   working_date: workingDate,
    //   times_start: timesStart,
    //   times_end: timesEnd,
    //   total_times: totalTimes,
    //   descriptions: workNote.trim(),
    //   remark: noteRemark.trim(),
    //   serviceReq_id: assignList?.serviceReq_id,
    //   serviceReqList: assignList?.serviceReq_assignList?.map((item: any) => item.running_no) || [],
    // };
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
    // formData.append('image_name', imagesModal);
    if (Array.isArray(imagesModal) && imagesModal.length > 0) {
      imagesModal.forEach((file) => {
        formData.append('image_name[]', file);
      });
    }

    try {
      await callApi<any>(`${API_BASE_URL}/v1/assign-task/insert`, 'POST', formData);
      await fetchWorkNotes();
      closeNoteModal();

      // หากมาจากการปิดงาน ให้ทำการปิดงานต่อทันที
      if (isFromCloseWork) {
        await handleCloseWorkAfterNote();
      } else {
        setTimeout(() => {
          workNotesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกบันทึกการปฏิบัติงานได้',
      });
      console.error(err);
    } finally {
      // imagesModal
      setImagesModal([]);
    }
  };

  // ฟังก์ชันสำหรับทำการปิดงานหลังจากบันทึกการปฏิบัติงานเสร็จ
  const handleCloseWorkAfterNote = async () => {
    if (typeOption.trim() === '') {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณาเลือกประเภทบริการ',
      });
      return;
    }
    if (operationalDetails.trim() === '') {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
      });
      return;
    }
    try {
      const formData = new FormData();
      formData.append('serviceReqAssign_id', assignList?.serviceReqAssign_id);
      formData.append('serviceType_id', typeOption);
      formData.append('solution_detail', operationalDetails);

      // check images is array and is not empty
      if (Array.isArray(images) && images.length > 0) {
        images.forEach((file) => {
          formData.append('image_name[]', file);
        });
      }

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/close-repair-upload`,
        'POST',
        formData,
      );

      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'บันทึกการปฏิบัติงานและการปิดงานซ่อมเรียบร้อยแล้ว',
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          fetchServiceReqList(id);
          fetchAssignList();
          setDiagnosis('');
          setRepairOrder('');
          setSelectedOptions([]);
          router.push('/assign-work');
        });
      } else {
        throw new Error('บันทึกไม่สำเร็จ');
      }
    } catch (error) {
      console.error('Close Work Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถปิดงานได้',
      });
    }
  };

  const fetchWorkNotes = async () => {
    try {
      const res = await callApi<any>(
        `${API_BASE_URL}/v1/assign-task/list?page=1&perPage=100&serviceReq_assign=${assignList?.serviceReqAssign_id}`,
        'GET',
      );
      const rows = res?.data || [];

      const formattedRows: WorkNote[] = rows.map((item: any) => {
        const formattedDate = item.working_date
          ? dayjs(item.working_date).add(543, 'year').format('DD/MM/YYYY')
          : '';

        const [sh, sm] = item.times_start?.split(':') || ['00', '00'];
        const [eh, em] = item.times_end?.split(':') || ['00', '00'];

        const h = Math.floor(item.total_times);
        const m = Math.round((item.total_times - h) * 100);
        const durationText = `${h} ชั่วโมง ${m} นาที`;

        return {
          id: String(item.serviceReq_assignTask_id),
          date: formattedDate,
          startHour: sh,
          startMinute: sm,
          endHour: eh,
          endMinute: em,
          duration: durationText,
          detail: item.descriptions,
          remark: item.remark,
          image_name: item.image_name,
        };
      });

      setWorkNotes(formattedRows);
    } catch (error) {
      console.error('Error fetching work notes:', error);
    }
  };

  function isValidTime(h: string, m: string, isEnd = false) {
    if (h === '' || m === '') return false;
    const hh = parseInt(h, 10);
    const mm = parseInt(m, 10);
    if (isNaN(hh) || isNaN(mm)) return false;
    if (hh < 0 || hh > 23) return false;
    if (mm < 0 || mm > 59) return false;
    return true;
  }

  const handleImageChange = (e: { target: { name: string; value: any; files?: any[] } }) => {
    if (e.target.files && e.target.files.length > 0) {
      // เพิ่มรูปใหม่
      setImages((prev) => {
        const files = Array.isArray(e.target.value) ? e.target.value : [];
        const oldUrls = prev.filter((img) => typeof img === 'string');
        const oldFiles = prev.filter((img) => img instanceof File) as File[];
        const newFiles = files.filter(
          (file: File) => !oldFiles.some((f) => f.name === file.name && f.size === file.size),
        );
        return [...oldUrls, ...oldFiles, ...newFiles];
      });
    } else {
      // ลบรูป
      setImages(e.target.value);
    }
  };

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

  const handleDeleteWorkNote = async (taskId: string) => {
    const result = await Swal.fire({
      title: 'ยืนยันการลบ?',
      text: 'คุณต้องการลบบันทึกการปฏิบัติงานนี้หรือไม่',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#d33',
    });

    if (!result.isConfirmed) return;

    try {
      await callApi(`${API_BASE_URL}/v1/assign-task/delete/${taskId}`, 'DELETE');

      // refresh รายการ
      await fetchWorkNotes();

      Swal.fire({
        icon: 'success',
        title: 'ลบสำเร็จ',
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'ลบไม่สำเร็จ',
        text: 'กรุณาลองใหม่อีกครั้ง',
      });
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveImageModal = (index: number) => {
    setImagesModal((prev) => prev.filter((_, i) => i !== index));
  };

  // useEffect(() => {
  //   if (assignList?.image_name) {
  //     // ดึงเฉพาะ url string จากแต่ละ object
  //     const urls = assignList.image_name.map((item: any) => item.img);
  //     console.log(urls);
  //     setImages(urls);
  //   }
  // }, [assignList?.image_name]);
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
    <div className="p-6 bg-gray-100 min-h-screen">
      <PageBreadCrumb
        pageTitle="ปิดงานซ่อม"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'งานที่ได้รับมอบหมาย', 'ปิดงานซ่อม']}
        paths={['', '/assign-work']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="rounded-md border p-4 bg-[#cbf2ff]" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="mb-1 block text-sm font-medium">
                <span style={{ fontWeight: 'bold' }}>ใบแจ้งซ่อมเลขที่:</span>{' '}
                {ticketNoAssign ? ticketNoAssign : ticketNo}{' '}
                {isRetroact === 1 ? '[แจ้งซ่อมย้อนหลัง]' : ''}
              </label>
              <button
                type="button"
                onClick={() => handlePrint(ticketNoAssign ? ticketNoAssign : ticketNo || '')}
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
                    required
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
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      value={userData?.empCode || ''}
                      readOnly
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                    <input
                      type="text"
                      value={userData?.positions || ''}
                      readOnly
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                  <input
                    type="text"
                    value={companyData?.company_name || userData?.company_name || ''}
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={partData?.part_name || userData?.part_name || ''}
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={departmentData?.department_name || userData?.department_name || ''}
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={subDepartmentData?.subdepartment_name || userData?.subdepartment_name || ''}
                    readOnly
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">รายการที่ขอรับบริการ</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mt-4">
                  {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="border bg-gray-200 p-2">ลำดับ</th>
                        <th className="border bg-gray-200 p-2">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                        <th className="border bg-gray-200 p-2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                        <th className="border bg-gray-200 p-2">เอกสารแนบ</th>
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
                            <td className="border p-2">
                              {Array.isArray(problem.repair_list) &&
                                problem.repair_list.length > 0 && (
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
                            <td className="border p-2 text-sm">
                              {problem.attachments.length > 0 &&
                                problem.attachments.map((attachment, index) => (
                                  <div key={index} className="flex items-center justify-between">
                                    <span className="truncate py-1 text-sm font-medium text-gray-700">
                                      {attachment}
                                    </span>
                                  </div>
                                ))}
                            </td>
                          </tr>
                        ))}
                    </tbody> */}
                  </table>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">ข้อมูลปิดงาน</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* บริษัท/ร้านซ่อม (แสดงรายละเอียดห้ามแก้) */}
                {isViewModeType ? (
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      ผู้รับผิดชอบ : <span className="text-red-500">*</span>
                    </label>
                    <Select
                      isMulti
                      options={responsibleOptions}
                      value={responsibleOptions}
                      isDisabled
                      classNamePrefix="select"
                      placeholder="ไม่มีผู้รับผิดชอบ"
                      className="basic-multi-select"
                      noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                    />
                  </div>
                ) : (
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      ผู้รับผิดชอบ : <span className="text-red-500">*</span>
                    </label>
                    <Select
                      options={responsibleOptions}
                      value={selectedOptions}
                      isDisabled
                      classNamePrefix="select"
                      placeholder="ไม่พบข้อมูล"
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
                      assignList?.carry_out_repairs ? assignList?.carry_out_repairs : 'ไม่พบข้อมูล'
                    }
                    disabled
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        วัน/เวลา ที่เริ่มให้บริการ : <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        defaultValue={assignedDate}
                        readOnly
                        className="w-full max-w-[220px] rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">
                        วัน/เวลา ที่บริการเสร็จ : <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        defaultValue={estimateDate}
                        readOnly
                        className="w-full max-w-[220px] rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">วัน/เวลา ขอปิดงาน :</label>
                      <input
                        type="text"
                        // defaultValue={reqCloseDate}
                        value={dayjs().format('DD/MM/YYYY HH:mm')}
                        readOnly
                        className="w-full max-w-[220px] rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100"
                      />
                    </div>
                  </div>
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
                  {/* <select className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" required>
                    <option value="1">การติดตั้ง</option>
                    <option value="2">ซ่อมแซม</option>
                    <option value="3">แก้ไข</option>
                    <option value="4">ตรวจสอบ</option>
                    <option value="5">บำรุงรักษา</option>
                  </select> */}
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
                    required
                  />
                </div>
                <div className="mb-2 md:col-span-2">
                  {/* <label className="mb-1 block text-sm font-medium">
                    รูปภาพ :
                  </label>
                  <input type="file" className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /> */}
                  <ImageUpload
                    insertData={images}
                    handleInputChange={handleImageChange}
                    onRemoveImage={handleRemoveImage}
                  />
                </div>
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">รูปภาพที่เคยเลือก :</label>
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
                  {/* <select className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" required>
                    <option value="ส่งซ่อมภายนอก">ดำเนินการเสร็จแล้ว</option>
                    <option value="ส่งซ่อมภายนอก">ส่งซ่อมภายนอก</option>
                  </select> */}
                </div>
              </div>
            </div>

            {workNotes.length > 0 && (
              <div className="mt-6 rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">บันทึกการปฏิบัติงาน</h2>
                {/* แทนที่ตารางด้วย div + flex */}
                <div className="w-full text-sm border rounded overflow-y-auto max-h-80">
                  {/* หัวตาราง */}
                  <div className="flex bg-gray-100 font-medium border-b">
                    <div className="w-28 flex-none p-2 border-r text-center">วันที่</div>
                    <div className="w-20 flex-none p-2 border-r text-center">เวลาเริ่ม</div>
                    <div className="w-20 flex-none p-2 border-r text-center">เวลาสิ้นสุด</div>
                    <div className="w-30 flex-none p-2 border-r text-center">รวมเวลา</div>
                    <div className="flex-1 p-2 border-r text-center">รายละเอียด</div>
                    <div className="w-40 flex-none border-r p-2 text-center">หมายเหตุ</div>
                    {!isViewMode && <div className="w-24 flex-none p-2 text-center">ดำเนินการ</div>}
                  </div>
                  {/* ข้อมูลแต่ละแถว */}
                  {workNotes.map((item, idx) => {
                    console.log('item?.image_name', item?.image_name);
                    return (
                      <div className="flex border-b last:border-b-0" key={idx}>
                        <div className="w-28 flex-none p-2 border-r text-center">{item.date}</div>
                        <div className="w-20 flex-none p-2 border-r text-center">
                          {item.startHour}:{item.startMinute}
                        </div>
                        <div className="w-20 flex-none p-2 border-r text-center">
                          {item.endHour}:{item.endMinute}
                        </div>
                        <div className="w-30 flex-none p-2 border-r text-center">
                          {item.duration}
                        </div>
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
                        <div className="w-40 flex-none border-r p-2 break-words whitespace-pre-line">
                          {item.remark}
                        </div>
                        {!isViewMode && (
                          <div className="w-24 flex-none p-2 flex items-center justify-center">
                            <Tooltip content="ลบ">
                              <button
                                type="button"
                                onClick={() => handleDeleteWorkNote(item.id)}
                                className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white"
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
                        )}
                      </div>
                    );
                  })}
                  <div ref={workNotesEndRef}></div>
                </div>
              </div>
            )}
          </div>

          {!isViewMode && (
            <div className="flex justify-end space-x-4 border-t pt-6">
              <button
                type="button"
                onClick={() => openNoteModal(false)}
                className="flex items-center rounded-lg border border-gray-300 bg-green-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-green-400"
              >
                บันทึกการปฏิบัติงาน
              </button>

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
                {isEditMode ? 'บันทึกปิดงาน' : 'บันทึก'}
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
          )}
        </form>
      </div>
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
            // <input
            //   type="text"
            //   value={noteDate}
            //   readOnly
            //   className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-100"
            // />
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
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = startHour.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 23) num = 23;
                  setStartHour(num.toString().padStart(2, '0'));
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
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = startMinute.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 59) num = 59;
                  setStartMinute(num.toString().padStart(2, '0'));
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
                value={endHour}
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
                  setEndHour(raw);
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = endHour.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 23) num = 23;
                  setEndHour(num.toString().padStart(2, '0'));
                }}
                className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm text-center"
              />
              <span>:</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={endMinute}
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
                  setEndMinute(raw);
                  setTimeTouched(true);
                }}
                onBlur={() => {
                  let val = endMinute.padStart(2, '0');
                  let num = parseInt(val, 10);
                  if (isNaN(num) || num < 0) num = 0;
                  if (num > 59) num = 59;
                  setEndMinute(num.toString().padStart(2, '0'));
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
          {/* <label className="block text-sm font-medium">รูปภาพ :</label> */}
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
              !isValidTime(startHour, startMinute) ||
              !isValidTime(endHour, endMinute)
            }
            className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition  ${!workNote.trim() ||
              !timeTouched ||
              !!durationError ||
              !isValidTime(startHour, startMinute) ||
              !isValidTime(endHour, endMinute)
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
