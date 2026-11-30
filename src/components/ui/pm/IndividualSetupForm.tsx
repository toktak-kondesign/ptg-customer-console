'use client';
import * as React from "react";
import { useState, useEffect } from "react";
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
    selectOptionsEquiptments: Option[];
    selectOptionsCheckSheet: Option[];
    selectOptionsFrequency: Option[];
    selectOptionsAlertFormIndividual: Option[];
    selectOptionsPMScore: Option[];
    isLoadingAssignees: boolean;
    assignees: any[];
    user: any;
    selectOptionsCompany: Option[];
    selectOptionsPart: Option[];
    selectOptionsDepartment: Option[];
    setSelectedCompany: (value: any) => void;
    setSelectedPart: (value: any) => void;
    dataEquipments: any[];
    dataFrequency: any[];
    dataAlert: any[];
    onSuccess?: () => void;
}

const IndividualSetupForm: React.FC<Props> = ({
    selectOptionsEquiptments,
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
    dataEquipments,
    dataFrequency,
    dataAlert,
    onSuccess,
}) => {
    const [individualFormData, setIndividualFormData] = useState({
        selectedEquipment: '',
        selectedChecksheet: [] as any[],
        enableSchedule: true, // Based on page.tsx logic where schedule is always required in setup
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

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const [filteredAlertOptions, setFilteredAlertOptions] = useState<Option[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (individualFormData.frequency !== '') {
            const frequencyNumDays = dataFrequency.find((item) => item.frequency_id == individualFormData.frequency)?.num_days;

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
    }, [individualFormData.frequency, dataFrequency, dataAlert, selectOptionsAlertFormIndividual]);

    const isIndividualFormValid = () => {
        if (!individualFormData.selectedEquipment || individualFormData.selectedChecksheet.length === 0 || parseInt(individualFormData.selectedScore) === 0) {
            return false;
        }
        if (!individualFormData.startDate || !individualFormData.frequency || !individualFormData.notification) {
            return false;
        }
        return true;
    };

    const handleToggleIndividualWeekday = (day: string) => {
        setIndividualFormData(prev => ({
            ...prev,
            weekdays: prev.weekdays.includes(day)
                ? prev.weekdays.filter(d => d !== day)
                : [...prev.weekdays, day]
        }));
    };

    const handleResetForm = () => {
        setIndividualFormData({
            selectedEquipment: '',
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

    const handleSubmitIndividualForm = async () => {
        if (!individualFormData.selectedEquipment) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกเครื่องจักร / อุปกรณ์' });
            return;
        }

        if (individualFormData.selectedChecksheet.length === 0) {
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกชื่อเช็คชีท' });
            return;
        }

        if (user?.group_level === 5) {
            if (!individualFormData.selectedCompany) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกบริษัท' });
                return;
            }
            if (!individualFormData.selectedPart) {
                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'กรุณาเลือกฝ่าย' });
                return;
            }
        }

        const equipmentSelected = dataEquipments.find((equipment) => equipment.id === individualFormData.selectedEquipment);
        const startPlanDate = individualFormData.startDate;
        const frequencySelected = dataFrequency.find((frequency) => frequency.frequency_id == individualFormData.frequency);
        const alertSelected = dataAlert.find((alert) => alert.alert_id == individualFormData.notification);

        let dataCheckSheetConfig = individualFormData.selectedChecksheet.map((config: any) => ({
            checksheet_id: config?.value,
            frequency_id: frequencySelected?.frequency_id,
            frequency_num_days: frequencySelected?.num_days,
            alert_id: alertSelected?.alert_id,
            alert_num_days: alertSelected?.alert_num_days,
            start_plan_date: startPlanDate,
            pm_score: individualFormData.selectedScore,
            assignee: individualFormData.assignee,
        }));

        let dataReq = {
            EquipDescription: equipmentSelected?.Description,
            EquipID: equipmentSelected?.EquipID,
            xVehicleID_c: equipmentSelected?.equipment_vehicle_id,
            plan_status_id: 1,
            checksheet_data: dataCheckSheetConfig
        }

        setIsSubmitting(true);
        let companyId = individualFormData?.selectedCompany;
        let partId = individualFormData?.selectedPart;
        let departmentId = individualFormData?.selectedDepartment;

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
                    text: 'สร้างเช็คชีท/สร้างแผน PM สำเร็จ',
                }).then(() => {
                    handleResetForm();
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
        <div className="mt-4 w-full text-sm">
            <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg">
                <div className="space-y-6">
                    <div>
                        <Label className="block text-sm font-medium mb-2">เครื่องจักร / อุปกรณ์ <span className="text-red-500">*</span></Label>
                        <Select2
                            options={selectOptionsEquiptments}
                            value={individualFormData.selectedEquipment}
                            onChange={(value) => setIndividualFormData((prev: any) => ({ ...prev, selectedEquipment: value }))}
                            placeholder="เลือกเครื่องจักร / อุปกรณ์"
                            isSearchable={true}
                        />
                    </div>

                    <div>
                        <Label className="block text-sm font-medium mb-2">ชื่อเช็คชีท <span className="text-red-500">*</span></Label>
                        {isMounted && (
                            <Select
                                instanceId="checksheet-select-individual"
                                aria-activedescendant=""
                                isMulti
                                options={selectOptionsCheckSheet}
                                value={individualFormData.selectedChecksheet}
                                onChange={(selected: any) => {
                                    if (selected && selected.length > 3) {
                                        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ' });
                                        return;
                                    }
                                    setIndividualFormData((prev: any) => ({ ...prev, selectedChecksheet: selected || [] }));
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
                                    onSelect={(date: string) => setIndividualFormData((prev: any) => ({ ...prev, startDate: date }))}
                                    value={individualFormData.startDate}
                                />
                            </div>
                            <div>
                                <Label className="block text-sm font-medium mb-2">ความถี่ (วัน) <span className="text-red-500">*</span></Label>
                                <Select2
                                    options={selectOptionsFrequency}
                                    value={individualFormData.frequency}
                                    onChange={(value) => setIndividualFormData((prev: any) => ({ ...prev, frequency: value }))}
                                    placeholder="เลือกความถี่"
                                />
                            </div>
                            <div>
                                <Label className="block text-sm font-medium mb-2">แจ้งเตือน <span className="text-red-500">*</span></Label>
                                <Select2
                                    options={[{ value: '', label: 'ไม่ระบุ' }, ...filteredAlertOptions]}
                                    value={individualFormData.notification}
                                    onChange={(value) => setIndividualFormData((prev: any) => ({ ...prev, notification: value }))}
                                    placeholder="เลือกการแจ้งเตือน"
                                />
                            </div>
                            <div>
                                <Label className="block text-sm font-medium mb-2">คะแนน <span className="text-red-500">*</span></Label>
                                <Select2
                                    options={selectOptionsPMScore}
                                    value={individualFormData.selectedScore}
                                    onChange={(value) => setIndividualFormData((prev: any) => ({ ...prev, selectedScore: value }))}
                                    placeholder="เลือกคะแนน"
                                />
                            </div>
                        </div>

                        {individualFormData.frequency === 'specify_weekday' && (
                            <div>
                                <Label className="block text-sm font-medium mb-2">กำหนดวันในรอบ <span className="text-red-500">*</span></Label>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { value: 'Monday', label: 'จ' },
                                        { value: 'Tuesday', label: 'อ' },
                                        { value: 'Wednesday', label: 'พ' },
                                        { value: 'Thursday', label: 'พฤ' },
                                        { value: 'Friday', label: 'ศ' },
                                        { value: 'Saturday', label: 'ส' },
                                        { value: 'Sunday', label: 'อา' }
                                    ].map((day) => (
                                        <button
                                            key={day.value}
                                            type="button"
                                            onClick={() => handleToggleIndividualWeekday(day.value)}
                                            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${individualFormData.weekdays.includes(day.value) ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                                        >
                                            {day.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        {user?.group_level === 5 && (
                            <>
                                <div className="md:col-span-3">
                                    <Label className="block text-sm font-medium mb-2">บริษัท <span className="text-red-500">*</span></Label>
                                    <Select2
                                        options={selectOptionsCompany}
                                        value={individualFormData.selectedCompany}
                                        onChange={(value) => {
                                            setIndividualFormData((prev: any) => ({ ...prev, selectedCompany: value }));
                                            setSelectedCompany(value);
                                        }}
                                        placeholder="เลือกบริษัท"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <Label className="block text-sm font-medium mb-2">ฝ่าย <span className="text-red-500">*</span></Label>
                                    <Select2
                                        options={selectOptionsPart}
                                        value={individualFormData.selectedPart}
                                        onChange={(value) => {
                                            setIndividualFormData((prev: any) => ({ ...prev, selectedPart: value }));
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
                                value={individualFormData.selectedDepartment}
                                onChange={(value) => setIndividualFormData((prev: any) => ({ ...prev, selectedDepartment: value }))}
                                placeholder="เลือกแผนก"
                            />
                        </div>
                        <div className="md:col-span-3">
                            <Label className="block text-sm font-medium mb-2">ผู้รับผิดชอบ</Label>
                            <SelectAntd
                                value={individualFormData.assignee || undefined}
                                onChange={(value: string) => setIndividualFormData((prev: any) => ({ ...prev, assignee: value }))}
                                placeholder={isLoadingAssignees ? "กำลังโหลด..." : "กรุณาเลือกผู้รับผิดชอบ"}
                                className="w-full"
                                showSearch
                                loading={isLoadingAssignees}
                                disabled={isLoadingAssignees}
                                getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                options={assignees.map(a => ({
                                    value: a.running_no, label: `[${a.emp_code}] - ${a.name}`
                                }))}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleResetForm}
                            className="px-6 py-2.5"
                        >
                            ล้างข้อมูล
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={handleSubmitIndividualForm}
                            disabled={!isIndividualFormValid() || isSubmitting}
                            className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            บันทึก
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IndividualSetupForm;
