'use client';
import * as React from "react";
import { Select as SelectAntd } from "antd";
import dayjs from 'dayjs';
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';

interface Props {
    show: boolean;
    onClose: () => void;
    checksheetConfigs: any[];
    handleUpdateConfig: (id: string, field: any, value: any) => void;
    handleDeleteConfig: (id: string) => void;
    handleSaveSettings: () => void;
    hasValidationError: (config: any) => boolean;
    dataFrequency: any[];
    dataAlert: any[];
    selectOptionsFrequency: any[];
    selectOptionsPMScore: any[];
    isLoadingAssignees: boolean;
    assignees: any[];
    setChecksheetConfigs: React.Dispatch<React.SetStateAction<any[]>>;
}

const PMPlanSettingsModal: React.FC<Props> = ({
    show,
    onClose,
    checksheetConfigs,
    handleUpdateConfig,
    handleDeleteConfig,
    handleSaveSettings,
    hasValidationError,
    dataFrequency,
    dataAlert,
    selectOptionsFrequency,
    selectOptionsPMScore,
    isLoadingAssignees,
    assignees,
    setChecksheetConfigs,
}) => {
    if (!show) return null;

    return (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm">
            <div className="w-full max-w-[95%] bg-white dark:bg-gray-800 rounded-lg shadow-xl m-4 max-h-[90vh] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">ข้อมูลเช็คชีท</h3>
                    <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700">
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                <tr>
                                    <th className="px-4 py-3">ชื่อเช็คชีท</th>
                                    <th className="px-4 py-3">ความถี่</th>
                                    <th className="px-4 py-3">แจ้งเตือน</th>
                                    <th className="px-4 py-3">เริ่มต้นตั้งแต่วันที่</th>
                                    <th className="px-4 py-3">ผู้รับผิดชอบ</th>
                                    <th className="px-4 py-3">คะแนน</th>
                                    <th className="px-4 py-3 text-center">ลบ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {checksheetConfigs.map((config) => {
                                    const hasError = hasValidationError(config);
                                    return (
                                        <tr key={config.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                                            <td className="px-4 py-3 font-medium text-gray-900 dark:text-white align-top">
                                                <div className={`${hasError ? 'min-h-[60px]' : ''} flex items-center`}>{config.name}</div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className={hasError ? 'min-h-[60px]' : ''}>
                                                    <select
                                                        value={config.frequency}
                                                        onChange={(e) => {
                                                            handleUpdateConfig(config.id, 'frequency', e.target.value);
                                                            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == e.target.value)?.num_days;
                                                            const optionsAlerts = dataAlert
                                                                .filter((item) => item.alert_num_days < frequencyNumDays)
                                                                .map((item) => ({ value: item.alert_id, label: item.alert_name }));
                                                            setChecksheetConfigs((prev) =>
                                                                prev.map((item) => (item.id == config.id ? { ...item, optionsAlert: optionsAlerts } : item))
                                                            );
                                                        }}
                                                        className={`w-full px-2 py-1 border rounded text-sm dark:bg-gray-700 dark:text-white ${hasError ? 'border-red-500' : 'border-gray-300'}`}
                                                    >
                                                        <option value="">ไม่ระบุ</option>
                                                        {selectOptionsFrequency.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                                    </select>
                                                    {hasError && <p className="text-red-500 text-xs mt-1">ความถี่ต้องไม่น้อยกว่าแจ้งเตือน</p>}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className={hasError ? 'min-h-[60px]' : ''}>
                                                    <select
                                                        value={config.notification}
                                                        onChange={(e) => handleUpdateConfig(config.id, 'notification', e.target.value)}
                                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm dark:bg-gray-700 dark:text-white"
                                                    >
                                                        <option value="ไม่ระบุ">ไม่ระบุ</option>
                                                        {config.optionsAlert.map((opt: any) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                                    </select>
                                                </div>
                                            </td>
                                            <td>
                                                <DatePickerCalendarComponent minDate={dayjs()} onSelect={(date: string) => handleUpdateConfig(config.id, 'startDate', date)} value={config.startDate} />
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <SelectAntd
                                                    value={config.assignee || undefined}
                                                    onChange={(value: string) => handleUpdateConfig(config.id, 'assignee', value)}
                                                    placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                                    className="w-full"
                                                    showSearch
                                                    loading={isLoadingAssignees}
                                                    disabled={isLoadingAssignees}
                                                    getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                                    options={assignees.map(a => ({ value: a.running_no, label: `[${a.emp_code}] - ${a.name}` }))}
                                                />
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className={hasError ? 'min-h-[60px]' : ''}>
                                                    <select
                                                        value={config.pmScore}
                                                        onChange={(e) => handleUpdateConfig(config.id, 'pmScore', e.target.value)}
                                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm dark:bg-gray-700 dark:text-white"
                                                    >
                                                        <option value="">ไม่ระบุ</option>
                                                        {selectOptionsPMScore.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                                    </select>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-center align-top">
                                                <button type="button" onClick={() => handleDeleteConfig(config.id)} className="text-red-600">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 dark:bg-gray-900 font-medium">
                    <button type="button" onClick={onClose} className="px-6 py-2.5 border rounded-lg">ปิด</button>
                    <button type="button" onClick={handleSaveSettings} disabled={checksheetConfigs.some(config => hasValidationError(config))} className="px-6 py-2.5 bg-blue-600 text-white rounded-lg disabled:bg-gray-400">ตกลง</button>
                </div>
            </div>
        </div>
    );
};

export default PMPlanSettingsModal;
