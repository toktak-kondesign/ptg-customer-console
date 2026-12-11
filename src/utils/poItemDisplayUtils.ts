// Display helpers for PO request line items.
// Reason labels mirror getPurchaseReasonTypeLabel in ptg-po/utils/central-function.ts.

const PURCHASE_REASON_LABELS: Readonly<Record<number, string>> = {
  1: "ซื้อมาเพื่อขาย",
  2: "ซื้อมาเพื่อผลิต",
  3: "ซื้อมาเพื่อซ่อม",
  4: "สินค้าสิ้นเปลือง",
  5: "ซื้อตามนโยบายบริหาร",
};

const STOCK_TAG_REASONS: ReadonlySet<number> = new Set([1, 3]);

const STOCK_PO_TYPE = "PUR-STK";

export interface PoStockTag {
  isStock: boolean;
  label: string;
}

/** Parses a reason code that may arrive as a number or a numeric string. */
export function parsePurchaseReason(value: unknown): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  if (typeof value === "string" && /^\s*-?\d+\s*$/.test(value)) return Number.parseInt(value, 10);
  return null;
}

export function getPurchaseReasonLabel(reason: number | null): string {
  return reason !== null ? PURCHASE_REASON_LABELS[reason] ?? "-" : "-";
}

/** Returns the stock / non-stock tag for reasons 1 and 3, or null when it should be hidden. */
export function getPoStockTag(reason: number | null, poType: string | null | undefined): PoStockTag | null {
  const normalizedPoType = poType?.trim();
  if (reason === null || !STOCK_TAG_REASONS.has(reason) || !normalizedPoType) return null;

  const isStock = normalizedPoType === STOCK_PO_TYPE;
  return { isStock, label: isStock ? "สต๊อก" : "ไม่สต๊อก" };
}

export function formatPoItemClass(classID: string | null | undefined, className: string | null | undefined): string {
  const parts = [classID?.trim(), className?.trim()].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" | ") : "-";
}
