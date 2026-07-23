// Shared same-origin transport for the existing Daily Work Record API.
// The implementation forwards to the same /v1/daily-work-record endpoints
// used by the desktop flow; Mobile only adds its server-side session scope.
export { GET, POST } from "@/app/api/mobile/daily-work-record/route";
