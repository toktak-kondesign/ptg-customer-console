'use client';

import React from 'react';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import { Image } from 'antd';
import ShowImage from '@/app/(admin)/(maintenance-installation)/repair-service-waiting-approve/ShowImage';

type TicketDetailsInlineModalProps = {
    open: boolean;
    onClose: () => void;
    ticketNo?: string; // ticket_no_assign
    title?: string;
};

type AssignRecord = {
    ticket_no_assign?: string;
    ticket_no?: string;
    create_date?: string;
    serviceReq_date?: string;
    assigned_date?: string;
    estimate_date?: string;
    empCode?: string;
    create_by_name?: string;
    positions?: string;
    company_name?: string;
    part_name?: string;
    department_name?: string;
    subdepartment_name?: string;
    status?: string;
    solution_detail?: string;
    diagnosis?: string;
    carry_out_repairs?: string;
    expenses?: number | string;
    reqClose_date?: string;
    is_retroact?: number;
    serviceType_id?: string;
    serviceReq_assignList?: Array<{
        serviceReq_assignList_id?: string;
        xVehicleID_c?: string;
        EquipDescription?: string;
        problem_detail?: string;
        latest_mileage?: number | string | null;
        actual_mileage?: number | string | null;
        working_hours?: number | string | null;
        empName?: string;
        FileData?: Array<{ linkFile?: string; file_name?: string }>;
        repair_list?: Array<{ repair_list_name: string }>;
    }>;
    image_name?: any[];
    staff_list?: Array<{ firstName_th?: string; lastName_th?: string; running_no?: number }>;
    supplier_list?: Array<{ supplier_code?: string; supplier_name?: string; running_no?: number }>;
    serviceReqAssign_id?: string;
};

type WorkNote = {
    date: string;
    startHour: string;
    startMinute: string;
    endHour: string;
    endMinute: string;
    duration: string;
    detail: string;
    remark: string;
};

type SuspensionItem = {
    date: string;
    endDate: string;
    time_range: string;
    duration: string;
    solution_detail: string;
    status: string;
    remark: string;
};

