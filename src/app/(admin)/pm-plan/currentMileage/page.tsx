'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import SelectComponent from "@/components/form/Select";
import Label from "@/components/form/Label";
import { formatNumThousand, removeComma } from "@/utils/numberUtils";
import PMPlanCard from '@/components/pmplan/PMPlanCard';
import Select2 from "@/components/ui/select/Select2Api";
import callApi, { API_BASE_URL } from "@/services/api";
import { formatDateTimeThai } from '@/utils/dateTimeFormatUtils';
import Swal from 'sweetalert2';
import DatePickerCalendar from '@/components/calendar/DatePickerCalendar';

// เครื่องจักรโรงงาน (hours based) และ ยานพาหนะ (distance based) ถูกรวมมาไว้ในหน้าเดียวกัน
type EquipmentFamily = 'vehicle' | 'machine';

// Define data interface for the maintenance records (merged: vehicle + machine)
interface MaintenanceRecord {
    id: number;
    xVehicleID_c: string;
    EquipID?: string;
    Description: string;
    responsiblePerson: string;
    repair_list_name: string;
    status: string;
    mileage: string;
    latest_serviceDate: string;
    next_appointmentDate: string;
    lastMileage: string;
    by_distance?: string;
    by_timePeriodHours?: string;
    by_timePeriodDays: string;
    repair_list_id?: string;
    createdDate?: string;
    action_name?: string;
    next_appointment_mileage?: string;
    next_appointment_hours?: string;
    latest_mileage?: number | string;
    latest_working_hours?: number | string;
    // TODO(backend): 3 ฟิลด์ด้านล่างยังไม่ถูกส่งมาจาก /v1/pm-plan-vehicle/list
    // - current_mileage มีอยู่ในตาราง Equipments แล้ว แค่ต้องเพิ่ม select ใน PMSettingModel::Datatable()
    // - amount_of_fuel / dateRefuel ยังไม่มีที่เก็บในระบบ ต้องออกแบบตาราง+endpoint ใหม่
    current_mileage?: number | string;
    amount_of_fuel?: number | string;
    dateRefuel?: string;
    current_working_hours?: number | string;
    equipType_code?: string;
    equipType_name?: string;
    empCode?: string;
    Equipments_id?: number | string;
    PMServiceLog?: {
        latest_mileage?: number | string;
        latest_working_hours?: number | string;
        latest_serviceDate: string;
        next_appointmentDate: string;
        next_appointment_mileage?: number | string;
        next_appointment_hours?: number | string;
    };
}

// Merged detail interface used by both view (item) and view (group) endpoints
interface PmPlanEquipmentDetail {
    equipType_code: string;
    id: number;
    equipments_id: string;
    EquipID: string;
    repair_list_id: string;
    by_distance?: number | string;
    by_timePeriodHours?: number | string;
    by_timePeriodDays: number;
    latest_mileage?: number;
    latest_working_hours?: number;
    latest_serviceDate?: string;
}

interface RepairListItem {
    running_no: number;
    repair_list_id: string;
    repair_list_name: string;
}

// รายการอุปกรณ์ (รถ / เครื่องจักร) พร้อมรายการซ่อมบำรุงของอุปกรณ์นั้น
interface EquipmentListItem {
    id: string;
    EquipID: string;
    equipType_code: string;
    Description: string;
    text: string;
    repair_list: Array<RepairListItem>;
}

interface SearchEquipmentListItem {
    id: string;
    EquipID: string;
    equipType_code: string;
    Description: string;
    text: string;
}

// รายการประเภทอุปกรณ์ (equipType) พร้อมรายการซ่อมบำรุงของประเภทนั้น
interface EquipTypeListItem {
    id: string;
    code: string;
    repair_type: string;
    text: string;
    repair_list: Array<RepairListItem>;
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

    // Allow comma
    if (key === ',') return;

    // Allow decimal point only once
    if (key === '.' && !(e.currentTarget as HTMLInputElement).value.includes('.')) return;

    // Prevent all other keys
    e.preventDefault();
};

// จำกัดการพิมพ์ให้เป็นจำนวนเต็มเท่านั้น (ไม่รับจุดทศนิยม)
const handleIntegerInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    const key = e.key;
    if (allowedKeys.includes(key)) return;
    if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(key.toLowerCase())) return;
    if (/^[0-9]$/.test(key)) return;
    if (key === ',') return;
    e.preventDefault();
};

const EditableUsageCell: React.FC<{
    value: string;
    onChange: (val: string) => void;
    type: 'int' | 'float' | 'date';
    widthClassName?: string;
    disabled?: boolean;
}> = ({ value, onChange, type, widthClassName = 'w-20', disabled = false }) => {
    // Format number with commas
    const formatNumber = (val: string) => {
        if (!val) return '';
        const parts = val.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return parts.join('.');
    };

    const formattedValue = type !== 'date' ? formatNumber(value) : value;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let raw = e.target.value.replace(/,/g, '');
        if (type === 'int') raw = raw.replace(/\./g, '');
        onChange(raw);
    };

    return (
        <div className="flex items-center justify-center gap-1">
            {type === 'date' ? (
                // ใช้ DatePickerCalendar ตัวเดียวกับหน้าอื่นในโปรเจ็ค (แสดงเป็น พ.ศ. และส่งค่ากลับเป็น YYYY-MM-DD)
                <div className={widthClassName}>
                    <DatePickerCalendar
                        value={value}
                        onSelect={(date: string) => onChange(date)}
                        readonly={disabled}
                    />
                </div>
            ) : (
                <input
                    type="text"
                    inputMode={type === 'float' ? 'decimal' : 'numeric'}
                    value={formattedValue}
                    onChange={handleChange}
                    onKeyDown={type === 'int' ? handleIntegerInput : handleNumericInput}
                    disabled={disabled}
                    placeholder="0"
                    className={`${widthClassName} rounded-md border border-gray-300 px-2 py-1.5 text-sm text-center focus:border-blue-500 focus:outline-none disabled:bg-gray-50`}
                />
            )}
        </div>
    );
};

