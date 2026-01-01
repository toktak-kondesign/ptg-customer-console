'use client';
import * as React from "react";
import DataTable from "@/components/ui/table/DataTableApi";

interface Props {
    pmPlanColumns: any[];
    pmPlanList: any[];
    isLoadingChecksheets: boolean;
    fetchCheckSheetPlan: (params: any) => void;
    totalCheckSheetPlanList: number;
}

const PMPlanTable: React.FC<Props> = ({
    pmPlanColumns,
    pmPlanList,
    isLoadingChecksheets,
    fetchCheckSheetPlan,
    totalCheckSheetPlanList,
}) => {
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
};

export default PMPlanTable;
