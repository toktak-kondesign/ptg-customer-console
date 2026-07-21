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
  drivers,
  onClose,
  onSave,
}: WeightRecordModalProps) {
  const [edits, setEdits] = useState<Record<string, RecordEdit>>({});

  useEffect(() => {
    if (!isOpen) return;
    const initial: Record<string, RecordEdit> = {};
    records.forEach((record) => {
      initial[record.checkId] = {
        numT: record.numT,
        driverId: record.driverId,
        driverName: record.driverName,
      };
    });
    setEdits(initial);
  }, [isOpen, records]);

  const handleNumTChange = (checkId: string, value: string) => {
    const parsed = parseFloat(value);
    setEdits((prev) => ({
      ...prev,
      [checkId]: { ...prev[checkId], numT: isNaN(parsed) ? 0 : parsed },
    }));
  };

  const handleDriverChange = (checkId: string, driverId: string) => {
    const driver = drivers.find((candidate) => candidate.id === driverId);
    setEdits((prev) => ({
      ...prev,
      [checkId]: {
        ...prev[checkId],
        driverId,
        driverName: driver?.name ?? "",
      },
    }));
  };

  const driverOptions = drivers.map((driver) => ({
    value: driver.id,
    label: driver.name,
  }));

  const hasMissingDriver = records.some((record) => !edits[record.checkId]?.driverId);

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-[90%] p-5 lg:p-8">
      <h4 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">
        บันทึกตรวจสอบน้ำหนัก
      </h4>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        แก้ไขปริมาณตันและพนักงานขับรถสำหรับ {records.length} รายการที่เลือก
      </p>

      <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
        {records.map((record) => (
          <div key={record.checkId} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-500 dark:text-gray-400 sm:grid-cols-4">
              <div>
                <span className="block text-theme-xs text-gray-400">CheckID</span>
                {record.checkId}
              </div>
              <div>
                <span className="block text-theme-xs text-orange-400">ทะเบียนรถ</span>
                {record.carRegister}
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">น้ำหนักเข้า / ออก</span>
                {formatNumThousand(record.weightIn, 0)} / {formatNumThousand(record.weightOut, 0)} กก.
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">เวลาเข้า</span>
                {formatDateTimeThai(record.dateIn)}
              </div>
              <div className="sm:col-span-2">
                <span className="block text-theme-xs text-gray-400">หมายเหตุ</span>
                {record.remark || "-"}
              </div>
              <div className="sm:col-span-2">
                <span className="block text-theme-xs text-gray-400">ปริมาณ Q (NumQ)</span>
                {formatNumThousand(record.numQ, 2, true)}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>ปริมาณตัน (NumT)</Label>
                <Input
                  type="number"
                  className="!text-2xl"
                  step={0.01}
                  value={edits[record.checkId]?.numT ?? record.numT}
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
                  filterOption={(input, option) =>
                    (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                  }
                  onChange={(value) => handleDriverChange(record.checkId, value)}
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {hasMissingDriver && (
        <p className="mt-4 text-sm text-error-500">
          กรุณาเลือกพนักงานขับรถให้ครบทุกรายการก่อนบันทึก
        </p>
      )}

      <div className="mt-4 flex items-center justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <Button variant="outline" onClick={onClose}>
          ยกเลิก
        </Button>
        <Button onClick={() => onSave(edits)} disabled={hasMissingDriver}>
          บันทึก
        </Button>
      </div>
    </Modal>
  );
}
