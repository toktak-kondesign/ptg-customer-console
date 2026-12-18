import { Suspense } from "react";
import Header from "@/components/Header";
import HeroSlider from "@/components/HeroSlider";
import CustomerService from "@/components/CustomerService";
import StatusDelivery from "@/components/StatusDelivery";
import Reward from "@/components/Reward";
import BannerFooter from "@/components/BannerFooter";
import Footer from "@/components/Footer";
import AuthHandler from "@/components/AuthHandler";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function Home() {
  return (
    <>
      <Suspense fallback={<LoadingSpinner label="กำลังตรวจสอบสิทธิ์ผู้ใช้งาน" />}>
        <AuthHandler />
      </Suspense>
      <Header />
      <main className="flex-1">
        <HeroSlider />
        <CustomerService />
        <StatusDelivery />
        <Reward />
        <BannerFooter />
      </main>
      <Footer />
    </>
  );
}
