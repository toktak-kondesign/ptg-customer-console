"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from '@/services/api';
import Input from "@/components/form/input/InputField";
import Image from "next/image";
import { fas } from "@fortawesome/free-solid-svg-icons";
import { usePermissions } from "@/context/PermissionContext";

export interface ResponseServiceTypeList {
  data: ServiceTypeList[];
  total: number;
  perPage: number;
  page: string;
}

interface InsertItem {
  type_name: string;
  image_name: string;
  responsible: string;
  status: number;
}

export interface ServiceTypeList {
  id: number;
  running_no: number;
  repair_list_id: string;
  repair_type_id: string;
  repair_list_name: string;
  image_name: string;
  hour: number;
  minute: string;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  is_delete: any;
  delete_date: any;
  delete_by: any;
  user_prefix_name: string;
  user_firstName_th: string;
  user_lastName_th: string;
  action_name: string;
}

type ImageValue = string | File | undefined | null;

export default function ServiceTypeListPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [serviceTypeListData, setServiceTypeListData] = useState<
    ServiceTypeList[]
  >([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [serviceType, setServiceType] = useState<InsertItem>();

  useEffect(() => {
    const fetchServiceTypeData = async () => {
      try {
        const responseEditData = await callApi<InsertItem>(
          `${API_BASE_URL}/v1/servicetype/view/${id}`,
          "GET"
        );

        console.log("EDIT :: ", responseEditData);
        setServiceType(responseEditData);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    fetchServiceTypeData();
  }, [id, router]);

  function ImagePreview({ value }: { value: ImageValue }) {
    const [src, setSrc] = useState<string>("/images/no-image.png");

    // useEffect(() => {
    //   if (value instanceof File) {
    //     const url = URL.createObjectURL(value);
    //     setSrc(url);
    //     return () => URL.revokeObjectURL(url);
    //   } else if (typeof value === 'string' && value.length > 0 && isValidUrl(value.trim())) {
    //     setSrc(API_BASE_URL + '/' + value.trim());
    //   } else {
    //     setSrc('/images/no-image.png');
    //   }
    // }, [value]);

    useEffect(() => {
      let url: string | null = null;

      if (value instanceof File) {
        url = URL.createObjectURL(value);
        setSrc(url);
      } else if (
        typeof value === "string" &&
        value.length > 0 &&
        isValidUrl(value.trim())
      ) {
        setSrc(
          `${(API_BASE_URL ?? "").replace(/\/$/, "")}/${value
            .trim()
            .replace(/^\//, "")}`
        );
      } else {
        setSrc("/images/no-image.png");
      }

      return () => {
        if (url) {
          URL.revokeObjectURL(url);
        }
      };
    }, [value]);

    function isValidUrl(str: string): boolean {
      try {
        new URL(str, window.location.origin); // provide base for relative URLs
        return true;
      } catch {
        return false;
      }
    }

    console.log("src", src);

    return (
      <Image
        src={src}
        alt="Service Type Image"
        width={64}
        height={64}
        className="object-cover rounded-md"
      />
    );
  }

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

      const response = await callApi<ResponseServiceTypeList>(
        `${API_BASE_URL}/v1/servicetype-list/list/${id}?${query.toString()}`
      );
      const enrichedData = response.data.map((servicetypelist, index) => ({
        ...servicetypelist,
        id: (page - 1) * pageSize + index + 1,
      }));
      setServiceTypeListData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบประเภทซ่อมนี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/servicetype-list/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
          Swal.fire({
            title: "ลบแล้ว!",
            text: `ข้อมูลประเภทซ่อมถูกลบเรียบร้อยแล้ว`,
            icon: "success",
            showConfirmButton: false,
            timer: 1500,
            timerProgressBar: true,
          });
        }
      }
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายการบำรุงรักษา"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "ประเภทงานซ่อม", "รายการบำรุงรักษา"]}
        paths={["", "/service-type"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex justify-start">
          <h1> ประเภทงานซ่อม :: {serviceType?.type_name}</h1>
        </div>
        <div className="flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push(`/service-type/list/form/${id}/new`)}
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
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: true },
              {
                id: "image_name",
                label: "รูปภาพ",
                align: "left",
                nowrap: true,
                sortable: false,
                renderCell: (value) => (
                  <div className="w-16 h-16 relative">
                    <ImagePreview
                      value={typeof value === "number" ? "" : value}
                    />
                  </div>
                ),
              },
              {
                id: "repair_list_name",
                label: "รายการซ่อมบำรุง",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div dangerouslySetInnerHTML={{ __html: value }} />
                ),
              },
              {
                id: "period",
                label: "ระยะเวลาดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <p>
                    {`${row.hour?.toString().padStart(2, "0") || "00"}:${row.minute?.toString().padStart(2, "0") || "00"
                      } ชม.`}
                  </p>
                ),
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
                    id={row.repair_list_id} // Encrypt the ID for security in URLs
                    editHref={
                      update_p ? `/service-type/list/form/${id}` : undefined
                    }
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={serviceTypeListData}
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
