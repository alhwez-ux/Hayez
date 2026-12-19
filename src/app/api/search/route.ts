import { loadStayCatalog, readServerEnv } from "@/lib/live-stays";
import { DEFAULT_CHECK_IN, DEFAULT_CHECK_OUT } from "@/lib/search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function childAgesFrom(raw: string | null): number[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((age) => Number(age.trim()))
    .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
    .slice(0, 10)
    .sort((left, right) => left - right);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const guests = Number(params.get("guests") ?? 2);
  const adults = Number(params.get("adults") ?? guests);
  const serpApiKeyPresent = readServerEnv("SERPAPI_KEY").length > 0;
  const anyLiveKey =
    serpApiKeyPresent ||
    readServerEnv("RAPIDAPI_KEY").length > 0 ||
    (readServerEnv("AMADEUS_CLIENT_ID").length > 0 && readServerEnv("AMADEUS_CLIENT_SECRET").length > 0);
  const catalog = await loadStayCatalog({
    destination: params.get("city") ?? params.get("destination") ?? "",
    checkIn: params.get("checkIn") ?? DEFAULT_CHECK_IN,
    checkOut: params.get("checkOut") ?? DEFAULT_CHECK_OUT,
    guests: Number.isFinite(guests) && guests > 0 ? guests : 2,
    adults: Number.isFinite(adults) && adults > 0 ? adults : 2,
    childAges: childAgesFrom(params.get("childAges") ?? params.get("children")),
    currency: params.get("currency") ?? "SAR",
  });
  const response = {
    ...catalog,
    serpApiEnabled: serpApiKeyPresent,
    liveStatus: catalog.liveStatus === "disabled" && anyLiveKey ? "unavailable" : catalog.liveStatus,
    liveError:
      catalog.liveStatus === "disabled" && anyLiveKey
        ? catalog.liveError || "A live key is visible for this request, but the provider returned no result."
        : catalog.liveError,
  };

  return Response.json(response, {
    headers: {
      "Cache-Control": response.liveStatus === "live" ? "public, s-maxage=480, stale-while-revalidate=30" : "no-store",
    },
  });
}
