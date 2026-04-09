import callApi, { API_BASE_URL } from '@/services/api';
import {
  EquipmentOption,
  EquipmentsProps,
  selectProps,
  CustomerOption,
} from '@/types/vehicle-receipt';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';
import { z } from 'zod';
type CheckTheCarConditionType = z.infer<typeof checkTheCarCondition>;

export class VehicleReceiptApi {
  static async saveApi(data: CheckTheCarConditionType): Promise<CheckTheCarConditionType> {
    try {
      const url = `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/save`;
      const response = await callApi<CheckTheCarConditionType>(url, 'POST', data, {
        'Content-Type': 'application/json',
      });
      return response;
    } catch (error) {
      console.error('Error saving vehicle receipt data:', error);
      throw error;
    }
  }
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

  static async fuel_type(query: string): Promise<selectProps[]> {
    try {
      const url = `${API_BASE_URL}/v1/select/fuel_typeVehicleReceipt`;
      const response = await callApi<selectProps[]>(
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
  static async carType(query: string): Promise<selectProps[]> {
    try {
      const url = `${API_BASE_URL}/v1/select/carTypeVehicleReceipt`;
      const response = await callApi<selectProps[]>(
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
  static async fetchCustomer(query: string): Promise<CustomerOption[]> {
    try {
      const url = `${API_BASE_URL}/v1/select/posCustomers`;
      const response = await callApi<selectProps[]>(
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
      console.error('Error fetching search customer options:', error);
      return [];
    }
  }
  static async getById(id: string): Promise<CheckTheCarConditionType> {
    try {
      const url = `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/view/${id}`;
      const response = await callApi<CheckTheCarConditionType>(url, 'GET', null, {
        'Content-Type': 'application/json',
      });
      return response;
    } catch (error) {
      console.error('Error fetching vehicle receipt by ID:', error);
      throw error;
    }
  }
  static async fetchCategory(): Promise<any[]> {
    try {
      const url = `${API_BASE_URL}/v1/pos-cate`;
      const response = await callApi<any[]>(url, 'GET', {
        'Content-Type': 'application/json',
      });
      return response;
    } catch (error) {
      console.error('Error fetching search equipment options:', error);
      return [];
    }
  }
  static async getPrint(id: string): Promise<CheckTheCarConditionType> {
    try {
      const url = `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/print/${id}`;
      const response = await callApi<CheckTheCarConditionType>(url, 'GET', null, {
        'Content-Type': 'application/json',
      });
      return response;
    } catch (error) {
      console.error('Error fetching vehicle receipt print data by ID:', error);
      throw error;
    }
  }
  static async updateCustomerJobs(): Promise<void> {
    try {
      const url = `${API_BASE_URL}/job/ptgposUpdateMember`;
     const response = await callApi<void>(url, 'GET', {
        'Content-Type': 'application/json',
     });
      return response;
    } catch (error) {
      console.error('Error updating customer jobs:', error);
      throw error;
    }
  }
}
