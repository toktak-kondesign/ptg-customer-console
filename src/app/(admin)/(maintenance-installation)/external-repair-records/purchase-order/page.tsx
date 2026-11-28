"use client";

import React, { Suspense } from "react";
import PurchaseOrderView from "./PurchaseOrderView";

export default function ExternalRepairPurchaseOrderRootPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            กำลังโหลดข้อมูลใบจัดซื้อ (PO)...
          </div>
        </div>
      }
    >
      <PurchaseOrderView />
    </Suspense>
  );
}
