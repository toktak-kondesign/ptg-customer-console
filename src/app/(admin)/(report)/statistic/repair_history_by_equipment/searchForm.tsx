"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import { Input } from "antd";
import AsyncSelect from "react-select/async";
import { EquipmentOption } from "@/app/(admin)/(maintenance-installation)/repair-service-records/form/[id]/page";
import { SingleValue } from "react-select";

dayjs.extend(buddhistEra);
dayjs.locale("th");

interface ReactSelectOption {
  value: string;
  label: string;
  option?: EquipmentOption;
  is_flagtype?: string | null;
}

export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
  value: string;
}

export interface Option {
  id: string;
  text: string;
}



export default function SearchForm({ onSearch }: { onSearch: (filters: any) => void }) {
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [resetKey, setResetKey] = useState(0);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [isFlagtype, setIsFlagType] = useState("");

  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>({
      id: "all",
      text: "ทั้งหมด",
      option: {} as EquipmentOption,
      value: "all",
      label: "ทั้งหมด"
    } as any);

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/repair_type`,
      "POST",
      {
        search: inputValue,
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
        is_flagtype: item.is_flagtype,
      }));
      callback(options);
    });
  };


  const loadEquipmentOptions = async (
    inputValue: string,
    repairTypeId: string
  ): Promise<Equipment[]> => {
    if (!repairTypeId) return [];
    const data = await callApi<Equipment[]>(
      `${API_BASE_URL}/v1/select/EquipmentsByRepair_list/${repairTypeId}`,
      "POST",
      { search: inputValue, length: "-1" }
    );

    // เพิ่มตัวเลือก 'ทั้งหมด' ไปบนสุด
    const allOption = {
      id: "all",
      text: "ทั้งหมด",
      option: {} as EquipmentOption,
      value: "all",
      label: "ทั้งหมด"
    };

    const mappedData = data.map((item: Equipment) => ({
      ...item,
      value: item.id,
      label: `${item.option.xVehicleID_c} | ${item.text}`,
    }));

    return [allOption, ...mappedData];
  };
  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return [];
    const data = await callApi<any[]>(
      `${API_BASE_URL}/v1/select/repairListByRepairType/${repairTypeId}`,
      "POST"
    );
    setRepairOptions(data);
  };

  const handleResetForm = useCallback(() => {
    setStartDate('');
    setEndDate('');
    setSelectedOptionRepairType(null);
    setEquipmentDetail({
      id: "all",
      text: "ทั้งหมด",
      option: {} as EquipmentOption,
      value: "all",
      label: "ทั้งหมด"
    } as any);
    setRepairOptions([]);
    setIsFlagType("");
    setResetKey(k => k + 1);
    onSearch({});
  }, [onSearch]);

  const handleSubmit = () => {
    onSearch({
      startDate,
      endDate,
      equipmentDetail: equipmentDetail?.value === "all" ? "" : (equipmentDetail?.value || ""),
      equipmentDetailValue: equipmentDetail?.value === "all" ? null : equipmentDetail,
      repairType: selectedOptionRepairType?.value || ""
    });
  };

  // useEffect(() => {
  //   onSearch({
  //     startDate,
  //     endDate,
  //     equipmentDetail: equipmentDetail?.value,
  //     equipmentDetailValue: equipmentDetail
  //   });
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);

  useEffect(() => {
    if (!startDate || !endDate) return;
    if (startDate > endDate) {
      const s = startDate;
      const e = endDate;
      setStartDate(e);
      setEndDate(s);
      setResetKey(k => k + 1);
    }
  }, [startDate, endDate]);

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>ระบุประเภท</label>
            <AsyncSelect<ReactSelectOption, false>
              instanceId="repair-type-select"
              cacheOptions
              defaultOptions
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
              loadOptions={loadRepairTypeOptions}
              onChange={(option) => {
                setSelectedOptionRepairType(option);
                const allOption = {
                  id: "all",
                  text: "ทั้งหมด",
                  option: {} as EquipmentOption,
                  value: "all",
                  label: "ทั้งหมด"
                };
                setEquipmentDetail(allOption as any);
                loadRepairItemOptions(option?.value || "");
                setIsFlagType(option?.is_flagtype || "");
              }}
              value={selectedOptionRepairType}
              placeholder="กรุณาพิมพ์คำค้น"
            />
          </div>

          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>เลขที่/ชื่ออุปกรณ์</label>
            <AsyncSelect
              instanceId="repair-item-select"
              key={selectedOptionRepairType?.value || "no-type"}
              cacheOptions
              defaultOptions={!!selectedOptionRepairType}
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
              loadOptions={(inputValue) =>
                loadEquipmentOptions(
                  inputValue,
                  selectedOptionRepairType?.value || ""
                )
              }
              onChange={setEquipmentDetail}
              value={equipmentDetail}
              placeholder="กรุณาพิมพ์คำค้น"
              isDisabled={!selectedOptionRepairType}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <DatepickerSearch
            key={`start-${resetKey}`}
            label="วันที่เริ่มต้น"
            defaultDate={startDate}
            formatCallback={formatDateToGregorian}
            onDateChange={(date) => {
              setStartDate(date);
            }}
          />
          <DatepickerSearch
            key={`end-${resetKey}`}
            label="วันที่สิ้นสุด"
            defaultDate={endDate}
            formatCallback={formatDateToGregorian}
            onDateChange={(date) => {
              setEndDate(date);
            }}
          />
          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSubmit}
              className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
            >
              ค้นหา
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md transition"
            >
              ล้างค่า
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}
