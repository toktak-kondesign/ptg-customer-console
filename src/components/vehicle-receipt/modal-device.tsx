'use client';
import * as React from 'react';
import { useState, useEffect, ChangeEvent } from 'react';
import Swal from 'sweetalert2';
import callApi, { API_BASE_URL } from '@/services/api';
import Button from '@/components/ui/button/Button';
import { showApiErrorAlert } from '@/utils/errorHandler';
import { useAuth } from '@/context/auth/AuthContext';
import Select2 from '@/components/ui/select/Select2Api';

// ✅ put back types (they are used below)
interface SelectOption {
  value: string;
  label: string;
}
interface CarTypeApiResponseItem {
  id: string;
  text: string;
}
interface DeviceTypeApiResponseItem {
  code: string;
  text: string;
}
interface FuelTypeItem {
  id: string;
  text: string;
}
// ✅ add car color response type
interface CarColorApiResponseItem {
  id: string;
  text: string;
}

type ModalDeviceProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

// ✅ minimal payload/state for this modal
type MinimalInsertItem = {
  Description: string; // ชื่อรถ/รายละเอียด
  xVehicleID_c: string; // ทะเบียนรถ
  Brand: string; // ยี่ห้อ
  xBrand_c: string; // รุ่น
  Model: string; // เลขเครื่องยนต์
  carType_id: string; // ประเภทรถ
  xFuelType_c: string; // ระบบรถ (Fuel Type)
  // hidden defaults
  StatusID: string;
  equipType_code: string;
  xColor_c: string; // สี
};

