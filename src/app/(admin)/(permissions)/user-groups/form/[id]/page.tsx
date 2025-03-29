'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Metadata } from "next";
import Swal, { SweetAlertResult } from "sweetalert2";

export default function UserGroupFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const isEditMode = id !== 'new';

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        status: 'active'
    });

    // Load data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            // This would be replaced with your actual API call
            // Example: fetchUserGroup(id).then(data => setFormData(data));

            // For now, we'll use mock data
            setFormData({
                name: 'เจ้าหน้าที่',
                description: 'คำอธิบายกลุ่มผู้ใช้',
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
            text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}กลุ่มผู้ใช้เรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง'
        }).then(() => {
            // Navigate back to the list page
            router.push('/user-groups');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/user-groups');
    };

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="กลุ่มผู้เข้าใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "กลุ่มผู้เข้าใช้งาน",
                    isEditMode ? "แก้ไขกลุ่มผู้เข้าใช้งาน" : "เพิ่มกลุ่มผู้เข้าใช้งาน"
                ]}
                paths={[
                    '',
                    '/user-groups'
                ]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                                ชื่อกลุ่ม (TH) :<span className="text-red-500"> *</span>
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
                                คำอธิบาย (TH) :
                            </label>
                            <div className="w-10/12 md:w-10/12">
                                <textarea
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="description"
                                    name="description"
                                    rows={5}
                                    value={formData.description}
                                    onChange={handleChange}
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
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                </svg>

                                {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'เพิ่มกลุ่ม'}
                            </button>

                            <button
                                type="button"
                                onClick={handleCancel}
                                className="flex items-center px-3 py-2 text-sm font-medium rounded-lg border bg-red-800 border-gray-300 text-white hover:bg-red-700 transition"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                </svg>

                                ยกเลิก
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    )
}