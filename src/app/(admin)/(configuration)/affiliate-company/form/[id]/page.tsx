'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import Select from "@/components/form/Select";

export default function UserGroupFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const isEditMode = id !== 'new';
    const [, setStatusFilter] = useState<string>('');

    // Form state
    const [formData, setFormData] = useState({
        companyName: '',
        companyID: '',
        taxID: '',
        tel: '',
        fax: '',
        email: '',
        address: '',
        province: '',
        district: '',
        subdistrict: '',
        zipCoode: '',
        status: ''
    });

    // Load data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            // This would be replaced with your actual API call
            // Example: fetchUserGroup(id).then(data => setFormData(data));

            // For now, we'll use mock data
            setFormData({
                companyID: '0000001',
                companyName: 'บริษัท ผาทองทุ่งสง จำกัด',
                taxID: '000000000000',
                tel: '1634',
                fax: '',
                email: 'demo@gmail.com',
                address: 'เลขที่ 47/1 ถ.ท่าแพใต้',
                province: '',
                district: '',
                subdistrict: '',
                zipCoode: '',
                status: 'active',
            });
        }
    }, [isEditMode, id]);

    // Handle form changes
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle radio button changes
    const handleRadioChange = (value: string) => {
        setFormData(prev => ({
            ...prev,
            status: value
        }));
    };

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Form data submitted:', formData);

        // Here you would send the data to your API
        // Example: saveUserGroup(formData).then(() => router.push('/permissions/user-groups'));

        // Show success message
        Swal.fire({
            title: 'บันทึกสำเร็จ!',
            text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}บริษัทในเครือเรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง'
        }).then(() => {
            // Navigate back to the list page
            router.push('/affiliate-company');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/affiliate-company');
    };

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="บริษัทในเครือ"
                pageName={[
                    "ตั้งค่าข้อมูลพื้นฐาน",
                    "บริษัทในเครือ",
                    isEditMode ? "แก้ไขบริษัทในเครือ" : "เพิ่มบริษัทในเครือ"
                ]}
                paths={[
                    '',
                    '/affiliate-company',
                ]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            รหัสบริษัท  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="companyID"
                                    name="companyID"
                                    value={formData.companyID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                                ชื่อบริษัท  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="companyName"
                                    name="companyName"
                                    value={formData.companyName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div> <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                                เลขประจำตัวผู้เสียภาษี  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="taxID"
                                    name="taxID"
                                    value={formData.taxID}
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
                  id="tel"
                  name="tel"
                  value={formData.tel}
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
                                    <label htmlFor="statusActive" className="text-sm">เปิดใช้งาน</label>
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
                                    <label htmlFor="statusInactive" className="text-sm">ปิด</label>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end space-x-4 pt-6 border-t">
                            <button
                                type="submit"
                                className="flex items-center px-3 py-2 text-sm font-medium rounded-lg transition primary-root text-white hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300"
                            >
                                {/* <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                </svg> */}

                                {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
                            </button>

                            <button
                                type="button"
                                onClick={handleCancel}
                                className="flex items-center px-3 py-2 text-sm font-medium rounded-lg border bg-red-800 border-gray-300 text-white hover:bg-red-700 transition"
                            >
                                {/* <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                </svg> */}

                                ยกเลิก
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    )
}