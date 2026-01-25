'use client';
import React from 'react';
import dynamic from 'next/dynamic';
import type { SingleValue } from 'react-select';
import callApi, { API_BASE_URL } from '@/services/api';

// Dynamic import AsyncSelect with SSR disabled to fix hydration mismatch
const AsyncSelect = dynamic(() => import('react-select/async'), {
  ssr: false,
  loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});

type ReactSelectOption = { value: string; label: string };

interface SelectRepairTypeProps {
  value: SingleValue<ReactSelectOption>;
  onChange: (option: SingleValue<ReactSelectOption>) => void;
}

const loadRepairTypeOptions = (
  inputValue: string,
  callback: (options: ReactSelectOption[]) => void
) => {
  callApi<any[]>(
    `${API_BASE_URL}/v1/select/repair_type`,
    'POST',
    {
      search: inputValue,
      is_flagtype: 3,
    }
  ).then((data) => {
    const options: ReactSelectOption[] = data.map((item: any) => ({
      value: item.id,
      label: item.text,
    }));
    callback(options);
  }).catch(() => {
    callback([]);
  });
};

const SelectRepairType: React.FC<SelectRepairTypeProps> = ({ value, onChange }) => {
  return (
    <AsyncSelect
      instanceId="repair-type-select"
      cacheOptions
      defaultOptions
      loadOptions={loadRepairTypeOptions}
      onChange={(option) => {
        const selectedOption = (option ?? null) as SingleValue<ReactSelectOption>;
        onChange(selectedOption);
      }}
      value={value ?? null}
      placeholder="กรุณาพิมพ์คำค้น"
      isClearable={true}
      menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
      styles={{
        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
        menu: (base) => ({ ...base, zIndex: 9999 }),
      }}
    />
  );
};

export default SelectRepairType;
