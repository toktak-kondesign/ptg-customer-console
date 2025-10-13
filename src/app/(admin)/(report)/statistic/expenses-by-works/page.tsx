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
  const originalData = [
    {
      id: 1,
      no: 1,
      date: "1/1/2567",
      prNumber: "67001",
      item: "คอนกรีตผสมเสร็จ st240ksc.",
      quantity: 100,
      unit: "คิว",
      unitPrice: 1800,
      total: 180000,
      poNumber: "1553318",
      supplier: "บจ.ผาทอง02",
      category: "งานคอนกรีตผสมเสร็จ",
    },
    {
      id: 2,
      no: 2,
      date: "1/1/2567",
      prNumber: "67001",
      item: "วายเมท 3.8 มม.",
      quantity: 50,
      unit: "ตร.ม.",
      unitPrice: 2750,
      total: 137500,
      poNumber: "1553318",
      supplier: "บจ.ผาทอง02",
      category: "งานคอนกรีตผสมเสร็จ",
    },
  ];

  // Use original data with numeric IDs for display
  const repairRequestApprove: RowData[] = originalData;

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
  const totalSum = originalData.reduce((sum, r) => sum + r.total, 0);
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายงานค่าวัสดุแยกตามหมวดงานในโครงการ"
        pageName={[
          "รายงานงานซ่อมอาคารและก่อสร้าง",
          "รายงานค่าวัสดุแยกตามหมวดงานในโครงการ",
        ]}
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
        <div className="relative overflow-x-auto mt-5 border rounded-lg">
          <table className="min-w-full border-collapse text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border px-2 py-1 text-center">
                  วันที่/เดือน/ปี
                </th>
                <th className="border px-2 py-1 text-center">เลขที่ Pr.</th>
                <th className="border px-2 py-1 text-center">No.</th>
                <th className="border px-2 py-1 text-center">รายการสั่งซื้อ</th>
                <th className="border px-2 py-1 text-center">จำนวน</th>
                <th className="border px-2 py-1 text-center">หน่วย</th>
                <th className="border px-2 py-1 text-center">ราคา/หน่วย</th>
                <th className="border px-2 py-1 text-center">รวม</th>
                <th className="border px-2 py-1 text-center">เลขที่ Po.</th>
                <th className="border px-2 py-1 text-center">ซัพพลายเออร์</th>
                <th className="border px-2 py-1 text-center">หมวดงาน</th>
              </tr>
            </thead>

            <tbody>
              {originalData.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="border px-2 py-1 text-center">{r.date}</td>
                  <td className="border px-2 py-1 text-center text-blue-600 underline cursor-pointer">
                    {r.prNumber}
                  </td>
                  <td className="border px-2 py-1 text-center">{r.no}</td>
                  <td className="border px-2 py-1">- {r.item}</td>
                  <td className="border px-2 py-1 text-right">
                    {r.quantity.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="border px-2 py-1 text-center">{r.unit}</td>
                  <td className="border px-2 py-1 text-right">
                    {r.unitPrice.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="border px-2 py-1 text-right">
                    {r.total.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="border px-2 py-1 text-center text-blue-600 underline cursor-pointer">
                    {r.poNumber}
                  </td>
                  <td className="border px-2 py-1 text-center">{r.supplier}</td>
                  <td className="border px-2 py-1 text-center">{r.category}</td>
                </tr>
              ))}
            </tbody>

            {/* ✅ Footer รวมทั้งหมด */}
            <tfoot>
              <tr className="bg-gray-100">
                <td
                  colSpan={7}
                  className="border px-2 py-2 text-center font-semibold"
                >
                  รวม
                </td>
                <td className="border px-2 py-2 text-right font-semibold text-green-700">
                  {totalSum.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </td>
                <td colSpan={3} className="border px-2 py-2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
