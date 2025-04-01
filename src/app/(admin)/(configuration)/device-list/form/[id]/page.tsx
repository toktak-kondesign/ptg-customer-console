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
        EquipID: '',
        status_eq: '',
        status: 'active'
    });

    // Load data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            // This would be replaced with your actual API call
            // Example: fetchUserGroup(id).then(data => setFormData(data));

            // For now, we'll use mock data
            setFormData({
                EquipID: 'EQ600300272',
                status_eq: 'active',
                status: 'active'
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
            text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง'
        }).then(() => {
            // Navigate back to the list page
            router.push('/device-list');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/device-list');
    };

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="ประเภทอุปกรณ์"
                pageName={[
                    "ตั้งค่าข้อมูลพื้นฐาน",
                    "ข้อมูลอุปกรณ์",
                    "ประเภทอุปกรณ์",
                    isEditMode ? "แก้ไขประเภทอุปกรณ์" : "เพิ่มประเภทอุปกรณ์"
                ]}
                paths={[
                    '',
                    '',
                    '/device-list'
                ]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            EquipID  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="EquipID"
                                    name="EquipID"
                                    value={formData.EquipID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            Status  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <Select
                                    placeholder="ทั้งหมด"
                                    options={[
                                        { value: '0', label: 'สถานะปกติ' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            <label className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                               Inactive
                            </label>
                            <div className="flex space-x-6">
                                <div className="flex items-center space-x-2">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="status_eq"
                                        id="status_eq"
                                        checked={formData.status_eq === 'notactive'}
                                        onChange={() => handleRadioChange('notactive')}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            ชื่อรถ/เครื่องจักร/อุปกรณ์  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="EquipID"
                                    name="EquipID"
                                    value={formData.EquipID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            ReasonCode :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="EquipID"
                                    name="EquipID"
                                    value={formData.EquipID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="w-8/12 md:w-8/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="EquipID"
                                    name="EquipID"
                                    value={formData.EquipID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                                หมวดอุปกรณ์  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <Select
                                    placeholder="ทั้งหมด"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                        { value: '1', label: 'ยานพาหนะ' },
                                        { value: '2', label: 'เครื่องจักรโรงงาน' },
                                        { value: '3', label: 'ระบบไฟฟ้า & แอร์สำนักงาน' },
                                        { value: '4', label: 'เครื่องคอมพิวเตอร์' },
                                        { value: '5', label: 'งานซ่อมอาคาร & ก่อสร้าง' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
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