"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { usePermissions } from "@/context/PermissionContext";

// Interfaces
export interface ResponseCompany {
  data: Company[];
  total: number;
  perPage: number;
  page: string;
}

export interface Company {
  id: number;
  running_no: number;
  company_id: string;
  parent_company_id: string | null;
  company_code: string;
  company_name: string;
  tax_id: string;
  contact_name: string | null;
  email: string | null;
  phone: string;
  fax: string | null;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string;
  status: number;
  create_date: string;
  create_by: string;
  update_date: string;
  update_by: string;
  is_mainCompany: number;
  ProvinceName: string;
  District: string;
  SubDistrict: string;
}

// Component
export default function CompanyPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [companyData, setCompanyData] = useState<Company[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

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
        status: statusFilter || "", // include filter
      });

      const response = await callApi<ResponseCompany>(
        `${API_BASE_URL}/v1/companys/list?${query.toString()}`,
      );
      const enrichedData = response.data.map((company, index) => ({
        ...company,
        id: (page - 1) * pageSize + index + 1,
      }));
      setCompanyData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger],
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบข้อมูลบริษัทนี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/companys/delete/${id}`,
          "DELETE",
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire("ลบแล้ว!", "ข้อมูลบริษัทถูกลบเรียบร้อยแล้ว", "success");
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };
  const handleResetForm = () => {
    setSearch("");
    setStatusFilter("");
    setPage(1);

    fetchData({
      page: 1,
      pageSize: pageSize,
      sortColumn: null,
      sortDirection: "asc",
    });
  };

  return (
    <div className="w-full p-4">
      <PageBreadCrumb
        pageTitle="ข้อมูลบริษัท"
        pageName={["จัดการผู้ใช้งาน", "ข้อมูลบริษัท"]}
        paths={["", "/company"]}
      />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            setRefetchTrigger((prev) => prev + 1);
          }}
        >
          <div className="flex justify-evenly gap-4 space-y-6 rounded-lg border border-gray-100 bg-gray-50 px-6 py-2 dark:bg-gray-800">
            <div className="relative w-6/12">
              <Label>ค้นหา</Label>
              <Input
                placeholder="ระบุชื่อบริษัท, รหัสหน่วยงาน หรือเลขผู้เสียภาษี"
                type="text"
                defaultValue={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-4/12">
              <Label>สถานะ</Label>
              <select
                id="seach_status"
                name="seach_status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border-stroke focus:border-primary dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary w-full rounded-lg border bg-transparent px-4 py-3 outline-none focus-visible:shadow-none"
              >
                <option value="">ทั้งหมด</option>
                <option value="0">ใช้งาน</option>
                <option value="1">ปิด</option>
              </select>
            </div>
            <div className="w-2/12">
              <Button
                size="sm"
                className="primary-root mt-6 w-full"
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
            <div className="w-1/12">
              <Button
                size="sm"
                className="mt-6 w-full bg-orange-500 text-white hover:bg-orange-600"
                onClick={handleResetForm}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                <span className="text-sm whitespace-nowrap">ล้างค่า</span>
              </Button>
            </div>
          </div>
        </form>
        {/* Search and Filter */}
        <div className="mt-6 mb-2 flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push("/company/form/new")}
            >
              <AddIcon />
              เพิ่มข้อมูล
            </Button>
          )}
        </div>

        <DataTable
          key={refetchTrigger}
          className="w-full text-sm"
          id="company-table"
          columns={[
            {
              id: "id",
              label: "ลำดับ",
              align: "center",
              sortable: true,
              sortField: "running_no",
            },
            {
              id: "company_name",
              label: "ชื่อบริษัท",
              align: "left" as const,
              nowrap: true,
              sortable: true,
              renderCell: (_: unknown, row: RowData) => (
                <>
                  <p>{row.company_name}</p>
                  <small>{row.company_code}</small>
                </>
              ),
            },
            {
              id: "address",
              label: "ที่อยู่",
              align: "left",
              sortable: true,
              renderCell: (_: unknown, row: RowData) => (
                <p>{`${row.address ?? ""} ${row.SubDistrict ?? ""} ${
                  row.District ?? ""
                } ${row.ProvinceName ?? ""} ${row.zipcode ?? ""}`}</p>
              ),
            },
            {
              id: "part",
              label: "ฝ่าย",
              align: "center" as const,
              renderCell: (_: unknown, row: RowData) => (
                <Tooltip content="จัดการข้อมูลฝ่าย">
                  <button
                    onClick={() =>
                      router.push(`/company/part/${row.company_id}`)
                    }
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <PartIcon />
                  </button>
                </Tooltip>
              ),
              sortable: false,
            },
            {
              id: "phone",
              label: "โทรศัพท์",
              align: "left" as const,
              nowrap: true,
              sortable: true,
            },
            { id: "email", label: "อีเมล", align: "left", sortable: true },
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
              id: "actions",
              label: "ดำเนินการ",
              align: "center" as const,
              renderCell: (_: unknown, row: RowData) => {
                if (!update_p && !delete_p) return null;
                return (
                  <TableActions
                    id={row.company_id}
                    editHref={update_p ? `/company/form` : undefined}
                    onDelete={
                      delete_p ? () => handleDelete(row.company_id) : undefined
                    }
                  />
                );
              },
              nowrap: true,
              sortable: false,
            },
          ]}
          data={companyData}
          hasPagination={true}
          onFetchData={fetchData}
          totalCount={totalCount}
          isLoading={loading}
          pageSizeOptions={[10, 25, 50, 100]}
          defaultSortColumn="id"
          defaultSortDirection="desc"
          stateSave={true}
          stateDuration={0}
        />
      </div>
    </div>
  );
}

// === ICON COMPONENTS ===
const AddIcon = () => (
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
);

const PartIcon = () => (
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
      d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z"
    />
  </svg>
);
