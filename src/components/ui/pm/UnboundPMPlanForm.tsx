'use client';
import * as React from "react";
import Select from 'react-select';
import { Select as SelectAntd } from "antd";
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import Button from "@/components/ui/button/Button";
import dayjs from "dayjs";
import Swal from "sweetalert2";

interface Props {
    unboundFormData: any;
    setUnboundFormData: (value: any) => void;
    selectOptionsCheckSheet: any[];
    selectOptionsFrequency: any[];
    selectOptionsAlertFormIndividual: any[];
    selectOptionsPMScore: any[];
    isLoadingAssignees: boolean;
    assignees: any[];
    user: any;
    selectOptionsCompany: any[];
    selectOptionsPart: any[];
    selectOptionsDepartment: any[];
    setSelectedCompany: (value: any) => void;
    setSelectedPart: (value: any) => void;
    handleResetFormUnbound: () => void;
    handleSubmitUnboundForm: () => void;
    isUnboundFormValid: () => boolean;
    disabledBtnSaveUnbound: boolean;
}

const UnboundPMPlanForm: React.FC<Props> = ({
    unboundFormData,
    setUnboundFormData,
    selectOptionsCheckSheet,
    selectOptionsFrequency,
    selectOptionsAlertFormIndividual,
    selectOptionsPMScore,
    isLoadingAssignees,
    assignees,
    user,
    selectOptionsCompany,
    selectOptionsPart,
    selectOptionsDepartment,
    setSelectedCompany,
    setSelectedPart,
    handleResetFormUnbound,
    handleSubmitUnboundForm,
    isUnboundFormValid,
    disabledBtnSaveUnbound,
}) => {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                สร้างแผน PM แบบไม่ผูกอุปกรณ์
            </h2>

            <div className="mt-4 w-full">
                <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg">
                    <div className="space-y-6">
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                ชื่อเช็คชีท <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                isMulti
                                options={selectOptionsCheckSheet}
                                value={unboundFormData.selectedChecksheet}
                                onChange={(selected: any) => {
                                    if (selected.length > 3) {
                                        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ' });
                                        return;
                                    }
                                    setUnboundFormData((prev: any) => ({ ...prev, selectedChecksheet: selected }));
                                }}
                                placeholder="เลือกเช็คชีท..."
                                className="basic-multi-select w-full"
                            />
                        </div>

                        <div className="bg-white dark:bg-gray-700 p-6 rounded-lg border border-gray-300 dark:border-gray-600 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <Label className="block text-sm font-medium mb-2">เริ่มต้นตั้งแต่วันที่ <span className="text-red-500">*</span></Label>
                                    <DatePickerCalendarComponent
                                        minDate={dayjs()}
                                        onSelect={(date: string) => setUnboundFormData((prev: any) => ({ ...prev, startDate: date }))}
                                        value={unboundFormData.startDate}
                                    />
                                </div>
                                <div>
                                    <Label className="block text-sm font-medium mb-2">ความถี่ (วัน) <span className="text-red-500">*</span></Label>
                                    <Select2
                                        options={selectOptionsFrequency}
                                        value={unboundFormData.frequency}
                                        onChange={(value) => setUnboundFormData((prev: any) => ({ ...prev, frequency: value }))}
                                        placeholder="เลือกความถี่"
                                    />
                                </div>
                                <div>
                                    <Label className="block text-sm font-medium mb-2">แจ้งเตือน <span className="text-red-500">*</span></Label>
                                    <Select2
                                        options={[{ value: '', label: 'ไม่ระบุ' }, ...selectOptionsAlertFormIndividual]}
                                        value={unboundFormData.notification}
                                        onChange={(value) => setUnboundFormData((prev: any) => ({ ...prev, notification: value }))}
                                        placeholder="เลือกการแจ้งเตือน"
                                    />
                                </div>
                                <div>
                                    <Label className="block text-sm font-medium mb-2">คะแนน <span className="text-red-500">*</span></Label>
                                    <Select2
                                        options={selectOptionsPMScore}
                                        value={unboundFormData.selectedScore}
                                        onChange={(value) => setUnboundFormData((prev: any) => ({ ...prev, selectedScore: value }))}
                                        placeholder="เลือกคะแนน"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                {user?.group_level === 5 && (
                                    <>
                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsCompany}
                                                value={unboundFormData.selectedCompany}
                                                onChange={(value) => {
                                                    setUnboundFormData((prev: any) => ({ ...prev, selectedCompany: value }));
                                                    setSelectedCompany(value);
                                                }}
                                                placeholder="เลือกบริษัท"
                                            />
                                        </div>
                                        <div className="md:col-span-3">
                                            <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                                            <Select2
                                                options={selectOptionsPart}
                                                value={unboundFormData.selectedPart}
                                                onChange={(value) => {
                                                    setUnboundFormData((prev: any) => ({ ...prev, selectedPart: value }));
                                                    setSelectedPart(value);
                                                }}
                                                placeholder="เลือกฝ่าย"
                                            />
                                        </div>
                                    </>
                                )}
                                <div className="md:col-span-3">
                                    <Label className="block text-sm font-medium mb-2">แผนก</Label>
                                    <Select2
                                        options={selectOptionsDepartment}
                                        value={unboundFormData.selectedDepartment}
                                        onChange={(value) => setUnboundFormData((prev: any) => ({ ...prev, selectedDepartment: value }))}
                                        placeholder="เลือกแผนก"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <Label className="block text-sm font-medium mb-2">ผู้รับผิดชอบ</Label>
                                    <SelectAntd
                                        value={unboundFormData.assignee || undefined}
                                        onChange={(value: string) => setUnboundFormData((prev: any) => ({ ...prev, assignee: value }))}
                                        placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                        className="w-full"
                                        showSearch
                                        loading={isLoadingAssignees}
                                        disabled={isLoadingAssignees}
                                        getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                        filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                        options={assignees.map(a => ({ value: a.running_no, label: a.name }))}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <Button type="button" variant="outline" onClick={handleResetFormUnbound} className="px-6 py-2.5">ล้างข้อมูล</Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleSubmitUnboundForm}
                                disabled={!isUnboundFormValid() || disabledBtnSaveUnbound}
                                className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                บันทึก
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UnboundPMPlanForm;
