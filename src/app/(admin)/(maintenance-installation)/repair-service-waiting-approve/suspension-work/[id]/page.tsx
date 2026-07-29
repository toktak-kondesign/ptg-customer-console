'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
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
import dayjs from 'dayjs';
import { RowData } from '@/components/ui/table/DataTable';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { useAuth } from '@/context/auth/AuthContext';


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

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { user } = useAuth();
  const isEditMode = id !== 'new';
  const [checked, setChecked] = useState<number>(0);
  const searchParams = useSearchParams();
  const assignNoFromQuery = searchParams?.get('no');

  const [userData, setUserData] = useState<User>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [assignList, setAssignList] = useState<any>({});
  // const [assignList, setAssignList] = useState<any[]>([]);
  const [assignFirstList, setAssignFirstList] = useState<any>({});
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [repairOrder, setRepairOrder] = useState('');
  const [reason, setReason] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [responsibleOptions, setResponsibleOptions] = useState<UnderTakerOption[]>([]);
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(
    null
  );
  const [ticketNoAssign, setTicketNoAssign] = useState<string>('');
  const [ticketNo, setTicketNo] = useState<string>('');
  const [isRetroact, setIsRetroact] = useState<number>(0);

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
        label: `[${supplier?.supplier_code || '—'}] ${supplier?.supplier_name?.trim() || ''}`,
        // label: `${supplier.supplier_name}`,
        running_no: supplier.running_no,
      }));
      setResponsibleOptions(options);
      setSelectedOptions(options);
    }
  }, [assignList]);


  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [options, setOptions] = useState<UnderTakerOption[]>([]);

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

  useEffect(() => {
    if (isEditMode) {
      fetchData()
      // fetchAssignList()
    }
  }, [isEditMode, id]);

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
      const reqDateOnly = response?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);
      setTicketNoAssign(response?.ticket_no_assign);
      setTicketNo(response?.ticket_no);
      setIsRetroact(response?.is_retroact);
      // setFormattedRequestDate(res_main?.serviceReq_date);
      // handleSelectResult(res_main?.ticket_no);
      // setMainData(res_main);
      handleSelectResult(response?.ticket_no);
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

  // Handle form submission
  // const handleSubmit = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   // Show success message
  //   Swal.fire({
  //     title: 'บันทึกสำเร็จ!',
  //     text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}บันทึกเรียบร้อยแล้ว`,
  //     icon: 'success',
  //     confirmButtonText: 'ตกลง',
  //   }).then(() => {
  //     // Navigate back to the list page
  //     router.push('/repair-service-waiting-approve');
  //   });
  // };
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

    try {
      const payload = {
        serviceReqAssign_id: assignList?.serviceReqAssign_id || "",
        serviceStatus_id: checked,
        detail: reason.trim(),
      };

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-head-mechanic/approve-pause-repair`,
        'POST',
        payload
      );

      if (response?.status === true && response?.message === 'Success') {
        Swal.fire({
          title: 'บันทึกสำเร็จ!',
          text: 'จัดการการพักงานซ่อมเรียบร้อยแล้ว',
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

  const handleDeleteAssign = (id: number | string) => {
    console.log(id);
  };

  function UndertakerMultiSelect() {
    return (
      <Select
        isMulti
        options={options}
        value={selectedOptions}
        onChange={handleMultiAssignChange}
        classNamePrefix="select"
        isDisabled
        placeholder="พรชัย นามสว่าง"
        noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
        className="basic-multi-select"
      />
    );
  }

  const handleMultiAssignChange = (newValue: MultiValue<UnderTakerOption>) => {
    // Create a new array from the readonly MultiValue to avoid type errors
    setSelectedOptions([...newValue]);
  };

  const handlePrint = (ticketNo: string | number) => {
    setSelectedRecord(assignList);
    setDataPrint(assignList?.serviceReq_assignList || []);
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

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="รออนุมัติขอพักใบงาน"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'รายการซ่อมรออนุมัติ',
          'รออนุมัติขอพักใบงาน',
        ]}
        paths={['', '', '/repair-service-waiting-approve']}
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
                    {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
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
                  {/* <UndertakerMultiSelect /> */}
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

                <div className="mt-4">
                  <div className="w-full">
                    <table className="text-sm border-collapse">
                      <tbody>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50 w-56">วันที่เริ่มงาน</td>
                          <td className="border px-3 py-1.5">
                            {assignList?.assigned_date ? `${assignList.assigned_date} น.` : '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">เสร็จสิ้นภายในวันที่</td>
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
                          <td className="border px-3 py-1.5 font-medium bg-gray-50">เหตุผลที่ขอพักใบงาน</td>
                          <td className="border px-3 py-1.5">
                            {(() => {
                              const remarkText = assignList?.suspend_remark || '';
                              const remarkIdText = assignList?.suspend_remark_id === 1 ? 'เบิกอะไหล่' :
                                assignList?.suspend_remark_id === 2 ? 'อื่นๆ' : '';

                              if (remarkIdText && remarkText) {
                                return `${remarkIdText} | ${remarkText}`;
                              } else if (remarkIdText) {
                                return remarkIdText;
                              } else if (remarkText) {
                                return remarkText;
                              } else {
                                return '-';
                              }
                            })()}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              {/* <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mt-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="border bg-gray-200 p-2">ลำดับ</th>
                        <th className="border bg-gray-200 p-2">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                        <th className="border bg-gray-200 p-2">การวินิจฉัย</th>
                        <th className="border bg-gray-200 p-2">คำสั่งให้ดำเนินการซ่อม</th>
                        <th className="border bg-gray-200 p-2">ผู้รับผิดชอบ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignList?.length > 0 ? (
                        assignList.map((problem: any, index: number) => (
                          <tr key={problem.serviceReqAssign_id || `assign-${index}`}>
                            <td className="border p-2 text-center">{index + 1}</td>
                            <td className="border p-2">
                              {Array.isArray(problem?.serviceReq_assignList) &&
                                problem.serviceReq_assignList.map((item: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className={`pb-2 ${idx !== problem.serviceReq_assignList.length - 1 ? 'mb-2 border-b border-dashed border-gray-300' : ''}`}
                                  >
                                    <div>{item?.xVehicleID_c || ''}</div>
                                    <div>{item?.EquipDescription || ''}</div>
                                    <div>{item?.EquipEmpCode || ''}</div>
                                  </div>
                                ))}
                            </td>
                            <td className="border p-2">
                              {problem.diagnosis}
                            </td>
                            <td className="border p-2">
                              {problem.carry_out_repairs}
                            </td>
                            <td className="border border-gray-300 p-2">
                              {problem.staff_list?.length > 0 ? (
                                <ul className="list-disc pl-4">
                                  {problem.staff_list.map((staff: any, idx: number) => (
                                    <li key={idx}>
                                      {staff.firstName_th} {staff.lastName_th}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <span>-</span>
                              )}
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
              </div> */}
            </div>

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
                  value="6"
                  id="6"
                  name="6"
                  checked={checked === 6}
                  onChange={() => setChecked(6)}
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
