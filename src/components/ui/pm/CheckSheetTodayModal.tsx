'use client';
import callApi from '@/services/api';
import Swal from 'sweetalert2';
import { useEffect, useState } from 'react';
import Button from "@/components/ui/button/Button";
import Image from 'next/image';
import { CheckupTaskProps, RecordingProps, InspectionProps, DataCheckSheetNoPlanProps, InspectionItem } from '@/types/pm';
import { decodeHtmlEntities, getImageUrl } from '@/utils/helper';
import { Input, Select } from 'antd';
import dayjs from 'dayjs';
import { formatDate, formatDateThai } from '@/utils/dateUtils';
import { useRouter } from 'next/navigation';
import { prepareSaveFormData } from '@/utils/checksheetUtils';
const { TextArea } = Input;
import Select2 from "@/components/ui/select/Select2";

export default function CheckSheetTodayModal({ checksheetId, isOpen, onClose }: { checksheetId: string, isOpen: boolean, onClose: () => void }) {
    const [selectedTask, setSelectedTask] = useState<CheckupTaskProps>();
    const [recordingData, setRecordingData] = useState<RecordingProps>();
    // const [dataCheckSheet, setDataCheckSheet] = useState<DataCheckSheetNoPlanProps>();
    const [inspectionItems, setInspectionItems] = useState<InspectionProps[]>([]);
    const [modalStep, setModalStep] = useState<'inspection' | 'summary'>('inspection');
    const [commentExpandedItems, setCommentExpandedItems] = useState<number[]>([]);
    const [expandedItems, setExpandedItems] = useState<number[]>([]);
    const [additionalPdfFile, setAdditionalPdfFile] = useState<File | null>(null);
    const [summaryText, setSummaryText] = useState('');
    const [userData, setUserData] = useState<any>({});

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                setUserData(JSON.parse(storedUser));
            } catch (error) {
                console.error("Error parsing user data", error);
            }
        }
    }, []);
    const router = useRouter();
    const [selectOptionsEquiptments, setSelectOptionsEquiptments] = useState<any[]>([]);
    const [selectedEquipment, setSelectedEquipment] = useState<any>(null);
    // ระบุกะ: 0 = ไม่ระบุกะ, 1 = กะ 1, 2 = กะ 2
    const [workShift, setWorkShift] = useState<number>(0);

    const toMinutes = (t: string): number | null => {
        // รองรับเฉพาะรูปแบบ HH.MM (ครบ 4 หลัก) เท่านั้น
        const m = String(t || '').match(/^(\d{2})\.(\d{2})$/);
        if (!m) return null;
        const hh = Number(m[1]);
        const mm = Number(m[2]);
        if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
        if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
        return hh * 60 + mm;
    };

    const formatTimeDot = (raw: string): string => {
        // รับเฉพาะตัวเลข 0-9 สูงสุด 4 หลัก แล้วแสดงรูปแบบ HH.MM
        // ถ้าชั่วโมง > 23 หรือ นาที > 59 -> clamp (เช่น 10.60 => 10.59)
        const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
        if (digits.length === 0) return '';
        if (digits.length <= 2) {
            // allow partial HH, but keep leading zero (เช่น 08)
            if (digits.length === 1) return digits;
            const hh = Number(digits);
            if (!Number.isFinite(hh)) return '';
            return hh > 23 ? '23' : digits;
        }

        const hhRaw = Number(digits.slice(0, 2));
        const hh = Number.isFinite(hhRaw) ? Math.min(hhRaw, 23) : 0;

        // 3 digits: HH.M (ยังไม่ครบ 2 หลักของนาที)
        if (digits.length === 3) {
            const m1Raw = Number(digits.slice(2, 3));
            const m1 = Number.isFinite(m1Raw) ? Math.min(m1Raw, 5) : 0; // หลักสิบนาที 0-5
            return `${String(hh).padStart(2, '0')}.${String(m1)}`;
        }

        // 4 digits: HH.MM
        const mmRaw = Number(digits.slice(2, 4));
        const mm = Number.isFinite(mmRaw) ? Math.min(mmRaw, 59) : 0;
        return `${String(hh).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
    };

    const normalizeTimeOnBlur = (value: string): string => {
        // เติม 0 ให้ครบเมื่อกรอกไม่ครบหลัก แล้ว blur
        // ตัวอย่าง: 134 -> 13.40
        const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
        if (digits.length === 0) return '';

        // 1 digit: H -> 0H.00
        if (digits.length === 1) {
            const hh = Math.min(Number(digits), 23);
            return `${String(hh).padStart(2, '0')}.00`;
        }
        // 2 digits: HH -> HH.00
        if (digits.length === 2) {
            const hh = Math.min(Number(digits), 23);
            return `${String(hh).padStart(2, '0')}.00`;
        }
        // 3 digits: HHM -> HH.M0 (M เป็นหลักสิบนาที)
        if (digits.length === 3) {
            const hh = Math.min(Number(digits.slice(0, 2)), 23);
            const tensMin = Math.min(Number(digits.slice(2, 3)), 5);
            return `${String(hh).padStart(2, '0')}.${String(tensMin)}0`;
        }
        // 4 digits: HHMM -> clamp ด้วย formatTimeDot
        return formatTimeDot(digits);
    };

    const applySwapIfNeeded = (next: any) => {
        const startStr = String(next.data_timeStart ?? '');
        const endStr = String(next.data_timeEnd ?? '');
        const startMin = toMinutes(startStr);
        const endMin = toMinutes(endStr);
        if (startMin !== null && endMin !== null && endMin < startMin) {
            const tmp = next.data_timeStart;
            next.data_timeStart = next.data_timeEnd;
            next.data_timeEnd = tmp;
        }
        return next;
    };

    const handleItemTimeChange = (
        itemId: number,
        field: 'data_timeStart' | 'data_timeEnd',
        value: string,
    ) => {
        setInspectionItems((items) =>
            items.map((it) => {
                if (it.id !== itemId) return it;
                const formatted = formatTimeDot(value);
                let next: any = { ...it, [field]: formatted };
                next = applySwapIfNeeded(next);

                const hasStart = String(next.data_timeStart ?? '').trim() !== '';
                const hasEnd = String(next.data_timeEnd ?? '').trim() !== '';
                // สำหรับ check_results = 3 เมื่อกรอกครบ 2 ช่องให้ถือว่า "ผ่าน"
                return { ...next, status: hasStart && hasEnd ? 'pass' : null };
            }),
        );
    };

    const handleItemTimeBlur = (itemId: number, field: 'data_timeStart' | 'data_timeEnd') => {
        setInspectionItems((items) =>
            items.map((it) => {
                if (it.id !== itemId) return it;
                const current = String((it as any)?.[field] ?? '');
                const normalized = normalizeTimeOnBlur(current);
                let next: any = { ...it, [field]: normalized };
                next = applySwapIfNeeded(next);
                const hasStart = String(next.data_timeStart ?? '').trim() !== '';
                const hasEnd = String(next.data_timeEnd ?? '').trim() !== '';
                return { ...next, status: hasStart && hasEnd ? 'pass' : null };
            }),
        );
    };

    const getCheckResults = (apiItem: any, item: any): number => {
        if (apiItem?.check_results) return Number(apiItem.check_results);
        if (item?.optionType === 'choice') return 1;
        if (item?.optionType === 'textNote') return 2;
        if (item?.optionType === 'specifyTime') return 3;
        return 1;
    };

    useEffect(() => {
        fetchSelectEquiptments();
    }, []);

    const fetchSelectEquiptments = async () => {
        const response = await callApi<any>('/v1/select/equiptment-by-company-id', 'POST');

        if (response.length > 0) {
            const optionsEquiptments = response.map((item: any) => ({
                value: item.EquipID,
                label: `${item.EquipID} | ${item.Description}`
            }));
            setSelectOptionsEquiptments(optionsEquiptments);
        }
    }


    const toggleItemComment = (itemId: number) => {
        setCommentExpandedItems((prev) =>
            prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
        );
    };

    // Lightbox state
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxImages, setLightboxImages] = useState<string[]>([]);
    const [lightboxIndex, setLightboxIndex] = useState(0);

    const handleImageClick = (images: string[], index: number) => {
        setLightboxImages(images);
        setLightboxIndex(index);
        setLightboxOpen(true);
    };

    const handleImageUpload = (itemId: number, event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files || files.length === 0) return;

        // เก็บ reference ของ input element เพื่อ reset ภายหลัง
        const inputElement = event.target;

        // ตรวจสอบจำนวนรูปภาพที่มีอยู่แล้ว
        const currentItem = inspectionItems.find((item) => item.id === itemId);
        const currentImageCount = currentItem?.images?.length || 0;
        const maxImages = 3;
        const remainingSlots = maxImages - currentImageCount;

        // ถ้ามีรูปครบ 3 ภาพแล้ว แสดงข้อความเตือนและไม่ให้เพิ่ม
        if (currentImageCount >= maxImages) {
            Swal.fire({
                title: 'ไม่สามารถเพิ่มรูปภาพได้',
                text: `แต่ละรายการสามารถเพิ่มรูปภาพได้มากสุด ${maxImages} ภาพเท่านั้น`,
                icon: 'warning',
                confirmButtonText: 'ตกลง',
            });
            // Reset input value
            if (inputElement) {
                inputElement.value = '';
            }
            return;
        }

        // จำกัดจำนวนไฟล์ที่เลือกให้ไม่เกินจำนวนที่เหลือ
        const filesToProcess = Array.from(files).slice(0, remainingSlots);
        const filesToReject = Array.from(files).slice(remainingSlots);

        // ถ้ามีไฟล์ที่เกิน ให้แจ้งเตือน
        if (filesToReject.length > 0) {
            Swal.fire({
                title: 'เพิ่มรูปภาพบางส่วน',
                text: `สามารถเพิ่มได้อีก ${remainingSlots} ภาพ (แต่ละรายการจำกัด ${maxImages} ภาพ) ไฟล์ที่เกินจะไม่ถูกเพิ่ม`,
                icon: 'info',
                confirmButtonText: 'ตกลง',
            });
        }

        // Create preview URLs for the uploaded images
        const newImageUrls: string[] = [];
        const totalFiles = filesToProcess.length;

        filesToProcess.forEach((file) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                newImageUrls.push(reader.result as string);
                if (newImageUrls.length === totalFiles) {
                    // Update the item with new images
                    setInspectionItems((items) =>
                        items.map((item) =>
                            item.id === itemId ? { ...item, images: [...item.images, ...newImageUrls] } : item,
                        ),
                    );
                    // Reset input value หลังจากอัปเดต state เสร็จแล้ว เพื่อให้สามารถเลือกรูปเดิมได้อีกครั้ง
                    setTimeout(() => {
                        if (inputElement) {
                            inputElement.value = '';
                        }
                    }, 100);
                }
            };
            reader.readAsDataURL(file);
        });
    };

    const toggleItemStatus = (itemId: number, newStatus: 'pass' | 'fail') => {
        setInspectionItems((items) =>
            items.map((item) =>
                item.id === itemId
                    ? { ...item, status: item.status === newStatus ? null : newStatus }
                    : item,
            ),
        );
    };

    const handleRemoveImage = (itemId: number, imageIndex: number) => {
        setInspectionItems((items) =>
            items.map((item) =>
                item.id === itemId
                    ? { ...item, images: item.images.filter((_, idx) => idx !== imageIndex) }
                    : item,
            ),
        );
    };

    const toggleItemInfo = (itemId: number) => {
        setExpandedItems((prev) =>
            prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
        );
    };

    useEffect(() => {
        if (checksheetId !== '' && isOpen) {
            getCheckSheetNoPlan();
        }
    }, [checksheetId, isOpen]);

    const getCheckSheetNoPlan = async () => {
        try {
            const response: any = await callApi<{ checksheet_id: string }>(`/v1/maintenance-plan/get-check-sheet-no-plan?checksheet_id=${checksheetId}`, 'GET');
            setRecordingData(response.data);

            // สร้าง inspectionItems จาก checksheetList_info
            if (response.data.checksheet_list) {
                const transformedItems: InspectionItem[] = response.data.checksheet_list.map(
                    (item: any, index: number) => {
                        // แปลง check_results เป็น optionType
                        const optionType =
                            item.check_results === 1
                                ? 'choice'
                                : item.check_results === 2
                                    ? 'textNote'
                                    : item.check_results === 3
                                        ? 'specifyTime'
                                    : 'choice';

                        return {
                            id: index + 1,
                            name: decodeHtmlEntities(item.checkpoint_name) || '',
                            optionType: optionType,
                            isCaptured: item.is_require_images || 3,
                            status: null as 'pass' | 'fail' | null,
                            standard: decodeHtmlEntities(item.standards) || '',
                            method: decodeHtmlEntities(item.inspection_methods) || '',
                            abnormalAction: decodeHtmlEntities(item.abnormal_behavior) || '',
                            value: '',
                            data_timeStart: '',
                            data_timeEnd: '',
                            imgEquip: '', // ไม่ใช้ imgEquip จาก mockup
                            images: [],
                        };
                    },
                );
                setInspectionItems(transformedItems);
            }
        } catch (error: any) {
            // Keep empty array on error, or you can show error message
            // setChecksheetList([]);
            // setTotalList(0);
        } finally {
            // setIsLoading(false);
        }

    }

    const handlePassAll = () => {
        setInspectionItems((items) =>
            items.map((item) => {
                // ตั้งค่า status เป็น 'pass' เฉพาะรายการที่มีปุ่ม (choice type)
                // ไม่ตั้งค่าสำหรับ textNote type ที่ไม่มีปุ่ม
                if (item.optionType === 'choice' || item.optionType === 1) {
                    return { ...item, status: 'pass' as const };
                }
                // คงค่าเดิมสำหรับ textNote type
                return item;
            }),
        );
    };

    const handleNextToSummary = () => {
        // ไปหน้า summary
        setModalStep('summary');
    };

    const handleBackToInspection = () => {
        setModalStep('inspection');
    };

    // ตรวจสอบว่ามีรายการที่ไม่ครบถ้วนหรือไม่ (disable ปุ่ม "ถัดไป")
    const hasRequiredImageWarning = (): boolean => {
        if (!recordingData?.checksheet_list || !Array.isArray(recordingData.checksheet_list)) {
            return false;
        }

        for (let i = 0; i < inspectionItems.length; i++) {
            const item = inspectionItems[i];
            const apiItem = recordingData?.checksheet_list[i];

            if (!apiItem) continue;

            const checkResults = getCheckResults(apiItem, item);
            // ตรวจสอบ check_results = 1: ต้องเลือก "ปกติ" หรือ "ไม่ปกติ" (status ต้องไม่เป็น null)
            if (checkResults === 1) {
                if (item.status === null || item.status === undefined) {
                    return true; // ยังไม่ได้เลือกสถานะ
                }
            }

            // ตรวจสอบ check_results = 2: ต้องกรอกค่า (value ต้องไม่ว่าง)
            if (checkResults === 2) {
                if (!item.value || item.value.trim() === '') {
                    return true; // ยังไม่ได้กรอกค่า
                }
            }

            // ตรวจสอบ check_results = 3: ต้องกรอกเวลาเริ่มต้น/สิ้นสุด
            if (checkResults === 3) {
                const hasStart = String((item as any).data_timeStart ?? '').trim() !== '';
                const hasEnd = String((item as any).data_timeEnd ?? '').trim() !== '';
                if (!hasStart || !hasEnd) return true;
            }

            // ตรวจสอบเงื่อนไขการบังคับเพิ่มรูป
            const isRequireImages = apiItem.is_require_images || item.isCaptured || 1;
            const hasImages = item.images && item.images.length > 0;

            // เงื่อนไขการบังคับเพิ่มรูป:
            // is_require_images = 1: ไม่บังคับ
            // is_require_images = 2: บังคับเมื่อ status = 'fail' (ทั้ง check_results = 1 และ 2)
            // is_require_images = 3: บังคับเสมอ
            const isRequired =
                isRequireImages === 3 ||
                (isRequireImages === 2 && item.status === 'fail');

            if (isRequired && !hasImages) {
                return true; // มีรายการที่ต้องบังคับเพิ่มรูปแต่ยังไม่มีรูป
            }
        }

        return false;
    };

    const calculateSummary = () => {
        const total = inspectionItems.length;
        const pass = inspectionItems.filter((item) => item.status === 'pass').length;
        const fail = inspectionItems.filter((item) => item.status === 'fail').length;
        return { total, pass, fail };
    };

    const handleSaveData = async () => {
        const summary = calculateSummary();
        // คำนวณ qty_na จาก checksheetList_info สำหรับส่ง API
        const qtyNa = recordingData?.checksheet_list?.filter((item: any) => item.check_results === 2).length || 0;

        // ตรวจสอบว่ามีรายการผิดปกติหรือไม่
        const hasAbnormalItems = summary.fail > 0;
        let shouldSendRepair = false; // เก็บสถานะว่าต้องการส่งซ่อมหรือไม่

        // ถ้ามีรายการผิดปกติ ให้แสดงแจ้งเตือนเพื่อยืนยันก่อนบันทึก
        if (hasAbnormalItems) {
            const confirmResult = await Swal.fire({
                title: 'พบรายการผิดปกติ',
                text: `มีรายการผิดปกติ ${summary.fail} รายการ ต้องการดำเนินการส่งซ่อมหรือไม่?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'ใช่, ส่งซ่อม',
                cancelButtonText: 'ไม่ส่ง',
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                reverseButtons: true,
            });

            // ไม่ว่าจะเลือก 'ใช่, ส่งซ่อม' หรือ 'ไม่ส่ง' ทั้งคู่จะบันทึกข้อมูล
            if (confirmResult.isConfirmed) {
                shouldSendRepair = true;
            } else {
                shouldSendRepair = false;
            }
        }

        try {
            // Show loading
            Swal.fire({
                title: 'กำลังบันทึก...',
                text: 'กรุณารอสักครู่',
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                },
            });

            const formData = await prepareSaveFormData({
                summaryText,
                passCount: summary.pass,
                failCount: summary.fail,
                totalCount: summary.total,
                qtyNa,
                additionalPdfFile,
                inspectionItems,
                recordingData,
                checksheetId,
            });

            if (selectedEquipment != '') {
                formData.append('equipmentId', selectedEquipment);
            }

            // work_shift: 0, 1, 2 | is_shift: ไม่ระบุกะ=0, ระบุกะ=1
            formData.append('work_shift', String(workShift));
            formData.append('is_shift', workShift === 0 ? '0' : '1');

            // Call API
            const resultSave: any = await callApi(
                '/v1/maintenance-plan/save-check-sheet-no-plan',
                'POST',
                formData,
            );

            if (summary.fail > 0) {
                if (shouldSendRepair && resultSave?.status == 200) {
                    const dataSave = resultSave?.data;
                    router.push(`/repair-service-records/formPlan/${dataSave[0].plan_id}`);
                }

                await Swal.fire('บันทึกสำเร็จ!', 'ข้อมูลถูกบันทึกเรียบร้อยแล้ว', 'success');
            } else {
                await Swal.fire('บันทึกสำเร็จ!', 'ข้อมูลถูกบันทึกเรียบร้อยแล้ว', 'success');
            }

            // ปิด modal และ reset state หลังบันทึกสำเร็จ
            onClose();
        } catch (error: any) {
            console.error('[บันทึก] Error:', error);
            Swal.fire({
                title: 'เกิดข้อผิดพลาด',
                text: error?.response?.data?.message || error?.message || 'ไม่สามารถบันทึกข้อมูลได้',
                icon: 'error',
                confirmButtonText: 'ตกลง',
            });
        }
    };

    const handleAdditionalPdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (!file) {
            setAdditionalPdfFile(null);
            return;
        }
        const isPdf =
            file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        if (!isPdf) {
            setAdditionalPdfFile(null);
            e.target.value = '';
            Swal.fire({
                title: 'ไฟล์ไม่ถูกต้อง',
                text: 'กรุณาเลือกไฟล์ PDF เท่านั้น',
                icon: 'warning',
                confirmButtonText: 'ตกลง',
            });
            return;
        }
        setAdditionalPdfFile(file);
    };

    const handleItemValueChange = (itemId: number, value: string) => {
        // อนุญาตเฉพาะตัวเลขและทศนิยม (เช่น 10.5, 123.456, 0.5)
        // อนุญาตให้มีจุดทศนิยมได้ 1 จุด และตัวเลขก่อนและหลังจุด
        const numericPattern = /^-?\d*\.?\d*$/;

        // ถ้า value เป็นค่าว่างหรือตรงกับ pattern ให้อัพเดท
        if (value === '' || numericPattern.test(value)) {
            const normalizeNumeric = (raw: string): string => {
                const v = String(raw ?? '');
                // ตัด leading zero เฉพาะกรณีเป็น "จำนวนเต็ม" ที่ขึ้นต้นด้วย 0 (เช่น 09 -> 9)
                if (/^-?0\d+$/.test(v)) return String(Number(v));
                // ตัด leading zero เฉพาะกรณีมีทศนิยมและมีเลขก่อนจุดมากกว่า 1 หลัก (เช่น 09.5 -> 9.5)
                if (/^-?0\d+\.\d*$/.test(v)) {
                    const [intPart, frac = ''] = v.split('.');
                    return `${String(Number(intPart))}.${frac}`;
                }
                return v;
            };

            const normalizedValue = normalizeNumeric(value);

            setInspectionItems((items) => {
                const item = items.find((it) => it.id === itemId);
                if (!item) return items;

                // หา apiItem ที่ตรงกับ itemId (index = itemId - 1)
                const itemIndex = itemId - 1;
                const apiItem = recordingData?.checksheet_list?.[itemIndex];

                // ถ้าเป็น check_results = 2 (textNote) และมี min_value/max_value ให้ตรวจสอบค่า
                let newStatus: 'pass' | 'fail' | null = item.status;
                if (
                    apiItem?.check_results === 2 &&
                    normalizedValue !== '' &&
                    normalizedValue.trim() !== '' &&
                    !isNaN(parseFloat(normalizedValue))
                ) {
                    const numValue = parseFloat(normalizedValue);
                    const minValue = apiItem.min_value !== null && apiItem.min_value !== undefined
                        ? parseFloat(String(apiItem.min_value))
                        : null;
                    const maxValue = apiItem.max_value !== null && apiItem.max_value !== undefined
                        ? parseFloat(String(apiItem.max_value))
                        : null;

                    // ตรวจสอบว่าค่าอยู่ในช่วงหรือไม่
                    if (minValue !== null && maxValue !== null) {
                        // มีทั้ง min และ max
                        newStatus = numValue >= minValue && numValue <= maxValue ? 'pass' : 'fail';
                    } else if (minValue !== null) {
                        // มีเฉพาะ min
                        newStatus = numValue >= minValue ? 'pass' : 'fail';
                    } else if (maxValue !== null) {
                        // มีเฉพาะ max
                        newStatus = numValue <= maxValue ? 'pass' : 'fail';
                    }
                    // ถ้าไม่มี min และ max ไม่ต้องอัพเดท status
                } else if (normalizedValue === '' || normalizedValue.trim() === '') {
                    // ถ้าลบค่าว่าง ให้ reset status
                    newStatus = null;
                }

                return items.map((it) =>
                    it.id === itemId ? { ...it, value: normalizedValue, status: newStatus } : it,
                );
            });
        }
    };

    const handleItemCommentChange = (itemId: number, comment: string) => {
        setInspectionItems((items) => items.map((it) => (it.id === itemId ? { ...it, comment } : it)));
    };

    return (
        <>
            {isOpen && (
                <div className="fixed inset-0 z-[1060] flex items-start justify-center bg-black bg-opacity-50 overflow-y-auto p-2 sm:p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-6xl my-2 sm:my-8">
                        {/* Modal Header */}
                        <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-start mb-4">
                                <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                    {formatDate(dayjs().format('YYYY-MM-DD'))}
                                </h2>
                                <button
                                    onClick={onClose}
                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M6 18L18 6M6 6l12 12"
                                        />
                                    </svg>
                                </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                                <div className="w-full">
                                    <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400 mb-3">
                                        {decodeHtmlEntities(recordingData?.checksheet_name || "")}
                                    </h3>

                                    <div className="text-sm space-y-1.5 sm:space-y-1 text-gray-700 dark:text-gray-300">
                                        <div className="flex flex-wrap sm:flex-nowrap">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                                                ผู้รับผิดชอบ
                                            </span>
                                            <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                                                : {userData?.name}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap sm:flex-nowrap">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                                                แผนก
                                            </span>
                                            <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                                                : {userData?.department_name}
                                            </span>
                                        </div>

                                        <div className="flex flex-col sm:flex-row sm:items-center mt-3 sm:mt-5 gap-1 sm:gap-0">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                                                เลขที่อุปกรณ์
                                            </span>
                                            <div className="w-full sm:flex-1 max-w-md">
                                                <Select2
                                                    options={selectOptionsEquiptments}
                                                    value={selectedEquipment}
                                                    onChange={(value: any) => setSelectedEquipment(value)}
                                                    placeholder="เลือกเครื่องจักร / อุปกรณ์"
                                                    isSearchable={true}
                                                />
                                            </div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row sm:items-center mt-3 sm:mt-5 gap-1 sm:gap-0">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                                                ระบุกะ
                                            </span>
                                            <div className="w-full sm:flex-1 max-w-md">
                                                <Select2
                                                    options={[
                                                        { value: '0', label: 'ไม่ระบุกะ' },
                                                        { value: '1', label: 'กะ 1' },
                                                        { value: '2', label: 'กะ 2' },
                                                    ]}
                                                    value={String(workShift)}
                                                    onChange={(value: string) => setWorkShift(Number(value))}
                                                    placeholder="เลือกระบุกะ"
                                                    isSearchable={false}
                                                />
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap sm:flex-nowrap mt-2">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">คำอธิบาย</span>
                                            <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                                                : {decodeHtmlEntities(recordingData?.checksheet_description) || '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                {recordingData?.checkpoint_image && (
                                    <div className="flex justify-center md:justify-end items-center mt-2 md:-mt-4">
                                        <div className="w-48 h-48 sm:w-full sm:h-64 relative rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                                            <Image
                                                src={getImageUrl(recordingData.checkpoint_image)}
                                                alt="Image"
                                                fill
                                                onClick={() =>
                                                    handleImageClick(
                                                        [getImageUrl(recordingData.checkpoint_image)],
                                                        0,
                                                    )
                                                }
                                                className="cursor-pointer hover:opacity-80 transition-opacity object-contain"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modal Body - Inspection Items */}
                        {modalStep === 'inspection' ? (
                            <div className="p-3 sm:p-6">
                                <div className="space-y-4">
                                    {inspectionItems.map((item: InspectionProps, index: number) => {
                                        // ใช้ชื่อจาก checksheetList_info ถ้ามี
                                        const apiItem = recordingData?.checksheet_list?.[index];
                                        const displayName = decodeHtmlEntities(apiItem?.checkpoint_name) || item.name;

                                        // ตรวจสอบว่าต้องบังคับเพิ่มรูปหรือไม่
                                        const isRequireImages = apiItem?.is_require_images || item.isCaptured || 1;
                                        const checkResults = getCheckResults(apiItem, item);

                                        // เงื่อนไขการบังคับเพิ่มรูป:
                                        // is_require_images = 1: ไม่บังคับ
                                        // is_require_images = 2: บังคับเมื่อ status = 'fail' (ทั้ง check_results = 1 และ 2)
                                        // is_require_images = 3: บังคับเสมอ
                                        const isRequired =
                                            isRequireImages === 3 ||
                                            (isRequireImages === 2 && item.status === 'fail');
                                        const hasImages = item.images && item.images.length > 0;
                                        const showWarning = isRequired && !hasImages;

                                        return (
                                            <div key={item.id}>
                                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                                                        <div className="flex-1 w-full">
                                                            <h4 className="flex items-start gap-3 sm:gap-4 font-medium text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                                                                {(() => {
                                                                    // ใช้รูปภาพจาก checksheetList_info.images ถ้ามี
                                                                    const imagePath =
                                                                        apiItem?.images && apiItem.images.trim() !== ''
                                                                            ? apiItem.images
                                                                            : null;
                                                                    if (imagePath) {
                                                                        const imageUrl = getImageUrl(imagePath);
                                                                        return (
                                                                            <Image
                                                                                src={imageUrl}
                                                                                alt="Image"
                                                                                width={60}
                                                                                height={60}
                                                                                onClick={() => handleImageClick([imageUrl], 0)}
                                                                                className="rounded-lg cursor-pointer hover:opacity-80 transition-opacity flex-shrink-0"
                                                                            />
                                                                        );
                                                                    }
                                                                    return null;
                                                                })()}
                                                                <span>
                                                                    {' '}
                                                                    {item.id}. {displayName}
                                                                </span>
                                                            </h4>
                                                        </div>

                                                        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
                                                            {/* ปุ่มรูปภาพ: แสดงในทุกข้อ */}
                                                            <div className="relative items-center">
                                                                <input
                                                                    type="file"
                                                                    accept="image/*"
                                                                    multiple
                                                                    onChange={(e) => handleImageUpload(item.id, e)}
                                                                    className="hidden"
                                                                    id={`image-upload-${item.id}`}
                                                                />
                                                                <label
                                                                    htmlFor={`image-upload-${item.id}`}
                                                                    className="cursor-pointer inline-flex items-center justify-center w-10 h-10 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                                                                >
                                                                    {item.images.length > 0 ? (
                                                                        <div className="relative">
                                                                            <svg
                                                                                className="w-10 h-10 text-green-600 dark:text-green-400"
                                                                                fill="none"
                                                                                stroke="currentColor"
                                                                                viewBox="0 0 24 24"
                                                                            >
                                                                                <path
                                                                                    strokeLinecap="round"
                                                                                    strokeLinejoin="round"
                                                                                    strokeWidth={2}
                                                                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                                                />
                                                                            </svg>
                                                                            <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                                                                {item.images.length}
                                                                            </span>
                                                                        </div>
                                                                    ) : (
                                                                        <svg
                                                                            className="w-10 h-10 text-gray-600 dark:text-gray-400"
                                                                            fill="none"
                                                                            stroke="currentColor"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path
                                                                                strokeLinecap="round"
                                                                                strokeLinejoin="round"
                                                                                strokeWidth={2}
                                                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                                            />
                                                                        </svg>
                                                                    )}
                                                                </label>
                                                            </div>
                                                            {/* ปุ่ม "ปกติ" และ "ไม่ปกติ": แสดงเมื่อ check_results เป็น 1 */}
                                                            {(apiItem
                                                                ? apiItem.check_results === 1
                                                                : item.optionType === 'choice') && (
                                                                    <>
                                                                        <button
                                                                            onClick={() => toggleItemStatus(item.id, 'pass')}
                                                                            className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors ${item.status === 'pass'
                                                                                ? 'bg-green-500 text-white'
                                                                                : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                                                                }`}
                                                                        >
                                                                            ปกติ
                                                                        </button>
                                                                        <button
                                                                            onClick={() => toggleItemStatus(item.id, 'fail')}
                                                                            className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors ${item.status === 'fail'
                                                                                ? 'bg-red-500 text-white'
                                                                                : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                                                                }`}
                                                                        >
                                                                            ไม่ปกติ
                                                                        </button>
                                                                    </>
                                                                )}
                                                            {/* Input สำหรับกรอกตัวเลข: แสดงเมื่อ check_results เป็น 2 */}
                                                            {(apiItem
                                                                ? apiItem.check_results === 2
                                                                : item.optionType === 'textNote') && (
                                                                    <Input
                                                                        type="text"
                                                                        inputMode="decimal"
                                                                        value={item.value}
                                                                        onChange={(e) => handleItemValueChange(item.id, e.target.value)}
                                                                        className="!w-24"
                                                                        placeholder="0.00"
                                                                        pattern="[0-9]*\.?[0-9]*"
                                                                    />
                                                                )}

                                                            {/* Input สำหรับระบุเวลา: แสดงเมื่อ check_results เป็น 3 */}
                                                            {(apiItem
                                                                ? apiItem.check_results === 3
                                                                : item.optionType === 'specifyTime') && (
                                                                    <div className="flex items-center gap-2">
                                                                        <Input
                                                                            type="text"
                                                                            inputMode="numeric"
                                                                            value={(item as any).data_timeStart ?? ''}
                                                                            onChange={(e) =>
                                                                                handleItemTimeChange(item.id, 'data_timeStart', e.target.value)
                                                                            }
                                                                            onBlur={() => handleItemTimeBlur(item.id, 'data_timeStart')}
                                                                            className="!w-24"
                                                                            placeholder="00.00"
                                                                        />
                                                                        <span className="text-gray-500">-</span>
                                                                        <Input
                                                                            type="text"
                                                                            inputMode="numeric"
                                                                            value={(item as any).data_timeEnd ?? ''}
                                                                            onChange={(e) =>
                                                                                handleItemTimeChange(item.id, 'data_timeEnd', e.target.value)
                                                                            }
                                                                            onBlur={() => handleItemTimeBlur(item.id, 'data_timeEnd')}
                                                                            className="!w-24"
                                                                            placeholder="23.59"
                                                                        />
                                                                    </div>
                                                                )}

                                                            <button
                                                                onClick={() => toggleItemComment(item.id)}
                                                                className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center ${commentExpandedItems.includes(item.id)
                                                                    ? 'bg-blue-600 text-white'
                                                                    : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                                                    }`}
                                                                title="Comment"
                                                            >
                                                                <svg
                                                                    className="w-5 h-5"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    viewBox="0 0 24 24"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        strokeWidth={2}
                                                                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                                                    />
                                                                </svg>
                                                            </button>

                                                            <button
                                                                onClick={() => toggleItemInfo(item.id)}
                                                                className="px-3 sm:px-4 py-2 border-2 border-blue-500 text-blue-500 rounded-lg text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900"
                                                            >
                                                                info
                                                            </button>
                                                        </div>
                                                    </div>
                                                    {/* ข้อความเตือนสีแดงเมื่อบังคับเพิ่มรูปแต่ยังไม่มีรูป - แสดงข้างล่างของส่วนปุ่ม */}
                                                    {showWarning && (
                                                        <div className="px-4 pb-2">
                                                            <p className="text-xs text-red-500 dark:text-red-400 text-right">
                                                                * กรุณาเพิ่มรูปภาพ
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Image Thumbnails */}
                                                    {item.images.length > 0 && (
                                                        <div className="m-2 p-3 bg-green-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                                                            <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                                                รูปภาพที่แนบ ({item.images.length})
                                                            </h5>
                                                            <div className="flex flex-wrap gap-2">
                                                                {item.images.map((image, idx) => (
                                                                    <div key={idx} className="relative group">
                                                                        <img
                                                                            src={image}
                                                                            alt={`${item.name} - ${idx + 1}`}
                                                                            className="w-20 h-20 object-cover rounded-lg cursor-pointer border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 transition-colors"
                                                                            onClick={() => handleImageClick(item.images, idx)}
                                                                        />
                                                                        <button
                                                                            onClick={() => handleRemoveImage(item.id, idx)}
                                                                            className="absolute top-0 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                                                        >
                                                                            <svg
                                                                                className="w-4 h-4"
                                                                                fill="none"
                                                                                stroke="currentColor"
                                                                                viewBox="0 0 24 24"
                                                                            >
                                                                                <path
                                                                                    strokeLinecap="round"
                                                                                    strokeLinejoin="round"
                                                                                    strokeWidth={2}
                                                                                    d="M6 18L18 6M6 6l12 12"
                                                                                />
                                                                            </svg>
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Expandable Info Section */}
                                                    {expandedItems.includes(item.id) && (
                                                        <div className="m-2 p-4 bg-yellow-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                                                            <div className="space-y-3 text-sm">
                                                                <div>
                                                                    <h5 className="font-bold text-cyan-700 dark:text-gray-300 mb-1">
                                                                        มาตรฐานการตรวจสอบ:
                                                                    </h5>
                                                                    <p className="text-gray-600 dark:text-gray-400">
                                                                        {decodeHtmlEntities(apiItem?.standards) || item.standard}
                                                                    </p>
                                                                </div>
                                                                <div>
                                                                    <h5 className="font-bold text-cyan-700 dark:text-gray-300 mb-1">
                                                                        วิธีการตรวจสอบและอุปกรณ์ที่ใช้:
                                                                    </h5>
                                                                    <p className="text-gray-600 dark:text-gray-400">
                                                                        {decodeHtmlEntities(apiItem?.inspection_methods) || item.method}
                                                                    </p>
                                                                </div>
                                                                <div>
                                                                    <h5 className="font-bold text-cyan-700 dark:text-gray-300 mb-1">
                                                                        ข้อปฏิบัติเมื่อผิดปกติ:
                                                                    </h5>
                                                                    <p className="text-gray-600 dark:text-gray-400">
                                                                        {decodeHtmlEntities(apiItem?.abnormal_behavior) || item.abnormalAction}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Expandable Comment Section */}
                                                    {commentExpandedItems.includes(item.id) && (
                                                        <div className="m-2 p-4 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                                                            <div className="flex flex-col gap-2">
                                                                <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                                                    Comment
                                                                </label>
                                                                <TextArea
                                                                    value={item.comment || ''}
                                                                    onChange={(e) => handleItemCommentChange(item.id, e.target.value)}
                                                                    rows={2}
                                                                    placeholder="กรอกข้อความ..."
                                                                    className="w-full"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 sm:p-6">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                                    ผลการสรุปงาน / ข้อเสนอแนะ
                                </h3>
                                <textarea
                                    value={summaryText}
                                    onChange={(e) => setSummaryText(e.target.value)}
                                    className="w-full h-40 p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200 resize-none"
                                    placeholder="กรุณากรอกผลการสรุปงานและข้อเสนอแนะ..."
                                />

                                {/* Additional PDF */}
                                <div className="mt-4">
                                    <label className="block text-sm font-medium mb-2">
                                        เอกสารเพิ่มเติม
                                    </label>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                                        (รองรับเอกสาร .pdf file เท่านั้น)
                                    </p>
                                    {!additionalPdfFile ? (
                                        <div className="flex flex-wrap items-center gap-3">
                                            <input
                                                type="file"
                                                accept="application/pdf,.pdf"
                                                onChange={handleAdditionalPdfChange}
                                                id="pdf-file-input"
                                                className="hidden"
                                            />
                                            <label
                                                htmlFor="pdf-file-input"
                                                className="cursor-pointer px-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
                                            >
                                                Choose File
                                            </label>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">No file chosen</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3">
                                            <p className="flex-1 text-sm text-gray-700 dark:text-gray-200 truncate">
                                                {additionalPdfFile.name}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setAdditionalPdfFile(null)}
                                                className="px-3 py-2 rounded-md border border-red-300 dark:border-red-600 text-sm text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                                                title="ลบไฟล์"
                                            >
                                                ลบไฟล์
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Summary Statistics */}
                                <div className="mt-6 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                                        สรุปผลการตรวจสอบ
                                    </h4>
                                    <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
                                        <div>
                                            <div className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">
                                                {calculateSummary().total}
                                            </div>
                                            <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">ทั้งหมด</div>
                                        </div>
                                        <div>
                                            <div className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">
                                                {calculateSummary().pass}
                                            </div>
                                            <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">ปกติ</div>
                                        </div>
                                        <div>
                                            <div className="text-2xl sm:text-3xl font-bold text-red-600 dark:text-red-400">
                                                {calculateSummary().fail}
                                            </div>
                                            <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">ไม่ปกติ</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Modal Footer */}
                        <div className="p-4 sm:p-6 border-t border-gray-200 dark:border-gray-700 flex flex-wrap justify-end gap-2 sm:gap-3">
                            {modalStep === 'inspection' ? (
                                <>
                                    <Button
                                        variant="outline"
                                        onClick={handlePassAll}
                                        className="!bg-green-600 text-white hover:!bg-green-700 flex-1 sm:flex-initial"
                                    >
                                        ปกติทั้งหมด
                                    </Button>
                                    <Button
                                        variant="primary"
                                        onClick={handleNextToSummary}
                                        disabled={hasRequiredImageWarning()}
                                        className="primary-root text-white disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-initial"
                                    >
                                        ถัดไป
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button
                                        variant="primary"
                                        onClick={handleSaveData}
                                        className="primary-root text-white flex-1 sm:flex-initial"
                                    >
                                        บันทึก
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleBackToInspection}
                                        className="flex-1 sm:flex-initial"
                                    >
                                        ย้อนกลับ
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Lightbox Modal */}
            {lightboxOpen && (
                <div className="fixed inset-0 z-[1070] flex items-center justify-center bg-black bg-opacity-90 p-4">
                    <button
                        onClick={() => setLightboxOpen(false)}
                        className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
                    >
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>

                    {/* Previous Button */}
                    {lightboxImages.length > 1 && (
                        <button
                            onClick={() =>
                                setLightboxIndex((prev) => (prev > 0 ? prev - 1 : lightboxImages.length - 1))
                            }
                            className="absolute left-4 text-white hover:text-gray-300"
                        >
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15 19l-7-7 7-7"
                                />
                            </svg>
                        </button>
                    )}

                    {/* Image */}
                    <div className="max-w-6xl max-h-[90vh] w-full h-full flex items-center justify-center">
                        <img
                            src={lightboxImages[lightboxIndex]}
                            alt={`Image ${lightboxIndex + 1}`}
                            className="max-w-full max-h-full object-contain"
                        />
                    </div>

                    {/* Next Button */}
                    {lightboxImages.length > 1 && (
                        <button
                            onClick={() =>
                                setLightboxIndex((prev) => (prev < lightboxImages.length - 1 ? prev + 1 : 0))
                            }
                            className="absolute right-4 text-white hover:text-gray-300"
                        >
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 5l7 7-7 7"
                                />
                            </svg>
                        </button>
                    )}

                    {/* Image Counter */}
                    {lightboxImages.length > 1 && (
                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white px-4 py-2 rounded-full text-sm">
                            {lightboxIndex + 1} / {lightboxImages.length}
                        </div>
                    )}
                </div>
            )}
        </>
    )
}