'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import Select, { MultiValue } from 'react-select';
import { useRouter } from 'next/navigation';
import SelectComponent from "@/components/form/Select";
import Label from "@/components/form/Label";
import { formatNumThousand, removeComma } from "@/utils/numberUtils";
import PMPlanCard from '@/components/pmplan/PMPlanCard';
import Select2 from "@/components/ui/select/Select2Api";
import callApi, { API_BASE_URL } from "@/services/api";
import { formatDateTimeThai } from '@/utils/dateTimeFormatUtils';
import Swal from 'sweetalert2';
import DatePickerCalendar from '@/components/calendar/DatePickerCalendar';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

dayjs.extend(buddhistEra);
dayjs.locale('th');

// Define data interface for the vehicle maintenance records
interface MaintenanceRecord {
    id: number;
    xVehicleID_c: string;
    EquipID: string;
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
    next_appointment_hours?: string;
    PMServiceLog?: {
        latest_mileage: number | string;
        latest_working_hours: number | string;
        latest_serviceDate: string;
        next_appointmentDate: string;
        next_appointment_mileage: number | string;
        next_appointment_hours: number | string;
    };
}
interface PmPlanMachineDetail {
    equipType_code: string;
    id: number;
    equipments_id: string;
    EquipID: string;
    repair_list_id: string;
    by_distance: number | string;
    by_timePeriodHours: number | string;
    by_timePeriodDays: number;
    latest_mileage?: number;
    latest_working_hours?: number;
    latest_serviceDate?: string;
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


interface EquipmentTypeSelectProps {
    value?: string[];
    onChange?: (selectedIds: string[], selectedCodes: string[]) => void;
    disabled?: boolean;
}

function EquipmentTypeSelect({ value = [], onChange, disabled = false }: EquipmentTypeSelectProps) {
    const [options, setOptions] = useState<Array<{ value: string; label: string; code: string }>>([]);

    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await callApi<Array<{ id: string; name: string; code: string }>>(
                    `${API_BASE_URL}/v1/select/equipment-type`,
                    'POST',
                    {}
                );

                const formattedOptions = response.map(item => ({
                    value: item.id,
                    label: item.name,
                    code: item.code
                }));

                setOptions(formattedOptions);
            } catch (error) {
                console.error('Error loading equipment type data:', error);
            }
        };

        loadData();
    }, []);

    const selectedOptions = options.filter(opt => value.includes(opt.value));

    const handleChange = (newValue: MultiValue<{ value: string; label: string; code: string }>) => {
        const selected = newValue || [];
        const selectedIds = selected.map((item) => item.value);
        const selectedCodes = selected.map((item) => item.code);
        onChange?.(selectedIds, selectedCodes);
    };

    return (
        <Select
            isMulti={true}
            options={options}
            value={selectedOptions}
            onChange={handleChange}
            classNamePrefix="select"
            placeholder="เลือกประเภทอุปกรณ์"
            noOptionsMessage={() => "ไม่พบข้อมูลประเภทอุปกรณ์"}
            className="basic-multi-select text-sm"
            isDisabled={disabled}
        />
    );
}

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

    const [activeTab, setActiveTab] = useState<'item' | 'group'>('item');
    const [showGroupModal, setShowGroupModal] = useState(false);
    const [showItemModal, setShowItemModal] = useState(false);
    const [animateGroupModal, setAnimateGroupModal] = useState(false);
    const [animateItemModal, setAnimateItemModal] = useState(false);
    const [selectedMaintenanceType, setSelectedMaintenanceType] = useState("");
    const [selectedEquipmentType, setSelectedEquipmentType] = useState<string>('');
    const [selectedEquipTypeCode, setSelectedEquipTypeCode] = useState<string>('');
    const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('');
    const [isEditMode, setIsEditMode] = useState(false);
    const [lastestByDistance, setLastestByDistance] = useState<string>('-');
    const [latestServiceDate, setLatestServiceDate] = useState<string>('');
    const [editableLatestDistance, setEditableLatestDistance] = useState<string>('');
    const [editableLatestDate, setEditableLatestDate] = useState<string>('');
    const [isEditingLatest, setIsEditingLatest] = useState<boolean>(false);
    const [byDistanceValue, setByDistanceValue] = useState<number>(0);
    const [byTimePeriodDaysValue, setByTimePeriodDaysValue] = useState<number>(0);

    // Group modal separate states
    const [groupSelectedMaintenanceType, setGroupSelectedMaintenanceType] = useState("");
    const [groupByDistanceValue, setGroupByDistanceValue] = useState<number>(0);
    const [groupByTimePeriodDaysValue, setGroupByTimePeriodDaysValue] = useState<number>(0);
    const [isSavingGroup, setIsSavingGroup] = useState(false);
    const [serviceLogDisplayMap, setServiceLogDisplayMap] = useState<Record<number, {
        next_appointment_hours: null;
        latestServiceDate: string;
        nextAppointmentDate: string;
        nextAppointmentMileage: number | null;
        nextAppointmentHours: number | null;
    }>>({});
    const [repairListOptions, setRepairListOptions] = useState<Array<{ value: string; label: string }>>([]);
    const [equipmentListOptions, setEquipmentListOptions] = useState<Array<{ value: string; label: string }>>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [editingRecordId, setEditingRecordId] = useState<number | null>(null);
    const [tableData, setTableData] = useState<Array<MaintenanceRecord>>([]);
    const [keysearch, setKeysearch] = useState<string>('');
    const [totalCount, setTotalCount] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
    const router = useRouter();

    /* การตั้งค่าแบบกลุ่ม */
    const [selectedEquipmentTypeGroup, setSelectedEquipmentTypeGroup] = useState<string>('');
    const [selectedEquipTypeCodeGroup, setSelectedEquipTypeCodeGroup] = useState<string>('');
    const [selectedCategoryFilterGroup, setSelectedCategoryFilterGroup] = useState<string>('');
    const [keysearchGroup, setKeysearchGroup] = useState<string>('');
    const [equipmentListOptionsGroup, setEquipmentListOptionsGroup] = useState<Array<{ value: string; label: string }>>([]);
    const [searchmachineListDataGroup, setSearchmachineListDataGroup] = useState<Array<{ id: string; EquipID: string; equipType_code: string; Description: string; text: string }>>([]);
    const [refetchTriggerGroup, setRefetchTriggerGroup] = useState<number>(0);
    const [tableDataGroup, setTableDataGroup] = useState<Array<MaintenanceRecord>>([]);
    const [totalCountGroup, setTotalCountGroup] = useState<number>(0);
    const [loadingGroup, setLoadingGroup] = useState(false);

    const [machineListData, setMachineListData] = useState<Array<{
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
    const [searchmachineListData, setSearchmachineListData] = useState<Array<{
        id: string;
        EquipID: string;
        equipType_code: string;
        Description: string;
        text: string;
    }>>([]);

    const machineListOptions = React.useMemo(
        () =>
            machineListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [machineListData]
    );

    const searchMachineListOptions = React.useMemo(
        () =>
            searchmachineListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [searchmachineListData]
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
                    equipType_code: selectedEquipTypeCode ?? '',
                    is_flagtype: '2'
                });

                const response = await callApi<{
                    total: number;
                    perPage: string;
                    page: string;
                    data?: MaintenanceRecord[];
                }>(`${API_BASE_URL}/v1/pm-plan-machine/list?${params.toString()}`, 'GET');

                const records = Array.isArray(response.data) ? response.data : [];
                console.log('fetchData Init ->', records);
                if (!Array.isArray(response.data)) {
                    console.warn('Unexpected PM plan machine response format', response);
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
                    const nextAppointmentMileageRaw = logEntry?.next_appointment_mileage ?? record.next_appointment_mileage;
                    const nextAppointmentMileageNumber = nextAppointmentMileageRaw
                        ? Number.parseInt(String(nextAppointmentMileageRaw), 10)
                        : null;
                    const nextAppointmentHoursRaw = logEntry?.next_appointment_hours ?? record.next_appointment_hours;
                    const nextAppointmentHoursNumber = nextAppointmentHoursRaw
                        ? Number.parseInt(String(nextAppointmentHoursRaw), 10)
                        : null;

                    acc[record.id] = {
                        latestServiceDate: latestServiceDisplay,
                        nextAppointmentDate: nextAppointmentDisplay,
                        nextAppointmentMileage: nextAppointmentMileageNumber,
                        nextAppointmentHours: nextAppointmentHoursNumber,
                    };
                    return acc;
                }, {} as Record<number, {
                    latestServiceDate: string;
                    nextAppointmentDate: string;
                    nextAppointmentMileage: number | null;
                    nextAppointmentHours: number | null;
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

    // Fetch datatable List for Group tab
    const fetchDataGroup = React.useCallback(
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
            setLoadingGroup(true);
            try {
                const params = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: sortColumn || 'createdDate',
                    sort: sortDirection || 'desc',
                    search: keysearchGroup ?? '',
                    repair_list_id: selectedCategoryFilterGroup ?? '',
                    repair_type_id: '',
                    equipType_code: selectedEquipTypeCodeGroup ?? '',
                    is_flagtype: '2'
                });

                const response = await callApi<{
                    total: number;
                    perPage: string;
                    page: string;
                    data?: MaintenanceRecord[];
                }>(`${API_BASE_URL}v1/pm-plan-machine-group/list?${params.toString()}`, 'GET');

                const records = Array.isArray(response.data) ? response.data : [];
                console.log('fetchDataGroup Init ->', records);
                if (!Array.isArray(response.data)) {
                    console.warn('Unexpected PM plan machine response format', response);
                }

                setTableDataGroup(records);
                setTotalCountGroup(response.total);
            } catch (error) {
                console.error('Error fetching PM plan table list for group:', error);
                setTableDataGroup([]);
                setTotalCountGroup(0);
            } finally {
                setLoadingGroup(false);
            }
        },
        [keysearchGroup, selectedCategoryFilterGroup, selectedEquipTypeCodeGroup]
    );

    const handleSearchMachineSelect = (value: string) => {
        setKeysearch(value);
    };
    const handleResetFormSearch = () => {
        setSelectedEquipmentType('');
        setSelectedEquipTypeCode('');
        setSelectedCategoryFilter('');
        setKeysearch('');
        setEquipmentListOptions([]);
        setSearchmachineListData([]);
        setRefetchTrigger((prev) => prev + 1);
    };
    const handleResetFormSearchGroup = () => {
        setSelectedEquipmentTypeGroup('');
        setSelectedEquipTypeCodeGroup('');
        setSelectedCategoryFilterGroup('');
        setKeysearchGroup('');
        setEquipmentListOptionsGroup([]);
        setSearchmachineListDataGroup([]);
        setRefetchTriggerGroup((prev) => prev + 1);
    };
    // Define table columns
    const columns: Column[] = [
        { id: 'Id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true, renderCell: (_value: string | number, _row: RowData, rowNumber?: number) => (<div>{rowNumber ?? '-'}</div>) },
        {
            id: 'xVehicleID_c', label: 'ประเภทอุปกรณ์', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return (
                    <div>
                        <div className="text-xs text-cyan-500">{maintenanceRow.EquipID}</div>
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
            nowrap: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                const serviceLogDisplay = serviceLogDisplayMap[maintenanceRow.id as number];
                const byTimePeriodDaysNumber = Number.parseInt(
                    String(maintenanceRow.by_timePeriodDays ?? "0"),
                    10
                );
                const byDistanceNumber = Number.parseInt(
                    String(maintenanceRow.by_timePeriodHours ?? "0"),
                    10
                );
                 const lastestMileage = maintenanceRow.PMServiceLog?.latest_working_hours !== undefined 
                    ? Number.parseInt(String(maintenanceRow.PMServiceLog.latest_working_hours), 10)
                    : (maintenanceRow.latest_working_hours ?? null);
                const latestServiceDateDisplay = serviceLogDisplay?.latestServiceDate
                    ?? (maintenanceRow.latest_serviceDate || '');
                const nextAppointmentDateDisplay = serviceLogDisplay?.nextAppointmentDate
                    ?? (maintenanceRow.next_appointmentDate || '');
                const nextAppointmentMileageNumber = serviceLogDisplay?. nextAppointmentHours ?? null;
                return (
                    <div className="flex items-start">
                        <div>
                            <div className="font-medium">{maintenanceRow.repair_list_name}</div>
                            <div className="text-md">
                                <span className="px-2 -py-1 rounded-lg bg-blue-500 text-white me-1">{formatNumThousand(byTimePeriodDaysNumber)} วัน</span>
                                <span className="px-2 -py-1 rounded-lg bg-cyan-500 text-white me-2">{formatNumThousand(byDistanceNumber)} ชม.</span>
                            </div>
                            <div className="text-xs text-blue-500 mt-2">
                                บริการล่าสุด : {latestServiceDateDisplay ? latestServiceDateDisplay.substring(0,10) : ' - '} <span className="text-emerald-600">{lastestMileage !== null ? '| ' + formatNumThousand(lastestMileage) +' ชม.': ''}</span>
                            </div>
                            <div className="text-xs text-yellow-600">
                                นัดหมายครั้งถัดไป : {nextAppointmentDateDisplay ? nextAppointmentDateDisplay.substring(0,10) : ' - '}
                                <span className="text-xs text-gray-500 ">{nextAppointmentMileageNumber !== null ? ` | ${formatNumThousand(nextAppointmentMileageNumber)} ชม.` : ''}</span>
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
                return <div>{formatDateTimeThai(maintenanceRow.createdDate ?? '')}</div>;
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
    const columnsGroup: Column[] = [
        { id: 'Id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true, renderCell: (_value: string | number, _row: RowData, rowNumber?: number) => (<div>{rowNumber ?? '-'}</div>) },
        {
            id: 'xVehicleID_c', label: 'ประเภทอุปกรณ์', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return (
                    <div>
                        <div className="text-xs text-gray-500">[{maintenanceRow.equipType_code}]</div>
                        <div>{maintenanceRow.equipType_name}</div>
                    </div>
                );
            },
        },
        {
            id: 'repair_list_name',
            label: 'รายการ',
            align: 'left',
            sortable: true,
            nowrap: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                const serviceLogDisplay = serviceLogDisplayMap[maintenanceRow.id as number];
                const byTimePeriodDaysNumber = Number.parseInt(
                    String(maintenanceRow.by_timePeriodDays ?? "0"),
                    10
                );
                const byDistanceNumber = Number.parseInt(
                    String(maintenanceRow.by_timePeriodHours ?? "0"),
                    10
                );
                const latestServiceDateDisplay = serviceLogDisplay?.latestServiceDate
                    ?? (maintenanceRow.latest_serviceDate || '');
                const nextAppointmentDateDisplay = serviceLogDisplay?.nextAppointmentDate
                    ?? (maintenanceRow.next_appointmentDate || '');
                const nextAppointmentHoursNumber = serviceLogDisplay?.nextAppointmentHours ?? (maintenanceRow.next_appointment_hours || '');
                return (
                    <div className="flex items-start">
                        <div>
                            <div className="font-medium">{maintenanceRow.repair_list_name}</div>
                            <div className="text-md">
                                <span className="px-2 -py-1 rounded-lg bg-blue-500 text-white me-1">{formatNumThousand(byTimePeriodDaysNumber)} วัน</span>
                                <span className="px-2 -py-1 rounded-lg bg-cyan-500 text-white me-2">{formatNumThousand(byDistanceNumber)} ชม.</span>
                            </div>
                            <div className="text-xs text-blue-500 mt-2">
                                บริการล่าสุด : {latestServiceDateDisplay ? latestServiceDateDisplay : ' - '} 
                            </div>
                            <div className="text-xs text-yellow-600">
                                นัดหมายครั้งถัดไป : {nextAppointmentDateDisplay ? nextAppointmentDateDisplay.substring(0,10) : ' - '}
                                <span className="text-xs text-gray-500 ">{nextAppointmentHoursNumber !== null ? ` | ${formatNumThousand(Number(nextAppointmentHoursNumber))} ชม.` : ''}</span>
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
                return <div>{formatDateTimeThai(maintenanceRow.createdDate ?? '')}</div>;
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
                    onEdit={() => handleEditRecordGroup(row)}
                    onDelete={(id) => handleDeleteRecordGroup(id)}
                />
            )
        }
    ];

    /* Form Search */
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
                    pmType: 2, //2 คือ เครื่องจักร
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
    const handleEquipmentSelectGroup = (value: string) => {
        setSelectedEquipmentTypeGroup(value);

        const selectedEquipment = equipmentListData.find(equipType => equipType.id === value);
        setSelectedEquipTypeCodeGroup(selectedEquipment?.code ?? '');

        if (!value) {
            setEquipmentListOptionsGroup([]);
            return;
        }

        if (selectedEquipment && selectedEquipment.repair_list) {
            // Transform repair_list to options format
            const options = selectedEquipment.repair_list.map(equip => ({
                value: equip.repair_list_id,
                label: ` - ${equip.repair_list_name}`
            }));
            setEquipmentListOptionsGroup(options);
        } else {
            setEquipmentListOptionsGroup([]);
        }
    };
    /* Form Search */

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
        // Clear form for new record
        setIsEditMode(false);
        setEditingRecordId(null);
        setGroupSelectedMaintenanceType('');
        setGroupByDistanceValue(0);
        setGroupByTimePeriodDaysValue(0);
        setShowGroupModal(true);
    };

    const openItemModal = async () => {
        clearModalForm();

        // ถ้ามีการเลือกรถในฟอร์มค้นหา ให้ auto-select ในฟอร์มเพิ่ม/แก้ไข
        if (keysearch) {

            // ค้นหารถที่เลือกจาก searchCarListData หรือ carListData
            let selectedMachine = machineListData.find(machine => machine.EquipID === keysearch);

            // ถ้าไม่เจอใน searchCarListData ให้ลองหาใน carListData
            if (!selectedMachine) {
                const machineInList = machineListData.find(machine => machine.EquipID === keysearch);
                if (machineInList) {
                    selectedMachine = {
                        id: machineInList.id,
                        EquipID: machineInList.EquipID,
                        equipType_code: machineInList.equipType_code,
                        Description: machineInList.Description,
                        text: machineInList.text,
                        repair_list: machineInList.repair_list ?? []
                    };
                } else {
                    const machineInSearchList = searchmachineListData.find(machine => machine.EquipID === keysearch);
                    if (machineInSearchList) {
                        selectedMachine = {
                            id: machineInSearchList.id,
                            EquipID: machineInSearchList.EquipID,
                            equipType_code: machineInSearchList.equipType_code,
                            Description: machineInSearchList.Description,
                            text: machineInSearchList.text,
                            repair_list: []
                        };
                    }
                }
            }

            if (selectedMachine) {
                // เซ็ต selectedEquipmentId เป็น id ของอุปกรณ์ที่เลือก
                setSelectedEquipmentId(selectedMachine.id);

                // ถ้าเจอรถ ให้ fetch repair list options
                try {
                    const url = `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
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
                            search: selectedMachine.EquipID || '',
                            length: ''
                        },
                        {
                            'Content-Type': 'application/json'
                        }
                    );

                    // หา repair list ของรถคันนี้
                    const machineWithRepairList = response.find(machine => machine.EquipID === keysearch);

                    if (machineWithRepairList && machineWithRepairList.repair_list) {
                        const options = machineWithRepairList.repair_list.map(repair => ({
                            value: repair.repair_list_id,
                            label: `- ${repair.repair_list_name}`
                        }));
                        setRepairListOptions(options);

                        // เพิ่มรถนี้เข้า carListData ถ้ายังไม่มี
                        setMachineListData((prev) => {
                            const exists = prev.some((item) => item.EquipID === keysearch);
                            if (exists) return prev;
                            return [...prev, machineWithRepairList];
                        });
                    }
                } catch (error) {
                    console.error('Error fetching car repair list:', error);
                }
            }
        }

        setShowItemModal(true);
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
            const detailUrl = `${API_BASE_URL}/v1/pm-plan-machine/view/${recordId}`.replace(/([^:]\/)\/+/g, '$1');
            const detail = await callApi<PmPlanMachineDetail>(detailUrl, 'GET');
            //console.log('edit detail data ::', detail);
            setSelectedEquipmentId(detail.EquipID || '');
            setSelectedMaintenanceType(detail.repair_list_id || '');
            setByDistanceValue(Number(detail.by_timePeriodHours ?? 0));
            setByTimePeriodDaysValue(Number(detail.by_timePeriodDays ?? 0));
            setLastestByDistance(
                detail.latest_working_hours !== undefined && detail.latest_working_hours !== null
                    ? detail.latest_working_hours.toString()
                    : '-'
            );
            setLatestServiceDate(detail.latest_serviceDate || '');

            // console.log('check:: ', detail.equipments_id + "||" + detail.repair_list_id);

            if (detail.EquipID) {
                setMachineListData((prev) => {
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
    const handleEditRecordGroup = async (row: RowData) => {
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

        setIsEditMode(true);
        setEditingRecordId(Number(recordId));

        try {
            const detailUrl = `${API_BASE_URL}/v1/pm-plan-machine-group/view/${recordId}`.replace(/([^:]\/)\/+/g, '$1');
            const detail = await callApi<PmPlanMachineDetail>(detailUrl, 'GET');

            // Set group-specific states
            setGroupSelectedMaintenanceType(detail.repair_list_id || '');
            setGroupByDistanceValue(Number(detail.by_timePeriodHours ?? 0));
            setGroupByTimePeriodDaysValue(Number(detail.by_timePeriodDays ?? 0));

            // Open group modal
            setShowGroupModal(true);
        } catch (error) {
            console.error('Error fetching PM plan machine group detail:', error);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'ไม่สามารถโหลดข้อมูลสำหรับการแก้ไขได้',
                confirmButtonText: 'ตกลง'
            });
            setIsEditMode(false);
            setEditingRecordId(null);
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

        const cleanedUrl = `${API_BASE_URL}/v1/pm-plan-machine/delete/${recordId}`.replace(/([^:]\/)\/+/g, '$1');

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
    const handleDeleteRecordGroup = async (recordId?: string | number) => {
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

        const cleanedUrl = `${API_BASE_URL}/v1/pm-plan-machine-group/delete/${recordId}`.replace(/([^:]\/)\/+/g, '$1');

        try {
            const response = await callApi<string>(
                cleanedUrl,
                'POST',
                {},
                {
                    'Content-Type': 'application/json'
                }
            );

            // Clear group modal form if currently editing this record
            if (isEditMode && Number(recordId) === editingRecordId) {
                setGroupSelectedMaintenanceType('');
                setGroupByDistanceValue(0);
                setGroupByTimePeriodDaysValue(0);
                setIsEditMode(false);
                setEditingRecordId(null);
                closeModals();
            }

            // Refresh group table data
            setRefetchTriggerGroup((prev) => prev + 1);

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
    }
    const handleMachineSelect = async (value: string) => {
        setSelectedEquipmentId(value);

        // Clear maintenance items when vehicle is deselected
        if (!value) {
            clearModalForm();
            return;
        }

        // Find the selected car in the last fetched data
        // ลองหาทั้ง id และ EquipID เพราะ value อาจเป็นได้ทั้ง 2 แบบ
        let selectedMachine = machineListData.find(car => car.EquipID === value || car.id === value);
        console.log('Value get :', value);
        console.log('Value clicked :', selectedMachine);
        console.log('machineListData :', machineListData);

        // ถ้าไม่พบหรือไม่มี repair_list ให้ fetch ข้อมูลจาก API
        if (!selectedMachine || !selectedMachine.repair_list || selectedMachine.repair_list.length === 0) {
            try {
                // ถ้าเจออุปกรณืใน machineListData แต่ไม่มี repair_list ให้ใช้ EquipID ของอุปกรณ์นั้น
                // ถ้าไม่เจอเลย ให้ใช้ value ที่ส่งมา
                const searchValue = selectedMachine ? selectedMachine.EquipID : value;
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
                const machineWithRepairList = response.find(car => car.EquipID === searchValue || car.id === value || car.EquipID === value);
                console.log('machineWithRepairList found:', machineWithRepairList);

                if (machineWithRepairList) {
                    selectedMachine = machineWithRepairList;

                    // เพิ่มอุปกรณ์นี้เข้า machineListData ถ้ายังไม่มี
                    setMachineListData((prev) => {
                        const exists = prev.some((item) => item.EquipID === value);
                        if (exists) {
                            // อัพเดทข้อมูล repair_list
                            return prev.map(item =>
                                item.EquipID === value ? machineWithRepairList : item
                            );
                        }
                        return [...prev, machineWithRepairList];
                    });
                }
            } catch (error) {
                console.error('Error fetching car repair list:', error);
                setRepairListOptions([]);
                return;
            }
        }

        console.log('Final selectedMachine before setting options:', selectedMachine);

        if (selectedMachine && selectedMachine.repair_list) {
            // Transform repair_list to options format
            const options = selectedMachine.repair_list.map(repair => ({
                value: repair.repair_list_id,
                label: `- ${repair.repair_list_name}`
            }));
            console.log('Setting repair list options:', options);
            setRepairListOptions(options);
        } else {
            console.log('No selectedMachine or repair_list, clearing options');
            setRepairListOptions([]);
        }
    };

    const fetchMachineListOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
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
            setMachineListData(response);

            return response.map(item => ({
                value: item.id,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching equipment categories:', error);
            setMachineListData([]);
            return [];
        }
    }, []);

    const fetchSearchMachineOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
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

            setSearchmachineListData(uniqueByEquipId);

            return uniqueByEquipId.map(item => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching search equipment options:', error);
            setSearchmachineListData([]);
            return [];
        }
    }, []);
    const handleRepairListSelect = async (value: string) => {
        setSelectedMaintenanceType(value);
        if (selectedEquipmentId && value) {
            try {
                // หา equipments_id (id) จาก EquipID
                const selectedMachine = machineListData.find(machine => machine.EquipID === selectedEquipmentId);
                const equipmentsId = selectedMachine?.id || selectedEquipmentId;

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
                        by_timePeriodHours: number;
                        by_timePeriodDays: number;
                        latest_mileage: number;
                        latest_serviceDate: string;
                        next_appointment_hours: number | null;
                        next_appointment_mileage: number;
                    } | null;
                }>(
                    `${API_BASE_URL}/v1/pm-plan-machine/getLastestSettingByEquipments`,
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
                    console.log('มีข้อมูล', response.lastSetting);
                    setByDistanceValue(Number(response.lastSetting.by_timePeriodHours ?? 0));
                    setByTimePeriodDaysValue(Number(response.lastSetting.by_timePeriodDays ?? 0));
                } else {
                    console.log('ไม่มีข้อมูล');
                    // ถ้าไม่มี lastSetting ให้ล้างค่า
                    setByDistanceValue(0);
                    setByTimePeriodDaysValue(0);
                }
            } catch (error: unknown) {
                // Handle 404 error specifically
                if ((error as { response?: { status?: number } }).response?.status === 404) {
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

        // Clear edit mode states
        setIsEditMode(false);
        setEditingRecordId(null);

        // Clear group modal states
        setGroupSelectedMaintenanceType('');
        setGroupByDistanceValue(0);
        setGroupByTimePeriodDaysValue(0);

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

    /* บันทึกข้อมูลการตั้งค่าแบบเฉพาะรายการ */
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

        setIsSaving(true); // Disable button
        try {
            if (isEditMode) {
                if (!editingRecordId) {
                    throw new Error('Missing editing record ID');
                }

                const updatePayload: {
                    by_timePeriodHours: number;
                    by_timePeriodDays: number;
                    latest_working_hours?: number;
                    latest_serviceDate?: string;
                    next_appointment_hours?: number;
                    next_appointmentDate?: string;
                } = {
                    by_timePeriodHours: byDistanceValue || 0,
                    by_timePeriodDays: byTimePeriodDaysValue || 0
                };

                // เพิ่มค่าที่ Admin แก้ไข (ถ้ามี)
                if (isEditingLatest && editableLatestDistance) {
                    updatePayload.latest_working_hours = parseInt(editableLatestDistance) || 0;
                }
                if (isEditingLatest && editableLatestDate) {
                    // DatePicker ส่งค่ามาในรูปแบบ YYYY-MM-DD แล้ว
                    updatePayload.latest_serviceDate = editableLatestDate;
                }
                //if (isEditingLatest && editableLatestDistance && editableLatestDate) {
                    // คำนวณชั่วโมงนัดหมายครั้งถัดไป = ชั่วโมงล่าสุด + ระยะห่างที่ตั้งไว้
                if (isEditingLatest && editableLatestDistance) {
                    updatePayload.next_appointment_hours = (parseInt(editableLatestDistance) || 0) + (byDistanceValue || 0);
                }
                    
                    // คำนวณวันนัดหมายครั้งถัดไป = วันที่ล่าสุด + จำนวนวันที่ตั้งไว้
                if (isEditingLatest && editableLatestDate) {
                    // editableLatestDate มาจาก DatePicker ในรูปแบบ YYYY-MM-DD แล้ว
                    const date = new Date(editableLatestDate);
                    // ถ้า byTimePeriodDaysValue ไม่ได้ระบุ ให้ใช้จำนวนวันจาก editableLatestDate
                    const daysToAdd = byTimePeriodDaysValue || Math.floor((new Date().getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
                    date.setDate(date.getDate() + daysToAdd);
                    updatePayload.next_appointmentDate = date.toISOString().split('T')[0];
                }
                //}
                const updateUrl = `${API_BASE_URL}/v1/pm-plan-machine/update/${editingRecordId}`;
                const response = await callApi<string>(
                    updateUrl,
                    'POST',
                    updatePayload,
                    {
                        'Content-Type': 'application/json'
                    }
                );

                // อัปเดตค่าที่แสดงถ้า Admin แก้ไข
                if (isEditingLatest) {
                    if (editableLatestDistance) {
                        setLastestByDistance(editableLatestDistance);
                    }
                    if (editableLatestDate) {
                        // DatePicker ส่งค่ามาในรูปแบบ YYYY-MM-DD แล้ว
                        setLatestServiceDate(editableLatestDate);
                    }
                    // รีเซ็ตสถานะการแก้ไข
                    setIsEditingLatest(false);
                    setEditableLatestDistance('');
                    setEditableLatestDate('');
                }

                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ',
                    text: response || 'Update successfully',
                    confirmButtonText: 'ตกลง'
                });
            } else {
                const selectedVehicle = machineListData.find((vehicle) => vehicle.id === selectedEquipmentId);
                //EquipID
                console.log('machineListData ->', machineListData);
                console.log('selectedVehicle ->', selectedVehicle);
                console.log('state selectedEquipmentId ->', selectedEquipmentId);
                // return false;
                const payload = {
                    equipments_id: selectedEquipmentId,
                    EquipID: selectedVehicle?.EquipID || '',
                    repair_list_id: selectedMaintenanceType,
                    by_timePeriodHours: byDistanceValue || 0,
                    by_timePeriodDays: byTimePeriodDaysValue || 0
                };

                await callApi(
                    `${API_BASE_URL}v1/pm-plan-machine/insert`,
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

            // clearModalForm();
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

    /* บันทึกข้อมูลการตั้งค่าแบบกลุ่ม */
    const handleSaveGroup = async () => {
        // Validation
        if (!groupByDistanceValue || !groupByTimePeriodDaysValue) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        // For edit mode, we don't need to validate equipment type and category
        if (!isEditMode && (!selectedCategoryFilterGroup || !selectedEquipmentTypeGroup)) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณาเลือกประเภทอุปกรณ์และรายการซ่อมบำรุง',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        setIsSavingGroup(true);
        try {
            if (isEditMode && editingRecordId) {
                // Update existing record
                const updatePayload = {
                    by_timePeriodHours: groupByDistanceValue || 0,
                    by_timePeriodDays: groupByTimePeriodDaysValue || 0
                };

                const updateUrl = `${API_BASE_URL}/v1/pm-plan-machine-group/update/${editingRecordId}`;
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
                    text: response || 'อัปเดตข้อมูลเรียบร้อยแล้ว',
                    confirmButtonText: 'ตกลง'
                });
            } else {
                // Insert new record
                const settingPayload = {
                    equipType_id: selectedEquipmentTypeGroup,
                    equipType_code: selectedEquipTypeCodeGroup,
                    repair_list_id: selectedCategoryFilterGroup,
                    by_timePeriodHours: groupByDistanceValue || 0,
                    by_timePeriodDays: groupByTimePeriodDaysValue || 0
                };

                await callApi(
                    `${API_BASE_URL}v1/pm-plan-machine-group/insert`,
                    'POST',
                    settingPayload,
                    {
                        'Content-Type': 'application/json'
                    }
                );

                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ',
                    text: `บันทึกข้อมูลเรียบร้อยแล้ว`,
                    confirmButtonText: 'ตกลง'
                });
            }

            // Clear edit mode states
            setIsEditMode(false);
            setEditingRecordId(null);
            setGroupSelectedMaintenanceType('');
            setGroupByDistanceValue(0);
            setGroupByTimePeriodDaysValue(0);

            // Refresh table and close modal
            setRefetchTriggerGroup((prev) => prev + 1);
            closeModals();
        } catch (error) {
            console.error('Error saving group data:', error);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                confirmButtonText: 'ตกลง'
            });
        } finally {
            setIsSavingGroup(false);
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
                        <h1 className="flex text-lg dark:text-white/90 border-b pb-4">
                            <div className="flex-1"><span className="font-medium">วางแผนการบำรุงรักษา </span>:: หมวดเครื่องจักรโรงงาน</div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => history.back()}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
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
                                    onClick={() => setActiveTab('item')}
                                    className={`flex items-center px-6 py-2 rounded-lg font-medium transition-all ${activeTab === 'item'
                                        ? 'bg-blue-600 text-white shadow-md'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                                        }`}
                                >
                                    <Image
                                        src="/images/settingIcon.svg"
                                        alt="Setting"
                                        width={26}
                                        height={26}
                                        className={`mr-2 `}
                                        style={{ filter: activeTab === 'item' ? 'invert(1)' : 'gray' }}
                                    />
                                    ตั้งค่าเฉพาะรายการ
                                </button>
                                <button
                                    onClick={() => setActiveTab('group')}
                                    className={`flex items-center px-6 py-2 rounded-lg font-medium transition-all ${activeTab === 'group'
                                        ? 'bg-blue-600 text-white shadow-md'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                                        }`}
                                >
                                    <Image
                                        src="/images/settingIcon.svg"
                                        alt="Setting"
                                        width={26}
                                        height={26}
                                        className={`mr-2`}
                                        style={{ filter: activeTab === 'group' ? 'invert(1)' : 'none' }}
                                    />
                                    ตั้งค่าแบบกลุ่ม
                                </button>
                            </div>
                        </h1>

                        {/* Tab Content: ตั้งค่าเฉพาะรายการ */}
                        {activeTab === 'item' && (
                            <>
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
                                                <Label className="block text-sm font-medium mb-2">เลขที่/อุปกรณ์</Label>
                                                <Select2
                                                    value={keysearch}
                                                    onChange={handleSearchMachineSelect}
                                                    options={searchMachineListOptions}
                                                    fetchOptions={fetchSearchMachineOptions}
                                                    isSearchable={true}
                                                    placeholder="ค้นหาเลขที่/อุปกรณ์"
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
                                </div>
                                <div className="mt-6">

                                    <div className="flex justify-end">

                                        <div className="w-4/12 gap-6 md:grid-cols-2 flex justify-end -mb-4">
                                            <button
                                                onClick={openItemModal}
                                                className="inline-flex items-center justify-between w-full px-5 py-2 mr-4 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                            >
                                                <div className="block">
                                                    <div className="w-full text-[11px] text-gray-400">คลิกเพื่อเลือก</div>
                                                    <div className="w-full text-base">เครื่องจักรที่ต้องการทำรายการ</div>
                                                </div>
                                                <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                                </svg>
                                            </button>
                                        </div>

                                        {/* Item Modal */}
                                        {showItemModal && (
                                            <div
                                                className="fixed inset-0 z-[1060] flex items-center justify-center transition-all duration-350 ease-in-out"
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
                                                                <Select2
                                                                    value={selectedEquipmentId}
                                                                    onChange={handleMachineSelect}
                                                                    options={machineListOptions}
                                                                    fetchOptions={fetchMachineListOptions}
                                                                    isSearchable={true}
                                                                    placeholder="เลือกอุปกรณ์"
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
                                                                            <Image src="/images/time_icon.svg" alt="Time" width={48} height={48} />
                                                                            ตามชั่วโมงการทำงาน (ชม.)</span>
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
                                                                    <span>ค่าที่บันทึกล่าสุด:</span>
                                                                    {isAdmin && !isEditingLatest && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.preventDefault();
                                                                                e.stopPropagation();
                                                                                setIsEditingLatest(true);
                                                                                setEditableLatestDistance(lastestByDistance === '-' ? '' : lastestByDistance);
                                                                                // ตั้งค่าวันที่ในรูปแบบ YYYY-MM-DD สำหรับ DatePicker
                                                                                setEditableLatestDate(latestServiceDate || '');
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
                                                                                    <span className="text-sm font-medium mr-2">ชั่วโมงการทำงาน (ชม.)</span>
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
                                                                                    ชั่วโมงการทำงาน (ชม.)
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
                                                                                    <div className="flex-1">
                                                                                        <DatePickerCalendar
                                                                                            onSelect={(date: string) => {
                                                                                                // date จะอยู่ในรูปแบบ YYYY-MM-DD
                                                                                                setEditableLatestDate(date);
                                                                                            }}
                                                                                            readonly = {false}
                                                                                            value={editableLatestDate}
                                                                                        />
                                                                                    </div>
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
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end">
                                                        <Button onClick={handleSave} disabled={isSaving}>
                                                            {isSaving ? 'กำลังบันทึก...' : 'บันทึก'}
                                                        </Button>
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
                            </>
                        )}

                        {/* Tab Content: ตั้งค่าแบบกลุ่ม */}
                        {activeTab === 'group' && (
                            <>
                                <div className="mt-6">
                                    <div className="mt-6">
                                        <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">

                                                {/* ประเภทอุปกรณ์ */}
                                                <div className="md:col-span-5">
                                                    <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                                                    <Select2
                                                        value={selectedEquipmentTypeGroup}
                                                        onChange={handleEquipmentSelectGroup}
                                                        fetchOptions={fetchEquipmentOptions}
                                                        isSearchable={true}
                                                        placeholder="เลือกประเภทอุปกรณ์"
                                                        required={false}
                                                        className="!h-11"
                                                    />
                                                </div>
                                                {/* หมวดหมู่รายการ */}
                                                <div className="md:col-span-5">
                                                    <Label className="block text-sm font-medium mb-2">หมวดหมู่รายการ</Label>
                                                    <Select2
                                                        value={selectedCategoryFilterGroup}
                                                        onChange={(value) => setSelectedCategoryFilterGroup(value)}
                                                        options={equipmentListOptionsGroup}
                                                        isSearchable={true}
                                                        placeholder="เลือกหมวดหมู่"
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
                                                        onClick={() => setRefetchTriggerGroup((prev) => prev + 1)}
                                                    >
                                                        ค้นหา
                                                    </Button>
                                                </div>
                                                <div className="md:col-span-1 flex items-end pb-1">
                                                    <Button
                                                        size="sm"
                                                        className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1 w-full h-[40px]"
                                                        onClick={handleResetFormSearchGroup}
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
                                            <div className="w-4/12 gap-6 md:grid-cols-2 flex justify-end -mb-4">
                                                <button
                                                    onClick={openGroupModal}
                                                    className="inline-flex items-center justify-between w-full px-5 py-2 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                                >
                                                    <div className="block">
                                                        <div className="w-full text-[11px] text-gray-400">คลิกเพื่อเลือก</div>
                                                        <div className="w-full text-base">ประเภทอุปกรณ์ที่ทำรายการ</div>
                                                    </div>
                                                    <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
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

                                                        <Select2
                                                            value={selectedEquipmentTypeGroup}
                                                            onChange={handleEquipmentSelectGroup}
                                                            fetchOptions={fetchEquipmentOptions}
                                                            isSearchable={true}
                                                            placeholder="เลือกประเภทอุปกรณ์"
                                                            required={false}
                                                            className="!h-11"
                                                            disabled={isEditMode}
                                                        />
                                                    </div>
                                                    <div className="mt-4">
                                                        <Label>รายการซ่อมบำรุง</Label>
                                                        <div className="relative">

                                                            <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                                                </svg>
                                                            </span>
                                                            <Select2
                                                                value={selectedCategoryFilterGroup}
                                                                onChange={(value) => setSelectedCategoryFilterGroup(value)}
                                                                options={equipmentListOptionsGroup}
                                                                isSearchable={true}
                                                                placeholder="เลือกหมวดหมู่"
                                                                required={false}
                                                                className="!h-11"
                                                            />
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
                                                                        value={formatNumThousand(groupByDistanceValue)}
                                                                        onChange={(e) => setGroupByDistanceValue(removeComma(e.target.value))}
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
                                                                        value={formatNumThousand(groupByTimePeriodDaysValue)}
                                                                        onChange={(e) => setGroupByTimePeriodDaysValue(removeComma(e.target.value))}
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
                                                <Button onClick={handleSaveGroup} disabled={isSavingGroup}>
                                                    {isSavingGroup ? 'กำลังบันทึก...' : 'บันทึก'}
                                                </Button>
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
                                {/* Group Modal */}
                                <div className="mt-6">
                                    {/* ตารางรายการ */}
                                    <div className="card">
                                        <div className="card-body text-sm">
                                            <h5 className="card-title text-base mb-2">รายการซ่อมบำรุง</h5>
                                            <DataTable
                                                key={refetchTriggerGroup}
                                                columns={columnsGroup}
                                                data={tableDataGroup}
                                                hasPagination={true}
                                                onFetchData={fetchDataGroup}
                                                totalCount={totalCountGroup}
                                                isLoading={loadingGroup}
                                                id="maintenance-records-table-group"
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
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}