const TicketDetailsInlineModal: React.FC<TicketDetailsInlineModalProps> = ({ open, onClose, ticketNo, title }) => {
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [data, setData] = React.useState<AssignRecord | null>(null);
    const [userData, setUserData] = React.useState<any>(null);
    const [logs, setLogs] = React.useState<Array<{ log_date: string; log_title: string; log_by_name?: string; log_description?: string }>>([]);
    const [workNotes, setWorkNotes] = React.useState<WorkNote[]>([]);
    const [suspensions, setSuspensions] = React.useState<SuspensionItem[]>([]);

    const fetchUserData = async (user_id: string) => {
        try {
            const responseEditData = await callApi<any>(
                `${API_BASE_URL}/v1/users/view-by-running-no/${user_id}`,
                'GET',
            );
            setUserData(responseEditData);
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    };

    React.useEffect(() => {
        if (!open || !ticketNo) return;
        let cancelled = false;
        (async () => {
            try {
                setLoading(true);
                setError(null);
                setData(null);
                const res = await callApi<any>(`${API_BASE_URL}/v1/repair-service-assign-records/list?ticket_no_assign=${encodeURIComponent(ticketNo)}`, 'GET');
                const list = Array.isArray(res?.data) ? res.data : [];
                const row = list?.find((it: any) => it?.ticket_no_assign === ticketNo) || list?.[0] || null;

                if (!cancelled) setData(row);

                // Fetch user data if create_by exists
                if (row?.create_by) {
                    fetchUserData(row.create_by);
                }
                if (row?.ticket_no) {
                    try {
                        const track = await callApi<any>(`${API_BASE_URL}/v1/track-repair-status/view/${row.ticket_no}`, 'GET');
                        const reqLog = Array.isArray(track?.reqLog) ? track.reqLog : [];
                        if (!cancelled) setLogs(reqLog);
                    } catch { }
                } else {
                    if (!cancelled) setLogs([]);
                }

                // Fetch work notes and suspension list if assign id exists
                if (row?.serviceReqAssign_id) {
                    try {
                        const resWn = await callApi<any>(`${API_BASE_URL}/v1/assign-task/list?page=1&perPage=100&serviceReq_assign=${row.serviceReqAssign_id}`, 'GET');
                        const rows = resWn?.data || [];
                        const formatted: WorkNote[] = rows.map((item: any) => {
                            const date = item.working_date ? dayjs(item.working_date).add(543, 'year').format('DD/MM/YYYY') : '';
                            const [sh, sm] = (item.times_start || '00:00').split(':');
                            const [eh, em] = (item.times_end || '00:00').split(':');
                            const h = Math.floor(Number(item.total_times || 0));
                            const m = Math.round((Number(item.total_times || 0) - h) * 100);
                            return {
                                date,
                                startHour: sh,
                                startMinute: sm,
                                endHour: eh,
                                endMinute: em,
                                duration: `${h} ชั่วโมง ${m} นาที`,
                                detail: item.descriptions || '',
                                remark: item.remark || '',
                            };
                        });
                        if (!cancelled) setWorkNotes(formatted);
                    } catch { }

                    try {
                        const resSp = await callApi<any>(`${API_BASE_URL}/v1/repair-service-assign-records/suspend-list?serviceReqAssign_id=${row.serviceReqAssign_id}`, 'GET');
                        const suspensionData = resSp?.data ?? [];
                        const getApproveStatusText = (approveStatus?: number): string => {
                            switch (approveStatus) {
                                case 1:
                                    return 'รออนุมัติ';
                                case 2:
                                    return 'อนุมัติ';
                                case 3:
                                    return 'ไม่อนุมัติ';
                                default:
                                    return '-';
                            }
                        };
                        const formattedSusp: SuspensionItem[] = suspensionData.map((item: any) => {
                            const startDate = dayjs(item.suspend_StartDate);
                            const endDate = item.suspend_EndDate ? dayjs(item.suspend_EndDate) : null;
                            const startDateBuddhist = startDate.isValid() ? startDate.add(543, 'year').format('DD/MM/YYYY') : '';
                            const endDateBuddhist = endDate && endDate.isValid() ? endDate.add(543, 'year').format('DD/MM/YYYY') : '';
                            const startTime = startDate.format('HH:mm');
                            const endTime = endDate ? endDate.format('HH:mm') : '';
                            const timeRange = endTime ? `${startTime}-${endTime}` : `${startTime}-`;
                            let duration = '';
                            if (endDate && endDate.isValid()) {
                                const diffMinutes = endDate.diff(startDate, 'minute');
                                const hours = Math.floor(diffMinutes / 60);
                                const minutes = diffMinutes % 60;
                                duration = `${hours} ชั่วโมง ${minutes} นาที`;
                            }
                            return {
                                date: startDateBuddhist,
                                endDate: endDateBuddhist,
                                time_range: timeRange,
                                duration,
                                solution_detail: item.suspend_remark || '',
                                status: getApproveStatusText(item.approve_status),
                                remark: item.suspend_remark_id === 1 ? 'เบิกอะไหล่' : item.suspend_remark_id === 2 ? 'อื่นๆ' : 'พักงาน',
                            };
                        });
                        if (!cancelled) setSuspensions(formattedSusp);
                    } catch { }
                } else {
                    if (!cancelled) {
                        setWorkNotes([]);
                        setSuspensions([]);
                    }
                }
            } catch (e: any) {
                if (!cancelled) setError(e?.message || 'โหลดข้อมูลไม่สำเร็จ');
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [open, ticketNo]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />

            <div className="relative z-[10001] w-[95%] max-w-[1280px] max-h-[90vh] overflow-hidden rounded bg-white shadow-xl">
                <div className="px-4 py-2 border-b flex items-center justify-between">
                    <h3 className="font-semibold text-base">
                        {title || 'รายละเอียด Ticket'}{ticketNo ? ` • ${ticketNo}` : ''}
                    </h3>
                    <button onClick={onClose} className="px-2 py-1 text-sm border rounded hover:bg-gray-50">ปิด</button>
                </div>

                <div className="overflow-auto" style={{ maxHeight: 'calc(90vh - 48px)' }}>
                    <div className="rounded-lg bg-white p-8 dark:bg-gray-800">
                        {loading && (
                            <div className="text-center text-sm text-gray-500">กำลังโหลด...</div>
                        )}
                        {error && (
                            <div className="text-center text-sm text-red-600">{error}</div>
                        )}
                        {!loading && !error && data && (
                            <div className="space-y-6">
                                {/* Banner */}
                                <div className="rounded-md border p-4 bg-[#cbf2ff] flex items-center justify-between">
                                    <div className="text-sm">
                                        <span className="font-semibold">ใบแจ้งซ่อมเลขที่:</span>
                                        &nbsp;{data.ticket_no_assign || data.ticket_no || '-'}
                                        {data.is_retroact === 1 ? ' [แจ้งซ่อมย้อนหลัง]' : ''}
                                    </div>
                                </div>

                                {/* Dates */}
                                <div className="rounded-md border p-4">
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div>
                                            <label className="mb-1 block text-sm font-medium">วันที่แจ้งซ่อม :</label>
                                            <div className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50">
                                                {data.create_date || data.serviceReq_date || '-'}
                                            </div>
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-sm font-medium">วันที่ต้องการเข้ารับบริการ :</label>
                                            <div className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50">
                                                {String(data.serviceReq_date || data.estimate_date || '-').split(' ')[0]}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Requester */}
                                <div className="rounded-md border p-4">
                                    <h2 className="mb-4 text-lg font-semibold">ข้อมูลผู้แจ้งซ่อม</h2>
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div>
                                            <label className="block text-sm font-medium mb-1">ชื่อผู้แจ้งซ่อม:</label>
                                            <div className="border rounded px-3 py-2 text-sm bg-gray-50">{data.create_by_name || '-'}</div>
                                        </div>
                                        <div className="flex gap-4">
                                            <div className="w-40">
                                                <label className="block text-sm font-medium mb-1">รหัสพนักงาน:</label>
                                                <div className="border rounded px-3 py-2 text-sm bg-gray-50">{data.empCode || '-'}</div>
                                            </div>
                                            <div className="flex-1">
                                                <label className="block text-sm font-medium mb-1">ตำแหน่ง :</label>
                                                <div className="border rounded px-3 py-2 text-sm bg-gray-50">{data.positions || '-'}</div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">บริษัท:</label>
                                            <div className="border rounded px-3 py-2 text-sm bg-gray-50">{userData?.company_name || data.company_name || '-'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">ฝ่าย:</label>
                                            <div className="border rounded px-3 py-2 text-sm bg-gray-50">{data.part_name || '-'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">แผนก:</label>
                                            <div className="border rounded px-3 py-2 text-sm bg-gray-50">{data.department_name || '-'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">หน่วยงาน:</label>
                                            <div className="border rounded px-3 py-2 text-sm bg-gray-50">{data.subdepartment_name || '-'}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Service items */}
                                <div className="rounded-md border p-4">
                                    <h2 className="mb-4 text-lg font-semibold">รายการที่ขอรับบริการ</h2>
                                    <div className="overflow-x-auto">
                                        <table className="w-max min-w-full text-sm table-fixed">
                                            <thead>
                                                <tr>
                                                    <th className="border bg-gray-200 p-2 w-8">ลำดับ</th>
                                                    <th className="border bg-gray-200 p-2 w-[300px]">เลขทะเบียนรถ/เลขเครื่องยนต์</th>
                                                    <th className="border bg-gray-200 p-2 w-[500px]">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                                                    <th className="border bg-gray-200 p-2">เอกสาร</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {Array.isArray(data.serviceReq_assignList) && data.serviceReq_assignList.length > 0 ? (
                                                    data.serviceReq_assignList.map((problem, index) => (
                                                        <tr key={problem.serviceReq_assignList_id || `assign-${index}`}>
                                                            <td className="border p-2 text-center">{index + 1}</td>
                                                            <td className="border p-2">
                                                                <strong>ทะเบียน:</strong> {problem?.xVehicleID_c}
                                                                <br />
                                                                <strong>อุปกรณ์:</strong> {problem?.EquipDescription}
                                                                <br />
                                                                {problem?.latest_mileage ? (<>
                                                                    <strong>เลขไมล์ก่อนหน้า:</strong> {problem.latest_mileage}<br />
                                                                </>) : null}
                                                                {problem?.actual_mileage ? (<>
                                                                    <strong>เลขไมล์ปัจจุบัน:</strong> {problem.actual_mileage}<br />
                                                                </>) : null}
                                                                {problem?.working_hours ? (<>
                                                                    <strong>ชั่วโมงการทำงาน:</strong> {problem.working_hours}<br />
                                                                </>) : null}
                                                                <strong>ผู้รับผิดชอบ:</strong> {problem?.empName ?? '-'}
                                                            </td>
                                                            <td className="border p-2 align-top w-[500px] break-words whitespace-pre-line">
                                                                {Array.isArray(problem.repair_list) && problem.repair_list.length > 0 && (
                                                                    <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                                                        {problem.repair_list.map((item, idx) => (
                                                                            <li key={idx}>{item.repair_list_name}</li>
                                                                        ))}
                                                                    </ul>
                                                                )}
                                                                {String(problem?.problem_detail || '').trim() !== '' && (
                                                                    <div className="mt-2">
                                                                        <strong>รายละเอียดเพิ่มเติม:</strong> {problem.problem_detail}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="border p-2">
                                                                {problem.FileData?.length ? problem.FileData.map((att, idx) => (
                                                                    <a key={idx} href={att?.linkFile} target="_blank" rel="noopener noreferrer" className="block text-blue-600 underline hover:text-blue-800">
                                                                        {att?.file_name}
                                                                    </a>
                                                                )) : ''}
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <tr>
                                                        <td colSpan={4} className="border p-4 text-center text-gray-500">ไม่พบข้อมูล</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Responsible card */}
                                <div className="rounded-md border p-4">
                                    <h2 className="mb-4 text-lg font-semibold">
                                        {data.serviceType_id === '8' ? 'ข้อมูลการดำเนินงาน' : 'ผู้รับผิดชอบ'}
                                    </h2>
                                    <div className="space-y-4 text-sm">
                                        {/* สำหรับซ่อมภายนอก แสดงบริษัท/ร้านซ่อม */}
                                        {data.serviceType_id === '8' && (
                                            <div className="mb-2 md:col-span-2">
                                                <label className="mb-1 block text-sm font-medium">บริษัท/ร้านซ่อม:</label>
                                                <div className="flex flex-wrap gap-2 rounded-md border border-gray-300 bg-gray-50 p-2 min-h-[40px]">
                                                    {Array.isArray(data.supplier_list) && data.supplier_list.length > 0 && (
                                                        data.supplier_list.map((v, idx) => (
                                                            <span key={v.running_no ?? idx} className="inline-flex items-center rounded bg-gray-200 px-2 py-1 text-xs">
                                                                {`[${v.supplier_code ?? '—'}] ${v.supplier_name ?? ''}`.trim()}
                                                            </span>
                                                        ))
                                                    )}
                                                    {(!Array.isArray(data.supplier_list) || data.supplier_list.length === 0) && (
                                                        <span className="text-gray-500">ไม่พบข้อมูล</span>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* สำหรับซ่อมภายใน แสดงผู้รับผิดชอบ */}
                                        {data.serviceType_id !== '8' && (
                                            <div>
                                                <label className="mb-1 block text-sm font-medium">ผู้รับผิดชอบ:</label>
                                                <div className="flex flex-wrap gap-2 rounded-md border border-gray-300 bg-gray-50 p-2 min-h-[40px]">
                                                    {Array.isArray(data.staff_list) && data.staff_list.length > 0 && (
                                                        data.staff_list.map((s, idx) => (
                                                            <span key={s.running_no ?? idx} className="inline-flex items-center rounded bg-gray-200 px-2 py-1 text-xs">
                                                                {`${s.firstName_th ?? ''} ${s.lastName_th ?? ''}`.trim() || '-'}
                                                            </span>
                                                        ))
                                                    )}
                                                    {Array.isArray(data.supplier_list) && data.supplier_list.length > 0 && (
                                                        data.supplier_list.map((v, idx) => (
                                                            <span key={v.running_no ?? idx} className="inline-flex items-center rounded bg-gray-200 px-2 py-1 text-xs">
                                                                {`[${v.supplier_code ?? '—'}] ${v.supplier_name ?? ''}`.trim()}
                                                            </span>
                                                        ))
                                                    )}
                                                    {!((Array.isArray(data.staff_list) && data.staff_list.length) || (Array.isArray(data.supplier_list) && data.supplier_list.length)) && (
                                                        <span className="text-gray-500">ไม่พบข้อมูล</span>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        <div className="md:col-span-2">
                                            <label className="mb-1 block text-sm font-medium">การวินิจฉัย <span className="text-red-500">*</span></label>
                                            <textarea rows={4} value={data.diagnosis || ''} readOnly className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50" />
                                        </div>

                                        <div className="md:col-span-2">
                                            <label className="mb-1 block text-sm font-medium">คำสั่งให้ดำเนินการซ่อม <span className="text-red-500">*</span></label>
                                            <textarea rows={4} value={data.carry_out_repairs || ''} readOnly className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-gray-50" />
                                        </div>

                                        <div className="md:col-span-2">
                                            <label className="mb-1 block text-sm font-medium">รูปภาพ :</label>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {Array.isArray(data.image_name) && data.image_name.length > 0 ? (
                                                    <Image.PreviewGroup>
                                                        {data.image_name.map((image: any, idx: number) => (
                                                            <ShowImage image={image} key={idx} isView={true} isDelete={false} style={{ height: '50px', width: '50px' }} />
                                                        ))}
                                                    </Image.PreviewGroup>
                                                ) : (
                                                    <span className="text-gray-500">ไม่พบข้อมูลรูปภาพ</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Summary */}
                                <div className="text-sm">
                                    <p>
                                        วันที่เริ่ม : {data.assigned_date ? `${data.assigned_date} น.` : '-'}
                                    </p>
                                    <p>
                                        วันที่คาดการณ์ว่าจะเสร็จ : {data.estimate_date ? `${data.estimate_date} น.` : '-'}
                                    </p>
                                    {data.reqClose_date && (
                                        <p>
                                            วัน/เวลา ขอปิดงาน : {data.reqClose_date ? `${data.reqClose_date} น.` : '-'}
                                        </p>
                                    )}
                                    <p>
                                        ระยะเวลาซ่อม : {data.assigned_date ? (
                                            (() => {
                                                const { label, isOverdue } = calculateElapsedTimeWithOverdue(data as any);
                                                return (
                                                    <span style={{ color: '#0070f3' }}>
                                                        {label}
                                                        {isOverdue && <span style={{ color: 'red', marginLeft: 4 }}>⏰</span>}
                                                    </span>
                                                );
                                            })()
                                        ) : '-'}
                                    </p>
                                    <p>สถานะ : {data.status ?? '-'}</p>
                                </div>

                                {/* Work notes */}
                                {workNotes.length > 0 && (
                                    <div className="rounded-md border p-4">
                                        <h3 className="mb-4 text-lg font-semibold">บันทึกการปฏิบัติงาน</h3>
                                        <div className="w-full text-sm border rounded overflow-hidden">
                                            <div className="flex bg-gray-100 font-medium border-b">
                                                <div className="w-28 flex-none p-2 border-r text-center">วันที่</div>
                                                <div className="w-20 flex-none p-2 border-r text-center">เวลาเริ่ม</div>
                                                <div className="w-20 flex-none p-2 border-r text-center">เวลาสิ้นสุด</div>
                                                <div className="w-30 flex-none p-2 border-r text-center">รวมเวลา</div>
                                                <div className="flex-1 p-2 border-r text-center">รายละเอียด</div>
                                                <div className="w-40 flex-none p-2 text-center">หมายเหตุ</div>
                                            </div>
                                            {workNotes.map((item, idx) => (
                                                <div className="flex border-b last:border-b-0" key={idx}>
                                                    <div className="w-28 p-2 border-r text-center">{item.date}</div>
                                                    <div className="w-20 p-2 border-r text-center">{item.startHour}:{item.startMinute}</div>
                                                    <div className="w-20 p-2 border-r text-center">{item.endHour}:{item.endMinute}</div>
                                                    <div className="w-30 p-2 border-r text-center">{item.duration}</div>
                                                    <div className="flex-1 p-2 border-r break-words whitespace-pre-line">{item.detail}</div>
                                                    <div className="w-40 p-2 break-words whitespace-pre-line">{item.remark}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Suspension list */}
                                {suspensions.length > 0 && (
                                    <div className="rounded-md border p-4">
                                        <h3 className="mb-4 text-lg font-semibold">รายการพักใบงาน</h3>
                                        <div className="w-full text-sm border rounded overflow-hidden">
                                            <div className="flex bg-gray-100 font-medium border-b">
                                                <div className="w-40 flex-none p-2 border-r text-center">วันที่ - เวลาเริ่ม</div>
                                                <div className="w-40 flex-none p-2 border-r text-center">วันที่ - เวลาสิ้นสุด</div>
                                                <div className="w-30 flex-none p-2 border-r text-center">รวมเวลา</div>
                                                <div className="flex-1 p-2 border-r text-center">รายละเอียด</div>
                                                <div className="w-24 flex-none p-2 border-r text-center">สถานะ</div>
                                                <div className="w-40 flex-none p-2 text-center">หมายเหตุ</div>
                                            </div>
                                            {suspensions.map((item, idx) => (
                                                <div className="flex border-b last:border-b-0" key={idx}>
                                                    <div className="w-40 p-2 border-r text-center">{item.date} {item.time_range.split('-')[0]}</div>
                                                    <div className="w-40 p-2 border-r text-center">{item.time_range.split('-')[1] ? `${item.endDate} ${item.time_range.split('-')[1]}` : ''}</div>
                                                    <div className="w-30 p-2 border-r text-center">{item.duration}</div>
                                                    <div className="flex-1 p-2 border-r break-words whitespace-pre-line">{item.solution_detail}</div>
                                                    <div className="w-24 p-2 border-r text-center">
                                                        <span className={`px-2 py-1 rounded text-xs ${item.status === 'อนุมัติ' ? 'bg-green-100 text-green-800' : item.status === 'ไม่อนุมัติ' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{item.status}</span>
                                                    </div>
                                                    <div className="w-40 p-2 break-words whitespace-pre-line">{item.remark}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TicketDetailsInlineModal;


