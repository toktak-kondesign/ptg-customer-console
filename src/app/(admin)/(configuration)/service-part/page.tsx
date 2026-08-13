"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import { usePermissions } from "@/context/PermissionContext";

export interface ResponseServicePart {
  data: ServicePart[];
  total: number;
  perPage: number;
  page: string;
}

export interface ServicePart {
  id: number;
  running_no: number;
  service_part_id: string;
  product_code: string;
  product_name: string;
  price: number | string;
  unit: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  is_delete: number;
  action_name: string;
}

export default function ServicePartPage() {
  const { add_p } = usePermissions();
  const router = useRouter();
  const [servicePartData, setServicePartData] = useState<ServicePart[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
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

      try {
        // TODO(backend): ยังไม่มี endpoint นี้ในระบบ (ยังไม่ได้ประกาศ route ใน app/Config/Routes.php)
        // ตั้งชื่อไว้ตามรูปแบบเดียวกับ /v1/affiliate_company/list — ต้องสร้างฝั่ง API ก่อนถึงจะมีข้อมูลจริง
        const response = await callApi<ResponseServicePart>(
          `${API_BASE_URL}/v1/service_part/list?${query.toString()}`
        );
        const records = Array.isArray(response?.data) ? response.data : [];
        const enrichedData = records.map((servicePart, index) => ({
          ...servicePart,
          id: (page - 1) * pageSize + index + 1,
        }));
        setServicePartData(enrichedData);
        setTotalCount(response?.total ?? 0);
      } catch (error) {
        // ระหว่างที่ backend ยังไม่พร้อม ให้แสดงตารางเปล่าแทนการพังทั้งหน้า
        console.error("Error fetching service part list:", error);
        setServicePartData([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    },
    [search, refetchTrigger]
  );

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อะไหล่/สินค้าบริการ"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "อะไหล่/สินค้าบริการ"]}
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
                placeholder="ระบุรหัสสินค้า หรือ ชื่อสินค้า"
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

        <div className="flex justify-end gap-2">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              // TODO: ยังไม่ผูก action — รอหน้าเพิ่ม/แก้ไขข้อมูล (/service-part/form/new)
              onClick={() => { }}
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

          {add_p === 1 && (
            <Button
              size="sm"
              variant="outline"
              className="mt-6"
              // TODO: ยังไม่ผูก action — รอ flow นำเข้าข้อมูลผ่านไฟล์ Excel
              onClick={() => { }}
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
                  d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                />
              </svg>
              นำเข้าข้อมูล
            </Button>
          )}
        </div>

        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="service-part-table"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: false },
              {
                id: "product_code",
                label: "รหัสสินค้า",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "product_name",
                label: "ชื่อสินค้า",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "price",
                label: "ราคา",
                align: "right",
                nowrap: true,
                sortable: true,
                renderCell: (value: string | number) => {
                  const numericValue = Number(value);
                  return (
                    <span>
                      {value === null || value === undefined || value === "" || Number.isNaN(numericValue)
                        ? "-"
                        : numericValue.toLocaleString("th-TH", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                    </span>
                  );
                },
              },
              {
                id: "unit",
                label: "หน่วย",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value?.toString() ?? ""} />
                ),
              },
            ]}
            data={servicePartData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            emptyMessage="ไม่พบข้อมูลอะไหล่/สินค้าบริการ"
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
