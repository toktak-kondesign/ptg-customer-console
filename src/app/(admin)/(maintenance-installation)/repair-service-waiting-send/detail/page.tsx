'use client';
import * as React from 'react';
import { useState, useEffect, useCallback, Suspense } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId } from '@/utils/idEncryption';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/context/auth/AuthContext';
import Swal, { SweetAlertResult } from 'sweetalert2';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';
import Star from "@/components/ui/badges/StarDisplay";
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import { calculateEarnedPointFromTotalMinutes } from '@/utils/scoreUtils';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { useSearchParams } from 'next/navigation';

// Component ที่ใช้ useSearchParams
function PageContent() {
    const searchParams = useSearchParams();
    const staffId = searchParams?.get('staff_id');
    const startDate = searchParams?.get('start_date');
    const endDate = searchParams?.get('end_date');
    const status = searchParams?.get('status');
    const hasAssessment = searchParams?.has('is_assessment');

    const [isOpenStartWork, setIsOpenStartWork] = useState<boolean>(false);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<RowData[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    // const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [selectedRecord, setSelectedRecord] = useState<any>(null);
    const { user } = useAuth();
    const [commentStartWork, setCommentStartWork] = useState('');
    const [commentReturn, setCommentReturn] = useState('');
    const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
    const [now, setNow] = useState(dayjs());
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [responsiblePersonName, setResponsiblePersonName] = useState<string>('');
    const searchTerm = searchParams?.get('search');
    const equipId = searchParams?.get('EquipID');
    const [filters, setFilters] = useState<any>({
        status: status || '3,4,5,6,7,8,9,11,12,13,16,17',
        ...(staffId && { staff_id: staffId }),
        ...(startDate && { assigned_date_start: `${startDate} 00:00:00` }),
        ...(endDate && { assigned_date_end: `${endDate} 23:59:59` }),
        ...(hasAssessment && { is_assessment: 1 }),
        ...(searchTerm && { searchTerm: searchTerm }),
        ...(equipId && { EquipID: equipId })
    })

    dayjs.extend(buddhistEra);
    dayjs.extend(customParseFormat);
    dayjs.locale('th');

    function parseThaiBuddhistDateTime(input?: string): dayjs.Dayjs {
        if (!input) return dayjs('');
        // รองรับรูปแบบ "DD/MM/BBBB HH:mm" และ "DD/MM/BBBB HH:mm:ss" (BBBB = พ.ศ.)
        const m = input.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/);
        if (m) {
            const [, dd, MM, buddhistYear, hh, mm, ss] = m;
            const yyyy = String(parseInt(buddhistYear, 10) - 543);
            const formatted = `${dd}/${MM}/${yyyy} ${hh}:${mm}${ss ? `:${ss}` : ''}`;
            return dayjs(formatted, ss ? 'DD/MM/YYYY HH:mm:ss' : 'DD/MM/YYYY HH:mm', true);
        }
        return dayjs(input);
    }

    function parseThaiDate(thaiDateString: string, isEndDate = false): string {
        const date = dayjs(thaiDateString, 'D MMMM BBBB', 'th');
        if (!date.isValid()) return '';
        return date.format(`YYYY-MM-DD ${isEndDate ? '23:59:59' : '00:00:00'}`);
    }

    useEffect(() => {
        const interval = setInterval(() => {
            setNow(dayjs());
        }, 60000); // อัปเดตทุก 1 นาที

        return () => clearInterval(interval);
    }, []);

    // ดึงข้อมูลผู้รับผิดชอบเมื่อมี staffId
    useEffect(() => {
        if (staffId) {
            fetchResponsiblePersonName(staffId);
        }
    }, [staffId]);

    // โหลดข้อมูลเมื่อมี URL parameters
    useEffect(() => {
        if (staffId || startDate || endDate || status || hasAssessment) {
            fetchServiceList({ page: 1, pageSize: 10 });
        }
    }, [staffId, startDate, endDate, status, hasAssessment]);
    const calculateElapsedTime = (assignedDate: string): string => {
        const now = dayjs(); // อย่าลืมกำหนด now ด้วย

        // เช็คว่ารูปแบบตรงกับ dd/MM/yyyy HH:mm และเป็น พ.ศ.
        const buddhistDateRegex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
        const match = assignedDate.match(buddhistDateRegex);

        let parsedDate: dayjs.Dayjs;

        if (match) {
            const [, day, month, buddhistYear, hour, minute] = match;
            const gregorianYear = parseInt(buddhistYear, 10) - 543;
            const formatted = `${day}/${month}/${gregorianYear} ${hour}:${minute}`;
            parsedDate = dayjs(formatted, 'DD/MM/YYYY HH:mm');
        } else {
            // ใช้ dayjs ตามปกติถ้าไม่ได้อยู่ในรูปแบบพิเศษ
            parsedDate = dayjs(assignedDate);
        }

        if (!parsedDate.isValid()) return '-';

        const diffInMinutes = now.diff(parsedDate, 'minute');
        const days = Math.floor(diffInMinutes / 1440);
        const hours = Math.floor((diffInMinutes % 1440) / 60);
        const minutes = diffInMinutes % 60;

        return `${days} วัน ${hours} ชม. ${minutes} นาที`;
    };

    //   const router = useRouter();
    // Original data from API (with numeric IDs)
    const originalData = [
        {
            id: 1,
            service_no: '68-03-0001<br/><span style="color:#0070f3"> 68-03-0001-1</span>',
            service_items: 1,
            service_date: '30/03/2568 10:25:51',
            service_contact:
                'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
            detail: 'xxxxxxxxx',
            result: '',
            start_date: '30/03/2568 13:25:51',
            end_date: '30/03/2568 17:25:51',
            order_repair: 'xxxxxxxxx',
            results: 'xxxxx',
            service_progress: 0,
            responsible_person: 'นายมานะ มากมี',
            status: 'อยู่ระหว่างดำเนินการ',
            status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
        },
        {
            id: 2,
            service_no: '68-03-0002<br/><span style="color:#0070f3"> 68-03-0002-1</span>',
            service_items: 2,
            service_date: '30/03/2568 10:25:51',
            service_contact:
                'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
            detail: 'xxxxxxxxx',
            result: 'xxxxxxxxx<br/><span style="color:red">ค่าใช้จ่าย : 5,000 บาท</span>',
            start_date: '30/03/2568 13:25:51',
            end_date: '30/03/2568 17:25:51',
            order_repair: 'xxxxxxxxxxxxx',
            results: 'xxxxxxxxxxxx',
            service_progress: 100,
            status: 'ดำเนินการเสร็จแล้ว',
            responsible_person: 'นายดำ มากมี',
            status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
        },
        {
            id: 3,
            service_no: '68-03-0002<br/><span style="color:#0070f3"> 68-03-0002-1</span>',
            service_items: 2,
            service_date: '30/03/2568 10:25:51',
            service_contact:
                'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
            detail: 'xxxxxxxxx',
            result: 'xxxxxxxxx<br/><span style="color:red">ค่าใช้จ่าย : 5,000 บาท</span>',
            start_date: '30/03/2568 13:25:51',
            end_date: '30/03/2568 17:25:51',
            order_repair: 'xxxxxxxxxxxxxxx',
            results: 'xxxxxxxxxxxxx',
            service_progress: 100,
            status: 'พักใบงาน',
            responsible_person: 'นายมานะ มากมี',
            status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
        },
    ];

    const formatDateThaiTime = (dateString: string): string => {
        if (!dateString) return '';
        const date = dayjs(dateString);
        const buddhistYear = date.year() + 543;
        return `${date.format('DD/MM')}/${buddhistYear} ${date.format('HH:mm:ss')}`;
    };

    const formatRepairDuration = (time: number): string => {
        if (isNaN(time)) return '-';

        const days = Math.floor(time / 24);
        const hourWithDecimal = time % 24;

        const hours = Math.floor(hourWithDecimal);
        const minutes = Math.round((hourWithDecimal % 1) * 100); // เพราะ .3 คือ 30 นาที

        return `${days} วัน ${hours} ชม. ${minutes} นาที`;
    };

    const fetchResponsiblePersonName = async (staffId: string) => {
        try {
            const response = await callApi<any>(
                `${API_BASE_URL}/v1/users/view-by-running-no/${staffId}`,
                'GET',
            );
            if (response) {
                setResponsiblePersonName(`${response.firstName_th} ${response.lastName_th}`);
            }
        } catch (error) {
            console.error('เกิดข้อผิดพลาดในการโหลดข้อมูลผู้รับผิดชอบ', error);
        }
    };

    // ตรวจสอบว่าเป็นรายเดือนหรือรายปี
    const getPeriodDisplay = () => {
        if (!startDate || !endDate) {
            console.log('Missing dates:', { startDate, endDate });
            return '';
        }

        const start = dayjs(startDate);
        const end = dayjs(endDate);

        console.log('Date analysis:', {
            startDate,
            endDate,
            startMonth: start.month(),
            startDateNum: start.date(),
            endMonth: end.month(),
            endDateNum: end.date(),
            startYear: start.year(),
            endYear: end.year()
        });

        // ตรวจสอบว่าเป็นรายปี (1 มกราคม ถึง 31 ธันวาคม)
        if (start.month() === 0 && start.date() === 1 &&
            end.month() === 11 && end.date() === 31 &&
            start.year() === end.year()) {
            return `รายปี : ${start.year() + 543}`;
        }

        // ตรวจสอบว่าเป็นรายเดือน (วันที่ 1 ถึงวันสุดท้ายของเดือน)
        if (start.date() === 1 && start.month() === end.month() && start.year() === end.year()) {
            const monthNames = [
                'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
                'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
            ];
            return `รายเดือน : ${monthNames[start.month()]} ${start.year() + 543}`;
        }

        return '';
    };

    const fetchServiceList = useCallback
        (
            async ({
                page = 1,
                pageSize = 10,
                sortColumn = 'create_date',
                sortDirection = 'desc',
                ...extraFilters
            }: {
                page?: number;
                pageSize?: number;
                sortColumn?: string | null;
                sortDirection?: 'asc' | 'desc';
                [key: string]: any;
            } = {}) => {
                setLoading(true);
                try {
                    const merged = { ...filters, ...extraFilters };
                    const query = new URLSearchParams({
                        page: page.toString(),
                        perPage: pageSize.toString(),
                        order: sortColumn || '',
                        sort: sortDirection,
                        ...(merged.searchTerm && { search: merged.searchTerm }),
                        ...(merged.status && { status: merged.status }),
                        ...(merged.serviceTypeFilter && { service_type: merged.serviceTypeFilter }),
                        ...(merged.staff_id && { staff_id: merged.staff_id }),
                        ...(merged.assigned_date_start && { assigned_date_start: merged.assigned_date_start }),
                        ...(merged.assigned_date_end && { assigned_date_end: merged.assigned_date_end }),
                        ...(merged.company_id && { company_id: merged.company_id }),
                        ...(merged.part_id && { part_id: merged.part_id }),
                        ...(merged.department_id && { department_id: merged.department_id }),
                        ...(merged.subdepartment_id && { subdepartment_id: merged.subdepartment_id }),
                        ...(merged.is_assessment && { is_assessment: merged.is_assessment }),
                        ...(merged.EquipID && { EquipID: merged.EquipID }),
                    });

                    const response = await callApi<{ data: any[]; total: number }>(
                        `${API_BASE_URL}/v1/repair-service-assign-records/list?${query.toString()}`
                    );


                    const enrichedData = response.data.map((item, idx) => ({
                        ...item,
                        id: (page - 1) * pageSize + idx + 1,
                        ticket_no: item.ticket_no,
                        ticket_no_assign: item.ticket_no_assign,
                        // ticket_no_assign: `<a href="/repair-service-records/tracking/${item.ticket_no}" target="_blank" rel="noopener noreferrer" style="text-decoration: underline; color: #0070f3;">${item.ticket_no ?? "-"}</a><br/><span style="color:#0070f3">${item.ticket_no_assign ?? ""}</span>`,
                        create_date: item.create_date,
                        // ${item.user_prefix_name ?? ''}
                        service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
                        detail: item.detail || '',
                        solution_detail: (() => {
                            const resultText = item.solution_detail ?? '';
                            const cost = item.expenses ?? "";
                            if (cost && !isNaN(Number(cost))) {
                                const formattedCost = Number(cost).toLocaleString();
                                return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
                            }
                            return resultText;
                        })(),
                        assigned_date: item.assigned_date || '',
                        estimate_date: item.estimate_date || '',
                        order_repair: item.order_repair || '',
                        diagnosis: item.diagnosis || '',
                        carry_out_repairs: item.carry_out_repairs || '',
                        responsible_person: item.action_name || '',
                        // status: item.status || '',
                        // estimate_work_time: item.estimate_work_time
                        //   ? `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.estimate_work_time}</span>`
                        //   : '',
                        service_progress: Number(item.service_progress ?? 0),
                    }));

                    setData(enrichedData);
                    setTotalCount(response.total);
                } catch (error) {
                    console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
                } finally {
                    setLoading(false);
                }
            }, [filters]);

    // useEffect(() => {
    //   fetchServiceList({ page: 1, pageSize: 10 });
    // }, []);

    // const handleSearch = (filters: any) => {
    //   setFilters(filters);
    //   fetchServiceList({ ...filters, page: 1, pageSize: 10 });
    // };
    // Use original data with numeric IDs for display
    const externalRepairList: RowData[] = originalData;

    // Handler for print
    const handlePrint = (id: string | number) => {
        const found = data.find((item) => item.serviceReq_id === id);
        setSelectedRecord(found || null);
        setIsOpenPrint(true);
        console.log('HANDLE PRINT CLICKED :::', id);
    };


    const handleRate = (id: string | number) => {
        const found = data.find((item) => item.serviceReq_id === id);
        setSelectedRecord(found || null);
        setIsOpen(true);
    };

    // const handleStartWork = (id: string | number) => {
    //   setIsOpenStartWork(true);
    // };

    const handleStopWork = async (id: string | number) => {
        const found = data.find((item) => item.serviceReq_id === id);
        setSelectedRecord(found || null);

        const result: SweetAlertResult = await Swal.fire({
            title: 'คุณแน่ใจหรือไม่?',
            text: 'คุณต้องการยกเลิกการพักใบงานนี้ใช่หรือไม่?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#f00',
            confirmButtonText: 'ยืนยัน',
            cancelButtonText: 'ยกเลิก',
        });

        if (result.isConfirmed) {
            try {
                const payload = {
                    serviceReqAssign_id: found?.serviceReqAssign_id,
                };

                const response = await callApi<any>(
                    `${API_BASE_URL}/v1/repair-service-assign-records/continue`,
                    'POST',
                    payload
                );

                if (response?.status === true) {
                    Swal.fire({
                        icon: 'success',
                        title: 'สำเร็จ!',
                        text: 'ใบงานถูกนำกลับมาทำงานต่อเรียบร้อยแล้ว',
                        timer: 1500,
                        showConfirmButton: false,
                    });
                    setRefetchTrigger((prev) => prev + 1);
                    fetchServiceList({ ...filters, page: 1, pageSize: 10 });
                } else {
                    throw new Error(response?.message || 'ไม่สามารถดำเนินการได้');
                }
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด',
                    text: 'ไม่สามารถดำเนินการได้',
                });
            }
        }
    };

    const handleStartWork = (id: string | number) => {
        const found = data.find((item) => item.serviceReq_id === id);
        setSelectedRecord(found || null);
        setIsOpenStartWork(true); (true);
    };

    const handleSubmitStartWork = async () => {
        if (!selectedRecord) return;

        try {
            const payload = {
                serviceReqAssign_id: selectedRecord.serviceReqAssign_id,
                suspend_StartDate: dayjs().format("YYYY-MM-DD HH:mm"),
                suspend_remark: commentStartWork
            };

            await callApi(`${API_BASE_URL}/v1/repair-service-assign-records/suspend`, "POST", payload);


            Swal.fire('สำเร็จ', 'บันทึกพักใบงานเรียบร้อยแล้ว', 'success');

            setIsOpenStartWork(false);
            setCommentStartWork('');
            setSelectedRecord(null);

            // รีเฟรชตาราง
            fetchServiceList();
        } catch (error) {
            console.error("บันทึกพักใบงานล้มเหลว", error);
            Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถบันทึกพักใบงานได้', 'error');
        }
    };

    const closelStartWorkModal = () => {
        setIsOpenStartWork(false);
        setCommentStartWork('');
        setSelectedRecord(null);
    };

    const handleAssessmentRating = async () => {
        if (!selectedRecord) return;

        try {
            const payload = {
                is_assessment: 1,
                assessment_star: rating,
                assessment_remark: comment,
            };

            const response = await callApi(
                `${API_BASE_URL}/v1/repair-service-records/assessment/${selectedRecord.serviceReq_id}`,
                "POST",
                payload
            );

            if (response) {
                Swal.fire('สำเร็จ', 'ส่งการประเมินเรียบร้อยแล้ว', 'success');
            };
            setIsOpen(false);
            setComment('');
            setRating(0);
            setSelectedRecord(null);

            // รีเฟรชตาราง
            fetchServiceList({ ...filters, page: 1, pageSize: 10 });
        } catch (error) {
            console.error("บันทึกการประเมินล้มเหลว", error);
            Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถส่งการประเมินได้', 'error');
        }
    };

    const closeAssessmentModal = () => {
        setIsOpen(false);
        setComment('');
        setRating(0);
        setSelectedRecord(null);
    };

    return (
        <div className="p-4">
            <PrintModal_V2
                isOpen={isOpenPrint}
                onClose={() => setIsOpenPrint(false)}
                data={{
                    section1: {
                        id: selectedRecord?.serviceReq_id,
                        create_date: selectedRecord?.create_date
                            ? selectedRecord.create_date.split(' ')[0]
                            : '-',
                        create_time: selectedRecord?.create_date
                            ? selectedRecord.create_date.split(' ')[1] || '-'
                            : '-',
                        username: selectedRecord?.create_by_name || '-',
                        user_code: selectedRecord?.empCode || '-',
                        position: selectedRecord?.positions || '-',
                        part_name: selectedRecord?.part_name || '-',
                        department: selectedRecord?.department_name || '-',
                        phone: selectedRecord?.user_phone || '-',
                        ticket_no: selectedRecord?.ticket_no || '-',
                        ticket_no_assign: selectedRecord?.ticket_no_assign || '-',
                        assigned_date: selectedRecord?.assigned_date || '-',
                        estimate_date: selectedRecord?.estimate_date || '-',
                        status: selectedRecord?.status || '-',
                        serviceReq_assignList: selectedRecord?.serviceReq_assignList || [],
                        diagnosis: selectedRecord?.diagnosis || '-',
                        carry_out_repairs: selectedRecord?.carry_out_repairs || '-',
                        serviceReq_date: selectedRecord?.serviceReq_date || '-',
                        staff_list: Array.isArray(selectedRecord?.staff_list)
                            ? selectedRecord.staff_list.map((staff: any) => `${staff?.firstName_th} ${staff?.lastName_th}`)
                            : [],
                        logoUrl: user?.logo,

                    },
                    section2: data,
                }}
            />

            <Modal
                isOpen={isOpen}
                onClose={closeAssessmentModal}
                className="max-w-[584px] p-5 lg:p-8"
            >
                <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
                    ประเมินความพึงพอใจ
                </h4>
                {/* ดาวให้คะแนน */}
                <div className="mb-4 flex items-center justify-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHover(star)}
                            onMouseLeave={() => setHover(0)}
                            className="focus:outline-none"
                        >
                            <svg
                                className={`h-8 w-8 transition-colors ${(hover || rating) >= star
                                    ? "text-yellow-400"
                                    : "text-gray-300"
                                    }`}
                                fill="currentColor"
                                viewBox="0 0 20 20"
                            >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.176 3.617a1 1 0 00.95.69h3.8c.969 0 1.371 1.24.588 1.81l-3.073 2.234a1 1 0 00-.364 1.118l1.176 3.617c.3.921-.755 1.688-1.54 1.118l-3.073-2.234a1 1 0 00-1.176 0l-3.073 2.234c-.784.57-1.838-.197-1.539-1.118l1.175-3.617a1 1 0 00-.364-1.118L2.535 9.044c-.783-.57-.38-1.81.588-1.81h3.8a1 1 0 00.95-.69l1.176-3.617z" />
                            </svg>
                        </button>
                    ))}
                </div>
                {/* กล่องความเห็น */}
                <textarea
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                    rows={4}
                    placeholder="ความเห็นของผู้รับบริการ..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                />

                {/* ปุ่ม action */}
                <div className="flex justify-end gap-2">
                    <button
                        type="submit"
                        onClick={handleAssessmentRating}
                        disabled={rating === 0 || !comment.trim()}
                        className={`primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition ${rating === 0 || !comment.trim()
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'hover:bg-blue-700 focus:ring-4 focus:ring-blue-300'
                            }`}
                    >
                        บันทึก
                    </button>
                    <button
                        type="button"
                        onClick={closeAssessmentModal}
                        className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                    >
                        ยกเลิก
                    </button>
                </div>
            </Modal>

            <Modal
                isOpen={isOpenStartWork}
                onClose={closelStartWorkModal}
                className="max-w-[584px] p-5 lg:p-8"
            >
                <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
                    บันทึกพักใบงาน
                </h4>
                {selectedRecord?.ticket_no_assign ? (
                    <p>
                        เลขที่แจ้งซ่อม :&nbsp;
                        <span
                            dangerouslySetInnerHTML={{
                                __html: selectedRecord.ticket_no_assign.replace(
                                    /<[^>]+>/g,
                                    '' // ลบ tag ก่อน
                                ).replace(
                                    /(JR\d{10})\s(JR\d{10}-\d+)/,
                                    (_: any, normal: any, highlighted: any) => `${normal} <span style="color:#0070f3">${highlighted}</span>`
                                )
                            }}
                        />
                    </p>
                ) : (
                    <p>เลขที่แจ้งซ่อม : -</p>
                )}
                <p>วันที่แจ้ง : {selectedRecord?.create_date ? `${selectedRecord.create_date} น.` : '-'}</p>
                {selectedRecord?.create_by_name ? (() => {
                    return (
                        <>
                            <p>ผู้ขอรับบริการ : {selectedRecord.create_by_name || '-'}</p>
                            <p>ตำแหน่ง : {selectedRecord.positions || '-'}</p>
                            <p>แผนก : {selectedRecord.department_name || '-'}</p>
                            <p>โทร : {selectedRecord.user_phone || '-'}</p>
                        </>
                    );
                })() : <p>ผู้ขอรับบริการ : -</p>}

                {/* {selectedRecord?.action_name ? (() => {
          const raw = selectedRecord.action_name.trim();
          const cleaned = raw.replace(/\n/g, '').replace(/\s\s+/g, ' ').trim();

          const nameMatch = cleaned.match(/^(.*?)<br\s*\/?>/i);
          const positionMatch = cleaned.match(/ตำแหน่ง\s(.*?)<br\s*\/?>/i);
          const departmentMatch = cleaned.match(/แผนก\s(.*?)<\/span>/i);
          const phoneMatch = cleaned.match(/โทร\.\s(.*?)<\/span>/i);

          return (
            <>
              <p>ผู้ขอรับบริการ : {nameMatch?.[1]?.trim() || '-'}</p>
              <p>ตำแหน่ง : {positionMatch?.[1]?.trim() || '-'}</p>
              <p>แผนก : {departmentMatch?.[1]?.trim() || '-'}</p>
              <p>โทร : {phoneMatch?.[1]?.trim() || '-'}</p>
            </>
          );
        })() : <p>ผู้ขอรับบริการ : -</p>} */}

                {/* <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no_assign?.replace(/<[^>]+>/g, '') ?? '-'}</p>
        <p>วันที่แจ้ง : {formatDateThaiTime(selectedRecord?.create_date) ?? '-'}</p>
        <p>
          ผู้ขอรับบริการ :{' '}
          {selectedRecord?.create_by_name ?? selectedRecord?.action_name?.replace(/<[^>]+>/g, '') ?? '-'}
        </p> */}
                {/* <p>ระบุเหตุผลที่ขอพักใบงาน </p> */}
                <textarea
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                    rows={4}
                    placeholder="ระบุเหตุผลที่ขอพักใบงานเพื่อบันทึกรายการ..."
                    value={commentStartWork}
                    onChange={(e) => setCommentStartWork(e.target.value)}
                />

                {/* ปุ่ม action */}
                <div className="flex justify-end gap-2">
                    <button
                        type="submit"
                        onClick={handleSubmitStartWork}
                        disabled={!commentStartWork.trim()}
                        className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition 
              ${!commentStartWork.trim()
                                ? 'bg-gray-400 cursor-not-allowed text-white'
                                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}
  `}
                    >
                        บันทึก
                    </button>
                    <button
                        type="button"
                        onClick={closelStartWorkModal}
                        className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                    >
                        ยกเลิก
                    </button>
                </div>
            </Modal>
            <PageBreadCrumb
                pageTitle="รายการซ่อมส่งงานช่าง"
                pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการซ่อมส่งงานช่าง']}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            {!searchParams?.get('hide_staff') && (
                <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <span className="font-medium text-gray-700">ผู้รับผิดชอบ :</span>
                            <span className="ml-2 text-gray-900">
                                {responsiblePersonName || '-'}
                            </span>
                        </div>
                        <div>
                            <span className="font-medium text-gray-700">{getPeriodDisplay()}</span>
                        </div>
                    </div>
                </div>
            )}
                <div className="mt-3">
                    <DataTable
                        key={refetchTrigger}
                        className="w-full text-sm"
                        id="user-groups-table"
                        columns={[
                            { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                            {
                                id: 'ticket_no_assign',
                                label: 'เลขที่แจ้งซ่อม',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                renderCell: (_, row) => (
                                    <div style={{ lineHeight: '1.2', margin: 0, padding: 0 }}>
                                        <a
                                            href={`/external-repair-list/form/${row.serviceReq_id}?mode=view&type=external&no=${row.ticket_no_assign}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{
                                                textDecoration: 'underline',
                                                color: '#0070f3',
                                                display: 'inline-block',
                                                lineHeight: '1.2',
                                                margin: 0,
                                                padding: 0,
                                            }}
                                        >
                                            {row.ticket_no ?? '-'}
                                        </a>
                                        <br />
                                        <span style={{ color: '#0070f3', lineHeight: '1.2', display: 'inline-block', margin: 0, padding: 0 }}>
                                            {row.ticket_no_assign ?? ''}
                                        </span>
                                    </div>
                                )
                            },
                            {
                                id: 'create_date',
                                label: 'วันที่แจ้งซ่อม',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                renderCell: (value) => <p>{value && `${value} น.`}</p>,
                            },
                            {
                                id: 'service_contact',
                                label: 'ผู้ขอรับบริการ',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
                            },
                            {
                                id: 'detail',
                                label: 'รายละเอียดของปัญหาที่แจ้งซ่อม',
                                align: 'left',
                                width: '200px',
                                sortable: true,
                                renderCell: (_, row) => {
                                    const assignList = row.serviceReq_assignList;

                                    if (!Array.isArray(assignList) || assignList.length === 0) {
                                        return <span>-</span>;
                                    }

                                    return (
                                        <div style={{ minWidth: 200, maxWidth: 360, width: 360 }} className="whitespace-normal break-words">
                                            {assignList.map((assign: any, idx: number) => (
                                                <div key={idx} className="mb-2">
                                                    <div className="font-medium text-gray-900 whitespace-normal break-words">
                                                        {assign.xVehicleID_c} | {assign.EquipDescription}&nbsp;
                                                        {assign.FileData.length > 0 ? (
                                                            <svg className="w-4 h-4 ml-2 inline-block text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                                            </svg>
                                                        ) : ''}
                                                    </div>
                                                    <div className=" text-gray-900 whitespace-normal break-words">{assign.problem_detail}</div>

                                                    {/* bullet repair list */}
                                                    {Array.isArray(assign.repair_list) && assign.repair_list.length > 0 && (
                                                        <ul className="list-disc pl-5 mt-1 text-sm text-gray-700 whitespace-normal break-words">
                                                            {assign.repair_list.map((r: any, i: number) => (
                                                                <li key={i}>{r.repair_list_name}</li>
                                                            ))}
                                                        </ul>
                                                    )}

                                                    {/* คั่นระหว่างรายการ */}
                                                    {idx < assignList.length - 1 && (
                                                        <hr className="my-2 border-t border-gray-200" />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    );
                                },
                            },
                            {
                                id: 'solution_detail',
                                label: 'ผลการดำเนินงาน',
                                align: 'left',
                                width: '200px',
                                sortable: true,
                                renderCell: (value) => (
                                    <div style={{ minWidth: 200, maxWidth: 360, width: 360, wordBreak: 'break-all' }}
                                        dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                    />
                                ),
                            },
                            {
                                id: 'assigned_date',
                                label: 'วันที่เริ่ม',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                renderCell: (value) => <p>{value && `${value} น.`}</p>,
                            },
                            {
                                id: 'estimate_date',
                                label: 'เสร็จสิ้นภายในวันที่',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                // renderCell: (value) => <p>{value && `${value} น.`}</p>,
                                renderCell: (_, row) => {
                                    const estimateDate = row.estimate_date;
                                    const finishDate = row.finish_date;
                                    if (finishDate) {
                                        return <p>{finishDate && `${finishDate} น.`}</p>;
                                    } else {
                                        return <p>{estimateDate && `${estimateDate} น.`}</p>;
                                    }
                                }
                            },
                            {
                                id: 'diagnosis',
                                label: 'ผลการวินิฉัย',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                width: '200px',
                                renderCell: (value) => (
                                    <div style={{ minWidth: 200, maxWidth: 360, width: 360 }} className="whitespace-normal break-words"
                                        dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                    />
                                ),
                            },
                            {
                                id: 'carry_out_repairs',
                                label: 'คำสั่งให้ดำเนินการซ่อม',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                width: '200px',
                                renderCell: (value) => (
                                    <div style={{ minWidth: 200, maxWidth: 360, width: 360 }} className="whitespace-normal break-words"
                                        dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                    />
                                ),
                            },
                            {
                                id: 'action_name',
                                label: 'ผู้รับผิดชอบ',
                                align: 'left',
                                nowrap: false,
                                sortable: true,
                                width: '200px',
                                renderCell: (_, row) => {
                                    const names =
                                        Array.isArray(row.staff_list) && row.staff_list.length
                                            ? row.staff_list
                                                .map((s: any) => [s?.firstName_th, s?.lastName_th].filter(Boolean).join(' '))
                                                .filter(Boolean)
                                                .join(', ')
                                            : Array.isArray(row.supplier_list) && row.supplier_list.some((s: any) => s?.supplier_id)
                                                ? row.supplier_list.map((s: any) => s?.supplier_name).filter(Boolean).join(', ')
                                                : '';

                                    // const score = calculateScoreFromAssignList(row);
                                    const startDt = parseThaiBuddhistDateTime(row?.assigned_date);
                                    const endDt = parseThaiBuddhistDateTime(row?.estimate_date);
                                    const hasValidRange =
                                        startDt.isValid() && endDt.isValid() && endDt.diff(startDt, 'minute') >= 0;
                                    const totalMinutes = hasValidRange ? endDt.diff(startDt, 'minute') : 0;
                                    const earnedPoint = calculateEarnedPointFromTotalMinutes(totalMinutes);
                                    const score = earnedPoint > 0 ? String(earnedPoint) : '';

                                    return (
                                        <div
                                            style={{
                                                minWidth: 200,            // กันหด
                                                maxWidth: 700,            // คุมไม่ให้กว้างเกิน
                                                whiteSpace: 'normal',     // ให้ตัดบรรทัดตามธรรมชาติ
                                                wordBreak: 'break-word',  // กันคำยาว/ชื่อยาวล้น
                                                lineHeight: 1.4,
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                <span>{names || '-'}</span>
                                                {score ? (
                                                    <span
                                                        style={{
                                                            position: 'relative',
                                                            display: 'inline-block',
                                                            width: 20,
                                                            height: 20,
                                                            borderRadius: '50%',
                                                            border: '2px solid #dc2626',
                                                            backgroundColor: 'transparent',
                                                            color: '#000',
                                                            fontSize: 11,
                                                            fontWeight: 'bold',
                                                            textAlign: 'center',
                                                            lineHeight: '16px',
                                                        }}
                                                    >
                                                        {score}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>
                                    );
                                },
                            },
                            {
                                id: 'status',
                                label: 'สถานะ',
                                align: 'center',
                                nowrap: true,
                                sortable: true,
                                renderCell: (value, row: RowData) => {
                                    const { label, isOverdue } = calculateElapsedTimeWithOverdue(row as any);
                                    return (
                                        <>
                                            {value ? (
                                                <StatusServiceBadge status={value.toString()} />
                                            ) : (
                                                ""
                                            )}
                                            <div style={{ color: '#0070f3' }}>
                                                ระยะเวลาซ่อม<br />
                                                {label}
                                                {isOverdue && (
                                                    <span style={{ color: 'red', marginLeft: 4 }} title="เกินเวลาที่ประเมินไว้">
                                                        ⏰
                                                    </span>
                                                )}
                                            </div>
                                            {row.is_assessment ? (
                                                <Star rating={row.assessment_star} />
                                            ) : (
                                                ""
                                            )}
                                        </>
                                    );
                                },
                            },
                            {
                                id: 'percen',
                                label: '% งานแล้วเสร็จ',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                renderCell: (_, row) => (
                                    <ProgressBar
                                        value={row.status === 'ดำเนินการเสร็จแล้ว' ? 100 : 0}
                                        height="6"
                                        displayText={true}
                                    />
                                ),
                            },

                            {
                                id: 'actions',
                                label: 'ดำเนินการ',
                                align: 'center',
                                nowrap: true,
                                sortable: false,
                                renderCell: (_, row) => {
                                    const raw = String(row.ticket_no_assign ?? '');

                                    return (
                                        <TableActions
                                            id={row.serviceReq_id}
                                            viewHref="/external-repair-list/form"
                                            viewType={{
                                                type: Array.isArray(row.supplier_list) && row.supplier_list.length > 0 ? 'external' : 'internal',
                                            }}
                                            viewNo={raw}
                                            onStartWork={
                                                row.status === 'พักใบงาน' || row.status === 'ส่งซ่อมภายนอก' ||
                                                    row.status === 'ดำเนินการเสร็จแล้ว' || row.status === 'คืนงาน'
                                                    ? undefined
                                                    : (id) => {
                                                        setSelectedRecord(row);
                                                        handleStartWork(id);
                                                    }
                                            }
                                            onStopWork={
                                                row.status === 'ส่งซ่อมภายนอก' || row.status === 'ดำเนินการเสร็จแล้ว' || row.status === 'คืนงาน'
                                                    ? undefined
                                                    : row.status === 'พักใบงาน'
                                                        ? (id) => {
                                                            setSelectedRecord(row);
                                                            handleStopWork(id);
                                                        }
                                                        : undefined
                                            }
                                            // onRate={row.status === 'ดำเนินการเสร็จแล้ว' ? (id) => { handleRate(id) } : undefined}
                                            onPrint={(id) => handlePrint(id)}
                                        />
                                    )
                                }
                            },
                        ]}
                        isLoading={loading}
                        data={data}
                        // data={externalRepairList}
                        totalCount={totalCount}
                        hasPagination={true}
                        initialPageSize={10}
                        pageSizeOptions={[10, 25, 50, 100]}
                        onFetchData={fetchServiceList}
                        defaultSortColumn="create_date"
                        defaultSortDirection="desc"
                        stateSave={true}
                        stateDuration={0}
                    />
                </div>
            </div>
        </div>
    );
}

// Wrapper component with Suspense boundary
export default function RepairServiceWaitingSendDetailPage() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" role="status">
                        <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">Loading...</span>
                    </div>
                    <p className="mt-2 text-gray-600">กำลังโหลด...</p>
                </div>
            </div>
        }>
            <PageContent />
        </Suspense>
    );
}
