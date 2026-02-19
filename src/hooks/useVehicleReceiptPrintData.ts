import { useEffect, useState } from 'react';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';

export function useVehicleReceiptPrintData(id: string) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const res = await VehicleReceiptApi.getPrint(id);
      setData(res);
      setLoading(false);
    }

    fetchData();
  }, [id]);

  return { data, loading };
}
