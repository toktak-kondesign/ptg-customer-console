'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";

export default function UserGroupFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const mainId = params.main as string;

    const isEditMode = id !== 'new';

    // Form state
    const [formData, setFormData] = useState({
        type_name: 'ยานพาหนะ',
        name: '',
        image: '',
        period:'',
        status: 'active'
    });

    // Load data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            // This would be replaced with your actual API call
            // Example: fetchUserGroup(id).then(data => setFormData(data));

            // For now, we'll use mock data
            setFormData({
                type_name: 'ยานพาหนะ',
                image: '',
                name: 'น้ำยาหม้อน้ำ',
                period: '0 วัน 00:30:00 ชม.',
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
            router.push(`/service-type/list/${mainId}`);
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push(`/service-type/list/${mainId}`);
    };

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="รายการบำรุงรักษา"
                pageName={[
                    "ตั้งค่าข้อมูลพื้นฐาน",
                    "ประเภทงานซ่อม",
                    isEditMode ? "แก้ไขรายการบำรุงรักษา" : "เพิ่มรายการบำรุงรักษา"
                ]}
                paths={[
                    '',
                    '/service-type'
                ]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                                ประเภทงานซ่อม  :
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="type_name"
                                    name="type_name"
                                    value={formData.type_name}
                                    onChange={handleChange}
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
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <label htmlFor="description" className="w-2/12 md:w-2/12 text-sm font-medium mt-2">
                                รูปภาพ  :
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <input
                                    type="file"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="name"
                                    name="name"
                                    value={formData.image}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            ระยะเวลาดำเนินการ :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="name"
                                    name="name"
                                    value={formData.period}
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