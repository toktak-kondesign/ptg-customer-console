'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { AsyncPaginate, type LoadOptions } from 'react-select-async-paginate';
import { MultiValue } from 'react-select';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import { useAuth } from '@/context/auth/AuthContext';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import { RowData } from '@/components/ui/table/DataTable';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';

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
  supplier_name: string | null;
  supplier_id: string | null;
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
  is_assign: number;
  problem_detail: string;
  repair_list?: { hour: string; minute: string }[];
  empName: string;
  latest_mileage: number | null;
  actual_mileage: number | null;
  working_hours: number | null;
}

interface UndertakerMultiSelect {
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
export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const isEditMode = id !== 'new';
  const { user } = useAuth();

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

  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [options, setOptions] = useState<UndertakerMultiSelect[]>([]);
  const [companyData, setCompanyData] = useState<Company>();
  const [partData, setPartData] = useState<Part>();
  const [userData, setUserData] = useState<User>();
  const [departmentData, setDepartmentData] = useState<Department>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [selectedOptions, setSelectedOptions] = useState<UndertakerMultiSelect[]>([]);
  const [attachedFiles, setAttachedFiles] = useState([
    {
      name: 'เอกสารประกอบ',
    },
  ]);
  const [assignList, setAssignList] = useState<any[]>([]);
  // const [assignList, setAssignList] = useState<any>({});
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
  const [selectedProblems, setSelectedProblems] = useState<number[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [repairOrder, setRepairOrder] = useState('');
  const [assignments, setAssignments] = useState<any[]>([]);
  const [urlID, setUrlID] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [hourInput, setHourInput] = useState<string>('00');
  const [minuteInput, setMinuteInput] = useState<string>('00');
  const [selectedTime, setSelectedTime] = useState<string>('00:00');
  const [ticketNo, setTicketNo] = useState<string>('');
  const [isRetroact, setIsRetroact] = useState<number>(0);
  const [ticketNoAssign, setTicketNoAssign] = useState<string>('');

  const [dataPrint, setDataPrint] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [mainData, setMainData] = useState<ServiceReqData>();

  useEffect(() => setIsClient(true), []);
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
  //     attachments: ['เอกสารประกอบ.pdf'],
  //   },
  // ]);

  useEffect(() => {
    if (user?.company_id) {
      fetchUserDataInCompanyAndParent(user?.company_id)
    }
  }, [user])

  // useEffect(() => {
  //   // Load car license plate data directly via import
  //   const loadData = async () => {
  //     try {
  //       // Dynamic import of the JSON file
  //       const licensePlateModule = await import('@/data/company-outside.json');
  //       const data = licensePlateModule.default;

  //       // Transform data to format expected by react-select
  //       const formattedOptions = data.map((item: { id: string; name: string }) => ({
  //         value: item.id,
  //         label: `${item.name}`,
  //       }));

  //       setOptions(formattedOptions);
  //     } catch (error) {
  //       console.error('Error loading license plate data:', error);
  //     }
  //   };

  //   loadData();
  //   const now = new Date();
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

  //   setAttachedFiles([
  //     {
  //       name: 'เอกสารประกอบ',
  //     },
  //   ]);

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
  //       attachments: ['เอกสารประกอบ.pdf'],
  //     },
  //   ]);
  // }, []);


  useEffect(() => {
    if (isEditMode) {
      fetchData()
      fetchDataPrint()
      fetchAssignList()
    }
    if (id) {
      fetchData()
      fetchDataPrint()
      fetchAssignList()
      setUrlID(id)
    }
  }, [isEditMode, id]);

  const fetchData = async () => {
    const response = await callApi<any>(
      `${API_BASE_URL}/v1/repair-service-waiting-records/view-by-serviceReq_id/${id}`,
      // `${API_BASE_URL}/v1/repair-service-assign-records/list?serviceReq_id=${id}`,
      // `${API_BASE_URL}/v1/repair-service-waiting-records/view/${id}`,
      'GET',
    );
    if (response) {
      const res_main = response
      const res_sub = response?.serviceReq_assignList[0]
      setFormattedCurrentDate(res_main?.create_date);
      setTicketNo(res_main?.ticket_no);
      setIsRetroact(res_main?.is_retroact);
      setTicketNoAssign(res_main?.ticket_no_assign);
      const reqDateOnly = res_main?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);
      // setFormattedRequestDate(res_main?.serviceReq_date);
      // setFormattedCurrentDate(formatDateThai(response?.create_date));
      // setFormattedRequestDate(formatDateThai(response?.serviceReq_date));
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
      // if (response?.serviceReq_id) {
      //   fetchServiceReqList(response?.serviceReq_id)
      // }
      if (id) {
        fetchServiceReqList(id)
      }
      // setAssignList(response ?? {})

      // setData(response);
    }
  };

