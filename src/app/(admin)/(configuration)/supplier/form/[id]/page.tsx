'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import MultiSelect from '@/components/form/MultiSelect';
import Select from '@/components/form/Select';

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== 'new';
  // Form state
  const [formData, setFormData] = useState({
    id: 1,
    code: '',
    supplierName: '',
    taxId: '',
    contactPerson: '',
    address: '',
    province: '',
    district: '',
    subdistrict: '',
    zipCoode: '',
    phoneNumber: '',
    fax: '',
    email: '',
    serviceType: [],
    status: 'active',
  });

  // Load data if in edit mode
  useEffect(() => {
    if (isEditMode) {
      // This would be replaced with your actual API call
      // Example: fetchUserGroup(id).then(data => setFormData(data));

      // For now, we'll use mock data
      setFormData({
        id: 1,
        code: 'S1804810',
        supplierName: 'บริษัท ทดสอบ จำกัด',
        taxId: '0000000000000',
        contactPerson: 'นายดำดี ดีใจ',
        address: 'xxxxxxxx',
        province: '0',
        district: '0',
        subdistrict: '0',
        zipCoode: '10260',
        phoneNumber: '088-7898544',
        fax: '02-222-2222',
        email: 'demo@gmail.com',
        serviceType: [],
        status: 'active',
      });
    }
  }, [isEditMode, id]);

  // Handle form changes
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  // Handle radio button changes
  const handleRadioChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      status: value,
    }));
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form data submitted:', formData);
    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/supplier');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/supplier');
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="Supplier"
        pageName={[
          'ตั้งค่าข้อมูลพื้นฐาน',
          'Supplier',
          isEditMode ? 'แก้ไข Supplier' : 'เพิ่ม Supplier',
        ]}
        paths={['', '/service-type']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                รหัส Supplier :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="code"
                  name="code"
                  value={formData.code}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                ชื่อ Supplier :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="supplierName"
                  name="supplierName"
                  value={formData.supplierName}
                  onChange={handleChange}
                  required
                />
              </div>
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                ประเภท :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
              <Select
                  placeholder="เลือกประเภท"
                  options={[{ value: '0', label: 'นิติบุคคล' },
                    { value: '1', label: 'บุคคลธรรมดา' },
                    { value: '2', label: 'ราชการ' },]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  onChange={(value) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      district: value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                เลขประจำตัวผู้เสียภาษี :<span className="text-red-500"> *</span>
              </label>
              <div className="w-6/12 md:w-6/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="supplierName"
                  name="supplierName"
                  value={formData.taxId}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="address" className="w-2/12 md:w-2/12 text-sm font-medium">
                ที่อยู่ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-7">
              <label htmlFor="province" className="w-2/12 md:w-2/12 text-sm font-medium">
                จังหวัด :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <Select
                  placeholder="เลือกจังหวัด"
                  options={[{ value: '0', label: 'กรุงเทพมหานคร' }]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  onChange={(value) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      province: value,
                    }))
                  }
                />
              </div>

              <label htmlFor="district" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                อำเภอ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <Select
                  placeholder="เลือกอำเภอ"
                  options={[{ value: '0', label: 'บางนา' }]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  onChange={(value) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      district: value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex items-center gap-7">
              <label htmlFor="subdistrict" className="w-2/12 md:w-2/12 text-sm font-medium">
                ตำบล :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <Select
                  placeholder="เลือกตำบล"
                  options={[{ value: '0', label: 'บางนาเหนือ' }]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  onChange={(value) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      subdistrict: value,
                    }))
                  }
                  defaultValue={formData.subdistrict}
                />
              </div>
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                รหัสไปรษณีย์ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="zipCoode"
                  name="zipCoode"
                  value={formData.zipCoode}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-7">
              <label htmlFor="subdistrict" className="w-2/12 md:w-2/12 text-sm font-medium">
                โทรศัพท์ :
              </label>
              <div className="w-4/12 md:w-4/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  required
                />
              </div>
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                โทรสาร :
              </label>
              <div className="w-4/12 md:w-4/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="fax"
                  name="fax"
                  value={formData.fax}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="address" className="w-2/12 md:w-2/12 text-sm font-medium">
                อีเมล :
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="address" className="w-2/12 md:w-2/12 text-sm font-medium">
                ผู้ประสานงาน :
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="contactPerson"
                  name="contactPerson"
                  value={formData.contactPerson}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                ประเภทงานซ่อม :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <MultiSelect
                  label=""
                  options={[
                    { value: '1', text: 'ยานพาหนะ', selected: false },
                    { value: '2', text: 'เครื่องจักรโรงงาน', selected: false },
                    { value: '3', text: 'ระบบไฟฟ้า & แอร์สำนักงาน', selected: false },
                    { value: '4', text: 'เครื่องคอมพิวเตอร์', selected: false },
                    { value: '5', text: 'งานซ่อมอาคาร & ก่อสร้าง', selected: false },
                  ]}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-2/12 md:w-2/12 text-sm font-medium">
                สถานะ :<span className="text-red-500"> *</span>
              </label>
              <div className="flex space-x-6">
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="status"
                    id="statusActive"
                    checked={formData.status === 'active'}
                    onChange={() => handleRadioChange('active')}
                  />
                  <label htmlFor="statusActive" className="text-sm">
                    เปิดใช้งาน
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="status"
                    id="statusInactive"
                    checked={formData.status === 'inactive'}
                    onChange={() => handleRadioChange('inactive')}
                  />
                  <label htmlFor="statusInactive" className="text-sm">
                    ปิด
                  </label>
                </div>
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
