// "use client";
// import * as React from "react";
// import PageBreadCrumb from "@/components/common/PageBreadCrumb";
// import Button from "@/components/ui/button/Button";
// import { useRouter } from "next/navigation";
// import { decryptId, encryptId } from "@/utils/idEncryption";
// import Swal from "sweetalert2";
// import type { SweetAlertResult } from "sweetalert2";
// import TableActions from "@/components/ui/table/TableActions";
// import DataTable, { RowData } from "@/components/ui/table/DataTable";
// import StatusBadge from "@/components/ui/badges/StatusBadge";
// import { Tooltip } from "@/components/ui/tooltip/Tooltip";
// import callApi from "@/services/api";

// export interface ResponseCompany {
//   data: Company[];
//   total: number;
//   perPage: number;
//   page: string;
// }

// export interface Company {
//   running_no: number;
//   company_id: string;
//   parent_company_id: any;
//   company_code: string;
//   company_name: string;
//   tax_id: string;
//   contact_name: any;
//   email: any;
//   phone: string;
//   fax: any;
//   address: string;
//   province_id: string;
//   district_id: string;
//   subdistrict_id: string;
//   zipcode: string;
//   status: number;
//   create_date: any;
//   create_by: any;
//   update_date: any;
//   update_by: any;
//   is_mainCompany: number;
//   ProvinceName: any;
//   District: any;
//   SubDistrict: any;
// }

// export default function CompanyPage() {
//   const router = useRouter();
//   const [companyData, setCompanyData] = React.useState<Company | null>(null);
//   const [loading, setLoading] = React.useState(false);
//   const [error, setError] = React.useState<string | null>(null);
//   const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

//   const fetchData = async () => {
//     setLoading(true);
//     setError(null);

//     try {
//       const result = await callApi<ResponseCompany>(
//         `${API_BASE_URL}/v1/companys/list?page=1&perPage=10&order=running_no&sort=asc`
//       ); // Replace with your API endpoint

//       setCompanyData(result.data.map(company => ({ ...company, id: company.running_no })));
//     } catch (err: any) {
//       setError(err.message || "Failed to fetch data");
//       console.error("Error fetching data:", err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = (id: string | number) => {
//     // If id is an encrypted string, decrypt it to get the original numeric ID
//     const numericId = typeof id === "string" ? decryptId(id) : id;
//     console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
//     // Show confirmation dialog with SweetAlert2
//     Swal.fire({
//       title: "คุณแน่ใจหรือไม่?",
//       text: "คุณต้องการลบกลุ่มผู้ใช้นี้ใช่หรือไม่?",
//       icon: "warning",
//       showCancelButton: true,
//       confirmButtonColor: "#3085d6",
//       cancelButtonColor: "#d33",
//       confirmButtonText: "ใช่, ลบเลย!",
//       cancelButtonText: "ยกเลิก",
//     }).then((result: SweetAlertResult) => {
//       if (result.isConfirmed) {
//         // Delete logic here
//         console.log(`Confirmed delete for ID: ${id}`);
//         // Show success message
//         Swal.fire("ลบแล้ว!", "กลุ่มผู้ใช้ถูกลบเรียบร้อยแล้ว", "success");
//       }
//     });
//   };

//   if (loading) {
//     return <div>Loading...</div>;
//   }

//   if (error) {
//     return <div>Error: {error}</div>;
//   }

//   return (
//     <div className="w-full p-4">
//       <PageBreadCrumb
//         pageTitle="ข้อมูลบริษัท"
//         pageName={["จัดการผู้ใช้งาน", "ข้อมูลบริษัท"]}
//         paths={["", "/company"]}
//       />

//       <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
//         <div className="flex justify-end mb-2 mt-6">
//           <Button
//             size="sm"
//             variant="secondary"
//             className="primary-root text-white"
//             onClick={() => router.push("/company/form/new")}
//           >
//             <svg
//               xmlns="http://www.w3.org/2000/svg"
//               fill="none"
//               viewBox="0 0 24 24"
//               strokeWidth={1.5}
//               stroke="currentColor"
//               className="size-6"
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 d="M12 4.5v15m7.5-7.5h-15"
//               />
//             </svg>
//             เพิ่มข้อมูล
//           </Button>
//         </div>

