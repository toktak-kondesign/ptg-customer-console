'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2';
import ProjectModal from '@/components/ui/modal/ProjectModal';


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
    mode: string;
    equipment: EquipmentData | null;
    description: string;
    additionalDetails: string;
}

export default function RepairRequestApproveFormPage({ }) {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const mode = searchParams.get('mode') || 'view'; // ค่าเริ่มต้นเป็น view
    const id = params.id as string;
    const isEditMode = id !== 'new';
    const isApproveMode = mode === 'approve';
    console.log('get mode->', mode);
    const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({
        name: 'John Doe',
        employeeId: '12345',
        position: 'Manager',
        department: 'IT',
        section: 'Development',
        division: 'Software',
    });

    const [] = useState<string[]>([]);
    const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
    const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
    const [selectedProject, setSelectedProject] = useState<string>('');
    const [approvalStatus, setApprovalStatus] = useState<'approved' | 'rejected' | null>(null);
    const [approvalReason, setApprovalReason] = useState('');

    // ข้อมูล options สำหรับ โครงการ
    const [projectOptions, setProjectOptions] = useState<Array<{ value: string, label: string }>>([
        { value: 'project1', label: 'project1, โครงการปรับปรุงอาคารสำนักงานใหญ่' },
        { value: 'project2', label: 'project2, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่' },
        { value: 'project3', label: 'project3, โครงการซ่อมแซมอาคารคลังสินค้า' },
        { value: 'project4', label: 'project4, โครงการติดตั้งระบบความปลอดภัย' },
        { value: 'project5', label: 'project5, โครงการปรับปรุงภูมิทัศน์' }
    ]);

    // ฟังก์ชันสำหรับการเพิ่มโครงการใหม่
    const handleAddNewProject = (projectData: { name: string; code: string }) => {
        // สร้าง project ใหม่และเพิ่มลงใน options
        const newProjectValue = `project-${Date.now()}`;
        const newOption = { value: newProjectValue, label: `${projectData.name} (${projectData.code})` };

        // Update projectOptions และ select โครงการใหม่
        // หมายเหตุ: ในการพัฒนาจริงคุณควรใช้ API เพื่อบันทึกข้อมูลลงฐานข้อมูล
        // จากนั้นค่อยดึงข้อมูลมาแสดงใหม่
        setProjectOptions([...projectOptions, newOption]);
        setSelectedProject(newProjectValue);

        // แสดงข้อความแจ้งเตือนการเพิ่มโครงการสำเร็จ
        Swal.fire({
            title: 'เพิ่มโครงการสำเร็จ',
            text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง'
        });
    };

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

    const [equipmentType, setEquipmentType] = useState<string>('building-n-contruction');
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
    }, [selectedEquipment, equipmentData]);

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
            router.push('/repair-request-approve');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/repair-request-approve');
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
                    '/repair-building-construct'
                ]}
            />

            <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
                <DynamicStepper steps={serviceRequestSteps} />
            </div>

            <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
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
                                <div className="mb-2">
                                    <label className="mb-1 block text-sm font-medium">
                                        ระบุประเภท: <span className="text-red-500"> *</span>
                                    </label>
                                    <select
                                        value={equipmentType}
                                        onChange={(e) => setEquipmentType(e.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                        disabled={mode !== '' && (mode === 'view' || isApproveMode)}
                                    >
                                        <option value="">เลือกประเภท</option>
                                        <option value="building-n-contruction">อาคาร & ก่อสร้าง</option>
                                    </select>
                                </div>

                            </div>
                            <div className='mt-4'>
                                <div className="flex items-center justify-between">
                                    <label className="mb-1 block text-sm font-medium">
                                        โครงการ: <span className="text-red-500"> *</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setIsProjectModalOpen(true)}
                                        className="mb-1 text-xs text-blue-600 hover:text-blue-800 flex items-center"
                                        disabled={mode !== '' && (mode === 'view' || isApproveMode)}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        เพิ่มโครงการใหม่
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Select2
                                        options={projectOptions}
                                        value={selectedProject}
                                        onChange={(value) => setSelectedProject(value)}
                                        placeholder="เลือกโครงการ"
                                        className="flex-1"
                                        isSearchable={true}
                                        disabled={mode !== '' && (mode === 'view' || isApproveMode)}
                                    />
                                </div>
                            </div>
                            <div className="mt-4">
                                <h2 className="mb-1 text-sm font-medium">รายละเอียดของปัญหาที่แจ้งซ่อม <span className="text-red-500">*</span></h2>
                                <textarea
                                    placeholder="รายละเอียดที่ต้องการแจ้งซ่อม"
                                    value={newProblem.additionalDetails}
                                    rows={8}
                                    onChange={(e) =>
                                        setNewProblem({ ...newProblem, additionalDetails: e.target.value })
                                    }
                                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                                    disabled={mode !== '' && (mode === 'view' || isApproveMode)}
                                ></textarea>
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
                                        disabled={mode !== '' && (mode === 'view' || isApproveMode)}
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
                    <div className="mt-4 space-y-6 bg-white p-6 shadow dark:bg-gray-800">

                        {isApproveMode && (
                            <div className="mt-6 space-y-6 bg-gray-50 p-6 shadow rounded-md border border-blue-200 dark:bg-gray-800">
                                <div className="flex items-center justify-between">
                                    <h2 className="mb-4 text-lg font-semibold text-blue-600">การอนุมัติ</h2>
                                </div>

                                <div className="mb-4">
                                    <label className="mb-2 block text-sm font-medium">
                                        สถานะการอนุมัติ: <span className="text-red-500">*</span>
                                    </label>
                                    <div className="flex items-center space-x-4">
                                        <label className="inline-flex items-center">
                                            <input
                                                type="radio"
                                                name="approval_status"
                                                value="approved"
                                                checked={approvalStatus === 'approved'}
                                                onChange={() => setApprovalStatus('approved')}
                                                className="h-4 w-4 text-blue-600"
                                            />
                                            <span className="ml-2">อนุมัติ</span>
                                        </label>
                                        <label className="inline-flex items-center">
                                            <input
                                                type="radio"
                                                name="approval_status"
                                                value="rejected"
                                                checked={approvalStatus === 'rejected'}
                                                onChange={() => setApprovalStatus('rejected')}
                                                className="h-4 w-4 text-red-600"
                                            />
                                            <span className="ml-2">ไม่อนุมัติ</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <label className="mb-2 block text-sm font-medium">
                                        เหตุผล: {approvalStatus === 'rejected' && <span className="text-red-500">*</span>}
                                    </label>
                                    <textarea
                                        placeholder="ระบุเหตุผลในการอนุมัติหรือไม่อนุมัติ"
                                        value={approvalReason}
                                        onChange={(e) => setApprovalReason(e.target.value)}
                                        className="mt-2 w-full rounded-md border bg-white border-gray-300 px-3 py-2"
                                        rows={4}
                                        required={approvalStatus === 'rejected'}
                                    ></textarea>
                                </div>
                            </div>
                        )}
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

            {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                onSave={handleAddNewProject}
            />
        </div>

    );
}
