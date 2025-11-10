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
import Select2 from "@/components/ui/select/Select2Api";
import { formatNumThousand } from "@/utils/numberUtils";
import Label from "@/components/form/Label";
import PMPlanCard from '@/components/pmplan/PMPlanCard';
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

// Helper function to format date from YYYY-MM-DD to DD/MM/YYYY
const formatDateThai = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear() + 543; // Convert to Buddhist year
    return `${day}/${month}/${year}`;
};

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

export default function PMPlistPage() {
    const [showGroupModal, setShowGroupModal] = useState(false);
    const [showItemModal, setShowItemModal] = useState(false);
    const [animateGroupModal, setAnimateGroupModal] = useState(false);
    const [animateItemModal, setAnimateItemModal] = useState(false);
    const [selectedMaintenanceType, setSelectedMaintenanceType] = useState("");
    const [selectedEquipmentType, setSelectedEquipmentType] = useState<string>('');
    const [selectedCategory, setSelectedCategory] = useState<string>('');
    const [repairListOptions, setRepairListOptions] = useState<Array<{ value: string; label: string }>>([]);
    const [lastestByDistance, setLastestByDistance] = useState<string>('-');
    const [latestServiceDate, setLatestServiceDate] = useState<string>('');
    const [byDistanceValue, setByDistanceValue] = useState<number>(0);
    const [byTimePeriodDaysValue, setByTimePeriodDaysValue] = useState<number>(0);
    const [isSaving, setIsSaving] = useState(false);

    const [carListData, setCarListData] = useState<Array<{
        id: string;
        EquipID: string;
        Description: string;
        text: string;
        repair_list: Array<{
            running_no: number;
            repair_list_id: string;
            repair_list_name: string;
        }>;
    }>>([]);


    const router = useRouter();

    const handleHistoryBack = () => {
        router.back();
    };
    const handleCarSelect = (value: string) => {
        setSelectedCategory(value);

        // Clear maintenance items when vehicle is deselected
        if (!value) {
            clearModalForm();
            return;
        }
        // Find the selected car in the last fetched data
        const selectedCar = carListData.find(car => car.id === value);

        if (selectedCar && selectedCar.repair_list) {
            // Transform repair_list to options format
            const options = selectedCar.repair_list.map(repair => ({
                value: repair.repair_list_id,
                label: `${repair.running_no} - ${repair.repair_list_name}`
            }));
            setRepairListOptions(options);
        } else {
            setRepairListOptions([]);
        }
    };

    const handleRepairListSelect = async (value: string) => {
        setSelectedMaintenanceType(value);
        if (selectedCategory && value) {
            try {
                const urlObj = new URL(`${API_BASE_URL}/v1/pm-plan-vehicle/getLastestSettingByEquipments`);

                // Add query parameters
                urlObj.searchParams.append('equipments_id', selectedCategory);
                urlObj.searchParams.append('repair_list_id', value);

                // Clean double slashes
                const cleanedUrl = urlObj.toString().replace(/([^:]\/)\/+/g, '$1');

                const response = await callApi<{
                    by_distance: number;
                    latest_serviceDate: string;
                    // Other fields from the response
                }>(cleanedUrl, 'GET');

                // Update state with the response data
                setLastestByDistance(response.by_distance?.toString() || '-');
                setLatestServiceDate(response.latest_serviceDate || '');
            } catch (error: any) {
                // Handle 404 error specifically
                if (error.response?.status === 404) {
                    // Expected case: no data found
                    setLastestByDistance('-');
                    setLatestServiceDate('');
                } else {
                    // Log other errors
                    console.error('Error fetching latest settings:', error);
                    setLastestByDistance('-');
                    setLatestServiceDate('');
                }
            }
        } else {
            setSelectedMaintenanceType('');
            setLastestByDistance('-');
            setLatestServiceDate('');
        }
    };

    // Define table columns
    const columns: Column[] = [
        { id: 'id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true },
        {
            id: 'registrationNumber', label: 'เลขทะเบียนรถ/เบอร์', align: 'left', sortable: true,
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
        { id: 'responsiblePerson', label: 'พนักงาน', align: 'left', sortable: true },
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
            mileage: '60,0001 กม.',
            createdDate: '2023-06-01',
            createdBy: 'พขร.พงศ์พันธ์ รัตนมุสิก',
            lastCheckDate: '2025-10-28',
            nextDate: '2025-10-28',
            lastMileage: '60,0001 กม.',
            settingMileage: '10,000 กม.',
            settingPeriod: '1000 วัน'
        },
        {
            id: 2,
            registrationNumber: 'กฉ 4488 นศ',
            vehicleType: 'C7-11 : เก๋ง',
            responsiblePerson: 'พขร.วิมล ไชยศร',
            maintenanceItem: 'น้ำมันเครื่อง',
            status: 'เปลี่ยนถ่ายครั้งถัดไป',
            mileage: '335,183 กม.',
            createdDate: '2023-06-01',
            createdBy: 'พขร.วิมล ไชยศร',
            lastCheckDate: '2025-10-28',
            nextDate: '2025-10-28',
            lastMileage: '60,0001 กม.',
            settingMileage: '10,000 กม.',
            settingPeriod: '1000 วัน'
        }
    ];
    const fetchCarListOptions = React.useCallback(async (query: string) => {
        try {
            // Remove double slashes from the URL
            const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`.replace(/([^:]\/)\/+/g, '$1');
            const response = await callApi<Array<{
                id: string;
                EquipID: string;
                Description: string;
                text: string;
                repair_list: Array<{
                    running_no: number;
                    repair_list_id: string;
                    repair_list_name: string;
                }>;
            }>>(
                url,
                'POST',
                {
                    search: query || '',
                    length: ''
                },
                {
                    'Content-Type': 'application/json'
                }
            );
            setCarListData(response);

            return response.map(item => ({
                value: item.id,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching equipment categories:', error);
            setCarListData([]);
            return [];
        }
    }, []);
    const fetchEquipmentOptions = React.useCallback(async (query: string) => {
        try {
            // Create a clean URL without double slashes
            const baseUrl = API_BASE_URL.endsWith('/')
                ? API_BASE_URL.slice(0, -1)
                : API_BASE_URL;
            const path = '/v1/select/equipmentsPMCar';
            const url = `${baseUrl}${path}`;

            const response = await callApi<Array<{
                id: string;
                code: string;
                text: string;
                repair_list: Array<{
                    running_no: number;
                    repair_list_id: string;
                    repair_list_name: string;
                }>;
            }>>(
                url,
                'POST',
                {
                    search: query || '',
                    length: ''
                },
                {
                    'Content-Type': 'application/json'
                }
            );

            // Transform the response to match the expected format
            // return response.flatMap(item =>
            //     item.repair_list.map(repair => ({
            //         value: repair.repair_list_id,
            //         label: `${repair.running_no} - ${repair.repair_list_name}`
            //     }))
            // );
            return response.map(item => ({
                value: item.id,
                label: `${item.code} - ${item.text}`
            }));
        } catch (error) {
            console.error('Error fetching equipment types:', error);
            return [];
        }
    }, []);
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

    const closeModals = () => {
        clearModalForm();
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
    const clearModalForm = () => {
        setSelectedCategory('');
        setSelectedMaintenanceType('');
        setLastestByDistance('-');
        setLatestServiceDate('');
        setRepairListOptions([]);
    }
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

    const handleSave = async () => {
        if (!selectedCategory || !selectedMaintenanceType || !byDistanceValue || !byTimePeriodDaysValue) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
                confirmButtonText: 'ตกลง'
            });
            return;
        }
        setIsSaving(true); // Disable button
        // Find the selected vehicle to get EquipID
        const selectedVehicle = carListData.find(vehicle => vehicle.id === selectedCategory);

        // Prepare payload
        const payload = {
            equipments_id: selectedCategory,
            EquipID: selectedVehicle?.EquipID || '',
            repair_list_id: selectedMaintenanceType,
            by_distance: byDistanceValue || 0,
            by_timePeriodDays: byTimePeriodDaysValue || 0
        };

        //  console.log('debug value ::', payload);
        //   return false;
        try {
            const response = await callApi(
                `${API_BASE_URL}/v1/pm-plan-vehicle/insert`,
                'POST',
                payload,
                {
                    'Content-Type': 'application/json'
                }
            );

            // Handle success
            console.log('Save successful', response);

            // Success alert
            Swal.fire({
                icon: 'success',
                title: 'บันทึกสำเร็จ',
                text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
                confirmButtonText: 'ตกลง'
            });
            clearModalForm();
            closeModals();
        } catch (error) {
            console.error('Error saving data:', error);
            // Error alert
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                confirmButtonText: 'ตกลง'
            });
        }
        finally {
            setIsSaving(false); // Re-enable button
        }
    };

    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="ตั้งค่าข้อมูล"
                    pageName={['เมนูหลัก', 'ยานพาหนะ']}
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
                    />
                    <PMPlanCard
                        title="ยานพาหนะ"
                        imageSrc="/images/vehicles.svg"
                        imageAlt="Vehicles"
                        onClick={handleVehicleClick}
                        className="active"
                    />
                </div>

                <div className="mt-6">
                    <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
                        <h1 className="flex text-lg dark:text-white/90 border-b">
                            <div className="flex-1"><span className="font-medium">ตั้งค่าข้อมูล </span>:: <span className="text-blue-500">หมวดยานพาหนะ</span></div>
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
                                            value={selectedEquipmentType}
                                            onChange={(value) => setSelectedEquipmentType(value)}
                                            fetchOptions={fetchEquipmentOptions}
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
                                            value={selectedCategory}
                                            onChange={(value) => setSelectedCategory(value)}
                                            isSearchable={true}
                                            placeholder="เลือกหมวดหมู่"
                                            required={false}
                                            className="!h-11"
                                        />

                                    </div>

                                    {/* คำค้น - ขยายให้กว้างขึ้น */}
                                    <div className="md:col-span-4">
                                        <Label className="block text-sm font-medium mb-2">คำค้น</Label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="ค้นหาทะเบียนรถ/เบอร์รถ"
                                                onChange={(e) => console.log("Searching for:", e.target.value)}
                                                className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                                            />
                                        </div>
                                    </div>

                                    {/* ปุ่มค้นหา - ลดขนาดลง */}
                                    <div className="md:col-span-2 flex items-end">
                                        <Button variant="outline" size="sm" className="primary-root text-white w-full h-[45px]">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 mr-1">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                                            </svg>
                                            ค้นหา
                                        </Button>
                                    </div>
                                </div>
                            </div>


                        </div>


                        <div className="mt-6">
                            {/* ตารางรายการ */}
                            <div className="card">
                                <div className="card-body text-sm">
                                    <h5 className="flex justify-between card-title text-base mb-2 items-end">
                                        <span className="flex-1">รายการตั้งค่าการแจ้งเตือนล่าสุด</span>

                                        <button
                                            onClick={openItemModal}
                                            className="inline-flex items-center justify-between px-5 py-2 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                        >
                                            <div className="block">
                                                <div className="text-[11px] text-gray-400 whitespace-nowrap">คลิกเพื่อเลือก</div>
                                                <div className="text-base whitespace-nowrap">รถที่ต้องการทำรายการ</div>
                                            </div>
                                            <Image src="/images/vehicles.svg" alt="car tool" width={64} height={64} className="ms-3" />
                                        </button>
                                    </h5>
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


            {/* Group Modal */}
            {showGroupModal && (
                <div
                    className="fixed inset-0 z-99999 flex items-center justify-center transition-all duration-350 ease-in-out"
                    style={{
                        backgroundColor: '#101828BE',
                        opacity: animateGroupModal ? 1 : 0,
                        backdropFilter: animateGroupModal ? 'blur(3px)' : 'blur(0px)'
                    }}
                    onClick={closeModals}
                >
                    <div
                        className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md transition-all duration-350 ease-in-out"
                        style={{
                            transform: animateGroupModal ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(10px)',
                            opacity: animateGroupModal ? 1 : 0
                        }}
                        onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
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
                            {/* Modal content for group settings goes here */}
                            <p>ฟอร์มตั้งค่าแบบกลุ่ม</p>
                        </div>
                        <div className="flex justify-end">
                            <Button
                                onClick={closeModals}
                                variant="outline"
                                className="mr-2"
                            >
                                ยกเลิก
                            </Button>
                            <Button>บันทึก</Button>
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
                    onClick={closeModals}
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
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        เลือกทะเบียนรถ
                                    </label>
                                    <Select2
                                        value={selectedCategory}
                                        onChange={handleCarSelect}
                                        fetchOptions={fetchCarListOptions}
                                        isSearchable={true}
                                        placeholder="เลือกทะเบียนรถ"
                                        required={false}
                                        className="!h-11"
                                    />
                                </div>
                                <div className="mt-4">
                                    <Label>รายการซ่อมบำรุง</Label>
                                    <div className="relative">
                                        <SelectComponent
                                            value={selectedMaintenanceType}
                                            options={repairListOptions}
                                            placeholder="เลือกประเภทการบำรุงรักษา"
                                            onChange={handleRepairListSelect}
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
                                                <Image src="/images/road_icon.svg" alt="road" width={48} height={48} />
                                                ตามระยะทาง (กม.)</span>
                                            <div className="relative flex-1">
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    pattern="[0-9]*\.?[0-9]*"
                                                    onKeyDown={handleNumericInput}
                                                    value={byDistanceValue}
                                                    onChange={(e) => setByDistanceValue(Number(e.target.value))}
                                                    className="bg-white w-full px-3 py-4 text-4xl text-orange-500 border rounded-lg focus:outline-none focus:border-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
                                                />
                                                <span className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none dark:text-gray-400">
                                                    กม.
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
                                                    value={byTimePeriodDaysValue}
                                                    onChange={(e) => setByTimePeriodDaysValue(Number(e.target.value))}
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
                                        เปลี่ยนถ่ายครั้งล่าสุด:
                                    </label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex items-center w-full justify-center">
                                            <div className="text-gray-700 dark:text-gray-300 text-sm p-2 rounded-sm dark:bg-gray-800 flex">
                                                <span className="items-center text-sm font-medium flex">
                                                    ระยะเวลา/กม.
                                                    <span className="ml-2 text-emerald-600 text-2xl">{formatNumThousand(parseInt(lastestByDistance) || 0)}</span>
                                                    <Image src="/images/miles_icon.svg" alt="miles" width={32} height={32} className="ml-2" />
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center w-full justify-center">
                                            <div className="text-gray-700 dark:text-gray-300 text-sm p-2 rounded-sm dark:bg-gray-800 flex">
                                                <span className="items-center text-sm font-medium flex">
                                                    วันที่ :
                                                    <span className="ml-2 text-emerald-600 text-2xl">{(latestServiceDate !== null) ? formatDateThai(latestServiceDate) : '-'}</span>
                                                    <Image src="/images/calendar_icon.svg" alt="calendar" width={32} height={32} className="ml-2" />
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/* <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        รายละเอียดการซ่อมบำรุง
                                    </label>
                                    <textarea
                                        className="w-full px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:border-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600"
                                        rows={3}
                                        placeholder="ระบุรายละเอียดการซ่อมบำรุง..."
                                    />
                                </div> */}
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleSave}>บันทึก</Button>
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
        </>
    );
}