'use client';
import * as React from "react";
import dayjs from 'dayjs';
import { Select as SelectAntd } from "antd";
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import { CheckSheetConfig, EquipmentSchedule } from "./types";

interface Props {
    equipmentSchedules: EquipmentSchedule[];
    keywordSearchPlanPm: string;
    setKeywordSearchPlanPm: (value: string) => void;
    checksheetConfigs: CheckSheetConfig[];
    dataFrequency: any[];
    dataAlert: any[];
    handleDateSelect: (date: string, equipmentId: string, checksheetId: string) => void;
    handleAssigneeSelect: (value: string, equipmentId: string, checksheetId: string) => void;
    handleDeleteSchedule: (equipmentId: string | undefined) => void;
    assignees: any[];
    isLoadingAssignees: boolean;
    user: any;
    selectOptionsCompany: any[];
    selectOptionsPart: any[];
    selectOptionsDepartment: any[];
    selectedCompany: string;
    selectedPart: string;
    selectedDepartment: string;
    setSelectedCompany: (value: string) => void;
    setSelectedPart: (value: string) => void;
    setSelectedDepartment: (value: string) => void;
}

const EquipmentScheduleTable: React.FC<Props> = ({
    equipmentSchedules,
    keywordSearchPlanPm,
    setKeywordSearchPlanPm,
    checksheetConfigs,
    dataFrequency,
    dataAlert,
    handleDateSelect,
    handleAssigneeSelect,
    handleDeleteSchedule,
    assignees,
    isLoadingAssignees,
    user,
    selectOptionsCompany,
    selectOptionsPart,
    selectOptionsDepartment,
    selectedCompany,
    selectedPart,
    selectedDepartment,
    setSelectedCompany,
    setSelectedPart,
    setSelectedDepartment,
}) => {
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
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        onChange={(e) => setKeywordSearchPlanPm(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex items-center justify-between mb-4 grid grid-cols-1 md:grid-cols-12 gap-4 text-sm">
                {user?.group_level === 5 && (
                    <>
                        <div className="md:col-span-4">
                            <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                            <Select2
                                options={selectOptionsCompany}
                                value={selectedCompany}
                                onChange={setSelectedCompany}
                                placeholder="เลือกบริษัท"
                                isSearchable={true}
                            />
                        </div>
                        <div className="md:col-span-4">
                            <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                            <Select2
                                options={selectOptionsPart}
                                value={selectedPart}
                                onChange={setSelectedPart}
                                placeholder="เลือกฝ่าย"
                                isSearchable={true}
                            />
                        </div>
                    </>
                )}
                <div className="md:col-span-4">
                    <Label className="block text-sm font-medium mb-2">แผนก</Label>
                    <Select2
                        options={selectOptionsDepartment}
                        value={selectedDepartment}
                        onChange={setSelectedDepartment}
                        placeholder="เลือกแผนก"
                        isSearchable={true}
                    />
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
                        {equipmentSchedules
                            .filter((equipment) => {
                                if (keywordSearchPlanPm === '') return true;
                                return (
                                    equipment.equipCode?.toLowerCase().includes(keywordSearchPlanPm.toLowerCase()) ||
                                    equipment.equipmentType?.toLowerCase().includes(keywordSearchPlanPm.toLowerCase()) ||
                                    equipment.location?.toLowerCase().includes(keywordSearchPlanPm.toLowerCase())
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
        </div>
    );
};

export default EquipmentScheduleTable;
