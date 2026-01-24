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

interface SelectPMProjectStatusProps {
  value: SingleValue<ReactSelectOption>;
  onChange: (option: SingleValue<ReactSelectOption>) => void;
}

const loadPMProjectStatusOptions = (
  inputValue: string,
  callback: (options: ReactSelectOption[]) => void
) => {
  callApi<ReactSelectOption[]>(
    `${API_BASE_URL}/v1/select/PJprojectStatus`,
    'POST',
    {
      search: inputValue,
    }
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

const SelectPMProjectStatus: React.FC<SelectPMProjectStatusProps> = ({ value, onChange }) => {
  return (
    <AsyncSelect
      instanceId="pm-project-status-select"
      cacheOptions
      defaultOptions
      loadOptions={loadPMProjectStatusOptions}
      onChange={(option) => {
        const selectedOption = option as SingleValue<ReactSelectOption>;
        onChange(selectedOption);
      }}
      value={value}
      placeholder="ทั้งหมด"
      isClearable={true}
      menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
      styles={{
        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
        menu: (base) => ({ ...base, zIndex: 9999 }),
      }}
    />
  );
};

export default SelectPMProjectStatus;
