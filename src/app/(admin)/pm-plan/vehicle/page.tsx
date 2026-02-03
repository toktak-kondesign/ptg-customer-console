'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import { useRouter } from 'next/navigation';
import SelectComponent from "@/components/form/Select";
import Select2 from "@/components/ui/select/Select2Api";
import { formatNumThousand, removeComma } from "@/utils/numberUtils";
import Label from "@/components/form/Label";
import PMPlanCard from '@/components/pmplan/PMPlanCard';
import callApi, { API_BASE_URL } from "@/services/api";
import Swal from 'sweetalert2';
import Link from "next/link";

// Define data interface for the vehicle maintenance records
interface MaintenanceRecord {
    id: number;
    xVehicleID_c: string;
    Description: string;
    responsiblePerson: string;
    repair_list_name: string;
    status: string;
    mileage: string;
    latest_serviceDate: string;
    next_appointmentDate: string;
    lastMileage: string;
    by_distance: string;
    by_timePeriodDays: string;
    repair_list_id?: string;
    createdDate?: string;
    action_name?: string;
    next_appointment_mileage?: string;
    PMServiceLog?: {
        latest_mileage: number | string;
        latest_serviceDate: string;
        next_appointmentDate: string;
        next_appointment_mileage: number | string;
    };

}

interface PmPlanVehicleDetail {
    equipType_code: string;
    id: number;
    equipments_id: string;
    EquipID: string;
    repair_list_id: string;
    by_distance: number;
    by_timePeriodDays: number;
    latest_mileage?: number;
    latest_serviceDate?: string;
}

