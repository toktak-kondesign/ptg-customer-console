'use client';
import DataTable, { Column } from '@/components/ui/table/DataTableRowGroupApi';
import { DayDataApiProps } from '../../types/workSuspend';
import { columnsDayData } from '../../types/columnsDatatable';

interface DayDatatableProps {
    DayData: DayDataApiProps;
    loading: boolean;
    onFetchData: (params: {
        page: number;
        pageSize: number;
        sortColumn: string | null;
        sortDirection: "asc" | "desc";
    }) => void;
    columns?: Column[];
}

export default function DayDatatable({ DayData, loading, onFetchData, columns }: DayDatatableProps) {
    return (
        <div className="mt-6">
            <DataTable
                className="text-sm"
                id="work-suspend-day-table"
                columns={columns || columnsDayData}
                data={DayData.data}
                hasPagination={true}
                onFetchData={onFetchData}
                totalCount={DayData.total}
                isLoading={loading}
                pageSizeOptions={[10, 25, 50, 100]}
                defaultSortColumn="ticket_no_assign"
                defaultSortDirection="desc"
                stateSave={false}
                groupBy="type_name"
            />
        </div>
    )
}
