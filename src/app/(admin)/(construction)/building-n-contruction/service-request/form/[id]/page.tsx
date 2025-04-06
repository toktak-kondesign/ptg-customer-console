'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';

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
interface Problem {
    id: number;
    equipment: EquipmentData | null;
    description: string;
    additionalDetails: string;
}

export default function BuildingNConstructionFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const isEditMode = id !== 'new';

    const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({
        name: 'John Doe',
        employeeId: '12345',
        position: 'Manager',
        department: 'IT',
        section: 'Development',
        division: 'Software',
    });

    const [repairItems, setRepairItems] = useState<string[]>([]);
    const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
    const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);

    useEffect(() => {
        const now = new Date();
        setFormattedCurrentDate(formatDateThai(now));
        setFormattedRequestDate(formatDateThai(now));

        setEmployeeInfo({
            name: 'John Doe',
            employeeId: '12345',
            position: 'Manager',
            department: 'IT',
            section: 'Development',
            division: 'Software',
        });
    }, []);

    const [equipmentType, setEquipmentType] = useState<string>('');
    const [selectedEquipment, setSelectedEquipment] = useState<string>('');
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
    const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
    const [newProblem, setNewProblem] = useState<Problem>({
        id: 0,
        equipment: null,
        description: '',
        additionalDetails: '',
    });

    // ข้อมูลอุปกรณ์สมมติ (แทนที่ด้วยข้อมูลจริงจาก API หรือฐานข้อมูล)
    const equipmentOptions = [
        { id: 'REG001', text: 'REG001 (รถเก๋ง)' },
        { id: 'ENG002', text: 'ENG002 (รถเก๋ง)' },
        // ... รายการอุปกรณ์อื่น ๆ
    ];

    const repairOptions: string[] = [
        'เปลี่ยนถ่ายน้ำมันเครื่อง',
        'เปลี่ยนถ่ายน้ำมันเกียร์',
        'เปลี่ยนถ่ายน้ำมันเบรค',
        'น้ำยาหม้อน้ำ',
        'อื่นๆ',
    ];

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

    useEffect(() => {
        if (selectedEquipment && equipmentData[selectedEquipment]) {
            setEquipmentDetails(equipmentData[selectedEquipment]);
        } else {
            setEquipmentDetails(null);
        }
    }, [selectedEquipment]);

    useEffect(() => {
        if (isEditMode) {
        }
    }, [isEditMode, id]);

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Show success message
        Swal.fire({
            title: 'บันทึกสำเร็จ!',
            text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง',
        }).then(() => {
            // Navigate back to the list page
            router.push('/repair-service-records');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/repair-service-records');
    };

    const handleAddProblem = () => {
        if (equipmentDetails) {
            setProblemDetails([
                ...problemDetails,
                { ...newProblem, id: problemDetails.length + 1, equipment: equipmentDetails },
            ]);
            setNewProblem({ id: 0, equipment: null, description: '', additionalDetails: '' });
        }
    };

    const handleDeleteProblem = (id: number | string) => {
        setProblemDetails(problemDetails.filter((item) => item.id !== id));
    };

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
        }
    };

    const removeFile = (index: number | string) => {
        setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
    };
    // สร้าง mock data สำหรับแสดงผลใน stepper
    const serviceRequestSteps: StepData[] = [
        {
            stepNumber: 1,
            title: 'แจ้งซ่อม',
            name: 'หทัยชนก สังข์แก้ว',
            position: '(พนักงานบริหารงานข้อมูล)',
            dateTime: '14 มี.ค. 2568 14:08 น.',
            isActive: true
        },
        {
            stepNumber: 2,
            title: 'ผู้จัดการฝ่าย',
            isActive: false
        },
        {
            stepNumber: 3,
            title: 'ผู้จัดการฝ่ายอำนวยการ',
            isActive: false
        },
        {
            stepNumber: 4,
            title: 'วิศวกรที่ได้รับมอบหมาย',
            isActive: false
        },
        {
            stepNumber: 5,
            title: 'ผู้จัดการฝ่ายอนุมัติ BOQ',
            isActive: false
        },
        {
            stepNumber: 6,
            title: 'MD อนุมัติ BOQ',
            isActive: false
        }
    ];

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="งานซ่อมอาคารและก่อสร้าง"
                pageName={[
                    "งานซ่อมอาคารและก่อสร้าง",
                    "แจ้งซ่อมอาคารและก่อสร้าง"
                ]}
                paths={[
                    '',
                    '/building-n-contruction/service-request'
                ]}
            />

            <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
                <DynamicStepper steps={serviceRequestSteps} />
            </div>

            <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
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
                                <div className="mb-2">
                                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                                    <input
                                        type="text"
                                        value={employeeInfo.employeeId}
                                        disabled
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                                    />
                                </div>
                                <div className="mb-2">
                                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง:</label>
                                    <input
                                        type="text"
                                        value={employeeInfo.position}
                                        disabled
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                                    />
                                </div>
                                <div className="mb-2">
                                    <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                                    <input
                                        type="text"
                                        value={employeeInfo.department}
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
                                    <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                                    <input
                                        type="text"
                                        value={employeeInfo.division}
                                        disabled
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold">รายละเอียดการแจ้งซ่อม</h2>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="mb-2">
                                    <label className="mb-1 block text-sm font-medium">
                                        ระบุประเภท: <span className="text-red-500"> *</span>
                                    </label>
                                    <select
                                        value={equipmentType}
                                        onChange={(e) => setEquipmentType(e.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                                    >
                                        <option value="">เลือกประเภท</option>
                                        <option value="vehicle">ยานพาหนะ</option>
                                        <option value="machine">เครื่องจักรโรงงาน</option>
                                        <option value="electric">ระบบไฟฟ้า & แอร์สำนักงาน</option>
                                        <option value="computer">เครื่องคอมพิวเตอร์</option>
                                    </select>
                                </div>
                                <div className="mb-2">
                                    <label className="mb-1 block text-sm font-medium">
                                        เลขทะเบียน/เลขเครื่องยนต์: <span className="text-red-500"> *</span>
                                    </label>
                                    <select
                                        value={selectedEquipment}
                                        onChange={(e) => setSelectedEquipment(e.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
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
                                    <h3 className="text-md mb-2 font-semibold">ข้อมูลอุปกรณ์</h3>
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="mb-2">
                                            <label className="mb-1 block text-sm font-medium">เลขทะเบียน:</label>
                                            <input
                                                type="text"
                                                value={equipmentDetails.registrationNumber}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            />
                                        </div>
                                        <div className="mb-2">
                                            <label className="mb-1 block text-sm font-medium">เลขเครื่องยนต์:</label>
                                            <input
                                                type="text"
                                                value={equipmentDetails.engineNumber}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            />
                                        </div>
                                        <div className="mb-2">
                                            <label className="mb-1 block text-sm font-medium">ประเภทอุปกรณ์:</label>
                                            <input
                                                type="text"
                                                value={equipmentDetails.equipmentType}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            />
                                        </div>
                                        <div className="mb-2">
                                            <label className="mb-1 block text-sm font-medium">เบอร์:</label>
                                            <input
                                                type="text"
                                                value={equipmentDetails.phoneNumber}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            />
                                        </div>
                                        <div className="mb-2">
                                            <label className="mb-1 block text-sm font-medium">ยี่ห้อ:</label>
                                            <input
                                                type="text"
                                                value={equipmentDetails.brand}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            />
                                        </div>
                                        <div className="mb-2">
                                            <label className="mb-1 block text-sm font-medium">รุ่น:</label>
                                            <input
                                                type="text"
                                                value={equipmentDetails.model}
                                                disabled
                                                className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            />
                                        </div>
                                    </div>

                                    {/* ผู้ครอบครอง */}
                                    <div className="mt-4">
                                        <label className="mb-1 block text-sm font-medium">ผู้ครอบครอง:</label>
                                        <input
                                            type="text"
                                            value={`${equipmentDetails.employeeId} ${equipmentDetails.name}`}
                                            disabled
                                            className="w-full rounded-md border border-gray-300 px-3 py-2"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="mt-4">
                                <h2 className="mb-4 text-lg font-semibold">
                                    รายละเอียดของปัญหาที่แจ้งซ่อม <span className="text-red-500"> *</span>
                                </h2>
                                {repairOptions.map((item) => (
                                    <div key={item}>
                                        <input
                                            type="checkbox"
                                            value={item}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setRepairItems([...repairItems, item]);
                                                } else {
                                                    setRepairItems(repairItems.filter((i) => i !== item));
                                                }
                                            }}
                                        />
                                        <label className="ml-2">{item}</label>
                                    </div>
                                ))}
                                <textarea
                                    placeholder="ระบุรายละเอียดเพิ่มเติม"
                                    value={newProblem.additionalDetails}
                                    onChange={(e) =>
                                        setNewProblem({ ...newProblem, additionalDetails: e.target.value })
                                    }
                                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                                ></textarea>
                            </div>

                            <div className="mt-4">
                                <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3>
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr>
                                            <th className="border bg-gray-200 p-2">ลำดับ</th>
                                            <th className="border bg-gray-200 p-2">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                                            <th className="border bg-gray-200 p-2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                                            <th className="border bg-gray-200 p-2">ดำเนินการ</th>
                                        </tr>
                                        <tr>
                                            <td className="border p-2 text-center">1</td>
                                            <td className="border p-2">
                                                กฉ 4488 นศ
                                                <br />
                                                C7-11 : เก๋ง
                                                <br />
                                                พขร.วิมล ไชยศร
                                            </td>
                                            <td className="border p-2">เปลี่ยนถ่ายน้ำมันเครื่อง</td>
                                            <td className="border p-2 text-center">
                                                <button className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700">
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        strokeWidth={1.5}
                                                        stroke="currentColor"
                                                        className="h-5 w-5"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                                        />
                                                    </svg>
                                                </button>
                                            </td>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {problemDetails.length > 0 &&
                                            problemDetails.map((problem) => (
                                                <tr key={problem.id}>
                                                    <td className="border p-2 text-center">{problem.id}</td>
                                                    <td className="border p-2">
                                                        {problem.equipment?.registrationNumber}
                                                        <br />
                                                        {problem.equipment?.engineNumber} : {problem.equipment?.equipmentType}
                                                        <br />
                                                        {problem.equipment?.name}
                                                    </td>
                                                    <td className="border p-2">{problem.additionalDetails}</td>
                                                    <td className="border p-2">
                                                        <TableActions
                                                            id={problem.id} // Encrypt the ID for security in URLs
                                                            onDelete={(id) => handleDeleteProblem(id)}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
                            <div className="mt-4">
                                {/* <label className="block text-sm font-medium">เอกสารแนบ:</label> */}
                                <div className="flex items-center gap-2">
                                    <input
                                        type="file"
                                        onChange={handleFileUpload}
                                        className="w-full rounded-md border p-2"
                                        placeholder="เลือกไฟล์"
                                    />
                                </div>
                                <p className="mt-1 text-xs text-red-500">
                                    ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG ขนาดไม่เกิน 25MB
                                </p>
                                <ul className="mt-5">
                                    <ul className="mt-2 space-y-2">
                                        {attachedFiles.map((file, index) => (
                                            <li key={index} className="justify-left flex items-center rounded-lg p-1">
                                                <span className="truncate py-1 text-sm font-medium text-gray-700">
                                                    {++index}. {file.name} &nbsp;&nbsp;
                                                </span>

                                                <div className={`flex justify-center gap-2`}>
                                                    <Tooltip content="ลบ">
                                                        <button
                                                            onClick={() => removeFile(index)}
                                                            className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
                                                        >
                                                            <svg
                                                                xmlns="http://www.w3.org/2000/svg"
                                                                fill="none"
                                                                viewBox="0 0 24 24"
                                                                strokeWidth={1.5}
                                                                stroke="currentColor"
                                                                className="h-5 w-5"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                                                />
                                                            </svg>
                                                        </button>
                                                    </Tooltip>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </ul>
                            </div>
                        </div>
                    </div>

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
                </form>
            </div>
        </div>
    );
}
