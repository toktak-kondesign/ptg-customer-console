"use client";

import { useEffect, useState } from "react";
import { Select } from "antd";
import { Modal } from "@/components/ui/modal";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Button from "@/components/ui/button/Button";
import { formatNumThousand } from "@/utils/numberUtils";
import { formatDateTimeThai } from "@/utils/dateTimeFormatUtils";
import type { WeightCheckRecord, WeightDriver } from "../types";

export interface RecordEdit {
  numT: number;
  driverId: string;
  driverName: string;
}

interface WeightRecordModalProps {
  isOpen: boolean;
  records: WeightCheckRecord[];
  drivers: WeightDriver[];
  onClose: () => void;
  onSave: (edits: Record<string, RecordEdit>) => void;
}

export default function WeightRecordModal({
  isOpen,
  records,
  onClose,
  onSave,
}: WeightRecordModalProps) {
  const [edits, setEdits] = useState<Record<string, RecordEdit>>({});
  const [rawNumT, setRawNumT] = useState<Record<string, string>>({});
  const [fetchedDrivers, setFetchedDrivers] = useState<WeightDriver[]>([]);
  const [driverSearch, setDriverSearch] = useState("");
  const [driversLoading, setDriversLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const initial: Record<string, RecordEdit> = {};
    const initialRaw: Record<string, string> = {};
    records.forEach((record) => {
      const initialNumT = record.WeightSupplier || record.numT;
      initial[record.checkId] = {
        numT: initialNumT,
        driverId: record.empCode || record.driverId,
        driverName: record.driverName,
      };
      initialRaw[record.checkId] = String(initialNumT);
    });
    setEdits(initial);
    setRawNumT(initialRaw);
  }, [isOpen, records]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      const fetchDrivers = async () => {
        setDriversLoading(true);
        try {
          const response = await fetch(
            `/nextapi/active-drivers/?personName=${encodeURIComponent(driverSearch)}&personCode=`
          );
          if (!response.ok) throw new Error("Failed to fetch drivers");
          const json = await response.json() as { data?: Array<{ empCode?: string; emFullname?: string }> };
          const items = json.data ?? [];
          const drivers = items
            .map((item) => ({
              id: String(item.empCode ?? ""),
              name: String(item.emFullname ?? ""),
            }))
            .filter((d) => d.id);
          setFetchedDrivers(drivers);
        } catch (error) {
          console.error("[WeightRecordModal] fetch drivers error:", error);
          setFetchedDrivers([]);
        } finally {
          setDriversLoading(false);
        }
      };
      fetchDrivers();
    }, 300);
    return () => clearTimeout(timer);
  }, [isOpen, driverSearch]);

  const handleNumTChange = (checkId: string, value: string) => {
    const filtered = value.replace(/[^0-9.]/g, "");
    const parts = filtered.split(".");
    const sanitized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : filtered;
    setRawNumT((prev) => ({ ...prev, [checkId]: sanitized }));
    const parsed = sanitized === "" || sanitized === "." ? 0 : parseFloat(sanitized);
    setEdits((prev) => ({
      ...prev,
      [checkId]: { ...prev[checkId], numT: isNaN(parsed) ? 0 : parsed },
    }));
  };

  const handleDriverChange = async (checkId: string, driverId: string) => {
    const driver = fetchedDrivers.find((candidate) => candidate.id === driverId);
    setEdits((prev) => ({
      ...prev,
      [checkId]: {
        ...prev[checkId],
        driverId,
        driverName: driver?.name ?? "",
      },
    }));
    if (!driverId) return;
    try {
      const response = await fetch(`/nextapi/emp/person/${encodeURIComponent(driverId)}`);
      if (!response.ok) return;
      const json = (await response.json()) as {
        results?: { personFullName?: string };
      };
      const personFullName = json.results?.personFullName;
      if (personFullName) {
        setEdits((prev) => ({
          ...prev,
          [checkId]: { ...prev[checkId], driverName: personFullName },
        }));
      }
    } catch (error) {
      console.error("[WeightRecordModal] fetch person error:", error);
    }
  };

  const driverOptions = fetchedDrivers.map((driver) => ({
    value: driver.id,
    label: `${driver.id} | ${driver.name}`,
  }));

  const hasMissingDriver = records.some((record) => {
    const driverId = edits[record.checkId]?.driverId?.trim();
    return !driverId || driverId.toLowerCase() === "vidcard";
  });
  const hasInvalidNumT = records.some((record) => !(edits[record.checkId]?.numT > 0));
  const invalidWeightRecords = records.filter(
    (record) => !(record.weightIn > 0) || !(record.weightOut > 0)
  );
  const hasInvalidWeight = invalidWeightRecords.length > 0;
  const isSaveDisabled = hasMissingDriver || hasInvalidNumT || hasInvalidWeight;

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-[90%] min-h-[80vh] p-5 lg:p-8">
      <h4 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">
        บันทึกตรวจสอบน้ำหนัก
      </h4>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        แก้ไขปริมาณตันและพนักงานขับรถสำหรับ {records.length} รายการที่เลือก
      </p>

      <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
        {records.map((record) => (
          <div key={record.checkId} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 bg-gray-50 shadow-sm dark:bg-gray-800">
            <div className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-500 dark:text-gray-400 sm:grid-cols-4">
              {/* <div>
                <span className="block text-theme-xs text-gray-400">CheckID</span>
                {record.checkId}
              </div> */}
              <div>
                <span className="block text-theme-xs text-orange-400">ทะเบียนรถ</span>
                {record.carRegister}
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">ปริมาณ Q (NumQ)</span>
                {formatNumThousand(record.numQ, 2, true)}
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">จำนวนตัน (เดิม / PTG)</span>
                {formatNumThousand(record.originalNumT ?? record.numT, 2, true)}
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">พนักงานขับรถ (เดิม)</span>
                {record.originalDriverName ?? record.driverName}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>ปริมาณตัน (NumT)</Label>
                <Input
                  type="text"
                  className="!text-2xl"
                  value={rawNumT[record.checkId] ?? String(edits[record.checkId]?.numT ?? record.numT)}
                  onChange={(e) => handleNumTChange(record.checkId, e.target.value)}
                />
              </div>
              <div>
                <Label>พนักงานขับรถ</Label>
                <Select
                  showSearch
                  value={edits[record.checkId]?.driverId || undefined}
                  placeholder="ค้นหาพนักงานขับรถ"
                  className="w-full"
                  size="large"
                  options={driverOptions}
                  filterOption={false}
                  onSearch={(value) => setDriverSearch(value)}
                  onChange={(value) => handleDriverChange(record.checkId, value)}
                  loading={driversLoading}
                  getPopupContainer={() => document.body}
                  classNames={{ popup: { root: "driver-select-dropdown" } }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {hasMissingDriver && (
        <p className="mt-4 text-sm text-error-500">
          กรุณาเลือกพนักงานขับรถจาก dropdown ให้ครบทุกรายการก่อนบันทึก
        </p>
      )}
      {hasInvalidNumT && (
        <p className="mt-4 text-sm text-error-500">
          กรุณาระบุปริมาณตัน (NumT) มากกว่า 0 ให้ครบทุกรายการก่อนบันทึก
        </p>
      )}
      {hasInvalidWeight && (
        <p className="mt-4 text-sm text-error-500">
          ไม่สามารถบันทึกได้ เนื่องจากรายการ {invalidWeightRecords.map((r) => r.carRegister).join(", ")} มีน้ำหนักชั่งเข้า/ชั่งออกเป็น 0
        </p>
      )}

      <div className="mt-4 flex items-center justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <Button variant="outline" onClick={onClose}>
          ยกเลิก
        </Button>
        <Button onClick={() => onSave(edits)} disabled={isSaveDisabled}>
          บันทึก
        </Button>
      </div>
      <style jsx global>{`
        .driver-select-dropdown {
          z-index: 9999999 !important;
        }
      `}</style>
    </Modal>
  );
}
