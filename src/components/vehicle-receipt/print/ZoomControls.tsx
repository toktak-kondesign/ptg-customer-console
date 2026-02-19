type Props = {
  scale: number;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  onPrint: () => void;
};

export function ZoomControls({
  scale,
  zoomIn,
  zoomOut,
  resetZoom,
  onPrint,
}: Props) {
  return (
    <div className="fixed top-20 right-4 z-50 flex gap-2 bg-white p-2 rounded-lg shadow-lg">
      <button
        onClick={zoomOut}
        className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-sm font-medium"
      >
        ซูมออก -
      </button>
      <button
        onClick={resetZoom}
        className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-medium"
      >
        รีเซ็ต {Math.round(scale * 100)}%
      </button>
      <button
        onClick={zoomIn}
        className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-sm font-medium"
      >
        ซูมเข้า +
      </button>

      <button
        onClick={onPrint}
        className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium flex items-center gap-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className='w-5 h-5' style={{ filter: 'invert(1)' }} viewBox="0 0 640 640"><path d="M128 128C128 92.7 156.7 64 192 64L405.5 64C422.5 64 438.8 70.7 450.8 82.7L493.3 125.2C505.3 137.2 512 153.5 512 170.5L512 208L128 208L128 128zM64 320C64 284.7 92.7 256 128 256L512 256C547.3 256 576 284.7 576 320L576 416C576 433.7 561.7 448 544 448L512 448L512 512C512 547.3 483.3 576 448 576L192 576C156.7 576 128 547.3 128 512L128 448L96 448C78.3 448 64 433.7 64 416L64 320zM192 480L192 512L448 512L448 416L192 416L192 480zM520 336C520 322.7 509.3 312 496 312C482.7 312 472 322.7 472 336C472 349.3 482.7 360 496 360C509.3 360 520 349.3 520 336z" /></svg>
        พิมพ์
      </button>
    </div>
  );
}
