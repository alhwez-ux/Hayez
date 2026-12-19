import { searchStays } from "@/lib/adapters";
import { buildOfferRedirectUrl } from "@/lib/deepLinkBuilder";
import { parseStaySearchParams } from "@/lib/search";
import type { Offer, ScoredStay } from "@/lib/types";

function datedOffer(stay: ScoredStay, offer: Offer, checkIn: string, checkOut: string, guests: number): Offer {
  return {
    ...offer,
    bookingUrl: buildOfferRedirectUrl({
      platformId: offer.platform,
      directOfferUrl: offer.directOfferUrl,
      stayName: stay.name.en,
      city: stay.city.en,
      checkIn,
      checkOut,
      guests,
      currency: "SAR",
      lang: "ar",
      unitType: stay.type,
    }),
  };
}

export async function GET(request: Request) {
  const query = parseStaySearchParams(new URL(request.url).searchParams);
  const checkIn = query.checkIn ?? "";
  const checkOut = query.checkOut ?? "";
  const guests = query.guests ?? 2;
  const results = (await searchStays(query)).map((stay) => {
    const offers = stay.offers.map((offer) => datedOffer(stay, offer, checkIn, checkOut, guests));
    const visibleOffers = stay.visibleOffers.map((offer) => datedOffer(stay, offer, checkIn, checkOut, guests));
    const lowestOffer = visibleOffers[0] ?? datedOffer(stay, stay.lowestOffer, checkIn, checkOut, guests);
    return { ...stay, offers, visibleOffers, lowestOffer };
  });
  return Response.json({
    count: results.length,
    currencyNote: "Prices are normalized to SAR inside scoring and formatted in the client currency.",
    results,
  });
}
