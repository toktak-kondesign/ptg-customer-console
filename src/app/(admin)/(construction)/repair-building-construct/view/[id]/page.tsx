"use client";
import * as React from "react";
import { useParams } from "next/navigation";
import BuildingRepairViewContent from "@/components/construction/BuildingRepairViewContent";

export default function BuildingNConstructionViewPage() {
  const params = useParams();
  const id = (params?.id ?? "") as string;

  return (
    <BuildingRepairViewContent
      projectServiceReqId={id}
      backPath="/repair-building-construct"
      breadcrumbBase={[
        "งานซ่อมอาคารและก่อสร้าง",
        "เปิดงานซ่อม / Project",
        "เพิ่มรายการแจ้งซ่อม",
      ]}
      pageTitle="เปิดงานซ่อม / Project"
    />
  );
}