  const fetchDataPrint = async () => {
    const response = await callApi<any>(
      `${API_BASE_URL}/v1/repair-service-waiting-records/view-by-serviceReq_id/${id}`,
      'GET',
    );
    if (response) {
      const res_main = response;
      setMainData(res_main);
    }
  };

  const fetchCompanyData = async (company_id: string) => {
    try {
      const responseEditData = await callApi<Company>(
        `${API_BASE_URL}/v1/companys/view/${company_id}`,
        "GET"
      );
      setCompanyData(responseEditData);
    } catch (error) {
      console.error("Error loading user data:", error);
      // router.push('/users');
    }
  };
  const fetchPartData = async (id: string) => {
    try {
      // setLoading(true);
      const responsePartData = await callApi<Part>(
        `${API_BASE_URL}/v1/parts/view/${id}`,
        "GET"
      );
      setPartData(responsePartData);
      if (responsePartData.company_id) {
        fetchCompanyData(responsePartData.company_id);
      }
      // setLoading(false);
    } catch (error) {
      console.error("Error loading user data:", error);
      // router.push('/users');
    }
  };
  const fetchDepartmentData = async (id: string) => {
    try {
      // setLoading(true);
      const responseDepartmentData = await callApi<Department>(
        `${API_BASE_URL}/v1/departments/view/${id}`,
        "GET"
      );
      setDepartmentData(responseDepartmentData);
      if (responseDepartmentData.part_id) {
        fetchPartData(responseDepartmentData.part_id);
      }
      // setLoading(false);
    } catch (error) {
      console.error("Error loading user data:", error);
      // router.push('/users');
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

  const fetchUserDataInCompanyAndParent = async (company_id: string) => {
    try {
      const response = await callApi<{ data: any[] }>(
        `${API_BASE_URL}/v1/supplier/list?page=1&perPage=100&order=running_no&sort=asc&search&provinceCode`,
        "GET"
      );

      const supplierList = response?.data ?? [];

      const formattedOptions: UndertakerMultiSelect[] = supplierList.map((item) => ({
        value: item?.supplier_id ?? '',
        // label: `${item?.supplier_name}`,
        label: `[${item?.supplier_code || '—'}] ${item?.supplier_name?.trim() || ''}`,
        running_no: item?.running_no,
      }));

      setOptions(formattedOptions);
    } catch (error) {
      console.error("Error loading user data:", error);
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
      }
    } catch (error) {
      console.error('Error fetching assign list:', error);
    }
  };
  // const fetchAssignList = async () => {
  //   try {
  //     const response = await callApi<any>(
  //       `${API_BASE_URL}/v1/repair-service-waiting-records/assign-back`,
  //       'POST'
  //     );
  //     if (response?.data) {
  //       setAssignList(response.data);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching assign list:', error);
  //   }
  // };

  // useEffect(() => {
  //   if (selectedProblems.length > 0 && serviceReqList.length > 0) {
  //     let totalMinutes = 0;

  //     selectedProblems.forEach(problemId => {
  //       const problem = serviceReqList.find(p => p.running_no === problemId);
  //       if (problem && Array.isArray(problem.repair_list)) {
  //         problem.repair_list.forEach((item: any) => {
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
  // }, [selectedProblems, serviceReqList]);
  useEffect(() => {
    if (selectedProblems.length === 0) {
      setHourInput('00');
      setMinuteInput('00');
      setSelectedTime('00:00');
      return;
    }

    let totalMinutes = 0;

    selectedProblems.forEach(problemId => {
      const problem = serviceReqList.find(p => +p.running_no === +problemId);
      if (problem && Array.isArray(problem.repair_list)) {
        problem.repair_list.forEach((item: any) => {
          totalMinutes += (parseInt(item.hour) || 0) * 60 + (parseInt(item.minute) || 0);
        });
      }
    });

    const hours = Math.floor(totalMinutes / 60).toString().padStart(2, '0');
    const minutes = (totalMinutes % 60).toString().padStart(2, '0');

    setHourInput(hours);
    setMinuteInput(minutes);
    setSelectedTime(`${hours}:${minutes}`);
  }, [selectedProblems, serviceReqList]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Show success message
    if (
      selectedProblems.length === 0 ||
      selectedOptions.length === 0 ||
      diagnosis.trim() === '' ||
      repairOrder.trim() === ''
    ) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถบันทึกได้',
        text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
      });
      return;
    }
    try {
      const due_time = parseFloat(`${hourInput}.${minuteInput.padStart(2, '0')}`);
      const due_date = dayjs().add(parseInt(hourInput), 'hour').add(parseInt(minuteInput), 'minute').format('YYYY-MM-DD HH:mm');
      const payload = {
        diagnosis,
        due_time,
        due_date,
        repairOrder,
        serviceReq_id: id,
        serviceReqList: selectedProblems,
        // selectedOptions,
        supplier_id: selectedOptions.map(opt => opt.value).join(','),
      };

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-waiting-records/assign`,
        'POST',
        payload
      );

      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: `บันทึกการทำรายการเรียบร้อยแล้ว`,
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => {
          fetchServiceReqList(id);
          fetchAssignList();
          setSelectedProblems([]);
          setDiagnosis('');
          setRepairOrder('');
          setSelectedOptions([]);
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
            }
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
  //       placeholder="เลือกบริษัท/ร้านซ่อม"
  //       noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
  //       className="basic-multi-select"
  //     />
  //   );
  // }

  const handleMultiAssignChange = (newValue: MultiValue<UndertakerMultiSelect>) => {
    // Create a new array from the readonly MultiValue to avoid type errors
    setSelectedOptions([...newValue]);
  };

  // ฟังก์ชันโหลด options supplier แบบ async paginate
  const loadSupplierOptions: LoadOptions<UndertakerMultiSelect, never, { page: number } | undefined> = async (
    inputValue: string,
    loadedOptions: readonly UndertakerMultiSelect[],
    additional: { page: number } | undefined
  ) => {
    const page = additional?.page ?? 1;
    const res = await callApi<any>(
      `${API_BASE_URL}/v1/supplier/list?page=${page}&perPage=100&order=running_no&sort=asc&search=${encodeURIComponent(inputValue)}`,
      'GET'
    );
    const options: UndertakerMultiSelect[] = (res?.data ?? []).map((item: any) => ({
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

  const handlePrint = (ticketNo: string | number) => {
    setSelectedRecord(mainData);
    setIsOpenPrint(true);
    console.log('HANDLE PRINT CLICKED :::', ticketNo);
  };

  useEffect(() => {
    fetchDataForPrint();
  }, [fetchDataForPrint]);

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="ส่งซ่อมภายนอก"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รอมอบหมายงานช่าง', 'ส่งซ่อมภายนอก']}
        paths={['', '', '/repair-service-waiting-assign']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="rounded-md border p-4" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                    // value={employeeInfo.name}
                    value={userData?.fullName_th || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      // value={employeeInfo.employeeId}
                      value={userData?.empCode || ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                    <input
                      type="text"
                      value={userData?.positions || ""}
                      // value={employeeInfo.position}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                  <input
                    type="text"
                    value={userData?.company_name || ""}
                    // value={employeeInfo.company}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={userData?.part_name || ""}
                    // value={employeeInfo.division}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={userData?.department_name || ""}
                    // value={employeeInfo.section}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={userData?.subdepartment_name || ""}
                    // value={employeeInfo.departmentGroup}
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
                  {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm table-fixed">
                      <thead>
                        <tr>
                          <th className="border bg-gray-200 p-2 w-10"></th>
                          <th className="border bg-gray-200 p-2 text-center w-8">ลำดับ</th>
                          <th className="border bg-gray-200 p-2 text-center min-w-[180px] w-1/4">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[500px] w-1/2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                          <th className="border bg-gray-200 p-2 text-center w-32">เอกสารแนบ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {serviceReqList?.length > 0 ? (
                          serviceReqList.map((problem: any, index: number) => (
                            <tr key={problem.running_no}>
                              <td className="border p-2 text-center">
                                <input
                                  type="checkbox"
                                  value={problem.running_no}
                                  checked={selectedProblems.includes(problem.running_no)}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setSelectedProblems((prev) =>
                                      e.target.checked ? [...prev, val] : prev.filter((id) => id !== val)
                                    );
                                  }}
                                  disabled={problem.is_assign === 1}
                                />
                              </td>
                              <td className="border p-2 text-center w-8">{index + 1}</td>
                              <td className="border p-2 align-top min-w-[180px] w-1/4">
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
                                {/* <strong>ผู้รับผิดชอบ:</strong> {`${problem?.sys_users_firstName_th ?? ""} ${problem?.sys_users_lastName_th ?? ""}`} */}
                              </td>
                              <td className="border p-2 align-top max-w-[500px] w-1/2 break-all break-words whitespace-pre-line">
                                {Array.isArray(problem.repair_list) && problem.repair_list.length > 0 && (
                                  <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                    {problem.repair_list.map((item: any, idx: number) => (
                                      <li key={idx}>{item.repair_list_name}</li>
                                    ))}
                                  </ul>
                                )}
                                <strong>รายละเอียดเพิ่มเติม:</strong> {problem.problem_detail ?? '-'}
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
                                  : ""}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="border p-4 text-center text-gray-500">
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
              <h2 className="mb-4 text-lg font-semibold">กำหนดผู้รับผิดชอบ</h2>
              <div className="mt-4">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท/ร้านซ่อม <span className="text-red-500">*</span></label>
                  {/* <select className="w-full rounded-md border border-gray-300 px-3 py-2">
                    <option value="นายผาสุข เลิศบัวบาน">นายผาสุข เลิศบัวบาน</option>
                  </select> */}

                  {isClient && (
                    <AsyncPaginate
                      isMulti
                      value={selectedOptions}
                      loadOptions={loadSupplierOptions}
                      onChange={handleMultiAssignChange}
                      classNamePrefix="select"
                      placeholder="เลือกบริษัท/ร้านซ่อม..."
                      noOptionsMessage={() => 'ไม่พบข้อมูลบริษัท/ร้านซ่อม'}
                      className="basic-multi-select"
                      additional={{ page: 1 }}
                    />
                  )}

                  {/* <UndertakerMultiSelect /> */}
                </div>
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
                  {/* <div className="min-h-28 bg-gray-50 px-3 py-2 text-gray-500">sample data mockup (ไม่พบข้อมูล)</div> */}
                </div>

                {/* คำสั่งให้ดำเนินการซ่อม */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    คำสั่งให้ดำเนินการซ่อม <span className="text-red-500">*</span>
                  </label>
                  {/* <div className="min-h-28 bg-gray-50 px-3 py-2 text-gray-500">sample data mockup (ไม่พบข้อมูล)</div> */}
                  <textarea
                    rows={4}
                    value={repairOrder}
                    onChange={(e) => setRepairOrder(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder="กรอกรายละเอียด..."
                    required
                  />
                </div>
                {/* <button type="button" className="mt-2 rounded-md bg-blue-500 px-4 py-2 text-white"> */}
                <button
                  type="submit"
                  className={`mt-2 rounded-md px-4 py-2 text-white ${selectedProblems.length > 0 && selectedOptions.length > 0 && diagnosis && repairOrder ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-400 cursor-not-allowed'}`}
                  disabled={
                    selectedProblems.length === 0 ||
                    selectedOptions.length === 0 ||
                    !diagnosis ||
                    !repairOrder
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
                          <th className="border bg-gray-200 p-2 text-center max-w-[120px] w-[140px]">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">การวินิจฉัย</th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[260px] w-[300px]">คำสั่งให้ดำเนินการซ่อม</th>
                          <th className="border bg-gray-200 p-2 text-center max-w-[160px] w-[180px]">บริษัท/ร้านซ่อม</th>
                          <th className="border bg-gray-200 p-2 text-center w-12 sticky right-0 bg-white z-10">ลบ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignList?.length > 0 ? (
                          assignList.map((item: any, index: any) => (
                            <tr key={item.serviceReq_assignList_id || `assign-${index}`}>
                              <td className="border p-2 text-center">{index + 1}</td>
                              <td className="border p-2 align-top max-w-[120px] w-[140px] break-all break-words whitespace-pre-line">
                                {item?.serviceReq_assignList?.map((assign: any, idx: number) => (
                                  <div key={idx}>
                                    {assign?.xVehicleID_c}<br />
                                    {assign?.EquipDescription}<br />
                                    {assign?.EquipEmpCode}
                                    {idx < item.serviceReq_assignList.length - 1 && <hr className="my-2 border-t border-gray-200" />}
                                  </div>
                                ))}
                              </td>
                              <td className="border p-2 align-top max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">
                                {item?.serviceReq_assignList?.map((assign: any, idx: number) => (
                                  <div key={idx} className="mb-2">
                                    <div>{assign?.problem_detail}</div>

                                    {/* แสดง bullet list ถ้ามี repair_list */}
                                    {Array.isArray(assign.repair_list) && assign.repair_list.length > 0 && (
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
                              <td className="border p-2 max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">{item?.diagnosis}</td>
                              <td className="border p-2 max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">{item?.carry_out_repairs}</td>
                              <td className="border p-2 max-w-[260px] w-[300px] break-all break-words whitespace-pre-line">
                                <div className="overflow-x-auto">
                                  {item?.supplier_list?.map((staff: any) => `${staff.supplier_name}`).join(', ')}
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
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            {/* <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
            >
              {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
            </button> */}
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
            >
              ย้อนกลับ
            </button>
            {/* <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button> */}
          </div>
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
            logoUrl: user?.logo,
          },
          section2: dataPrint,
        }}
      />
    </div>
  );
}
