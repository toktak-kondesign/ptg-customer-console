'use client';
import * as React from 'react';
import { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import Button from '@/components/ui/button/Button';
import callApi from '@/services/api';
import TimeDurationSelector, { Duration } from '@/components/form/TimeDurationSelector';
import { showApiErrorAlert } from '@/utils/errorHandler';

interface InsertItem {
  repair_type_id: string;
  repair_list_name: string;
  image_name: string;
  hour: number;
  minute: number;
  status: number;
}

interface ServiceType {
  running_no: number;
  repair_type_id: string;
  type_name: string;
  image_name: any;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  responsible: any;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
}

interface ResponsibleItem {
  id: string;
  text: string;
}

export default function ServiceTypeListFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || 'new';
  const main = params?.main as string;
  const isEditMode = id !== 'new';
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [serviceType, setServiceType] = useState<ServiceType>();
  const [insertData, setInsertData] = useState<InsertItem>({
    repair_list_name: '',
    repair_type_id: '',
    image_name: '',
    hour: 0,
    minute: 0,
    status: 0,
  });

  useEffect(() => {
    const fetchServiceTypeData = async () => {
      try {
        const responseEditData = await callApi<ServiceType>(
          `${API_BASE_URL}/v1/servicetype/view/${main}`,
          'GET',
        );

        console.log('EDIT :: ', responseEditData);
        setServiceType(responseEditData);
        setInsertData((prevDuration) => ({
          ...prevDuration, // ใช้ spread operator เพื่อเก็บข้อมูล id, name เดิมไว้
          repair_type_id: responseEditData.repair_type_id,
        }));
      } catch (error) {
        console.error('Error loading user data:', error);
        // router.push('/users');
      }
    };
    const fetchServiceTypeListData = async () => {
      if (isEditMode && id !== 'new') {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/servicetype-list/view/${id}`,
            'GET',
          );

          console.log('EDIT :: ', responseEditData);
          setInsertData(responseEditData);
        } catch (error) {
          console.error('Error loading user data:', error);
          // router.push('/users');
        }
      }
    };
    fetchServiceTypeData();
    fetchServiceTypeListData();
  }, [id, isEditMode, router]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;
    if (type === 'file' && files && files.length > 0) {
      setInsertData((prevData) => ({
        ...prevData,
        [name]: files[0],
      }));
    } else {
      setInsertData((prevData) => ({
        ...prevData,
        [name]:
          type === 'radio' ? parseInt(value) : type === 'checkbox' ? (checked ? 1 : 0) : value,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const method = isEditMode ? 'PUT' : 'POST';
    const url = isEditMode
      ? `${API_BASE_URL}/v1/servicetype-list/update/${id}`
      : `${API_BASE_URL}/v1/servicetype-list/insert`;

    try {
      const response = await callApi<any>(url, method, insertData);
      // For demo purposes, just log and navigate back
      if (response) {
        setIsLoading(false);
        Swal.fire({
          title: 'สำเร็จ!',
          text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
          icon: 'success',
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push(`/service-type/list/${main}`));
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDurationChange = useCallback(
    (newDuration: Duration): void => {
      setInsertData((prevDuration) => ({
        ...prevDuration, // ใช้ spread operator เพื่อเก็บข้อมูล id, name เดิมไว้
        hour: newDuration.hours,
        minute: newDuration.minutes,
      }));
    },
    [setInsertData],
  );

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="รายการบำรุงรักษา"
        pageName={[
          'ตั้งค่าข้อมูลพื้นฐาน',
          'ประเภทงานซ่อม',
          'รายการบำรุงรักษา',
          isEditMode ? 'แก้ไขรายการบำรุงรักษา' : 'เพิ่มรายการบำรุงรักษา',
        ]}
        paths={['', '/service-type', `/service-type/list/${main}`]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                ประเภทงานซ่อม :
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="type_name"
                  name="type_name"
                  defaultValue={serviceType?.type_name}
                  onChange={handleInputChange}
                  disabled
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                รายการซ่อมบำรุง :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="repair_list_name"
                  name="repair_list_name"
                  defaultValue={insertData.repair_list_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-start gap-4">
              <label htmlFor="description" className="w-2/12 md:w-2/12 text-sm font-medium mt-2">
                รูปภาพ :
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="file"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="image_name"
                  name="image_name"
                  defaultValue={insertData.image_name}
                  onChange={handleInputChange}
                  //   required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                ระยะเวลาดำเนินการ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <TimeDurationSelector
                  initialHours={insertData.hour} // ส่งค่าชั่วโมงเริ่มต้น
                  initialMinutes={insertData.minute} // ส่งค่านาทีเริ่มต้น
                  onDurationChange={handleDurationChange} // เมื่อค่าเปลี่ยน จะเรียก setSelectedDuration เพื่ออัปเดต state
                />
                {/* <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="name"
                  name="name"
                  value={formData.period}
                  onChange={handleChange}
                  required
                /> */}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <label className="w-1/6 text-gray-700">
                สถานะ :<span className="text-red-500"> *</span>
              </label>
              <input
                type="radio"
                className="ml-2"
                name="status"
                id="statusOpen"
                value={0}
                required
                checked={insertData?.status === 0}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">เปิดใช้งาน</label>
              <input
                type="radio"
                className="ml-4"
                name="status"
                id="statusOff"
                value={1}
                required
                checked={insertData?.status === 1}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">ปิด</label>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <Button
                variant="secondary"
                className="primary-root text-white"
                disabled={isLoading}
                type="submit"
              >
                {isLoading ? 'กำลังบันทึก...' : isEditMode ? 'บันทึกการแก้ไข' : 'บันทึก'}
              </Button>
              <Button
                type="button"
                className="bg-red-800 hover:bg-red-600 transition-colors text-white"
                onClick={() => router.push(`/service-type/list/${main}`)}
                disabled={isLoading}
              >
                ยกเลิก
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
