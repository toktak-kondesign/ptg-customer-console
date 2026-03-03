'use client';
import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Search from '@/components/customerService/cs_alert/search';
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import callApi, { API_BASE_URL } from '@/services/api';
import Image from 'next/image';
import { numberFormat } from 'highcharts';
import CSAlertDescriptionModal from '@/components/customerService/cs_alert/CSAlertDescriptionModal';

// --------- Interfaces ---------
export interface ResponseDataTable {
    data: AlertDataApi[];
    statusCount: AlertStatusCount[];
    total: number;
    perPage: number;
    page: string;
}

export interface AlertDataApi {
    running_no: number;
    company_id: string;
    posCustomer_code: string;
    posCustomer_name: string;
    posCustomer_phone: string;
    posCustomer_email: string;
    Equipments_id: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    Brand: string;
    xBrand_c: string;
    current_mileage: number;
    next_mileage: number;
    csServiceReq_date: string;
    nextservicedate: string;
    hash: string;
}

export interface AlertStatusCount {
    status: number;
    count: number;
}

// --------- Status config ---------
const getStatusConfig = (status: number) => {
    const configs: Record<
        number,
        { bgColor: string; borderColor: string; textColor: string; icon: string; label: string }
    > = {
        1: {
            bgColor: 'bg-emerald-50',
            borderColor: 'border-emerald-300',
            textColor: 'text-emerald-700',
            icon: '✓',
            label: 'ยังไม่มีรายการเปลี่ยน',
        },
        2: {
            bgColor: 'bg-amber-50',
            borderColor: 'border-amber-300',
            textColor: 'text-amber-700',
            icon: '⚠',
            label: 'ใกล้ถึงกำหนดเปลี่ยน',
        },
        3: {
            bgColor: 'bg-red-50',
            borderColor: 'border-red-300',
            textColor: 'text-red-700',
            icon: '!',
            label: 'ถึงกำหนดเปลี่ยน',
        },
    };
    return configs[status] || configs[1];
};

