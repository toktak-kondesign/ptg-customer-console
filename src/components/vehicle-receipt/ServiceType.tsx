import React, { useEffect, useState, useCallback } from 'react';
import Select2 from '@/components/ui/select/Select2ApiPMCar';
import { ServiceTypeProps, selectProps } from '@/types/vehicle-receipt';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';

export default function ServiceType({
  keysearch,
  // equipmentsVehicleReceiptOptions,
  onEquipmentsSelect,
  onFetchEquipments,
  equipmentsDetail = {},
  onVehicleDataChange,
}: ServiceTypeProps) {
  const [fuelTypes, setFuelTypes] = useState<Array<selectProps>>([]);
  const [carType, setCarType] = useState<Array<selectProps>>([]);
  const fetchFuelTypes = useCallback(async (query: string) => {
    const data = await VehicleReceiptApi.fuel_type(query);
    setFuelTypes(data);
  }, []);
  const fetchCarType = useCallback(async (query: string) => {
    const data = await VehicleReceiptApi.carType(query);
    setCarType(data);
  }, []);

  useEffect(() => {
    // Fetch fuel types on component mount
    fetchFuelTypes('');
    fetchCarType('');
  }, [fetchFuelTypes, fetchCarType]); // ย้าย useEffect มาหลัง fetchFuelTypes

  const handleCheckboxChange = (field: string, value: string, checked: boolean) => {
    if (!onVehicleDataChange) return;

    // ปรับการตรวจสอบและ type casting
    const fieldValue = equipmentsDetail?.[field as keyof typeof equipmentsDetail];
    const currentValues = Array.isArray(fieldValue) ? fieldValue : [];

    const newValues = checked
      ? [...currentValues, value]
      : currentValues.filter((v) => v !== value);

    onVehicleDataChange(field, newValues);
  };
  const handleInputChange = (field: string, value: string) => {
    if (onVehicleDataChange) {
      onVehicleDataChange(field, value);
    }
  };
  return (
    <>
      <div className="grid grid-cols-12 gap-2 mb-2 pt-2 -mt-2 print:pt-0 print:-mt-2">
        <div className="col-span-12 flex items-center gap-2">
          <div className="flex col-span-8 w-[30ch]">
            <label className="bg-green-600 text-white px-2 py-1 rounded text-[12px] font-bold whitespace-nowrap">
              ทะเบียนรถ
            </label>
            <div className="flex items-center gap-1 text-[12px] w-full">
              <Select2
                value={keysearch}
                onChange={onEquipmentsSelect}
                options={[]}
                fetchOptions={onFetchEquipments}
                isSearchable={true}
                placeholder="ค้นหาทะเบียนรถ/เบอร์รถ"
                required={false}
                className="!h-8 !py-0 !text-[11px] !border-b w-full"
                classNameSelect="!h-8 !py-1 !text-[12px] !border-b"
                boxDecorationClass="!h-8 !py-1 !text-[12px] !border-0 !pb-0"
              />
            </div>
          </div>
          <div className="flex flex-grow gap-1 text-[12px] col-span-4">
            <div className="flex w-[50%] whitespace-nowrap">
              ยี่ห้อรถ
              <input
                type="text"
                value={equipmentsDetail?.Brand || ''}
                onChange={(e) => handleInputChange('brand', e.target.value)}
                className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
                aria-label="ยี่ห้อรถ"
              />
            </div>
            <div className="flex w-[35%]">
              รุ่น
              <input
                type="text"
                value={equipmentsDetail?.xBrand_c || ''}
                onChange={(e) => handleInputChange('model', e.target.value)}
                className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
                aria-label="รุ่น"
              />
            </div>
            <div className="flex w-[20%]">
              สี
              <input
                type="text"
                value={equipmentsDetail?.xColor_c || ''}
                onChange={(e) => handleInputChange('color', e.target.value)}
                className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
                aria-label="สี"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-12 gap-2 mb-2">
        <div className="col-span-6 flex items-center gap-2">
          <label className="flex items-center gap-1 text-[12px]">
            ระบบรถ
            {fuelTypes.map((row) => (
              <React.Fragment key={row.id}>
                <input
                  type="checkbox"
                  checked={equipmentsDetail?.xFuelType_c?.includes(row.id)}
                  onChange={(e) => handleCheckboxChange('xFuelType_c', row.id, e.target.checked)}
                />
                {row.text}
              </React.Fragment>
            ))}
          </label>
        </div>
        <div className="col-span-6 flex items-center gap-2">
          <label className="flex items-center gap-1 text-[12px]">
            ประเภทรถ
            {carType.map((row) => (
              <React.Fragment key={row.id}>
                <input
                  type="checkbox"
                  checked={equipmentsDetail?.carType_id?.includes(row.id)}
                  onChange={(e) => handleCheckboxChange('carType_id', row.id, e.target.checked)}
                />
                {row.text}
              </React.Fragment>
            ))}
          </label>
        </div>
      </div>
    </>
  );
}
