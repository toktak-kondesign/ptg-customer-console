import React, { useEffect, useState, useCallback } from 'react';
import Select2 from '@/components/ui/select/Select2ApiPMCar';
import { ServiceTypeProps, selectProps, EquipmentsProps } from '@/types/vehicle-receipt';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
import { useWatch } from 'react-hook-form';

export default function ServiceType({
  register,
  control,
  setValue,
  errors,
  refreshEquipmentsKey,
  onOpenEquipmentsModal,
}: ServiceTypeProps) {
  const [equipmentsOptions, setEquipmentsOptions] = useState<EquipmentsProps[]>([]);
  const [fuelTypesOption, setFuelTypes] = useState<Array<selectProps>>([]);
  const [carTypeOption, setCarType] = useState<Array<selectProps>>([]);
  const fetchEquipments = useCallback(async (query: string) => {
    const data = await VehicleReceiptApi.fetchEquipments(query);
    setEquipmentsOptions(data);
    return data
      .filter((item) => !!item.Equipments_id) // กัน undefined
      .map((item) => ({
        value: item.Equipments_id as string, // ✅ บังคับให้เป็น string
        label: `${item.xVehicleID_c ?? '-'} | ${item.Description ?? ''}`,
      }));
  }, []);
  useEffect(() => {
    fetchEquipments('');
  }, [refreshEquipmentsKey, fetchEquipments]);
  const serviceType = useWatch({
    control,
    name: 'ServiceType',
  });
  const xFuelType =
    useWatch({
      control,
      name: 'ServiceType.equipmentsDetail.xFuelType_c',
    }) || [];
  const carType =
    useWatch({
      control,
      name: 'ServiceType.equipmentsDetail.carType_id',
    }) || [];
  const Equipments_id = serviceType?.Equipments_id || '';

  const handlEquipmentsSelect = (value: string) => {
    const equipmentsSelect = equipmentsOptions.find((item) => item.Equipments_id === value);
    console.log('equipmentsSelect => ', equipmentsSelect);
    setValue(
      'ServiceType',
      {
        Equipments_id: value,
        equipmentsDetail: {
          EquipID: equipmentsSelect?.EquipID ?? '',
          EquipDescription: equipmentsSelect?.Description ?? '',
          xVehicleID_c: equipmentsSelect?.xVehicleID_c ?? '',
          Brand: equipmentsSelect?.Brand ?? '',
          xBrand_c: equipmentsSelect?.xBrand_c ?? '',
          xColor_c: equipmentsSelect?.xColor_c ?? '',
          color_name: equipmentsSelect?.color_name ?? '',
          equipType_code: equipmentsSelect?.equipType_code ?? '',
          xFuelType_c: equipmentsSelect?.xFuelType_c ? [].concat(equipmentsSelect.xFuelType_c) : [],
          carType_id: equipmentsSelect?.carType_id ? [].concat(equipmentsSelect.carType_id) : [],
          tire_fl: equipmentsSelect?.tire_fl ?? 0,
          tire_fr: equipmentsSelect?.tire_fr ?? 0,
          tire_rl: equipmentsSelect?.tire_rl ?? 0,
          tire_rr: equipmentsSelect?.tire_rr ?? 0,
          tire_spare: equipmentsSelect?.tire_spare ?? 0,
        },
      },
      {
        shouldDirty: true,
        // shouldValidate: true,
      },
    );

    // ตั้งค่าลมยางจากข้อมูลทะเบียนรถ
    setValue('carCondition.tirepressure.frontLeft', String(equipmentsSelect?.tire_fl ?? 0));
    setValue('carCondition.tirepressure.frontRight', String(equipmentsSelect?.tire_fr ?? 0));
    setValue('carCondition.tirepressure.rearLeft', String(equipmentsSelect?.tire_rl ?? 0));
    setValue('carCondition.tirepressure.rearRight', String(equipmentsSelect?.tire_rr ?? 0));
    setValue('carCondition.tirepressure.spare', String(equipmentsSelect?.tire_spare ?? 0));
  };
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
  useEffect(() => {
    console.log('errors ServiceType => ', errors);
  }, [errors]);
  return (
    <>
      <>
        <div className="grid grid-cols-12 gap-2 mb-2 pt-2 -mt-2 print:pt-0 print:-mt-2">
          <div className="col-span-12 flex items-center gap-2">
            <div className="flex col-span-8 w-[30ch]">
              <label className="bg-green-600 text-white px-2 py-1 rounded text-[12px] font-bold whitespace-nowrap">
                ประวัติการเข้ารับบริการ
              </label>
              <div className="flex items-center gap-1 text-[12px] w-full">
                <div className="flex gap-2 px-2">
                  <label className="flex items-center gap-1">
                    <input type="radio" value={1} {...register('serviceHistory')} /> เคย
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="radio" value={2} {...register('serviceHistory')} /> ไม่เคย
                  </label>
                </div>
              </div>
            </div>
          </div>
          <div className="col-span-12 flex items-center gap-2">
            <label className="bg-green-600 text-white px-2 py-1 rounded text-[12px] font-bold whitespace-nowrap">
              ทะเบียนรถ
            </label>
            <div className="flex items-center gap-1 text-[12px] w-full">
              <Select2
                value={Equipments_id}
                onChange={handlEquipmentsSelect}
                options={[]}
                fetchOptions={fetchEquipments}
                isSearchable={true}
                onAddNew={onOpenEquipmentsModal}
                placeholder="ค้นหาทะเบียนรถ/เบอร์รถ"
                required={true}
                className="!h-8 !py-0 !text-[11px] !border-b w-full"
                classNameSelect="!h-8 !py-1 !text-[12px] !border-b"
                boxDecorationClass="!h-8 !py-1 !text-[12px] !border-0 !pb-0"
              />
            </div>
          </div>
          <div className="col-span-12 flex items-center gap-2">
            <div className="flex flex-grow gap-1 text-[12px] col-span-4">
              <div className="flex w-[50%] whitespace-nowrap">
                ยี่ห้อรถ
                <input
                  readOnly
                  type="text"
                  {...register('ServiceType.equipmentsDetail.Brand')}
                  className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
                  aria-label="ยี่ห้อรถ"
                />
              </div>
              <div className="flex w-[35%]">
                รุ่น
                <input
                  readOnly
                  type="text"
                  {...register('ServiceType.equipmentsDetail.xBrand_c')}
                  className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
                  aria-label="รุ่น"
                />
              </div>
              <div className="flex w-[20%]">
                สี
                <input
                  readOnly
                  type="text"
                  {...register('ServiceType.equipmentsDetail.color_name')}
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
              {fuelTypesOption.map((row) => (
                <React.Fragment key={row.id}>
                  <input
                    type="checkbox"
                    checked={xFuelType.includes(row.id)}
                    // onChange={(e) => handleFuelTypeChange(row.id, e.target.checked)}
                    readOnly
                    onClick={(e) => {
                      e.preventDefault();
                    }}
                  />
                  {row.text}
                </React.Fragment>
              ))}
            </label>
          </div>
          <div className="col-span-6 flex items-center gap-2">
            <label className="flex items-center gap-1 text-[12px]">
              ประเภทรถ
              {carTypeOption.map((row) => (
                <React.Fragment key={row.id}>
                  <input
                    type="checkbox"
                    checked={carType.includes(row.id)}
                    // onChange={(e) => handleCarTypeChange(row.id, e.target.checked)}
                    readOnly
                    onClick={(e) => {
                      e.preventDefault();
                    }}
                  />
                  {row.text}
                </React.Fragment>
              ))}
            </label>
          </div>
        </div>
      </>
    </>
  );
}
