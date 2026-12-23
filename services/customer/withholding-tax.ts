import type { CustomerWithholdingTaxResponse } from "@/interfaces/customer";
import { BASE_PATH } from "@/lib/env";

export async function getCustomerWithholdingTaxService(
  custId: string,
  company: string,
  signal?: AbortSignal
): Promise<CustomerWithholdingTaxResponse> {
  try {
    const params = new URLSearchParams({ custID: custId, company });
    const response = await fetch(
      `${BASE_PATH}/api/customer-info/withholding-tax/?${params.toString()}`,
      { cache: "no-store", signal }
    );
    const data: CustomerWithholdingTaxResponse = await response.json();

    if (!response.ok) {
      return {
        status: "error",
        results: [],
        error: data.error ?? `Failed to fetch withholding tax: ${response.status}`,
      };
    }

    return data;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      status: "error",
      results: [],
      error: `An error occurred while fetching withholding tax: ${message}`,
    };
  }
}
