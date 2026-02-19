import React from 'react'
import { EquipmentsType } from '@/types/vehicle-receipt-print';
type props = {
    Equipments: EquipmentsType
}
export default function CarInfo({ Equipments }: props) {
    return (
        <>
            <div className="grid grid-cols-12 gap-2 mb-2 pt-2 -mt-2 print:pt-0 print:mt-4">
                <div className="col-span-12 flex items-center gap-2">
                    <div className="flex col-span-8 w-[30ch]">
                        <label className="bg-green-600 text-white px-2 py-1 rounded text-[12px] font-bold whitespace-nowrap">
                            ทะเบียนรถ
                        </label>
                        <span className="!text-[11px] !border-b w-full px-2">{Equipments?.xVehicleID_c}</span>
                    </div>
                    <div className="flex flex-grow gap-1 text-[12px] col-span-4">
                        <div className="flex w-[50%] whitespace-nowrap">
                            ยี่ห้อรถ
                            <span className="!text-[11px] !border-b w-full px-2">{Equipments?.Brand}</span>
                        </div>
                        <div className="flex w-[35%]">
                            รุ่น
                            <span className="!text-[11px] !border-b w-full px-2">{Equipments?.xBrand_c}</span>
                        </div>
                        <div className="flex w-[20%]">
                            สี
                            <span className="!text-[11px] !border-b w-full px-2">{Equipments?.color_name}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-12 gap-2 mb-2">
                <div className="col-span-6 flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[12px]">
                        ระบบรถ
                        {Equipments?.xFuelType.map((fuel) => (
                            <span key={fuel.fuel_type_id} className="flex items-center gap-1">
                                <input type="checkbox" checked={fuel.isChecked} readOnly />
                                {fuel.type_name}
                            </span>
                        ))}
                    </label>
                </div>
                <div className="col-span-6 flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[12px]">
                        ประเภทรถ
                        {Equipments?.carType.map((fuel) => (
                            <span key={fuel.carType_id} className="flex items-center gap-1">
                                <input type="checkbox" checked={fuel.isChecked} readOnly />
                                {fuel.carType_name}
                            </span>
                        ))}
                    </label>
                </div>
            </div>
        </>
    )
}
