'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import Select, { SingleValue } from 'react-select';
import { useRouter } from 'next/navigation';
import SelectComponent from "@/components/form/Select";
import Label from "@/components/form/Label";
import PMPlanCard from '@/components/pmplan/PMPlanCard';
import Select2 from "@/components/ui/select/Select2Api";
import callApi, { API_BASE_URL } from "@/services/api";
import Swal from 'sweetalert2';

// Define data interface for the vehicle maintenance records
interface MaintenanceRecord {
    id: number;
    registrationNumber: string;
    vehicleType: string;
    responsiblePerson: string;
    maintenanceItem: string;
    status: string;
    mileage: string;
    lastCheckDate: string;
    nextDate: string;
    lastMileage: string;
    settingMileage: string;
    settingPeriod: string;

}
// Define type for license plate options
interface LicensePlateOption {
    value: string;
    label: string;
}

// Define props interface for SearchForm component
interface SearchFormProps {
    placeholder?: string;
    onSearch?: (searchTerm: string) => void;
    className?: string;
}


// Helper function to allow only numbers and decimal point
const handleNumericInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    const key = e.key;

    // Allow special keys
    if (allowedKeys.includes(key)) return;

    // Allow Ctrl/Cmd + A, C, V, X
    if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(key.toLowerCase())) return;

    // Allow numbers
    if (/^[0-9]$/.test(key)) return;

    // Allow decimal point only once
    if (key === '.' && !(e.currentTarget as HTMLInputElement).value.includes('.')) return;

    // Prevent all other keys
    e.preventDefault();
};
// Helper function to format date from YYYY-MM-DD to DD/MM/YYYY
const formatDateThai = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear() + 543; // Convert to Buddhist year
    return `${day}/${month}/${year}`;
};

// SearchForm Component with TypeScript props
function SearchForm({ placeholder = "ค้นหา", onSearch, className = "" }: SearchFormProps) {
    const [search, setSearch] = useState('');

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearch(value);

        // Call the onSearch callback if provided
        if (onSearch) {
            onSearch(value);
        }
    };

    return (
        <>
            <div className={`flex items-center gap-2 relative w-full ${className}`}>
                <input
                    type="text"
                    value={search}
                    onChange={handleSearchChange}
                    placeholder={placeholder}
                    className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-4 pl-2 pr-10 text-sm"
                />
                <span className="absolute inset-y-0 right-0 flex items-center pr-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                    </svg>
                </span>
            </div>
        </>
    );
}
function LicensePlateMultiSelect() {
    const [options, setOptions] = useState<LicensePlateOption[]>([]);
    const [selectedOptions, setSelectedOptions] = useState<LicensePlateOption[]>([]);

    useEffect(() => {
        // Load car license plate data directly via import
        const loadData = async () => {
            try {
                // Dynamic import of the JSON file
                const licensePlateModule = await import('@/data/carLicense-plate.json');
                const data = licensePlateModule.default;

                // Transform data to format expected by react-select
                const formattedOptions = data.map((item: { id: string; suffix: string; }) => ({
                    value: item.id,
                    label: `${item.id} ${item.suffix}`
                }));

                setOptions(formattedOptions);
            } catch (error) {
                console.error('Error loading license plate data:', error);
            }
        };

        loadData();
    }, []);

    const handleChange = (newValue: SingleValue<LicensePlateOption>) => {
        // Handle single value selection by wrapping it in an array
        setSelectedOptions(newValue ? [newValue] : []);
    };

    return (
        <Select
            isMulti={false}
            options={options}
            value={selectedOptions}
            onChange={handleChange}
            classNamePrefix="select"
            placeholder="เลือกอุปกรณ์..."
            noOptionsMessage={() => "ไม่พบข้อมูลอุปกรณ์"}
            className="basic-multi-select text-sm"
        />
    );
}