export default function ModalDevice({ open, onClose, onSuccess }: ModalDeviceProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [fuelTypes, setFuelTypes] = useState<FuelTypeItem[]>([]);

  const getInitialFormData = (): MinimalInsertItem => ({
    Description: '',
    xVehicleID_c: '',
    Brand: '',
    xBrand_c: '',
    Model: '',
    carType_id: '',
    xFuelType_c: '',
    StatusID: 'PTG1',
    equipType_code: '',
    xColor_c: '',
  });

  const [formData, setFormData] = useState<MinimalInsertItem>(getInitialFormData());

  const handleClose = () => {
    setIsLoading(false);
    setFuelTypes([]);
    setFormData(getInitialFormData());
    onClose();
  };

  // ✅ reset values when modal open/close toggles
  useEffect(() => {
    setIsLoading(false);
    setFormData(getInitialFormData());
    if (!open) setFuelTypes([]); // optional: clear options on close
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fetchDeviceTypeData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<DeviceTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/equipType`,
        'POST',
        { length: '-1', search: query },
      );
      if (!Array.isArray(res)) return [];
      return res.map((item) => ({ value: item.code, label: `[${item.code}] ${item.text}` }));
    } catch {
      return [];
    }
  };

  const fetchCarTypeData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CarTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/carTypeVehicleReceipt`,
        'POST',
        { length: '-1', search: query },
      );
      if (!Array.isArray(res)) return [];
      return res.map((item) => ({ value: item.id, label: item.text }));
    } catch {
      return [];
    }
  };

  // ✅ add fetch car color options
  const fetchCarColorData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CarColorApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/carColor`,
        'POST',
        { length: '-1', search: query },
      );
      if (!Array.isArray(res)) return [];
      return res.map((item) => ({ value: item.id, label: item.text }));
    } catch {
      return [];
    }
  };

  // ✅ load fuel types (รวม น้ำมัน+แก๊ส) ตอนเปิด modal
  useEffect(() => {
    if (!open) return;

    const run = async () => {
      try {
        const [oil, gas] = await Promise.all([
          callApi<FuelTypeItem[]>(`${API_BASE_URL}/v1/select/fuel_typeVehicleReceipt`, 'POST', {
            search: '',
            groupFuelType: 1,
            length: '',
          }),
          callApi<FuelTypeItem[]>(`${API_BASE_URL}/v1/select/fuel_typeVehicleReceipt`, 'POST', {
            search: '',
            groupFuelType: 2,
            length: '',
          }),
        ]);

        const merged = [...(Array.isArray(oil) ? oil : []), ...(Array.isArray(gas) ? gas : [])];
        // dedupe by id
        const uniq = Array.from(new Map(merged.map((x) => [x.id, x])).values());
        setFuelTypes(uniq);
      } catch (e) {
        console.error('Error loading fuel types:', e);
      }
    };

    run();
  }, [open]);

  // ✅ auto-set required hidden fields when open (ไม่ให้ผู้ใช้กรอก)
  useEffect(() => {
    if (!open) return;

    setFormData((prev) => ({ ...prev, StatusID: prev.StatusID || 'PTG1' }));

    const ensureEquipType = async () => {
      const opts = await fetchDeviceTypeData('');
      const first = opts[0]?.value;
      if (!first) return;
      setFormData((prev) => (prev.equipType_code ? prev : { ...prev, equipType_code: first }));
    };

    ensureEquipType();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }) as MinimalInsertItem);
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }) as MinimalInsertItem);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ✅ required fields from prompt
    if (!formData.Description) return;
    if (!formData.xVehicleID_c) return;
    if (!formData.Brand) return;
    if (!formData.xBrand_c) return;
    if (!formData.Model) return;

    // ✅ hidden required
    if (!formData.StatusID) return;
    if (!formData.equipType_code) return;

    setIsLoading(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([k, v]) => fd.append(k, String(v ?? '')));

      const res = await callApi(`${API_BASE_URL}/v1/devicelist/insertByVehicle`, 'POST', fd);

      if (res) {
        await Swal.fire({
          title: 'สำเร็จ!',
          text: `เพิ่มรายการอุปกรณ์เรียบร้อยแล้ว`,
          icon: 'success',
          showConfirmButton: false,
          timer: 1200,
          timerProgressBar: true,
        });

        onSuccess?.();
        handleClose(); // ✅ reset + close
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">เพิ่มข้อมูลรถ</h2>
          <button
            type="button"
            onClick={handleClose} // ✅ use reset+close
            className="rounded px-2 py-1 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            ปิด
          </button>
        </div>

        <form className="text-sm" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <label htmlFor="Description" className="w-3/12 text-sm font-medium">
                ชื่อรถ/รายละเอียด :<span className="text-red-500"> *</span>
              </label>
              <div className="w-9/12">
                <input
                  id="Description"
                  name="Description"
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={formData.Description}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="xVehicleID_c" className="w-3/12 text-sm font-medium">
                ทะเบียนรถ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-9/12">
                <input
                  id="xVehicleID_c"
                  name="xVehicleID_c"
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={formData.xVehicleID_c}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="Brand" className="w-3/12 text-sm font-medium">
                ยี่ห้อ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-3/12">
                <input
                  id="Brand"
                  name="Brand"
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={formData.Brand}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <label htmlFor="xBrand_c" className="w-2/12 text-sm font-medium text-right">
                รุ่น :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12">
                <input
                  id="xBrand_c"
                  name="xBrand_c"
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={formData.xBrand_c}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="Model" className="w-3/12 text-sm font-medium">
                เลขเครื่องยนต์ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-9/12">
                <input
                  id="Model"
                  name="Model"
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={formData.Model}
                  onChange={handleInputChange}
                  required
                  autoComplete="off"
                />
              </div>
            </div>

            {/* ✅ สีรถ (carColor) */}
            <div className="flex items-center gap-4">
              <label className="w-3/12 text-sm font-medium">สีรถ :</label>
              <div className="w-9/12">
                <Select2
                  value={formData.xColor_c}
                  onChange={(value) => setFormData((prev) => ({ ...prev, xColor_c: value }))}
                  fetchOptions={fetchCarColorData}
                  isSearchable
                  placeholder="เลือกสีรถ"
                  required={false}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="w-3/12 text-sm font-medium">ประเภทรถ :</label>
              <div className="w-9/12">
                <Select2
                  value={formData.carType_id}
                  onChange={(value) => setFormData((prev) => ({ ...prev, carType_id: value }))}
                  fetchOptions={fetchCarTypeData}
                  isSearchable
                  placeholder="เลือกประเภทรถ"
                  required={false}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="xFuelType_c" className="w-3/12 text-sm font-medium">
                ระบบรถ :
              </label>
              <div className="w-9/12">
                <select
                  id="xFuelType_c"
                  name="xFuelType_c"
                  value={formData.xFuelType_c}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-2 px-3 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input"
                >
                  <option value="">เลือกระบบรถ</option>
                  {fuelTypes.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-4 pt-4 border-t">
              <Button
                variant="secondary"
                className="primary-root text-white"
                disabled={isLoading}
                type="submit"
              >
                {isLoading ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
              </Button>
              <Button
                type="button"
                className="bg-red-800 hover:bg-red-600 transition-colors text-white"
                onClick={handleClose} // ✅ use reset+close
                disabled={isLoading}
              >
                ยกเลิก
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
