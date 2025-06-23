'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import Select, { MultiValue } from 'react-select';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import Radio from '@/components/form/input/Radio';
import callApi, { API_BASE_URL } from '@/services/api';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';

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
  const id = params.id as string;
  const isEditMode = id !== 'new';
  const [checked, setChecked] = useState<number>(0);

  const [userData, setUserData] = useState<User>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();

  const [assignList, setAssignList] = useState<any[]>([]);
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

  const typeOptions = [
    { value: '1', label: 'การติดตั้ง' },
    { value: '2', label: 'ซ่อมแซม' },
    { value: '3', label: 'แก้ไข' },
    { value: '4', label: 'ตรวจสอบ' },
    { value: '5', label: 'บำรุงรักษา' },
  ];

  useEffect(() => {
    if (assignFirstList?.staff_list) {
      const options = assignFirstList.staff_list.map((staff: any) => ({
        value: staff.user_id,
        label: `${staff.firstName_th} ${staff.lastName_th}`,
        running_no: staff.running_no,
      }));
      setResponsibleOptions(options);
      setSelectedOptions(options); // ตั้งค่าที่เลือกเริ่มต้น
    } else if (assignFirstList?.supplier_list) {
      const options = assignFirstList.supplier_list.map((supplier: any) => ({
        value: supplier.supplier_id,
        label: `[${supplier?.supplier_code || '—'}] ${supplier?.supplier_name?.trim() || ''}`,
        // label: `${supplier.supplier_name}`,
        running_no: supplier.running_no,
      }));
      setResponsibleOptions(options);
      setSelectedOptions(options);
    }
  }, [assignFirstList]);

  const [attachedFiles, setAttachedFiles] = useState([
    {
      name: 'เอกสารประกอบ',
    },
  ]);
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
      attachments: ['เอกสารประกอบ.pdf'],
    },
  ]);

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
      fetchAssignList()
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
      const reqDateOnly = res_main?.serviceReq_date?.split(' ')[0] ?? '';
      setFormattedRequestDate(reqDateOnly);

      // setFormattedRequestDate(res_main?.serviceReq_date);
      // handleSelectResult(res_main?.ticket_no);
      // setMainData(res_main);
      if (res_sub?.create_by) {
        fetchUserData(res_sub?.create_by);
      }
      // if (res_sub?.department_id) {
      //   fetchDepartmentData(res_sub?.department_id);
      // }
      if (id) {
        fetchServiceReqList(id)
      }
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
        serviceReqAssign_id: assignFirstList?.serviceReqAssign_id,
        serviceStatus_id: checked,
        detail: reason.trim(),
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

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="รออนุมัติปิดงาน"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'รายการซ่อมรออนุมัติ',
          'รออนุมัติปิดงาน',
        ]}
        paths={['', '', '/repair-service-waiting-approve']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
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
                      {serviceReqList.length > 0 &&
                        serviceReqList.map((problem: any, index: number) => (
                          <tr key={problem.running_no}>
                            {/* {!isViewMode && (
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
                            )} */}
                            {/* <td className="border p-2 text-center">{problem.running_no}</td> */}
                            <td className="border p-2 text-center">{index + 1}</td>
                            <td className="border p-2">
                              {problem?.xVehicleID_c}
                              <br />
                              {problem?.EquipDescription}
                              <br />
                              {`${problem?.sys_users_firstName_th ?? ""} ${problem?.sys_users_lastName_th ?? ""}`}
                            </td>
                            <td className="border p-2">
                              {problem.problem_detail}
                              <br />
                              {Array.isArray(problem.repair_list) && problem.repair_list.length > 0 && (
                                <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                  {problem.repair_list.map((item: any, idx: number) => (
                                    <li key={idx}>{item.repair_list_name}</li>
                                  ))}
                                </ul>
                              )}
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
                        ))}
                    </tbody>
                  </table>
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
                    value={assignFirstList?.diagnosis}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder={assignFirstList.diagnosis ? assignFirstList.diagnosis : "ไม่พบข้อมูล"}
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
                    value={assignFirstList?.carry_out_repairs}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder={assignFirstList?.carry_out_repairs ? assignFirstList?.carry_out_repairs : "ไม่พบข้อมูล"}
                    disabled
                    required
                  />
                </div>

                <div className="mt-4">
                  <div className="w-full">
                    <p>วันที่เริ่ม : {assignFirstList?.assigned_date ? `${assignFirstList.assigned_date} น.` : '-'}</p>
                    <p>เสร็จสิ้นภายในวันที่ : {assignFirstList?.estimate_date ? `${assignFirstList.estimate_date} น.` : '-'}</p>
                    <p>
                      ระยะเวลาซ่อม : {
                        assignFirstList?.assigned_date ? (
                          (() => {
                            const { label, isOverdue } = calculateElapsedTimeWithOverdue(assignFirstList);
                            return (
                              <span style={{ color: '#0070f3' }}>
                                {label}
                                {isOverdue && <span style={{ color: 'red', marginLeft: 4 }}>⏰</span>}
                              </span>
                            );
                          })()
                        ) : '-'
                      }
                    </p>
                    <p>สถานะ : {assignFirstList?.status ? `${assignFirstList.status}` : '-'}</p>
                    <p>
                      ประเภทบริการ : {
                        assignFirstList?.serviceType_id
                          ? typeOptions.find(option => option.value === String(assignFirstList.serviceType_id))?.label || '-'
                          : '-'
                      }
                    </p>
                    <p>รายละเอียดการดำเนินงาน : {assignFirstList?.solution_detail ? `${assignFirstList.solution_detail}` : '-'}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mt-4">
                  {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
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
              </div>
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
    </div>
  );
}
