'use client';
import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useParams } from 'next/navigation';
import Select, { MultiValue } from 'react-select';
import { AsyncPaginate, type LoadOptions } from 'react-select-async-paginate';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import TableActions from '@/components/ui/table/TableActions';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2';
import ProjectModal from '@/components/ui/modal/ProjectModal';
import Radio from '@/components/form/input/Radio';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
<<<<<<< HEAD
=======
import Checkbox from '@/components/form/input/Checkbox';
>>>>>>> kondesign_dev

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface EmployeeInfo {
    name: string;
    employeeId: string;
    position: string;
    department: string;
    section: string;
    division: string;
    company: string;
    departmentGroup: string;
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

interface UnderTakerOption {
    value: string;
    label: string;
    running_no: number;
}

interface SupplierOption {
    value: string;
    label: string;
    running_no: number;
}

interface User {
    running_no: number;
    user_id: string;
    prefix_name: string;
    firstName_th: string;
    lastName_th: string;
    company_id: string;
    company_name: string;
}

<<<<<<< HEAD
=======
interface ExpenseItem {
    id: number;
    no: number;
    itemName: string;
    description: string;
    quantity: number;
    unit: string;
    materialUnitPrice: number;
    materialTotal: number;
    laborPtgUnitPrice: number;
    laborPtgTotal: number;
    laborOutsourceUnitPrice: number;
    laborOutsourceTotal: number;
    contractUnitPrice: number;
    contractTotal: number;
    grandTotal: number;
}

>>>>>>> kondesign_dev
export default function BuildingNConstructionFormPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const isEditMode = id !== 'new';
    const isViewMode = id === 'view';
    const { user } = useAuth();

    const [checked, setChecked] = useState<number>(0);
    const [options, setOptions] = useState<UnderTakerOption[]>([]);
    const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>([]);
    const [selectedSuppliers, setSelectedSuppliers] = useState<SupplierOption[]>([]);
<<<<<<< HEAD
=======
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([]);
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
>>>>>>> kondesign_dev
    const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({
        name: 'John Doe',
        employeeId: '12345',
        position: 'Manager',
        department: 'IT Development',
        section: '',
        division: 'กิจการ',
        company: 'บริษัท ผาทองทุ่งสง จำกัด',
        departmentGroup: '',
    });

    const [repairItems, setRepairItems] = useState<string[]>([]);
    const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>('');
    const [formattedRequestDate, setFormattedRequestDate] = useState<string>('');
    //   const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
    const [selectedProject, setSelectedProject] = useState<string>('project4');

    // ข้อมูล options สำหรับ ประเภทอาคาร
    const buildingTypeOptions = [
        { value: 'PTG-M', label: 'PTG-M' },
        { value: 'PTG-MD', label: 'PTG-MD' },
    ];

    // ข้อมูล options สำหรับ โครงการ
    const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string }>>([
        { value: 'project1', label: 'project1, โครงการปรับปรุงอาคารสำนักงานใหญ่' },
        { value: 'project2', label: 'project2, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่' },
        { value: 'project3', label: 'project3, โครงการซ่อมแซมอาคารคลังสินค้า' },
        { value: 'project4', label: 'project4, โครงการติดตั้งระบบความปลอดภัย' },
        { value: 'project5', label: 'project5, โครงการปรับปรุงภูมิทัศน์' },
    ]);

    // ฟังก์ชันสำหรับการเพิ่มโครงการใหม่
    const handleAddNewProject = (projectData: { name: string; code: string }) => {
        // สร้าง project ใหม่และเพิ่มลงใน options
        const newProjectValue = `project-${Date.now()}`;
        const newOption = {
            value: newProjectValue,
            label: `${projectData.name} (${projectData.code})`,
        };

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
            confirmButtonText: 'ตกลง',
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
            departmentGroup: '',
            company: 'บริษัท ผาทองทุ่งสง จำกัด',
        });
    }, []);

    // Fetch undertaker list when user is available
    useEffect(() => {
        if (user?.company_id) {
            fetchUnderTakerList();
        }
    }, [user]);

    const [equipmentType, setEquipmentType] = useState<string>('building-n-contruction');
    const [buildingType, setBuildingType] = useState<string>('PTG-M');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');
    const [workDays, setWorkDays] = useState<string>('');
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [activeCalendar, setActiveCalendar] = useState<'start' | 'end' | null>(null);
    const [selectedEquipment, setSelectedEquipment] = useState<string>('');

    // Refs for calendar positioning
    const startDateRef = useRef<HTMLInputElement>(null);
    const endDateRef = useRef<HTMLInputElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
    const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
    const [newProblem, setNewProblem] = useState<Problem>({
        id: 0,
        equipment: null,
        description: '',
        additionalDetails: '',
    });
    const attachedFiles = [
        { name: 'แบบแปลนก่อสร้าง_1.pdf', path: "" },
        { name: 'แบบแปลนก่อสร้าง_2.pdf', path: "" },
        { name: 'แบบแปลนก่อสร้าง_3.pdf', path: "" },
        { name: 'บริเวณหน้าอาคาร.jpg', path: "" },
    ];

    // State for construction documents
    const [constructionDocs, setConstructionDocs] = useState({
        boq: { checked: false, file: null as File | null },
        workPlan: { checked: false, file: null as File | null },
        safetyPlan: { checked: false, file: null as File | null },
        certificate: { checked: false, file: null as File | null },
        other: { checked: false, files: [] as File[], description: '' }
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

    // Format date as Buddhist Era (BE)
    const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
        if (!date) return '';
        return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
    };

    // Handle date selection
    const handleDateSelect = (date: dayjs.Dayjs) => {
        console.log('Date selected:', date.format('YYYY-MM-DD'), 'for:', activeCalendar);

        if (activeCalendar === 'start') {
            setStartDate(formatToBuddhistDate(date));
            setStartDateObj(date);
            console.log('Set start date:', date.format('YYYY-MM-DD'));
        } else if (activeCalendar === 'end') {
            setEndDate(formatToBuddhistDate(date));
            setEndDateObj(date);
            console.log('Set end date:', date.format('YYYY-MM-DD'));
        }
        setCalendarOpen(false);
    };

    // Open calendar for specific input
    const openCalendar = (type: 'start' | 'end') => {
        console.log('Opening calendar for:', type);
        console.log('Current calendarOpen state:', calendarOpen);
        setActiveCalendar(type);
        setCalendarOpen(true);
        console.log('Calendar should now be open');
    };

    // Handle Escape key to close calendar
    useEffect(() => {
        if (!calendarOpen) return;

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                console.log('Escape key pressed, closing calendar');
                setCalendarOpen(false);
            }
        };

        document.addEventListener('keydown', handleEscapeKey);

        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [calendarOpen]);

    // Debug: Track calendarOpen state changes
    useEffect(() => {
        console.log('calendarOpen state changed to:', calendarOpen);
        console.log('activeCalendar:', activeCalendar);
    }, [calendarOpen, activeCalendar]);

    // Store actual dayjs objects for date comparison
    const [startDateObj, setStartDateObj] = React.useState<dayjs.Dayjs | null>(null);
    const [endDateObj, setEndDateObj] = React.useState<dayjs.Dayjs | null>(null);

    // Calculate work days when both dates are selected
    useEffect(() => {
        if (startDateObj && endDateObj) {
            console.log('Calculating work days...');
            console.log('Start date:', startDateObj.format('YYYY-MM-DD'));
            console.log('End date:', endDateObj.format('YYYY-MM-DD'));

            if (startDateObj.isValid() && endDateObj.isValid()) {
                const days = endDateObj.diff(startDateObj, 'day') + 1; // +1 to include both start and end date
                setWorkDays(days.toString());
                console.log('Calculated work days:', days);
            }
        } else {
            console.log('Missing dates:', { startDateObj: !!startDateObj, endDateObj: !!endDateObj });
        }
    }, [startDateObj, endDateObj]);

    // Position the calendar popup at center of viewport
    useEffect(() => {
        if (!calendarOpen || !activeCalendar) {
            console.log('Calendar positioning skipped:', { calendarOpen, activeCalendar });
            return;
        }

        console.log('Positioning calendar at center...');
        const positionCalendar = () => {
            const calendarElement = calendarRef.current;

            console.log('Calendar element:', !!calendarElement);

            if (calendarElement) {
                // Center the calendar on screen
                const top = '50%';
                const left = '50%';

                console.log('Setting centered position');

                calendarElement.style.top = top;
                calendarElement.style.left = left;
                calendarElement.style.transform = 'translate(-50%, -50%)';
                calendarElement.style.width = '320px';
            }
        };

        // Small delay to ensure element is rendered
        setTimeout(() => {
            positionCalendar();
        }, 10);

        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [calendarOpen, activeCalendar]);

    // Handle construction document checkbox change
    const handleDocCheckChange = (docType: keyof typeof constructionDocs) => {
        setConstructionDocs(prev => ({
            ...prev,
            [docType]: {
                ...prev[docType],
                checked: !prev[docType].checked
            }
        }));
    };

    // Handle file upload for single file documents
    const handleSingleFileUpload = (docType: 'boq' | 'workPlan' | 'safetyPlan' | 'certificate', file: File | null) => {
        setConstructionDocs(prev => ({
            ...prev,
            [docType]: {
                ...prev[docType],
                file: file
            }
        }));
    };

    // Handle file upload for "other" documents (multiple files)
    const handleOtherFilesUpload = (files: FileList | null) => {
        if (files) {
            const fileArray = Array.from(files);
            setConstructionDocs(prev => ({
                ...prev,
                other: {
                    ...prev.other,
                    files: [...prev.other.files, ...fileArray]
                }
            }));
        }
    };

    // Remove file from "other" documents
    const handleRemoveOtherFile = (index: number) => {
        setConstructionDocs(prev => ({
            ...prev,
            other: {
                ...prev.other,
                files: prev.other.files.filter((_, i) => i !== index)
            }
        }));
    };

    // Handle multi-select change for undertakers
    const handleMultiAssignChange = (newValue: MultiValue<UnderTakerOption>) => {
        setSelectedOptions([...newValue]);
    };

    // Handle multi-select change for suppliers
    const handleSupplierChange = (newValue: MultiValue<SupplierOption>) => {
        setSelectedSuppliers([...newValue]);
    };

    // Fetch undertaker list from API
    const fetchUnderTakerList = async () => {
        try {
            const response = await callApi<User[]>(
                `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${user?.company_id}&group_position=1`,
                'GET',
            );
            const formattedOptions = response.map((user) => ({
                value: user.user_id,
                label: `${user.firstName_th} ${user.lastName_th}`,
                running_no: user.running_no,
            }));
            setOptions(formattedOptions);
        } catch (error) {
            console.error('โหลดผู้รับผิดชอบล้มเหลว:', error);
        }
    };

    // Load supplier options with async paginate
    const loadSupplierOptions: LoadOptions<SupplierOption, never, { page: number } | undefined> = async (
        inputValue: string,
        loadedOptions: readonly SupplierOption[],
        additional: { page: number } | undefined
    ) => {
        const page = additional?.page ?? 1;
        const res = await callApi<any>(
            `${API_BASE_URL}/v1/supplier/list?page=${page}&perPage=100&order=running_no&sort=asc&search=${encodeURIComponent(inputValue)}`,
            'GET'
        );
        const options: SupplierOption[] = (res?.data ?? []).map((item: any) => ({
            value: item?.supplier_id ?? '',
            label: `[${item?.supplier_code || '—'}] ${item?.supplier_name?.trim() || ''}`,
            running_no: item?.running_no,
        }));
        return {
            options,
            hasMore: (res?.data?.length ?? 0) === 100,
            additional: {
                page: page + 1,
            },
        };
    };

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
            router.push('/approve-repair-request');
        });
    };

    // Handle cancel
    const handleCancel = () => {
        router.push('/approve-repair-request');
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

    //   const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    //     if (event.target.files) {
    //       setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
    //     }
    //   };

    //   const removeFile = (index: number | string) => {
    //     setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
    //   };
    // สร้าง mock data สำหรับแสดงผลใน stepper
    const serviceRequestSteps: StepData[] = [
        {
            stepNumber: 1,
            title: 'แจ้งซ่อม',
            name: 'หทัยชนก สังข์แก้ว',
            position: '(พนักงานบริหารงานข้อมูล)',
            dateTime: '14 มี.ค. 2568 14:08 น.',
            isActive: true,
        },
        {
            stepNumber: 2,
            title: 'ผู้จัดการฝ่าย',
            name: 'มานะ ทดสอบ',
            position: '(ฝ่ายบริหารข้อมูล)',
            dateTime: '14 มี.ค. 2568 16:00 น.',
            isActive: true,
        },
        {
            stepNumber: 3,
            title: 'ผู้จัดการฝ่ายอำนวยการ',
            name: 'ผู้อำนวยการทดสอบ',
            position: '(ฝ่ายอำนวยการ)',
            dateTime: '14 มี.ค. 2568 16:08 น.',
            isActive: true,
        },
        {
            stepNumber: 4,
            title: 'วิศวกรที่ได้รับมอบหมาย',
            isActive: true,
        },
        {
            stepNumber: 5,
            title: 'ผู้จัดการฝ่ายอนุมัติ BOQ',
            isActive: false,
        },
        {
            stepNumber: 6,
            title: 'MD อนุมัติ BOQ',
            isActive: false,
        },
    ];

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="วิศกรรับงาน/มอบหมายงาน/บันทึก BOQ"
                pageName={[
                    'งานซ่อมอาคารและก่อสร้าง',
                    'วิศกรรับงาน/มอบหมายงาน/บันทึก BOQ',
                    'วิศกรที่ได้รับมอบหมาย',
                ]}
                paths={['', '/assign-task/', '']}
            />

            <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
                <DynamicStepper steps={serviceRequestSteps} />
            </div>

            <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        {/* ข้อมูลผู้แจ้งซ่อม */}
                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-orange-100">ข้อมูลผู้แจ้งซ่อม</h2>
                            {/* Hidden inputs to store data */}
                            <input type="hidden" name="employeeName" value={employeeInfo.name} />
                            <input type="hidden" name="employeeId" value={employeeInfo.employeeId} />
                            <input type="hidden" name="employeePosition" value={employeeInfo.position} />
                            <input type="hidden" name="employeeCompany" value={employeeInfo.company} />
                            <input type="hidden" name="employeeDivision" value={employeeInfo.division} />
                            <input type="hidden" name="employeeSection" value={employeeInfo.section} />
                            <input type="hidden" name="employeeDepartmentGroup" value={employeeInfo.departmentGroup} />

                            {/* Clean text display of user information */}
                            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                <div className="mb-1 py-1">
                                    <span className="text-sm font-medium text-gray-700">ชื่อผู้แจ้งซ่อม:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo.name}</span>
                                </div>
                                <div className="py-1 flex">
                                    <div className="mr-6">
                                        <span className="text-sm font-medium text-gray-700">รหัสพนักงาน:</span>
                                        <span className="ml-2 text-sm text-gray-900">{employeeInfo.employeeId}</span>
                                    </div>
                                    <div>
                                        <span className="text-sm font-medium text-gray-700">ตำแหน่ง:</span>
                                        <span className="ml-2 text-sm text-gray-900">{employeeInfo.position}</span>
                                    </div>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">บริษัท:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo.company}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">ฝ่าย:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo.division}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">แผนก:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo.section || '-'}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-700">หน่วยงาน:</span>
                                    <span className="ml-2 text-sm text-gray-900">{employeeInfo.departmentGroup || '-'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 1 : ข้อมูลโครงการ</h2>

                            {/* Hidden inputs to store project data */}
                            <input type="hidden" name="formattedCurrentDate" value={formattedCurrentDate} />
                            <input type="hidden" name="equipmentType" value={equipmentType} />
                            <input type="hidden" name="selectedProject" value={selectedProject} />
                            <input type="hidden" name="projectDetails" value={newProblem.additionalDetails} />

                            {/* Project Information Display */}
                            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                <div className="py-1">
                                    <span className="text-sm font-bold text-gray-700">วันที่แจ้งซ่อม:</span>
                                    <span className="ml-2 text-sm text-gray-900">{formattedCurrentDate}</span>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-bold text-gray-700">ประเภท:</span>
                                    <div className="ml-2 inline-block" style={{ minWidth: '150px' }}>
                                        <Select2
                                            options={buildingTypeOptions}
                                            value={buildingType}
                                            onChange={(value) => setBuildingType(value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Grid 2 columns: โครงการ และ ประมาณการระยะเวลาทำงาน */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
                                {/* ฝั่งซ้าย: โครงการ */}
                                <div>
                                    <div className="py-1">
                                        <span className="text-sm font-bold text-gray-700">โครงการ:</span>
                                        <div className="mt-1">
                                            <span className="text-sm text-amber-500">
                                                [{selectedProject ? projectOptions.find(p => p.value === selectedProject)?.label.split(',')[0] : '-'}]
                                            </span>
                                            <span className="ml-2 text-sm text-gray-900">
                                                {selectedProject ?
                                                    projectOptions.find(p => p.value === selectedProject)?.label.split(',')[1] || '-'
                                                    : '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* ฝั่งขวา: ประมาณการระยะเวลาทำงาน */}
                                <div>
                                    <div className="mb-2 border-b pb-1">
                                        <span className="text-sm font-bold text-gray-700">ประมาณการระยะเวลาทำงาน</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">เริ่มวันที่</label>
                                            <div className="relative mt-1">
                                                <input
                                                    type="text"
                                                    ref={startDateRef}
                                                    value={startDate}
                                                    onClick={() => openCalendar('start')}
                                                    placeholder="วัน/เดือน/ปี"
                                                    readOnly
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer"
                                                />
                                                <div
                                                    className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                    onClick={() => openCalendar('start')}
                                                >
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="16"
                                                        height="16"
                                                        fill="currentColor"
                                                        viewBox="0 0 16 16"
                                                    >
                                                        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">สิ้นสุดวันที่</label>
                                            <div className="relative mt-1">
                                                <input
                                                    type="text"
                                                    ref={endDateRef}
                                                    value={endDate}
                                                    onClick={() => openCalendar('end')}
                                                    placeholder="วัน/เดือน/ปี"
                                                    readOnly
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer"
                                                />
                                                <div
                                                    className="calendar-icon absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                                    onClick={() => openCalendar('end')}
                                                >
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="16"
                                                        height="16"
                                                        fill="currentColor"
                                                        viewBox="0 0 16 16"
                                                    >
                                                        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-700">จำนวน (วัน)</label>
                                            <input
                                                type="number"
                                                value={workDays}
                                                readOnly
                                                onChange={(e) => setWorkDays(e.target.value)}
                                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4">
                                <h3 className="text-sm font-medium text-gray-700 mb-1">รายละเอียดของปัญหาที่แจ้งซ่อม:</h3>
                                <div className="mt-1 p-3 bg-gray-50 rounded-md border border-gray-200 min-h-[100px]">
                                    <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                        {newProblem.additionalDetails ||
                                            <span className="text-gray-400 italic">ไม่มีรายละเอียดเพิ่มเติม</span>}
                                    </p>
                                </div>
                            </div>

                            <h2 className="mb-4 text-lg font-semibold mt-4">เอกสารแนบ</h2>
                            <div className="mt-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3">
                                    {attachedFiles.map((file, index) => {
                                        // Determine file type and icon
                                        const getFileIcon = () => {
                                            const extension = file.name.split('.').pop()?.toLowerCase();

                                            if (extension === 'pdf') {
                                                return (
                                                    <svg className="h-8 w-8 text-red-500" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                                    </svg>
                                                );
                                            } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension || '')) {
                                                return (
                                                    <svg className="h-8 w-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                        <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                                                    </svg>
                                                );
                                            } else if (['doc', 'docx', 'txt', 'rtf'].includes(extension || '')) {
                                                return (
                                                    <svg className="h-8 w-8 text-blue-700" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                                    </svg>
                                                );
                                            } else if (['xls', 'xlsx', 'csv'].includes(extension || '')) {
                                                return (
                                                    <svg className="h-8 w-8 text-green-600" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                        <path fillRule="evenodd" d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z" clipRule="evenodd" />
                                                    </svg>
                                                );
                                            } else {
                                                return (
                                                    <svg className="h-8 w-8 text-gray-500" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                                                    </svg>
                                                );
                                            }
                                        };

                                        return (
                                            <Tooltip key={index} content={file.name}>
                                                <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150">
                                                    {getFileIcon()}
                                                    <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
                                                        {file.name.length > 15 ? `${file.name.substring(0, 12)}...` : file.name}
                                                    </span>
                                                </div>
                                            </Tooltip>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 2 : เอกสารชุดบริหารงานก่อสร้าง</h2>

                            <div className="mt-4 space-y-4">
                                {/* 1. BOQ */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-boq"
                                            checked={constructionDocs.boq.checked}
                                            onChange={() => handleDocCheckChange('boq')}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-boq" className="ml-2 text-sm text-gray-700">
                                            แผนแสดงรายการประกอบแนบละราคาก่อสร้าง (BOQ)
                                        </label>
                                    </div>
                                    {constructionDocs.boq.checked && (
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx,.xls,.xlsx"
                                                onChange={(e) => handleSingleFileUpload('boq', e.target.files?.[0] || null)}
                                                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                            {constructionDocs.boq.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    ไฟล์: {constructionDocs.boq.file.name}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 2. Work Plan */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-workplan"
                                            checked={constructionDocs.workPlan.checked}
                                            onChange={() => handleDocCheckChange('workPlan')}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-workplan" className="ml-2 text-sm text-gray-700">
                                            แผนการดำเนินงาน
                                        </label>
                                    </div>
                                    {constructionDocs.workPlan.checked && (
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx,.xls,.xlsx"
                                                onChange={(e) => handleSingleFileUpload('workPlan', e.target.files?.[0] || null)}
                                                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                            {constructionDocs.workPlan.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    ไฟล์: {constructionDocs.workPlan.file.name}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 3. Safety Plan */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-safety"
                                            checked={constructionDocs.safetyPlan.checked}
                                            onChange={() => handleDocCheckChange('safetyPlan')}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-safety" className="ml-2 text-sm text-gray-700">
                                            แผนปลอดภัยก่อสร้าง
                                        </label>
                                    </div>
                                    {constructionDocs.safetyPlan.checked && (
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx"
                                                onChange={(e) => handleSingleFileUpload('safetyPlan', e.target.files?.[0] || null)}
                                                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                            {constructionDocs.safetyPlan.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    ไฟล์: {constructionDocs.safetyPlan.file.name}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 4. Certificate */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-certificate"
                                            checked={constructionDocs.certificate.checked}
                                            onChange={() => handleDocCheckChange('certificate')}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-certificate" className="ml-2 text-sm text-gray-700">
                                            สำเนาคุณวุฒิช่าง
                                        </label>
                                    </div>
                                    {constructionDocs.certificate.checked && (
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => handleSingleFileUpload('certificate', e.target.files?.[0] || null)}
                                                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                            {constructionDocs.certificate.file && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    ไฟล์: {constructionDocs.certificate.file.name}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 5. Other */}
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center min-w-[400px]">
                                        <input
                                            type="checkbox"
                                            id="doc-other"
                                            checked={constructionDocs.other.checked}
                                            onChange={() => handleDocCheckChange('other')}
                                            className="h-4 w-4 rounded border-gray-300"
                                        />
                                        <label htmlFor="doc-other" className="ml-2 text-sm text-gray-700">
                                            อื่นๆ ระบุ
                                        </label>
                                        {constructionDocs.other.checked && (
                                            <input
                                                type="text"
                                                value={constructionDocs.other.description}
                                                onChange={(e) => setConstructionDocs(prev => ({
                                                    ...prev,
                                                    other: { ...prev.other, description: e.target.value }
                                                }))}
                                                placeholder="ระบุรายละเอียด..."
                                                className="ml-2 flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                                            />
                                        )}
                                    </div>
                                    {constructionDocs.other.checked && (
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                multiple
                                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                onChange={(e) => handleOtherFilesUpload(e.target.files)}
                                                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                            {constructionDocs.other.files.length > 0 && (
                                                <div className="mt-2 space-y-1">
                                                    {constructionDocs.other.files.map((file, index) => (
                                                        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                                                            <span className="text-sm text-gray-600">{file.name}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveOtherFile(index)}
                                                                className="text-red-600 hover:text-red-800 text-sm"
                                                            >
                                                                ลบ
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="rounded-md border p-4">
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 3 : การควบคุมงาน</h2>
                            <div className="py-1">
                                <span className="text-sm font-bold text-gray-700">ผู้ควบคุมงาน :</span>
                                <span className="ml-2 text-sm text-gray-900"> นายวิศกร ช่างทดสอบ</span>
                            </div>
                            <div className="py-4 mb-2 flex items-center space-x-4 px-4 bg-orange-50 rounded-2xl">
                                <Radio
                                    label="ใช้คนงานของ PTG"
                                    value="0"
                                    id="0"
                                    name="0"
                                    checked={checked === 0}
                                    onChange={() => setChecked(0)}
                                />
                                <Radio
                                    label="บริษัทผู้รับเหมา"
                                    value="1"
                                    id="1"
                                    name="1"
                                    checked={checked === 1}
                                    onChange={() => setChecked(1)}
                                />

                            </div>

                            <div className="py-4 mb-2 flex items-center space-x-4">
                                <div className="mb-2 relative z-100 flex w-full">
                                    <label className="mb-1 block text-sm font-medium mr-2 whitespace-nowrap text-align-center">
<<<<<<< HEAD
                                        {checked === 0 ? 'กำหนดผู้ควบคุมงาน:' : 'เลือกบริษัทผู้รับเหมา:'}
=======
                                        {checked === 0 ? 'ช่างที่ปฏิบัติงาน:' : 'เลือกบริษัทผู้รับเหมา:'}
>>>>>>> kondesign_dev
                                    </label>

                                    {checked === 0 ? (
                                        <Select
                                            isMulti
                                            options={options}
                                            value={selectedOptions}
                                            onChange={handleMultiAssignChange}
                                            classNamePrefix="select"
                                            placeholder="เลือกผู้รับผิดชอบ..."
                                            noOptionsMessage={() => 'ไม่พบข้อมูลผู้รับผิดชอบ'}
                                            className="basic-multi-select w-full"
                                        />
                                    ) : (
                                        <AsyncPaginate
                                            isMulti
                                            value={selectedSuppliers}
                                            loadOptions={loadSupplierOptions}
                                            onChange={handleSupplierChange}
                                            classNamePrefix="select"
                                            placeholder="เลือกบริษัท/ร้านซ่อม..."
                                            noOptionsMessage={() => 'ไม่พบข้อมูลบริษัท/ร้านซ่อม'}
                                            className="basic-multi-select w-full"
                                            additional={{ page: 1 }}
                                        />
                                    )}

                                </div>

                            </div>

                        </div>

                        <div className="rounded-md border p-4">
<<<<<<< HEAD
                            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200">ส่วนที่ 4 : รายการค่าใช้จ่าย</h2>
=======
                            <div className="flex items-center justify-between -m-4 p-2 bg-gray-200 mb-4">
                                <h2 className="text-lg font-semibold">ส่วนที่ 4 : รายการค่าใช้จ่าย</h2>
                                <button
                                    type="button"
                                    onClick={() => setIsExpenseModalOpen(true)}
                                    className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                    เพิ่มรายการ
                                </button>
                            </div>
>>>>>>> kondesign_dev

                            <div className="mt-4 overflow-x-auto">
                                <table className="min-w-full border-collapse border border-gray-300 text-xs">
                                    <thead className="bg-gray-100">
                                        <tr>
                                            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-12">No.</th>
                                            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center min-w-[200px]">รายการ</th>
                                            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-20">ปริมาณ</th>
                                            <th rowSpan={3} className="border border-gray-300 px-2 py-2 text-center w-16">หน่วย</th>
                                            <th colSpan={2} rowSpan={2} className="border border-gray-300 px-2 py-2 text-center bg-blue-50">ค่าวัสดุ</th>
                                            <th colSpan={6} className="border border-gray-300 px-2 py-2 text-center bg-green-100">
                                                A: ประมาณการมูลค่าโครงการขอเสนออนุมัติ
                                            </th>
                                            <th rowSpan={4} className="border border-gray-300 px-2 py-2 text-center w-24 bg-yellow-100">รวม</th>
                                        </tr>
                                        <tr>
                                            <th colSpan={6} className="border border-gray-300 px-2 py-2 text-center bg-green-50">
                                                ค่าแรง / เครื่องจักร
                                            </th>
                                        </tr>
                                        <tr>
                                            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center bg-blue-50">ค่าวัสดุ</th>

                                            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center bg-green-50">
                                                ค่าแรงผู้รับเหมาภายใน (PTG)
                                            </th>
                                            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center bg-green-50">
                                                ค่าแรงผู้รับเหมาภายนอก (Outsourcing)
                                            </th>
                                            <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center bg-green-50">
                                                ค่าจ้างเหมา(วัสดุ+ค่าแรง) (Outsourcing)
                                            </th>
                                        </tr>
                                        <tr className="bg-gray-50 text-[10px]">
                                            <th colSpan={4}></th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">หน่วยละ</th>
                                            <th className="border border-gray-300 px-1 py-1 text-center">รวม</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
<<<<<<< HEAD
                                        {/* งานคอนกรีตผสมแล้ว */}
=======
                                        {/* Dynamic expense items */}
                                        {expenseItems.map((item, index) => (
                                            <tr key={item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                <td className="border border-gray-300 px-2 py-2 text-center">{item.no}</td>
                                                <td className="border border-gray-300 px-2 py-2">
                                                    <div className="font-semibold">{item.itemName}</div>
                                                    {item.description && (
                                                        <div className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">{item.description}</div>
                                                    )}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">{item.quantity.toFixed(2)}</td>
                                                <td className="border border-gray-300 px-2 py-2 text-center">{item.unit}</td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.materialUnitPrice > 0 ? item.materialUnitPrice.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.materialTotal > 0 ? item.materialTotal.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.laborPtgUnitPrice > 0 ? item.laborPtgUnitPrice.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.laborPtgTotal > 0 ? item.laborPtgTotal.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.laborOutsourceUnitPrice > 0 ? item.laborOutsourceUnitPrice.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.laborOutsourceTotal > 0 ? item.laborOutsourceTotal.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.contractUnitPrice > 0 ? item.contractUnitPrice.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right">
                                                    {item.contractTotal > 0 ? item.contractTotal.toFixed(2) : ''}
                                                </td>
                                                <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">
                                                    {item.grandTotal.toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}

                                        {/* Static example rows - งานคอนกรีตผสมแล้ว */}
>>>>>>> kondesign_dev
                                        <tr className="bg-gray-50 font-semibold">
                                            <td className="border border-gray-300 px-2 py-2 text-center">1</td>
                                            <td className="border border-gray-300 px-2 py-2">งานคอนกรีตผสมแล้ว</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right">100.00</td>
                                            <td className="border border-gray-300 px-2 py-2 text-center">ตร.ว</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-50 font-semibold">325,500.00</td>
                                        </tr>
                                        <tr>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1 pl-6">- คอนกรีตผสมแล้ว St240Ksc.</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-1 text-center">ตร.ว</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right">1,800.00</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                        </tr>
                                        <tr>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1 pl-6">- รายแบบ3.0ขม.</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right">50.00</td>
                                            <td className="border border-gray-300 px-2 py-1 text-center">ตร.ม</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right">2,750.00</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                        </tr>
                                        <tr>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1 pl-6">- ค่าแรงเทพื้นบดจากแฝ</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-1 text-center">ตร.ม</td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1 text-right">80.00</td>
                                            <td className="border border-gray-300 px-2 py-1 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1"></td>
                                            <td className="border border-gray-300 px-2 py-1 text-right">8,000.00</td>
                                        </tr>

                                        {/* Add more rows as needed */}
                                        <tr className="font-semibold bg-gray-100">
                                            <td colSpan={4} className="border border-gray-300 px-2 py-2 text-right">รวม</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right">561,400.00</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right">74,200.00</td>
                                            <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                            <td className="border border-gray-300 px-2 py-2 text-center">-</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right"></td>
                                            <td className="border border-gray-300 px-2 py-2 text-right">75,000.00</td>
                                            <td className="border border-gray-300 px-2 py-2 text-right bg-yellow-100 font-bold">710,700.00</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        {/* {!isViewMode && (
                            <div className="rounded-md border p-4">
                                <h2 className="mb-4 text-lg font-semibold">สถานะ</h2>
                                <div className="mb-2 flex items-center space-x-4">
                                    <Radio
                                        label="รออนุมัติ"
                                        value="0"
                                        id="0"
                                        name="0"
                                        checked={checked === 0}
                                        onChange={() => setChecked(0)}
                                    />
                                    <Radio
                                        label="อนุมัติ"
                                        value="1"
                                        id="1"
                                        name="1"
                                        checked={checked === 1}
                                        onChange={() => setChecked(1)}
                                    />
                                    <Radio
                                        label="ไม่อนุมัติ"
                                        value="2"
                                        id="2"
                                        name="2"
                                        checked={checked === 2}
                                        onChange={() => setChecked(2)}
                                    />
                                </div>
                               
                                <div className="flex items-center space-x-4">
                                    <textarea
                                        placeholder="ระบุเหตุผล"
                                        rows={4}
                                        className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                                    ></textarea>
                                </div>
                            </div>
                        )} 
                        */ }
                    </div>

                    <div className="flex justify-end space-x-4 border-t pt-6">
                        <Checkbox
                            checked={acceptTerms}
                            onChange={setAcceptTerms}
                            label="ส่งตรวจสอบ"
                        />
                        <button
                            type="submit"
                            className="primary-root ml-4 flex items-center rounded-lg px-6 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
                        >
                            {isEditMode ? 'บันทึก' : 'บันทึก'}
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

            {/* Modal สำหรับเพิ่มรายการค่าใช้จ่าย */}
            <ExpenseItemModal
                isOpen={isExpenseModalOpen}
                onClose={() => setIsExpenseModalOpen(false)}
                onSave={(item) => {
                    const newItem: ExpenseItem = {
                        ...item,
                        id: expenseItems.length + 1,
                        no: expenseItems.length + 1,
                    };
                    setExpenseItems([...expenseItems, newItem]);
                }}
            />

            {/* Calendar Popup - Using Portal to render at body level */}
            {calendarOpen && typeof document !== 'undefined' && createPortal(
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/20 z-[9998]"
                        onClick={() => setCalendarOpen(false)}
                    />
                    {/* Calendar */}
                    <div
                        ref={calendarRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '280px' }}
                    >
                        <DatePickerCalendar
                            onSelect={handleDateSelect}
                            minDate={activeCalendar === 'end' && startDateObj ? startDateObj : undefined}
                        />
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}

// Expense Item Modal Component
interface ExpenseItemModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (item: Omit<ExpenseItem, 'id' | 'no'>) => void;
}

function ExpenseItemModal({ isOpen, onClose, onSave }: ExpenseItemModalProps) {
    const [formData, setFormData] = useState({
        itemName: '',
        description: '',
        quantity: 1,
        unit: '',
        materialUnitPrice: 0,
        materialTotal: 0,
        laborPtgUnitPrice: 0,
        laborPtgTotal: 0,
        laborOutsourceUnitPrice: 0,
        laborOutsourceTotal: 0,
        contractUnitPrice: 0,
        contractTotal: 0,
        grandTotal: 0,
    });

    // Product/Item name options
    const itemNameOptions = [
        { value: 'คอนกรีตผสมแล้ว', label: 'คอนกรีตผสมแล้ว' },
        { value: 'งานเหล็ก', label: 'งานเหล็ก' },
        { value: 'งานไม้', label: 'งานไม้' },
        { value: 'งานก่อ', label: 'งานก่อ' },
        { value: 'งานฉาบปูน', label: 'งานฉาบปูน' },
        { value: 'งานสี', label: 'งานสี' },
        { value: 'งานประตูหน้าต่าง', label: 'งานประตูหน้าต่าง' },
        { value: 'งานไฟฟ้า', label: 'งานไฟฟ้า' },
        { value: 'งานประปา', label: 'งานประปา' },
        { value: 'อื่นๆ', label: 'อื่นๆ' },
    ];

    const unitOptions = [
        { value: 'ตร.ม', label: 'ตร.ม' },
        { value: 'ตร.ว', label: 'ตร.ว' },
        { value: 'ลบ.ม', label: 'ลบ.ม' },
        { value: 'ก.ม', label: 'ก.ม' },
        { value: 'ชิ้น', label: 'ชิ้น' },
        { value: 'ชุด', label: 'ชุด' },
        { value: 'จุด', label: 'จุด' },
        { value: 'งาน', label: 'งาน' },
    ];

    // Calculate totals when unit prices or quantity change
    const calculateTotals = (data: typeof formData) => {
        const materialTotal = data.materialUnitPrice * data.quantity;
        const laborPtgTotal = data.laborPtgUnitPrice * data.quantity;
        const laborOutsourceTotal = data.laborOutsourceUnitPrice * data.quantity;
        const contractTotal = data.contractUnitPrice * data.quantity;
        const grandTotal = materialTotal + laborPtgTotal + laborOutsourceTotal + contractTotal;

        return {
            materialTotal,
            laborPtgTotal,
            laborOutsourceTotal,
            contractTotal,
            grandTotal,
        };
    };

    const handleInputChange = (field: string, value: any) => {
        const newData = { ...formData, [field]: value };
        const totals = calculateTotals(newData);
        setFormData({ ...newData, ...totals });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
        // Reset form
        setFormData({
            itemName: '',
            description: '',
            quantity: 1,
            unit: '',
            materialUnitPrice: 0,
            materialTotal: 0,
            laborPtgUnitPrice: 0,
            laborPtgTotal: 0,
            laborOutsourceUnitPrice: 0,
            laborOutsourceTotal: 0,
            contractUnitPrice: 0,
            contractTotal: 0,
            grandTotal: 0,
        });
        onClose();
    };

    const handleTextAreaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        // Allow Shift+Enter to create new lines
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-800/50 backdrop-blur-[3px]">
            <div className="w-full max-w-4xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">เพิ่มรายการค่าใช้จ่าย</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
                    >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path
                                fillRule="evenodd"
                                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                clipRule="evenodd"
                            />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* ชื่อสินค้า */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium mb-2">
                            ชื่อสินค้า <span className="text-red-500">*</span>
                        </label>
                        <Select2
                            options={itemNameOptions}
                            value={formData.itemName}
                            onChange={(value) => handleInputChange('itemName', value)}
                            placeholder="เลือกชื่อสินค้า"
                        />
                    </div>

                    {/* รายละเอียด */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium mb-2">
                            รายละเอียด <span className="text-xs text-gray-500">(กด Shift+Enter เพื่อแบ่งบรรทัดใหม่)</span>
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => handleInputChange('description', e.target.value)}
                            onKeyDown={handleTextAreaKeyDown}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="ระบุรายละเอียด"
                        />
                    </div>

                    {/* ปริมาณและหน่วย */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                ปริมาณ <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.quantity}
                                onChange={(e) => handleInputChange('quantity', parseFloat(e.target.value) || 0)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                หน่วย <span className="text-red-500">*</span>
                            </label>
                            <Select2
                                options={unitOptions}
                                value={formData.unit}
                                onChange={(value) => handleInputChange('unit', value)}
                                placeholder="เลือกหน่วย"
                            />
                        </div>
                    </div>

                    {/* ค่าวัสดุ */}
                    <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-semibold mb-3 text-blue-900">ค่าวัสดุ</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">หน่วยละ (บาท)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.materialUnitPrice}
                                    onChange={(e) => handleInputChange('materialUnitPrice', parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">รวม (บาท)</label>
                                <input
                                    type="text"
                                    value={formData.materialTotal.toFixed(2)}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        </div>
                    </div>

                    {/* ค่าแรงผู้รับเหมาภายใน (PTG) */}
                    <div className="mb-4 p-4 bg-green-50 rounded-lg">
                        <h4 className="font-semibold mb-3 text-green-900">ค่าแรงผู้รับเหมาภายใน (PTG)</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">หน่วยละ (บาท)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.laborPtgUnitPrice}
                                    onChange={(e) => handleInputChange('laborPtgUnitPrice', parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">รวม (บาท)</label>
                                <input
                                    type="text"
                                    value={formData.laborPtgTotal.toFixed(2)}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        </div>
                    </div>

                    {/* ค่าแรงผู้รับเหมาภายนอก (Outsourcing) */}
                    <div className="mb-4 p-4 bg-green-50 rounded-lg">
                        <h4 className="font-semibold mb-3 text-green-900">ค่าแรงผู้รับเหมาภายนอก (Outsourcing)</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">หน่วยละ (บาท)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.laborOutsourceUnitPrice}
                                    onChange={(e) => handleInputChange('laborOutsourceUnitPrice', parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">รวม (บาท)</label>
                                <input
                                    type="text"
                                    value={formData.laborOutsourceTotal.toFixed(2)}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        </div>
                    </div>

                    {/* ค่าจ้างเหมา (วัสดุ+ค่าแรง) */}
                    <div className="mb-4 p-4 bg-green-50 rounded-lg">
                        <h4 className="font-semibold mb-3 text-green-900">ค่าจ้างเหมา (วัสดุ+ค่าแรง) (Outsourcing)</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">หน่วยละ (บาท)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.contractUnitPrice}
                                    onChange={(e) => handleInputChange('contractUnitPrice', parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">รวม (บาท)</label>
                                <input
                                    type="text"
                                    value={formData.contractTotal.toFixed(2)}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        </div>
                    </div>

                    {/* รวมทั้งหมด */}
                    <div className="mb-6 p-4 bg-yellow-50 rounded-lg">
                        <div className="flex justify-between items-center">
                            <h4 className="font-bold text-lg">รวมทั้งหมด</h4>
                            <div className="text-2xl font-bold text-blue-600">
                                {formData.grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท
                            </div>
                        </div>
                    </div>

                    {/* Form Actions */}
                    <div className="flex justify-end space-x-2 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            ยกเลิก
                        </button>
                        <button
                            type="submit"
                            disabled={!formData.itemName || !formData.unit || formData.quantity <= 0}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            เพิ่มรายการ
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect, minDate }: { onSelect: (date: dayjs.Dayjs) => void; minDate?: dayjs.Dayjs }) {
    const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(dayjs());
    const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(null);

    // Ensure Thai locale is applied
    dayjs.locale('th');

    // Generate calendar days
    const generateCalendarDays = () => {
        const startOfMonth = currentMonth.startOf('month');
        const endOfMonth = currentMonth.endOf('month');
        const startDay = startOfMonth.day(); // Day of week (0-6)
        const daysInMonth = endOfMonth.date();

        const calendarDays = [];

        // Add empty cells for days before the first day of month
        for (let i = 0; i < startDay; i++) {
            calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
        }

        // Add cells for each day in the month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = currentMonth.date(day);
            const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
            const isSelected =
                selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');

            // Check if date is before minDate
            const isDisabled = minDate && date.isBefore(minDate, 'day');

            calendarDays.push(
                <div
                    key={`day-${day}`}
                    className={`
                        flex items-center justify-center h-8 w-8 rounded-full
                        ${isDisabled
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'cursor-pointer'
                        }
                        ${isToday && !isDisabled
                            ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300'
                            : ''
                        }
                        ${isSelected && !isDisabled
                            ? 'bg-blue-500 text-white'
                            : !isDisabled ? 'hover:bg-gray-100 dark:hover:bg-gray-700' : ''
                        }
                    `}
                    onClick={() => {
                        if (!isDisabled) {
                            setSelectedDate(date);
                            onSelect(date);
                        }
                    }}
                >
                    {day}
                </div>,
            );
        }

        return calendarDays;
    };

    // Previous month
    const prevMonth = () => {
        setCurrentMonth(currentMonth.subtract(1, 'month'));
    };

    // Next month
    const nextMonth = () => {
        setCurrentMonth(currentMonth.add(1, 'month'));
    };

    // Thai month names manually defined
    const thMonths = [
        'มกราคม',
        'กุมภาพันธ์',
        'มีนาคม',
        'เมษายน',
        'พฤษภาคม',
        'มิถุนายน',
        'กรกฎาคม',
        'สิงหาคม',
        'กันยายน',
        'ตุลาคม',
        'พฤศจิกายน',
        'ธันวาคม',
    ];

    // Day names
    const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

    return (
        <div className="select-none">
            <div className="flex justify-between items-center mb-4">
                <button
                    data-calendar-nav="prev"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        prevMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                    >
                        <path
                            fillRule="evenodd"
                            d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
                        />
                    </svg>
                </button>

                <h3 className="text-lg font-medium">
                    {/* Display month name and Buddhist year */}
                    {thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}
                </h3>

                <button
                    data-calendar-nav="next"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        nextMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                    >
                        <path
                            fillRule="evenodd"
                            d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
                        />
                    </svg>
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
                {dayNames.map((day, index) => (
                    <div
                        key={`dayname-${index}`}
                        className="text-center text-xs text-gray-500 dark:text-gray-400"
                    >
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>

            <div className="mt-4 text-right">
                <button
                    data-calendar-nav="today"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        const today = dayjs();
                        setSelectedDate(today);
                        onSelect(today);
                    }}
                    className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                    วันนี้
                </button>
            </div>
        </div>
    );
}
