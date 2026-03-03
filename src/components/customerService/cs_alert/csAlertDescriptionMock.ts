import type { RowData } from "@/components/ui/table/DataTableApi";

export interface CSAlertVehicleInfo {
  vehicleId: string;
  equipmentDescription: string;
  brand?: string;
  currentMileage?: number;
  nextMileage?: number;
  lastServiceDate?: string;
  nextServiceDate?: string;
}

export interface CSAlertCustomerInfo {
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  customerCode?: string;
}

export interface CSAlertServiceHistoryItem {
  date: string;
  mileage?: number;
  serviceType: string;
  note?: string;
  technician?: string;
}

export interface CSAlertDescriptionData {
  vehicle: CSAlertVehicleInfo;
  customer: CSAlertCustomerInfo;
  history: CSAlertServiceHistoryItem[];
}

const toText = (value: unknown, fallback = "-") => {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text.length ? text : fallback;
};

export function buildCSAlertVehicleFromRow(row: RowData): CSAlertVehicleInfo {
  const vehicleId = toText(row.xVehicleID_c);
  const equipmentDescription = toText(row.EquipDescription);

  const currentMileage = typeof row.current_mileage === "number" ? row.current_mileage : undefined;
  const nextMileage = typeof row.next_mileage === "number" ? row.next_mileage : undefined;

  const lastServiceDate = row.csServiceReq_date ? String(row.csServiceReq_date) : undefined;
  const nextServiceDate = row.nextservicedate ? String(row.nextservicedate) : undefined;

  return {
    vehicleId,
    equipmentDescription,
    brand: row.xBrand_c ? String(row.xBrand_c) : row.Brand ? String(row.Brand) : undefined,
    currentMileage,
    nextMileage,
    lastServiceDate,
    nextServiceDate,
  };
}

export function buildCSAlertCustomerFromRow(row: RowData): CSAlertCustomerInfo {
  return {
    customerName: toText(row.posCustomer_name),
    customerPhone: row.posCustomer_phone ? String(row.posCustomer_phone) : undefined,
    customerEmail: row.posCustomer_email ? String(row.posCustomer_email) : undefined,
    customerCode: row.posCustomer_code ? String(row.posCustomer_code) : undefined,
  };
}

export function buildCSAlertHistoryFallback(row: RowData): CSAlertServiceHistoryItem[] {
  const baseMileage = typeof row.current_mileage === "number" ? row.current_mileage : undefined;
  const lastServiceDate = row.csServiceReq_date ? String(row.csServiceReq_date) : undefined;

  return [
    {
      date: lastServiceDate ?? "2026-02-15",
      mileage: baseMileage,
      serviceType: "ตรวจเช็คระยะ",
      note: "เปลี่ยนไส้กรอง / ตรวจสอบระบบเบรก",
      technician: "ช่าง A",
    },
    {
      date: "2025-11-20",
      mileage: baseMileage ? Math.max(0, baseMileage - 5200) : undefined,
      serviceType: "ซ่อมบำรุง",
      note: "ปรับตั้งเครื่อง / ตรวจสภาพยาง",
      technician: "ช่าง B",
    },
    {
      date: "2025-08-03",
      mileage: baseMileage ? Math.max(0, baseMileage - 10300) : undefined,
      serviceType: "เช็คระบบไฟ",
      note: "ตรวจเช็คแบตเตอรี่และไดชาร์จ",
      technician: "ช่าง C",
    },
  ];
}

export function buildCSAlertDescriptionMock(row: RowData): CSAlertDescriptionData {
  const vehicle = buildCSAlertVehicleFromRow(row);
  const customer = buildCSAlertCustomerFromRow(row);
  const history = buildCSAlertHistoryFallback(row);

  return {
    vehicle,
    customer,
    history,
  };
}
