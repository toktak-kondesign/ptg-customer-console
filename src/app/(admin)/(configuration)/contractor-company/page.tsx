"use client";
import React, { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import type { SweetAlertResult } from "sweetalert2";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from '@/services/api';
import { usePermissions } from "@/context/PermissionContext";
export interface ResponseContractorCompany {
  data: ContractorCompany[];
  total: number;
  perPage: string;
  page: string;
}

interface Province {
  text: string;
  id: number;
  ProvinceCode: string;
}

export interface ContractorCompany {
  id: number;
  running_no: number;
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  group_code: any;
  supplier_type: string;
  tax_id: string;
  contact_name: string;
  email: string;
  phone: string;
  fax: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  repair_type_id: string;
  user_prefix_name: string;
  user_firstName_th: string;
  user_lastName_th: string;
  action_name: string;
}

export default function ContractorCompanyPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [contractorCompanyData, setContractorCompanyData] = useState<
    ContractorCompany[]
  >([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [provinces, setProvinces] = useState<Province[]>([]);

  // State for search filters
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [provinceCode, setProvinceCode] = useState<string>("");

  useEffect(() => {
    fetchProvincesData();
  }, [router]);

  const fetchProvincesData = async () => {
    const responseProvinces = await callApi<Province>(
      `${API_BASE_URL}/v1/select/province`,
      "POST",
      {
        length: "-1",
      }
    );
    if (Array.isArray(responseProvinces)) {
      setProvinces(responseProvinces); // ✅ if already Option[]
    }
  };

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
        search: search,
        sort: sortDirection,
        provinceCode: provinceCode,
      });

      const response = await callApi<ResponseContractorCompany>(
        `${API_BASE_URL}/v1/contractor_company/list?${query.toString()}`
      );

      const enrichedData = response.data.map((contractorCompany, index) => ({
        ...contractorCompany,
        id: ++index,
      }));

      setContractorCompanyData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบบริษัทผู้รับเหมานี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/contractor_company/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire({
            title: "ลบแล้ว!",
            text: `บริษัทผู้รับเหมาถูกลบเรียบร้อยแล้ว`,
            icon: "success",
            showConfirmButton: false,
            timer: 1500,
          });
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บริษัทผู้รับเหมา"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "บริษัทผู้รับเหมา"]}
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
            <div className="relative w-6/12">
              <Label>คำค้น</Label>
              <Input
                placeholder="ระบุชื่อบริษัท โทรศัพท์ หรือ อีเมล"
                type="text"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="relative w-4/12">
              <Label>จังหวัด</Label>
              <select
                id="provinceCode"
                name="provinceCode"
                value={provinceCode}
                onChange={(e) => setProvinceCode(e.target.value)}
                required
                className="h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 pr-11 text-sm shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-gray-800 dark:text-white/90"
              >
                <option value="">-- เลือกจังหวัด --</option>
                {provinces.map((province) => (
                  <option key={province.id} value={province.ProvinceCode}>
                    {province.text}
                  </option>
                ))}
              </select>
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
              onClick={() => router.push("/contractor-company/form/new")}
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
            id="contractor-company-table"
            columns={[
              {
                id: "id",
                label: "ลำดับ",
                align: "center",
                sortable: true,
                sortField: "running_no",
              },
              {
                id: "supplier_name",
                label: "ชื่อบริษัท",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: String(value).replace(/\n/g, "<br />"),
                    }}
                  />
                ),
              },
              {
                id: "contact_name",
                label: "ผู้ประสานงาน",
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
                    id={row.supplier_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/contractor-company/form" : undefined}
                    onDelete={
                      delete_p ? () => handleDelete(row.supplier_id) : undefined
                    }
                  />
                ),
              },
            ]}
            data={contractorCompanyData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id" // เรียงลำดับเริ่มต้นด้วยคอลัมน์ที่มี id เป็น "name"
            defaultSortDirection="desc" // เรียงลำดับแบบ descending
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
