'use client';
import { useCallback, useRef } from 'react';
import { RepairType, SearchDayParams, select2Option } from '../../types/workSuspend';
import DatepickerSearch from '@/components/form/DatepickerSearch';
import BtnSearch from '@/components/button/btnSearch';
import Label from '@/components/form/Label';
import Select2Persistent from './Select2Persistent';
import { WorkSuspendService } from '../../services/workSuspendService';

export interface SearchDayLabels {
    repair_type: string;
    equipment_id: string;
    suspend_remark_id: string;
    staff_id: string;
}

interface SearchDayProps {
    searchParams: SearchDayParams;
    setSearchParams: React.Dispatch<React.SetStateAction<SearchDayParams>>;
    onSearch: () => void;
    onReset: () => void;
    onLabelsChange?: (labels: SearchDayLabels) => void;
}

export default function SearchDay({ searchParams, setSearchParams, onSearch, onReset, onLabelsChange }: SearchDayProps) {
    const labelsRef = useRef<SearchDayLabels>({ repair_type: '', equipment_id: '', suspend_remark_id: '', staff_id: '' });

    const updateLabel = useCallback((key: keyof SearchDayLabels, label: string) => {
        labelsRef.current = { ...labelsRef.current, [key]: label };
        onLabelsChange?.(labelsRef.current);
    }, [onLabelsChange]);
    const fetchOption = useCallback(async (inputValue: string) => {
        try {
            const data: RepairType[] = await WorkSuspendService.getrepair_type(inputValue);
            return data
                .filter((item) =>
                    item.text.toLowerCase().includes(inputValue.toLowerCase())
                )
                .map((item) => ({
                    value: item.id,
                    label: item.text,
                    is_flagtype: item.is_flagtype
                }));
        } catch {
            return [];
        }
    }, []);
    const fetchOptionEquipments = useCallback(async (inputValue: string) => {
        try {
            const data: select2Option[] = await WorkSuspendService.getEquipments(inputValue);
            const keyword = inputValue.toLowerCase();
            return data
                .filter((item) =>
                    `${item.text} ${item.option?.xVehicleID_c} ${item.option?.Description}`
                        .toLowerCase()
                        .includes(keyword)
                )
                .map((item) => ({
                    value: item.id,
                    label: item.option?.xVehicleID_c + ' || ' + item.option?.Description
                }));
        } catch {
            return [];
        }
    }, []);
    const fetchOptionsuspend_remark = useCallback(async (inputValue: string) => {
        return new Promise<{ value: string; label: string }[]>((resolve) => {
            setTimeout(() => {
                const options = [
                    { value: '1', label: 'รออะไหล่' },
                    { value: '2', label: 'อื่นๆ' },
                ].filter((option) =>
                    option.label.toLowerCase().includes(inputValue.toLowerCase())
                );
                resolve(options);
            }, 300);
        });
    }, []);
    const fetchOptionStaffs = useCallback(async (inputValue: string) => {
        try {
            const data: select2Option[] = await WorkSuspendService.getStaffs(inputValue);
            return data
                .filter((item) =>
                    item.text.toLowerCase().includes(inputValue.toLowerCase())
                )
                .map((item) => ({
                    value: item.id,
                    label: item.text,
                }));
        } catch {
            return [];
        }
    }, []);

    const handleSearch = () => {
        onSearch();
    };

    const handleReset = () => {
        labelsRef.current = { repair_type: '', equipment_id: '', suspend_remark_id: '', staff_id: '' };
        onLabelsChange?.(labelsRef.current);
        onReset();
    };

    return (
        <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
            <div className="bg-gray-50 border border-gray-100 rounded-md p-8 shadow-sm dark:bg-gray-700 dark:border-gray-600">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <DatepickerSearch
                        label="วันที่แจ้งซ่อมเริ่มต้น"
                        defaultDate={searchParams.startDate}
                        formatCallback={(date) => date.format('YYYY-MM-DD')}
                        onDateChange={(date) => {
                            setSearchParams(prev => ({
                                ...prev,
                                startDate: date || ''
                            }));
                        }}
                    />
                    <DatepickerSearch
                        label="วันที่แจ้งซ่อมสิ้นสุด"
                        defaultDate={searchParams.endDate}
                        formatCallback={(date) => date.format('YYYY-MM-DD')}
                        onDateChange={(date) => {
                            setSearchParams(prev => ({
                                ...prev,
                                endDate: date || ''
                            }));
                        }}
                    />
                    <div>
                        <Label>ประเภทงานซ่อม</Label>
                        <Select2Persistent
                            value={searchParams.repair_type}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, repair_type: value }))}
                            onLabelChange={(label) => updateLabel('repair_type', label)}
                            fetchOptions={fetchOption}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>
                    <div>
                        <Label>อุปกรณ์</Label>
                        <Select2Persistent
                            value={searchParams.equipment_id}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, equipment_id: value }))}
                            onLabelChange={(label) => updateLabel('equipment_id', label)}
                            fetchOptions={fetchOptionEquipments}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>

                    <div>
                        <Label>สาเหตุที่พักใบงาน</Label>
                        <Select2Persistent
                            value={searchParams.suspend_remark_id}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, suspend_remark_id: value }))}
                            onLabelChange={(label) => updateLabel('suspend_remark_id', label)}
                            fetchOptions={fetchOptionsuspend_remark}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>
                    <div>
                        <Label>ผู้รับผิดชอบ</Label>
                        <Select2Persistent
                            value={searchParams.staff_id}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, staff_id: value }))}
                            onLabelChange={(label) => updateLabel('staff_id', label)}
                            fetchOptions={fetchOptionStaffs}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>
                    <div className="self-center">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={searchParams.is_suspend_EndDate}
                                onChange={(e) => setSearchParams(prev => ({ ...prev, is_suspend_EndDate: e.target.checked }))}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                ยังอยู่ระหว่างพักใบงาน
                            </span>
                        </label>
                    </div>
                </div>
                <BtnSearch onSearch={handleSearch} onReset={handleReset} />
            </div>
        </div>
    )
}