// Helper function to format date from YYYY-MM-DD to DD/MM/YYYY
const formatDateThai = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear() + 543; // Convert to Buddhist year

    const hasTimeComponent = dateString.length > 10 && /[T\s]/.test(dateString.slice(10));

    if (!hasTimeComponent) {
        return `${day}/${month}/${year}`;
    }

    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes} น.`;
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
    const [isAdmin, setIsAdmin] = useState<boolean>(true);

    useEffect(() => {
        const userInfo = localStorage.getItem('user');
        if (userInfo) {
            try {
                const user = JSON.parse(userInfo);
                //setIsAdmin(user.is_admin === 1);
            } catch (error) {
                console.error('Error parsing user info:', error);
            }
        }
    }, []);

    const [showGroupModal, setShowGroupModal] = useState(false);
    const [showItemModal, setShowItemModal] = useState(false);
    const [animateGroupModal, setAnimateGroupModal] = useState(false);
    const [animateItemModal, setAnimateItemModal] = useState(false);
    const [selectedMaintenanceType, setSelectedMaintenanceType] = useState("");
    const [selectedEquipmentType, setSelectedEquipmentType] = useState<string>('');
    const [selectedEquipTypeCode, setSelectedEquipTypeCode] = useState<string>('');
    const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('');
    const [repairListOptions, setRepairListOptions] = useState<Array<{ value: string; label: string }>>([]);
    const [equipmentListOptions, setEquipmentListOptions] = useState<Array<{ value: string; label: string }>>([]);
    const [lastestByDistance, setLastestByDistance] = useState<string>('-');
    const [latestServiceDate, setLatestServiceDate] = useState<string>('');
    const [editableLatestDistance, setEditableLatestDistance] = useState<string>('');
    const [editableLatestDate, setEditableLatestDate] = useState<string>('');
    const [isEditingLatest, setIsEditingLatest] = useState<boolean>(false);
    const [byDistanceValue, setByDistanceValue] = useState<number>(0);
    const [byTimePeriodDaysValue, setByTimePeriodDaysValue] = useState<number>(0);
    const [serviceLogDisplayMap, setServiceLogDisplayMap] = useState<Record<number, {
        latestServiceDate: string;
        nextAppointmentDate: string;
        nextAppointmentMileage: number | null;
    }>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingRecordId, setEditingRecordId] = useState<number | null>(null);
    const [tableData, setTableData] = useState<Array<MaintenanceRecord>>([]);
    const [keysearch, setKeysearch] = useState<string>('');
    const [totalCount, setTotalCount] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
    const router = useRouter();

    const [carListData, setCarListData] = useState<Array<{
        id: string;
        EquipID: string;
        equipType_code: string;
        Description: string;
        text: string;
        repair_list: Array<{
            running_no: number;
            repair_list_id: string;
            repair_list_name: string;
        }>;
    }>>([]);
    const [searchCarListData, setSearchCarListData] = useState<Array<{
        id: string;
        EquipID: string;
        equipType_code: string;
        Description: string;
        text: string;
    }>>([]);

    const carListOptions = React.useMemo(
        () =>
            carListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [carListData]
    );

    const searchCarListOptions = React.useMemo(
        () =>
            searchCarListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [searchCarListData]
    );

    const [equipmentListData, setEquipmentListData] = useState<Array<{
        id: string;
        code: string;
        repair_type: string;
        text: string;
        repair_list: Array<{
            running_no: number;
            repair_list_id: string;
            repair_list_name: string;
        }>;
    }>>([]);


    // Fetch datatable List
    const fetchData = React.useCallback(
        async ({
            page,
            pageSize,
            sortColumn,
            sortDirection,
        }: {
            page: number;
            pageSize: number;
            sortColumn: string | null;
            sortDirection: "desc" | "asc";
        }) => {
            setLoading(true);
            try {
                const params = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: sortColumn || 'createdDate',
                    sort: sortDirection || 'desc',
                    search: keysearch ?? '',
                    repair_list_id: selectedCategoryFilter ?? '',
                    repair_type_id: '',
                    equipType_code: selectedEquipTypeCode ?? ''
                });

                const response = await callApi<{
                    total: number;
                    perPage: string;
                    page: string;
                    data?: MaintenanceRecord[];
                }>(`${API_BASE_URL}/v1/pm-plan-vehicle/list?${params.toString()}`, 'GET');

                const records = Array.isArray(response.data) ? response.data : [];

                if (!Array.isArray(response.data)) {
                    console.warn('Unexpected PM plan vehicle response format', response);
                }

                setTableData(records);
                const recordDisplayMap = records.reduce((acc, record) => {
                    if (record?.id === undefined || record?.id === null) {
                        return acc;
                    }

                    const logEntry = record.PMServiceLog;
                    const latestServiceDisplay = logEntry?.latest_serviceDate
                        ? formatDateThai(logEntry.latest_serviceDate)
                        : (record.latest_serviceDate || '');
                    const nextAppointmentDisplay = logEntry?.next_appointmentDate
                        ? formatDateThai(logEntry.next_appointmentDate)
                        : (record.next_appointmentDate || '');
                    const nextAppointmentMileageRaw = record.next_appointment_mileage;
                    // const nextAppointmentMileageRaw = logEntry?.next_appointment_mileage ?? record.next_appointment_mileage;
                    const nextAppointmentMileageNumber = nextAppointmentMileageRaw
                        ? Number.parseInt(String(nextAppointmentMileageRaw), 10)
                        : null;

                    acc[record.id] = {
                        latestServiceDate: latestServiceDisplay,
                        nextAppointmentDate: nextAppointmentDisplay,
                        nextAppointmentMileage: nextAppointmentMileageNumber,
                    };
                    return acc;
                }, {} as Record<number, {
                    latestServiceDate: string;
                    nextAppointmentDate: string;
                    nextAppointmentMileage: number | null;
                }>);
                setServiceLogDisplayMap(recordDisplayMap);
                setTotalCount(response.total);
            } catch (error) {
                console.error('Error fetching PM plan table list:', error);
                setTableData([]);
                setServiceLogDisplayMap({});
                setTotalCount(0);
            } finally {
                setLoading(false);
            }
        },
        [keysearch, selectedCategoryFilter, selectedEquipTypeCode]
    );

    const handleResetFormSearch = () => {
        setSelectedEquipmentType('');
        setSelectedEquipTypeCode('');
        setSelectedCategoryFilter('');
        setKeysearch('');
        setEquipmentListOptions([]);
        setSearchCarListData([]);
        setRefetchTrigger((prev) => prev + 1);
    };
    const handleCarSelect = async (value: string) => {
        setSelectedEquipmentId(value);

        // Clear maintenance items when vehicle is deselected
        if (!value) {
            clearModalForm();
            return;
        }

        // Find the selected car in the last fetched data
        // ลองหาทั้ง id และ EquipID เพราะ value อาจเป็นได้ทั้ง 2 แบบ
        let selectedCar = carListData.find(car => car.EquipID === value || car.id === value);
        console.log('Value get :', value);
        console.log('Value clicked :', selectedCar);
        console.log('carListData :', carListData);

        // ถ้าไม่พบหรือไม่มี repair_list ให้ fetch ข้อมูลจาก API
        if (!selectedCar || !selectedCar.repair_list || selectedCar.repair_list.length === 0) {
            try {
                // ถ้าเจอรถใน carListData แต่ไม่มี repair_list ให้ใช้ EquipID ของรถนั้น
                // ถ้าไม่เจอเลย ให้ใช้ value ที่ส่งมา
                const searchValue = selectedCar ? selectedCar.EquipID : value;
                console.log('Searching with:', searchValue);

                const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`;
                const response = await callApi<Array<{
                    id: string;
                    EquipID: string;
                    equipType_code: string;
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
                        search: searchValue,
                        length: ''
                    },
                    {
                        'Content-Type': 'application/json'
                    }
                );

                console.log('API Response:', response);

                // หารถที่เลือกจาก response โดยใช้ทั้ง id และ EquipID
                const carWithRepairList = response.find(car => car.EquipID === searchValue || car.id === value || car.EquipID === value);
                console.log('carWithRepairList found:', carWithRepairList);

                if (carWithRepairList) {
                    selectedCar = carWithRepairList;

                    // เพิ่มรถนี้เข้า carListData ถ้ายังไม่มี
                    setCarListData((prev) => {
                        const exists = prev.some((item) => item.EquipID === value);
                        if (exists) {
                            // อัพเดทข้อมูล repair_list
                            return prev.map(item =>
                                item.EquipID === value ? carWithRepairList : item
                            );
                        }
                        return [...prev, carWithRepairList];
                    });
                }
            } catch (error) {
                console.error('Error fetching car repair list:', error);
                setRepairListOptions([]);
                return;
            }
        }

        console.log('Final selectedCar before setting options:', selectedCar);

        if (selectedCar && selectedCar.repair_list) {
            // Transform repair_list to options format
            const options = selectedCar.repair_list.map(repair => ({
                value: repair.repair_list_id,
                label: `- ${repair.repair_list_name}`
            }));
            console.log('Setting repair list options:', options);
            setRepairListOptions(options);
        } else {
            console.log('No selectedCar or repair_list, clearing options');
            setRepairListOptions([]);
        }
    };

    const handleRepairListSelect = async (value: string) => {
        setSelectedMaintenanceType(value);
        if (selectedEquipmentId && value) {
            try {
                // หา equipments_id (id) จาก EquipID
                const selectedCar = carListData.find(car => car.EquipID === selectedEquipmentId);
                const equipmentsId = selectedCar?.id || selectedEquipmentId;

                // เรียก API แบบ POST ส่ง JSON body
                const response = await callApi<{
                    success: boolean;
                    message: string;
                    data: {
                        serviceReqList_id: string | null;
                        equipments_id: string;
                        EquipID: string;
                        repair_list_id: string;
                        latest_mileage: number;
                        latest_serviceDate: string;
                        next_appointment_hours: number | null;
                        next_appointment_mileage: number;
                    } | null;
                    lastSetting: {
                        equipments_id: string;
                        EquipID: string;
                        repair_list_id: string;
                        by_distance: number;
                        by_timePeriodDays: number;
                        latest_mileage: number;
                        latest_serviceDate: string;
                        next_appointment_hours: number | null;
                        next_appointment_mileage: number;
                    } | null;
                }>(
                    `${API_BASE_URL}/v1/pm-plan-vehicle/getLastestSettingByEquipments`,
                    'POST',
                    {
                        equipments_id: equipmentsId,
                        repair_list_id: value
                    },
                    {
                        'Content-Type': 'application/json'
                    }
                );

                // ส่วนของ "data" แสดงในเปลี่ยนถ่ายครั้งล่าสุด
                const latestMileageSource = response.success
                    ? (response.data?.latest_mileage ?? response.lastSetting?.latest_mileage ?? null)
                    : null;
                const latestServiceDateSource = response.success
                    ? (response.data?.latest_serviceDate ?? response.lastSetting?.latest_serviceDate ?? '')
                    : '';

                setLastestByDistance(
                    latestMileageSource !== null && latestMileageSource !== undefined
                        ? latestMileageSource.toString()
                        : '-'
                );
                setLatestServiceDate(latestServiceDateSource || '');

                // ส่วนของ "lastSetting" กรอกลง form
                if (response.lastSetting) {
                    console.log('มีข้อมูล');
                    setByDistanceValue(Number(response.lastSetting.by_distance ?? 0));
                    setByTimePeriodDaysValue(Number(response.lastSetting.by_timePeriodDays ?? 0));
                } else {
                    console.log('ไม่มีข้อมูล');
                    // ถ้าไม่มี lastSetting ให้ล้างค่า
                    setByDistanceValue(0);
                    setByTimePeriodDaysValue(0);
                }
            } catch (error: any) {
                // Handle 404 error specifically
                if (error.response?.status === 404) {
                    // Expected case: no data found
                    setLastestByDistance('-');
                    setLatestServiceDate('');
                    setByDistanceValue(0);
                    setByTimePeriodDaysValue(0);
                } else {
                    // Log other errors
                    console.error('Error fetching latest settings:', error);
                    setLastestByDistance('-');
                    setLatestServiceDate('');
                    setByDistanceValue(0);
                    setByTimePeriodDaysValue(0);
                }
            }
        } else {
            setSelectedMaintenanceType('');
            setLastestByDistance('-');
            setLatestServiceDate('');
            setByDistanceValue(0);
            setByTimePeriodDaysValue(0);
        }
    };

    // Define table columns
    const columns: Column[] = [
        { id: 'Id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true, renderCell: (_value: string | number, _row: RowData, rowNumber?: number) => (<div>{rowNumber ?? '-'}</div>) },
        {
            id: 'xVehicleID_c', label: 'เลขทะเบียนรถ/เบอร์', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return (
                    <div>
                        <div className="text-xs text-gray-500">[{maintenanceRow.Description}]</div>
                        <div>{maintenanceRow.xVehicleID_c}</div>
                    </div>
                );
            },
        },
        { id: 'chauffeur_name', label: 'พนักงาน', align: 'left', sortable: true },
        {
            id: 'repair_list_name',
            label: 'รายการ',
            align: 'left',
            sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                const serviceLogDisplay = serviceLogDisplayMap[maintenanceRow.id as number];
                const byTimePeriodDaysNumber = Number.parseInt(
                    String(maintenanceRow.by_timePeriodDays ?? "0"),
                    10
                );
                const byDistanceNumber = Number.parseInt(
                    String(maintenanceRow.by_distance ?? "0"),
                    10
                );
                const lastestMileage = maintenanceRow.PMServiceLog?.latest_mileage !== undefined 
                    ? Number.parseInt(String(maintenanceRow.PMServiceLog.latest_mileage), 10)
                    : null;
                const latestServiceDateDisplay = serviceLogDisplay?.latestServiceDate
                    ?? (maintenanceRow.latest_serviceDate || '');
                const nextAppointmentDateDisplay = serviceLogDisplay?.nextAppointmentDate
                    ?? (maintenanceRow.next_appointmentDate || '');
                const nextAppointmentMileageNumber = serviceLogDisplay?.nextAppointmentMileage ?? null;
                return (
                    <div className="flex items-start">
                        <div>
                            <div className="font-medium">{maintenanceRow.repair_list_name}</div>
                            <div className="text-md">
                                <span className="px-2 -py-1 rounded-lg bg-blue-500 text-white me-1">{formatNumThousand(byTimePeriodDaysNumber)} วัน</span>
                                <span className="px-2 -py-1 rounded-lg bg-cyan-500 text-white me-2">{formatNumThousand(byDistanceNumber)} กม.</span>
                            </div>
                            <div className="text-xs text-blue-500 mt-2">
                                บริการล่าสุด : {latestServiceDateDisplay ? latestServiceDateDisplay : ' - '} <span className="text-emerald-600">{lastestMileage !== null ? '| ' + formatNumThousand(lastestMileage) +' กม.': ''}</span>
                            </div>
                            <div className="text-xs text-yellow-600">
                                นัดหมายครั้งถัดไป : {nextAppointmentDateDisplay ? nextAppointmentDateDisplay : ' - '}
                                <span className="text-xs text-gray-500 ">{nextAppointmentMileageNumber !== null ? ` | ${formatNumThousand(Number(nextAppointmentMileageNumber))} กม.` : ''}</span>
                            </div>
                        </div>
                    </div>
                );
            }
        },
        {
            id: 'createdDate', label: 'วันที่บันทึก', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return <div>{formatDateThai(maintenanceRow.createdDate ?? '')}</div>;
            }
        },
        { id: 'action_name', label: 'ผู้บันทึก', align: 'left', sortable: true },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            align: 'center',
            width: '120px',
            renderCell: (_value, row: RowData) => (
                <TableActions
                    id={row.id}
                    onEdit={() => handleEditRecord(row)}
                    onDelete={(id) => handleDeleteRecord(id)}
                />
            )
        }
    ];

    const fetchCarListOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`;
            const response = await callApi<Array<{
                id: string;
                EquipID: string;
                equipType_code: string;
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

    const fetchSearchCarOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`;
            const response = await callApi<Array<{
                id: string;
                EquipID: string;
                equipType_code: string;
                Description: string;
                text: string;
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

            const uniqueByEquipId = Array.from(
                new Map(response.map(item => [item.EquipID, item])).values()
            );

            setSearchCarListData(uniqueByEquipId);

            return uniqueByEquipId.map(item => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching search equipment options:', error);
            setSearchCarListData([]);
            return [];
        }
    }, []);

    const handleSearchVehicleSelect = (value: string) => {
        setKeysearch(value);
    };

    const fetchEquipmentOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipTypePM`;
            const response = await callApi<Array<{
                id: string;
                code: string;
                text: string;
                repair_type: string;
                repair_list: Array<{
                    running_no: number;
                    repair_list_id: string;
                    repair_list_name: string;
                }>;
            }>>(
                url,
                'POST',
                {
                    pmType: 1, //1 คือ ยานพาหนะ
                    search: query || '',
                    length: ''
                },
                {
                    'Content-Type': 'application/json'
                }
            );

            setEquipmentListData(response);

            return response.map(item => ({
                value: item.id,
                label: `${item.code} - ${item.text}`
            }));
        } catch (error) {
            console.error('Error fetching equipment types:', error);
            setEquipmentListData([]);
            return [];
        }
    }, []);

    const handleEquipmentSelect = (value: string) => {
        setSelectedEquipmentType(value);

        const selectedEquipment = equipmentListData.find(equipType => equipType.id === value);
        setSelectedEquipTypeCode(selectedEquipment?.code ?? '');

        if (!value) {
            setEquipmentListOptions([]);
            return;
        }

        if (selectedEquipment && selectedEquipment.repair_list) {
            // Transform repair_list to options format
            const options = selectedEquipment.repair_list.map(equip => ({
                value: equip.repair_list_id,
                label: ` - ${equip.repair_list_name}`
            }));
            setEquipmentListOptions(options);
        } else {
            setEquipmentListOptions([]);
        }
    };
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

    const openItemModal = async () => {
        clearModalForm();

        // ถ้ามีการเลือกรถในฟอร์มค้นหา ให้ auto-select ในฟอร์มเพิ่ม/แก้ไข
        if (keysearch) {
            setSelectedEquipmentId(keysearch);

            // ค้นหารถที่เลือกจาก searchCarListData หรือ carListData
            let selectedCar = searchCarListData.find(car => car.EquipID === keysearch);

            // ถ้าไม่เจอใน searchCarListData ให้ลองหาใน carListData
            if (!selectedCar) {
                const carInList = carListData.find(car => car.EquipID === keysearch);
                if (carInList) {
                    selectedCar = {
                        id: carInList.id,
                        EquipID: carInList.EquipID,
                        equipType_code: carInList.equipType_code,
                        Description: carInList.Description,
                        text: carInList.text
                    };
                }
            }

            if (selectedCar) {
                // ถ้าเจอรถ ให้ fetch repair list options
                try {
                    const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`;
                    const response = await callApi<Array<{
                        id: string;
                        EquipID: string;
                        equipType_code: string;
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
                            search: selectedCar.EquipID || '',
                            length: ''
                        },
                        {
                            'Content-Type': 'application/json'
                        }
                    );

                    // หา repair list ของรถคันนี้
                    const carWithRepairList = response.find(car => car.EquipID === keysearch);

                    if (carWithRepairList && carWithRepairList.repair_list) {
                        const options = carWithRepairList.repair_list.map(repair => ({
                            value: repair.repair_list_id,
                            label: `- ${repair.repair_list_name}`
                        }));
                        setRepairListOptions(options);

                        // เพิ่มรถนี้เข้า carListData ถ้ายังไม่มี
                        setCarListData((prev) => {
                            const exists = prev.some((item) => item.EquipID === keysearch);
                            if (exists) return prev;
                            return [...prev, carWithRepairList];
                        });
                    }
                } catch (error) {
                    console.error('Error fetching car repair list:', error);
                }
            }
        }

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
        setSelectedEquipmentId('');
        setSelectedMaintenanceType('');
        setLastestByDistance('-');
        setLatestServiceDate('');
        setRepairListOptions([]);
        setByDistanceValue(0);
        setByTimePeriodDaysValue(0);
        setIsEditMode(false);
        setEditingRecordId(null);
        setEditableLatestDistance('');
        setEditableLatestDate('');
        setIsEditingLatest(false);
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

    const handleEditRecord = async (row: RowData) => {
        const parsedRow = row as MaintenanceRecord & RowData;
        const recordId = parsedRow.id;

        if (!recordId) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่พบข้อมูลสำหรับการแก้ไข',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        //  clearModalForm();
        setIsEditMode(true);
        setEditingRecordId(Number(recordId));

        try {
            const detailUrl = `${API_BASE_URL}/v1/pm-plan-vehicle/view/${recordId}`.replace(/([^:]\/)\/+/g, '$1');
            const detail = await callApi<PmPlanVehicleDetail>(detailUrl, 'GET');
            //console.log('edit detail data ::', detail);
            setSelectedEquipmentId(detail.EquipID || '');
            setSelectedMaintenanceType(detail.repair_list_id || '');
            setByDistanceValue(Number(detail.by_distance ?? 0));
            setByTimePeriodDaysValue(Number(detail.by_timePeriodDays ?? 0));
            setLastestByDistance(
                detail.latest_mileage !== undefined && detail.latest_mileage !== null
                    ? detail.latest_mileage.toString()
                    : '-'
            );
            setLatestServiceDate(detail.latest_serviceDate || '');

            // console.log('check:: ', detail.equipments_id + "||" + detail.repair_list_id);

            if (detail.EquipID) {
                setCarListData((prev) => {
                    const exists = prev.some((item) => item.EquipID === detail.EquipID);
                    if (exists) {
                        return prev;
                    }
                    return [
                        ...prev,
                        {
                            id: detail.equipments_id,
                            EquipID: detail.EquipID || '',
                            equipType_code: detail.equipType_code || '',
                            Description: parsedRow.Description || '',
                            text: parsedRow.xVehicleID_c || '',
                            repair_list: []
                        }
                    ];
                });
            }

            if (detail.repair_list_id) {
                const repairLabel = parsedRow.repair_list_name
                    ? `- ${parsedRow.repair_list_name}`
                    : parsedRow.repair_list_id || '';
                setRepairListOptions([
                    {
                        value: detail.repair_list_id,
                        label: repairLabel
                    }
                ]);
            }

            setShowItemModal(true);
        } catch (error) {
            console.error('Error fetching PM plan vehicle detail:', error);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่สามารถโหลดข้อมูลสำหรับการแก้ไขได้',
                confirmButtonText: 'ตกลง'
            });
            clearModalForm();
        }
    };

    const handleDeleteRecord = async (recordId?: string | number) => {
        if (!recordId) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่พบข้อมูลสำหรับการลบ',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        const result = await Swal.fire({
            title: 'ยืนยันการลบข้อมูล?',
            text: 'การลบข้อมูลจะไม่สามารถกู้คืนได้',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'ยืนยัน',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6'
        });

        if (!result.isConfirmed) {
            return;
        }

        const cleanedUrl = `${API_BASE_URL}/v1/pm-plan-vehicle/delete/${recordId}`.replace(/([^:]\/)\/+/g, '$1');

        try {
            const response = await callApi<string>(
                cleanedUrl,
                'POST',
                {},
                {
                    'Content-Type': 'application/json'
                }
            );

            if (isEditMode && Number(recordId) === editingRecordId) {
                clearModalForm();
            }

            setRefetchTrigger((prev) => prev + 1);

            Swal.fire({
                icon: 'success',
                title: 'ลบสำเร็จ',
                text: response || 'ลบข้อมูลเรียบร้อยแล้ว',
                confirmButtonText: 'ตกลง'
            });
        } catch (error: unknown) {
            console.error('Error deleting data:', error);
            let errorMessage = 'เกิดข้อผิดพลาดในการลบข้อมูล';

            if (typeof error === 'object' && error !== null) {
                const maybeAxiosError = error as {
                    response?: { data?: { message?: string } };
                    message?: string;
                };

                errorMessage = maybeAxiosError.response?.data?.message
                    ?? maybeAxiosError.message
                    ?? errorMessage;
            }

            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: errorMessage,
                confirmButtonText: 'ตกลง'
            });
        }
    };

    const handleSave = async () => {
        if (!byDistanceValue || !byTimePeriodDaysValue) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณากรอกข้อมูลระยะทางและระยะเวลาให้ครบถ้วน',
                confirmButtonText: 'ตกลง'
            });
            return;
        }
        if (!isEditMode && (!selectedEquipmentId || !selectedMaintenanceType)) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณาเลือกทะเบียนรถและรายการซ่อมบำรุง',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        // Apply edited latest values if in editing mode
        if (isEditingLatest && editableLatestDistance) {
            setLastestByDistance(editableLatestDistance);
        }
        if (isEditingLatest && editableLatestDate) {
            // Convert dd/mm/yyyy to yyyy-mm-dd for API
            const parts = editableLatestDate.split('/');
            if (parts.length === 3) {
                const [day, month, year] = parts;
                const convertedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                setLatestServiceDate(convertedDate);
            }
        }

        setIsSaving(true); // Disable button
        try {
            if (isEditMode) {
                if (!editingRecordId) {
                    throw new Error('Missing editing record ID');
                }

                const latestMileage = (isEditingLatest && editableLatestDistance) 
                    ? parseInt(editableLatestDistance) 
                    : (lastestByDistance !== '-' ? parseInt(lastestByDistance) : null);
                
                let latestDate = latestServiceDate || null;
                if (isEditingLatest && editableLatestDate) {
                    const parts = editableLatestDate.split('/');
                    if (parts.length === 3) {
                        const [day, month, year] = parts;
                        latestDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                    }
                }

                const updatePayload = {
                    by_distance: byDistanceValue || 0,
                    by_timePeriodDays: byTimePeriodDaysValue || 0,
                    latest_mileage: latestMileage,
                    latest_serviceDate: latestDate,
                    next_appointment_mileage: latestMileage ? latestMileage + byDistanceValue : null,
                    next_appointmentDate: latestDate ? (() => {
                        const date = new Date(latestDate);
                        date.setDate(date.getDate() + byTimePeriodDaysValue);
                        return date.toISOString().split('T')[0];
                    })() : null
                };

                const updateUrl = `${API_BASE_URL}/v1/pm-plan-vehicle/update/${editingRecordId}`;
                const response = await callApi<string>(
                    updateUrl,
                    'POST',
                    updatePayload,
                    {
                        'Content-Type': 'application/json'
                    }
                );

                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ',
                    text: response || 'Update successfully',
                    confirmButtonText: 'ตกลง'
                });
            } else {
                const selectedVehicle = carListData.find((vehicle) => vehicle.EquipID === selectedEquipmentId);
                const latestMileage = (isEditingLatest && editableLatestDistance) 
                    ? parseInt(editableLatestDistance) 
                    : (lastestByDistance !== '-' ? parseInt(lastestByDistance) : null);
                
                let latestDate = latestServiceDate || null;
                if (isEditingLatest && editableLatestDate) {
                    const parts = editableLatestDate.split('/');
                    if (parts.length === 3) {
                        const [day, month, year] = parts;
                        latestDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                    }
                }

                const payload = {
                    equipments_id: selectedVehicle?.id || '',
                    EquipID: selectedEquipmentId,
                    repair_list_id: selectedMaintenanceType,
                    by_distance: byDistanceValue || 0,
                    by_timePeriodDays: byTimePeriodDaysValue || 0,
                    latest_mileage: latestMileage,
                    latest_serviceDate: latestDate,
                    next_appointment_mileage: latestMileage ? latestMileage + byDistanceValue : null,
                    next_appointmentDate: latestDate ? (() => {
                        const date = new Date(latestDate);
                        date.setDate(date.getDate() + byTimePeriodDaysValue);
                        return date.toISOString().split('T')[0];
                    })() : null
                };

                await callApi(
                    `${API_BASE_URL}/v1/pm-plan-vehicle/insert`,
                    'POST',
                    payload,
                    {
                        'Content-Type': 'application/json'
                    }
                );

                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ',
                    text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
                    confirmButtonText: 'ตกลง'
                });
            }

            clearModalForm();
            setRefetchTrigger((prev) => prev + 1);
            closeModals();
        } catch (error) {
            console.error('Error saving data:', error);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                confirmButtonText: 'ตกลง'
            });
        } finally {
            setIsSaving(false); // Re-enable button
        }
    };

    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="สร้างแผน PM"
                    pageName={[
                        "วางแผนการบำรุงรักษา",
                        "สร้างแผน PM",
                        "ตั้งค่าตามระยะการใช้งาน"
                    ]}
                    paths={[
                        '',
                        '/pm-plan/checksheet-plan/',
                        '',
                    ]}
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
                    <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                            {/* ประเภทอุปกรณ์ */}
                            <div className="md:col-span-3">
                                <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                                <Select2
                                    value={selectedEquipmentType}
                                    onChange={handleEquipmentSelect}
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
                                    value={selectedCategoryFilter}
                                    onChange={(value) => setSelectedCategoryFilter(value)}
                                    options={equipmentListOptions}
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
                                    value={keysearch}
                                    onChange={handleSearchVehicleSelect}
                                    options={searchCarListOptions}
                                    fetchOptions={fetchSearchCarOptions}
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
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth={1.5}
                                        stroke="currentColor"
                                        className="w-5 h-5"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                                        />
                                    </svg>

                                    ค้นหา
                                </Button>
                            </div>
                            <div className="md:col-span-1 flex items-end pb-1">
                                <Button
                                    size="sm"
                                    className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1 w-full h-[40px]"
                                    onClick={handleResetFormSearch}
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

                    <div className="mt-6">
                        {/* ตารางรายการ */}
                        <div className="card">
                            <div className="card-body text-sm">
                                <h5 className="flex justify-between card-title text-base mb-2 items-end">
                                    <span className="flex-1">รายการตั้งค่าการแจ้งเตือนล่าสุด</span>
                                    <button
                                        type="button"
                                        onClick={() => history.back()}
                                        className="flex items-center gap-2 px-4 py-5 mr-4 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            strokeWidth={1.5}
                                            stroke="currentColor"
                                            className="w-5 h-5"
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                        </svg>
                                        ย้อนกลับ
                                    </button>
                                    <button
                                        onClick={openItemModal}
                                        className="inline-flex items-center justify-between px-5 py-2 mr-4 text-gray-500 bg-gray-200 border border-gray-300 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                    >
                                        <div className="block">
                                            <div className="text-[11px] text-gray-400 whitespace-nowrap">คลิกเพื่อเลือก</div>
                                            <div className="text-base whitespace-nowrap">รถที่ต้องการทำรายการ</div>
                                        </div>
                                        <Image src="/images/vehicles.svg" alt="car tool" width={64} height={64} className="ms-3" />
                                    </button>
                                </h5>
                                <DataTable
                                    key={refetchTrigger}
                                    columns={columns}
                                    data={tableData}
                                    hasPagination={true}
                                    onFetchData={fetchData}
                                    totalCount={totalCount}
                                    isLoading={loading}
                                    id="maintenance-records-table"
                                    emptyMessage="ไม่พบรายการซ่อมบำรุง"
                                    pageSizeOptions={[10, 25, 50, 100]}
                                    defaultSortColumn="id"
                                    defaultSortDirection="desc"
                                    stateSave={true}
                                    stateDuration={0}
                                />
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
                        onClick={(e) => e.stopPropagation()}
                    >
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
                                        value={selectedEquipmentId}
                                        onChange={handleCarSelect}
                                        options={carListOptions}
                                        fetchOptions={fetchCarListOptions}
                                        isSearchable={true}
                                        placeholder="เลือกทะเบียนรถ"
                                        required={false}
                                        className="!h-11"
                                        disabled={isEditMode}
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
                                            disabled={isEditMode}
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
                                                    value={formatNumThousand(byDistanceValue)}
                                                    onChange={(e) => setByDistanceValue(removeComma(e.target.value))}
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
                                                    value={formatNumThousand(byTimePeriodDaysValue)}
                                                    onChange={(e) => setByTimePeriodDaysValue(removeComma(e.target.value))}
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
                                    <div className="block text-sm font-medium text-white px-3 py-1 dark:text-gray-300 mb-1 bg-amber-900 flex justify-between items-center">
                                        <span>เปลี่ยนถ่ายครั้งล่าสุด:</span>
                                        {isAdmin && !isEditingLatest && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setIsEditingLatest(true);
                                                    setEditableLatestDistance(lastestByDistance === '-' ? '' : lastestByDistance);
                                                    const dateValue = latestServiceDate ? (() => {
                                                        const d = new Date(latestServiceDate);
                                                        const day = String(d.getDate()).padStart(2, '0');
                                                        const month = String(d.getMonth() + 1).padStart(2, '0');
                                                        const year = d.getFullYear();
                                                        return `${day}/${month}/${year}`;
                                                    })() : '';
                                                    setEditableLatestDate(dateValue);
                                                }}
                                                className="text-xs px-2 py-1 bg-white text-amber-900 rounded hover:bg-gray-100 transition"
                                            >
                                                แก้ไข
                                            </button>
                                        )}
                                        {isAdmin && isEditingLatest && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setIsEditingLatest(false);
                                                    setEditableLatestDistance('');
                                                    setEditableLatestDate('');
                                                }}
                                                className="text-xs px-2 py-1 bg-gray-600 text-white rounded hover:bg-gray-700 transition"
                                            >
                                                ยกเลิก
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex items-center w-full justify-center">
                                            <div className="text-gray-700 dark:text-gray-300 text-sm p-2 rounded-sm dark:bg-gray-800 flex w-full">
                                                {isAdmin && isEditingLatest ? (
                                                    <div className="flex items-center w-full">
                                                        <span className="text-sm font-medium mr-2">ระยะเวลา/กม.</span>
                                                        <input
                                                            type="text"
                                                            value={editableLatestDistance ? formatNumThousand(parseInt(editableLatestDistance)) : '0'}
                                                            onChange={(e) => setEditableLatestDistance(String(removeComma(e.target.value)))}
                                                            onKeyDown={handleNumericInput}
                                                            className="flex-1 px-2 py-1 text-emerald-600 text-2xl w-[200px] border rounded focus:outline-none focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600"
                                                            placeholder="0"
                                                        />
                                                        <Image src="/images/miles_icon.svg" alt="miles" width={32} height={32} className="ml-2" />
                                                    </div>
                                                ) : (
                                                    <span className="items-center text-sm font-medium flex">
                                                        ระยะเวลา/กม.
                                                        <span className="ml-2 text-emerald-600 text-2xl">{formatNumThousand(parseInt(lastestByDistance) || 0)}</span>
                                                        <Image src="/images/miles_icon.svg" alt="miles" width={32} height={32} className="ml-2" />
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center w-full justify-center">
                                            <div className="text-gray-700 dark:text-gray-300 text-sm p-2 rounded-sm dark:bg-gray-800 flex w-full">
                                                {isAdmin && isEditingLatest ? (
                                                    <div className="flex items-center w-full">
                                                        <span className="text-sm font-medium mr-2">วันที่ :</span>
                                                        <input
                                                            type="text"
                                                            value={editableLatestDate}
                                                            onChange={(e) => {
                                                                const value = e.target.value;
                                                                // Allow only numbers and /
                                                                if (/^[0-9/]*$/.test(value)) {
                                                                    // Auto-format as dd/mm/yyyy
                                                                    let formatted = value.replace(/\//g, '');
                                                                    if (formatted.length >= 2) {
                                                                        formatted = formatted.slice(0, 2) + '/' + formatted.slice(2);
                                                                    }
                                                                    if (formatted.length >= 5) {
                                                                        formatted = formatted.slice(0, 5) + '/' + formatted.slice(5, 9);
                                                                    }
                                                                    setEditableLatestDate(formatted);
                                                                }
                                                            }}
                                                            placeholder="dd/mm/yyyy"
                                                            maxLength={10}
                                                            className="flex-1 px-2 py-1 text-emerald-600 text-xl w-[200px] border rounded focus:outline-none focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600"
                                                        />
                                                        <Image src="/images/calendar_icon.svg" alt="calendar" width={32} height={32} className="ml-2" />
                                                    </div>
                                                ) : (
                                                    <span className="items-center text-sm font-medium flex">
                                                        วันที่ :
                                                        <span className="ml-2 text-emerald-600 text-2xl">{(latestServiceDate !== null) ? formatDateThai(latestServiceDate) : '-'}</span>
                                                        <Image src="/images/calendar_icon.svg" alt="calendar" width={32} height={32} className="ml-2" />
                                                    </span>
                                                )}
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