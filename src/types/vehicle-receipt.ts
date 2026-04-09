import { Control, UseFormRegister, FieldErrors, useWatch, UseFormSetValue } from 'react-hook-form';
import { z } from 'zod';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';
type FormValues = z.infer<typeof checkTheCarCondition>;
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
export interface CustomerOption {
  value: string;
  label: string;
  details: {
    code: string;
    firstname: string;
    lastname: string;
    sex: string;
    address: string;
    district: string;
    province: string;
    zipcode: string;
    phonenumber: string;
    email: string;
  };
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
  updateCustomerInfo?: boolean;
  onUpdateCustomer?: () => void;
  isUpdatingCustomer?: boolean;
  isLoading: boolean;
}

export interface CustomerInfoProps {
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
  errors: FieldErrors<FormValues>;
}
export interface ServiceTypeProps {
  keysearch: string;
  // equipmentsVehicleReceiptOptions: Array<{ value: string; label: string }>;
  onEquipmentsSelect: (value: string) => void;
  onFetchEquipments: (query: string) => Promise<select2Props[]>;
  equipmentsDetail?: EquipmentsProps;
  onVehicleDataChange?: (field: string, value: string | string[]) => void;
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
  errors: FieldErrors<FormValues>;
  refreshEquipmentsKey: number;
  onOpenEquipmentsModal: () => void;
}

// เริ่มสร้างข้อมูลใหม่
export interface select2Props {
  value: string;
  label: string;
}
export interface selectProps {
  id: string;
  text: string;
}
export interface EquipmentsProps {
  EquipID?: string;
  Equipments_id?: string;
  Description?: string;
  xVehicleID_c?: string;
  Brand?: string;
  xBrand_c?: string;
  equipType_code?: string;
  carType_id?: [];
  xFuelType_c?: [];
  xColor_c?: string;
  repair_type_id?: string;
  color_name?: string;
  tire_fl?: number;
  tire_fr?: number;
  tire_rl?: number;
  tire_rr?: number;
  tire_spare?: number;
}
export interface OrderRepairInformationProps {
  onDataChange?: (data: OrderData) => void;
  initialData?: OrderData;
}
export interface OrderData {
  tyre?: tyreDeatil; //ยาง
  alignment?: AlignmentDetail; //ตั้งศูนย์
  tyreInstall?: {
    checked: boolean;
    qty?: number;
    price?: number;
    total?: number;
  }; //ถอดใส่ยาง
  patchType?: PatchType; //ปะยาง
}
export interface tyreDeatil {
  checked: boolean;
  front: {
    size: string;
    brand: string;
    model: string;
    quantity: string;
  };
  rear: {
    size: string;
    brand: string;
    model: string;
    quantity: string;
  };
  qty?: number;
  price?: number;
  total?: number;
}
export interface AlignmentDetail {
  checked: boolean; // เลือกตั้งศูนย์หรือไม่
  type: '2' | '4'; // 2 = ตั้งศูนย์ล้อหน้า, 4 = ตั้งศูนย์ 4 ล้อ
  qty?: number;
  price?: number;
  total?: number;
}
export interface PatchType {
  checked: boolean;
  mushroomprp: boolean; // ดอกเห็ดPRP
  patch: boolean; // แผ่นปะ
  fiber: boolean; // ไยไหม
  qty?: number;
  price?: number;
  total?: number;
}
