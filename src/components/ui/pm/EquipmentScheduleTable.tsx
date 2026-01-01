'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import dayjs from 'dayjs';
import { Select as SelectAntd } from "antd";
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import { CheckSheetConfig, EquipmentSchedule } from "./types";
import Swal from "sweetalert2";
import callApi from "@/services/api";

interface Props {
    equipmentSchedules: EquipmentSchedule[];
    checksheetConfigs: CheckSheetConfig[];
    dataFrequency: any[];
    dataAlert: any[];
    dataEquipType: any[];
    assignees: any[];
    isLoadingAssignees: boolean;
    user: any;
    selectOptionsCompany: any[];
    selectOptionsPart: any[];
    selectOptionsDepartment: any[];
    onSuccess: () => void;
    onBack: () => void;
    setSelectedCompany: (value: string) => void;
    setSelectedPart: (value: string) => void;
    setSelectedDepartment: (value: string) => void;
    selectedCompany: string;
    selectedPart: string;
    selectedDepartment: string;
}

const EquipmentScheduleTable: React.FC<Props> = ({
    equipmentSchedules,
    checksheetConfigs,
    dataFrequency,
    dataAlert,
    dataEquipType,
    assignees,
    isLoadingAssignees,
    user,
    selectOptionsCompany,
    selectOptionsPart,
    selectOptionsDepartment,
    onSuccess,
    onBack,
    setSelectedCompany,
    setSelectedPart,
    setSelectedDepartment,
    selectedCompany,
    selectedPart,
    selectedDepartment
}) => {
    const [isMounted, setIsMounted] = useState(false);
    const [keywordSearch, setKeywordSearch] = useState('');
    const [localSchedules, setLocalSchedules] = useState<EquipmentSchedule[]>(equipmentSchedules);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        setLocalSchedules(equipmentSchedules);
    }, [equipmentSchedules]);

    const handleDateSelect = (date: string, equipmentId: string, checksheetId: string) => {
        setLocalSchedules(prev => prev.map(item => {
            if (item.equipment_id === equipmentId) {
                return {
                    ...item,
                    checksheetDates: {
                        ...item.checksheetDates,
                        [checksheetId]: date
                    }
                };
            }
            return item;
        }));
    };

    const handleAssigneeSelect = (value: string, equipmentId: string, checksheetId: string) => {
        setLocalSchedules(prev => prev.map(item => {
            if (item.equipment_id === equipmentId) {
                return {
                    ...item,
                    checksheetAssignees: {
                        ...item.checksheetAssignees,
                        [checksheetId]: value
                    }
                };
            }
            return item;
        }));
    };

    const handleDeleteSchedule = (equipmentId: string | undefined) => {
        if (!equipmentId) return;
        setLocalSchedules(prev => prev.filter(item => item.equipment_id !== equipmentId));
    };

    const handleSavePlanEquipment = async () => {
        if (user?.group_level === 5) {
            if (!selectedCompany) {
                Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด',
                    text: 'กรุณาเลือกบริษัท',
                });
                return;
            } else if (!selectedPart) {
                Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด',
                    text: 'กรุณาเลือกฝ่าย',
                });
                return;
            }
        }

        let dataReq = localSchedules.map((item: any) => {
            const equipTypeSelected = dataEquipType.find((type) => type.id === item.equip_type_id);

            let dataCheckSheetConfig = checksheetConfigs.map((config) => {
                const startPlanDate = item.checksheetDates[config.id]
                const assinee = item.checksheetAssignees[config.id]
                const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == config.frequency);
                const alertSelected = dataAlert.find((alert) => alert.alert_id == config.notification);

                return {
                    checksheet_id: config?.id,
                    frequency_id: frequencySelected?.frequency_id,
                    frequency_num_days: frequencySelected?.num_days,
                    alert_id: alertSelected?.alert_id,
                    alert_num_days: alertSelected?.alert_num_days,
                    start_plan_date: startPlanDate,
                    pm_score: config.pmScore * 1,
                    assignee: assinee,
                }
            });

            return {
                equip_type_name: item.equip_type_name,
                equipType_code: equipTypeSelected?.code,
                EquipDescription: item.equipment_description,
                EquipID: item.equipment_id,
                xVehicleID_c: item.equipment_vehicle_id,
                equipType_id: equipTypeSelected?.id,
                plan_status_id: 1,
                checksheet_data: dataCheckSheetConfig
            }
        })

        setIsSubmitting(true);
        let companyId = selectedCompany;
        let partId = selectedPart;
        let departmentId = selectedDepartment;

        if (user?.group_level != 5) {
            companyId = user?.company_id || "";
            partId = user?.part_id || "";
        }

        Swal.fire({
            title: 'กำลังบันทึก...',
            text: 'กรุณารอสักครู่',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            },
        });

        try {
            const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
                company_id: companyId,
                part_id: partId,
                department_id: departmentId || null,
                data: dataReq,
            });

            Swal.close();

            if (response.status == 200) {
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: 'สร้างเช็คชีท/สร้างแผน PM สำเร็จ',
                }).then(() => {
                    onSuccess();
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'บันทึกไม่สำเร็จ',
                    text: response.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
                });
            }
        } catch (error: any) {
            Swal.close();
            Swal.fire({
                icon: 'error',
                title: 'เกิดข้อผิดพลาด',
                text: error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="mt-6 bg-yellow-50 border border-orange-100 shadow-md dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    เลือกวันที่เริ่มทำแผน PM
                </h3>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">ค้นหา:</span>
                    <input
                        type="text"
                        placeholder="ค้นหา..."
                        value={keywordSearch}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        onChange={(e) => setKeywordSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex items-center justify-between mb-4 grid grid-cols-1 md:grid-cols-12 gap-4 text-sm">
                {user?.group_level === 5 && (
                    <>
                        <div className="md:col-span-4">
                            <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                            {isMounted && (
                                <Select2
                                    instanceId="company-select-table"
                                    aria-activedescendant=""
                                    options={selectOptionsCompany}
                                    value={selectedCompany}
                                    onChange={setSelectedCompany}
                                    placeholder="เลือกบริษัท"
                                    isSearchable={true}
                                />
                            )}
                        </div>
                        <div className="md:col-span-4">
                            <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                            {isMounted && (
                                <Select2
                                    instanceId="part-select-table"
                                    aria-activedescendant=""
                                    options={selectOptionsPart}
                                    value={selectedPart}
                                    onChange={setSelectedPart}
                                    placeholder="เลือกฝ่าย"
                                    isSearchable={true}
                                />
                            )}
                        </div>
                    </>
                )}
                <div className="md:col-span-4">
                    <Label className="block text-sm font-medium mb-2">แผนก</Label>
                    {isMounted && (
                        <Select2
                            instanceId="dept-select-table"
                            aria-activedescendant=""
                            options={selectOptionsDepartment}
                            value={selectedDepartment}
                            onChange={setSelectedDepartment}
                            placeholder="เลือกแผนก"
                            isSearchable={true}
                        />
                    )}
                </div>
            </div>

            <div className="w-full overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                        <tr>
                            <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                <div className="flex items-center gap-1">
                                    <span>อุปกรณ์</span>
                                </div>
                            </th>
                            <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                <div className="flex items-center gap-1">
                                    <span>ประเภทอุปกรณ์/เครื่องจักร</span>
                                </div>
                            </th>
                            <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                <div className="flex items-center gap-1">
                                    <span>สถานที่ตั้งเครื่องจักร/อุปกรณ์</span>
                                </div>
                            </th>

                            {checksheetConfigs.map((config) => (
                                <th
                                    key={config.id}
                                    scope="col"
                                    className="px-4 py-3 border border-gray-300 dark:border-gray-600 text-center bg-blue-50 dark:bg-blue-900/20"
                                >
                                    {config.name}
                                </th>
                            ))}

                            <th scope="col" className="px-4 py-3 border border-gray-300 dark:border-gray-600" rowSpan={2}>
                                <div className="flex items-center gap-1">ลบ</div>
                            </th>
                        </tr>
                        <tr>
                            {checksheetConfigs.map((config) => (
                                <th
                                    key={`${config.id}-details`}
                                    className="px-4 py-3 border border-gray-300 dark:border-gray-600 text-left bg-blue-50 dark:bg-blue-900/20"
                                >
                                    <div className="text-xs font-normal text-red-600 dark:text-red-400">
                                        ความถี่ : {dataFrequency.find((f) => f.frequency_id == config.frequency)?.frequency_name}
                                    </div>
                                    <div className="text-xs font-normal text-red-600 dark:text-red-400">
                                        แจ้งเตือน : {dataAlert.find((a) => a.alert_id == config.notification)?.alert_name}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800">
                        {localSchedules
                            .filter((equipment) => {
                                if (keywordSearch === '') return true;
                                return (
                                    equipment.equipCode?.toLowerCase().includes(keywordSearch.toLowerCase()) ||
                                    equipment.equipmentType?.toLowerCase().includes(keywordSearch.toLowerCase()) ||
                                    equipment.location?.toLowerCase().includes(keywordSearch.toLowerCase())
                                );
                            })
                            .map((equipment) => (
                                <tr key={equipment.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <td
                                        className="px-4 py-3 border border-gray-300 dark:border-gray-600"
                                        dangerouslySetInnerHTML={{ __html: equipment.equipCode }}
                                    ></td>
                                    <td className="px-4 py-3 border border-gray-300 dark:border-gray-600">
                                        {equipment.equipmentType}
                                    </td>
                                    <td className="px-4 py-3 border border-gray-300 dark:border-gray-600">
                                        {equipment.location}
                                    </td>
                                    {checksheetConfigs.map((config) => {
                                        const storedDate = equipment.checksheetDates[config.id];
                                        const storedAssignee = equipment.checksheetAssignees[config.id];
                                        return (
                                            <td key={config.id} className="px-4 py-3 border border-gray-300 dark:border-gray-600">
                                                <DatePickerCalendarComponent
                                                    minDate={dayjs()}
                                                    onSelect={(date: string) => handleDateSelect(date, equipment.equipment_id!, config.id)}
                                                    value={storedDate}
                                                />
                                                <SelectAntd
                                                    value={storedAssignee || undefined}
                                                    onChange={(value: string) => handleAssigneeSelect(value, equipment.equipment_id!, config.id)}
                                                    placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                                    className="w-full mt-1"
                                                    size="large"
                                                    showSearch
                                                    loading={isLoadingAssignees}
                                                    disabled={isLoadingAssignees}
                                                    getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                                    options={assignees.map(a => ({ value: a.running_no, label: a.name }))}
                                                />
                                            </td>
                                        );
                                    })}
                                    <td className="px-4 py-3 border border-gray-300 dark:border-gray-600">
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteSchedule(equipment.equipment_id)}
                                            className="text-red-600 hover:text-red-700 p-1"
                                            title="ลบรายการ"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                    แสดง 1 ถึง {localSchedules.length} แถว
                </div>
                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                    >
                        ย้อนกลับ
                    </button>
                    <button
                        type="button"
                        onClick={handleSavePlanEquipment}
                        disabled={isSubmitting || localSchedules.length === 0}
                        className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        บันทึก
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EquipmentScheduleTable;
