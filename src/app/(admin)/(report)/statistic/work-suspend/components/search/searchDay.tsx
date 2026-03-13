'use client';
import { RepairType, SearchDayParams, select2Option } from '../../types/workSuspend';
import DatepickerSearch from '@/components/form/DatepickerSearch';
import BtnSearch from '@/components/button/btnSearch';
import Label from '@/components/form/Label';
import Select2 from '@/components/ui/select/Select2Api';
import dayjs from 'dayjs';
import { WorkSuspendService } from '../../services/workSuspendService';

interface SearchDayProps {
    searchParams: SearchDayParams;
    setSearchParams: React.Dispatch<React.SetStateAction<SearchDayParams>>;
    onSearch: () => void;
    onReset: () => void;
}

export default function SearchDay({ searchParams, setSearchParams, onSearch, onReset }: SearchDayProps) {
    const fetchOption = async (inputValue: string) => {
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
    };
    const fetchOptionEquipments = async (inputValue: string) => {
        try {
            const data: select2Option[] = await WorkSuspendService.getEquipments(inputValue);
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
    };
    const fetchOptionsuspend_remark = async (inputValue: string) => {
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
    };

    const handleSearch = () => {
        onSearch();
    };

    const handleReset = () => {
        onReset();
    };

    return (
        <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
            <div className="bg-gray-50 border border-gray-100 rounded-md p-8 shadow-sm dark:bg-gray-700 dark:border-gray-600">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <DatepickerSearch
                        label="วันที่พักใบงานเริ่มต้น"
                        defaultDate={searchParams.startDate}
                        onDateChange={(date) => {
                            const d = dayjs(date);
                            setSearchParams(prev => ({
                                ...prev,
                                startDate: d.isValid() ? d.format('YYYY-MM-DD') : ''
                            }));
                        }}
                    />
                    <DatepickerSearch
                        label="วันที่พักใบงานสิ้นสุด"
                        defaultDate={searchParams.endDate}
                        onDateChange={(date) => {
                            const d = dayjs(date);
                            setSearchParams(prev => ({
                                ...prev,
                                endDate: d.isValid() ? d.format('YYYY-MM-DD') : ''
                            }));
                        }}
                    />
                    <div>
                        <Label>ประเภทงานซ่อม</Label>
                        <Select2
                            value={searchParams.repair_type}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, repair_type: value }))}
                            fetchOptions={fetchOption}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>
                    <div>
                        <Label>อุปกรณ์</Label>
                        <Select2
                            value={searchParams.equipment_id}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, equipment_id: value }))}
                            fetchOptions={fetchOptionEquipments}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>
                    <div>
                        <Label>สาเหตุที่พักใบงาน</Label>
                        <Select2
                            value={searchParams.suspend_remark_id}
                            onChange={(value) => setSearchParams(prev => ({ ...prev, suspend_remark_id: value }))}
                            fetchOptions={fetchOptionsuspend_remark}
                            isSearchable={true}
                            placeholder="ทั้งหมด"
                            required={false}
                        />
                    </div>
                </div>
                <BtnSearch onSearch={handleSearch} onReset={handleReset} />
            </div>
        </div>
    )
}
