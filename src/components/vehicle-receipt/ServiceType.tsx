import React from 'react';
import Select2 from '@/components/ui/select/Select2ApiPMCar';
import { ServiceTypeProps } from '@/types/vehicle-receipt';

export default function ServiceType({
  keysearch,
  // equipmentsVehicleReceiptOptions,
  onEquipmentsSelect,
  onFetchEquipmentsVehicleReceiptOptions,
  equipmentsData = {},
  onVehicleDataChange,
}: ServiceTypeProps) {
  const fuelTypes = [
    { id: 'gasoline', label: 'เบนซิน' },
    { id: 'diesel', label: 'ดีเซล' },
    { id: 'hybrid', label: 'ไฮบริด' },
    { id: 'electric', label: 'ไฟฟ้า (EV)' },
  ];

  const vehicleTypes = [
    { id: 'sedan', label: 'รถเก๋ง' },
    { id: 'pickup', label: 'รถกระบะ/รถตู้' },
    { id: 'suv', label: 'รถเอสยูวี' },
  ];

  const handleCheckboxChange = (field: string, value: string, checked: boolean) => {
    if (!onVehicleDataChange) return;

    const currentValues = (equipmentsData[field as keyof typeof equipmentsData] as string[]) || [];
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
                fetchOptions={onFetchEquipmentsVehicleReceiptOptions}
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
                value={equipmentsData.brand || ''}
                onChange={(e) => handleInputChange('brand', e.target.value)}
                className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
              />
            </div>
            <div className="flex w-[35%]">
              รุ่น
              <input
                type="text"
                value={equipmentsData.model || ''}
                onChange={(e) => handleInputChange('model', e.target.value)}
                className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
              />
            </div>
            <div className="flex w-[20%]">
              สี
              <input
                type="text"
                value={equipmentsData.color || ''}
                onChange={(e) => handleInputChange('color', e.target.value)}
                className="w-full border-b border-gray-300 px-1 py-0.75 text-[10px]"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-12 gap-2 mb-2">
        <div className="col-span-6 flex items-center gap-2">
          <label className="flex items-center gap-1 text-[12px]">
            ระบบรถ
            {fuelTypes.map((fuelType) => (
              <React.Fragment key={fuelType.id}>
                <input
                  type="checkbox"
                  checked={(equipmentsData.fuelType || []).includes(fuelType.id)}
                  onChange={(e) => handleCheckboxChange('fuelType', fuelType.id, e.target.checked)}
                />
                {fuelType.label}
              </React.Fragment>
            ))}
          </label>
        </div>
        <div className="col-span-6 flex items-center gap-2">
          <label className="flex items-center gap-1 text-[12px]">
            ประเภทรถ
            {vehicleTypes.map((vehicleType) => (
              <React.Fragment key={vehicleType.id}>
                <input
                  type="checkbox"
                  checked={(equipmentsData.vehicleType || []).includes(vehicleType.id)}
                  onChange={(e) =>
                    handleCheckboxChange('vehicleType', vehicleType.id, e.target.checked)
                  }
                />
                {vehicleType.label}
              </React.Fragment>
            ))}
          </label>
        </div>
      </div>
    </>
  );
}
