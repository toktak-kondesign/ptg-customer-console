export default function WeightMonitoringFooter() {
  return (
    <footer className="bg-[#0a0e27] text-white mt-auto">
      <div className="mx-8 px-4 py-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-2 text-sm text-gray-400">
          <div>
            © {new Date().getFullYear()} PTG Energy Public Company Limited. All rights
            reserved.
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-yellow-400 transition-colors">
              นโยบายความเป็นส่วนตัว
            </a>
            <a href="#" className="hover:text-yellow-400 transition-colors">
              เงื่อนไขการใช้งาน
            </a>
            <a href="#" className="hover:text-yellow-400 transition-colors">
              ติดต่อเรา
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
