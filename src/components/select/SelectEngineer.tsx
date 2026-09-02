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

interface SelectEngineerProps {
  value: SingleValue<ReactSelectOption>;
  onChange: (option: SingleValue<ReactSelectOption>) => void;
  companyId?: string | null;
  InCompanyAndParent?: boolean;
  // เผื่อกรณีใช้ dropdown รายชื่อผู้ใช้มากกว่า 1 ตัวในฟอร์มเดียวกัน (react-select ต้องการ instanceId ไม่ซ้ำ)
  instanceId?: string;
}

const loadEngineerOptions = (
  companyId: string | null | undefined
) => (
  inputValue: string,
  callback: (options: ReactSelectOption[]) => void
) => {
  

  if (!companyId) {
    
    callback([]);
    return;
  }

  const url = `${API_BASE_URL}/v1/users/user-in-company-and-parent${companyId ? `?company_id=${companyId}` : ''}`;
  
  
  callApi<ReactSelectOption[]>(
    url,
    'GET'
  ).then((data) => {
    
    const options = data.map((item: any) => {
      // Build label from available fields
      let label = '';
      if (item.firstName_th && item.lastName_th) {
        label = `${item.firstName_th} ${item.lastName_th}`;
      } else if (item.personFullName) {
        label = item.personFullName;
      } else if (item.nickName) {
        label = item.nickName;
      } else if (item.empCode) {
        label = item.empCode;
      } else if (item.username) {
        label = item.username;
      } else {
        label = item.user_id || 'Unknown';
      }
      
      // Add empCode to label if available and different
      if (item.empCode && label !== item.empCode) {
        label = `${label}`;
      }
      
      return {
        value: item.running_no,
        label: label,
      };
    });
    
    // Filter by inputValue if provided
    const filtered = inputValue
      ? options.filter((opt) =>
        opt.label.toLowerCase().includes(inputValue.toLowerCase())
      )
      : options;
    
    
    callback(filtered);
  }).catch((error) => {
    
    callback([]);
  });
};

const SelectEngineer: React.FC<SelectEngineerProps> = ({ value, onChange, companyId, InCompanyAndParent, instanceId }) => {
  

  // Reset value when companyId changes
  useEffect(() => {
    
    if (!companyId) {
      
      onChange(null);
    }
  }, [companyId, onChange]);

  return (
    <AsyncSelect
      key={`${instanceId || 'engineer-select'}-${companyId || 'no-company'}`} // Force re-render when companyId changes
      instanceId={instanceId || 'engineer-select'}
      cacheOptions
      defaultOptions
      loadOptions={loadEngineerOptions(companyId)}
      onChange={(option) => {
        const selectedOption = option as SingleValue<ReactSelectOption>;
        onChange(selectedOption);
      }}
      value={value}
      placeholder="ทั้งหมด"
      isClearable={true}
      isDisabled={!companyId}
      menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
      styles={{
        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
        menu: (base) => ({ ...base, zIndex: 9999 }),
      }}
    />
  );
};

export default SelectEngineer;
