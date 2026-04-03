/** ใช้ร่วมกับ html2canvas + jsPDF — แทนที่ oklch/oklab (และฟังก์ชันสีรุ่นใหม่ที่ parser ไม่รองรับ) */

const SKIP_MIRROR_PROPS = new Set([
  "-webkit-line-clamp",
  "line-clamp",
  "-webkit-box-orient",
]);

/** ค่าที่ html2canvas มัก parse ไม่ได้ — ต้องแปลงเป็น rgb ก่อน */
function cssValueNeedsColorFallback(val: string): boolean {
  const v = val.toLowerCase();
  if (v.includes("oklch(") || v.includes("oklab(")) return true;
  if (/color\s*\(\s*display-p3/i.test(val)) return true;
  return false;
}

function isResolvableColorProperty(prop: string): boolean {
  if (prop === "color" || prop === "background-color") return true;
  if (prop.endsWith("-color")) return true;
  if (/^border(-\w+)?-color$/.test(prop)) return true;
  return false;
}

/**
 * ให้เบราว์เซอร์ resolve oklch/oklab → rgb/rgba บน DOM ชั่วคราว — เก็บสีพื้นหลังตาราง (ฟ้า/ชมพู) ไม่กลายเป็นขาว
 */
function resolveModernColorForCanvas(prop: string, val: string): string | null {
  if (typeof document === "undefined") return null;
  if (!cssValueNeedsColorFallback(val) || !isResolvableColorProperty(prop)) return null;
  try {
    const probe = document.createElement("div");
    probe.style.position = "absolute";
    probe.style.left = "-9999px";
    probe.style.top = "0";
    probe.style.setProperty(prop, val);
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).getPropertyValue(prop).trim();
    document.body.removeChild(probe);
    if (resolved && !cssValueNeedsColorFallback(resolved)) {
      return resolved;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * html2canvas ไม่รองรับสี oklch()/oklab() ใน string — คัดลอก computed style เป็น inline แล้วแปลงสีเป็น rgb
 */
export function mirrorComputedStylesForHtml2Canvas(
  original: HTMLElement,
  cloned: HTMLElement
): void {
  const walk = (o: Element, c: Element) => {
    if (!(o instanceof HTMLElement) || !(c instanceof HTMLElement)) return;
    const s = window.getComputedStyle(o);
    for (let i = 0; i < s.length; i++) {
      const prop = s.item(i);
      if (!prop || SKIP_MIRROR_PROPS.has(prop)) continue;
      let val = s.getPropertyValue(prop);
      const pri = s.getPropertyPriority(prop);
      if (cssValueNeedsColorFallback(val)) {
        const resolved = resolveModernColorForCanvas(prop, val);
        if (resolved) {
          val = resolved;
        } else if (prop === "color") {
          val = "#111827";
        } else if (prop === "background-color") {
          val = "#ffffff";
        } else if (prop.endsWith("-color") || /^border(-\w+)?-color$/.test(prop)) {
          val = "#d1d5db";
        } else if (
          prop === "background-image" ||
          prop.includes("shadow") ||
          prop.includes("filter")
        ) {
          val = "none";
        } else {
          val = "inherit";
        }
      }
      c.style.setProperty(prop, val, pri);
    }
    c.style.setProperty("print-color-adjust", "exact");
    c.style.setProperty("-webkit-print-color-adjust", "exact");
    c.removeAttribute("class");

    const oc = o.children;
    const cc = c.children;
    for (let j = 0; j < Math.min(oc.length, cc.length); j++) {
      walk(oc[j], cc[j]);
    }
  };
  walk(original, cloned);
}

/**
 * ย่อภาพแบบ contain ให้ทั้งความกว้างและความสูงไม่เกินกล่อง (หน่วยเดียวกับ maxW/maxH)
 */
export function computeContainedImageDimensions(
  canvasWidth: number,
  canvasHeight: number,
  maxW: number,
  maxH: number
): { w: number; h: number } {
  const cw = canvasWidth;
  const ch = canvasHeight;
  if (cw / ch > maxW / maxH) {
    return { w: maxW, h: (ch * maxW) / cw };
  }
  return { w: (cw * maxH) / ch, h: maxH };
}
