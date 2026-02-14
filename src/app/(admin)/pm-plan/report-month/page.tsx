'use client';
import * as React from "react";
import { useState, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import Label from "@/components/form/Label";
import Select2 from '@/components/ui/select/Select2Api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from "@/context/auth/AuthContext";
import PMPlanReportMonthPrintModal from "./PMPlanReportMonthPrintModal";

dayjs.extend(buddhistEra);
dayjs.locale('th');

const NO_EQUIP_VALUE = '__NO_EQUIP__';
const NO_EQUIP_OPTION = { value: NO_EQUIP_VALUE, label: 'ไม่ระบุอุปกรณ์' };

export default function PMPlanReportMonthPage() {
    const router = useRouter();
    const { user } = useAuth();

    // State for search form - ตั้งค่าเดือนปัจจุบันเป็นค่าเริ่มต้น
    const [searchParams, setSearchParams] = useState({
        companyId: '', // เลือกบริษัท
        partId: '', // เลือกฝ่าย
        equipmentId: '', // เลือกอุปกรณ์
        checksheetId: '', // เลือกเช็คชีท
        monthYear: dayjs().format('YYYY-MM'), // เลือกเดือน/ปี - ตั้งค่าเป็นเดือนปัจจุบัน
    });

    // State for dropdown options
    const [companyOptions, setCompanyOptions] = useState<{ value: string; label: string }[]>([]);
    const [partOptions, setPartOptions] = useState<{ value: string; label: string }[]>([]);
    const [partDataMap, setPartDataMap] = useState<Map<string, any>>(new Map()); // Store full part data for part_code
    const [pmPlanOptions, setPmPlanOptions] = useState<{ value: string; label: string }[]>([]);

    // Store full PM plan data for display
    const [pmPlanDataMap, setPmPlanDataMap] = useState<Map<string, any>>(new Map());
    // Store equipment data by EquipID for display
    const [equipmentDataMap, setEquipmentDataMap] = useState<Map<string, any>>(new Map());
    // Store checksheet options for display
    const [checksheetOptionsMap, setChecksheetOptionsMap] = useState<Map<string, { value: string; label: string; checksheet_id?: string; assignee_name?: string }>>(new Map());

    // State for search result data
    const [searchResult, setSearchResult] = useState<{
        company: string;
        equipmentType: string;
        equipmentTypeName: string;
        equipment: string;
        equipDescription: string;
        location: string;
        checksheetName: string;
        assigneeName: string;
        part: string;
        department: string;
    } | null>(null);

    // State for inspection data from API
    const [inspectionDataRows, setInspectionDataRows] = useState<Array<{
        item: string;
        method: string;
        standard: string;
        dayResults: Record<number, 'pass' | 'fail' | string>;
    }>>([]);

    // Force remount/reset horizontal scroll position for inspection table on each search
    const [inspectionTableKey, setInspectionTableKey] = useState(0);

    // State for print modal
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

    // Ref for horizontal scroll container (inspection table)
    const inspectionTableScrollRef = useRef<HTMLDivElement>(null);

    // Mockup data for inspection rows
    const mockupDataRows = [
        { item: 'สายพานลำเลียง', method: 'ดูด้วยตา', standard: 'ไม่มีรอยฉีกขาด', dayResults: { 6: 'pass', 7: 'pass', 15: 'fail', 21: 'pass', 30: 'pass' } },
        { item: 'เรือ', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', dayResults: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, 'pass'])) },
        { item: 'มอเตอร์', method: 'ดูด้วยตา', standard: 'ไม่มีรอยรั่วซึม', dayResults: { 1: 'pass', 5: 'fail', 10: 'pass', 15: 'pass', 20: 'pass', 25: 'pass', 30: 'pass' } },
        { item: 'มูเล่ย์หัวคอนเวย์', method: 'ดูด้วยตา', standard: 'ไม่มีแตกชำรุด', dayResults: { 3: 'pass', 8: 'pass', 13: 'fail', 18: 'pass', 23: 'pass', 28: 'pass' } },
        { item: 'สายพานร่อง', method: 'ใช้มือหมุน', standard: 'ต้องตึงไม่นึกขาด', dayResults: { 2: 'pass', 9: 'pass', 16: 'pass', 23: 'fail', 30: 'pass' } },
        { item: 'เกียร์ทด', method: 'ดูด้วยตา', standard: 'ไม่มีรอยรั่วซึม', dayResults: { 4: 'pass', 11: 'pass', 18: 'fail', 25: 'pass' } },
        { item: 'ลูกกลิ้งกลับ', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', dayResults: { 7: 'pass', 14: 'pass', 21: 'pass', 28: 'pass' } },
        { item: 'ลูกกลิ้งลำเลียงบนคอนเวย์', method: 'ดูด้วยตา', standard: 'ไม่มีรอยฉีกขาด', dayResults: { 1: 'pass', 8: 'pass', 15: 'pass', 22: 'pass', 29: 'pass' } },
        { item: 'ขารับลูกกลิ้ง', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', dayResults: { 5: 'pass', 12: 'pass', 19: 'pass', 26: 'pass' } },
        { item: 'ลูกกลิ้งลำเลียงบนสวมยาง', method: 'ดูด้วยตา', standard: 'ไม่มีรอยฉีกขาด', dayResults: { 6: 'pass', 13: 'pass', 20: 'fail', 27: 'pass' } },
        { item: 'มูเล่ย์ท้ายคอนเวย์', method: 'ดูด้วยตา', standard: 'ไม่มีรอยร้าว', dayResults: { 2: 'pass', 9: 'pass', 16: 'pass', 23: 'pass', 30: 'pass' } },
        { item: 'ลูกปืนตุ๊กตา', method: 'อัดจารบี', standard: 'มีจารบีหล่อลื่น', dayResults: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, 'pass'])) },
        { item: 'โซ่ลำเลียง', method: 'ใช้มือดึง', standard: 'ความตึงเหมาะสม', dayResults: { 3: 'pass', 10: 'pass', 17: 'pass', 24: 'pass' } },
        { item: 'เฟืองขับ', method: 'ดูด้วยตา', standard: 'ฟันไม่สึกหรอ', dayResults: { 4: 'pass', 11: 'fail', 18: 'pass', 25: 'pass' } },
        { item: 'ระบบหล่อลื่นอัตโนมัติ', method: 'ตรวจสอบมิเตอร์', standard: 'ระดับน้ำมันปกติ', dayResults: { 1: 'pass', 8: 'pass', 15: 'pass', 22: 'pass', 29: 'pass' } },
        { item: 'แผงควบคุมไฟฟ้า', method: 'ใช้เครื่องวัด', standard: 'แรงดันไฟฟ้าเสถียร', dayResults: { 5: 'pass', 12: 'pass', 19: 'pass', 26: 'pass' } },
        { item: 'เซ็นเซอร์ตรวจจับ', method: 'ทดสอบการทำงาน', standard: 'ตรวจจับได้แม่นยำ', dayResults: { 2: 'pass', 16: 'pass', 30: 'pass' } },
        { item: 'พัดลมระบายอากาศ', method: 'ฟังเสียง', standard: 'ไม่มีเสียงผิดปกติ', dayResults: { 7: 'pass', 14: 'pass', 21: 'pass', 28: 'pass' } },
        { item: 'ข้อต่ออ่อน', method: 'ดูด้วยตา', standard: 'ไม่มีรอยรั่ว', dayResults: { 1: 'pass', 15: 'pass', 29: 'fail' } },
        { item: 'วาล์วควบคุม', method: 'ลองเปิด-ปิด', standard: 'ทำงานได้ราบรื่น', dayResults: { 3: 'pass', 10: 'fail', 24: 'pass' } },
        { item: 'ท่อส่งลม', method: 'ใช้ฟองสบู่', standard: 'ไม่มีลมรั่ว', dayResults: { 6: 'pass', 20: 'pass' } },
        { item: 'ชุดกรองอากาศ', method: 'ดูความสกปรก', standard: 'ไม่อุดตัน', dayResults: { 1: 'pass', 8: 'pass', 15: 'pass', 22: 'pass', 29: 'pass' } },
        { item: 'เกจวัดแรงดัน', method: 'เทียบค่ามาตรฐาน', standard: 'ค่าแม่นยำ', dayResults: { 5: 'pass', 12: 'pass', 19: 'pass', 26: 'pass' } },
        { item: 'น็อตยึดฐาน', method: 'ใช้ประแจปอนด์', standard: 'ขันแน่นตามค่า', dayResults: { 10: 'pass', 25: 'pass' } },
        { item: 'โครงสร้างเหล็ก', method: 'ดูด้วยตา', standard: 'ไม่มีสนิมกัดกร่อน', dayResults: { 15: 'pass' } },
    ];

    // State for month/year picker
    const [monthYearPickerOpen, setMonthYearPickerOpen] = useState(false);
    const monthYearInputRef = useRef<HTMLInputElement>(null);
    const monthYearPickerRef = useRef<HTMLDivElement>(null);

    // Fetch company options
    const fetchCompanyOptions = useCallback(async () => {
        try {
            const response = await callApi<any>('/v1/select/companysByLogin', 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.id,
                    label: item.text,
                }));
                setCompanyOptions(options);
            } else {
                setCompanyOptions([]);
            }
        } catch (error: any) {
            console.error('Error fetching company options:', error);
            setCompanyOptions([]);
        }
    }, []);

    // Fetch part (ฝ่าย) options
    const fetchPartOptions = useCallback(async (companyId: string) => {
        try {
            if (!companyId) {
                setPartOptions([]);
                return;
            }

            const response = await callApi<any>(`/v1/select/partsBycompany/${companyId}`, 'POST');
            if (response && Array.isArray(response) && response.length > 0) {
                const options = response.map((item: any) => ({
                    value: item.id,
                    label: item.text,
                }));

                // Fetch part_code for each part using /v1/parts/view/{id} (id จาก partsBycompany)
                const partMap = new Map();
                const fetchPartDetails = async (partId: string) => {
                    try {
                        // ใช้ id จาก partsBycompany เพื่อดึง part_code
                        const partDetail = await callApi<any>(`${API_BASE_URL}/v1/parts/view/${partId}`, 'GET');
                        return partDetail;
                    } catch (error) {
                        console.error(`Error fetching part detail for ${partId}:`, error);
                        return null;
                    }
                };

                // Fetch all part details in parallel using id from partsBycompany
                const partDetailsPromises = response.map((item: any) =>
                    fetchPartDetails(item.id).then(detail => ({ id: item.id, detail }))
                );
                const partDetailsResults = await Promise.all(partDetailsPromises);

                // Store part data with part_code (part_code จาก id ที่เลือกจาก partsBycompany)
                response.forEach((item: any) => {
                    const partDetail = partDetailsResults.find(r => r.id === item.id)?.detail;
                    partMap.set(item.id, {
                        ...item,
                        id: item.id, // id จาก partsBycompany
                        code: partDetail?.part_code, // part_code จาก /v1/parts/view/{id}
                        part_code: partDetail?.part_code, // part_code จาก /v1/parts/view/{id}
                    });
                });

                setPartDataMap(partMap);
                setPartOptions(options);
            } else {
                setPartOptions([]);
                setPartDataMap(new Map());
            }
        } catch (error: any) {
            console.error('Error fetching part options:', error);
            setPartOptions([]);
        }
    }, []);

    // Fetch equipment options by company_id with search, page, and perPage
    const fetchEquipmentOptionsByCompany = useCallback(async (query: string = ''): Promise<{ value: string; label: string }[]> => {
        console.log('🟢 fetchEquipmentOptionsByCompany called with query:', query);
        try {
            if (!searchParams.companyId) {
                return [];
            }

            // Build query parameters
            const params = new URLSearchParams({
                company_id: searchParams.companyId,
                page: '1',
                perPage: '50',
            });

            // Add search parameter if query is provided and has at least 3 characters
            if (query && query.length >= 3) {
                params.append('search', query);
            } else if (query.length > 0 && query.length < 3) {
                // Return empty if query is less than 3 characters (but not empty)
                return [];
            }

            // const apiUrl = `/v1/equip/get-equipments-select?${params.toString()}`;
            const apiUrl = `/v1/select/equiptment-by-company-id`;
            console.log('📡 Calling equipment API:', apiUrl);
            const response = await callApi<any>(apiUrl, 'POST',{search: query, length: '50'});
            console.log('✅ Equipment API response:', response);

            // Handle different response structures
            let data = response;
            if (response && typeof response === 'object' && !Array.isArray(response)) {
                // If response has data property, use it
                data = response.data || response.result || response;
            }
            console.log('🟢 Equipment API response:', data);
            if (data && Array.isArray(data) && data.length > 0) {
                // Store equipment data for equipment_id lookup
                const equipmentMap = new Map();
                const options = data.map((item: any) => {
                    const equipmentId = item.EquipID || item.Id || item.id || item.value || '';
                    const equipmentDescription = item.Description || item.text || item.label || item.name || '';
                    const label = equipmentId && equipmentDescription
                        ? `${equipmentId} | ${equipmentDescription}`
                        : equipmentDescription || equipmentId || '';
                    const value = item.id || item.EquipID || item.id || item.value;
                    // Store equipment data with equipment_id
                    equipmentMap.set(value, {
                        ...item,
                        equipment_id: item.EquipID || item.id || item.id,
                    });
                    return {
                        value: value,
                        label: label,
                    };
                });
                // Update equipmentDataMap with new data
                setEquipmentDataMap(prev => {
                    const newMap = new Map(prev);
                    equipmentMap.forEach((value, key) => {
                        newMap.set(key, value);
                    });
                    return newMap;
                });
                return [NO_EQUIP_OPTION, ...options];
            } else {
                return [];
            }
        } catch (error: any) {
            console.error('Error fetching equipment options by company:', error);
            return [];
        }
    }, [searchParams.companyId]);

    // Fetch equipment options by part with search
    const fetchEquipmentOptions = useCallback(async (query: string = ''): Promise<{ value: string; label: string }[]> => {
        try {
            if (!searchParams.partId) {
                return [];
            }

            // ใช้ API list-plan-equipments เพื่อดึงข้อมูลอุปกรณ์ตาม part_id
            const params = new URLSearchParams({
                page: '1',
                per_page: '50',
                part_id: searchParams.partId,
            });

            // ถ้าพิมพ์ 3 ตัวอักษรขึ้นไป ให้เพิ่ม search parameter
            // ถ้า query เป็น empty string (ครั้งแรก) ให้ดึงข้อมูลทั้งหมดมาแสดง
            // ถ้าพิมพ์น้อยกว่า 3 ตัวอักษร (แต่ไม่ใช่ empty) ให้ return empty array
            if (query.length > 0 && query.length < 3) {
                return [];
            }

            if (query && query.length >= 3) {
                params.append('search', query);
            }

            const response = await callApi<any>(
                `/v1/maintenance-plan/list-plan-equipments?${params.toString()}`,
                'GET'
            );

            if (response && response.data && Array.isArray(response.data)) {
                // กรองเฉพาะอุปกรณ์ที่ไม่ซ้ำกัน (กรองตาม EquipID)
                const uniqueEquipments = new Map();
                const equipmentData = new Map();
                response.data.forEach((item: any) => {
                    if (item.EquipID && !uniqueEquipments.has(item.EquipID)) {
                        uniqueEquipments.set(item.EquipID, {
                            value: item.EquipID,
                            label: item.EquipDescription || item.EquipID,
                        });
                        // เก็บข้อมูลเต็มเพื่อใช้แสดงใน card
                        equipmentData.set(item.EquipID, item);
                    }
                });
                const options = Array.from(uniqueEquipments.values());
                console.log('🟢 Equipment equipmentData:', equipmentData);
                setEquipmentDataMap(equipmentData);
                return [NO_EQUIP_OPTION, ...options];
            } else {
                return [];
            }
        } catch (error: any) {
            console.error('Error fetching equipment options:', error);
            return [];
        }
    }, [searchParams.partId]);

    // Fetch checksheet options by company_id, part_code, and equip_id
    const fetchChecksheetOptions = useCallback(async (query: string = ''): Promise<{ value: string; label: string }[]> => {
        console.log('🔵 fetchChecksheetOptions called with query:', query);
        try {
            if (!searchParams.companyId || !searchParams.partId || !searchParams.equipmentId) {
                console.log('❌ Missing required params for checksheet:', {
                    companyId: searchParams.companyId,
                    partId: searchParams.partId,
                    equipmentId: searchParams.equipmentId
                });
                return [];
            }

            // Get part_code from partDataMap (part_code จาก id ที่เลือกจาก partsBycompany)
            const partData = partDataMap.get(searchParams.partId);
            const partCode = partData?.part_code || partData?.code;

            console.log('Part data from partDataMap:', {
                partId: searchParams.partId,
                partData,
                partCode
            });

            if (!partCode) {
                console.error('Part code not found for part_id:', searchParams.partId, 'partData:', partData);
                return [];
            }

            // Get equipment_id from equipmentDataMap (จากอุปกรณ์ที่เลือก)
            // ถ้าเลือก "ไม่ระบุอุปกรณ์" ให้ส่ง equip_id ว่าง (เพื่อให้ backend ตีความเป็นไม่ filter)
            const isNoEquipSelected = searchParams.equipmentId === NO_EQUIP_VALUE;
            const equipmentData = equipmentDataMap.get(searchParams.equipmentId);
            const equipId = isNoEquipSelected ? '' : (equipmentData?.equipment_id || equipmentData?.Id || searchParams.equipmentId);

            if (!isNoEquipSelected && !equipId) {
                console.error('Equipment ID not found for equipment:', searchParams.equipmentId);
                return [];
            }

            // Build query parameters for new API
            const params = new URLSearchParams({
                company_id: searchParams.companyId,
                part_code: partCode, // จากฝ่ายที่เลือก
                equip_id: equipId, // จากอุปกรณ์ที่เลือก
            });

            console.log('Fetching checksheet options with params:', params.toString());

            // Add search parameter if query is provided and has at least 3 characters
            if (query && query.length >= 3) {
                params.append('search', query);
            } else if (query.length > 0 && query.length < 3) {
                // Return empty if query is less than 3 characters (but not empty)
                return [];
            }

            const apiUrl = `/v1/maintenance-plan/reports/select-checksheet-by-report?${params.toString()}`;
            console.log('📡 Calling checksheet API:', apiUrl);
            const response = await callApi<any>(apiUrl, 'GET');
            console.log('✅ Checksheet API response:', response);

            // Handle different response structures
            let data = response;
            if (response && typeof response === 'object' && !Array.isArray(response)) {
                data = response.data || response.result || response;
            }

            if (data && Array.isArray(data) && data.length > 0) {
                // Create options from all items (use ckByEquipments_id as value to make each item unique)
                const options = data.map((item: any) => {
                    // Use ckByEquipments_id as value to make each item unique
                    const value = item.ckByEquipments_id || item.id || item.checksheet_id || item.value;
                    const checksheetId = item.checksheet_id || item.id || item.value;

                    // Get checksheet name from response (checksheet_name or doc_no)
                    const checksheetName = item.checksheet_name || item.text || item.label || item.name || '';
                    const docNo = item.doc_no || '';
                    const frequency_name = item.frequency_name || '';
                    const assignee_name = item.assignee_name || '';

                    // Create label: use checksheet_name if available, otherwise use doc_no, otherwise use checksheet_id
                    let label = checksheetName || docNo || checksheetId;

                    // Add doc_no to label if checksheet_name exists and doc_no is different
                    if (checksheetName && docNo && checksheetName !== docNo) {
                        label = `${frequency_name} | ${checksheetName} | ${assignee_name}`;
                    } else if (docNo && !checksheetName) {
                        label = docNo;
                    }

                    return {
                        value: value,
                        label: label,
                        checksheet_id: checksheetId, // Store checksheet_id for later use
                        assignee_name: assignee_name,
                    };
                });

                console.log('Checksheet options fetched:', options.length, 'items');

                // Store checksheet options in map for display (use both value and checksheet_id as keys)
                setChecksheetOptionsMap(prev => {
                    const newMap = new Map(prev);
                    options.forEach(option => {
                        newMap.set(option.value, option);
                        // Also store by checksheet_id for lookup
                        if (option.checksheet_id) {
                            newMap.set(option.checksheet_id, option);
                        }
                    });
                    return newMap;
                });

                return options;
            } else {
                console.log('No checksheet data found');
                return [];
            }
        } catch (error: any) {
            console.error('Error fetching checksheet options:', error);
            return [];
        }
    }, [searchParams.companyId, searchParams.partId, searchParams.equipmentId, partDataMap]);

    // Fetch PM plan options (with plan code | equipment name)
    // ดึงข้อมูลแผน PM ตาม part_id และ checksheet_id ที่เลือก
    const fetchPmPlanOptions = useCallback(async () => {
        // ต้องมี part_id และ checksheet_id ก่อนถึงจะดึงข้อมูลได้
        if (!searchParams.partId || !searchParams.checksheetId) {
            setPmPlanOptions([]);
            return;
        }

        try {
            // ใช้ API list-plan-equipments เพื่อดึงข้อมูลแผน PM
            const params = new URLSearchParams({
                page: '1',
                per_page: '50',
            });

            // เพิ่ม filter ตาม part_id และ checksheet_id ถ้ามี
            if (searchParams.partId) {
                params.append('part_id', searchParams.partId);
            }
            if (searchParams.checksheetId) {
                // Get checksheet_id from checksheetOptionsMap (value is ckByEquipments_id)
                const checksheetOption = checksheetOptionsMap.get(searchParams.checksheetId);
                const checksheetId = checksheetOption?.checksheet_id || searchParams.checksheetId;
                params.append('checksheet_id', checksheetId);
            }

            const response = await callApi<any>(
                `/v1/maintenance-plan/list-plan-equipments?${params.toString()}`,
                'GET'
            );

            if (response && response.data && Array.isArray(response.data)) {
                // กรองข้อมูลตาม equipmentId ถ้ามี (ยกเว้น "ไม่ระบุอุปกรณ์" = ไม่ filter)
                let filteredData = response.data;
                const isNoEquipSelected = searchParams.equipmentId === NO_EQUIP_VALUE;
                if (searchParams.equipmentId && !isNoEquipSelected) {
                    filteredData = filteredData.filter((item: any) => item.EquipID === searchParams.equipmentId);
                }

                // ใช้ Set เพื่อกรองข้อมูลที่ซ้ำกัน (กรองตาม plan_id)
                const uniquePlans = new Map();
                const planDataMap = new Map();
                filteredData.forEach((item: any) => {
                    if (item.plan_id && !uniquePlans.has(item.plan_id)) {
                        uniquePlans.set(item.plan_id, {
                            value: item.plan_id,
                            label: `${item.pm_no || ''} | ${item.EquipDescription || ''}`.trim(),
                        });
                        // เก็บข้อมูลเต็มเพื่อใช้แสดงใน card
                        planDataMap.set(item.plan_id, item);
                    }
                });
                setPmPlanOptions(Array.from(uniquePlans.values()));
                setPmPlanDataMap(planDataMap);
            } else {
                setPmPlanOptions([]);
                setPmPlanDataMap(new Map());
            }
        } catch (error: any) {
            console.error('Error fetching PM plan options:', error);
            setPmPlanOptions([]);
        }
    }, [searchParams.partId, searchParams.checksheetId, searchParams.equipmentId]);

    // Create equipment options from equipmentDataMap for display when value is selected
    const equipmentOptions = React.useMemo(() => {
        if (!searchParams.equipmentId) return [];
        if (searchParams.equipmentId === NO_EQUIP_VALUE) return [NO_EQUIP_OPTION];
        const equipmentData = equipmentDataMap.get(searchParams.equipmentId);
        if (!equipmentData) return [];

        const equipmentId = equipmentData.equipment_id || equipmentData.Id || equipmentData.id || searchParams.equipmentId;
        const equipmentDescription = equipmentData.equipment_description || equipmentData.EquipDescription || equipmentData.text || equipmentData.label || equipmentData.name || '';
        const label = equipmentId && equipmentDescription
            ? `${equipmentId} | ${equipmentDescription}`
            : equipmentDescription || equipmentId || '';

        return [{
            value: searchParams.equipmentId,
            label: label,
        }];
    }, [searchParams.equipmentId, equipmentDataMap]);

    // Create checksheet options from checksheetOptionsMap for display when value is selected
    const checksheetOptions = React.useMemo(() => {
        if (!searchParams.checksheetId) return [];
        const checksheetOption = checksheetOptionsMap.get(searchParams.checksheetId);
        if (!checksheetOption) return [];

        return [checksheetOption];
    }, [searchParams.checksheetId, checksheetOptionsMap]);

    // Fetch options on component mount
    useEffect(() => {
        fetchCompanyOptions();
    }, [fetchCompanyOptions]);

    // Fetch part options when company changes
    useEffect(() => {
        if (searchParams.companyId) {
            fetchPartOptions(searchParams.companyId);
        } else {
            setPartOptions([]);
        }
    }, [searchParams.companyId, fetchPartOptions]);



    // Fetch PM plan options when part_id or checksheet_id changes
    useEffect(() => {
        fetchPmPlanOptions();
    }, [fetchPmPlanOptions]);

    // Check if all required fields are filled
    const isSearchDisabled = React.useMemo(() => {
        return !searchParams.companyId ||
            !searchParams.partId ||
            !searchParams.equipmentId ||
            !searchParams.checksheetId ||
            !searchParams.monthYear;
    }, [searchParams.companyId, searchParams.partId, searchParams.equipmentId, searchParams.checksheetId, searchParams.monthYear]);

    // Format month/year for display
    const formatMonthYear = (date: dayjs.Dayjs | null): string => {
        if (!date) return '';
        const thMonths = [
            'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
            'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
        ];
        const month = thMonths[date.month()];
        const year = parseInt(date.format('YYYY')) + 543;
        return `${month} ${year}`;
    };

    // Handle month/year select
    const handleMonthYearSelect = (date: dayjs.Dayjs) => {
        const formatted = formatMonthYear(date);
        setSearchParams((prev) => ({
            ...prev,
            monthYear: date.format('YYYY-MM'), // Store as YYYY-MM for API
        }));
        setMonthYearPickerOpen(false);
    };

    // Handle search
    const handleSearch = async () => {
        try {
            // Validate required fields
            if (!searchParams.checksheetId || !searchParams.monthYear) {
                console.error('Missing required fields: checksheetId or monthYear');
                return;
            }

            // Get ckByEquipments_id from checksheetId (value is ckByEquipments_id)
            const ckByEquipmentsId = searchParams.checksheetId;

            // Format month_year as YYYY-MM
            const monthYear = searchParams.monthYear; // Already in YYYY-MM format

            // Build API URL
            const params = new URLSearchParams({
                ckByEquipments_id: ckByEquipmentsId,
                month_year: monthYear,
            });

            const apiUrl = `/v1/maintenance-plan/reports/monthly-inspection?${params.toString()}`;
            console.log('📡 Calling monthly-inspection API:', apiUrl);

            const response = await callApi<any>(apiUrl, 'GET');
            console.log('✅ Monthly-inspection API response:', response);

            // Handle new response structure: { data: { data: [...], checksheetByEquipment: {...} } }
            let apiData = null;
            if (response && typeof response === 'object') {
                // New format: response.data.data contains the array
                if (response.data && response.data.data && Array.isArray(response.data.data)) {
                    apiData = response.data.data;
                } else if (Array.isArray(response.data)) {
                    // Fallback: if response.data is directly an array
                    apiData = response.data;
                } else if (Array.isArray(response)) {
                    // Fallback: if response is directly an array
                    apiData = response;
                }
            }

            // Convert API response to rows format
            let rows: Array<{
                item: string;
                method: string;
                standard: string;
                dayResults: Record<number, 'pass' | 'fail' | string>;
            }> = [];

            if (apiData && Array.isArray(apiData) && apiData.length > 0) {
                // Convert API response to rows format
                rows = apiData.map((record: any) => {
                    const itemName = record.checkpoint_name || record.item || record.name || '';
                    const method = record.inspection_methods || record.method || '';
                    const standard = record.standards || record.standard || '';

                    // Convert dates array to dayResults object
                    // dates is now an array of objects with { date, data_results, data_values, data_images }
                    const dayResults: Record<number, 'pass' | 'fail' | string> = {};

                    if (record.dates && Array.isArray(record.dates) && record.dates.length > 0) {
                        record.dates.forEach((dateItem: any) => {
                            // Handle both old format (string) and new format (object)
                            let dateStr: string;
                            let dataResult: number;

                            if (typeof dateItem === 'string') {
                                // Old format: array of date strings
                                dateStr = dateItem;
                                // Use check_results from record level
                                dataResult = record.check_results;
                            } else if (typeof dateItem === 'object' && dateItem.date) {
                                // New format: array of objects with date and data_results
                                dateStr = dateItem.date;
                                dataResult = dateItem.data_results;
                            } else {
                                return; // Skip invalid items
                            }

                            // Convert data_results: 1 = pass (ปกติ), 2 = fail (ผิดปกติ)
                            const result = dataResult === 1 ? 'pass' : dataResult === 2 ? 'fail' : '';

                            // Extract day from date string (e.g., "2026-01-03" -> 3)
                            try {
                                const date = dayjs(dateStr);
                                const day = date.date(); // Get day of month (1-31)
                                if (day && result) {
                                    dayResults[day] = result;
                                }
                            } catch (e) {
                                console.error('Error parsing date:', dateStr, e);
                            }
                        });
                    }

                    return {
                        item: itemName,
                        method: method,
                        standard: standard,
                        dayResults: dayResults,
                    };
                }).filter(row => row.item); // Filter out rows without item name
            } else {
                // Return empty array if API returns no data
                rows = [];
            }

            setInspectionDataRows(rows);

            // ดึงข้อมูลจาก options และ equipment data สำหรับ display
            const selectedCompany = companyOptions.find(opt => opt.value === searchParams.companyId);
            const selectedPart = partOptions.find(opt => opt.value === searchParams.partId);
            const equipmentData = equipmentDataMap.get(searchParams.equipmentId);
            const checksheetOption = checksheetOptionsMap.get(searchParams.checksheetId);
            const isNoEquipSelected = searchParams.equipmentId === NO_EQUIP_VALUE;

            // ดึงข้อมูลจาก checksheetByEquipment ใน response (ถ้ามี)
            const checksheetByEquipment = response?.data?.checksheetByEquipment;

            // Set search result with data from API response or fallback to form data
            
            setSearchResult({
                company: selectedCompany?.label || '-',
                equipmentType: checksheetByEquipment?.equipType_code && equipmentData?.equip_type_name
                    ? `${checksheetByEquipment.equipType_code} - ${equipmentData.equip_type_name}`
                    : checksheetByEquipment?.equipType_code || equipmentData?.equip_type_name || '-',
                equipmentTypeName: checksheetByEquipment?.equipType_name || '-',
                equipment: isNoEquipSelected
                    ? 'ไม่ระบุอุปกรณ์'
                    : (equipmentData?.equipment_id && equipmentData?.equipment_description
                        ? `${equipmentData.equipment_id} - ${equipmentData.equipment_description}`
                        : equipmentData?.equipment_id || equipmentData?.equipment_description || '-'),
                equipDescription: checksheetByEquipment?.EquipDescription || '-',
                location: isNoEquipSelected ? '-' : (equipmentData?.equip_loc_name || '-'),
                checksheetName: checksheetOption?.label || equipmentData?.checksheet_name || '-',
                assigneeName: checksheetOption?.assignee_name || response?.data?.checksheetByEquipment?.assignee_name || equipmentData?.assignee_name || '-',
                part: selectedPart?.label || equipmentData?.part_name || '-',
                department: checksheetByEquipment?.department_name || equipmentData?.department_name || '-',
            });

            setInspectionTableKey((k) => k + 1);

            console.log('Search params:', searchParams);
        } catch (error: any) {
            console.error('Error fetching monthly-inspection data:', error);
            // Set empty array if API fails
            setInspectionDataRows([]);

            // Still set search result with form data even if API fails
            const selectedCompany = companyOptions.find(opt => opt.value === searchParams.companyId);
            const selectedPart = partOptions.find(opt => opt.value === searchParams.partId);
            const equipmentData = equipmentDataMap.get(searchParams.equipmentId);
            const checksheetOption = checksheetOptionsMap.get(searchParams.checksheetId);
            const isNoEquipSelected = searchParams.equipmentId === NO_EQUIP_VALUE;

            // ในกรณี error ไม่มี response data ให้ใช้ fallback จาก equipmentData
            setSearchResult({
                company: selectedCompany?.label || '-',
                equipmentType: equipmentData?.equip_type_name || '-',
                equipmentTypeName: equipmentData?.equipType_name || '-',
                equipment: isNoEquipSelected
                    ? 'ไม่ระบุอุปกรณ์'
                    : (equipmentData?.equipment_id && equipmentData?.equipment_description
                        ? `${equipmentData.equipment_id} - ${equipmentData.equipment_description}`
                        : equipmentData?.equipment_id || equipmentData?.equipment_description || '-'),
                equipDescription: equipmentData?.EquipDescription || '-',
                location: isNoEquipSelected ? '-' : (equipmentData?.equip_loc_name || '-'),
                checksheetName: checksheetOption?.label || equipmentData?.checksheet_name || '-',
                assigneeName: checksheetOption?.assignee_name || equipmentData?.assignee_name || '-',
                part: selectedPart?.label || equipmentData?.part_name || '-',
                department: equipmentData?.department_name || '-',
            });

            setInspectionTableKey((k) => k + 1);
        }
    };

    // Ensure the inspection table starts from the far-left so day "1" is visible
    useLayoutEffect(() => {
        if (!searchResult) return;
        const el = inspectionTableScrollRef.current;
        if (!el) return;
        el.scrollLeft = 0;
    }, [searchResult, inspectionTableKey]);

    // Handle reset
    const handleReset = () => {
        setSearchParams({
            companyId: '',
            partId: '',
            equipmentId: '',
            checksheetId: '',
            monthYear: dayjs().format('YYYY-MM'), // Reset to current month
        });
        setSearchResult(null);
        setInspectionDataRows([]);
    };

    // Handle export to PDF (Print Modal)
    const handleExport = () => {
        if (!searchResult) return;
        setIsPrintModalOpen(true);
    };

    // Close month/year picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (monthYearPickerOpen) {
                const clickedOnPicker = monthYearPickerRef.current?.contains(event.target as Node);
                const clickedOnInput = monthYearInputRef.current?.contains(event.target as Node);

                if (!clickedOnPicker && !clickedOnInput) {
                    setMonthYearPickerOpen(false);
                }
            }
        };

        if (monthYearPickerOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [monthYearPickerOpen]);

    // Position month/year picker
    useEffect(() => {
        if (!monthYearPickerOpen) return;

        const positionPicker = () => {
            const pickerElement = monthYearPickerRef.current;
            const inputElement = monthYearInputRef.current;

            if (pickerElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                pickerElement.style.top = `${inputRect.bottom}px`;
                pickerElement.style.left = `${inputRect.left}px`;
            }
        };

        positionPicker();
        window.addEventListener('resize', positionPicker);
        window.addEventListener('scroll', positionPicker, true);

        return () => {
            window.removeEventListener('resize', positionPicker);
            window.removeEventListener('scroll', positionPicker, true);
        };
    }, [monthYearPickerOpen]);

    const renderCheckSheetName = (checksheetName: string) => {
        let checksheetNameArray = checksheetName.split(' | ');
        return (
            <>
                {/* <span>{checksheetNameArray[0]}</span> */}
                <span>{checksheetNameArray[1]}</span>
                {/* <span>{checksheetNameArray[2]}</span> */}
            </>
        );
    };

    return (
        <div>
            <PageBreadCrumb
                pageTitle="รายงานรายเดือน"
                pageName={['วางแผนการบำรุงรักษา', 'รายงานรายเดือน']}
                paths={['', '/pm-plan', '/pm-plan/report-month']}
            />

            {/* Search Form */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">ค้นหาข้อมูล</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* เลือกบริษัท */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกบริษัท <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            options={companyOptions}
                            value={searchParams.companyId}
                            onChange={(value) => {
                                setSearchParams((prev) => ({
                                    ...prev,
                                    companyId: value,
                                    partId: '', // Reset part when company changes
                                    equipmentId: '', // Reset equipment when company changes
                                    checksheetId: '', // Reset checksheet when company changes
                                }));
                                // Clear checksheet options when company changes
                                setChecksheetOptionsMap(new Map());
                            }}
                            placeholder="เลือกบริษัท"
                            isSearchable={true}
                            required={false}
                        />
                    </div>

                    {/* เลือกฝ่าย */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกฝ่าย <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            options={partOptions}
                            value={searchParams.partId}
                            onChange={(value) => {
                                setSearchParams((prev) => ({
                                    ...prev,
                                    partId: value,
                                    equipmentId: '', // Reset equipment when part changes
                                    checksheetId: '', // Reset checksheet when part changes
                                }));
                                // Clear checksheet options when part changes
                                setChecksheetOptionsMap(new Map());
                            }}
                            placeholder="เลือกฝ่าย"
                            isSearchable={true}
                            required={false}
                            disabled={!searchParams.companyId}
                        />
                    </div>

                    {/* เลือกอุปกรณ์ */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกอุปกรณ์ <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            options={equipmentOptions}
                            fetchOptions={searchParams.companyId ? fetchEquipmentOptionsByCompany : undefined}
                            value={searchParams.equipmentId}
                            onChange={(value) => {
                                setSearchParams((prev) => ({
                                    ...prev,
                                    equipmentId: value,
                                    checksheetId: '', // Reset checksheet when equipment changes
                                }));
                                // Clear checksheet options when equipment changes
                                setChecksheetOptionsMap(new Map());
                            }}
                            placeholder="เลือกอุปกรณ์"
                            isSearchable={true}
                            required={false}
                            disabled={!searchParams.companyId || !searchParams.partId}
                        />
                    </div>

                    {/* เลือกเช็คชีท */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกเช็คชีท <span className="text-red-500">*</span>
                        </Label>
                        <Select2
                            key={`checksheet-${searchParams.companyId}-${searchParams.partId}-${searchParams.equipmentId}`}
                            options={checksheetOptions}
                            fetchOptions={searchParams.companyId && searchParams.partId && searchParams.equipmentId ? fetchChecksheetOptions : undefined}
                            value={searchParams.checksheetId}
                            onChange={(value) => {
                                setSearchParams((prev) => ({
                                    ...prev,
                                    checksheetId: value,
                                }));
                            }}
                            placeholder="เลือกเช็คชีท"
                            isSearchable={true}
                            required={false}
                            disabled={!searchParams.companyId || !searchParams.partId || !searchParams.equipmentId}
                        />
                    </div>

                    {/* เลือกเดือน/ปี */}
                    <div>
                        <Label className="block text-sm font-medium mb-2">
                            เลือกเดือน/ปี <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                            <input
                                ref={monthYearInputRef}
                                type="text"
                                value={searchParams.monthYear ? formatMonthYear(dayjs(searchParams.monthYear + '-01')) : ''}
                                readOnly
                                onClick={() => setMonthYearPickerOpen(true)}
                                placeholder="เลือกเดือน/ปี"
                                className="w-full rounded-lg border border-gray-300 !bg-white px-4 py-3 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <div
                                className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                onClick={() => setMonthYearPickerOpen(true)}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="20"
                                    height="20"
                                    fill="currentColor"
                                    viewBox="0 0 16 16"
                                >
                                    <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-end gap-3">
                        <Button
                            type="button"
                            variant="primary"
                            onClick={handleSearch}
                            disabled={isSearchDisabled}
                            className="primary-root text-white px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <svg
                                className="w-5 h-5 mr-2 inline-block"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                            ค้นหา
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleReset}
                            className="px-6 py-2.5 !bg-orange-500 !text-white"
                        >
                            ล้างข้อมูล
                        </Button>
                    </div>
                </div>

                {/* Search Result Card */}
                {searchResult && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6 border border-gray-200 dark:border-gray-700">
                        <div className="flex flex-col gap-2 text-sm">
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">บริษัท :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.company}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ประเภทอุปกรณ์ :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.equipmentType} - {searchResult?.equipmentTypeName}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">อุปกรณ์ :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.equipment} | {searchResult?.equipDescription}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ตำแหน่งที่ตั้ง :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.location}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ชื่อเช็คชีท :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{renderCheckSheetName(searchResult.checksheetName)}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ผู้รับผิดชอบ :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.assigneeName}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">ฝ่าย :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.part}</span>
                            </div>
                            <div>
                                <span className="text-gray-600 dark:text-gray-400">แผนก :</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">{searchResult.department}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Inspection Table Card */}
                {searchResult && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center mb-4 relative">
                            <div className="flex items-center gap-4 absolute left-0">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-[18px] h-[18px] rounded-full border-2 border-gray-400 bg-gray-200 dark:bg-gray-500"></div>
                                    <span className="text-sm text-gray-900 dark:text-white">แผน</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Image
                                        src="/images/approved.svg"
                                        alt="ปกติ"
                                        width={18}
                                        height={18}
                                        className="brightness-75"
                                    />
                                    <span className="text-sm text-gray-900 dark:text-white">ปกติ</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Image
                                        src="/images/cancel.svg"
                                        alt="ผิดปกติ"
                                        width={18}
                                        height={18}
                                    />
                                    <span className="text-sm text-gray-900 dark:text-white">ผิดปกติ</span>
                                </div>
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex-1 text-center">
                                ใบบันทึกผล PM เดือน {searchParams.monthYear ? formatMonthYear(dayjs(searchParams.monthYear + '-01')) : ''}
                            </h3>
                            {inspectionDataRows.length > 0 && (
                                <Button
                                    type="button"
                                    variant="primary"
                                    onClick={handleExport}
                                    className="primary-root text-white px-4 py-2 absolute right-0 flex items-center gap-2"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                    </svg>
                                    พิมพ์เอกสาร
                                </Button>
                            )}
                        </div>
                        {inspectionDataRows.length === 0 ? (
                            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                ไม่พบข้อมูล
                            </div>
                        ) : (
                            <div
                                key={inspectionTableKey}
                                ref={inspectionTableScrollRef}
                                className="overflow-x-auto notFixedColumn"
                            >
                                <table className="w-full text-sm border-separate border-spacing-0">
                                    <thead>
                                        <tr className="bg-gray-50 dark:bg-gray-700">
                                            <th className="border-b border-r border-t border-l border-gray-300 dark:border-gray-600 px-2 py-2 text-center font-bold text-gray-900 dark:text-white sticky left-0 z-30 bg-gray-50 dark:bg-gray-700 w-[50px] min-w-[50px] align-middle">ที่</th>
                                            <th className="border-b border-r border-t border-gray-300 dark:border-gray-600 px-3 py-2 text-center font-bold text-gray-900 dark:text-white min-w-[200px] sticky left-[50px] z-30 bg-gray-50 dark:bg-gray-700 align-middle shadow-[1px_0_0_0_#d1d5db]">รายการ</th>
                                            {/* 31 วัน */}
                                            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                                                <th key={day} className="border-b border-r border-t border-gray-300 dark:border-gray-600 px-1 py-2 text-center font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 w-8 min-w-[35px] align-middle">
                                                    {day}
                                                </th>
                                            ))}
                                            <th className="border-b border-r border-t border-gray-300 dark:border-gray-600 px-3 py-2 text-center font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 w-[200px] min-w-[200px] align-middle">วิธีการ</th>
                                            <th className="border-b border-r border-t border-gray-300 dark:border-gray-600 px-3 py-2 text-center font-bold text-gray-900 dark:text-white !bg-gray-50 dark:!bg-gray-700 min-w-[250px] align-middle">มาตราฐานการตรวจ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* Data rows */}
                                        {inspectionDataRows.map((row, index) => (
                                            <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                                <td className="border-b border-r border-l border-gray-300 dark:border-gray-600 px-2 py-2 text-center text-gray-900 dark:text-white sticky left-0 z-20 bg-white dark:bg-gray-800 w-[50px] min-w-[50px] align-top">
                                                    {index + 1}
                                                </td>
                                                <td className="border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white sticky left-[50px] z-20 bg-white dark:bg-gray-800 align-top min-w-[200px] shadow-[1px_0_0_0_#d1d5db]">
                                                    {row.item}
                                                </td>
                                                {/* 31 วัน */}
                                                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                                                    <td key={day} className="border-b border-r border-gray-300 dark:border-gray-600 px-1 py-2 text-center min-w-[35px]">
                                                        {row.dayResults && row.dayResults[day] === 'pass' && (
                                                            <div className="flex justify-center">
                                                                <Image
                                                                    src="/images/approved.svg"
                                                                    alt="ผ่าน"
                                                                    width={18}
                                                                    height={18}
                                                                    className="brightness-75"
                                                                />
                                                            </div>
                                                        )}
                                                        {row.dayResults && row.dayResults[day] === 'fail' && (
                                                            <div className="flex justify-center">
                                                                <Image
                                                                    src="/images/cancel.svg"
                                                                    alt="ไม่ผ่าน"
                                                                    width={18}
                                                                    height={18}
                                                                />
                                                            </div>
                                                        )}
                                                        {(!row.dayResults || !row.dayResults[day]) && (
                                                            <div className="flex justify-center">
                                                                <div className="w-[18px] h-[18px] rounded-full border-2 border-gray-400 bg-gray-200 dark:bg-gray-500"></div>
                                                            </div>
                                                        )}
                                                    </td>
                                                ))}
                                                <td className="border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white align-top w-[200px] min-w-[200px]">
                                                    {row.method}
                                                </td>
                                                <td className="border-b border-r border-gray-300 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white align-top min-w-[250px]">
                                                    {row.standard}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                    </div>
                )}
            </div>

            {/* Month/Year Picker Popup */}
            {monthYearPickerOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={monthYearPickerRef}
                        className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'fixed', minWidth: '260px' }}
                    >
                        <MonthPicker
                            onSelect={handleMonthYearSelect}
                            initialDate={searchParams.monthYear ? dayjs(searchParams.monthYear + '-01') : dayjs()}
                        />
                    </div>,
                    document.body,
                )}

            {/* Print Modal */}
            {searchResult && (
                <PMPlanReportMonthPrintModal
                    isOpen={isPrintModalOpen}
                    onClose={() => setIsPrintModalOpen(false)}
                    data={{
                        company: searchResult.company,
                        equipmentType: searchResult.equipmentType,
                        equipmentTypeName: searchResult.equipmentTypeName,
                        equipment: searchResult.equipment,
                        equipDescription: searchResult.equipDescription,
                        location: searchResult.location,
                        checksheetName: searchResult.checksheetName,
                        assigneeName: searchResult.assigneeName,
                        part: searchResult.part,
                        department: searchResult.department,
                        monthYear: searchParams.monthYear ? formatMonthYear(dayjs(searchParams.monthYear + '-01')) : '',
                        rows: inspectionDataRows.map(row => ({
                            ...row,
                            dayResults: row.dayResults as Record<number, 'pass' | 'fail' | string>
                        }))
                    }}
                />
            )}
        </div>
    );
}

