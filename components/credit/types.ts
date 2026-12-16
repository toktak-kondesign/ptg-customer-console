export interface CreditDetail {
  label: string;
  amount: number;
}

export interface MyCreditCardProps {
  customerCode: string;
  creditType: string;
  creditLevel: string;
  availableBalance: number;
  creditDetails: CreditDetail[];
  qrCodeUrl?: string;
  heroImageUrl?: string;
  logoUrl?: string;
  updatedAt: string;
  currency?: string;
  onTransactionClick?: () => void;
}
