'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Radio from '@/components/form/input/Radio';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน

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
  }, []);

  const [selectedEquipment, setSelectedEquipment] = useState<string>('');
  const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);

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
  const problemDetails = [
    {
      id: 1,
      equipment: 'กฉ 4488 นศ <br/> C7-11 : เก๋ง <br/> พขร.วิมล ไชยศร',
      additionalDetails: 'เปลี่ยนถ่ายน้ำมันเกียร์,เปลี่ยนถ่ายน้ำมันเบรค',
    },
    { id: 2, equipment: 'กฉ 4488 นศ <br/> C7-11 : เก๋ง <br/> พขร.วิมล ไชยศร', additionalDetails: 'เปลี่ยนถ่ายน้ำมันเครื่อง' },
  ];
  const attachedFiles = [
    { name: 'เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค1.pdf' },
    { name: 'เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค2.pdf' },
    { name: 'เปลี่ยนถ่ายน้ำมันเกียร์-เปลี่ยนถ่ายน้ำมันเบรค3.pdf' },
  ];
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
      router.push('/repair-service-approve');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/repair-service-approve');
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม (ผจก.ฝ่าย)"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'อนุมัติใบแจ้งซ่อม (ผจก.ฝ่าย)',
          'อนุมัติใบแจ้งซ่อม',
        ]}
        paths={['', '', '/repair-service-approve']}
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
              <h2 className="mb-4 text-lg font-semibold">รายการแจ้งซ่อม</h2>
              <div className="mt-4">
                <table className="w-full table-auto border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="border p-2">ลำดับ</th>
                      <th className="border p-2">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                      <th className="border p-2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {problemDetails.length > 0 &&
                      problemDetails.map((problem) => (
                        <tr key={problem.id} >
                          <td className="border p-2 text-center">{problem.id}</td>
                          <td className="border p-2"><div dangerouslySetInnerHTML={{ __html: problem.equipment  }}></div></td>
                          {/* <td className="border p-2 text-center"></td> */}
                          <td className="border p-2 text-left">{problem.additionalDetails}</td>
                          <td></td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
              <div className="mt-4">
                <ul className="mt-5">
                  <ul className="mt-2 space-y-2">
                    {attachedFiles.map((file, index) => (
                      <li key={index} className="flex items-center justify-between rounded-lg p-2">
                        <span className="truncate py-1 text-sm font-medium text-gray-700">
                          {file.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {/* {attachedFiles.map((file, index) => (
                    <li key={index} className="border-bottom mt-1 flex items-center p-2">
                      {file.name}
                      <TableActions
                        id={index} // Encrypt the ID for security in URLs
                        onDelete={(id) => removeFile(id)}
                      />
                    </li>
                  ))} */}
                </ul>
              </div>
            </div>
            {!isViewMode && (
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
            )}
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
