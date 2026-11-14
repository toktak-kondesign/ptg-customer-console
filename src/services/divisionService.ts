export interface DivisionItem {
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

export interface DivisionApiResponse {
  status?: string;
  results?: {
    count?: number;
    divisions?: DivisionItem[];
  };
  divisions?: DivisionItem[];
  data?: DivisionItem[];
  [key: string]: any;
}

/**
 * Fetch all divisions from /b-api/v1/master/divisions
 */
export async function getAllDivisions(body?: {
  createdDateStart?: string;
  createdDateEnd?: string;
  modifiedDateStart?: string;
  modifiedDateEnd?: string;
}): Promise<{
  divisions: DivisionItem[];
  count: number;
  raw: any;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds timeout

  try {
    const res = await fetch("/b-api/v1/master/divisions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        createdDateStart: body?.createdDateStart || "",
        createdDateEnd: body?.createdDateEnd || "",
        modifiedDateStart: body?.modifiedDateStart || "",
        modifiedDateEnd: body?.modifiedDateEnd || "",
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn("getAllDivisions non-200 response:", res.status);
      return { divisions: [], count: 0, raw: null };
    }

    const data: DivisionApiResponse = await res.json();
    let divisionList: DivisionItem[] = [];

    if (data?.results && Array.isArray(data.results.divisions)) {
      divisionList = data.results.divisions;
    } else if (Array.isArray(data?.divisions)) {
      divisionList = data.divisions;
    } else if (Array.isArray(data?.data)) {
      divisionList = data.data;
    } else if (Array.isArray(data)) {
      divisionList = data;
    }

    // Filter active items (isDeleted !== 'Y')
    const activeDivisions = divisionList.filter((d) => d.isDeleted !== "Y");
    const finalDivisions = activeDivisions.length > 0 ? activeDivisions : divisionList;

    return {
      divisions: finalDivisions,
      count: finalDivisions.length,
      raw: data,
    };
  } catch (error) {
    clearTimeout(timeoutId);
    console.error("getAllDivisions error:", error);
    return { divisions: [], count: 0, raw: null };
  }
}
