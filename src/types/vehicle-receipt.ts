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
  onVehicleSelect: (value: string) => void;
  onFetchEquipmentsVehicleReceiptOptions: (query: string) => Promise<any>;
  equipmentsData?: {
    brand?: string;
    model?: string;
    color?: string;
    fuelType?: string[];
    vehicleType?: string[];
  };
  onVehicleDataChange?: (field: string, value: string | string[]) => void;
}

// เริ่มสร้างข้อมูลใหม่
export interface EquipmentsVehicleReceipt {
  id: string;
  EquipID: string;
  equipType_code: string;
  Description: string;
  text: string;
  repair_type_id: string;
}
