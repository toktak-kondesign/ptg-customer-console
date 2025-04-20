'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select2 from '@/components/ui/select/Select2';
import { useParams, useRouter } from "next/navigation";
import { decryptId } from "@/utils/idEncryption";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Swal from "sweetalert2";
import thaiAddressData from "@/data/api_province_with_amphure_tambon.json";

export default function DepartmentFormPage() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string || 'new';
    const isEditMode = id !== 'new';

    // Form states
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [formData, setFormData] = useState({
        customer_code: '',
        company_name: '',
        tax_id: '',
        address: '',
        telephone: '',
        contact_name: '',
        fax: '',
        email: '',
        status: 'ใช้งาน',
        province_id: '',
        amphure_id: '',
        tambon_id: '',
        zip_code: '',
        parent_company_id: '',
    });

    // Thai address states
    const [provinces, setProvinces] = useState<Array<{ id: number, name_th: string }>>([]);
    const [districts, setDistricts] = useState<Array<{ id: number, name_th: string }>>([]);
    const [subDistricts, setSubDistricts] = useState<Array<{ id: number, name_th: string, zip_code: string }>>([]);

    // Load Thai provinces data
    useEffect(() => {
        try {
            // Load all provinces from the JSON data
            if (thaiAddressData && Array.isArray(thaiAddressData)) {
                const provincesData = thaiAddressData.map(province => ({
                    id: province.id,
                    name_th: province.name_th
                }));
                setProvinces(provincesData);
            }
        } catch (error) {
            console.error('Error loading province data:', error);
        }
    }, []);

    // Update districts when province changes
    useEffect(() => {
        if (formData.province_id) {
            try {
                const provinceId = parseInt(formData.province_id);
                const selectedProvince = thaiAddressData.find(p => p.id === provinceId);

                if (selectedProvince && selectedProvince.amphure) {
                    const districtsData = selectedProvince.amphure.map(district => ({
                        id: district.id,
                        name_th: district.name_th
                    }));
                    setDistricts(districtsData);

                    // Reset sub-district selection when province changes
                    setFormData(prev => ({ ...prev, amphure_id: '', tambon_id: '' }));
                    setSubDistricts([]);
                }
            } catch (error) {
                console.error('Error updating districts:', error);
            }
        } else {
            setDistricts([]);
            setSubDistricts([]);
        }
    }, [formData.province_id]);

    // Update sub-districts when district changes
    useEffect(() => {
        if (formData.province_id && formData.amphure_id) {
            try {
                const provinceId = parseInt(formData.province_id);
                const districtId = parseInt(formData.amphure_id);

                const selectedProvince = thaiAddressData.find(p => p.id === provinceId);
                if (selectedProvince) {
                    const selectedDistrict = selectedProvince.amphure.find(d => d.id === districtId);

                    if (selectedDistrict && selectedDistrict.tambon) {
                        const subDistrictsData = selectedDistrict.tambon.map(subDistrict => ({
                            id: subDistrict.id,
                            name_th: subDistrict.name_th,
                            zip_code: String(subDistrict.zip_code)
                        }));
                        setSubDistricts(subDistrictsData);

                        // Reset sub-district selection when district changes
                        setFormData(prev => ({ ...prev, tambon_id: '' }));
                    }
                }
            } catch (error) {
                console.error('Error updating sub-districts:', error);
            }
        } else {
            setSubDistricts([]);
        }
    }, [formData.province_id, formData.amphure_id]);

    // Load data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            setIsLoading(true);

            // In a real application, you would fetch data from an API
            // For demonstration, we're using mock data
            setTimeout(() => {
                try {
                    const numericId = decryptId(id);
                    console.log(`Loading company data for ID: ${numericId}`);

                    // Mock data based on ID
                    if (numericId === 1) {
                        setFormData({
                            customer_code: '12345',
                            company_name: 'บริษัท ปตท. จำกัด (มหาชน)',
                            tax_id: '123456789',
                            address: '555 ถนนวิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900',
                            telephone: '02-123-4567',
                            contact_name: 'คุปติกร ดำเนิน',
                            fax: '02-123-4567',
                            email: 'contact@ptt.co.th',
                            status: 'ใช้งาน',
                            province_id: '1', // กรุงเทพมหานคร
                            amphure_id: '1007', // เขตปทุมวัน
                            tambon_id: '100703', // ปทุมวัน
                            zip_code: '10900',
                            parent_company_id: '1',
                        });
                    } else if (numericId === 2) {
                        setFormData({
                            customer_code: '12345',
                            company_name: 'บริษัท พีทีจี เอ็นเนอร์ยี จำกัด (มหาชน)',
                            tax_id: '123456789',
                            address: '90 อาคารซีดับเบิ้ลยู ทาวเวอร์ เอ ชั้นที่ 33 ถนนรัชดาภิเษก แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310',
                            telephone: '02-168-3377',
                            contact_name: 'คุปติกร ดำเนิน',
                            fax: '02-168-3377',
                            email: 'info@ptgenergy.co.th',
                            status: 'ใช้งาน',
                            province_id: '1', // กรุงเทพมหานคร
                            amphure_id: '1042', // เขตห้วยขวาง
                            tambon_id: '104202', // ห้วยขวาง
                            zip_code: '10310',
                            parent_company_id: '2',
                        });
                    } else {
                        // ID not found
                        Swal.fire({
                            icon: 'error',
                            title: 'ไม่พบข้อมูล',
                            text: 'ไม่พบข้อมูลบริษัทที่ต้องการแก้ไข'
                        }).then(() => {
                            router.push('/department');
                        });
                    }
                } catch (error) {
                    console.error('Error:', error);
                    Swal.fire({
                        icon: 'error',
                        title: 'เกิดข้อผิดพลาด',
                        text: 'ไม่สามารถโหลดข้อมูลได้'
                    }).then(() => {
                        router.push('/department');
                    });
                } finally {
                    setIsLoading(false);
                }
            }, 500); // Simulate API call delay
        }
    }, [id, isEditMode, router]);

    // Handle input changes
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Custom handlers for TextArea and Select components
    const handleTextAreaChange = (value: string, name: string) => {
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSelectChange = (value: string) => {
        setFormData(prev => ({
            ...prev,
            status: value
        }));
    };

    // Handle select change for address components
    const handleAddressSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // เมื่อมีการเลือกตำบล ให้นำรหัสไปรษณีย์มาใส่อัตโนมัติ
        if (name === 'tambon_id' && value) {
            try {
                const provinceId = parseInt(formData.province_id);
                const districtId = parseInt(formData.amphure_id);
                const tambonId = parseInt(value);

                const selectedProvince = thaiAddressData.find(p => p.id === provinceId);
                if (selectedProvince) {
                    const selectedDistrict = selectedProvince.amphure.find(d => d.id === districtId);
                    if (selectedDistrict) {
                        const selectedTambon = selectedDistrict.tambon.find(t => t.id === tambonId);
                        if (selectedTambon) {
                            setFormData(prev => ({
                                ...prev,
                                zip_code: String(selectedTambon.zip_code)
                            }));
                        }
                    }
                }
            } catch (error) {
                console.error('Error setting zip code:', error);
            }
        }
    };

    // Handle form submission
    const handleSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setIsLoading(true);

        // Validate form (basic validation)
        if (!formData.company_name) {
            Swal.fire({
                icon: 'error',
                title: 'กรุณากรอกข้อมูล',
                text: 'กรุณากรอกชื่อหน่วยงาน'
            });
            setIsLoading(false);
            return;
        }

        // Simulate API call
        setTimeout(() => {
            Swal.fire({
                icon: 'success',
                title: 'บันทึกข้อมูลสำเร็จ',
                text: isEditMode ? 'แก้ไขข้อมูลหน่วยงานเรียบร้อยแล้ว' : 'เพิ่มข้อมูลหน่วยงานเรียบร้อยแล้ว'
            }).then(() => {
                router.push('/department');
            });
            setIsLoading(false);
        }, 1000);
    };

    return (
        <div className="w-full p-4">
            <PageBreadCrumb
                pageTitle={isEditMode ? "แก้ไขข้อมูลหน่วยงาน" : "เพิ่มข้อมูลหน่วยงาน"}
                pageName={[
                    "จัดการข้อมูล",
                    "ข้อมูลหน่วยงาน",
                    isEditMode ? "แก้ไขข้อมูล" : "เพิ่มข้อมูล"
                ]}
                paths={[
                    '',
                    '/department',
                    '#'
                ]}
            />

            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
                <form onSubmit={handleSubmit} className="text-sm">
                    <div className="flex grid grid-cols-1 md:grid-cols-2 gap-1">

                        <div className="mb-3">
                            <label htmlFor="customer_code" className="block text-sm font-medium text-gray-700 mb-1">
                                รหัสลูกค้า
                            </label>
                            <Input
                                id="customer_code"
                                name="customer_code"
                                className="w-full"
                                defaultValue={formData.customer_code}
                                onChange={handleInputChange}
                                placeholder="กรุณากรอกรหัสลูกค้า"
                            />
                        </div>
                        <div className="mb-3">
                            <Button
                                variant="secondary"
                                className="mt-6 py-[calc(var(--spacing)*2.5)] bg-slate-400 text-[#000] dark:bg-slate-800 dark:text-slate-100"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 0 0-3.7-3.7 48.678 48.678 0 0 0-7.324 0 4.006 4.006 0 0 0-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 0 0 3.7 3.7 48.656 48.656 0 0 0 7.324 0 4.006 4.006 0 0 0 3.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3-3 3" />
                                </svg>
                                เชื่อมข้อมูล
                            </Button>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-2 gap-6">
                        {/* Company Name */}
                        <div className="grid grid-cols-2 md:grid-cols-2 gap-2">
                            <div className="mb-3">
                                <label htmlFor="company_name" className="block text-sm font-medium text-gray-700 mb-1">
                                    ชื่อหน่วยงาน <span className="text-red-500">*</span>
                                </label>
                                <Input
                                    id="company_name"
                                    name="company_name"
                                    defaultValue={formData.company_name}
                                    onChange={handleInputChange}
                                    placeholder="กรุณากรอกชื่อหน่วยงาน"
                                />
                            </div>
                            <div className="mb-3">
                                <label htmlFor="company_name" className="block text-sm font-medium text-gray-700 mb-1">
                                    เลขประจำตัวผู้เสียภาษี <span className="text-red-500">*</span>
                                </label>
                                <Input
                                    id="tax_id"
                                    name="tax_id"
                                    defaultValue={formData.tax_id}
                                    onChange={handleInputChange}
                                    placeholder="กรุณากรอกเลขประจำตัวผู้เสียภาษี"
                                />
                            </div>
                        </div>
                        <div className="mb-3">
                            <label htmlFor="parent_company_id" className="block text-sm font-medium text-gray-700 mb-1">
                                สังกัดภายใต้บริษัท <span className="text-red-500">*</span>
                            </label>
                            <Select2
                                options={[
                                    { value: '1', label: 'บริษัท ปตท. จำกัด (มหาชน)' },
                                    { value: '2', label: 'บริษัท พีทีจี เอ็นเนอร์ยี จำกัด (มหาชน)' },
                                    { value: '3', label: 'บริษัท บางจาก คอร์ปอเรชั่น จำกัด (มหาชน)' }
                                ]}
                                value={formData.parent_company_id || ''}
                                onChange={value => setFormData(prev => ({ ...prev, parent_company_id: value }))}
                                placeholder="เลือกบริษัทแม่"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* contact_name */}

                        <div className="mb-3">
                            <label htmlFor="contact_name" className="block text-sm font-medium text-gray-700 mb-1">
                                ชื่อผู้ติดต่อ
                            </label>
                            <Input
                                id="contact_name"
                                name="contact_name"
                                defaultValue={formData.contact_name}
                                onChange={handleInputChange}
                                placeholder="กรุณากรอกชื่อผู้ติดต่อ"
                            />
                        </div>
                        {/* Email */}
                        <div className="mb-3">
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                                อีเมล
                            </label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                defaultValue={formData.email}
                                onChange={handleInputChange}
                                placeholder="example@company.com"
                            />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="telephone" className="block text-sm font-medium text-gray-700 mb-1">
                                หมายเลขโทรศัพท์
                            </label>
                            <Input
                                id="telephone"
                                name="telephone"
                                defaultValue={formData.telephone}
                                onChange={handleInputChange}
                                placeholder="กรุณากรอกหมายเลขโทรศัพท์"
                            />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="fax" className="block text-sm font-medium text-gray-700 mb-1">
                                หมายเลขโทรสาร
                            </label>
                            <Input
                                id="fax"
                                name="fax"
                                defaultValue={formData.fax}
                                onChange={handleInputChange}
                                placeholder="กรุณากรอกหมายเลขโทรสาร"
                            />
                        </div>
                    </div>

                    {/* Address (full width) */}
                    <div className="mb-3 mt-2">
                        <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                            ที่อยู่
                        </label>
                        <TextArea
                            placeholder="กรุณากรอกที่อยู่"
                            value={formData.address}
                            onChange={(value) => handleTextAreaChange(value, 'address')}
                            rows={4}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* จังหวัด */}
                        <div className="mb-3">
                            <label htmlFor="province_id" className="block text-sm font-medium text-gray-700 mb-1">
                                จังหวัด
                            </label>
                            <select
                                id="province_id"
                                name="province_id"
                                value={formData.province_id}
                                onChange={handleAddressSelectChange}
                                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                            >
                                <option value="">-- เลือกจังหวัด --</option>
                                {provinces.map(province => (
                                    <option key={province.id} value={province.id}>
                                        {province.name_th}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* อำเภอ */}
                        <div className="mb-3">
                            <label htmlFor="amphure_id" className="block text-sm font-medium text-gray-700 mb-1">
                                อำเภอ
                            </label>
                            <select
                                id="amphure_id"
                                name="amphure_id"
                                value={formData.amphure_id}
                                onChange={handleAddressSelectChange}
                                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                                disabled={!formData.province_id}
                            >
                                <option value="">-- เลือกอำเภอ --</option>
                                {districts.map(district => (
                                    <option key={district.id} value={district.id}>
                                        {district.name_th}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* ตำบล */}
                        <div className="mb-3">
                            <label htmlFor="tambon_id" className="block text-sm font-medium text-gray-700 mb-1">
                                ตำบล
                            </label>
                            <select
                                id="tambon_id"
                                name="tambon_id"
                                value={formData.tambon_id}
                                onChange={handleAddressSelectChange}
                                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                                disabled={!formData.amphure_id}
                            >
                                <option value="">-- เลือกตำบล --</option>
                                {subDistricts.map(subDistrict => (
                                    <option key={subDistrict.id} value={subDistrict.id}>
                                        {subDistrict.name_th} ({subDistrict.zip_code})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="mb-3">
                            <label htmlFor="zip_code" className="block text-sm font-medium text-gray-700 mb-1">
                                รหัสไปรษณีย์
                            </label>
                            <Input
                                id="zip_code"
                                name="zip_code"
                                type="number"
                                className="w-full rounded-lg border border-stroke bg-transparent py-2 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                                defaultValue={formData.zip_code}
                                onChange={handleInputChange}
                                placeholder="กรุณากรอกรหัสไปรษณีย์"
                            />
                        </div>
                    </div>

                    {/* Status */}


                    <div className="flex items-center space-x-4">
                        <label className="w-1/12 text-gray-700">สถานะ :<span className="text-red-500"> *</span></label>
                        <input
                            type="radio"
                            name="status"
                            className="ml-2"
                            checked={formData.status === 'active'}
                            onChange={() => handleSelectChange('active')}
                            required
                        />
                        <label className="text-gray-700">เปิดใช้งาน</label>
                        <input
                            type="radio"
                            name="status"
                            className="ml-4"
                            checked={formData.status === 'inactive'}
                            onChange={() => handleSelectChange('inactive')}
                        />
                        <label className="text-gray-700">ปิด</label>
                    </div>
                    {/* Button group */}
                    <div className="flex justify-end space-x-4 mt-6">

                        <Button
                            variant="secondary"
                            className="primary-root text-white"
                            disabled={isLoading}
                            onClick={() => handleSubmit()}
                        >
                            {isLoading ? 'กำลังบันทึก...' : (isEditMode ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล')}
                        </Button>

                        <Button
                            className="bg-red-800 hover:bg-red-600 transition-colors text-white"
                            onClick={() => router.push('/department')}
                            disabled={isLoading}
                        >
                            ยกเลิก
                        </Button>
                    </div>
                </form>
            </div >
        </div >
    );
}