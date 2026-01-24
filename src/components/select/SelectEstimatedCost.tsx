'use client';
import React from 'react';
import dynamic from 'next/dynamic';
import type { SingleValue } from 'react-select';

// Dynamic import AsyncSelect with SSR disabled to fix hydration mismatch
const AsyncSelect = dynamic(() => import('react-select/async'), {
  ssr: false,
  loading: () => <div className="h-[38px] border border-gray-300 rounded-md bg-gray-50 animate-pulse"></div>,
});

type ReactSelectOption = { value: string; label: string };

interface SelectEstimatedCostProps {
  value: SingleValue<ReactSelectOption>;
  onChange: (option: SingleValue<ReactSelectOption>) => void;
}

const loadEstimatedCostOptions = (
  inputValue: string,
  callback: (options: ReactSelectOption[]) => void
) => {
  const baseOptions: ReactSelectOption[] = [
    { value: '0-10000', label: 'ไม่เกิน 10,000' },
    { value: '10001-50000', label: '10,001 – 50,000' },
    { value: '50001-100000', label: '50,001 – 100,000' },
    { value: '100000-500000', label: '100,000 – 500,000' },
    { value: '500000-1000000', label: '500,000 – 1,000,000' },
    { value: '1000000-', label: '1,000,000 ขึ้นไป' },
  ];

  const filtered = inputValue
    ? baseOptions.filter((opt) =>
      opt.label.toLowerCase().includes(inputValue.toLowerCase())
    )
    : baseOptions;

  callback(filtered);
};

const SelectEstimatedCost: React.FC<SelectEstimatedCostProps> = ({ value, onChange }) => {
  return (
    <AsyncSelect
      instanceId="estimated-cost-select"
      cacheOptions
      defaultOptions
      loadOptions={loadEstimatedCostOptions}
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

export default SelectEstimatedCost;
