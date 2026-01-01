'use client';
import * as React from "react";
import { Select as SelectAntd } from "antd";
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import Label from "@/components/form/Label";
import dayjs from 'dayjs';

interface Props {
    show: boolean;
    onClose: () => void;
    editingPlan: any;
    editFormData: any;
    setEditFormData: React.Dispatch<React.SetStateAction<any>>;
    selectOptionsFrequency: any[];
    selectOptionsAlertFormEdit: any[];
    selectOptionsPMScore: any[];
    isLoadingAssignees: boolean;
    assignees: any[];
    handleSaveEdit: () => void;
    handleToggleEditWeekday: (day: string) => void;
}

const PMPlanEditModal: React.FC<Props> = ({
    show,
    onClose,
    editingPlan,
    editFormData,
    setEditFormData,
    selectOptionsFrequency,
    selectOptionsAlertFormEdit,
    selectOptionsPMScore,
    isLoadingAssignees,
    assignees,
    handleSaveEdit,
    handleToggleEditWeekday,
}) => {
    if (!show || !editingPlan) return null;

    return (
        <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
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
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            เครื่องจักร / อุปกรณ์
                        </label>
                        <input
                            type="text"
                            value={editingPlan.machineName}
                            disabled
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600"
                        />
                    </div>

                    {/* ชื่อเช็คชีท - Disabled */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            ชื่อเช็คชีท
                        </label>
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
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                แจ้งเตือน
                            </label>
                            <select
                                value={editFormData.notification}
                                onChange={(e) => setEditFormData((prev: any) => ({ ...prev, notification: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            >
                                <option value="ไม่ระบุ">ไม่ระบุ</option>
                                {selectOptionsAlertFormEdit.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                คะแนน
                            </label>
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
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                ความถี่ (วัน)
                            </label>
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
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                ผู้รับผิดชอบ
                            </label>
                            <SelectAntd
                                value={editFormData.assignee}
                                onChange={(value: string) => setEditFormData((prev: any) => ({ ...prev, assignee: value }))}
                                placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                className="w-full"
                                size="large"
                                showSearch
                                loading={isLoadingAssignees}
                                disabled={isLoadingAssignees}
                                getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                filterOption={(input, option) =>
                                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                }
                                options={assignees.map(a => ({ value: a.running_no, label: a.name }))}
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
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            เลือกวันที่เริ่มใหม่
                        </label>
                        <DatePickerCalendarComponent
                            minDate={dayjs()}
                            onSelect={(date: string) => setEditFormData((prev: any) => ({ ...prev, newStartDate: date }))}
                            value={editFormData.newStartDate}
                        />
                    </div>

                    <div className="space-y-1">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            วันที่แผนสุดท้ายที่ทำเสร็จ : {editingPlan.startDate}
                        </p>
                        <p className="text-sm text-orange-600">
                            ระบบจะปรับแผน PM รอบถัดไปภายในเวลา 14.30 น. - 16.30 น.
                        </p>
                    </div>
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
                        className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                    >
                        บันทึก
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PMPlanEditModal;