export default function CSAlertPage() {
    const router = useRouter();

    // --------- State ---------
    const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    const [dataList, setDataList] = useState<RowData[]>([]);
    const [statusCount, setStatusCount] = useState<AlertStatusCount[]>([]);
    const [search, setSearch] = useState<string>('');
    const [status, setPmStatus] = useState<string>('');

    const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState<RowData | null>(null);

    // Applied values (ใช้จริงตอน fetch - อัพเดตเฉพาะตอนกดปุ่มค้นหา)
    const [appliedSearch, setAppliedSearch] = useState<string>('');
    const [appliedStatus, setAppliedStatus] = useState<string>('');

    // --------- Handlers ---------
    const handleSearch = () => {
        setAppliedSearch(search);
        setAppliedStatus(status);
        setRefetchTrigger((prev) => prev + 1);
    };

    const handleReset = () => {
        setSearch('');
        setPmStatus('');
        setAppliedSearch('');
        setAppliedStatus('');
        setRefetchTrigger((prev) => prev + 1);
    };

    const handleGoBack = () => {
        router.back();
    };

    const handleOpenDescription = (row: RowData) => {
        setSelectedRow(row);
        setIsDescriptionOpen(true);
    };

    const handleCloseDescription = () => {
        setIsDescriptionOpen(false);
        setSelectedRow(null);
    };

    // --------- Fetch Data (DataTable API) ---------
    const fetchData = useCallback(
        async ({
            page,
            pageSize,
            sortColumn,
            sortDirection,
        }: {
            page: number;
            pageSize: number;
            sortColumn: string | null;
            sortDirection: 'asc' | 'desc';
        }) => {
            setLoading(true);
            try {
                const query = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: sortColumn || '',
                    sort: sortDirection,
                    posCustomer_name: appliedSearch,
                    status: appliedStatus,
                });

                const response = await callApi<ResponseDataTable>(
                    `${API_BASE_URL}/v1/CustomerService/csAlert?${query.toString()}`,
                );

                const enrichedData = response.data.map((item, index) => ({
                    ...item,
                    id: (page - 1) * pageSize + index + 1,
                }));
                console.log('Fetched CS alert data:', enrichedData);
                setDataList(enrichedData);
                setTotalCount(response.total);
                setStatusCount(response.statusCount);
            } catch (error) {
                console.error('Error fetching CS alert data:', error);
                setDataList([]);
                setTotalCount(0);
                setStatusCount([]);
            } finally {
                setLoading(false);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [refetchTrigger, appliedSearch, appliedStatus],
    );

    // --------- Columns ---------
    const columns: Column[] = [
        {
            id: 'running_no',
            label: 'ลำดับ',
            align: 'center',
            width: '70px',
            sortable: true,
            renderCell: (_value, row: RowData) => <div className="text-center">{row.running_no}</div>,
        },
        {
            id: 'registrationNumber',
            label: 'เลขที่/ชื่ออุปกรณ์',
            align: 'left',
            sortable: true,
            renderCell: (_value, row: RowData) => (
                <div>
                    <button
                        type="button"
                        onClick={() => handleOpenDescription(row)}
                        className="block w-full text-left hover:bg-gray-50 p-1 rounded"
                    >
                        <div>{row.xVehicleID_c}</div>
                        <div className="text-xs text-blue-500">{row.EquipDescription}</div>
                    </button>
                </div>
            ),
        },
        {
            id: 'posCustomer_name',
            label: 'ชื่อลูกค้า',
            align: 'left',
            sortable: true,
        },
        {
            id: 'posCustomer_email',
            label: 'อีเมล',
            align: 'left',
            sortable: true,
        },
        {
            id: 'posCustomer_phone',
            label: 'เบอร์โทร',
            align: 'left',
            sortable: true,
        },
        {
            id: 'maintenanceItem',
            label: 'รายละเอียด',
            align: 'left',
            sortable: true,
            renderCell: (_value, row: RowData) => {
                const config = getStatusConfig(row.status);
                let notiBadge =
                    'bg-gray-100 border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                switch (row.status) {
                    case 1:
                        notiBadge =
                            'bg-[#b8feb4] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                        break;
                    case 2:
                        notiBadge =
                            'bg-[#fcee21] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                        break;
                    case 3:
                        notiBadge =
                            'bg-[#ff9f9f] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                        break;
                }

                return (

                    <div className="flex items-start">
                        {row.status === 1 && (
                            <div className="me-2 w-20 justify-center items-center">
                                <Image src="/images/no-change.svg" alt="Maintenance" width={64} height={64} />
                            </div>
                        )}
                        {row.status === 2 && (
                            <div className="me-2 w-20 justify-center items-center">
                                <Image src="/images/close-change.svg" alt="Maintenance" width={64} height={64} />
                            </div>
                        )}
                        {row.status === 3 && (
                            <div className="me-2 w-20 justify-center items-center">
                                <Image src="/images/must-change.svg" alt="Maintenance" width={64} height={64} />
                            </div>
                        )}

                        <div>
                            <div className="font-medium">
                                <span className={notiBadge}>{config.label}</span>
                            </div>
                            <div className="mt-2 row">
                                <span className="text-xs text-blue-500 mt-2 -mb-2">
                                    บริการล่าสุด : {row.csServiceReq_date ?? 'ไม่มี'}
                                </span>
                                <div className="text-xs text-yellow-600">
                                    นัดหมายครั้งถัดไป : {row.nextservicedate ?? 'ไม่มี'}
                                    {row.next_mileage && (
                                        <>
                                            {' | '}
                                            <span className="text-lg text-gray-400">
                                                {numberFormat(row.next_mileage, 0)} กม.
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            },
        }
    ];

    return (
        <div>
            <div>
                <PageBreadCrumb
                    pageTitle="ศูนย์บริการลูกค้า"
                    pageName={['แจ้งเตือนครบกำหนด', 'ศูนย์บริการลูกค้า']}
                    paths={['', '']}
                />
            </div>
            <div className="mt-6">
                <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
                    <Search
                        search={search}
                        status={status}
                        onSearchChange={setSearch}
                        onPmStatusChange={setPmStatus}
                        onSearch={handleSearch}
                        onReset={handleReset}
                        onGoBack={handleGoBack}
                    />

                    {/* Status Count Badges */}
                    {statusCount.length > 0 && (
                        <div className="mt-6 flex flex-wrap gap-2 justify-end">
                            {statusCount.map((status) => {
                                const config = getStatusConfig(status.status);
                                return (
                                    <div
                                        key={status.status}
                                        className={`${config.bgColor} ${config.borderColor} border-2 rounded-lg px-3 py-2 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 cursor-pointer group`}
                                    >
                                        <div
                                            className={`${config.textColor} text-xl font-bold group-hover:scale-110 transition-transform duration-300`}
                                        >
                                            {config.icon}
                                        </div>
                                        <div className={`${config.textColor} text-xs font-medium`}>
                                            {config.label}
                                        </div>
                                        <div className={`${config.textColor} text-lg font-bold`}>
                                            {status.count}
                                        </div>
                                        <div className={`${config.textColor} text-xs opacity-70`}>รายการ</div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
            <div className="mt-6">
                {/* ตารางรายการ */}
                <div className="card">
                    <div className="card-body text-sm">
                        <DataTable
                            key={refetchTrigger}
                            className="w-full text-sm"
                            id="cs-alert-table"
                            columns={columns}
                            data={dataList}
                            hasPagination={true}
                            onFetchData={fetchData}
                            totalCount={totalCount}
                            isLoading={loading}
                            pageSizeOptions={[10, 25, 50, 100]}
                            defaultSortColumn="running_no"
                            defaultSortDirection="desc"
                            stateSave={true}
                            stateDuration={0}
                        />
                    </div>
                </div>
            </div>

            <CSAlertDescriptionModal
                isOpen={isDescriptionOpen}
                onClose={handleCloseDescription}
                row={selectedRow}
                runningNo={selectedRow?.running_no ? Number(selectedRow.running_no) : null}
            />
        </div>
    );
}
