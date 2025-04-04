'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน

interface EmployeeInfo {
  name: string;
  employeeId: string;
  position: string;
  department: string;
  section: string;
  division: string;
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

  const [requestDate, setRequestDate] = useState<string>(new Date().toISOString().slice(0, 16));
  const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({
    name: 'John Doe',
    employeeId: '12345',
    position: 'Manager',
    department: 'IT',
    section: 'Development',
    division: 'Software',
  });

  const [currentDate, setCurrentDate] = useState<string>('');
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');

  useEffect(() => {
    const now = new Date();
    const isoDate = now.toISOString().slice(0, 16);
    setCurrentDate(isoDate);
    setFormattedCurrentDate(formatDateThai(now));
    setFormattedRequestDate(formatDateThai(requestDate));
  }, [requestDate]);

  const handleRequestDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRequestDate(e.target.value);
    setFormattedRequestDate(formatDateThai(e.target.value));
  };

  const [equipmentType, setEquipmentType] = useState<string>('');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('');
  const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);

  // ข้อมูลอุปกรณ์สมมติ (แทนที่ด้วยข้อมูลจริงจาก API หรือฐานข้อมูล)
  const equipmentOptions = [
    { id: 'REG001', text: 'REG001 (Vehicle)' },
    { id: 'ENG002', text: 'ENG002 (Machine)' },
    // ... รายการอุปกรณ์อื่น ๆ
  ];

  const equipmentData: { [key: string]: EquipmentData } = {
    REG001: {
      registrationNumber: 'AB-1234',
      engineNumber: 'ENG-5678',
      equipmentType: 'Vehicle',
      phoneNumber: '081-123-4567',
      brand: 'Toyota',
      model: 'Camry',
      employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
      name: 'John Doe',
    },
    ENG002: {
      registrationNumber: 'N/A',
      engineNumber: 'ENG-9876',
      equipmentType: 'Machine',
      phoneNumber: 'N/A',
      brand: 'Komatsu',
      model: 'PC200',
      employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
      name: 'John Doe',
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

  // Handle form changes
  //   const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
  //     const { name, value } = e.target;
  //     setFormData((prev) => ({
  //       ...prev,
  //       [name]: value,
  //     }));
  //   };

  // Handle radio button changes
  //   const handleRadioChange = (value: string) => {
  //     setFormData((prev) => ({
  //       ...prev,
  //       status: value,
  //     }));
  //   };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form data submitted:');

    // Here you would send the data to your API
    // Example: saveUserGroup(formData).then(() => router.push('/permissions/user-groups'));

    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/service-type');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/service-type');
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="บันทึกรายการแจ้งซ่อม"
        pageName={[
          'ตั้งค่าข้อมูลพื้นฐาน',
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'บันทึกรายการแจ้งซ่อม',
          isEditMode ? 'แก้ไขบันทึกรายการแจ้งซ่อม' : 'เพิ่มบันทึกรายการแจ้งซ่อม',
        ]}
        paths={['', '', '/repair-service-records']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* <div className="w-full max-w-2xl"> */}

            <div className="w-full p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* ข้อมูลวันที่ */}
                <div className="border p-4 rounded-md">
                  <h2 className="text-lg font-semibold mb-4">วันที่</h2>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">วันที่แจ้งซ่อม:</label>
                    <input
                      type="text"
                      value={formattedCurrentDate}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
        
                  <div className="mb-2">
                    <label className="block text-sm font-medium">
                      วันที่ต้องการเข้ารับบริการ :
                    </label>
                    <input
                      type="text"
                      value={formattedRequestDate}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
                {/* ข้อมูลผู้แจ้งซ่อม */}
                <div className="border p-4 rounded-md">
                  <h2 className="text-lg font-semibold mb-4">ข้อมูลผู้แจ้งซ่อม</h2>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">ชื่อผู้แจ้งซ่อม:</label>
                    <input
                      type="text"
                      value={employeeInfo.name}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      value={employeeInfo.employeeId}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">ตำแหน่ง:</label>
                    <input
                      type="text"
                      value={employeeInfo.position}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">หน่วยงาน:</label>
                    <input
                      type="text"
                      value={employeeInfo.department}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">แผนก:</label>
                    <input
                      type="text"
                      value={employeeInfo.section}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">ฝ่าย:</label>
                    <input
                      type="text"
                      value={employeeInfo.division}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
              </div>

              <div className="border p-4 rounded-md">
                <h2 className="text-lg font-semibold mb-4">รายละเอียดการแจ้งซ่อม</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="mb-2">
                    <label className="block text-sm font-medium">ระบุประเภท:</label>
                    <select
                      value={equipmentType}
                      onChange={(e) => setEquipmentType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    >
                      <option value="">เลือกประเภท</option>
                      <option value="vehicle">ยานพาหนะ</option>
                      <option value="machine">เครื่องจักรโรงงาน</option>
                      <option value="electric">ระบบไฟฟ้า & แอร์สำนักงาน</option>
                      <option value="computer">เครื่องคอมพิวเตอร์</option>
                    </select>
                  </div>
                  <div className="mb-2">
                    <label className="block text-sm font-medium">เลขทะเบียน/เลขเครื่องยนต์:</label>
                    <select
                      value={selectedEquipment}
                      onChange={(e) => setSelectedEquipment(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    >
                      <option value="">เลือกเลขทะเบียน/เลขเครื่องยนต์</option>
                      {equipmentOptions.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.text}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* ข้อมูลอุปกรณ์ */}
                {equipmentDetails && (
                  <div className="mt-4">
                    <h3 className="text-md font-semibold mb-2">ข้อมูลอุปกรณ์</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="mb-2">
                        <label className="block text-sm font-medium">เลขทะเบียน:</label>
                        <input
                          type="text"
                          value={equipmentDetails.registrationNumber}
                          disabled
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div className="mb-2">
                        <label className="block text-sm font-medium">เลขเครื่องยนต์:</label>
                        <input
                          type="text"
                          value={equipmentDetails.engineNumber}
                          disabled
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div className="mb-2">
                        <label className="block text-sm font-medium">ประเภทอุปกรณ์:</label>
                        <input
                          type="text"
                          value={equipmentDetails.equipmentType}
                          disabled
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div className="mb-2">
                        <label className="block text-sm font-medium">เบอร์:</label>
                        <input
                          type="text"
                          value={equipmentDetails.phoneNumber}
                          disabled
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div className="mb-2">
                        <label className="block text-sm font-medium">ยี่ห้อ:</label>
                        <input
                          type="text"
                          value={equipmentDetails.brand}
                          disabled
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div className="mb-2">
                        <label className="block text-sm font-medium">รุ่น:</label>
                        <input
                          type="text"
                          value={equipmentDetails.model}
                          disabled
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                    </div>

                    {/* ผู้ครอบครอง */}
                    <div className="mt-4">
                      <label className="block text-sm font-medium">ผู้ครอบครอง:</label>
                      <input
                        type="text"
                        value={`${equipmentDetails.employeeId} ${equipmentDetails.name}`}
                        disabled
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-4 pt-6 border-t">
              <button
                type="submit"
                className="flex items-center px-3 py-2 text-sm font-medium rounded-lg transition primary-root text-white hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300"
              >
                {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center px-3 py-2 text-sm font-medium rounded-lg border bg-red-800 border-gray-300 text-white hover:bg-red-700 transition"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
