import callApi, { API_BASE_URL } from '@/services/api';

// Interface for individual repair service item from API
export interface RepairServiceItem {
  no: number;
  event_id: number;
  Description: string;
  xVehicleID_c: string;
  empCode: string;
  staffName: string;
  pm_status: number;
  latest_mileage: number | null;
  latest_working_hours: number | null;
  next_appointment_hours: number | null;
  latest_serviceDate: string;
  next_appointment_mileage: number | null;
  next_appointmentDate: string;
  details: string;
  repair_list_name: string;
  repair_type_id: string;
  repair_type_name: string;
  event_id_hash: string;
  pm_status_name: string;
}

// Interface for API response
export interface RepairServiceWaitingResponse {
  total: number;
  perPage: string;
  page: string;
  data: RepairServiceItem[];
}

// Interface for grouped maintenance item
export interface MaintenanceItem {
  event_id: number;
  event_id_hash: string;
  repair_list_name: string;
  pm_status: number;
  pm_status_name: string;
  latest_mileage: number | null;
  latest_working_hours: number | null;
  next_appointment_hours: number | null;
  latest_serviceDate: string;
  next_appointment_mileage: number | null;
  next_appointmentDate: string;
  details: string;
}

// Interface for grouped equipment data
export interface GroupedEquipmentData {
  Description: string;
  xVehicleID_c: string;
  empCode: string;
  staffName: string;
  repair_type_id: string;
  repair_type_name: string;
  maintenanceItems: MaintenanceItem[];
  totalItems: number;
}

// Interface for Line notification payload
export interface LineNotificationPayload {
  equipment: string;
  vehicleId: string;
  staffName: string;
  maintenanceList: string[];
  totalItems: number;
}

// Fetch repair service waiting list from API
export const fetchRepairServiceWaitingList = async (params: {
  page?: number;
  perPage?: number;
  order?: string;
  sort?: 'asc' | 'desc';
  repair_list_id?: string;
  equipType_code?: string;
  search?: string;
}): Promise<RepairServiceWaitingResponse> => {
  const query = new URLSearchParams({
    page: (params.page || 1).toString(),
    perPage: (params.perPage || 10).toString(),
    order: params.order || '',
    sort: params.sort || 'asc',
    repair_list_id: params.repair_list_id || '',
    equipType_code: params.equipType_code || '',
    search: params.search || '',
  });

  const response = await callApi<RepairServiceWaitingResponse>(
    `${API_BASE_URL}/v1/repair-service-waiting/list?${query.toString()}`
  );

  return response;
};

// Group repair service data by equipment
export const groupRepairServiceByEquipment = (
  data: RepairServiceItem[]
): GroupedEquipmentData[] => {
  const groupedMap = new Map<string, GroupedEquipmentData>();

  data.forEach((item) => {
    // Create unique key for each equipment (Description + xVehicleID_c)
    const equipmentKey = `${item.Description}_${item.xVehicleID_c}`;

    if (!groupedMap.has(equipmentKey)) {
      // Create new group for this equipment
      groupedMap.set(equipmentKey, {
        Description: item.Description,
        xVehicleID_c: item.xVehicleID_c,
        empCode: item.empCode,
        staffName: item.staffName,
        repair_type_id: item.repair_type_id,
        repair_type_name: item.repair_type_name,
        maintenanceItems: [],
        totalItems: 0,
      });
    }

    // Add maintenance item to the group
    const group = groupedMap.get(equipmentKey)!;
    group.maintenanceItems.push({
      event_id: item.event_id,
      event_id_hash: item.event_id_hash,
      repair_list_name: item.repair_list_name,
      pm_status: item.pm_status,
      pm_status_name: item.pm_status_name,
      latest_mileage: item.latest_mileage,
      latest_working_hours: item.latest_working_hours,
      next_appointment_hours: item.next_appointment_hours,
      latest_serviceDate: item.latest_serviceDate,
      next_appointment_mileage: item.next_appointment_mileage,
      next_appointmentDate: item.next_appointmentDate,
      details: item.details,
    });
    group.totalItems = group.maintenanceItems.length;
  });

  return Array.from(groupedMap.values());
};

// Format grouped data for Line notification
export const formatForLineNotification = (
  groupedData: GroupedEquipmentData[]
): LineNotificationPayload[] => {
  return groupedData.map((equipment) => ({
    equipment: equipment.Description,
    vehicleId: equipment.xVehicleID_c,
    staffName: equipment.staffName,
    maintenanceList: equipment.maintenanceItems.map(
      (item) => item.repair_list_name
    ),
    totalItems: equipment.totalItems,
  }));
};

// Fetch and group repair service waiting list
export const fetchAndGroupRepairServiceWaitingList = async (params: {
  page?: number;
  perPage?: number;
  order?: string;
  sort?: 'asc' | 'desc';
  repair_list_id?: string;
  equipType_code?: string;
  search?: string;
}): Promise<{
  groupedData: GroupedEquipmentData[];
  lineNotificationPayload: LineNotificationPayload[];
  total: number;
  page: string;
  perPage: string;
}> => {
  const response = await fetchRepairServiceWaitingList(params);
  const groupedData = groupRepairServiceByEquipment(response.data);
  const lineNotificationPayload = formatForLineNotification(groupedData);

  return {
    groupedData,
    lineNotificationPayload,
    total: response.total,
    page: response.page,
    perPage: response.perPage,
  };
};