// แสดงคอลัมน์ "ชม.ทำงาน(ก่อนหน้า)" เป็นข้อความล้วน เช่น "65 ชม." (ดูได้อย่างเดียว ไม่ต้องกดแก้ไข)
const WorkingHoursCell: React.FC<{
    row: MaintenanceRecord & RowData;
}> = ({ row }) => {
    const hasValue = row.latest_working_hours !== undefined && row.latest_working_hours !== null && row.latest_working_hours !== '';
    const displayText = hasValue ? `${formatNumThousand(Number(row.latest_working_hours) || 0)} ชม.` : '-';

    return <div className="text-center">{displayText}</div>;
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

    // สลับหมวดอุปกรณ์ระหว่าง เครื่องจักรโรงงาน (machine) กับ ยานพาหนะ (vehicle) ภายในหน้าเดียวกัน (ไม่ใช้ router.push)
    const [selectedFamily, setSelectedFamily] = useState<EquipmentFamily>('vehicle');
    const isVehicle = selectedFamily === 'vehicle';
    const usageUnitLabel = isVehicle ? 'กม.' : 'ชม.';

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
        latestServiceDate: string;
        nextAppointmentDate: string;
        nextAppointmentValue: number | null;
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

    /* การตั้งค่าแบบกลุ่ม */
    const [selectedEquipmentTypeGroup, setSelectedEquipmentTypeGroup] = useState<string>('');
    const [selectedEquipTypeCodeGroup, setSelectedEquipTypeCodeGroup] = useState<string>('');
    const [selectedCategoryFilterGroup, setSelectedCategoryFilterGroup] = useState<string>('');
    const [keysearchGroup, setKeysearchGroup] = useState<string>('');
    const [equipmentListOptionsGroup, setEquipmentListOptionsGroup] = useState<Array<{ value: string; label: string }>>([]);
    const [searchItemListDataGroup, setSearchItemListDataGroup] = useState<Array<SearchEquipmentListItem>>([]);
    const [refetchTriggerGroup, setRefetchTriggerGroup] = useState<number>(0);
    const [tableDataGroup, setTableDataGroup] = useState<Array<MaintenanceRecord>>([]);
    const [totalCountGroup, setTotalCountGroup] = useState<number>(0);
    const [loadingGroup, setLoadingGroup] = useState(false);

    const [itemListData, setItemListData] = useState<Array<EquipmentListItem>>([]);
    const [searchItemListData, setSearchItemListData] = useState<Array<SearchEquipmentListItem>>([]);

    const [currentMeterDateFilter, setCurrentMeterDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);
    const [fetchedDate, setFetchedDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [draftEdits, setDraftEdits] = useState<Record<string, Record<string, string | number>>>({});
    const [savingRows, setSavingRows] = useState<Record<string, boolean>>({});

    const filterRef = React.useRef({
        keysearch: '',
        selectedCategoryFilter: '',
        selectedEquipTypeCode: '',
        currentMeterDateFilter: new Date().toISOString().split('T')[0]
    });
    const filterGroupRef = React.useRef({
        keysearchGroup: '',
        selectedCategoryFilterGroup: '',
        selectedEquipTypeCodeGroup: '',
    });
    const itemListOptions = React.useMemo(
        () =>
            itemListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [itemListData]
    );

    const searchItemListOptions = React.useMemo(
        () =>
            searchItemListData.map((item) => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`,
            })),
        [searchItemListData]
    );

    const [equipmentListData, setEquipmentListData] = useState<Array<EquipTypeListItem>>([]);

    // Fetch datatable List (ตั้งค่าเฉพาะรายการ)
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
                const f = filterRef.current;
                let is_flagtype = 1
                if (selectedFamily == "machine") {
                    is_flagtype = 2
                } else {
                    is_flagtype = 1
                }
                const params = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: sortColumn || 'createdDate',
                    sort: sortDirection || 'desc',
                    search: f.keysearch ?? '',
                    repair_list_id: f.selectedCategoryFilter ?? '',
                    repair_type_id: '',
                    equipType_code: f.selectedEquipTypeCode ?? '',
                    is_flagtype: is_flagtype.toString(),
                    currentMeterDate: f.currentMeterDateFilter
                });

                const listUrl = `${API_BASE_URL}/v1/current-mileage/list?${params.toString()}`;
                const response = await callApi<{
                    total: number;
                    perPage: string;
                    page: string;
                    data?: MaintenanceRecord[];
                }>(listUrl, 'GET');

                const records = Array.isArray(response.data) ? response.data : [];

                if (!Array.isArray(response.data)) {
                    console.warn('Unexpected PM plan response format', response);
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
                    const nextAppointmentValueRaw = isVehicle
                        ? record.next_appointment_mileage
                        : (logEntry?.next_appointment_hours ?? record.next_appointment_hours);
                    const nextAppointmentValueNumber = nextAppointmentValueRaw
                        ? Number.parseInt(String(nextAppointmentValueRaw), 10)
                        : null;

                    acc[record.id] = {
                        latestServiceDate: latestServiceDisplay,
                        nextAppointmentDate: nextAppointmentDisplay,
                        nextAppointmentValue: nextAppointmentValueNumber,
                    };
                    return acc;
                }, {} as Record<number, {
                    latestServiceDate: string;
                    nextAppointmentDate: string;
                    nextAppointmentValue: number | null;
                }>);
                setServiceLogDisplayMap(recordDisplayMap);
                setTotalCount(response.total);
                setFetchedDate(filterRef.current.currentMeterDateFilter);
            } catch (error) {
                console.error('Error fetching PM plan table list:', error);
                setTableData([]);
                setServiceLogDisplayMap({});
                setTotalCount(0);
            } finally {
                setLoading(false);
            }
        },
        [isVehicle]
    );

    // Fetch datatable List for Group tab (ตั้งค่าแบบกลุ่ม)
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
                const f = filterGroupRef.current;
                const params = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: sortColumn || 'createdDate',
                    sort: sortDirection || 'desc',
                    search: f.keysearchGroup ?? '',
                    repair_list_id: f.selectedCategoryFilterGroup ?? '',
                    repair_type_id: '',
                    equipType_code: f.selectedEquipTypeCodeGroup ?? '',
                    is_flagtype: '2'
                });

                // TODO(backend): pm-plan-vehicle-group/list is assumed by analogy with
                // pm-plan-machine-group/list. This endpoint has NOT been confirmed to
                // exist on the backend yet — please verify/create it before relying on
                // the "ตั้งค่าแบบกลุ่ม" tab for ยานพาหนะ.
                const listUrl = isVehicle
                    ? `${API_BASE_URL}/v1/pm-plan-vehicle-group/list?${params.toString()}`
                    : `${API_BASE_URL}/v1/pm-plan-machine-group/list?${params.toString()}`;

                const response = await callApi<{
                    total: number;
                    perPage: string;
                    page: string;
                    data?: MaintenanceRecord[];
                }>(listUrl, 'GET');

                const records = Array.isArray(response.data) ? response.data : [];
                if (!Array.isArray(response.data)) {
                    console.warn('Unexpected PM plan group response format', response);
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
        [isVehicle]
    );

    const handleSearchItemSelect = (value: string) => {
        setKeysearch(value);
    };
    const handleResetFormSearch = () => {
        setSelectedEquipmentType('');
        setSelectedEquipTypeCode('');
        setSelectedCategoryFilter('');
        setKeysearch('');
        setEquipmentListOptions([]);
        setSearchItemListData([]);

        const todayStr = new Date().toISOString().split('T')[0];
        setCurrentMeterDateFilter(todayStr);
        filterRef.current = {
            keysearch: '',
            selectedCategoryFilter: '',
            selectedEquipTypeCode: '',
            currentMeterDateFilter: todayStr
        };

        setRefetchTrigger((prev) => prev + 1);
    };
    const handleResetFormSearchGroup = () => {
        setSelectedEquipmentTypeGroup('');
        setSelectedEquipTypeCodeGroup('');
        setSelectedCategoryFilterGroup('');
        setKeysearchGroup('');
        setEquipmentListOptionsGroup([]);
        setSearchItemListDataGroup([]);
        setRefetchTriggerGroup((prev) => prev + 1);
    };

    // Render logic ที่ใช้ร่วมกันระหว่างคอลัมน์ "รายการ" ของทั้งแท็บรายการ และแท็บกลุ่ม
    const renderRepairListCell = (row: MaintenanceRecord & RowData, isGroupTab: boolean) => {
        const serviceLogDisplay = serviceLogDisplayMap[row.id as number];
        const byTimePeriodDaysNumber = Number.parseInt(String(row.by_timePeriodDays ?? "0"), 10);
        const byUsageNumber = Number.parseInt(
            String(isVehicle ? (row.by_distance ?? "0") : (row.by_timePeriodHours ?? "0")),
            10
        );

        const latestServiceDateDisplay = isVehicle
            ? (row.latest_serviceDate || '')
            : (serviceLogDisplay?.latestServiceDate ?? (row.latest_serviceDate || ''));

        const latestUsageValue = isVehicle
            ? (row.PMServiceLog?.latest_mileage !== undefined
                ? Number.parseInt(String(row.PMServiceLog.latest_mileage), 10)
                : null)
            : (row.PMServiceLog?.latest_working_hours !== undefined
                ? Number.parseInt(String(row.PMServiceLog.latest_working_hours), 10)
                : (row.latest_working_hours !== undefined && row.latest_working_hours !== null
                    ? Number(row.latest_working_hours)
                    : null));

        const nextAppointmentDateDisplay = isVehicle
            ? (row.next_appointmentDate || '')
            : (serviceLogDisplay?.nextAppointmentDate ?? (row.next_appointmentDate || ''));

        const nextAppointmentUsageValue = isVehicle
            ? (isGroupTab
                ? (row.next_appointment_mileage ? Number.parseInt(String(row.next_appointment_mileage), 10) : null)
                : (serviceLogDisplay?.nextAppointmentValue ?? null))
            : (isGroupTab
                ? (serviceLogDisplay?.nextAppointmentValue ?? (row.next_appointment_hours ? Number(row.next_appointment_hours) : null))
                : (serviceLogDisplay?.nextAppointmentValue ?? null));

        // เครื่องจักร (machine) จะตัดวันที่ให้เหลือแค่ 10 หลักแรก (YYYY-MM-DD) ตามพฤติกรรมเดิม
        const formatDisplayDate = (value: string) => (!isVehicle && value ? value.substring(0, 10) : value);

        return (
            <div className="flex items-start">
                <div>
                    <div className="font-medium">{row.repair_list_name}</div>
                    <div className="text-md">
                        <span className="px-2 -py-1 rounded-lg bg-blue-500 text-white me-1">{formatNumThousand(byTimePeriodDaysNumber)} วัน</span>
                        <span className="px-2 -py-1 rounded-lg bg-cyan-500 text-white me-2">{formatNumThousand(byUsageNumber)} {usageUnitLabel}</span>
                    </div>
                    <div className="text-xs text-blue-500 mt-2">
                        บริการล่าสุด : {latestServiceDateDisplay ? formatDisplayDate(latestServiceDateDisplay) : ' - '} <span className="text-emerald-600">{latestUsageValue !== null ? '| ' + formatNumThousand(latestUsageValue) + ' ' + usageUnitLabel : ''}</span>
                    </div>
                    <div className="text-xs text-yellow-600">
                        นัดหมายครั้งถัดไป : {nextAppointmentDateDisplay ? formatDisplayDate(nextAppointmentDateDisplay) : ' - '}
                        <span className="text-xs text-gray-500 ">{nextAppointmentUsageValue !== null ? ` | ${formatNumThousand(nextAppointmentUsageValue)} ${usageUnitLabel}` : ''}</span>
                    </div>
                </div>
            </div>
        );
    };

    const getRowId = (row: MaintenanceRecord & RowData): string => {
        return String(row.id ?? (row as any).Id ?? row.Equipments_id ?? (row as any).equipments_id ?? row.xVehicleID_c);
    };

    const handleDraftChange = React.useCallback((rowId: string, field: string, value: string) => {
        setDraftEdits(prev => ({
            ...prev,
            [rowId]: {
                ...(prev[rowId] || {}),
                [field]: value
            }
        }));
    }, []);

    const handleCancelRow = React.useCallback((rowId: string) => {
        setDraftEdits(prev => {
            const newEdits = { ...prev };
            delete newEdits[rowId];
            return newEdits;
        });
    }, []);

    const handleSaveRow = React.useCallback(async (row: MaintenanceRecord & RowData, isVehicleRow: boolean) => {
        const rowId = getRowId(row);
        const edits = draftEdits[rowId];
        if (!edits) return;

        setSavingRows(prev => ({ ...prev, [rowId]: true }));
        try {
            if (isVehicleRow) {
                const payload: any = {
                    "Description": row.des,
                    "xVehicleID_c": row.xVehicleID_c,
                    "empCode": row.empCode,
                    "EquipID": row.EquipID,
                    "Equipments_id": row.Equipments_id,
                    "currentMeterDate": fetchedDate || new Date().toISOString().split('T')[0],
                    "is_flagtype": 1,
                    // "current_mileage": edits.current_mileage,
                    // "amount_of_fuel": edits.amount_of_fuel,
                    // "dateRefuel": edits.dateRefuel
                };
                const final_current_mileage = edits.current_mileage !== undefined ? edits.current_mileage : row.current_mileage;
                const final_amount_of_fuel = edits.amount_of_fuel !== undefined ? edits.amount_of_fuel : row.amount_of_fuel;
                const final_dateRefuel = edits.dateRefuel !== undefined ? edits.dateRefuel : row.dateRefuel;

                if (final_current_mileage !== undefined && final_current_mileage !== null && String(final_current_mileage).trim() !== '') {
                    const trimmed = String(final_current_mileage).trim();
                    const val = Number.parseInt(trimmed, 10);
                    if (!Number.isNaN(val) && val >= 0) {
                        // const previous = row.PMServiceLog?.latest_mileage ?? row.latest_mileage;
                        // if (previous !== undefined && previous !== null && previous !== '') {
                        //     const prevVal = Number.parseInt(String(previous).replace(/,/g, ''), 10);
                        //     if (!Number.isNaN(prevVal) && val < prevVal) {
                        //         throw new Error("less_than_previous_mileage");
                        //     }
                        // }
                        payload.current_mileage = val;
                    }
                    else throw new Error("invalid_current_mileage");
                } else {
                    throw new Error("required_current_mileage");
                }

                if (final_amount_of_fuel !== undefined && final_amount_of_fuel !== null && final_amount_of_fuel !== '') {
                    const trimmed = String(final_amount_of_fuel).trim();
                    if (trimmed !== '') {
                        const val = Number.parseFloat(trimmed);
                        if (!Number.isNaN(val) && val >= 0) payload.amount_of_fuel = val;
                        else throw new Error("invalid_amount_of_fuel");
                    }
                }

                if (final_dateRefuel !== undefined && final_dateRefuel !== null && final_dateRefuel !== '') {
                    const trimmed = String(final_dateRefuel).trim();
                    if (trimmed !== '') payload.dateRefuel = trimmed;
                }

                if (Object.keys(payload).length > 0) {
                    await callApi<string>(
                        `${API_BASE_URL}/v1/current-mileage/save`,
                        'POST',
                        payload,
                        { 'Content-Type': 'application/json' }
                    );

                    const updateData = (prev: MaintenanceRecord[]) => prev.map(r => {
                        if (getRowId(r) === rowId) {
                            return {
                                ...r,
                                current_mileage: payload.current_mileage !== undefined ? payload.current_mileage : r.current_mileage,
                                amount_of_fuel: payload.amount_of_fuel !== undefined ? payload.amount_of_fuel : r.amount_of_fuel,
                                dateRefuel: payload.dateRefuel !== undefined ? payload.dateRefuel : r.dateRefuel
                            };
                        }
                        return r;
                    });
                    setTableData(updateData);
                    setTableDataGroup(updateData);
                }
            } else {
                const final_working_hours = edits.working_hours_current !== undefined ? edits.working_hours_current : row.current_working_hours;

                if (final_working_hours !== undefined && final_working_hours !== null && String(final_working_hours).trim() !== '') {
                    const trimmed = String(final_working_hours).trim();
                    const val = Number.parseFloat(trimmed);
                    if (!Number.isNaN(val) && val >= 0) {
                        // const previous = row.latest_working_hours;
                        // if (previous !== undefined && previous !== null && previous !== '') {
                        //     const prevVal = Number.parseFloat(String(previous).replace(/,/g, ''));
                        //     if (!Number.isNaN(prevVal) && val < prevVal) {
                        //         throw new Error("less_than_previous_working_hours");
                        //     }
                        // }
                        await callApi<string>(
                            `${API_BASE_URL}/v1/current-mileage/save`,
                            'POST',
                            {
                                "Description": row.Description || '',
                                "xVehicleID_c": row.xVehicleID_c || '',
                                "empCode": row.empCode || (row as any).emp_code || '',
                                "EquipID": row.EquipID || '',
                                "Equipments_id": row.Equipments_id || (row as any).equipments_id || row.id || '',
                                "currentMeterDate": fetchedDate || new Date().toISOString().split('T')[0],
                                "is_flagtype": 2,
                                "working_hours": val
                            },
                            { 'Content-Type': 'application/json' }
                        );

                        const updateData = (prev: MaintenanceRecord[]) => prev.map(r => {
                            if (getRowId(r) === rowId) {
                                return { ...r, current_working_hours: val };
                            }
                            return r;
                        });
                        setTableData(updateData);
                        setTableDataGroup(updateData);
                    } else throw new Error("invalid_working_hours_current");
                } else {
                    throw new Error("required_working_hours");
                }
            }

            // Clear edits on success
            setDraftEdits(prev => {
                const newEdits = { ...prev };
                delete newEdits[rowId];
                return newEdits;
            });

        } catch (error: any) {
            console.error('Error saving row:', error);
            let text = 'บันทึกข้อมูลไม่สำเร็จ';
            if (error.message === 'required_current_mileage') text = 'กรุณากรอกเลขไมล์ปัจจุบัน';
            if (error.message === 'required_working_hours') text = 'กรุณากรอกชั่วโมงการทำงานปัจจุบัน';
            if (error.message === 'invalid_current_mileage') text = 'กรุณากรอกเลขไมล์เป็นจำนวนเต็ม';
            if (error.message === 'invalid_amount_of_fuel') text = 'กรุณากรอกจำนวนลิตรเป็นตัวเลข';
            if (error.message === 'invalid_working_hours_current') text = 'กรุณากรอกชั่วโมงการทำงานเป็นตัวเลข';
            if (error.message === 'less_than_previous_mileage') text = 'เลขไมล์ปัจจุบันต้องไม่น้อยกว่าเลขไมล์ก่อนหน้า';
            if (error.message === 'less_than_previous_working_hours') text = 'ชั่วโมงการทำงานปัจจุบันต้องไม่น้อยกว่าก่อนหน้า';
            Swal.fire({
                icon: 'warning',
                title: 'ระบุข้อมูลไม่ครบถ้วน',
                text,
                confirmButtonText: 'ตกลง'
            });
        } finally {
            setSavingRows(prev => ({ ...prev, [rowId]: false }));
        }
    }, [draftEdits, fetchedDate]);

    // Define table columns สำหรับหน้า "บันทึกเลขไมล์/ชั่วโมงการทำงาน" (ยานพาหนะ — ไม่มีคอลัมน์รายการ/ดำเนินการ)
    const columns: Column[] = [
        { id: 'Id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true, renderCell: (_value: string | number, _row: RowData, rowNumber?: number) => (<div>{rowNumber ?? '-'}</div>) },
        {
            id: 'xVehicleID_c', label: 'เลขทะเบียนรถ/เบอร์', align: 'left', sortable: true,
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
            id: 'previous_mileage', label: 'เลขไมล์ (ก่อนหน้า)', align: 'center', width: '130px',
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                const previous = maintenanceRow.PMServiceLog?.latest_mileage ?? maintenanceRow.latest_mileage;
                const hasValue = previous !== undefined && previous !== null && previous !== '';
                return <div className="text-center">{hasValue ? `${formatNumThousand(Number(previous) || 0)} กม.` : '-'}</div>;
            }
        },
        {
            id: 'current_mileage', label: 'เลขไมล์ปัจจุบัน', align: 'center', width: '160px',
            renderCell: (_value, row: RowData) => {
                const rowId = getRowId(row as MaintenanceRecord & RowData);
                const val = draftEdits[rowId]?.current_mileage ?? row.current_mileage ?? '';
                const disabled = fetchedDate !== new Date().toISOString().split('T')[0];
                return (
                    <EditableUsageCell
                        value={String(val)}
                        onChange={(v) => handleDraftChange(rowId, 'current_mileage', v)}
                        type="int"
                        disabled={disabled || savingRows[rowId]}
                    />
                );
            }
        },
        {
            id: 'amount_of_fuel', label: 'เติมน้ำมันจำนวน (ลิตร)', align: 'center', width: '160px',
            renderCell: (_value, row: RowData) => {
                const rowId = getRowId(row as MaintenanceRecord & RowData);
                const val = draftEdits[rowId]?.amount_of_fuel ?? row.amount_of_fuel ?? '';
                const disabled = fetchedDate !== new Date().toISOString().split('T')[0];
                return (
                    <EditableUsageCell
                        value={String(val)}
                        onChange={(v) => handleDraftChange(rowId, 'amount_of_fuel', v)}
                        type="float"
                        disabled={disabled || savingRows[rowId]}
                    />
                );
            }
        },
        {
            id: 'dateRefuel', label: 'วันที่เติม', align: 'center', width: '160px',
            renderCell: (_value, row: RowData) => {
                const rowId = getRowId(row as MaintenanceRecord & RowData);
                const val = draftEdits[rowId]?.dateRefuel ?? row.dateRefuel ?? '';
                const disabled = fetchedDate !== new Date().toISOString().split('T')[0];
                return (
                    <EditableUsageCell
                        value={String(val)}
                        onChange={(v) => handleDraftChange(rowId, 'dateRefuel', v)}
                        type="date"
                        widthClassName="w-36"
                        disabled={disabled || savingRows[rowId]}
                    />
                );
            }
        },
        {
            id: 'actions', label: 'จัดการ', align: 'center', width: '100px',
            renderCell: (_value, row: RowData) => {
                const rowId = getRowId(row as MaintenanceRecord & RowData);
                const hasEdits = !!draftEdits[rowId];
                const isSaving = !!savingRows[rowId];

                if (!hasEdits && !isSaving) return null;

                return (
                    <div className="flex items-center justify-center gap-1">
                        <button
                            type="button"
                            onClick={() => handleCancelRow(rowId)}
                            disabled={isSaving}
                            title="ยกเลิก"
                            className="flex items-center justify-center w-7 h-7 rounded-md bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 shrink-0"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSaveRow(row as MaintenanceRecord & RowData, true)}
                            disabled={isSaving}
                            title="บันทึก"
                            className="flex items-center justify-center w-7 h-7 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 shrink-0"
                        >
                            {isSaving ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.25 3.75H5.25a1.5 1.5 0 0 0-1.5 1.5v13.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5V6.75l-3-3Z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 3.75v4.5H7.5v-4.5" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7.5 20.25v-6h9v6" />
                                </svg>
                            )}
                        </button>
                    </div>
                );
            }
        },
        {
            id: 'create_date', label: 'วันที่บันทึก', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return <div>{formatDateThai(maintenanceRow.create_date ?? '')}</div>;
            }
        },
        { id: 'create_by_name', label: 'ผู้บันทึก', align: 'left', sortable: true },


    ];

    // บันทึกค่า "ชม.ทำงาน(ปัจจุบัน)" เมื่อกดปุ่ม "บันทึก" — อัปเดตเฉพาะ latest_working_hours
    // (POST /v1/pm-plan-machine/update/{id} เป็น partial update ไม่กระทบฟิลด์อื่น เช่น by_timePeriodHours/by_timePeriodDays)
    const handleSaveWorkingHours = React.useCallback(async (row: MaintenanceRecord & RowData, rawValue: string) => {
        const trimmed = rawValue.trim();
        if (trimmed === '') return;

        const parsed = Number(trimmed);
        if (Number.isNaN(parsed) || parsed < 0) {
            Swal.fire({
                icon: 'error',
                title: 'ข้อมูลไม่ถูกต้อง',
                text: 'กรุณากรอกจำนวนชั่วโมงทำงานเป็นตัวเลข',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        try {
            await callApi<string>(
                `${API_BASE_URL}/v1/pm-plan-machine/update/${row.id}`,
                'POST',
                { latest_working_hours: parsed },
                { 'Content-Type': 'application/json' }
            );
            setRefetchTrigger((prev) => prev + 1);
        } catch (error) {
            console.error('Error saving latest working hours:', error);
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'บันทึกจำนวนชั่วโมงทำงานไม่สำเร็จ',
                confirmButtonText: 'ตกลง'
            });
        }
    }, []);

    // Define table columns สำหรับหน้า "บันทึกเลขไมล์/ชั่วโมงการทำงาน" (เครื่องจักรโรงงาน แบบย่อ — ไม่มีคอลัมน์ดำเนินการ)
    const machineUsageColumns: Column[] = [
        { id: 'Id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true, renderCell: (_value: string | number, _row: RowData, rowNumber?: number) => (<div>{rowNumber ?? '-'}</div>) },
        {
            id: 'xVehicleID_c', label: 'อุปกรณ์', align: 'left', sortable: true,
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
        // {
        //     id: 'create_date', label: 'วันที่บันทึก', align: 'left', sortable: true,
        //     renderCell: (_value, row: RowData) => {
        //         const maintenanceRow = row as MaintenanceRecord & RowData;
        //         return <div>{formatDateTimeThai(maintenanceRow.create_date ?? '')}</div>;
        //     }
        // },
        // { id: 'create_by_name', label: 'ผู้บันทึก', align: 'left', sortable: true },
        { id: 'chauffeur_name', label: 'พนักงาน', align: 'left', sortable: true },
        {
            id: 'working_hours_previous',
            label: 'ชม.ทำงาน(ก่อนหน้า)',
            align: 'center',
            width: '150px',
            renderCell: (_value, row: RowData) => (
                <WorkingHoursCell row={row as MaintenanceRecord & RowData} />
            )
        },
        {
            id: 'working_hours_current',
            label: 'ชม.ทำงาน(ปัจจุบัน)',
            align: 'center',
            width: '190px',
            renderCell: (_value, row: RowData) => {
                const rowId = getRowId(row as MaintenanceRecord & RowData);
                const val = draftEdits[rowId]?.working_hours_current ?? row.current_working_hours ?? '';
                const disabled = fetchedDate !== new Date().toISOString().split('T')[0];
                return (
                    <EditableUsageCell
                        value={String(val)}
                        onChange={(v) => handleDraftChange(rowId, 'working_hours_current', v)}
                        type="float"
                        disabled={disabled || savingRows[rowId]}
                    />
                );
            }
        },
        {
            id: 'actions', label: 'จัดการ', align: 'center', width: '100px',
            renderCell: (_value, row: RowData) => {
                const rowId = getRowId(row as MaintenanceRecord & RowData);
                const hasEdits = !!draftEdits[rowId];
                const isSaving = !!savingRows[rowId];

                if (!hasEdits && !isSaving) return null;

                return (
                    <div className="flex items-center justify-center gap-1">
                        <button
                            type="button"
                            onClick={() => handleCancelRow(rowId)}
                            disabled={isSaving}
                            title="ยกเลิก"
                            className="flex items-center justify-center w-7 h-7 rounded-md bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 shrink-0"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSaveRow(row as MaintenanceRecord & RowData, false)}
                            disabled={isSaving}
                            title="บันทึก"
                            className="flex items-center justify-center w-7 h-7 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 shrink-0"
                        >
                            {isSaving ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.25 3.75H5.25a1.5 1.5 0 0 0-1.5 1.5v13.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5V6.75l-3-3Z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 3.75v4.5H7.5v-4.5" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7.5 20.25v-6h9v6" />
                                </svg>
                            )}
                        </button>
                    </div>
                );
            }
        },
        {
            id: 'create_date', label: 'วันที่บันทึก', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return <div>{formatDateTimeThai(maintenanceRow.create_date ?? '')}</div>;
            }
        },
        { id: 'create_by_name', label: 'ผู้บันทึก', align: 'left', sortable: true },

    ];

    // Define table columns (ตั้งค่าแบบกลุ่ม)
    const columnsGroup: Column[] = [
        { id: 'Id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true, renderCell: (_value: string | number, _row: RowData, rowNumber?: number) => (<div>{rowNumber ?? '-'}</div>) },
        {
            id: 'xVehicleID_c', label: 'อุปกรณ์', align: 'left', sortable: true,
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
            renderCell: (_value, row: RowData) => renderRepairListCell(row as MaintenanceRecord & RowData, true)
        },
        {
            id: 'create_date', label: 'วันที่บันทึก', align: 'left', sortable: true,
            renderCell: (_value, row: RowData) => {
                const maintenanceRow = row as MaintenanceRecord & RowData;
                return <div>{isVehicle ? formatDateThai(maintenanceRow.create_date ?? '') : formatDateTimeThai(maintenanceRow.createdDate ?? '')}</div>;
            }
        },
        { id: 'create_by_name', label: 'ผู้บันทึก', align: 'left', sortable: true },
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

    /* Form Search: ประเภทอุปกรณ์ (ใช้ร่วมกันทั้งแท็บรายการและแท็บกลุ่ม) */
    const fetchEquipmentOptions = React.useCallback(async (query: string) => {
        try {
            const url = `${API_BASE_URL}/v1/select/equipTypePM`;
            const response = await callApi<Array<EquipTypeListItem>>(
                url,
                'POST',
                {
                    pmType: isVehicle ? 1 : 2, // 1 คือ ยานพาหนะ, 2 คือ เครื่องจักร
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
    }, [isVehicle]);

    const handleEquipmentSelect = (value: string) => {
        setSelectedEquipmentType(value);

        const selectedEquipment = equipmentListData.find(equipType => equipType.id === value);
        setSelectedEquipTypeCode(selectedEquipment?.code ?? '');

        if (!value) {
            setEquipmentListOptions([]);
            return;
        }

        if (selectedEquipment && selectedEquipment.repair_list) {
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

    // เมื่อสลับหมวดอุปกรณ์ (เครื่องจักร <-> ยานพาหนะ) ให้ล้างค่าค้นหา/ข้อมูลเดิมทั้งหมด แล้วโหลดข้อมูลใหม่
    useEffect(() => {
        // แท็บรายการ
        setSelectedEquipmentType('');
        setSelectedEquipTypeCode('');
        setSelectedCategoryFilter('');
        setKeysearch('');
        setEquipmentListOptions([]);
        setItemListData([]);
        setSearchItemListData([]);
        setTableData([]);
        setServiceLogDisplayMap({});
        setTotalCount(0);

        // แท็บกลุ่ม
        setSelectedEquipmentTypeGroup('');
        setSelectedEquipTypeCodeGroup('');
        setSelectedCategoryFilterGroup('');
        setKeysearchGroup('');
        setEquipmentListOptionsGroup([]);
        setSearchItemListDataGroup([]);
        setTableDataGroup([]);
        setTotalCountGroup(0);

        // ประเภทอุปกรณ์ใช้ร่วมกัน แต่ผูกกับ pmType ที่ต่างกัน จึงต้องโหลดใหม่
        setEquipmentListData([]);

        // ล้างฟอร์มในโมดัล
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
        setGroupSelectedMaintenanceType('');
        setGroupByDistanceValue(0);
        setGroupByTimePeriodDaysValue(0);

        // สั่งโหลดข้อมูลตารางใหม่ตามหมวดที่เลือก
        setRefetchTrigger((prev) => prev + 1);
        setRefetchTriggerGroup((prev) => prev + 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedFamily]);

    // เมื่อสลับแท็บ (ตั้งค่าเฉพาะรายการ <-> ตั้งค่าแบบกลุ่ม) ให้ล้างค่าที่เลือกไว้ในฟอร์ม
    useEffect(() => {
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
        setGroupSelectedMaintenanceType('');
        setGroupByDistanceValue(0);
        setGroupByTimePeriodDaysValue(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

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

        // ถ้ามีการเลือกอุปกรณ์ในฟอร์มค้นหา ให้ auto-select ในฟอร์มเพิ่ม/แก้ไข
        if (keysearch) {
            // ค้นหาอุปกรณ์ที่เลือกจาก itemListData หรือ searchItemListData
            let selectedItem = itemListData.find(item => item.EquipID === keysearch);

            if (!selectedItem) {
                const itemInSearchList = searchItemListData.find(item => item.EquipID === keysearch);
                if (itemInSearchList) {
                    selectedItem = {
                        id: itemInSearchList.id,
                        EquipID: itemInSearchList.EquipID,
                        equipType_code: itemInSearchList.equipType_code,
                        Description: itemInSearchList.Description,
                        text: itemInSearchList.text,
                        repair_list: []
                    };
                }
            }

            if (selectedItem) {
                // เซ็ต selectedEquipmentId ตามพฤติกรรมเดิมของแต่ละหมวด:
                // ยานพาหนะใช้ EquipID (ตรงกับ itemListOptions.value), เครื่องจักรใช้ id ภายใน
                setSelectedEquipmentId(isVehicle ? (selectedItem.EquipID || keysearch) : selectedItem.id);

                try {
                    const url = isVehicle
                        ? `${API_BASE_URL}/v1/select/equipmentsPMCar`
                        : `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
                    const response = await callApi<Array<EquipmentListItem>>(
                        url,
                        'POST',
                        {
                            search: selectedItem.EquipID || '',
                            length: ''
                        },
                        {
                            'Content-Type': 'application/json'
                        }
                    );

                    const itemWithRepairList = response.find(item => item.EquipID === keysearch);

                    if (itemWithRepairList && itemWithRepairList.repair_list) {
                        const options = itemWithRepairList.repair_list.map(repair => ({
                            value: repair.repair_list_id,
                            label: `- ${repair.repair_list_name}`
                        }));
                        setRepairListOptions(options);

                        setItemListData((prev) => {
                            const exists = prev.some((item) => item.EquipID === keysearch);
                            if (exists) return prev;
                            return [...prev, itemWithRepairList];
                        });
                    }
                } catch (error) {
                    console.error('Error fetching repair list:', error);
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

        setIsEditMode(true);
        setEditingRecordId(Number(recordId));

        try {
            const detailUrl = (isVehicle
                ? `${API_BASE_URL}/v1/pm-plan-vehicle/view/${recordId}`
                : `${API_BASE_URL}/v1/pm-plan-machine/view/${recordId}`
            ).replace(/([^:]\/)\/+/g, '$1');
            const detail = await callApi<PmPlanEquipmentDetail>(detailUrl, 'GET');

            setSelectedEquipmentId(detail.EquipID || '');
            setSelectedMaintenanceType(detail.repair_list_id || '');
            setByDistanceValue(Number((isVehicle ? detail.by_distance : detail.by_timePeriodHours) ?? 0));
            setByTimePeriodDaysValue(Number(detail.by_timePeriodDays ?? 0));

            const latestUsage = isVehicle ? detail.latest_mileage : detail.latest_working_hours;
            setLastestByDistance(
                latestUsage !== undefined && latestUsage !== null
                    ? latestUsage.toString()
                    : '-'
            );
            setLatestServiceDate(detail.latest_serviceDate || '');

            if (detail.EquipID) {
                setItemListData((prev) => {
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
            console.error('Error fetching PM plan detail:', error);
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
            // TODO(backend): pm-plan-vehicle-group/view is assumed by analogy with
            // pm-plan-machine-group/view. Needs backend confirmation/creation for ยานพาหนะ.
            const detailUrl = (isVehicle
                ? `${API_BASE_URL}/v1/pm-plan-vehicle-group/view/${recordId}`
                : `${API_BASE_URL}/v1/pm-plan-machine-group/view/${recordId}`
            ).replace(/([^:]\/)\/+/g, '$1');
            const detail = await callApi<PmPlanEquipmentDetail>(detailUrl, 'GET');

            setGroupSelectedMaintenanceType(detail.repair_list_id || '');
            setGroupByDistanceValue(Number((isVehicle ? detail.by_distance : detail.by_timePeriodHours) ?? 0));
            setGroupByTimePeriodDaysValue(Number(detail.by_timePeriodDays ?? 0));

            setShowGroupModal(true);
        } catch (error) {
            console.error('Error fetching PM plan group detail:', error);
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

        const cleanedUrl = (isVehicle
            ? `${API_BASE_URL}/v1/pm-plan-vehicle/delete/${recordId}`
            : `${API_BASE_URL}/v1/pm-plan-machine/delete/${recordId}`
        ).replace(/([^:]\/)\/+/g, '$1');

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

        // TODO(backend): pm-plan-vehicle-group/delete is assumed by analogy with
        // pm-plan-machine-group/delete. Needs backend confirmation/creation for ยานพาหนะ.
        const cleanedUrl = (isVehicle
            ? `${API_BASE_URL}/v1/pm-plan-vehicle-group/delete/${recordId}`
            : `${API_BASE_URL}/v1/pm-plan-machine-group/delete/${recordId}`
        ).replace(/([^:]\/)\/+/g, '$1');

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
        setEditableLatestDistance('');
        setEditableLatestDate('');
        setIsEditingLatest(false);
    };

    // เลือกอุปกรณ์ในฟอร์ม "ตั้งค่าเฉพาะรายการ" — ใช้ endpoint ให้ตรงกับหมวดที่เลือกอยู่
    // (แก้บั๊กเดิมของ machine.tsx ที่เรียก equipmentsPMCar ผิดแทนที่จะเป็น equipmentsPMMachine)
    const handleItemSelect = async (value: string) => {
        setSelectedEquipmentId(value);

        if (!value) {
            clearModalForm();
            return;
        }

        let selectedItem = itemListData.find(item => item.EquipID === value || item.id === value);

        if (!selectedItem || !selectedItem.repair_list || selectedItem.repair_list.length === 0) {
            try {
                const searchValue = selectedItem ? selectedItem.EquipID : value;

                const url = isVehicle
                    ? `${API_BASE_URL}/v1/select/equipmentsPMCar`
                    : `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
                const response = await callApi<Array<EquipmentListItem>>(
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

                const itemWithRepairList = response.find(item => item.EquipID === searchValue || item.id === value || item.EquipID === value);

                if (itemWithRepairList) {
                    selectedItem = itemWithRepairList;

                    setItemListData((prev) => {
                        const exists = prev.some((item) => item.EquipID === value);
                        if (exists) {
                            return prev.map(item =>
                                item.EquipID === value ? itemWithRepairList : item
                            );
                        }
                        return [...prev, itemWithRepairList];
                    });
                }
            } catch (error) {
                console.error('Error fetching repair list:', error);
                setRepairListOptions([]);
                return;
            }
        }

        if (selectedItem && selectedItem.repair_list) {
            const options = selectedItem.repair_list.map(repair => ({
                value: repair.repair_list_id,
                label: `- ${repair.repair_list_name}`
            }));
            setRepairListOptions(options);
        } else {
            setRepairListOptions([]);
        }
    };

    const fetchItemListOptions = React.useCallback(async (query: string) => {
        try {
            const url = isVehicle
                ? `${API_BASE_URL}/v1/select/equipmentsPMCar`
                : `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
            const response = await callApi<Array<EquipmentListItem>>(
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
            setItemListData(response);

            return response.map(item => ({
                value: item.id,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching equipment list:', error);
            setItemListData([]);
            return [];
        }
    }, [isVehicle]);

    const fetchSearchItemOptions = React.useCallback(async (query: string) => {
        try {
            const url = isVehicle
                ? `${API_BASE_URL}/v1/select/equipmentsPMCar`
                : `${API_BASE_URL}/v1/select/equipmentsPMMachine`;
            const response = await callApi<Array<SearchEquipmentListItem>>(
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

            setSearchItemListData(uniqueByEquipId);

            return uniqueByEquipId.map(item => ({
                value: item.EquipID,
                label: `${item.text} | ${item.Description}`
            }));
        } catch (error) {
            console.error('Error fetching search equipment options:', error);
            setSearchItemListData([]);
            return [];
        }
    }, [isVehicle]);

    const handleRepairListSelect = async (value: string) => {
        setSelectedMaintenanceType(value);
        if (selectedEquipmentId && value) {
            try {
                const selectedItem = itemListData.find(item => item.EquipID === selectedEquipmentId);
                const equipmentsId = selectedItem?.id || selectedEquipmentId;

                const url = isVehicle
                    ? `${API_BASE_URL}/v1/pm-plan-vehicle/getLastestSettingByEquipments`
                    : `${API_BASE_URL}/v1/pm-plan-machine/getLastestSettingByEquipments`;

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
                        by_distance?: number;
                        by_timePeriodHours?: number;
                        by_timePeriodDays: number;
                        latest_mileage: number;
                        latest_serviceDate: string;
                        next_appointment_hours: number | null;
                        next_appointment_mileage: number;
                    } | null;
                }>(
                    url,
                    'POST',
                    {
                        equipments_id: equipmentsId,
                        repair_list_id: value
                    },
                    {
                        'Content-Type': 'application/json'
                    }
                );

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

                if (response.lastSetting) {
                    const byUsage = isVehicle ? response.lastSetting.by_distance : response.lastSetting.by_timePeriodHours;
                    setByDistanceValue(Number(byUsage ?? 0));
                    setByTimePeriodDaysValue(Number(response.lastSetting.by_timePeriodDays ?? 0));
                } else {
                    setByDistanceValue(0);
                    setByTimePeriodDaysValue(0);
                }
            } catch (error: unknown) {
                if ((error as { response?: { status?: number } }).response?.status === 404) {
                    setLastestByDistance('-');
                    setLatestServiceDate('');
                    setByDistanceValue(0);
                    setByTimePeriodDaysValue(0);
                } else {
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

    // สลับหมวดอุปกรณ์ (การ์ด PMPlanCard) — ไม่มีการ router.push ออกจากหน้านี้อีกต่อไป
    const handleSelectFamily = (family: EquipmentFamily) => () => {
        if (family === selectedFamily) return;
        setSelectedFamily(family);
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
                text: 'กรุณาเลือกอุปกรณ์และรายการซ่อมบำรุง',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

        // Apply edited latest values if in editing mode (พฤติกรรมเดิมของ vehicle.tsx)
        if (isVehicle && isEditingLatest && editableLatestDistance) {
            setLastestByDistance(editableLatestDistance);
        }
        if (isVehicle && isEditingLatest && editableLatestDate) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(editableLatestDate)) {
                setLatestServiceDate(editableLatestDate);
            } else {
                const parts = editableLatestDate.split('/');
                if (parts.length === 3) {
                    const [day, month, year] = parts;
                    const convertedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                    setLatestServiceDate(convertedDate);
                }
            }
        }

        setIsSaving(true); // Disable button
        try {
            if (isEditMode) {
                if (!editingRecordId) {
                    throw new Error('Missing editing record ID');
                }

                if (isVehicle) {
                    const latestMileage = (isEditingLatest && editableLatestDistance)
                        ? parseInt(editableLatestDistance)
                        : (lastestByDistance !== '-' ? parseInt(lastestByDistance) : null);

                    let latestDate = latestServiceDate || null;
                    if (isEditingLatest && editableLatestDate) {
                        if (/^\d{4}-\d{2}-\d{2}$/.test(editableLatestDate)) {
                            latestDate = editableLatestDate;
                        } else {
                            const parts = editableLatestDate.split('/');
                            if (parts.length === 3) {
                                const [day, month, year] = parts;
                                latestDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                            }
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

                    if (isEditingLatest && editableLatestDistance) {
                        updatePayload.latest_working_hours = parseInt(editableLatestDistance) || 0;
                    }
                    if (isEditingLatest && editableLatestDate) {
                        updatePayload.latest_serviceDate = editableLatestDate;
                    }
                    if (isEditingLatest && editableLatestDistance) {
                        updatePayload.next_appointment_hours = (parseInt(editableLatestDistance) || 0) + (byDistanceValue || 0);
                    }
                    if (isEditingLatest && editableLatestDate) {
                        const date = new Date(editableLatestDate);
                        const daysToAdd = byTimePeriodDaysValue || Math.floor((new Date().getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
                        date.setDate(date.getDate() + daysToAdd);
                        updatePayload.next_appointmentDate = date.toISOString().split('T')[0];
                    }

                    const updateUrl = `${API_BASE_URL}/v1/pm-plan-machine/update/${editingRecordId}`;
                    const response = await callApi<string>(
                        updateUrl,
                        'POST',
                        updatePayload,
                        {
                            'Content-Type': 'application/json'
                        }
                    );

                    if (isEditingLatest) {
                        if (editableLatestDistance) {
                            setLastestByDistance(editableLatestDistance);
                        }
                        if (editableLatestDate) {
                            setLatestServiceDate(editableLatestDate);
                        }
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
                }
            } else {
                if (isVehicle) {
                    const selectedItem = itemListData.find((item) => item.EquipID === selectedEquipmentId);
                    const latestMileage = (isEditingLatest && editableLatestDistance)
                        ? parseInt(editableLatestDistance)
                        : (lastestByDistance !== '-' ? parseInt(lastestByDistance) : null);

                    let latestDate = latestServiceDate || null;
                    if (isEditingLatest && editableLatestDate) {
                        if (/^\d{4}-\d{2}-\d{2}$/.test(editableLatestDate)) {
                            latestDate = editableLatestDate;
                        } else {
                            const parts = editableLatestDate.split('/');
                            if (parts.length === 3) {
                                const [day, month, year] = parts;
                                latestDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                            }
                        }
                    }

                    const payload = {
                        equipments_id: selectedItem?.id || '',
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
                } else {
                    const selectedItem = itemListData.find((item) => item.id === selectedEquipmentId);
                    const payload = {
                        equipments_id: selectedEquipmentId,
                        EquipID: selectedItem?.EquipID || '',
                        repair_list_id: selectedMaintenanceType,
                        by_timePeriodHours: byDistanceValue || 0,
                        by_timePeriodDays: byTimePeriodDaysValue || 0
                    };

                    await callApi(
                        `${API_BASE_URL}/v1/pm-plan-machine/insert`,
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

    /* บันทึกข้อมูลการตั้งค่าแบบกลุ่ม */
    const handleSaveGroup = async () => {
        if (!groupByDistanceValue || !groupByTimePeriodDaysValue) {
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: 'กรุณากรอกข้อมูลให้ครบถ้วน',
                confirmButtonText: 'ตกลง'
            });
            return;
        }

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
                const updatePayload = isVehicle
                    ? { by_distance: groupByDistanceValue || 0, by_timePeriodDays: groupByTimePeriodDaysValue || 0 }
                    : { by_timePeriodHours: groupByDistanceValue || 0, by_timePeriodDays: groupByTimePeriodDaysValue || 0 };

                // TODO(backend): pm-plan-vehicle-group/update is assumed by analogy with
                // pm-plan-machine-group/update. Needs backend confirmation/creation for ยานพาหนะ.
                const updateUrl = isVehicle
                    ? `${API_BASE_URL}/v1/pm-plan-vehicle-group/update/${editingRecordId}`
                    : `${API_BASE_URL}/v1/pm-plan-machine-group/update/${editingRecordId}`;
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
                const settingPayload = isVehicle
                    ? {
                        equipType_id: selectedEquipmentTypeGroup,
                        equipType_code: selectedEquipTypeCodeGroup,
                        repair_list_id: selectedCategoryFilterGroup,
                        by_distance: groupByDistanceValue || 0,
                        by_timePeriodDays: groupByTimePeriodDaysValue || 0
                    }
                    : {
                        equipType_id: selectedEquipmentTypeGroup,
                        equipType_code: selectedEquipTypeCodeGroup,
                        repair_list_id: selectedCategoryFilterGroup,
                        by_timePeriodHours: groupByDistanceValue || 0,
                        by_timePeriodDays: groupByTimePeriodDaysValue || 0
                    };

                // TODO(backend): pm-plan-vehicle-group/insert is assumed by analogy with
                // pm-plan-machine-group/insert. Needs backend confirmation/creation for ยานพาหนะ.
                const insertUrl = isVehicle
                    ? `${API_BASE_URL}/v1/pm-plan-vehicle-group/insert`
                    : `${API_BASE_URL}/v1/pm-plan-machine-group/insert`;

                await callApi(
                    insertUrl,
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

            setIsEditMode(false);
            setEditingRecordId(null);
            setGroupSelectedMaintenanceType('');
            setGroupByDistanceValue(0);
            setGroupByTimePeriodDaysValue(0);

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
                    pageTitle={"บันทึกเลขไมล์/ชั่วโมงการทำงาน"}
                    pageName={[
                        "บันทึกเลขไมล์/ชั่วโมงการทำงาน",
                        isVehicle ? "บันทึกเลขไมล์" : "บันทึกชั่วโมงการทำงาน"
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
                        subtitle="บันทึกชั่วโมงการทำงาน"
                        imageSrc="/images/machine.svg"
                        imageAlt="Machine"
                        onClick={handleSelectFamily('machine')}
                        className={!isVehicle ? 'active' : ''}
                    />
                    <PMPlanCard
                        title="ยานพาหนะ"
                        subtitle="บันทึกเลขไมล์"
                        imageSrc="/images/vehicles.svg"
                        imageAlt="Vehicles"
                        onClick={handleSelectFamily('vehicle')}
                        className={isVehicle ? 'active' : ''}
                    />
                </div>

                <div className="mt-6">
                    <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
                        <h1 className="flex text-lg dark:text-white/90 border-b pb-4">
                            <div className="flex-1">
                                {isVehicle ? (
                                    <><span className="font-medium">หมวดยานพาหนะ </span></>
                                ) : (
                                    <span className="font-medium">หมวดเครื่องจักรโรงงาน</span>
                                )}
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



                                            {/* คำค้น */}
                                            <div className="md:col-span-4">
                                                <Label className="block text-sm font-medium mb-2">{isVehicle ? 'เลขทะเบียนรถ/เบอร์' : 'เลขที่/อุปกรณ์'}</Label>
                                                <Select2
                                                    value={keysearch}
                                                    onChange={handleSearchItemSelect}
                                                    options={searchItemListOptions}
                                                    fetchOptions={fetchSearchItemOptions}
                                                    isSearchable={true}
                                                    placeholder={isVehicle ? 'ค้นหาทะเบียนรถ/เบอร์รถ' : 'ค้นหาเลขที่/อุปกรณ์'}
                                                    required={false}
                                                    className="!h-11"
                                                />
                                            </div>
                                            {/* วันที่จดบันทึก */}
                                            <div className="md:col-span-3">
                                                <Label className="block text-sm font-medium mb-2">วันที่จดบันทึก</Label>
                                                <div className="h-11">
                                                    <DatePickerCalendar
                                                        value={currentMeterDateFilter}
                                                        onSelect={setCurrentMeterDateFilter}
                                                    />
                                                </div>
                                            </div>

                                            {/* ปุ่มค้นหา */}
                                            <div className="md:col-span-1 flex items-end pb-1">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="primary-root text-white w-full h-[40px]"
                                                    onClick={() => {
                                                        filterRef.current.keysearch = keysearch;
                                                        filterRef.current.selectedCategoryFilter = selectedCategoryFilter;
                                                        filterRef.current.selectedEquipTypeCode = selectedEquipTypeCode;
                                                        filterRef.current.currentMeterDateFilter = currentMeterDateFilter;
                                                        setRefetchTrigger((prev) => prev + 1);
                                                    }}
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
                                    {/* ตารางรายการ */}
                                    <div className="card">
                                        <div className="card-body text-sm">
                                            <h5 className="card-title text-base mb-2">รายการอุปกรณ์</h5>
                                            <DataTable
                                                key={refetchTrigger}
                                                columns={isVehicle ? columns : machineUsageColumns}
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
                                                                    <Image src={isVehicle ? "/images/road_icon.svg" : "/images/time_icon.svg"} alt={isVehicle ? "road" : "Time"} width={48} height={48} />
                                                                    {isVehicle ? 'ตามระยะทาง (กม.)' : 'ตามชั่วโมงการทำงาน (ชม.)'}</span>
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
                                                                        {usageUnitLabel}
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