function EquipmentTypeSelect() {
    const [options, setOptions] = useState<LicensePlateOption[]>([]);
    const [selectedOptions, setSelectedOptions] = useState<LicensePlateOption[]>([]);

    useEffect(() => {
        // Load equipment type data - you can replace this with actual data fetching
        const loadData = async () => {
            try {
                // This is a placeholder - replace with actual data source
                const equipmentTypes = [
                    { id: 'type1', name: 'เครื่องจักรกลหนัก' },
                    { id: 'type2', name: 'เครื่องมือไฟฟ้า' },
                    { id: 'type3', name: 'อุปกรณ์สำนักงาน' },
                    // Add more equipment types as needed
                ];

                const formattedOptions = equipmentTypes.map(item => ({
                    value: item.id,
                    label: item.name
                }));

                setOptions(formattedOptions);
            } catch (error) {
                console.error('Error loading equipment type data:', error);
            }
        };

        loadData();
    }, []);

    const handleChange = (newValue: SingleValue<LicensePlateOption>) => {
        setSelectedOptions(newValue ? [newValue] : []);
    };

    return (
        <Select
            isMulti={false}
            options={options}
            value={selectedOptions}
            onChange={handleChange}
            classNamePrefix="select"
            placeholder="เลือกประเภทอุปกรณ์"
            noOptionsMessage={() => "ไม่พบข้อมูลประเภทอุปกรณ์"}
            className="basic-multi-select text-sm"
        />
    );
}

