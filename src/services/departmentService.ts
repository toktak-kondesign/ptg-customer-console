/**
 * Fetch master departments list from /b-api/v1/master/departments
 */
export async function fetchMasterDepartments() {
  try {
    const res = await fetch("/b-api/v1/master/departments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        createdDateStart: "",
        createdDateEnd: "",
        modifiedDateStart: "",
        modifiedDateEnd: "",
      }),
    });

    if (!res.ok) {
      console.warn("fetchMasterDepartments non-200 response:", res.status);
      return [];
    }

    const json = await res.json();
    let rawList = [];

    if (json?.results && Array.isArray(json.results.departments)) {
      rawList = json.results.departments;
    } else if (Array.isArray(json?.departments)) {
      rawList = json.departments;
    } else if (Array.isArray(json?.data)) {
      rawList = json.data;
    } else if (Array.isArray(json?.result)) {
      rawList = json.result;
    } else if (Array.isArray(json)) {
      rawList = json;
    }

    return rawList
  } catch (error) {
    console.error("fetchMasterDepartments error:", error);
    return [];
  }
}
