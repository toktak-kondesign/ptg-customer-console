import callApi, { API_BASE_URL } from '@/services/api';
import { EquipmentOption, EquipmentsProps } from '@/types/vehicle-receipt';
export class VehicleReceiptApi {
  static async fetchEquipmentOptions(query: string): Promise<EquipmentOption[]> {
    try {
      const url = `${API_BASE_URL}/v1/select/equipTypePM`;
      const response = await callApi<EquipmentOption[]>(
        url,
        'POST',
        {
          pmType: 1,
          search: query || '',
          length: '',
        },
        {
          'Content-Type': 'application/json',
        },
      );
      return response;
    } catch (error) {
      console.error('Error fetching equipment types:', error);
      return [];
    }
  }

  static async fetchEquipments(query: string): Promise<EquipmentsProps[]> {
    try {
      const url = `${API_BASE_URL}/v1/select/equipmentsVehicleReceipt`;
      const response = await callApi<EquipmentsProps[]>(
        url,
        'POST',
        {
          search: query || '',
          length: '',
        },
        {
          'Content-Type': 'application/json',
        },
      );
      return response;
    } catch (error) {
      console.error('Error fetching search equipment options:', error);
      return [];
    }
  }
}
