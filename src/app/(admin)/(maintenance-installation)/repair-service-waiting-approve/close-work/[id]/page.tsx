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
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);

  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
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
      setFormattedRequestDate(res_main?.serviceReq_date);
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


  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}บันทึกเรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/repair-service-waiting-approve');
    });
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
                  {/* <select className="w-full rounded-md border border-gray-300 px-3 py-2">
                    <option value="นายผาสุข เลิศบัวบาน">นายผาสุข เลิศบัวบาน</option>
                  </select> */}
                  <UndertakerMultiSelect />
                </div>
                {/* การวินิจฉัย */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    การวินิจฉัย <span className="text-red-500">*</span>
                  </label>
                  <div className="min-h-28 bg-gray-50 px-3 py-2 text-gray-500">sample data mockup (ไม่พบข้อมูล)</div>
                </div>

                {/* คำสั่งให้ดำเนินการซ่อม */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    คำสั่งให้ดำเนินการซ่อม <span className="text-red-500">*</span>
                  </label>
                  <div className="min-h-28 bg-gray-50 px-3 py-2 text-gray-500">sample data mockup (ไม่พบข้อมูล)</div>
                </div>

                <p>วันที่เริ่มงาน : 30/03/2568 13:25:51</p>
                <p>ระยะเวลาซ่อม : 0 วัน 2 ชม. 5 นาที</p>
                <p>เหตุผลที่ขอพักใบงาน : xxxxxxxx</p>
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
                      {problemDetails.length > 0 &&
                        problemDetails.map((problem) => (
                          <tr key={problem.id}>
                            <td className="border p-2 text-center">{problem.id}</td>
                            <td className="border p-2">
                              {problem.equipment?.registrationNumber}
                              <br />
                              {problem.equipment?.engineNumber} : {problem.equipment?.equipmentType}
                              <br />
                              {problem.equipment?.name}
                            </td>
                            <td className="border p-2">XXXXXXXXXXXXXXXXXXX</td>
                            <td className="border p-2">XXXXXXXXXXXXXX</td>
                            <td className="border p-2">ประกาศิต ศรีมุกดา</td>
                          </tr>
                        ))}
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
              {/* <label className="mb-4 text-lg font-semibold"></label> */}
              <div className="flex items-center space-x-4">
                <textarea
                  placeholder="ระบุเหตุผล"
                  rows={4}
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                ></textarea>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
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
