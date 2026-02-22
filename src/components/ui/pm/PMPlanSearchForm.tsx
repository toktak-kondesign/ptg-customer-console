'use client';
import * as React from "react";
import Label from "@/components/form/Label";
import Select2 from "@/components/ui/select/Select2";
import Button from "@/components/ui/button/Button";

interface Props {
    searchFormData: any;
    setSearchFormData: (value: any) => void;
    selectOptionsCompany: any[];
    selectOptionsPart: any[];
    selectOptionsDepartment: any[];
    selectOptionsEquipType: any[];
    selectOptionsEquipmentsSearch: any[];
    selectOptionsCheckSheet: any[];
    handleSearchCompany: (value: string) => void;
    handleSearchPart: (value: string) => void;
    handleSearchEquipType: (value: string) => void;
    handleSubmitSearch: () => void;
    handleResetFormSearch: () => void;
}

const PMPlanSearchForm: React.FC<Props> = ({
    searchFormData,
    setSearchFormData,
    selectOptionsCompany,
    selectOptionsPart,
    selectOptionsDepartment,
    selectOptionsEquipType,
    selectOptionsEquipmentsSearch,
    selectOptionsCheckSheet,
    handleSearchCompany,
    handleSearchPart,
    handleSearchEquipType,
    handleSubmitSearch,
    handleResetFormSearch,
}) => {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                ค้นหาข้อมูล
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                    <Label className="block text-sm font-medium mb-2">บริษัท</Label>
                    <Select2
                        options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsCompany]}
                        value={searchFormData.company_id}
                        onChange={handleSearchCompany}
                        placeholder="เลือกบริษัท"
                        isSearchable={true}
                    />
                </div>

                <div>
                    <Label className="block text-sm font-medium mb-2">ฝ่าย</Label>
                    <Select2
                        options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsPart]}
                        value={searchFormData.part_id}
                        onChange={handleSearchPart}
                        placeholder="เลือกฝ่าย"
                        isSearchable={true}
                        disabled={!searchFormData.company_id}
                    />
                </div>

                <div>
                    <Label className="block text-sm font-medium mb-2">แผนก</Label>
                    <Select2
                        options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsDepartment]}
                        value={searchFormData.department_id}
                        onChange={(value) => setSearchFormData({ ...searchFormData, department_id: value })}
                        placeholder="เลือกแผนก"
                        isSearchable={true}
                        disabled={!searchFormData.part_id}
                    />
                </div>

                <div>
                    <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                    <Select2
                        options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsEquipType]}
                        value={searchFormData.equip_type_id}
                        onChange={handleSearchEquipType}
                        placeholder="เลือกประเภทอุปกรณ์"
                        isSearchable={true}
                    />
                </div>

                <div>
                    <Label className="block text-sm font-medium mb-2">อุปกรณ์</Label>
                    <Select2
                        options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsEquipmentsSearch]}
                        value={searchFormData.equipment_id}
                        onChange={(value) => setSearchFormData({ ...searchFormData, equipment_id: value })}
                        placeholder="เลือกอุปกรณ์"
                        isSearchable={true}
                    />
                </div>

                <div>
                    <Label className="block text-sm font-medium mb-2">CheckSheet</Label>
                    <Select2
                        options={[{ value: '', label: 'ทั้งหมด' }, ...selectOptionsCheckSheet]}
                        value={searchFormData.checksheet_id}
                        onChange={(value) => setSearchFormData({ ...searchFormData, checksheet_id: value })}
                        placeholder="เลือก CheckSheet"
                        isSearchable={true}
                    />
                </div>

                <div>
                    <Label className="block text-sm font-medium mb-2">สถานะ</Label>
                    <Select2
                        options={[
                            { value: '', label: 'ทั้งหมด' },
                            { value: '1', label: 'ปกติ' },
                            { value: '2', label: 'ปิดแผนงาน' }
                        ]}
                        value={searchFormData.status}
                        onChange={(value) => setSearchFormData({ ...searchFormData, status: value })}
                        placeholder="เลือกสถานะ"
                        isSearchable={false}
                    />
                </div>

                <div />
                <div className="flex justify-end gap-3 items-end lg:col-span-1 md:col-span-2">
                    <Button type="button" variant="primary" onClick={handleSubmitSearch} className="primary-root text-white px-6 py-2.5">
                        <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        ค้นหา
                    </Button>
                    <Button type="button" variant="outline" onClick={handleResetFormSearch} className="px-6 py-2.5 !bg-orange-500 !text-white">
                        ล้างข้อมูล
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default PMPlanSearchForm;
