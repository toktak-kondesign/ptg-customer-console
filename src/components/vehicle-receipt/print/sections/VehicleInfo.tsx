import React from 'react'
import { CarInspectionType, Quotation, CheckList_value } from '@/types/vehicle-receipt-print';
import CarInspection from './Vehicle/CarInspection';
import ServiceList from './Vehicle/ServiceList';
import ServiceSections from './Vehicle/ServiceSections';

type Props = {
    VehicleData: {
        CarInspectionData: CarInspectionType
        Quotation: Quotation
        CheckList_value: CheckList_value
        is_consent_to_check: boolean
        is_sefety_check: boolean
        is_consent_to_use: boolean
    }
}

export default function VehicleInfo({ VehicleData }: Props) {
    return (
        <div>
            <div className="grid grid-cols-12 gap-1">
                {/* Left Column - Vehicle Diagram */}
                <div className="col-span-7 flex flex-col gap-1">
                    <CarInspection CarInspectionData={VehicleData?.CarInspectionData} />

                    <div className="flex items-center gap-1 text-[12px] mb-0">
                        <input type="checkbox" readOnly checked={VehicleData?.is_consent_to_check} /> ยินยอมให้ตรวจเช็กห้องโดยสารและห้องเครื่องยนต์ (ข้อ 1-25)
                    </div>
                    <div className="flex items-center gap-1 text-[12px] mt-0">
                        <input type="checkbox" readOnly checked={VehicleData?.is_sefety_check} /> ไม่ทำ Safety Check (เฉพาะข้อ 1-9)
                    </div>
                    {/* Middle Column - Service List */}
                    <div className="flex-1">
                        <ServiceList Data={VehicleData?.CheckList_value} />
                    </div>
                    {/* Note */}
                    <div className="bg-green-600 text-white p-1 text-[10px]">
                        <div className="flex items-start gap-2">
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={VehicleData?.is_consent_to_use} /> ยินยอมให้ใช้ข้อมูลส่วนบุคคลของท่านเพื่อประโยชน์
                                ต่อการรับประกันการบริการและสิทธิประโยชน์ทางการตลาด
                            </label>
                            {/* <label className="flex items-center gap-1 mx-1 whitespace-nowrap">
                                <input type="checkbox" /> ไม่ยินยอม
                            </label> */}
                        </div>
                    </div>
                </div>
                {/* Right Column - Service Sections with Price Columns */}
                <ServiceSections quotation={VehicleData?.Quotation} />

            </div>
        </div>
    )
}
