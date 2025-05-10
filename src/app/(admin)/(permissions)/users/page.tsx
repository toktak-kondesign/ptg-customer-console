"use client";
import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi from "@/services/api";
import SearchForm from "./searchForm";

export interface ResponseUsers {
  data: Users[];
  total: number;
  perPage: number;
  page: string;
}

export interface Users {
  id: number;
  running_no: number;
  user_id: string;
  prefix_id: string;
  prefix_name: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  fullName_th: string;
  fullName_en: string;
  company_id: string;
  company_code: string;
  company_name: string;
  is_mainCompany: number;
  department_id: string | null;
  department_name: string | null;
  subdepartment_id: string | null;
  subdepartment_name: string | null;
  positions: string | null;
  phone: string | null;
  email: string;
  password: string;
  username: string | null;
  group_id: string;
  group_name: string;
  hascode: string | null;
  status: number;
  last_visit_date: string;
  create_date: string | null;
  create_by: string | null;
  createByfullName: string | null;
  update_date: string | null;
  update_by: string | null;
  electronic_signature: string | null;
  action_name: string | null;
}

export default function UserStaffPage() {
  const router = useRouter();
  const [usersData, setUsersData] = useState<Users[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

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
      });

      const response = await callApi<ResponseUsers>(
        `${API_BASE_URL}/v1/users/list?${query.toString()}`
      );
      const enrichedData = response.data.map((user, index) => ({
        ...user,
        id: ++index,
      }));
      setUsersData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    []
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบรายชื่อผู้เข้าใช้งานนี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/users/delete/${id}`,
          "DELETE"
        );

        if (responseDeleteData) {
          setLoading(false);
          Swal.fire(
            "ลบแล้ว!",
            "รายชื่อผู้เข้าใช้งานถูกลบเรียบร้อยแล้ว",
            "success"
          );
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  return (
    <div className="p-2">
      <PageBreadCrumb
        pageTitle="รายชื่อผู้เข้าใช้งาน"
        pageName={["จัดการผู้ใช้งาน", "รายชื่อผู้เข้าใช้งาน"]}
        paths={["", "/user-groups"]}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <SearchForm />

        <div className="mt-3">
          <div className="flex justify-end mb-3">
            <Button
              size="sm"
              variant="secondary"
              className="mt-4"
              onClick={() => router.push("/users/form/new")}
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
          </div>
          <DataTable
            key={refetchTrigger}
            className="text-sm"
            id="users-table"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: true },
              {
                id: "fullName_th",
                label: "ชื่อ-นามสกุล (ไทย)",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "fullName_en",
                label: "ชื่อ-นามสกุล (อังกฤษ)",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "company_name",
                label: "บริษัท",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "positions",
                label: "ฝ่าย",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "subdepartment_name",
                label: "แผนก",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "department_name",
                label: "หน่วยงาน",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "email",
                label: "อีเมล",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "group_name",
                label: "กลุ่มผู้ใช้งานระบบ",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center" as const,
                sortable: true,
                nowrap: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value.toString()} />
                ),
              },
              {
                id: "last_visit_date",
                label: "เข้าใช้งานล่าสุด",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (_: unknown, row: RowData) => (
                  <p>{row.last_visit_date && `${row.last_visit_date} น.`}</p>
                ),
              },
              {
                id: "action_name",
                label: "ผู้บันทึกรายการ",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "create_date",
                label: "วันที่ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (_: unknown, row: RowData) => (
                  <p>{row.create_date && `${row.create_date} น.`}</p>
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_: unknown, row: RowData) => (
                  <TableActions
                    id={row.user_id} // Encrypt the ID for security in URLs
                    editHref="/users/form"
                    onDelete={(id) => handleDelete(id)}
                  />
                ),
              },
            ]}
            data={usersData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
