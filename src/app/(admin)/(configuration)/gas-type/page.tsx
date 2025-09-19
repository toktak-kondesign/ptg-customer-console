"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from '@/services/api';
import Input from "@/components/form/input/InputField";
import { usePermissions } from "@/context/PermissionContext";
export interface ResponseGasType {
  data: GasType[];
  total: number;
  perPage: number;
  page: string;
}

export interface GasType {
  id: number;
  running_no: number;
  fuel_type_id: string;
  type_name: string;
  groupFuelType: number;
  status: number;
  company_id: string;
  ref_codeId: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
  action_name: string;
}

export default function GasTypePage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [gasTypeData, setGasTypeData] = useState<GasType[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [search, setSearch] = useState<string>("");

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
      sortDirection: "asc" | "desc";
    }) => {
      setLoading(true);
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || "",
        sort: sortDirection,
        search: search,
      });

      const response = await callApi<ResponseGasType>(
        `${API_BASE_URL}/v1/gas_type/list?${query.toString()}`
      );
      const enrichedData = response.data.map((gastype, index) => ({
        ...gastype,
        id: (page - 1) * pageSize + index + 1,
      }));
      setGasTypeData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบประเภทแก๊สนี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        // Delete logic here
        setLoading(true);
        const responseDeleteData = await callApi(
          `${API_BASE_URL}/v1/gas_type/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire("ลบแล้ว!", "ข้อมูลประเภทแก๊สถูกลบเรียบร้อยแล้ว", "success");
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ชนิดแก๊ส"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "ข้อมูลอุปกรณ์", "ชนิดแก๊ส"]}
        paths={["", "", ""]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            setRefetchTrigger((prev) => prev + 1);
          }}
        >
          <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
            <div className="relative w-12/12">
              <label>ค้นหา</label>
              <Input
                placeholder="ระบุชนิดแก๊ส"
                type="text"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-2/12">
              <Button
                size="sm"
                className="w-full mt-6 primary-root"
                onClick={() => setRefetchTrigger((prev) => prev + 1)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="size-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
                ค้นหา
              </Button>
            </div>
          </div>
        </form>
        {/* Search and Filter */}

        <div className="flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push("/gas-type/form/new")}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              เพิ่มข้อมูล
            </Button>
          )}
        </div>

        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              {
                id: "id",
                label: "ลำดับ",
                align: "center",
                width: "200px",
                sortable: false,
              },
              {
                id: "type_name",
                label: "ชื่อรุ่น",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                width: "220px",
                sortable: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value.toString()} />
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                width: "250px",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={row.fuel_type_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/gas-type/form" : undefined}
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={gasTypeData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
