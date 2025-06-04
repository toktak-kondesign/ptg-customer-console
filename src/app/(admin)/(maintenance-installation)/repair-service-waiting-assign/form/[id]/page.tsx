'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import Select, { MultiValue } from 'react-select';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import DateThaiPicker from '@/components/form/input/DateThaiPicker';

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

interface UnderTakerOption {
  value: string;
  label: string;
}

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== 'new';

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
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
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

        setOptions(formattedOptions);
      } catch (error) {
        console.error('Error loading license plate data:', error);
      }
    };

    loadData();
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
    setFormattedRequestDate(formatDateThai(now));

    setEmployeeInfo({
      name: 'John Doe',
      employeeId: '12345',
      position: 'Manager',
      department: 'IT',
      section: 'Development',
      division: 'Software',
      departmentGroup: '',
      company: 'บริษัท ผาทองทุ่งสง จำกัด',
    });

    setAttachedFiles([
      {
        name: 'เอกสารประกอบ',
      },
    ]);

    setProblemDetails([
      {
        id: 1,
        equipment: {
          registrationNumber: 'กฉ 4488 นศ',
          engineNumber: 'C7-11',
          equipmentType: 'เก๋ง',
          phoneNumber: '081-123-4567',
          brand: 'Toyota',
          model: 'Camry',
          employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
          name: 'พขร.วิมล ไชยศร',
        },
        description: '',
        additionalDetails: 'เปลี่ยนถ่ายน้ำมันเครื่อง',
        attachments: ['เอกสารประกอบ.pdf'],
      },
    ]);
  }, []);

  useEffect(() => {
    if (isEditMode) {
    }
  }, [isEditMode, id]);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/repair-service-waiting-assign');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/repair-service-waiting-assign');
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
        placeholder="เลือกผู้รับผิดชอบ..."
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
        pageTitle="รอมอบหมายงานช่าง"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รอมอบหมายงานช่าง', 'บันทึกมอบหมายงานช่าง']}
        paths={['', '', '/repair-service-waiting-assign']}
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
                    value={employeeInfo.name}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      value={employeeInfo.employeeId}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                    <input
                      type="text"
                      value={employeeInfo.position}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                  <input
                    type="text"
                    value={employeeInfo.company}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={employeeInfo.division}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={employeeInfo.section}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={employeeInfo.departmentGroup}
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
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="border bg-gray-200 p-2"></th>
                        <th className="border bg-gray-200 p-2">ลำดับ</th>
                        <th className="border bg-gray-200 p-2">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                        <th className="border bg-gray-200 p-2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                        <th className="border bg-gray-200 p-2">เอกสารแนบ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {problemDetails.length > 0 &&
                        problemDetails.map((problem) => (
                          <tr key={problem.id}>
                            <td className="border p-2 text-center">
                              <input
                                type="checkbox"
                                value={problem.id}
                                onChange={(e) => console.log(e)}
                              />
                            </td>
                            <td className="border p-2 text-center">{problem.id}</td>
                            <td className="border p-2">
                              {problem.equipment?.registrationNumber}
                              <br />
                              {problem.equipment?.engineNumber} : {problem.equipment?.equipmentType}
                              <br />
                              {problem.equipment?.name}
                            </td>
                            <td className="border p-2">{problem.additionalDetails}</td>
                            <td className="border p-2">
                              {problem.attachments.length > 0 &&
                                problem.attachments.map((attachment, index) => (
                                  <span key={index} className="block">
                                    {attachment}
                                  </span>
                                ))}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">กำหนดผู้รับผิดชอบ</h2>
              <div className="mt-4">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">กำหนดผู้รับผิดชอบ:</label>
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
                  <textarea
                    rows={4}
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
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder="กรอกรายละเอียด..."
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2">
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      เสร็จสิ้นภายในวันที่ <span className="text-red-500">*</span>
                    </label>
                    <DateThaiPicker
                      selectedDate={selectedDate}
                      onDateChange={(christDate: string) => setSelectedDate(christDate)}
                      isRequired
                    />
                  </div>
                  <div className="mb-2 md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      เสร็จสิ้นภายในเวลา <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <button type="button" className="mt-2 rounded-md bg-blue-500 px-4 py-2 text-white">
                  [+] บันทึก
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mt-4">
                  {/* <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3> */}
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="border bg-gray-200 p-2">ลำดับ</th>
                        <th className="border bg-gray-200 p-2">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                        <th className="border bg-gray-200 p-2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                        <th className="border bg-gray-200 p-2">การวินิจฉัย</th>
                        <th className="border bg-gray-200 p-2">คำสั่งให้ดำเนินการซ่อม</th>
                        <th className="border bg-gray-200 p-2">ผู้รับผิดชอบ</th>
                        <th className="border bg-gray-200 p-2">ลบ</th>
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
                            <td className="border p-2">{problem.additionalDetails}</td>
                            <td className="border p-2">XXXXXXXXXXXXXXXXXXX</td>
                            <td className="border p-2">XXXXXXXXXXXXXX</td>
                            <td className="border p-2">ประกาศิต ศรีมุกดา</td>
                            <td className="border p-2">
                              <TableActions
                                id={problem.id} // Encrypt the ID for security in URLs
                                onDelete={(id) => handleDeleteAssign(id)}
                              />
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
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
