import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PalletReportContent from "./PalletReportContent";

export const metadata: Metadata = {
  title: "รายงานพาเลท | PTG Family",
};

export default function PalletReportPage() {
  return (
    <>
      <Header />
      <PalletReportContent />
      <Footer />
    </>
  );
}
