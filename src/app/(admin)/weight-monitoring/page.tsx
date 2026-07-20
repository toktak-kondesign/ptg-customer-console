"use client";

import { useMemo, useState } from "react";
import type { Key } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfigProvider, DatePicker, Table, theme as antdTheme } from "antd";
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
import WeightRecordModal from "./components/WeightRecordModal";

dayjs.extend(buddhistEra);
dayjs.locale("th");

const TABLE_SCROLL_X = 2300;

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const records = useMemo(
    () => getRecordsByMonth(currentMonth.year(), currentMonth.month() + 1),
    [currentMonth],
  );

  const selectedRecords = useMemo(
    () => records.filter((record) => selectedKeys.includes(record.checkId)),
    [records, selectedKeys],
  );

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
    setSelectedKeys([]);
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
    setSelectedKeys([]);
  };

  const handlePickMonth = (value: Dayjs | null) => {
    if (!value) return;
    setCurrentMonth(value);
    setSelectedKeys([]);
  };

  const handleOpenSaveModal = () => {
    if (selectedRecords.length === 0) return;
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSaveModal = () => {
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
      width: 110,
      align: "right",
      render: (value: number) => (
        <span className={value < 0 ? "font-medium text-error-500" : ""}>
          {formatNumThousand(value, 2, true)}
        </span>
      ),
    },
    {
      title: "ปริมาณตัน (NumT)",
      dataIndex: "numT",
      key: "numT",
      width: 110,
      align: "right",
      render: (value: number) => (
        <span className={value < 0 ? "font-medium text-error-500" : ""}>
          {formatNumThousand(value, 2, true)}
        </span>
      ),
    },
    { title: "เลขที่วิ่ง (RunID)", dataIndex: "runId", key: "runId", width: 100, align: "right" },
    { title: "รหัสบัตร (CardID)", dataIndex: "cardId", key: "cardId", width: 130 },
    { title: "รหัสพนักงานขับรถ", dataIndex: "driverId", key: "driverId", width: 110 },
    { title: "พนักงานขับรถ", dataIndex: "driverName", key: "driverName", width: 180 },
    {
      title: "น้ำหนักเข้า (กก.)",
      dataIndex: "weightIn",
      key: "weightIn",
      width: 120,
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
      width: 120,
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
    { title: "จำนวนพิมพ์", dataIndex: "printCount", key: "printCount", width: 100, align: "center" },
  ];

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
      <div>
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
                <button
                  type="button"
                  onClick={handleGoToCurrentMonth}
                  aria-label="กลับไปเดือนปัจจุบัน"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                </button>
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
            <button
              type="button"
              onClick={handleOpenSaveModal}
              disabled={selectedRecords.length === 0}
              className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
            >
              บันทึกตรวจสอบน้ำหนัก
              {selectedRecords.length > 0 ? ` (${selectedRecords.length})` : ""}
            </button>
            <button
              type="button"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-blue-700"
            >
              Excel
            </button>
            <button
              type="button"
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              PDF
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03]">
          <Table<WeightCheckRecord>
            rowKey="checkId"
            columns={columns}
            dataSource={records}
            rowSelection={{
              selectedRowKeys: selectedKeys,
              onChange: (keys) => setSelectedKeys(keys),
              fixed: true,
            }}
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
      </div>
    </ConfigProvider>
  );
}
