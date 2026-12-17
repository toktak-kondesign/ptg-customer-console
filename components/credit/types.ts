export type MyCreditCardVariant = "credit" | "cash";

export interface CreditDetail {
  label: string;
  amount: number;
}

export interface MyCreditCardProps {
  customerCode: string;
  customerName?: string;
  creditType: string;
  creditLevel: string;
  availableBalance: number;
  creditDetails: CreditDetail[];
  qrCodeUrl?: string;
  heroImageUrl?: string;
  logoUrl?: string;
  updatedAt: string;
  currency?: string;
  variant?: MyCreditCardVariant;
  onTransactionClick?: () => void;
  onOrderDetailClick?: () => void;
  onQrClick?: () => void;
}
