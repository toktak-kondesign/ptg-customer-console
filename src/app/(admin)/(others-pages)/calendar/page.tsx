import Calendar from "@/components/calendar/Calendar";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Next.js Calender | TailAdmin - Next.js Dashboard Template",
  description:
    "This is Next.js Calender page for TailAdmin  Tailwind CSS Admin Dashboard Template",
  // other metadata
};
export default function page() {
  return (
    <div>
      <PageBreadCrumb pageTitle="Calendar" pageName={["Calendar"]} paths={["/calendar"]} />
      <Calendar />
    </div>
  );
}
