'use client';

import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import Label from "@/components/form/Label";
import { useState, useEffect, useCallback } from "react";
import DataTable from "@/components/ui/table/DataTableApi";
import { Column, RowData } from '@/components/ui/table/DataTableApi';
import callApi from '@/services/api';
import CheckSheetTodayModal from '@/components/ui/pm/CheckSheetTodayModal';


export default function PMPCheckSheetNoPlanPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [checksheetList, setChecksheetList] = useState<any[]>([]);
    const [totalList, setTotalList] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpenModal, setIsOpenModal] = useState(false);
    const [selectedChecksheet, setSelectedChecksheet] = useState<string>('');

    const columns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            renderCell: (value) => {
                // คำนวนลำดับ
                return <div className="whitespace-nowrap">{value}</div>;
            }
        },
        {
            id: 'checksheet_name',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            width: '80px',
            renderCell: (value, row) => {
                return <div className="whitespace-nowrap">{value}</div>;
            }
        },
        {
            id: 'action',
            label: 'ดำเนินการ',
            align: 'center',
            width: 'auto',
            renderCell: (value, row) => {
                return <div className="flex justify-center items-center w-full">
                    <Button
                        variant="outline"
                        size='sm'
                        className="whitespace-nowrap"
                        onClick={() => {
                            setSelectedChecksheet(row.checksheet_id);
                            setIsOpenModal(true);
                        }}
                    >
                        เริ่มบันทึกแผน
                    </Button>
                </div>;
            }
        },
    ]

    const fetchChecksheetList = useCallback(
        async ({
            page,
            pageSize,
            sortColumn,
            sortDirection,
        }: {
            page: number;
            pageSize: number;
            sortColumn: string | null;
            sortDirection: "asc" | "desc";
        }) => {
            setIsLoading(true);
            try {
                // Map sortColumn to API field names
                const sortFieldMap: { [key: string]: string } = {
                    'id': 'running_no',
                    'name': 'checksheet_name',
                };

                const orderField = sortColumn ? (sortFieldMap[sortColumn] || sortColumn) : 'checksheet_name';
                const sortDir = sortDirection || 'desc';

                // Build query parameters
                const queryParams = new URLSearchParams({
                    page: page.toString(),
                    perPage: pageSize.toString(),
                    order: orderField,
                    sort: sortDir,
                });

                // Add search parameter if provided
                if (searchTerm && searchTerm.trim()) {
                    queryParams.append('search', searchTerm.trim());
                }

                const response = await callApi<{
                    total: number;
                    perPage: number | null;
                    page: number | null;
                    data: Array<{
                        checksheet_id: string;
                        running_no: number;
                        checksheet_name: string;
                        revision_no: string;
                        doc_no: string;
                        checksheet_score: string | null;
                        checksheet_description: string | null;
                        checkpoint_image: string;
                        is_use_spare_parts: number; // 0 or 1
                        create_date: string;
                        create_by: number;
                        create_by_name: string; // ชื่อผู้บันทึก
                        update_date: string | null;
                        update_by: number | null;
                        checksheetList: Array<any>;
                    }>;
                }>(`/v1/maintenance-plan/list-check-sheet?${queryParams.toString()}`, 'GET');

                if (response && response.total > 0) {
                    const { data } = response;
                    // set index

                    const res = data.map((item: any, index: number) => {
                        item.index = (page - 1) * pageSize + index + 1;
                        return item;
                    });
                    setChecksheetList(res);
                    setTotalList(response?.total || 0);
                } else {
                    setChecksheetList([]);
                    setTotalList(0);
                }
            } catch (error: any) {
                // Keep empty array on error, or you can show error message
                setChecksheetList([]);
                setTotalList(0);
            } finally {
                setIsLoading(false);
            }
        },
        [searchTerm]
    );

    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="บันทึก PM (ไม่มีแผน)"
                    pageName={[
                        "วางแผนการบำรุงรักษา",
                        "บันทึก PM (ไม่มีแผน)"
                    ]}
                    paths={[
                        '',
                        'pm-plan/pm-noplan'
                    ]}
                />
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                <div className="flex justify-between items-center mb-4 gap-4">
                    <div className="w-1/2 flex items-center gap-3">
                        <Label className="block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            คำค้น
                        </Label>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="ระบุชื่อเช็คชีท"
                            className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {

                                }
                            }}
                        />
                        {/* <Button
                            type="button"
                            variant="primary"
                            // onClick={handleSearch}
                            className="primary-root text-white px-6 py-2.5"
                        >
                            <svg className="w-5 h-5 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            ค้นหา
                        </Button> */}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setSearchTerm('');
                            }}
                            className="px-6 py-2.5 !bg-orange-500 !text-white"
                        >
                            ล้างค่า
                        </Button>
                    </div>
                </div>

                <DataTable
                    columns={columns}
                    data={checksheetList}
                    initialPageSize={10}
                    hasPagination={true}
                    isLoading={isLoading}
                    onFetchData={fetchChecksheetList}
                    totalCount={totalList}
                    stateSave={true}
                    stateDuration={0}
                />
            </div>

            <CheckSheetTodayModal
                isOpen={isOpenModal}
                onClose={() => setIsOpenModal(false)}
                checksheetId={selectedChecksheet}
            />
        </>
    );
}