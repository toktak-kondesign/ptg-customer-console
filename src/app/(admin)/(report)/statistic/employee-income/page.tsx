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

export default function RepairRequestApprovePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const exportToExcel = () => {
    setLoading(true);
    // จำลองดีเลย์ 2 วินาที
    setTimeout(() => {
      alert("📁 ฟังก์ชันดาวน์โหลด Excel ยังไม่เปิดใช้งาน (Mockup)");
      setLoading(false);
    }, 2000);
  };
  const hasNoData = () => false;
  // Original data from API (with numeric IDs)
  const data = [
    {
      id: 1,
      name: "นายประวิทย์",
      rate: 500,
      days: Array(31).fill(1),
      total: 15500,
    },
    {
      id: 2,
      name: "นายชัยพฤกษ์",
      rate: 550,
      days: Array(31).fill(1),
      total: 17050,
    },
    {
      id: 3,
      name: "นายภัทร",
      rate: 450,
      days: Array(31).fill(1),
      total: 13950,
    },
    {
      id: 4,
      name: "สมชาย เนียมดี",
      rate: 500,
      days: Array(31).fill(1),
      total: 15500,
    },
    {
      id: 5,
      name: "สมหมาย ม่วงบุญ",
      rate: 550,
      days: Array(31).fill(1),
      total: 17050,
    },
    {
      id: 6,
      name: "สำเนียง สุขศรี",
      rate: 500,
      days: Array(31).fill(1),
      total: 15500,
    },
    {
      id: 7,
      name: "สำรวย ทานอุดม",
      rate: 550,
      days: Array(31).fill(1),
      total: 17050,
    },
    {
      id: 8,
      name: "สุเทพ ใจบุญ",
      rate: 500,
      days: Array(31).fill(1),
      total: 15500,
    },
    {
      id: 9,
      name: "สุรพล วัฒนานุกูล",
      rate: 450,
      days: Array(31).fill(1),
      total: 13950,
    },
    {
      id: 10,
      name: "สุวรรณ นามบุญ",
      rate: 450,
      days: Array(31).fill(1),
      total: 13950,
    },
  ];

  // Use original data with numeric IDs for display
  const repairRequestApprove: RowData[] = data;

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
    router.push("/approve-repair-request/form/view");
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push("/");
  };
  const totalAll = data.reduce((acc, row) => acc + row.total, 0);
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายได้พนักงาน"
        pageName={["รายงานงานซ่อมอาคารและก่อสร้าง", "รายได้พนักงาน"]}
        paths={["", ""]}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        <div className="flex justify-end mt-5">
          <button
            onClick={exportToExcel}
            disabled={loading || hasNoData()}
            className={`rounded px-4 py-2 text-sm font-medium text-white transition
        ${
          loading || hasNoData()
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-green-600 hover:bg-green-700"
        }`}
          >
            {loading ? "กำลังดาวน์โหลด..." : "Download Excel"}
          </button>
        </div>
        <div className="pt-4">
          <h2 className="text-xl font-semibold mb-4">
            สรุปค่าแรงโครงการ ประจำเดือน มีนาคม 2568
          </h2>
          <div className="overflow-x-auto border rounded-lg shadow-sm">
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border px-2 py-1 text-center">ลำดับ</th>
                  <th className="border px-2 py-1 text-center whitespace-nowrap ">
                    รายชื่อพนักงาน
                  </th>
                  <th className="border px-2 py-1 text-center">ค่าแรง/วัน</th>
                  {Array.from({ length: 31 }, (_, i) => (
                    <th key={i} className="border px-1 text-center w-8">
                      {i + 1}
                    </th>
                  ))}
                  <th className="border px-2 py-1 text-center">รวมแรง</th>
                  <th className="border px-2 py-1 text-center">รวมเงิน</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="border nowrap text-center">{idx + 1}</td>
                    <td className="border px-2">{row.name}</td>
                    <td className="border text-center">{row.rate}</td>
                    {row.days.map((d, i) => (
                      <td key={i} className="border text-center">
                        {d}
                      </td>
                    ))}
                    <td className="border text-center">
                      {row.days.reduce((a, b) => a + b, 0)}
                    </td>
                    <td className="border text-right px-2">
                      {row.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-semibold">
                  <td colSpan={35} className="border text-right px-2">
                    รวมเป็นเงินทั้งสิ้น
                  </td>
                  <td colSpan={2} className="border text-right px-2">
                    {totalAll.toLocaleString()} บาท
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
