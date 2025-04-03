'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal, { SweetAlertResult } from "sweetalert2";
import Select from "@/components/form/Select";
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import TableActions from "@/components/ui/table/TableActions";
import { encryptId, decryptId } from "@/utils/idEncryption";

export default function UserGroupFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const isEditMode = id !== 'new';
    const [, setStatusFilter] = useState<string>('');

    // Form state
    const [formData, setFormData] = useState({
        EquipID: '',
        name: '',
        reasonCode: '',
        reasonCode_2: '',
        status_eq: '',
        statusLock: '',
        carRegis: '',        
        number: '',
        groupAcc: '',
        model: '',
        brand: '',
        horsePower: '',
        engineNumber: '',
        serialNumber: '',
        wheel: '',
        RFID: '',
        tail: '',
        tailDetail: '',
        head:'',
        vehicleWeight: '',
        weightLatest: '',
        weightHighest: '',
        highLoad: '',
        longLoad: '',
        wideLoad: '',
        numberOfDelivery: '',
        vehicalReportGroup: '',
        remark: '',
        dailyUsage: '',
        gps: '',
        templeteJob: '',
        cementRaft:'',
        customerID:'',
        fuelTannkCapacity_1:'',
        fuelConsumption:'',
        fuelTannkCapacity_2:'',
        NGVRegisNumber:'',
        gasNumber:'',
        gasCapacity:'',
        moreInfo:'',
        tripGoal:'',

    });

    const originalData = [
        {
            id: 1,
            productGroup: '',
            moreInfotable: '',
        },
        {
            id: 2,
            productGroup: '',
            moreInfotable: '',
        },
        {
            id: 3,
            productGroup: '',
            moreInfotable: '',
        },
        {
            id: 4,
            productGroup: '',
            moreInfotable: '',
        },
    ];

    const deviceList: RowData[] = originalData;
    // Load data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            // This would be replaced with your actual API call
            // Example: fetchUserGroup(id).then(data => setFormData(data));

            // For now, we'll use mock data
            setFormData({
                EquipID: 'EQ600300272',
                name: 'B1-2:หินวิ่งนอก',
                reasonCode: 'Z041',
                reasonCode_2: 'L05 ค่าก๊าซ NGV',
                status_eq: 'active',
                statusLock: 'active',
                carRegis: '70-4162 นศ',
                number: 'B1-2',
                groupAcc: 'TA001',
                model: 'FXZZ78QXBFQ',
                brand: 'ISUZU',
                horsePower: '354',
                engineNumber: '6UV1401051',
                serialNumber: 'MP1FX27787DT000061',
                wheel: '10',
                RFID: '0008222674',
                tail: 'active',
                tailDetail: '70-4163 นศ',
                head:'',
                vehicleWeight: '26,810.00',
                weightLatest: '15,000.00',
                weightHighest: '30000.00',
                highLoad: '170.00',
                longLoad: '500.00',
                wideLoad: '240.00',
                numberOfDelivery: '0',
                vehicalReportGroup: 'CT001',
                remark: '',
                dailyUsage: '0',
                gps: '1',
                templeteJob: '',
                cementRaft:'',
                customerID:'C160168',
                fuelTannkCapacity_1:'0.00',
                fuelConsumption:'0.00',
                fuelTannkCapacity_2:'0.00',
                NGVRegisNumber: '704162',
                gasNumber:'8',
                gasCapacity:'0.00',
                moreInfo:'',
                tripGoal:'52.00',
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
            status_eq: value,
            statusLock: value,
            status: value,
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

        const handleDelete = (id: string | number) => {
            // If id is an encrypted string, decrypt it to get the original numeric ID
            const numericId = typeof id === 'string' ? decryptId(id) : id;
            console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
            // Show confirmation dialog with SweetAlert2
            Swal.fire({
                title: 'คุณแน่ใจหรือไม่?',
                text: 'คุณต้องการลบประเภทงานซ่อมนี้ใช่หรือไม่?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'ใช่, ลบเลย!',
                cancelButtonText: 'ยกเลิก'
            }).then((result: SweetAlertResult) => {
                if (result.isConfirmed) {
                    // Delete logic here
                    console.log(`Confirmed delete for ID: ${id}`);
    
                    // Show success message
                    Swal.fire(
                        'ลบแล้ว!',
                        'ประเภทงานซ่อมถูกลบเรียบร้อยแล้ว',
                        'success'
                    );
                }
            });
        };

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="รายการอุปกรณ์"
                pageName={[
                    "ตั้งค่าข้อมูลพื้นฐาน",
                    "ข้อมูลอุปกรณ์",
                    "รายการอุปกรณ์",
                    isEditMode ? "แก้ไขรายการอุปกรณ์" : "เพิ่มรายการอุปกรณ์"
                ]}
                paths={[
                    '',
                    '',
                    '/device-list'
                ]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
                <form className="text-sm" onSubmit={handleSubmit}>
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
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            Status  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <Select
                                    placeholder="เลือก Status"
                                    options={[
                                        { value: '1', label: 'ทั้งหมด' },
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
                                        checked={formData.status_eq === 'active'}
                                        onChange={() => handleRadioChange('active')}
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
                                    id="name"
                                    name="name"
                                    value={formData.name}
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
                                    id="reasonCode"
                                    name="reasonCode"
                                    value={formData.reasonCode}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="w-8/12 md:w-8/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="reasonCode_2"
                                    name="reasonCode_2"
                                    value={formData.reasonCode_2}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label className="w-2/12 md:w-2/12 text-sm font-medium">
                                สถานะล็อค :<span className="text-red-500"> *</span>
                            </label>
                            <div className="flex space-x-6">
                                <div className="flex items-center space-x-2">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="statusLock"
                                        id="statusLock"
                                        checked={formData.statusLock === 'active'}
                                        onChange={() => handleRadioChange('active')}
                                    />
                                    <label htmlFor="statusLock" className="text-sm">ติดล็อคเลขไมล์</label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="statusLock"
                                        id="statusLock"
                                        checked={formData.statusLock === 'inactive'}
                                        onChange={() => handleRadioChange('inactive')}
                                    />
                                    <label htmlFor="statusLock" className="text-sm">ติดล็อคเลขมิเตอร์</label>
                                </div>
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            ระบบไฟ  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <Select
                                    placeholder="ทั้งหมด"
                                    options={[
                                        { value: '0', label: '' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            </div>
                        <div className="flex justify-end space-x-4 pt-2 border-t"></div>
                        <h1 className="text-blue-500" style={{ fontSize: 17}}>ข้อมูลรถ</h1>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            ทะเบียน  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="carRegis"
                                    name="carRegis"
                                    value={formData.carRegis}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            Owner  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก Owner"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            Type  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก Type"
                                    options={[
                                        { value: '1', label: 'ทั้งหมด' },
                                        { value: '0', label: 'รถบรรทุก / รถพ่วง' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            รถบริษัท  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือกรถบริษัท"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                        { value: '1', label: 'บริษัท เอกทรานสปอร์ต จำกัด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            ชนิดรถ  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือกชนิดรถ"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            เบอร์  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="number"
                                    name="number"
                                    value={formData.number}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            กลุ่มบัญชี  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="groupAcc"
                                    name="groupAcc"
                                    value={formData.groupAcc}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            รุ่น  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="model"
                                    name="model"
                                    value={formData.model}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            Brand / ยี่ห้อ  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="brand"
                                    name="brand"
                                    value={formData.brand}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            แรงม้า  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="horsePower"
                                    name="horsePower"
                                    value={formData.horsePower}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            เลขเครื่องยนต์  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="engineNumber"
                                    name="engineNumber"
                                    value={formData.engineNumber}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            Serial Number/เลขตัวถัง :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="serialNumber"
                                    name="serialNumber"
                                    value={formData.serialNumber}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            สี  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือกสี"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                        { value: '1', label: 'ดำ' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            จำนวนล้อ :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="wheel"
                                    name="wheel"
                                    value={formData.wheel}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            RFID  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="RFID"
                                    name="RFID"
                                    value={formData.RFID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            ท้าย
                            </label>
                            <div className="flex space-x-6">
                                <div className="flex items-center space-x-2">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="tail"
                                        id="tail"
                                        checked={formData.tail === 'active'}
                                        onChange={() => handleRadioChange('active')}
                                    />
                                </div>
                            </div>
                            <div className="w-2/12 md:w-2/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="tailDetail"
                                    name="tailDetail"
                                    value={formData.tailDetail}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            หัว  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="head"
                                    name="head"
                                    value={formData.head}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            น้ำหนักรถ  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="vehicleWeight"
                                    name="vehicleWeight"
                                    value={formData.vehicleWeight}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            น้ำหนักบรรทุกล่าสุด
                            </label>
                            <div className="w-2/12 md:w-2/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="weightLatest"
                                    name="weightLatest"
                                    value={formData.weightLatest}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            น้ำหนักบรรทุกสูงสุด  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="weightHighest"
                                    name="weightHighest"
                                    value={formData.weightHighest}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            บรรทุกสูง  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="highLoad"
                                    name="highLoad"
                                    value={formData.highLoad}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            บรรทุกยาว
                            </label>
                            <div className="w-2/12 md:w-2/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="longLoad"
                                    name="longLoad"
                                    value={formData.longLoad}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            บรรทุกกว้าง  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="wideLoad"
                                    name="wideLoad"
                                    value={formData.wideLoad}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            จำนวนรอบส่ง  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="numberOfDelivery"
                                    name="numberOfDelivery"
                                    value={formData.numberOfDelivery}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            เครน
                            </label>
                            <div className="flex space-x-6">
                                <div className="flex items-center space-x-2">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="tail"
                                        id="tail"
                                        checked={formData.tail === 'active'}
                                        onChange={() => handleRadioChange('active')}
                                    />
                                </div>
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            กลุ่มรายงานรถ  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="vehicalReportGroup"
                                    name="vehicalReportGroup"
                                    value={formData.vehicalReportGroup}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            หมายเหตุ  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-10/12 md:w-10/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="remark"
                                    name="remark"
                                    value={formData.remark}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            Meter UOM Class :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก Meter UOM Class"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                        { value: '1', label: 'กลุ่มหน่วยนับ' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            Meter UOM  :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก Meter UOM"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            Daily Usage :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="dailyUsage"
                                    name="dailyUsage"
                                    value={formData.dailyUsage}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="w-1/12 md:w-1/12">
                            <button
                                type="button"
                                className="flex items-center px-3 py-2 text-sm font-medium rounded-lg border bg-gray-800 border-gray-300 text-white hover:bg-gray-700 transition"
                            >Calculate
                            </button>
                            </div>
                            <label htmlFor="name" className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                            GPS  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-2/12 md:w-2/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="gps"
                                    name="gps"
                                    value={formData.gps}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            Template Job :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="templeteJob"
                                    name="templeteJob"
                                    value={formData.templeteJob}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="w-7/12 md:w-7/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="templeteJob"
                                    name="templeteJob"
                                    value={formData.templeteJob}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex justify-end space-x-4 pt-2 border-t"></div>
                        <h1 className="text-blue-500" style={{ fontSize: 17}}>ข้อมูลน้ำมัน</h1>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            กลุ่มสั่งจ่าย  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก กลุ่มสั่งจ่าย"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                        { value: '1', label: 'รถวิ่งงาน' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            ประเภทน้ำมัน 1 :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก ประเภทน้ำมัน 1"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            แพล้นท์  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="cementRaft"
                                    name="cementRaft"
                                    value={formData.cementRaft}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            ประเภทน้ำมัน 2 :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก ประเภทน้ำมัน 1"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            รหัสลุกค้า  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="customerID"
                                    name="customerID"
                                    value={formData.customerID}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            ความจุถังน้ำมัน 1 :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="fuelTannkCapacity_1"
                                    name="fuelTannkCapacity_1"
                                    value={formData.fuelTannkCapacity_1}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            อัตราสิ้นเปลือง  :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="fuelConsumption"
                                    name="fuelConsumption"
                                    value={formData.fuelConsumption}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            ความจุถังน้ำมัน 2 :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="fuelTannkCapacity_2"
                                    name="fuelTannkCapacity_2"
                                    value={formData.fuelTannkCapacity_2}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex justify-end space-x-4 pt-2 border-t"></div>
                        <h1 className="text-blue-500" style={{ fontSize: 17}}>ข้อมูลแก๊ส</h1>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            เลขทะเบียน NGV :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="NGVRegisNumber"
                                    name="NGVRegisNumber"
                                    value={formData.NGVRegisNumber}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            ชนิดแก๊ส :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <Select
                                    placeholder="เลือก ชนิดแก๊ส"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                        { value: '1', label: 'NGV' },
                                        { value: '2', label: 'LPG' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                            จำนวนถังแก๊ส :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="gasNumber"
                                    name="gasNumber"
                                    value={formData.gasNumber}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                            ความจุถังแก๊ส :<span className="text-red-500 "> *</span>
                            </label>
                            <div className="w-3/12 md:w-3/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="gasCapacity"
                                    name="gasCapacity"
                                    value={formData.gasCapacity}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex justify-end space-x-4 pt-2 border-t"></div>
                        <h1 className="text-blue-500" style={{ fontSize: 17}}>ประเภทของงาน</h1>
                        <div className="flex items-center gap-4">
                        <div className="w-6/12 md:w-6/12">
                        <div className="flex items-center gap-4 pb-7">
                            <label htmlFor="name" className="w-4/12 md:w-4/12 text-sm font-medium">
                            ลักษณะงาน :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-6/12 md:w-6/12">
                            <Select
                                    placeholder="เลือก ลักษณะงาน"
                                    options={[
                                        { value: '0', label: 'ทั้งหมด' },
                                    ]}
                                    onChange={(value) => setStatusFilter(value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4 pb-7">
                            <label htmlFor="name" className="w-4/12 md:w-4/12 text-sm font-medium">
                            รายละเอียดเพิ่มเติม :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-6/12 md:w-6/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                    id="moreInfo"
                                    name="moreInfo"
                                    value={formData.moreInfo}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4 pb-7">
                            <label htmlFor="name" className="w-4/12 md:w-4/12 text-sm font-medium">
                            เป้าเที่ยว :<span className="text-red-500"> *</span>
                            </label>
                            <div className="w-6/12 md:w-6/12">
                            <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-right"
                                    id="tripGoal"
                                    name="tripGoal"
                                    value={formData.tripGoal}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        </div>
                        <div className="w-6/12 md:w-6/12 notFixedColumn">
                        <DataTable
                        className="w-full text-sm"
                        id="user-groups-table"
                        columns={[
                            { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                            { id: 'productGroup', label: ' Product Group', align: 'left', nowrap: true, sortable: true },
                            { id: 'moreInfotable', label: 'รายละเอียดเพิ่มเติม', align: 'left', nowrap: true, sortable: true },
                        ]}
                        data={deviceList}
                        hasPagination={false}
                        initialPageSize={10}
                        pageSizeOptions={[10, 25, 50, 100]}

                    />
                        </div>
                        </div>
                        {/* <div className="flex items-center gap-4">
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
                        </div> */}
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