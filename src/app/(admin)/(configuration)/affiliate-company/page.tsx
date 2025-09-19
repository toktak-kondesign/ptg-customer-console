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

export interface ResponseAffiliateCompany {
  data: AffiliateCompany[];
  total: number;
  perPage: number;
  page: string;
}

export interface AffiliateCompany {
  id: number;
  running_no: number;
  PTGCompany_id: string;
  company_code: string;
  company_name: string;
  tax_id: string;
  email: any;
  phone: string;
  fax: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
  action_name: string;
}

export default function AffiliateCompanyPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [affiliateCompanyData, setAffiliateCompanyData] = useState<
    AffiliateCompany[]
  >([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  // const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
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

      const response = await callApi<ResponseAffiliateCompany>(
        `${API_BASE_URL}/v1/affiliate_company/list?${query.toString()}`
      );
      const enrichedData = response.data.map((affiliateCompany, index) => ({
        ...affiliateCompany,
        id: (page - 1) * pageSize + index + 1,
      }));
      setAffiliateCompanyData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบบริษัทในเครือนี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/affiliate_company/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire("ลบแล้ว!", "บริษัทในเครือถูกลบเรียบร้อยแล้ว", "success");
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  console.log("affiliateCompanyData", affiliateCompanyData);

  // Handler for search
  const handleSearch = () => {
    // console.log('Search term:', searchTerm);
    // console.log('Status filter:', statusFilter);
    // Implement actual search logic here
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บริษัทในเครือ"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "บริษัทในเครือ"]}
        paths={["", ""]}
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
            <div className="relative w-10/12">
              <label>คำค้น</label>
              <Input
                placeholder="ระบุชื่อบริษัท หรือ เลขประจำตัวผู้เสียภาษี"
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
              onClick={() => router.push("/affiliate-company/form/new")}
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
              { id: "id", label: "ลำดับ", align: "center", sortable: false },
              {
                id: "company_name",
                label: "ชื่อบริษัท",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "tax_id",
                label: "เลขประจำตัวผู้เสียภาษี",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "address",
                label: "ที่อยู่",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <p>
                    {row.address} {row.SubDistrictName} {row.DistrictName}{" "}
                    {row.province_name} {row.zipcode}
                  </p>
                ),
              },
              {
                id: "phone",
                label: "โทรศัพท์",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "fax",
                label: "โทรสาร",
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
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value.toString()} />
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={row.PTGCompany_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/affiliate-company/form" : undefined}
                    onDelete={
                      delete_p
                        ? () => handleDelete(row.PTGCompany_id)
                        : undefined
                    }
                  />
                ),
              },
            ]}
            data={affiliateCompanyData}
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