// Month Picker Component
function MonthPicker({
    onSelect,
    initialDate,
}: {
    onSelect: (date: dayjs.Dayjs) => void;
    initialDate?: dayjs.Dayjs;
}) {
    const [cur, setCur] = useState(initialDate || dayjs());
    const monthsShort = [
        'ม.ค.',
        'ก.พ.',
        'มี.ค.',
        'เม.ย.',
        'พ.ค.',
        'มิ.ย.',
        'ก.ค.',
        'ส.ค.',
        'ก.ย.',
        'ต.ค.',
        'พ.ย.',
        'ธ.ค.',
    ];

    const monthsFull = [
        'มกราคม',
        'กุมภาพันธ์',
        'มีนาคม',
        'เมษายน',
        'พฤษภาคม',
        'มิถุนายน',
        'กรกฎาคม',
        'สิงหาคม',
        'กันยายน',
        'ตุลาคม',
        'พฤศจิกายน',
        'ธันวาคม',
    ];

    return (
        <div className="select-none w-[260px]">
            {/* ปี */}
            <div className="flex justify-between items-center mb-2">
                <button
                    type="button"
                    data-calendar-nav="prev"
                    onClick={() => setCur(cur.subtract(1, 'year'))}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <ChevronLeft />
                </button>
                <span className="font-medium">{parseInt(cur.format('YYYY')) + 543}</span>
                <button
                    type="button"
                    data-calendar-nav="next"
                    onClick={() => setCur(cur.add(1, 'year'))}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <ChevronRight />
                </button>
            </div>

            {/* ตารางเดือน */}
            <div className="grid grid-cols-3 gap-2">
                {monthsShort.map((label, i) => (
                    <div
                        key={i}
                        title={monthsFull[i]}
                        onClick={() => onSelect(cur.month(i))}
                        className="cursor-pointer rounded px-2 py-1 text-center hover:bg-blue-100 dark:hover:bg-blue-900"
                    >
                        {label}
                    </div>
                ))}
            </div>
        </div>
    );
}

function ChevronLeft() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
        >
            <path
                fillRule="evenodd"
                d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
            />
        </svg>
    );
}

function ChevronRight() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
        >
            <path
                fillRule="evenodd"
                d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
            />
        </svg>
    );
}