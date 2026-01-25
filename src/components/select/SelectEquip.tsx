'use client';
import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { SingleValue } from 'react-select';
import callApi, { API_BASE_URL } from '@/services/api';

// Dynamic import AsyncSelect with SSR disabled to fix hydration mismatch
const AsyncSelect = dynamic(() => import('react-select/async'), {
  ssr: false,
  loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});

type ReactSelectOption = { value: string; label: string };

interface SelectEquipProps {
  value: SingleValue<ReactSelectOption>;
  onChange: (option: SingleValue<ReactSelectOption>) => void;
  repairTypeId?: string | null;
}

const loadEquipOptions = (
  repairTypeId: string | null | undefined
) => (
  inputValue: string,
  callback: (options: ReactSelectOption[]) => void
) => {
  if (!repairTypeId) {
    callback([]);
    return;
  }

  callApi<ReactSelectOption[]>(
    `${API_BASE_URL}/v1/select/PJEquipmentsByRepair_list/${repairTypeId}`,
    'POST',
    { search: inputValue, length: "-1" }
  ).then((data) => {
    const options = data.map((item: any) => ({
      value: item.id,
      label: item.text,
    }));
    callback(options);
  }).catch(() => {
    callback([]);
  });
};

const SelectEquip: React.FC<SelectEquipProps> = ({ value, onChange, repairTypeId }) => {
  // Reset value when repairTypeId changes
  useEffect(() => {
    if (!repairTypeId) {
      onChange(null);
    }
  }, [repairTypeId, onChange]);

  return (
    <AsyncSelect
      key={repairTypeId || 'no-repair-type'} // Force re-render when repairTypeId changes
      instanceId="equip-select"
      cacheOptions
      defaultOptions
      loadOptions={loadEquipOptions(repairTypeId)}
      onChange={(option) => {
        const selectedOption = (option ?? null) as SingleValue<ReactSelectOption>;
        onChange(selectedOption);
      }}
      value={value ?? null}
      placeholder="ทั้งหมด"
      isClearable={true}
      isDisabled={!repairTypeId}
      menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
      styles={{
        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
        menu: (base) => ({ ...base, zIndex: 9999 }),
      }}
    />
  );
};

export default SelectEquip;
