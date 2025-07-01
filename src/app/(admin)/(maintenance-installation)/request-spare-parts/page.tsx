"use client";
import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import TableActions from "@/components/ui/table/TableActions";
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import { encryptId, decryptId } from "@/utils/idEncryption";
import SearchForm from "./searchForm";
import Button from "@/components/ui/button/Button";

export default function AssignTaskPage() {
  const router = useRouter();
  const [data, setData] = useState<RowData[]>([]);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      request_no: "PTG2504-00264",
      equ: '82-0145 นศ |<br/>A2-1:รถสิบล้อปากโม่<br /><a href=""><span style="color:#0000FF">JR6806240002-2</span></a>',
      treasury: "xxxxxxxxx",
      for: "เพื่อซ่อม",
      name: "มะลิ แสนดี",
      date: "30/03/2568 10:25:51",
      status: "รออนุมัติ",
    },
    {
      id: 2,
      request_no: "PTG2504-00264",
      equ: '82-0145 นศ |<br/>A2-1:รถสิบล้อปากโม่<br /><a href=""><span style="color:#0000FF">JR6806240002-2</span></a>',
      treasury: "xxxxxxxxx",
      for: "เพื่อซ่อม",
      name: "มะลิ แสนดี",
      date: "30/03/2568 10:25:51",
      status: "ได้รับการอนุมัติแล้ว",
    },
    {
      id: 3,
      request_no: "PTG2504-00264",
      equ: '82-0145 นศ |<br/>A2-1:รถสิบล้อปากโม่<br /><a href=""><span style="color:#0000FF">JR6806240002-2</span></a>',
      treasury: "xxxxxxxxx",
      for: "เพื่อซ่อม",
      name: "มะลิ แสนดี",
      date: "30/03/2568 10:25:51",
      status: "ไม่อนุมัติ",
    },
    {
      id: 4,
      request_no: "PTG2504-00264",
      equ: '82-0145 นศ |<br/>A2-1:รถสิบล้อปากโม่<br /><a href=""><span style="color:#0000FF">JR6806240002-2</span></a>',
      treasury: "xxxxxxxxx",
      for: "เพื่อซ่อม",
      name: "มะลิ แสนดี",
      date: "30/03/2568 10:25:51",
      status: "ยกเลิก",
    },
  ];
  // Use original data with numeric IDs for display
  const assignTask: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== "undefined") {
      window.print();
    } else {
      console.error("window is undefined, cannot print.");
    }
    console.log("HANDLE PRINT CLICKED :::", id);
  };

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push("/assign-task/form/view");
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push("/");
  };

  const handleCancel = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenCancel(true);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกเบิกอะไหล่"
        pageName={["แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์", "บันทึกเบิกอะไหล่"]}
        paths={["", ""]}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push("/request-spare-parts/form/new")}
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
            สร้างคำขอเบิก
          </Button>
        </div>
        <div className="mt-15">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: true },
              {
                id: "request_no",
                label: "เลขที่ขอเบิก",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "equ",
                label: "ใช้งานกับ Equipment",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                ),
              },
              {
                id: "treasury",
                label: "คลังที่เบิก",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                ),
              },
              {
                id: "for",
                label: "เพื่อ",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value) => (
                  <StatusServiceBadge status={value as string} />
                ),
              },
              {
                id: "name",
                label: "ผู้บันทึก",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "date",
                label: "วันที่บันทึกเบิก",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.status === "รออนุมัติ" ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      onCancel={(id) => handleCancel(id)}
                    />
                  ) : (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/"
                    />
                  ),
              },
            ]}
            data={assignTask}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
