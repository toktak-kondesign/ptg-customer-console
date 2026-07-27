"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Table } from "antd";
import type { TableColumnsType } from "antd";
import Swal from "sweetalert2";
import { SCALE_CHECK } from "@/services/weightMonitoringApiConfig";
import { getWeightMonitoringUser } from "@/services/weightMonitoringAuth";
import type { ApiScaleCheckRecord, WeightCheckRecord } from "../types";

interface InactiveRecordsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InactiveRecordsModal({ isOpen, onClose }: InactiveRecordsModalProps) {
  const [records, setRecords] = useState<WeightCheckRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const fetchInactive = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${SCALE_CHECK.BASE_URL}/scale-check/inactive`, {
          headers: { Authorization: SCALE_CHECK.TOKEN },
        });
        if (!response.ok) throw new Error("Failed to fetch inactive records");
        const json = await response.json() as { data: ApiScaleCheckRecord[] };
        const apiRecords = json.data ?? [];
        if (!cancelled) {
          setRecords(
            apiRecords.map((record) => ({
              numQ: record.NumQ,
              numT: record.NumT,
              WeightSupplier: record.WeightSupplier ?? 0,
              runId: record.RunID,
              checkId: record.CheckID,
              carRegister: record.CarRegister,
              cardId: record.CardID,
              driverId: record.DriverID,
              driverName: record.DriverName.trim(),
              weightIn: record.WeightIn,
              dateIn: record.DateIn,
              gateIn: record.GateIn,
              weightOut: record.WeightOut,
              dateOut: record.DateOut ?? "",
              gateOut: record.GateOut,
              recordDate: record.RecordDate,
              remark: record.Remark,
              isInActive: record.IsInActive,
              printCount: record.PrintCount,
              isPay: Number(record.IsPay) || 0,
              originalNumQ: record.NumQ,
              originalNumT: record.NumT,
              originalDriverName: record.DriverName.trim(),
            }))
          );
        }
      } catch (error) {
        console.error("[WeightMonitoring] fetch inactive error:", error);
        if (!cancelled) setRecords([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchInactive();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const handleRestore = async (record: WeightCheckRecord) => {
    const confirm = await Swal.fire({
      title: "ยืนยันการนำรายการกลับ",
      text: "คุณต้องการนำรายการนี้กลับใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ใช่, นำกลับ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#018235",
    });
    if (!confirm.isConfirmed) return;

    try {
      const user = getWeightMonitoringUser();
      const response = await fetch(`${SCALE_CHECK.BASE_URL}/scale-check`, {
        method: "PUT",
        headers: {
          Authorization: SCALE_CHECK.TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          RunID: record.runId,
          IsInActive: 0,
          LastUpdateBy: user?.personCode || user?.username || "PMS",
          ActionName: "UPDATE_ACTIVE",
          ChangeDetail: "นำรายการกลับ",
        }),
      });
      if (!response.ok) throw new Error("Failed to restore record");
      setRecords((prev) => prev.filter((r) => r.checkId !== record.checkId));
      Swal.fire({
        title: "สำเร็จ!",
        text: "นำรายการกลับแล้ว",
        icon: "success",
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error("[WeightMonitoring] restore error:", error);
      Swal.fire({
        title: "ผิดพลาด!",
        text: "ไม่สามารถนำรายการกลับได้",
        icon: "error",
        showConfirmButton: true,
      });
    }
  };

  const columns: TableColumnsType<WeightCheckRecord> = [
    { title: "CheckID", dataIndex: "checkId", key: "checkId" },
    { title: "ทะเบียนรถ", dataIndex: "carRegister", key: "carRegister" },
    { title: "พนักงานขับรถ", dataIndex: "driverName", key: "driverName" },
    { title: "วันที่บันทึก", dataIndex: "recordDate", key: "recordDate" },
    {
      title: "การกระทำ",
      key: "action",
      render: (_, record: WeightCheckRecord) => (
        <button
          type="button"
          onClick={() => handleRestore(record)}
          className="rounded-lg bg-green-600 px-3 py-1 text-sm font-medium text-white shadow-theme-xs transition hover:bg-green-700"
        >
          นำกลับ
        </button>
      ),
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-[90%] min-h-[80vh] p-5 lg:p-8">
      <h4 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">
        รายการที่เคยนำออก
      </h4>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        รายการที่ถูกนำออกจากระบบ สามารถนำกลับได้
      </p>
      <Table<WeightCheckRecord>
        tableLayout="auto"
        loading={loading}
        rowKey="checkId"
        columns={columns}
        dataSource={records}
        pagination={{ pageSize: 20, showTotal: (total) => `ทั้งหมด ${total} รายการ` }}
      />
    </Modal>
  );
}
