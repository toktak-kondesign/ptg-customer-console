import { useState, useCallback, useMemo } from 'react';
import callApi, { API_BASE_URL } from '@/services/api';

// Types
interface EquipmentOption {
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

interface CarEquipment {
  id: string;
  EquipID: string;
  equipType_code: string;
  Description: string;
  text: string;
}

export const useVehicleReceipt = () => {
  const [equipmentListData, setEquipmentListData] = useState<EquipmentOption[]>([]);
  const [searchCarListData, setSearchCarListData] = useState<CarEquipment[]>([]);
  const [keysearch, setKeysearch] = useState<string>('');

  const fetchEquipmentOptions = useCallback(async (query: string) => {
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

      setEquipmentListData(response);

      return response.map((item) => ({
        value: item.id,
        label: `${item.code} - ${item.text}`,
      }));
    } catch (error) {
      console.error('Error fetching equipment types:', error);
      setEquipmentListData([]);
      return [];
    }
  }, []);

  const fetchSearchCarOptions = useCallback(async (query: string) => {
    try {
      const url = `${API_BASE_URL}/v1/select/equipmentsPMCar`;
      const response = await callApi<CarEquipment[]>(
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

      const uniqueByEquipId = Array.from(
        new Map(response.map((item) => [item.EquipID, item])).values(),
      );

      setSearchCarListData(uniqueByEquipId);

      return uniqueByEquipId.map((item) => ({
        value: item.EquipID,
        label: `${item.text} | ${item.Description}`,
      }));
    } catch (error) {
      console.error('Error fetching search equipment options:', error);
      setSearchCarListData([]);
      return [];
    }
  }, []);

  const searchCarListOptions = useMemo(
    () =>
      searchCarListData.map((item) => ({
        value: item.EquipID,
        label: `${item.text} | ${item.Description}`,
      })),
    [searchCarListData],
  );

  return {
    keysearch,
    setKeysearch,
    equipmentListData,
    searchCarListData,
    searchCarListOptions,
    fetchEquipmentOptions,
    fetchSearchCarOptions,
  };
};
