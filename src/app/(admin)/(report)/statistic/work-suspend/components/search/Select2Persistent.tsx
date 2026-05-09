'use client';
import React, { useRef, useCallback, useState } from 'react';
import Select2 from '@/components/ui/select/Select2Api';

interface Option {
    value: string;
    label: string;
}

interface Select2PersistentProps {
    value: string;
    onChange: (value: string) => void;
    fetchOptions: (query: string) => Promise<Option[]>;
    isSearchable?: boolean;
    placeholder?: string;
    required?: boolean;
    isClearable?: boolean;
    onLabelChange?: (label: string) => void;
}

/**
 * Wrapper ครอบ Select2Api
 * เก็บ options ที่ได้จาก API ไว้ใน state ไม่ต้องยิง API ซ้ำเมื่อเลือกค่า
 */
export default function Select2Persistent({
    value,
    onChange,
    fetchOptions,
    onLabelChange,
    ...rest
}: Select2PersistentProps) {
    const [storedOptions, setStoredOptions] = useState<Option[]>([]);
    const hasFetchedRef = useRef(false);
    const fetchOptionsRef = useRef(fetchOptions);
    fetchOptionsRef.current = fetchOptions;

    const wrappedFetchOptions = useCallback(async (query: string): Promise<Option[]> => {
        // ถ้าเคย fetch มาแล้ว และเป็นการเรียกด้วย query ว่าง (เกิดจาก value เปลี่ยน) → ใช้ของเดิม
        if (hasFetchedRef.current && query === '') {
            return storedOptions;
        }

        const results = await fetchOptionsRef.current(query);

        if (query === '') {
            // fetch ครั้งแรก หรือ reset → เก็บผลลัพธ์ทั้งหมด
            hasFetchedRef.current = true;
            setStoredOptions(results);
        } else {
            // search → merge ผลลัพธ์ใหม่กับ selected option ที่เก็บไว้
            setStoredOptions(prev => {
                const merged = [...results];
                for (const opt of prev) {
                    if (!merged.find(r => r.value === opt.value)) {
                        merged.push(opt);
                    }
                }
                return merged;
            });
        }

        return results;
        // storedOptions ต้องอยู่ใน deps เพื่อให้ closure เห็นค่าล่าสุด
    }, [storedOptions]);

    const handleChange = useCallback((newValue: string) => {
        onChange(newValue);
        if (onLabelChange) {
            const option = storedOptions.find(opt => opt.value === newValue);
            onLabelChange(option?.label ?? '');
        }
    }, [onChange, onLabelChange, storedOptions]);

    return (
        <Select2
            value={value}
            onChange={handleChange}
            fetchOptions={wrappedFetchOptions}
            {...rest}
        />
    );
}
