export interface AgencyItem {
  orgUnitID?: string;
  orgUnitCode?: string;
  orgUnitName?: string;
  orgUnitNameEng?: string;
  orgUnitNameCode?: string;
  remark?: string;
  orgID?: string;
  parentOrgUnit?: string;
  parentOrgUnit1?: string;
  orgUnitTypeID?: string;
  orgUnitTypeID1?: string;
  isDeleted?: string;
  isInactive?: string;
  createdBy?: string;
  createdDate?: string;
  modifiedBy?: string | null;
  modifiedDate?: string | null;
  headerCode?: string;
  isDaily?: number;
  isRepair?: number;
  [key: string]: any;
}

export interface AgencyOption {
  value: string;
  label: string;
  code: string;
  name: string;
  raw: AgencyItem;
}

/**
 * Fetch agencies / sections from /b-api/v1/master/agency
 * Optionally filter by departmentCode (parentOrgUnit1) or agencyId (orgUnitCode)
 */
export async function fetchAgencies(params?: {
  departmentCode?: string;
  agencyId?: string;
}): Promise<AgencyItem[]> {
  try {
    const res = await fetch("/b-api/v1/master/agency", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        departmentCode: params?.departmentCode || "",
        agencyId: params?.agencyId || "",
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn("fetchAgencies non-200 response:", res.status);
      return [];
    }

    const json = await res.json();
    let agencyList: AgencyItem[] = [];

    if (Array.isArray(json?.data)) {
      agencyList = json.data;
    } else if (Array.isArray(json?.results?.sections)) {
      agencyList = json.results.sections;
    } else if (Array.isArray(json?.sections)) {
      agencyList = json.sections;
    } else if (Array.isArray(json)) {
      agencyList = json;
    }

    // Filter out deleted if flag is present
    const activeAgencies = agencyList.filter((item) => item.isDeleted !== "Y");
    return activeAgencies.length > 0 ? activeAgencies : agencyList;
  } catch (error) {
    console.error("fetchAgencies error:", error);
    return [];
  }
}

/**
 * Fetch agencies and format as options for Ant Design Select
 */
export async function fetchAgencyOptions(
  departmentCode?: string
): Promise<AgencyOption[]> {
  const items = await fetchAgencies({ departmentCode });
  return items.map((item) => {
    const code = item.orgUnitCode || "";
    const name = item.orgUnitName || "";
    const label = code && name ? `${code} | ${name}` : code || name || "-";
    return {
      value: code || item.orgUnitID || "",
      label,
      code,
      name,
      raw: item,
    };
  });
}
