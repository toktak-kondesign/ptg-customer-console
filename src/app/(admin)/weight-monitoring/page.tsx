"use client";

import { useEffect, useMemo, useState } from "react";
import type { Key } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfigProvider, DatePicker, Popover, Table, theme as antdTheme } from "antd";
import type { TableColumnsType } from "antd";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import Swal from "sweetalert2";
import { useTheme } from "@/context/ThemeContext";
import Badge from "@/components/ui/badge/Badge";
import { formatNumThousand } from "@/utils/numberUtils";
import { formatDateTimeThai } from "@/utils/dateTimeFormatUtils";
import { getRecordsByMonth, MOCK_DRIVERS } from "./mockData";
import type { WeightCheckRecord } from "./types";
import WeightRecordModal, { RecordEdit } from "./components/WeightRecordModal";
import { checkWeightMonitoringSession } from "@/services/weightMonitoringAuth";

dayjs.extend(buddhistEra);
dayjs.locale("th");

const TABLE_SCROLL_X = 2600;

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(currentMonth.year());
  const [recordEdits, setRecordEdits] = useState<Record<string, RecordEdit>>({});

  useEffect(() => {
    checkWeightMonitoringSession();
    const interval = setInterval(() => checkWeightMonitoringSession(), 60000);
    return () => clearInterval(interval);
  }, []);

  const records = useMemo(() => {
    const baseRecords = getRecordsByMonth(currentMonth.year(), currentMonth.month() + 1);
    return baseRecords.map((record) => {
      const edit = recordEdits[record.checkId];
      if (!edit) return record;
      return {
        ...record,
        numT: edit.numT,
        driverId: edit.driverId,
        driverName: edit.driverName,
      };
    });
  }, [currentMonth, recordEdits]);

  const selectedRecords = useMemo(
    () => records.filter((record) => selectedKeys.includes(record.checkId)),
    [records, selectedKeys],
  );

  const isCurrentMonth = useMemo(
    () => currentMonth.isSame(dayjs(), "month"),
    [currentMonth],
  );

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
    setSelectedKeys([]);
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
    setSelectedKeys([]);
    setPickerYear(dayjs().year());
    setIsMonthPickerOpen(false);
  };

  const handlePickMonth = (value: Dayjs | null) => {
    if (!value) return;
    setCurrentMonth(value);
    setSelectedKeys([]);
  };

  const handleMonthPickerOpenChange = (open: boolean) => {
    if (open) setPickerYear(currentMonth.year());
    setIsMonthPickerOpen(open);
  };

  const handleSelectMonth = (monthIndex: number) => {
    setCurrentMonth(dayjs().year(pickerYear).month(monthIndex).date(1));
    setSelectedKeys([]);
    setIsMonthPickerOpen(false);
  };

  const handleOpenSaveModal = () => {
    if (selectedRecords.length === 0) return;
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSaveModal = (edits: Record<string, RecordEdit>) => {
    setRecordEdits((prev) => {
      const next = { ...prev };
      Object.entries(edits).forEach(([checkId, edit]) => {
        next[checkId] = { ...edit };
      });
      return next;
    });
    setIsModalOpen(false);
    setSelectedKeys([]);
    Swal.fire({
      title: "สำเร็จ!",
      text: "บันทึกตรวจสอบน้ำหนักเรียบร้อยแล้ว",
      icon: "success",
      showConfirmButton: false,
      timer: 1500,
      timerProgressBar: true,
    });
  };

  const columns: TableColumnsType<WeightCheckRecord> = [
    { title: "เลขที่ตรวจสอบ (CheckID)", dataIndex: "checkId", key: "checkId", width: 150, fixed: "left" },
    { title: "ทะเบียนรถ", dataIndex: "carRegister", key: "carRegister", width: 120, fixed: "left" },
    {
      title: "ปริมาณ Q (NumQ)",
      dataIndex: "numQ",
      key: "numQ",
      width: 140,
      align: "right",
      render: (value: number, record: WeightCheckRecord) => {
        const originalNumQ = record.originalNumQ ?? value;
        const hasChanged = originalNumQ !== value;
        if (!hasChanged) {
          return (
            <span className={value < 0 ? "font-medium text-error-500" : ""}>
              {formatNumThousand(value, 2, true)}
            </span>
          );
        }
        return (
          <div className="whitespace-nowrap text-right">
            <span className="text-gray-400 line-through">
              {formatNumThousand(originalNumQ, 2, true)}
            </span>
            <span className="mx-1 text-gray-300">|</span>
            <span className={value < 0 ? "font-medium text-error-500" : "font-medium text-gray-900 dark:text-white"}>
              {formatNumThousand(value, 2, true)}
            </span>
          </div>
        );
      },
    },
    {
      title: "ปริมาณตัน (NumT)",
      dataIndex: "numT",
      key: "numT",
      width: 140,
      align: "right",
      render: (value: number, record: WeightCheckRecord) => {
        const originalNumT = record.originalNumT ?? value;
        const hasChanged = originalNumT !== value;
        if (!hasChanged) {
          return (
            <span className={value < 0 ? "font-medium text-error-500" : ""}>
              {formatNumThousand(value, 2, true)}
            </span>
          );
        }
        return (
          <div className="whitespace-nowrap text-right">
            <span className="text-gray-400 line-through">
              {formatNumThousand(originalNumT, 2, true)}
            </span>
            <span className="mx-1 text-gray-300">|</span>
            <span className={value < 0 ? "font-medium text-error-500" : "font-medium text-gray-900 dark:text-white"}>
              {formatNumThousand(value, 2, true)}
            </span>
          </div>
        );
      },
    },
    { title: "เลขที่วิ่ง (RunID)", dataIndex: "runId", key: "runId", width: 100, align: "right" },
    { title: "รหัสบัตร (CardID)", dataIndex: "cardId", key: "cardId", width: 130 },
    { title: "รหัสพนักงานขับรถ", dataIndex: "driverId", key: "driverId", width: 110 },
    {
      title: "พนักงานขับรถ",
      dataIndex: "driverName",
      key: "driverName",
      width: 240,
      render: (value: string, record: WeightCheckRecord) => {
        const originalDriverName = record.originalDriverName ?? value;
        const hasChanged = originalDriverName !== value;
        if (!hasChanged) return value;
        return (
          <div className="whitespace-nowrap">
            <span className="text-gray-400 line-through">{originalDriverName}</span>
            <span className="mx-1 text-gray-300">|</span>
            <span className="font-medium text-gray-900 dark:text-white">{value}</span>
          </div>
        );
      },
    },
    {
      title: "น้ำหนักเข้า (กก.)",
      dataIndex: "weightIn",
      key: "weightIn",
      width: 130,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "เวลาเข้า",
      dataIndex: "dateIn",
      key: "dateIn",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "ช่องเข้า", dataIndex: "gateIn", key: "gateIn", width: 90, align: "center" },
    {
      title: "น้ำหนักออก (กก.)",
      dataIndex: "weightOut",
      key: "weightOut",
      width: 135,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "เวลาออก",
      dataIndex: "dateOut",
      key: "dateOut",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "ช่องออก", dataIndex: "gateOut", key: "gateOut", width: 90, align: "center" },
    {
      title: "วันที่บันทึก",
      dataIndex: "recordDate",
      key: "recordDate",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "หมายเหตุ", dataIndex: "remark", key: "remark", width: 180 },
    {
      title: "สถานะ",
      dataIndex: "isInActive",
      key: "isInActive",
      width: 100,
      align: "center",
      render: (value: number) =>
        value === 1 ? (
          <Badge size="sm" color="error">ยกเลิก</Badge>
        ) : (
          <Badge size="sm" color="success">ปกติ</Badge>
        ),
    },
    { title: "จำนวนพิมพ์", dataIndex: "printCount", key: "printCount", width: 100, align: "center", className:"forceLastThBg"},
  ];

  const monthPickerContent = (
    <div className="w-64 p-3">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="ปีก่อนหน้า"
          onClick={() => setPickerYear((y) => y - 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:text-gray-400 dark:hover:bg-white/5"
        >
          ‹
        </button>
        <span className="text-sm font-semibold text-gray-800 dark:text-white/90">
          {pickerYear + 543}
        </span>
        <button
          type="button"
          aria-label="ปีถัดไป"
          onClick={() => setPickerYear((y) => y + 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:text-gray-400 dark:hover:bg-white/5"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {THAI_MONTHS_SHORT.map((month, index) => {
          const isSelected =
            index === currentMonth.month() && pickerYear === currentMonth.year();
          return (
            <button
              key={month}
              type="button"
              onClick={() => handleSelectMonth(index)}
              className={[
                "rounded-md px-1 py-2 text-sm font-medium transition",
                isSelected
                  ? "bg-brand-500 text-white"
                  : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5",
              ].join(" ")}
            >
              {month}
            </button>
          );
        })}
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2 dark:border-gray-700">
        <button
          type="button"
          onClick={handleGoToCurrentMonth}
          className="w-full rounded-md py-1.5 text-sm font-medium text-brand-500 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
        >
          เดือนปัจจุบัน
        </button>
      </div>
    </div>
  );

  return (
    <ConfigProvider
      theme={{
        algorithm:
          appTheme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#465fff",
          borderRadius: 8,
          fontFamily: "inherit",
        },
      }}
    >
      <div className="weight-monitoring-page container mx-auto px-4 py-6">
        <nav className="mb-4 text-sm">
          <Link
            href="/"
            className="text-gray-500 transition-colors hover:text-brand-500 dark:text-gray-400"
          >
            หน้าพนักงาน
          </Link>
          <span className="mx-1.5 text-gray-300 dark:text-gray-600">|</span>
          <span className="text-gray-700 dark:text-gray-300">
            รายการบันทึกตรวจสอบประจำเดือน
          </span>
        </nav>

        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Image
              src="/icons/triangleIcon.svg"
              alt=""
              width={40}
              height={40}
              className="mt-1 shrink-0"
            />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                รายการบันทึกการตรวจสอบประจำเดือน
              </p>
              <DatePicker
                picker="month"
                value={currentMonth}
                onChange={handlePickMonth}
                allowClear={false}
                variant="borderless"
                suffixIcon={null}
                inputReadOnly
                format={(value) => `${value.format("MMMM")} ${value.year() + 543}`}
                className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-title-sm [&_input]:!font-bold [&_input]:!text-brand-500"
              />
              <div className="mt-2 inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ‹
                </button>
                <Popover
                  content={monthPickerContent}
                  trigger="click"
                  open={isMonthPickerOpen}
                  onOpenChange={handleMonthPickerOpenChange}
                  placement="bottom"
                >
                  <button
                    type="button"
                    aria-label="เลือกเดือน"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                  >
                    <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                  </button>
                </Popover>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {isCurrentMonth && (
              <button
                type="button"
                onClick={handleOpenSaveModal}
                disabled={selectedRecords.length === 0}
                className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              >
                บันทึกตรวจสอบน้ำหนัก
                {selectedRecords.length > 0 ? ` (${selectedRecords.length})` : ""}
              </button>
            )}
            <button
              type="button"
              className="flex gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-theme-xs transition hover:bg-blue-700"
            >
              <img src="/icons/excel-file.png" alt="Excel" className="h-6 w-6" />
              Excel
            </button>
            <button
              type="button"
              className="flex gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              <img src="/icons/pdf.png" alt="PDF" className="h-6 w-6" />
              PDF
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] notFixedColumn">
          <Table<WeightCheckRecord>
            rowKey="checkId"
            columns={columns}
            dataSource={records}
            rowSelection={
              isCurrentMonth
                ? {
                    selectedRowKeys: selectedKeys,
                    onChange: (keys) => setSelectedKeys(keys),
                    fixed: true,
                  }
                : undefined
            }
            scroll={{ x: TABLE_SCROLL_X }}
            pagination={{ pageSize: 10, showTotal: (total) => `ทั้งหมด ${total} รายการ` }}
            locale={{
              emptyText: `ไม่มีรายการตรวจสอบน้ำหนักในเดือน ${currentMonth.format("MMMM")} ${currentMonth.year() + 543}`,
            }}
          />
        </div>

        <WeightRecordModal
          isOpen={isModalOpen}
          records={selectedRecords}
          drivers={MOCK_DRIVERS}
          onClose={handleCloseModal}
          onSave={handleSaveModal}
        />
        <style jsx global>{`
          .weight-monitoring-page .ant-checkbox-inner {
            width: 20px !important;
            height: 20px !important;
            border-width: 2px !important;
            border-color: #9ca3af !important;
          }
          .dark .weight-monitoring-page .ant-checkbox-inner {
            border-color: #6b7280 !important;
          }
          .weight-monitoring-page .ant-checkbox-checked .ant-checkbox-inner {
            background-color: #465fff !important;
            border-color: #465fff !important;
          }
          .weight-monitoring-page .ant-checkbox-inner::after {
            left: 24% !important;
            top: 50% !important;
            width: 6px !important;
            height: 10px !important;
          }
        `}</style>
      </div>
    </ConfigProvider>
  );
}
