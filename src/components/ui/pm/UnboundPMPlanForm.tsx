'use client';
import * as React from "react";
import { useState } from "react";
import Select from 'react-select';
import { Select as SelectAntd } from "antd";
import DatePickerCalendarComponent from '@/components/calendar/DatePickerCalendar';
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import Button from "@/components/ui/button/Button";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import callApi from '@/services/api';

interface Option {
    value: any;
    label: string;
}

interface Props {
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
    onSuccess?: () => void;
    dataFrequency: any[];
    dataAlert: any[];
}

const UnboundPMPlanForm: React.FC<Props> = ({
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
    onSuccess,
    dataFrequency,
    dataAlert,
}) => {
    const [unboundFormData, setUnboundFormData] = useState({
        selectedChecksheet: [] as any[],
        enableSchedule: true, // Always true as per original logic
        startDate: '',
        frequency: '',
        notification: '',
        selectedCompany: '',
        selectedPart: '',
        selectedDepartment: '',
        selectedScore: '0',
        assignee: '',
        weekdays: [] as string[]
    });

    const [isMounted, setIsMounted] = useState(false);

    React.useEffect(() => {
        setIsMounted(true);
    }, []);

    const [filteredAlertOptions, setFilteredAlertOptions] = useState<Option[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    React.useEffect(() => {
        if (unboundFormData.frequency !== '') {
            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == unboundFormData.frequency)?.num_days;

            const filterAlert = dataAlert.filter((item) => {
                return item.alert_num_days < frequencyNumDays;
            });

            const optionsAlerts = filterAlert.map((item) => ({
                value: item.alert_id,
                label: item.alert_name
            }));

            setFilteredAlertOptions(optionsAlerts);
        } else {
            setFilteredAlertOptions(selectOptionsAlertFormIndividual);
        }
    }, [unboundFormData.frequency, dataFrequency, dataAlert, selectOptionsAlertFormIndividual]);

    const isUnboundFormValid = () => {
        if (unboundFormData.selectedChecksheet.length === 0 || parseInt(unboundFormData.selectedScore) === 0) {
            return false;
        }
        if (!unboundFormData.startDate || !unboundFormData.frequency || !unboundFormData.notification) {
            return false;
        }
        return true;
    };

    const handleResetFormUnbound = () => {
        setUnboundFormData({
            selectedChecksheet: [],
            enableSchedule: true,
            startDate: '',
            frequency: '',
            notification: '',
            selectedCompany: '',
            selectedPart: '',
            selectedDepartment: '',
            selectedScore: '0',
            assignee: '',
            weekdays: []
        });
    };

    const handleSubmitUnboundForm = async () => {
        if (unboundFormData.selectedChecksheet.length === 0) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกชื่อเช็คชีท' });
            return;
        }

        if (user?.group_level === 5) {
            if (!unboundFormData.selectedCompany) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกบริษัท' });
                return;
            }
            if (!unboundFormData.selectedPart) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกฝ่าย' });
                return;
            }
        }

        const startPlanDate = unboundFormData.startDate || null;
        const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == unboundFormData.frequency);
        const alertSelected = dataAlert.find((alert) => alert.alert_id == unboundFormData.notification);

        const dataCheckSheetConfig = unboundFormData.selectedChecksheet.map((config: any) => ({
            checksheet_id: config?.value,
            frequency_id: frequencySelected?.frequency_id || null,
            frequency_num_days: frequencySelected?.num_days || null,
            alert_id: alertSelected?.alert_id || null,
            alert_num_days: alertSelected?.alert_num_days || null,
            start_plan_date: startPlanDate,
            pm_score: unboundFormData.selectedScore,
            assignee: unboundFormData.assignee || null,
        }));

        const dataReq = {
            EquipDescription: null,
            EquipID: null,
            xVehicleID_c: null,
            plan_status_id: 1, // Active
            checksheet_data: dataCheckSheetConfig,
        };

        setIsSubmitting(true);
        let companyId = unboundFormData.selectedCompany;
        let partId = unboundFormData.selectedPart;
        let departmentId = unboundFormData.selectedDepartment;

        if (user?.group_level !== 5) {
            companyId = user?.company_id || "";
            partId = user?.part_id || "";
        }

        try {
            const response = await callApi<any>('/v1/maintenance-plan/create-plan-pm', 'POST', {
                company_id: companyId,
                part_id: partId,
                department_id: departmentId || null,
                data: [dataReq],
            });

            if (response.status == 200) {
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: 'สร้างแผน PM สำเร็จ',
                }).then(() => {
                    handleResetFormUnbound();
                    if (onSuccess) onSuccess();
                });
            } else {
                Swal.fire({ icon: 'error', title: 'บันทึกไม่สำเร็จ', text: response.message || 'An unknown error occurred' });
            }
        } catch (error: any) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: error.message || 'An exception occurred' });
        } finally {
            setIsSubmitting(false);
        }
    };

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
                            {isMounted && (
                                <Select
                                    instanceId="checksheet-select-unbound"
                                    aria-activedescendant=""
                                    isMulti
                                    options={selectOptionsCheckSheet}
                                    value={unboundFormData.selectedChecksheet}
                                    onChange={(selected: any) => {
                                        if (selected && selected.length > 3) {
                                            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ' });
                                            return;
                                        }
                                        setUnboundFormData((prev: any) => ({ ...prev, selectedChecksheet: selected || [] }));
                                    }}
                                    placeholder="เลือกเช็คชีท..."
                                    className="basic-multi-select w-full"
                                />
                            )}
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
                                        options={[{ value: '', label: 'ไม่ระบุ' }, ...filteredAlertOptions]}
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
                                        options={assignees.map(a => ({ value: a.running_no, label: `[${a.emp_code}] - ${a.name}` }))}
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
                                disabled={!isUnboundFormValid() || isSubmitting}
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
