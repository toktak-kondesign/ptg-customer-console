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
    individualFormData: any;
    setIndividualFormData: (value: any) => void;
    selectOptionsEquiptments: any[];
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
    handleToggleIndividualWeekday: (day: string) => void;
    handleSubmitIndividualForm: () => void;
    isIndividualFormValid: () => boolean;
    disabledBtnSaveIndividual: boolean;
}

const IndividualSetupForm: React.FC<Props> = ({
    individualFormData,
    setIndividualFormData,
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
    handleToggleIndividualWeekday,
    handleSubmitIndividualForm,
    isIndividualFormValid,
    disabledBtnSaveIndividual,
}) => {
    return (
        <div className="mt-4 w-full">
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
                        <Select
                            isMulti
                            options={selectOptionsCheckSheet}
                            value={individualFormData.selectedChecksheet}
                            onChange={(selected: any) => {
                                if (selected.length > 3) {
                                    Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ' });
                                    return;
                                }
                                setIndividualFormData((prev: any) => ({ ...prev, selectedChecksheet: selected }));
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
                                    onSelect={(date) => setIndividualFormData((prev: any) => ({ ...prev, startDate: date }))}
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
                                    options={[{ value: '', label: 'ไม่ระบุ' }, ...selectOptionsAlertFormIndividual]}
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
                                size="large"
                                showSearch
                                loading={isLoadingAssignees}
                                disabled={isLoadingAssignees}
                                getPopupContainer={(trigger) => trigger.closest('[class*="fixed"]') || document.body}
                                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                options={assignees.map(a => ({ value: a.running_no, label: a.name }))}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIndividualFormData({
                                selectedEquipment: '',
                                selectedChecksheet: [],
                                enableSchedule: false,
                                startDate: '',
                                frequency: '',
                                notification: '',
                                selectedCompany: '',
                                selectedPart: '',
                                selectedDepartment: '',
                                selectedScore: '0',
                                assignee: '',
                                weekdays: []
                            })}
                            className="px-6 py-2.5"
                        >
                            ล้างข้อมูล
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={handleSubmitIndividualForm}
                            disabled={isIndividualFormValid() || disabledBtnSaveIndividual}
                            className="primary-root text-white px-6 py-2.5 disabled:opacity-50"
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
