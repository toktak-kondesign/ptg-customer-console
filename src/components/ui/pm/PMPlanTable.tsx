import { useState, useCallback, useEffect, useImperativeHandle, forwardRef } from "react";
import { useAuth } from "@/context/auth/AuthContext";
import StatusBadge from '@/components/ui/badges/StatusBadge';
import callApi from '@/services/api';
import TableActions from '@/components/ui/table/TableActions';
import { PMPlanData } from './types';
import { Column, RowData } from '@/components/ui/table/DataTableApi';
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';
import DataTable from "@/components/ui/table/DataTableApi";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');
export interface PMPlanTableRef {
    refresh: () => void;
}

interface Props {
    onEdit: (plan: PMPlanData) => void;
    onClosePlan: (ckByEquipments_id: string) => void;
    searchFormData?: any;
}

const PMPlanTable = forwardRef<PMPlanTableRef, Props>(({
    onEdit,
    onClosePlan,
    searchFormData
}, ref) => {
    const router = useRouter();
    const { user } = useAuth();

    const [pmPlanList, setPmPlanList] = useState<PMPlanData[]>([]);
    const [perPage, setPerPage] = useState<number>(10);
    const [page, setPage] = useState<number>(1);
    const [totalCheckSheetPlanList, setTotalCheckSheetPlanList] = useState<number>(0);
    const [isLoadingChecksheets, setIsLoadingChecksheets] = useState<boolean>(false);

    // PM Plan columns definition
    const pmPlanColumns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            renderCell: (value, row) => {
                return <div className="whitespace-nowrap">{value}</div>;
            }
        },
        {
            id: 'machineType',
            label: 'ประเภทเครื่องจักร',
            align: 'left',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'machineName',
            label: 'ชื่อเครื่องจักร',
            align: 'left',
            width: '300px',
            renderCell: (value: string | number, row: any) => {
                // ฟังก์ชันสำหรับ decode HTML entities ทั้งหมด (ทำงานได้ทั้ง client และ server)
                const decodeHtmlEntities = (text: string | number | null | undefined): string => {
                    if (!text) return '';
                    const textStr = String(text);

                    // ใช้วิธีที่ปลอดภัยสำหรับทั้ง client และ server
                    if (typeof window !== 'undefined') {
                        // Client-side: ใช้ textarea เพื่อ decode HTML entities ทั้งหมด
                        const textarea = document.createElement('textarea');
                        textarea.innerHTML = textStr;
                        return textarea.value;
                    } else {
                        // Server-side: แทนที่ HTML entities ทั้งหมด
                        // รองรับทั้ง named entities และ numeric entities
                        return textStr
                            // Named entities
                            .replace(/&amp;/g, '&')
                            .replace(/&lt;/g, '<')
                            .replace(/&gt;/g, '>')
                            .replace(/&quot;/g, '"')
                            .replace(/&apos;/g, "'")
                            .replace(/&#39;/g, "'")
                            .replace(/&#x27;/g, "'")
                            .replace(/&nbsp;/g, ' ')
                            .replace(/&copy;/g, '©')
                            .replace(/&reg;/g, '®')
                            .replace(/&trade;/g, '™')
                            .replace(/&hellip;/g, '…')
                            .replace(/&mdash;/g, '—')
                            .replace(/&ndash;/g, '–')
                            .replace(/&lsquo;/g, '\u2018')
                            .replace(/&rsquo;/g, '\u2019')
                            .replace(/&ldquo;/g, '\u201C')
                            .replace(/&rdquo;/g, '\u201D')
                            // Numeric entities (decimal)
                            .replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(parseInt(dec, 10)))
                            // Numeric entities (hexadecimal)
                            .replace(/&#x([0-9a-fA-F]+);/g, (match, hex) => String.fromCharCode(parseInt(hex, 16)));
                    }
                };

                const decodedValue = decodeHtmlEntities(value);
                const decodedCompanyName = decodeHtmlEntities(row.companyName);
                const decodedPartName = decodeHtmlEntities(row.part_name);
                const decodedDepartmentName = decodeHtmlEntities(row.department_name);

                return (
                    <div style={{ minWidth: '280px', width: '100%' }}>
                        <div
                            style={{ color: "blue", cursor: "pointer", display: "inline" }}
                            onClick={() => router.push(`/pm-plan/checksheet-plan/view-checksheet-pm/${row.ckByEquipments_id}`)}
                        >
                            {decodedValue || 'ไม่ระบุ'}
                        </div>
                        <div style={{ marginTop: "5px", fontSize: "12px", color: "#999" }}>
                            {decodedCompanyName && <div>{decodedCompanyName}</div>}
                            {(decodedPartName || decodedDepartmentName) && (
                                <div>
                                    {decodedPartName && `- ${decodedPartName}`}
                                    {decodedPartName && decodedDepartmentName && ' / '}
                                    {decodedDepartmentName && !decodedPartName && '- '}
                                    {decodedDepartmentName}
                                </div>
                            )}
                        </div>
                    </div>
                );
            },
            sortable: true,
            nowrap: false
        },
        // {
        //     id: 'pmNo',
        //     label: 'เลขที่ใบงาน PM',
        //     align: 'left',
        //     sortable: false,
        //     nowrap: true
        // },
        {
            id: 'machineLocation',
            label: 'สถานที่ตั้งเครื่องจักร / อุปกรณ์',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'startDate',
            label: 'เริ่มต้นตั้งแต่วันที่',
            renderCell: (value: string | number) => {
                const date = dayjs(value);
                return (
                    <div className="whitespace-nowrap">
                        {date.isValid() ? date.format('DD/MM/BBBB') : value}
                    </div>
                );
            },
            sortable: true,
            nowrap: true,
            align: 'center'
        },
        {
            id: 'checksheetName',
            label: 'ชื่อเช็คชีท',
            renderCell: (value: string | number) => (
                <div className="max-w-xs truncate" title={String(value)}>
                    {value}
                </div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'frequency',
            label: 'ความถี่ (วัน)',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'alertBefore',
            label: 'แจ้งเตือนล่วงหน้า',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'createDate',
            label: 'วันที่บันทึก',
            renderCell: (value: string | number) => {
                const date = dayjs(value as string, 'DD/MM/BBBB HH:mm', true);
                return (
                    <div className="whitespace-nowrap">
                        {date.isValid() ? date.format('DD/MM/BBBB HH:mm') : value}
                    </div>
                );
            },
            sortable: true,
            nowrap: true
        },
        {
            id: 'createBy',
            label: 'ผู้บันทึก',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'lastModifyDate',
            label: 'วันที่แก้ไขล่าสุด',
            renderCell: (value: string | number) => {
                const date = dayjs(value as string, 'DD/MM/BBBB HH:mm', true);
                return (
                    <div className="whitespace-nowrap">
                        {date.isValid() ? date.format('DD/MM/BBBB HH:mm') : value}
                    </div>
                );
            },
            sortable: true,
            nowrap: true
        },
        {
            id: 'lastModifier',
            label: 'ชื่อผู้แก้ไขล่าสุด',
            renderCell: (value: string | number) => (
                <div className="whitespace-nowrap text-center">{value}</div>
            ),
            sortable: true,
            nowrap: true
        },
        {
            id: 'plan_status_id',
            label: 'สถานะ',
            renderCell: (value: string | number, row: any) => (
                <>
                    <StatusBadge status={value === 1 ? "ปกติ" : "ปิดแผนงาน"} />
                    {
                        value !== 1 && (
                            <div className="text-xs text-gray-500" style={{ marginTop: "5px" }}>
                                เหตุผล: {row.close_plan_remark}
                            </div>
                        )
                    }
                </>
            ),
            sortable: false,
            nowrap: true
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            renderCell: (value: unknown, row: RowData) => {
                return (
                    <div className="bg-white sticky dark:bg-gray-800 flex justify-end">
                        {
                            user?.group_level !== 5 ?
                                row.plan_status_id == 2 ?
                                    <TableActions
                                        id={row.id}
                                        onView={(id) => handleOpenPmPlan(row.ckByEquipments_id)}
                                    />
                                    :
                                    <TableActions
                                        id={row.id}
                                        onViewClose={(id) => onClosePlan(row.ckByEquipments_id)}
                                        onEdit={(id) => handleEditInternal(row.ckByEquipments_id)}
                                    />
                                :
                                row.plan_status_id == 2 ?
                                    <TableActions
                                        id={row.id}
                                        onView={(id) => handleOpenPmPlan(row.ckByEquipments_id)}
                                        onDelete={() => handleDeletePMCkPlan(row.ckByEquipments_id)}
                                    />
                                    :
                                    <TableActions
                                        id={row.id}
                                        onViewClose={(id) => onClosePlan(row.ckByEquipments_id)}
                                        onEdit={(id) => handleEditInternal(row.ckByEquipments_id)}
                                        onDelete={() => handleDeletePMCkPlan(row.ckByEquipments_id)}
                                    />
                        }
                    </div>
                )
            },
            sortable: false,
            width: '100px',
            nowrap: true
        }
    ];

    const fetchCheckSheetPlan = useCallback(
        async ({
            page: pageNum,
            pageSize,
            sortColumn,
            sortDirection,
            dataSearch = searchFormData
        }: {
            page: number;
            pageSize: number;
            sortColumn: string | null;
            sortDirection: "asc" | "desc";
            dataSearch?: any;
        }) => {
            try {
                setIsLoadingChecksheets(true);
                setPerPage(pageSize);
                setPage(pageNum);
                const params = new URLSearchParams();
                params.set('page', String(pageNum));
                params.set('perPage', String(pageSize));
                params.set('order', 'running_no');
                params.set('sort', 'desc');

                if (dataSearch?.checksheet_id) params.set('checksheet_id', String(dataSearch.checksheet_id));
                if (dataSearch?.equip_type_id) params.set('equipType_id', String(dataSearch.equip_type_id));
                if (dataSearch?.status) params.set('plan_status_id', String(dataSearch.status));
                if (dataSearch?.equipment_id) params.set('EquipID', String(dataSearch.equipment_id));
                if (dataSearch?.company_id) params.set('company_id', String(dataSearch.company_id));
                if (dataSearch?.part_id) params.set('part_id', String(dataSearch.part_id));
                if (dataSearch?.department_id) params.set('department_id', String(dataSearch.department_id));

                const response = await callApi<any>(`/v1/maintenance-plan/get-plan-pm?${params.toString()}`, 'GET');

                if (response && response.data && Array.isArray(response.data)) {
                    const transformedData: PMPlanData[] = response.data.map((item: any, index: number) => ({
                        id: item.pm_plan_id,
                        index: (pageNum - 1) * pageSize + index + 1,
                        reasonClosePlan: item.reason_close_plan || '-',
                        autoAssign: item.is_auto_assign === 1 ? 'มอบหมายอัตโนมัติ' : 'ไม่มอบหมาย',
                        machineType: !item.equipType_code && !item.equipType_name ? 'ไม่ระบุ' : `${item.equipType_code} - ${item.equipType_name}`,
                        machineName: !item.EquipID && !item.EquipDescription ? 'ไม่ระบุ' : `${item.EquipID} | ${item.EquipDescription}`,
                        machineLocation: item.location_name || 'ไม่ระบุ',
                        startDate: item.start_plan_date || '-',
                        checksheetName: item.checksheet_name,
                        frequency: item.frequency_name,
                        alertBefore: item.alert_name,
                        dayOfRound: item.day_of_round || '-',
                        createDate: item.create_date ? dayjs(item.create_date).format('DD/MM/BBBB HH:mm') : '-',
                        createBy: item.create_by_name,
                        lastModifyDate: item.update_date ? dayjs(item.update_date).format('DD/MM/BBBB HH:mm') : '-',
                        lastModifier: item.update_by_name || '-',
                        ckByEquipments_id: item.ckByEquipments_id,
                        frequency_id: item.frequency_id,
                        alert_id: item.alert_id,
                        plan_status_id: item.plan_status_id,
                        pm_score: item.pm_score,
                        assignee: item.assignee || null,
                        close_plan_remark: item.close_plan_remark || null,
                        part_name: item.part_name || null,
                        department_name: item.department_name || null,
                        companyName: item.company_name || null,
                        pmNo: item.pm_no || null,
                    }));
                    setPmPlanList(transformedData);
                    setTotalCheckSheetPlanList(response.total);
                } else {
                    setPmPlanList([]);
                }
            } catch (error) {
                console.error('Error fetching PM Plan list:', error);
                setPmPlanList([]);
            } finally {
                setIsLoadingChecksheets(false);
            }
        }, [searchFormData]);

    useImperativeHandle(ref, () => ({
        refresh: () => {
            fetchCheckSheetPlan({ page: 1, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
        }
    }));

    useEffect(() => {
        fetchCheckSheetPlan({ page: 1, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
    }, [searchFormData]);

    const handleOpenPmPlan = async (ckByEquipments_id: string) => {
        const reqBody = {
            ckByEquipments_id: ckByEquipments_id
        }

        Swal.fire({
            title: "คุณแน่ใจหรือไม่?",
            text: "คุณต้องการที่เปิดแผนใช่หรือไม่?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#3085d6",
            cancelButtonColor: "#d33",
            confirmButtonText: "ใช่, เปิดเลย!",
            cancelButtonText: "ยกเลิก",
        }).then(async (result: any) => {
            if (result.isConfirmed) {
                const response: any = await callApi(`/v1/maintenance-plan/open-plan-pm`, 'POST', reqBody);
                if (response.status === 201) {
                    Swal.fire({
                        title: 'เปิดแผนสำเร็จ!',
                        icon: 'success',
                        showConfirmButton: false,
                        timer: 1500
                    }).then(() => {
                        fetchCheckSheetPlan({ page: page, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
                    });
                } else {
                    Swal.fire({
                        title: 'เปิดแผนไม่สำเร็จ!',
                        icon: 'error',
                        showConfirmButton: false,
                        timer: 1500
                    });
                }
            }
        });
    }

    const handleDeletePMCkPlan = async (ckByEquipments_id: string) => {
        const result = await Swal.fire({
            title: 'ยืนยันการลบแผน PM',
            text: 'คุณแน่ใจหรือไม่ที่ต้องการลบรายการนี้?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'ตกลง',
            cancelButtonText: 'ยกเลิก',
            customClass: {
                confirmButton: 'swal2-confirm',
                cancelButton: 'swal2-cancel'
            }
        });

        if (result.isConfirmed) {
            try {
                const response: any = await callApi(`/v1/maintenance-plan/delete-plan-pm/${ckByEquipments_id}`, 'DELETE');
                if (response.status) {
                    Swal.fire({
                        title: 'ลบสำเร็จ!',
                        icon: 'success',
                        showConfirmButton: false,
                        timer: 1500
                    }).then(() => {
                        fetchCheckSheetPlan({ page: page, pageSize: perPage, sortColumn: 'running_no', sortDirection: 'desc' });
                    });
                } else {
                    Swal.fire({
                        title: 'ลบไม่สำเร็จ!',
                        icon: 'error',
                        showConfirmButton: false,
                        timer: 1500
                    });
                }
            } catch (error) {
                console.error('Error deleting checksheet:', error);
                Swal.fire({
                    title: 'เกิดข้อผิดพลาด!',
                    text: 'เกิดข้อผิดพลาดในการลบรายการ',
                    icon: 'error',
                    confirmButtonText: 'ตกลง',
                });
            }
        }
    };

    const handleEditInternal = (ckByEquipments_id: string) => {
        const planToEdit = pmPlanList.find((plan) => plan.ckByEquipments_id === ckByEquipments_id);
        if (planToEdit) {
            onEdit(planToEdit);
        }
    };

    return (
        <div className="mt-6">
            <div className="w-full inline-block align-middle overflow-x-auto">
                <DataTable
                    columns={pmPlanColumns}
                    data={pmPlanList}
                    initialPageSize={10}
                    hasPagination={true}
                    isLoading={isLoadingChecksheets}
                    onFetchData={fetchCheckSheetPlan}
                    totalCount={totalCheckSheetPlanList}
                    stateSave={true}
                    stateDuration={0}
                />
            </div>
        </div>
    );
});

export default PMPlanTable;
