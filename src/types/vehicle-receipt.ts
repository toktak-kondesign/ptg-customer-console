export interface VehicleDetail {
  equipType_code: string;
  id: number;
  equipments_id: string;
  EquipID: string;
  repair_list_id: string;
  by_distance: number;
  by_timePeriodDays: number;
  latest_mileage?: number;
  latest_serviceDate?: string;
}

export interface EquipmentOption {
  id: string;
  code: string;
  text: string;
  repair_type: string;
  repair_list: Array<{
    running_no: number;
    repair_list_id: string;
    repair_list_name: string;
  }>;
}

export interface CarEquipment {
  id: string;
  EquipID: string;
  equipType_code: string;
  Description: string;
  text: string;
}

export interface ZoomProps {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onSave: () => void;
  onSaveDraft: () => void;
}

export interface ServiceTypeProps {
  keysearch: string;
  // equipmentsVehicleReceiptOptions: Array<{ value: string; label: string }>;
  onEquipmentsSelect: (value: string) => void;
  onFetchEquipments: (query: string) => Promise<select2Props[]>;
  equipmentsDetail?: EquipmentsProps;
  onVehicleDataChange?: (field: string, value: string | string[]) => void;
}

// เริ่มสร้างข้อมูลใหม่
export interface select2Props {
  value: string;
  label: string;
}
export interface EquipmentsProps {
  EquipID?: string;
  Description?: string;
  xVehicleID_c?: string;
  Brand?: string;
  xBrand_c?: string;
  equipType_code?: string;
  xFuelType_c?: string;
  xColor_c?: string;
  repair_type_id?: string;

  fuelTypes?: string[];
  vehicleTypes?: string[];
}
