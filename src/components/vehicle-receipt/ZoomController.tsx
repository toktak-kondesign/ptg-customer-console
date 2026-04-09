import { ZoomProps } from '@/types/vehicle-receipt';
export default function ZoomController({
  scale,
  onZoomIn,
  onZoomOut,
  onReset,
  onSave,
  onSaveDraft,
  updateCustomerInfo = false,
  onUpdateCustomer,
  isUpdatingCustomer,
  isLoading,
}: ZoomProps) {
  return (
    <>
      <div className="fixed top-20 right-4 z-50 flex gap-2 bg-white p-2 rounded-lg shadow-lg">
        <button
          onClick={onSaveDraft}
          className="px-3 py-2 bg-gray-200 mr-2 hover:bg-green-700 rounded-md text-sm font-medium flex items-center gap-2 whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
            <path d="M160 144C151.2 144 144 151.2 144 160L144 480C144 488.8 151.2 496 160 496L480 496C488.8 496 496 488.8 496 480L496 237.3C496 233.1 494.3 229 491.3 226L416 150.6L416 240C416 257.7 401.7 272 384 272L224 272C206.3 272 192 257.7 192 240L192 144L160 144zM240 144L240 224L368 224L368 144L240 144zM96 160C96 124.7 124.7 96 160 96L402.7 96C419.7 96 436 102.7 448 114.7L525.3 192C537.3 204 544 220.3 544 237.3L544 480C544 515.3 515.3 544 480 544L160 544C124.7 544 96 515.3 96 480L96 160zM256 384C256 348.7 284.7 320 320 320C355.3 320 384 348.7 384 384C384 419.3 355.3 448 320 448C284.7 448 256 419.3 256 384z" />
          </svg>
          บันทึกร่าง
        </button>

        <button
          onClick={onSave}
          className="px-3 py-2 bg-green-600 mr-[100px] hover:bg-green-700 text-white rounded-md text-sm font-medium flex items-center gap-2 whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
            <path d="M160 144C151.2 144 144 151.2 144 160L144 480C144 488.8 151.2 496 160 496L480 496C488.8 496 496 488.8 496 480L496 237.3C496 233.1 494.3 229 491.3 226L416 150.6L416 240C416 257.7 401.7 272 384 272L224 272C206.3 272 192 257.7 192 240L192 144L160 144zM240 144L240 224L368 224L368 144L240 144zM96 160C96 124.7 124.7 96 160 96L402.7 96C419.7 96 436 102.7 448 114.7L525.3 192C537.3 204 544 220.3 544 237.3L544 480C544 515.3 515.3 544 480 544L160 544C124.7 544 96 515.3 96 480L96 160zM256 384C256 348.7 284.7 320 320 320C355.3 320 384 348.7 384 384C384 419.3 355.3 448 320 448C284.7 448 256 419.3 256 384z" />
          </svg>
          บันทึก
        </button>
        {updateCustomerInfo && (
          <>
            <button
              onClick={onUpdateCustomer}
              disabled={isUpdatingCustomer}
              className={`px-3 py-2 mr-[100px] rounded-md text-sm font-medium
      ${isUpdatingCustomer ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700 text-white'}
    `}
            >
              {isUpdatingCustomer ? 'กำลังอัพเดท...ข้ออมูลลูกค้า' : 'อัพเดทข้อมูลลูกค้า'}
            </button>
          </>
        )}
        <button
          onClick={onZoomOut}
          className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-sm font-medium"
        >
          ซูมออก -
        </button>
        <button
          onClick={onReset}
          className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-medium"
        >
          รีเซ็ต {Math.round(scale * 100)}%
        </button>
        <button
          onClick={onZoomIn}
          className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-sm font-medium"
        >
          ซูมเข้า +
        </button>

        {/* <button
                    onClick={handlePrint}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className='w-5 h-5' style={{ filter: 'invert(1)' }} viewBox="0 0 640 640"><path d="M128 128C128 92.7 156.7 64 192 64L405.5 64C422.5 64 438.8 70.7 450.8 82.7L493.3 125.2C505.3 137.2 512 153.5 512 170.5L512 208L128 208L128 128zM64 320C64 284.7 92.7 256 128 256L512 256C547.3 256 576 284.7 576 320L576 416C576 433.7 561.7 448 544 448L512 448L512 512C512 547.3 483.3 576 448 576L192 576C156.7 576 128 547.3 128 512L128 448L96 448C78.3 448 64 433.7 64 416L64 320zM192 480L192 512L448 512L448 416L192 416L192 480zM520 336C520 322.7 509.3 312 496 312C482.7 312 472 322.7 472 336C472 349.3 482.7 360 496 360C509.3 360 520 349.3 520 336z" /></svg>
                    พิมพ์
                </button> */}
      </div>
    </>
  );
}
