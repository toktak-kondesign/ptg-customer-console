'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Radio from '@/components/form/input/Radio';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import { Tooltip } from '@/components/ui/tooltip/Tooltip';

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

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== 'new';
  const isViewMode = id === 'view';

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
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);

  useEffect(() => {
    const now = new Date();
    const isoDate = now.toISOString().slice(0, 16);
    setCurrentDate(isoDate);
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
        attachments: ['เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค2.pdf'],
      },
    ]);
  }, []);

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
      attachments: ['เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค1.pdf'],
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
      // This would be replaced with your actual API call
      // Example: fetchUserGroup(id).then(data => setFormData(data));
      // For now, we'll use mock data
      //   setFormData({
      //     name: 'ยานพาหนะ',
      //     image: '',
      //     status: 'active',
      //   });
    }
  }, [isEditMode, id]);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form data submitted:');

    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/external-repair-list');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/external-repair-list');
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="ปิดงานส่งซ่อมภายนอก"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'รายการส่งซ่อมภายนอก',
          'ปิดงานส่งซ่อมภายนอก',
        ]}
        paths={['', '/external-repair-list']}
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
                    value={employeeInfo.name}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      value={employeeInfo.employeeId}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                    <input
                      type="text"
                      value={employeeInfo.position}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                  <input
                    type="text"
                    value={employeeInfo.company}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={employeeInfo.division}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={employeeInfo.section}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={employeeInfo.departmentGroup}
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
                        <th className="border bg-gray-200 p-2">เอกสาร</th>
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
                            <td className="border p-2">{problem.attachments}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">ข้อมูลการดำเนินงาน</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* บริษัท/ร้านซ่อม (แสดงรายละเอียดห้ามแก้) */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท/ร้านซ่อม:</label>
                  <input
                    type="text"
                    value="บริษัท แสงชัยเซอร์วิส จำกัด"
                    disabled
                    className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-gray-700"
                  />
                </div>

                {/* การวินิจฉัย */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    การวินิจฉัย <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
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
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                    placeholder="กรอกรายละเอียด..."
                    required
                  />
                </div>

                {/* รายละเอียดการดำเนินงาน */}
                <div className="mb-2 md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    รายละเอียดการดำเนินงาน <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                    placeholder="กรอกรายละเอียด..."
                    required
                  />
                </div>

                {/* ค่าใช้จ่าย */}
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ค่าใช้จ่าย (บาท):</label>
                  <input
                    type="number"
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                    placeholder="0"
                  />
                </div>

                {/* สถานะ */}
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    สถานะ <span className="text-red-500">*</span>
                  </label>
                  <select className="w-full rounded-md border border-gray-300 px-3 py-2" required>
                    <option value="ส่งซ่อมภายนอก">ส่งซ่อมภายนอก</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
              <div className="mt-4">
                {/* <label className="block text-sm font-medium">เอกสารแนบ:</label> */}
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="w-full rounded-md border p-2"
                    placeholder="เลือกไฟล์"
                  />
                </div>
                <p className="mt-1 text-xs text-red-500">
                  ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG ขนาดไม่เกิน 25MB
                </p>
                <ul className="mt-5">
                  <ul className="mt-2 space-y-2">
                    {attachedFiles.map((file, index) => (
                      <li key={index} className="justify-left flex items-center rounded-lg p-1">
                        <span className="truncate py-1 text-sm font-medium text-gray-700">
                          {++index}. {file.name} &nbsp;&nbsp;
                        </span>

                        <div className={`flex justify-center gap-2`}>
                          <Tooltip content="ลบ">
                            <button
                              onClick={() => removeFile(index)}
                              className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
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
                      </li>
                    ))}
                  </ul>
                </ul>
              </div>
            </div>
          </div>

          {!isViewMode && (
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
          )}
        </form>
      </div>
    </div>
  );
}
