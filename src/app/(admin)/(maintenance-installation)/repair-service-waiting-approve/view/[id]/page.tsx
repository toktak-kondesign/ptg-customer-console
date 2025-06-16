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

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== 'new';
  const { user } = useAuth();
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

  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [companyData, setCompanyData] = useState<Company>();
  const [partData, setPartData] = useState<Part>();
  const [userData, setUserData] = useState<User>();
  const [departmentData, setDepartmentData] = useState<Department>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
  const [attachedFiles, setAttachedFiles] = useState([
    {
      name: 'เอกสารประกอบ',
    },
  ]);
  const [serviceReqList, setServiceReqList] = useState<Problem[]>([]);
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
  //   },
  // ]);

  // useEffect(() => {
  //   // Load car license plate data directly via import
  //   const loadData = async () => {
  //     try {
  //       // Dynamic import of the JSON file
  //       const licensePlateModule = await import('@/data/employee.json');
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
  //   //   },
  //   // ]);
  // }, []);

  useEffect(() => {
    if (user?.company_id) {
      fetchUserDataInCompanyAndParent(user?.company_id)
    }
  }, [user])

  useEffect(() => {
    if (isEditMode) {
    }
    fetchData()
  }, [isEditMode, id]);

  const fetchData = async () => {
    const response = await callApi<any>(
      `${API_BASE_URL}/v1/repair-service-waiting-records/view/${id}`,
      'GET',
    );
    if (response) {
      setFormattedCurrentDate(formatDateThai(response?.create_date));
      setFormattedRequestDate(formatDateThai(response?.serviceReq_date));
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
      if (response?.serviceReq_id) {
        fetchServiceReqList(response?.serviceReq_id)
      }


      // setData(response);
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
      const responseData = await callApi<User[]>(
        `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${company_id}`,
        "GET"
      );
      const formattedOptions = responseData
        // .filter((item) => item.is_delete === 0) // กรองเฉพาะผู้ใช้งานที่ยังไม่ถูกลบ
        .map((item) => ({
          value: item.user_id,
          label: `${item.firstName_th} ${item.lastName_th}`,
        }));

      setOptions(formattedOptions);

    } catch (error) {
      console.error("Error loading user data:", error);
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

  // function UndertakerMultiSelect() {
  //   return (
  //     <Select
  //       isMulti
  //       options={options}
  //       value={selectedOptions}
  //       onChange={handleMultiAssignChange}
  //       classNamePrefix="select"
  //       isDisabled
  //       placeholder="พรชัย นามสว่าง"
  //       noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
  //       className="basic-multi-select"
  //     />
  //   );
  // }
  function UndertakerMultiSelect() {
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    if (!mounted) return null;

    return (
      <Select
        isMulti
        isDisabled
        placeholder="พรชัย นามสว่าง"
        options={options}
        value={selectedOptions}
        onChange={handleMultiAssignChange}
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
        pageTitle="รายการซ่อมรออนุมัติ"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'รายการซ่อมรออนุมัติ',
          'รายการซ่อมรออนุมัติ',
        ]}
        paths={['', '', '/repair-service-waiting-approve']}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* <div className="w-full max-w-2xl"> */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">วันที่</h2>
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
                    value={companyData?.company_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={partData?.part_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={departmentData?.department_name || ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={subDepartmentData?.subdepartment_name || ""}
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
                      </tr>
                    </thead>
                    <tbody>
                      {serviceReqList.length > 0 ? (
                        serviceReqList.map((problem: any, index) => (
                          <tr key={problem.running_no}>
                            <td className="border p-2 text-center">{index + 1}</td>
                            {/* <td className="border p-2 text-center">{problem.running_no}</td> */}
                            <td className="border p-2">
                              {problem?.xVehicleID_c}
                              <br />
                              {problem?.EquipDescription}
                              <br />
                              {`${problem?.sys_users_firstName_th ?? ""} ${problem?.sys_users_lastName_th ?? ""}`}
                            </td>
                            <td className="border p-2">{problem.problem_detail}</td>
                          </tr>
                        ))) : (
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
                            <td className="border p-2 text-center">{problem.id}</td>
                            <td className="border p-2">
                              {problem.equipment?.registrationNumber}
                              <br />
                              {problem.equipment?.engineNumber} : {problem.equipment?.equipmentType}
                              <br />
                              {problem.equipment?.name}
                            </td>
                            <td className="border p-2">{problem.additionalDetails}</td>
                          </tr>
                        ))}
                    </tbody> */}
                  </table>
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
              <div className="mt-4">
                <ul className="mt-2 space-y-2">
                  {attachedFiles.map((file, index) => (
                    <li key={index} className="justify-left flex items-center rounded-lg p-1">
                      <span className="truncate py-1 text-sm font-medium text-gray-700">
                        {++index}. {file.name} &nbsp;&nbsp;
                      </span>
                    </li>
                  ))}
                </ul>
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
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">การวินิจฉัย:</label>
                  <textarea
                    placeholder="xxxxxxxxxxxxxx"
                    disabled
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                  ></textarea>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">คำสั่งให้ดำเนินการซ่อม:</label>
                  <textarea
                    placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    disabled
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                  ></textarea>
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
                      {/* {assignments.length > 0 ? (
                        assignments.map((item, index) => (
                          <tr key={item.id}>
                            <td className="border p-2 text-center">{index + 1}</td>
                            <td className="border p-2">
                              {item.equipment?.registrationNumber}<br />
                              {item.equipment?.engineNumber} : {item.equipment?.equipmentType}<br />
                              {item.equipment?.name}
                            </td>
                            <td className="border p-2">{item.additionalDetails}</td>
                            <td className="border p-2">{item.diagnosis}</td>
                            <td className="border p-2">{item.repairOrder}</td>
                            <td className="border p-2">{item.undertakers}</td>
                            <td className="border p-2">
                              <TableActions
                                id={item.id}
                                onDelete={(id) => handleDeleteAssign(id)}
                              />
                            </td>
                          </tr>
                        ))
                      ) : ( */}
                      <tr>
                        <td colSpan={7} className="border p-4 text-center text-gray-500">
                          ไม่พบข้อมูล
                        </td>
                      </tr>
                      {/* )} */}
                    </tbody>

                    {/* <tbody>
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
                    </tbody> */}
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
