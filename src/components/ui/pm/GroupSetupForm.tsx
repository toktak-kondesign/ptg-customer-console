'use client';
import * as React from "react";
import Select from 'react-select';
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import Swal from "sweetalert2";

interface Props {
    selectOptionsEquipType: any[];
    selectedEquipmentCategoryValue: any;
    setSelectedEquipmentCategoryValue: (value: any) => void;
    setSelectedEquipmentCategory: (value: any) => void;
    setChecksheetConfigs: (value: any[]) => void;
    selectOptionsCheckSheet: any[];
    selectedChecksheets: any;
    setSelectedChecksheets: (value: any) => void;
    handleOpenSettings: () => void;
}

const GroupSetupForm: React.FC<Props> = ({
    selectOptionsEquipType,
    selectedEquipmentCategoryValue,
    setSelectedEquipmentCategoryValue,
    setSelectedEquipmentCategory,
    setChecksheetConfigs,
    selectOptionsCheckSheet,
    selectedChecksheets,
    setSelectedChecksheets,
    handleOpenSettings,
}) => {
    return (
        <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3">
                    <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
                    <Select
                        options={selectOptionsEquipType}
                        value={selectedEquipmentCategoryValue}
                        onChange={(selected: any) => {
                            setSelectedEquipmentCategoryValue(selected);
                            setSelectedEquipmentCategory(selected?.value);
                            setChecksheetConfigs([]);
                        }}
                        placeholder="เลือกประเภทอุปกรณ์"
                        isSearchable={true}
                    />
                </div>

                <div className="md:col-span-6">
                    <Label className="block text-sm font-medium mb-2">เลือกเช็คชีทอย่างน้อย 1 อย่าง</Label>
                    <Select
                        isMulti
                        options={selectOptionsCheckSheet}
                        value={selectedChecksheets}
                        onChange={(selected: any) => {
                            if (selected && selected.length > 3) {
                                Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด!', text: 'คุณสามารถเลือกเช็คชีทได้ไม่เกิน 3 รายการ' });
                                return;
                            }
                            setSelectedChecksheets(selected || []);
                            setChecksheetConfigs([]);
                        }}
                        placeholder="เลือกเช็คชีท..."
                        className="basic-multi-select w-full"
                    />
                </div>

                <div className="md:col-span-2 flex items-end">
                    <Button variant="outline" size="sm" className="primary-root text-white w-full h-[45px]" onClick={handleOpenSettings}>
                        <svg className="w-5 h-5 mr-1" fill="currentColor" viewBox="0 0 640 640"><path d="M415.9 274.5C428.1 271.2 440.9 277 446.4 288.3L465 325.9C475.3 327.3 485.4 330.1 494.9 334L529.9 310.7C540.4 303.7 554.3 305.1 563.2 314L582.4 333.2C591.3 342.1 592.7 356.1 585.7 366.5L562.4 401.4C564.3 406.1 566 411 567.4 416.1C568.8 421.2 569.7 426.2 570.4 431.3L608.1 449.9C619.4 455.5 625.2 468.3 621.9 480.4L614.9 506.6C611.6 518.7 600.3 526.9 587.7 526.1L545.7 523.4C539.4 531.5 532.1 539 523.8 545.4L526.5 587.3C527.3 599.9 519.1 611.3 507 614.5L480.8 621.5C468.6 624.8 455.9 619 450.3 607.7L431.7 570.1C421.4 568.7 411.3 565.9 401.8 562L366.8 585.3C356.3 592.3 342.4 590.9 333.5 582L314.3 562.8C305.4 553.9 304 540 311 529.5L334.3 494.5C332.4 489.8 330.7 484.9 329.3 479.8C327.9 474.7 327 469.6 326.3 464.6L288.6 446C277.3 440.4 271.6 427.6 274.8 415.5L281.8 389.3C285.1 377.2 296.4 369 309 369.8L350.9 372.5C357.2 364.4 364.5 356.9 372.8 350.5L370.1 308.7C369.3 296.1 377.5 284.7 389.6 281.5L415.8 274.5z" /></svg>
                        ตั้งค่า
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default GroupSetupForm;