export default function PMPlistPage() {
    const [showGroupModal, setShowGroupModal] = useState(false);
    const [showItemModal, setShowItemModal] = useState(false);
    const [animateGroupModal, setAnimateGroupModal] = useState(false);
    const [animateItemModal, setAnimateItemModal] = useState(false);
    const [, setSelectedMaintenanceType] = useState("");
    const [selectedEquipmentType, setSelectedEquipmentType] = useState<string>('');
    const equipmentOptions = [
        { value: 'C3-P4', label: 'C3-P4 | ปั้มน้ำใต้โคนตัวใหญ่ โรงโม่ 3' },
        { value: 'C310', label: 'C310 | 3CV.หิน3/8"ตะแกรง8*20F3ชั้นใหม่24”*41m20HP1450RPM' },
        { value: 'CC26', label: 'CC26 | 2ConeCrusherVS4000MC340HP1450RPM' },
    ];
    const router = useRouter();

    const handleHistoryBack = () => {
        router.back();
    };
    // Define table columns
    const columns: Column[] = [
        { id: 'id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true },
        {
            id: 'registrationNumber', label: 'เลขที่/ชื่ออุปกรณ์', align: 'left', sortable: true,
            renderCell: (value, row: RowData) => {
                // Use type assertion to access MaintenanceRecord properties
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return (
                    <div>
                        <div className="text-xs text-gray-500">[{maintenanceRow.vehicleType}]</div>
                        <div>{maintenanceRow.registrationNumber}</div>
                    </div>
                );
            },
        },

        { id: 'responsiblePerson', label: 'ผู้รับผิดชอบ', align: 'left', sortable: true },
        {
            id: 'maintenanceItem',
            label: 'รายการ',
            align: 'left',
            sortable: true,
            renderCell: (value, row: RowData) => {
                // Use type assertion to access MaintenanceRecord properties
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return (
                    <div className="flex items-start">
                        {maintenanceRow.maintenanceItem === 'น้ำมันเครื่อง' && (
                            <div className="bg-gray-50 border border-gray-200 p-1 rounded-lg me-4 w-20 justify-center items-center"><Image src="/images/pm-plan/engine-oil.svg" alt="Maintenance" width={64} height={64} /> </div>
                        )}
                        {maintenanceRow.maintenanceItem === 'น้ำมันเบรค' && (
                            <div className="bg-gray-50 border border-gray-200 p-1 rounded-lg me-4 w-20 justify-center items-center"><Image src="/images/pm-plan/disc-brake.svg" alt="Maintenance" width={64} height={64} /> </div>
                        )}

                        <div>
                            <div className="font-medium">{maintenanceRow.maintenanceItem}</div>
                            <div className="text-md"><span className="px-2 -py-1 rounded-lg bg-blue-500 text-white me-1">{maintenanceRow.settingPeriod}</span> <span className="px-2 -py-1 rounded-lg bg-cyan-500 text-white me-2">{maintenanceRow.settingMileage}</span> </div>
                            <div className="text-xs text-blue-500 mt-2">บริการล่าสุด : {formatDateThai(maintenanceRow.lastCheckDate)} </div>
                            <div className="text-xs text-yellow-600">นัดหมายครั้งถัดไป : {formatDateThai(maintenanceRow.nextDate)} |  <span className="text-xs text-gray-400 ">{maintenanceRow.mileage}</span></div>

                        </div>
                    </div>
                );
            }
        },
        {
            id: 'createdDate', label: 'วันที่บันทึก', align: 'left', sortable: true,
            renderCell: (value, row: RowData) => {
                // Use type assertion to access MaintenanceRecord properties
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return (
                    <div>{formatDateThai(maintenanceRow.createdDate)}</div>
                );
            }
        },
        { id: 'createdBy', label: 'ผู้บันทึก', align: 'left', sortable: true },
        {
            id: 'actions',
            label: 'จัดการ',
            align: 'center',
            width: '120px',
            renderCell: (_, row: RowData) => {
                // Type assertion for TableActions
                return (
                    <TableActions
                        id={row.id}
                        onEdit={() => alert(`แก้ไขรายการ ID: ${row.id}`)}
                        onDelete={() => alert(`ลบรายการ ID: ${row.id}`)}
                    />
                );
            }
        }
    ];

    // Convert maintenance records to match RowData interface
    const tableData: RowData[] = [
        {
            id: 1,
            registrationNumber: 'กฉ 4488',
            vehicleType: 'A10-40 : เก๋ง',
            responsiblePerson: 'พขร.พงศ์พันธ์ รัตนมุสิก',
            maintenanceItem: 'น้ำมันเครื่อง',
            status: 'เปลี่ยนถ่ายครั้งถัดไป',
            mileage: '60,0001 ชม.',
            createdDate: '2023-06-01',
            createdBy: 'พขร.พงศ์พันธ์ รัตนมุสิก',
            lastCheckDate: '2025-10-28',
            nextDate: '2025-10-28',
            lastMileage: '60,0001 ชม.',
            settingMileage: '10,000 ชม.',
            settingPeriod: '1000 วัน'
        },
        {
            id: 2,
            registrationNumber: 'กฉ 4488 นศ',
            vehicleType: 'C7-11 : เก๋ง',
            responsiblePerson: 'พขร.วิมล ไชยศร',
            maintenanceItem: 'น้ำมันเครื่อง',
            status: 'เปลี่ยนถ่ายครั้งถัดไป',
            mileage: '335,183 ชม.',
            createdDate: '2023-06-01',
            createdBy: 'พขร.วิมล ไชยศร',
            lastCheckDate: '2025-10-28',
            nextDate: '2025-10-28',
            lastMileage: '60,0001 ชม.',
            settingMileage: '10,000 ชม.',
            settingPeriod: '1000 วัน'
        }
    ];

    // Add animation effect when modal opens
    useEffect(() => {
        if (showGroupModal) {
            // Slight delay to trigger the animation after modal is rendered
            setTimeout(() => setAnimateGroupModal(true), 10);
        } else {
            setAnimateGroupModal(false);
        }
    }, [showGroupModal]);

    useEffect(() => {
        if (showItemModal) {
            setTimeout(() => setAnimateItemModal(true), 10);
        } else {
            setAnimateItemModal(false);
        }
    }, [showItemModal]);

    const openGroupModal = () => {
        setShowGroupModal(true);
    };

    const openItemModal = () => {
        setShowItemModal(true);
    };

    // Helper function to format date from YYYY-MM-DD to DD/MM/YYYY
    const formatDateThai = (dateString: string): string => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear() + 543; // Convert to Buddhist year
        return `${day}/${month}/${year}`;
    };
    const closeModals = () => {
        // Trigger animation out first
        setAnimateGroupModal(false);
        setAnimateItemModal(false);

        // Close modal after animation completes with slightly longer delay
        // for smoother exit animation
        setTimeout(() => {
            setShowGroupModal(false);
            setShowItemModal(false);
        }, 350);
    };

    const handleVehicleClick = (e: React.MouseEvent) => {
        router.push(`/pm-plan/vehicle`);
        // Toggle active class on the element
        const currentTarget = e.currentTarget as HTMLElement;
        currentTarget.classList.toggle('active');
    };
    const handleMachineClick = (e: React.MouseEvent) => {
        router.push(`/pm-plan/machine`);
        // Toggle active class on the element
        const currentTarget = e.currentTarget as HTMLElement;
        currentTarget.classList.toggle('active');
    };

    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="ตั้งค่าข้อมูล"
                    pageName={['เมนูหลัก', 'เครื่องจักรโรงงาน']}
                    paths={['', '']}
                />
            </div>
            <div className="mt-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
                    <PMPlanCard
                        title="เครื่องจักรโรงงาน"
                        imageSrc="/images/machine.svg"
                        imageAlt="Machine"
                        onClick={handleMachineClick}
                        className="active"
                    />
                    <PMPlanCard
                        title="ยานพาหนะ"
                        imageSrc="/images/vehicles.svg"
                        imageAlt="Vehicles"
                        onClick={handleVehicleClick}
                    />
                </div>

                <div className="mt-6">
                    <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
                        <h1 className="flex text-lg dark:text-white/90 border-b">
                            <div className="flex-1"><span className="font-medium">วางแผนการบำรุงรักษา </span>:: หมวดเครื่องจักรโรงงาน</div>
                            <Button className="ml-2 -mt-4 mb-2" variant="outline" size="sm" onClick={handleHistoryBack}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                                </svg>
                                ย้อนกลับ
                            </Button>
                        </h1>
                        <div className="mt-6">
                            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                    {/* ประเภทอุปกรณ์ */}
                                    <div className="md:col-span-3">
                                        <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                                        <Select2

                                            isSearchable={true}
                                            placeholder="เลือกประเภทอุปกรณ์"
                                            required={false}
                                            className="!h-11"
                                        />
                                    </div>

                                    {/* หมวดหมู่รายการ */}
                                    <div className="md:col-span-3">
                                        <Label className="block text-sm font-medium mb-2">หมวดหมู่รายการ</Label>
                                        <Select2

                                            isSearchable={true}
                                            placeholder="เลือกหมวดหมู่"
                                            required={false}
                                            className="!h-11"
                                        />
                                    </div>

                                    {/* คำค้น */}
                                    <div className="md:col-span-4">
                                        <Label className="block text-sm font-medium mb-2">เลขทะเบียนรถ/เบอร์</Label>
                                        <Select2

                                            isSearchable={true}
                                            placeholder="ค้นหาทะเบียนรถ/เบอร์รถ"
                                            required={false}
                                            className="!h-11"
                                        />
                                    </div>

                                    {/* ปุ่มค้นหา */}
                                    <div className="md:col-span-1 flex items-end pb-1">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="primary-root text-white w-full h-[40px]"
                                            onClick={() => setRefetchTrigger((prev) => prev + 1)}
                                        >
                                            ค้นหา
                                        </Button>
                                    </div>
                                    <div className="md:col-span-1 flex items-end pb-1">
                                        <Button
                                            size="sm"
                                            className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1 w-full h-[40px]"

                                        >
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                className="w-5 h-5"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M6 18L18 6M6 6l12 12"
                                                />
                                            </svg>
                                            <span className="text-sm whitespace-nowrap">ล้างค่า</span>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="mt-6">

                            <div className="flex justify-end">

                                <div className="grid w-6/12 gap-6 md:grid-cols-2">
                                    <button
                                        onClick={openGroupModal}
                                        className="inline-flex items-center justify-between w-full px-5 py-2 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                    >
                                        <div className="block">
                                            <div className="w-full text-[11px] text-gray-400">คลิกเพื่อเลือก</div>
                                            <div className="w-full text-base">ตั้งค่าแบบกลุ่ม</div>
                                        </div>
                                        <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                        </svg>
                                    </button>
                                    <button
                                        onClick={openItemModal}
                                        className="inline-flex items-center justify-between w-full px-5 py-2 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                    >
                                        <div className="block">
                                            <div className="w-full text-[11px] text-gray-400">คลิกเพื่อเลือก</div>
                                            <div className="w-full text-base">ตั้งค่าเฉพาะรายการ</div>
                                        </div>
                                        <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Group Modal */}
                                {showGroupModal && (
                                    <div
                                        className="fixed inset-0 z-[1060] flex items-center justify-center transition-all duration-350 ease-in-out"
                                        style={{
                                            backgroundColor: '#101828BE',
                                            opacity: animateGroupModal ? 1 : 0,
                                            backdropFilter: animateGroupModal ? 'blur(3px)' : 'blur(0px)'
                                        }}
                                        onClick={closeModals}
                                    >
                                        <div
                                            className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-3xl transition-all duration-350 ease-in-out"
                                            style={{
                                                transform: animateGroupModal ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(10px)',
                                                opacity: animateGroupModal ? 1 : 0
                                            }}
                                            onClick={(e) => e.stopPropagation()}>
                                            <div className="flex justify-between items-center mb-4 border-b border-gray-200 dark:border-gray-700">
                                                <h3 className="text-lg font-medium">ตั้งค่าแบบกลุ่ม</h3>
                                                <button
                                                    onClick={closeModals}
                                                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="mb-4">
                                                {/* Modal content for item settings goes here */}
                                                <div className="space-y-4 overflow-y-auto h-[calc(100vh-200px)]">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                            เลือกประเภทอุปกรณ์
                                                        </label>
                                                        <EquipmentTypeSelect />
                                                    </div>
                                                    <div className="mt-4">
                                                        <Label>รายการซ่อมบำรุง</Label>
                                                        <div className="relative">
                                                            <SelectComponent
                                                                options={[
                                                                    { value: 'MT0001', label: 'น้ำมันเกียร์' },
                                                                    { value: 'MT0002', label: 'น้ำมันไฮดรอลิค' },
                                                                    { value: 'MT0003', label: 'จาระบี' },
                                                                    { value: 'MT0004', label: 'เทอร์ไบน์' },
                                                                    { value: 'MT0005', label: 'Compressor' },
                                                                    { value: 'MT0006', label: 'Gas Engine' },
                                                                    { value: 'MT0007', label: 'น้ำมันเครื่อง' },
                                                                    { value: 'MT0008', label: 'Hot oil' },
                                                                ]}
                                                                placeholder="เลือกประเภทการบำรุงรักษา"
                                                                onChange={(value) => setSelectedMaintenanceType(value)}
                                                                className="dark:bg-dark-900"
                                                            />
                                                            <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                                                </svg>
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="mb-4">
                                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                            กำหนดการเปลี่ยนถ่าย:
                                                        </label>
                                                        <div className="grid grid-cols-1 gap-2 text-sm">
                                                            <div className="flex items-center gap-2 p-4 border rounded-lg bg-gray-100 dark:bg-gray-800 dark:text-gray-300">
                                                                <span className="min-w-[120px]">
                                                                    <Image src="/images/time_icon.svg" alt="Time" width={48} height={48} />
                                                                    ตามชั่วโมงการทำงาน (ชม.)</span>
                                                                <div className="relative flex-1">
                                                                    <input
                                                                        type="text"
                                                                        inputMode="decimal"
                                                                        pattern="[0-9]*\.?[0-9]*"
                                                                        onKeyDown={handleNumericInput}
                                                                        className="bg-white w-full px-3 py-4 text-4xl text-orange-500 border rounded-lg focus:outline-none focus:border-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
                                                                    />
                                                                    <span className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none dark:text-gray-400">
                                                                        ชม.
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 p-4 border rounded-lg bg-gray-100 dark:bg-gray-800 dark:text-gray-300">
                                                                <span className="min-w-[120px]">
                                                                    <Image src="/images/time_calendar_icon.svg" alt="time" width={48} height={48} />
                                                                    ตามระยะเวลา (วัน)</span>
                                                                <div className="relative flex-1">
                                                                    <input
                                                                        type="text"
                                                                        inputMode="decimal"
                                                                        pattern="[0-9]*\.?[0-9]*"
                                                                        onKeyDown={handleNumericInput}
                                                                        className="bg-white w-full px-3 py-4 text-4xl text-orange-500 border rounded-lg focus:outline-none focus:border-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
                                                                    />
                                                                    <span className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none dark:text-gray-400">
                                                                        วัน
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                </div>
                                            </div>
                                            <div className="flex justify-end">
                                                <Button>บันทึก</Button>
                                                <Button
                                                    onClick={closeModals}
                                                    variant="outline"
                                                    className="ml-2"
                                                >
                                                    ยกเลิก
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Item Modal */}
                                {showItemModal && (
                                    <div
                                        className="fixed inset-0 z-99999 flex items-center justify-center transition-all duration-350 ease-in-out"
                                        style={{
                                            backgroundColor: '#101828BE',
                                            opacity: animateItemModal ? 1 : 0,
                                            backdropFilter: animateItemModal ? 'blur(3px)' : 'blur(0px)'
                                        }}
                                    >
                                        <div
                                            className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-3xl transition-all duration-350 ease-in-out"
                                            style={{
                                                transform: animateItemModal ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(10px)',
                                                opacity: animateItemModal ? 1 : 0
                                            }}
                                            onClick={(e) => e.stopPropagation()}>
                                            <div className="flex justify-between items-center mb-4 border-b border-gray-200 dark:border-gray-700">
                                                <h3 className="text-lg font-medium">ตั้งค่าเฉพาะรายการ</h3>
                                                <button
                                                    onClick={closeModals}
                                                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="mb-4">
                                                {/* Modal content for item settings goes here */}
                                                <div className="space-y-4 overflow-y-auto h-[calc(100vh-200px)]">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                            เลือกอุปกรณ์
                                                        </label>
                                                        <LicensePlateMultiSelect />
                                                    </div>
                                                    <div className="mt-4">
                                                        <Label>รายการซ่อมบำรุง</Label>
                                                        <div className="relative">
                                                            <SelectComponent
                                                                options={[
                                                                    { value: 'MT0001', label: 'น้ำมันเกียร์' },
                                                                    { value: 'MT0002', label: 'น้ำมันไฮดรอลิค' },
                                                                    { value: 'MT0003', label: 'จาระบี' },
                                                                    { value: 'MT0004', label: 'เทอร์ไบน์' },
                                                                    { value: 'MT0005', label: 'Compressor' },
                                                                    { value: 'MT0006', label: 'Gas Engine' },
                                                                    { value: 'MT0007', label: 'น้ำมันเครื่อง' },
                                                                    { value: 'MT0008', label: 'Hot oil' },
                                                                ]}
                                                                placeholder="เลือกประเภทการบำรุงรักษา"
                                                                onChange={(value) => setSelectedMaintenanceType(value)}
                                                                className="dark:bg-dark-900"
                                                            />
                                                            <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                                                </svg>
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="mb-4">
                                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                            กำหนดการเปลี่ยนถ่าย:
                                                        </label>
                                                        <div className="grid grid-cols-1 gap-2 text-sm">
                                                            <div className="flex items-center gap-2 p-4 border rounded-lg bg-gray-100 dark:bg-gray-800 dark:text-gray-300">
                                                                <span className="min-w-[120px]">
                                                                    <Image src="/images/time_icon.svg" alt="Time" width={48} height={48} />
                                                                    ตามชั่วโมงการทำงาน (ชม.)</span>
                                                                <div className="relative flex-1">
                                                                    <input
                                                                        type="text"
                                                                        inputMode="decimal"
                                                                        pattern="[0-9]*\.?[0-9]*"
                                                                        onKeyDown={handleNumericInput}
                                                                        className="bg-white w-full px-3 py-4 text-4xl text-orange-500 border rounded-lg focus:outline-none focus:border-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
                                                                    />
                                                                    <span className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none dark:text-gray-400">
                                                                        ชม.
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 p-4 border rounded-lg bg-gray-100 dark:bg-gray-800 dark:text-gray-300">
                                                                <span className="min-w-[120px]">
                                                                    <Image src="/images/time_calendar_icon.svg" alt="time" width={48} height={48} />
                                                                    ตามระยะเวลา (วัน)</span>
                                                                <div className="relative flex-1">
                                                                    <input
                                                                        type="text"
                                                                        inputMode="decimal"
                                                                        pattern="[0-9]*\.?[0-9]*"
                                                                        onKeyDown={handleNumericInput}
                                                                        className="bg-white w-full px-3 py-4 text-4xl text-orange-500 border rounded-lg focus:outline-none focus:border-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
                                                                    />
                                                                    <span className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none dark:text-gray-400">
                                                                        วัน
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="mb-4 mt-4 rounded-md border shadow-sm bg-amber-50 border-amber-100 dark:bg-yellow-600">
                                                        <label className="block text-sm font-medium text-white px-3 py-1 dark:text-gray-300 mb-1 bg-amber-900">
                                                            ค่าที่บันทึกล่าสุด:
                                                        </label>
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="flex items-center w-full justify-center">
                                                                <div className="text-gray-700 dark:text-gray-300 text-sm p-2 rounded-sm dark:bg-gray-800 flex">
                                                                    <span className="items-center text-sm font-medium flex">
                                                                        ชั่วโมงการทำงาน (ชม.)
                                                                        <span className="ml-2 text-emerald-600 text-2xl">4000</span>
                                                                        <Image src="/images/time_calendar_icon.svg" alt="miles" width={32} height={32} className="ml-2" />
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center w-full justify-center">
                                                                <div className="text-gray-700 dark:text-gray-300 text-sm p-2 rounded-sm dark:bg-gray-800 flex">
                                                                    <span className="items-center text-sm font-medium flex">
                                                                        วันที่ :
                                                                        <span className="ml-2 text-emerald-600 text-2xl">{formatDateThai('05/03/2025')}</span>
                                                                        <Image src="/images/calendar_icon.svg" alt="calendar" width={32} height={32} className="ml-2" />
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex justify-end">
                                                <Button>บันทึก</Button>
                                                <Button
                                                    onClick={closeModals}
                                                    variant="outline"
                                                    className="ml-2"
                                                >
                                                    ยกเลิก
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-6">
                            {/* ตารางรายการ */}
                            <div className="card">
                                <div className="card-body text-sm">
                                    <h5 className="card-title text-base mb-2">รายการซ่อมบำรุง</h5>
                                    <DataTable
                                        columns={columns}
                                        data={tableData}
                                        hasPagination={true}
                                        id="maintenance-records-table"
                                        emptyMessage="ไม่พบรายการซ่อมบำรุง"
                                        stateSave={true}
                                        stateDuration={0}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}