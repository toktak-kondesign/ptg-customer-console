'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import { Select as SelectAntd } from "antd";
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import Label from "@/components/form/Label";
import dayjs from 'dayjs';
import Swal from "sweetalert2";
import callApi from '@/services/api';

interface Option {
    value: any;
    label: string;
}

interface Props {
    show: boolean;
    onClose: () => void;
    editingPlan: any;
    selectOptionsFrequency: Option[];
    selectOptionsPMScore: Option[];
    isLoadingAssignees: boolean;
    assignees: any[];
    dataFrequency: any[];
    dataAlert: any[];
    selectOptionsAlert: Option[];
    onSuccess?: () => void;
}

const PMPlanEditModal: React.FC<Props> = ({
    show,
    onClose,
    editingPlan,
    selectOptionsFrequency,
    selectOptionsPMScore,
    isLoadingAssignees,
    assignees,
    dataFrequency,
    dataAlert,
    selectOptionsAlert,
    onSuccess,
}) => {
    const [editFormData, setEditFormData] = useState({
        frequency: '',
        notification: '',
        weekdays: [] as string[],
        newStartDate: '',
        ckByEquipments_id: '',
        pm_score: '0',
        assignee: '',
        startDate: '',
    });

    const [filteredAlertOptions, setFilteredAlertOptions] = useState<Option[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (show && editingPlan) {
            setEditFormData({
                frequency: editingPlan.frequency_id,
                notification: editingPlan.alert_id,
                weekdays: editingPlan.dayOfRound ? editingPlan.dayOfRound.split(',').map((d: string) => d.trim()) : [],
                newStartDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
                ckByEquipments_id: editingPlan.ckByEquipments_id,
                pm_score: editingPlan.pm_score,
                assignee: editingPlan.assignee,
                startDate: editingPlan.startDate,
            });
        }
    }, [show, editingPlan]);

    useEffect(() => {
        if (editFormData.frequency !== '') {
            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == editFormData.frequency)?.num_days;

            if (frequencyNumDays) {
                const filterAlert = dataAlert.filter((item) => {
                    return item.alert_num_days < frequencyNumDays;
                });

                const optionsAlerts = filterAlert.map((item) => ({
                    value: item.alert_id,
                    label: item.alert_name
                }));

                setFilteredAlertOptions(optionsAlerts);
            } else {
                setFilteredAlertOptions(selectOptionsAlert);
            }
        } else {
            setFilteredAlertOptions(selectOptionsAlert);
        }
    }, [editFormData.frequency, dataFrequency, dataAlert, selectOptionsAlert]);

    const handleToggleEditWeekday = (day: string) => {
        setEditFormData(prev => ({
            ...prev,
            weekdays: prev.weekdays.includes(day)
                ? prev.weekdays.filter(d => d !== day)
                : [...prev.weekdays, day]
        }));
    };

    const handleSaveEdit = async () => {
        const reqBody = {
            ckByEquipments_id: editFormData.ckByEquipments_id,
            frequency_id: parseInt(editFormData.frequency),
            alert_id: parseInt(editFormData.notification),
            start_plan_date: editFormData.newStartDate,
            pm_score: parseInt(editFormData.pm_score),
            assignee: editFormData.assignee,
        };

        setIsSaving(true);
        try {
            const response: any = await callApi(`/v1/maintenance-plan/update-plan-pm`, 'POST', reqBody);
            if (response.status === 200) {
                Swal.fire({
                    title: 'บันทึกสำเร็จ!',
                    text: 'บันทึกสำเร็จ',
                    icon: 'success',
                    showConfirmButton: false,
                    timer: 1500
                }).then(() => {
                    if (onSuccess) onSuccess();
                });
                onClose();
            } else {
                Swal.fire({
                    title: 'บันทึกไม่สำเร็จ!',
                    text: response.message || 'บันทึกไม่สำเร็จ',
                    icon: 'error',
                    showConfirmButton: false,
                    timer: 1500
                });
            }
        } catch (error: any) {
            Swal.fire({
                title: 'เกิดข้อผิดพลาด!',
                text: error.message || 'An unknown error occurred',
                icon: 'error',
                showConfirmButton: false,
                timer: 1500
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (!show || !editingPlan) return null;

    return (
        <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto text-sm">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                        แก้ไขแผน PM
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    {/* เครื่องจักร / อุปกรณ์ - Disabled */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เครื่องจักร / อุปกรณ์
                        </Label>
                        <input
                            type="text"
                            value={editingPlan.machineName}
                            disabled
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600"
                        />
                    </div>

                    {/* ชื่อเช็คชีท - Disabled */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            ชื่อเช็คชีท
                        </Label>
                        <input
                            type="text"
                            value={editingPlan.checksheetName}
                            disabled
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600"
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                เริ่มต้นตั้งแต่วันที่ <span className="text-red-500">*</span>
                            </Label>
                            <DatePickerCalendarComponent
                                minDate={dayjs()}
                                onSelect={(date: string) => setEditFormData((prev: any) => ({ ...prev, startDate: date }))}
                                value={editFormData.startDate}
                            />
                        </div>

                        {/* แจ้งเตือน - Editable */}
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                แจ้งเตือน
                            </Label>
                            <select
                                value={editFormData.notification}
                                onChange={(e) => setEditFormData((prev: any) => ({ ...prev, notification: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            >
                                <option value="ไม่ระบุ">ไม่ระบุ</option>
                                {filteredAlertOptions.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                คะแนน
                            </Label>
                            <select
                                value={editFormData.pm_score}
                                onChange={(e) => setEditFormData((prev: any) => ({ ...prev, pm_score: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            >
                                {selectOptionsPMScore.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                ความถี่ (วัน)
                            </Label>
                            <select
                                value={editFormData.frequency}
                                onChange={(e) => setEditFormData((prev: any) => ({ ...prev, frequency: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            >
                                {selectOptionsFrequency.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                ผู้รับผิดชอบ
                            </Label>
                            <SelectAntd
                                value={editFormData.assignee}
                                onChange={(value: string) => setEditFormData((prev: any) => ({ ...prev, assignee: value }))}
                                placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                className="w-full"
                                showSearch
                                loading={isLoadingAssignees}
                                disabled={isLoadingAssignees}
                                getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                filterOption={(input, option) =>
                                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                }
                                options={assignees.map(a => ({ value: a.running_no, label: `[${a.emp_code}] - ${a.name}` }))}
                            />
                        </div>
                    </div>

                    {(editFormData.frequency === 'ทุกวัน(ยกเว้นเสาร์-อาทิตย์)' || editFormData.frequency === 'ระบุวันในสัปดาห์') && (
                        <div className="flex gap-2 flex-wrap">
                            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
                                <button
                                    key={day}
                                    type="button"
                                    onClick={() => handleToggleEditWeekday(day)}
                                    className={`px-3 py-1 text-xs rounded border ${editFormData.weekdays.includes(day)
                                        ? 'bg-blue-500 text-white border-blue-500'
                                        : 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600'
                                        }`}
                                >
                                    {day}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-sm text-red-600">
                            * ระบบจะลบงานที่ยังไม่เสร็จและวางแผนใหม่ กรุณาเลือกทันที่เริ่มใหม่
                        </p>
                    </div>

                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกวันที่เริ่มใหม่
                        </Label>
                        <DatePickerCalendarComponent
                            minDate={dayjs().add(1, 'day')}
                            onSelect={(date: string) => setEditFormData((prev: any) => ({ ...prev, newStartDate: date }))}
                            value={editFormData.newStartDate}
                        />
                    </div>

                    {/* <div className="space-y-1">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            วันที่แผนสุดท้ายที่ทำเสร็จ : {editingPlan.startDate}
                        </p>
                        <p className="text-sm text-orange-600">
                            ระบบจะปรับแผน PM รอบถัดไปภายในเวลา 14.30 น. - 16.30 น.
                        </p>
                    </div> */}
                </div>

                <div className="flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="button"
                        onClick={handleSaveEdit}
                        disabled={isSaving}
                        className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
                    >
                        บันทึก
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PMPlanEditModal;