//         <DataTable
//           className="text-sm"
//           columns={[
//             { id: "id", label: "ลำดับ", align: "center", sortable: true },
//             {
//               id: "company_name",
//               label: "ชื่อบริษัท",
//               align: "left",
//               nowrap: true,
//               sortable: true,
//             },
//             { id: "address", label: "ที่อยู่", align: "left", sortable: true },
//             {
//               id: "part",
//               label: "ฝ่าย",
//               align: "center",
//               renderCell: (value: string | number, row: RowData) => (
//                 <Tooltip content="จัดการข้อมูลฝ่าย">
//                   <button
//                     onClick={() => router.push(`/part/${encryptId(row.id)}`)}
//                     className="text-blue-600 hover:text-blue-800"
//                   >
//                     <svg
//                       xmlns="http://www.w3.org/2000/svg"
//                       fill="none"
//                       viewBox="0 0 24 24"
//                       strokeWidth={1.5}
//                       stroke="currentColor"
//                       className="size-5"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z"
//                       />
//                     </svg>
//                   </button>
//                 </Tooltip>
//               ),
//               sortable: false,
//             },
//             {
//               id: "telephone",
//               label: "โทรศัพท์",
//               align: "left",
//               nowrap: true,
//               sortable: true,
//             },
//             { id: "email", label: "อีเมล", align: "left", sortable: true },
//             {
//               id: "status",
//               label: "สถานะ",
//               align: "center",
//               sortable: true,
//               nowrap: true,
//               renderCell: (value) => <StatusBadge status={value as string} />,
//             },
//             {
//               id: "actions",
//               label: "ดำเนินการ",
//               align: "center",
//               renderCell: (value: string | number, row: RowData) => (
//                 <TableActions
//                   id={encryptId(row.id)}
//                   onEdit={() =>
//                     router.push(`/company/form/${encryptId(row.id)}`)
//                   }
//                   onDelete={() => handleDelete(row.id)}
//                   editHref={`/company/form`}
//                 />
//               ),
//               nowrap: true,
//               sortable: false,
//             },
//           ]}
//           data={companyData}
//         />
//       </div>
//     </div>
//   );
// }

"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";

import { decryptId, encryptId } from "@/utils/idEncryption";
import callApi from "@/services/api";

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
  const router = useRouter();
  const [companyData, setCompanyData] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Fetch company data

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

      const response = await callApi<ResponseCompany>(
        `${API_BASE_URL}/v1/companys/list?${query.toString()}`
      );
      const enrichedData = response.data.map((company, index) => ({
        ...company,
        id: ++index,
      }));
      setCompanyData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    []
  );
  // Handle delete
  const handleDelete = (id: string | number) => {
    const numericId = typeof id === "string" ? decryptId(id) : id;

    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบกลุ่มผู้ใช้นี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    }).then((result: SweetAlertResult) => {
      if (result.isConfirmed) {
        // TODO: call delete API here
        console.log(`Confirmed delete for ID: ${numericId}`);
        Swal.fire("ลบแล้ว!", "กลุ่มผู้ใช้ถูกลบเรียบร้อยแล้ว", "success");
      }
    });
  };

  // if (loading) return <div>Loading...</div>;

  console.log("companyData", companyData);

  return (
    <div className="w-full p-4">
      <PageBreadCrumb
        pageTitle="ข้อมูลบริษัท"
        pageName={["จัดการผู้ใช้งาน", "ข้อมูลบริษัท"]}
        paths={["", "/company"]}
      />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
        <div className="flex justify-end mb-2 mt-6">
          <Button
            size="sm"
            variant="secondary"
            className="primary-root text-white"
            onClick={() => router.push("/company/form/new")}
          >
            <AddIcon />
            เพิ่มข้อมูล
          </Button>
        </div>

        <DataTable
          className="w-full text-sm"
          id="company-table"
          columns={[
            { id: "id", label: "ลำดับ", align: "center", sortable: true },
            {
              id: "company_name",
              label: "ชื่อบริษัท",
              align: "left" as const,
              nowrap: true,
              sortable: true,
            },
            { id: "address", label: "ที่อยู่", align: "left", sortable: true },
            {
              id: "part",
              label: "ฝ่าย",
              align: "center" as const,
              renderCell: (_: unknown, row: RowData) => (
                <Tooltip content="จัดการข้อมูลฝ่าย">
                  <button
                    onClick={() => router.push(`/part/${encryptId(row.id)}`)}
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
              renderCell: (_: unknown, row: RowData) => (
                <TableActions
                  id={encryptId(row.id)}
                  onEdit={() =>
                    router.push(`/company/form/${encryptId(row.id)}`)
                  }
                  onDelete={() => handleDelete(row.id)}
                  editHref={`/company/form`}
                />
              ),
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
