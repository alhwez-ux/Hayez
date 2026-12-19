export type Locale = "ar" | "en";
export type Theme = "light" | "dark";
export type DisplayCurrency = "SAR" | "USD" | "AED";
export type OfferCurrency = DisplayCurrency | "QAR" | "GBP" | "EUR" | "TRY";
export type StayType = "hotel" | "apartment" | "chalet" | "resort";
export type SortMode = "smart_value" | "price_asc" | "price_desc" | "rating_desc";

export type Platform =
  | "booking"
  | "agoda"
  | "airbnb"
  | "expedia"
  | "hotelscom"
  | "vrbo"
  | "trip"
  | "oyo"
  | "hostelworld"
  | "plumguide"
  | "sonder"
  | "gathern"
  | "bedinroom"
  | "tarhal"
  | "almosafer"
  | "almatar"
  | "nusuk"
  | "estraha"
  | "trivago"
  | "googlehotels"
  | "wego"
  | "skyscanner"
  | "kayak"
  | "momondo"
  | "marriott"
  | "hilton"
  | "ihg"
  | "accor"
  | "hyatt"
  | "wyndham"
  | "radisson";

export type Amenity =
  | "wifi"
  | "pool"
  | "view"
  | "freeCancellation"
  | "parking"
  | "breakfast"
  | "kitchen"
  | "beach"
  | "gym"
  | "family";

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface GoogleReview {
  id: string;
  author: string;
  /** Whole stars from 1 to 5, matching a Google review. */
  rating: number;
  relativeTime: LocalizedText;
  text: LocalizedText;
  source: "google";
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Offer {
  platform: Platform;
  /**
   * All-in amount for one night in `currency`.
   * This is never a stay total. Stay total is `nightly * nights`, or `quotedStayAllIn` when `priceBasis` is "stay".
   */
  pricePerNight: number;
  /** Same nightly all-in as `pricePerNight`. Not a stay total, so it must not be multiplied by nights again. */
  totalPrice: number;
  /** Nightly rate before taxes and fees, in `currency`. baseNightlyPrice + taxesAndFees = totalNightlyPrice. */
  baseNightlyPrice: number;
  /** Nightly taxes and fees already included in `totalNightlyPrice`. */
  taxesAndFees: number;
  /** All-in nightly price: baseNightlyPrice + taxesAndFees. */
  totalNightlyPrice: number;
  /** "nightly" uses totalNightlyPrice. "stay" uses quotedStayAllIn for the quoted length. */
  priceBasis?: "nightly" | "stay";
  /** Authoritative all-in for the whole quoted stay, in `currency`. Live quotes only. */
  quotedStayAllIn?: number;
  /** Night count that `quotedStayAllIn` covers. */
  quotedNights?: number;
  /** True when the price is a labeled reference, not a live quote. */
  priceReference?: boolean;
  /** True only when this platform returned its own rate for the searched dates. */
  datedAvailability?: boolean;
  currency: OfferCurrency;
  taxesIncluded: boolean;
  originalRating: number;
  ratingScale: number;
  reviewCount: number;
  /** Comparable score from 0 to 100. */
  normalizedRating: number;
  /** Legacy search link. The stay card builds a dated redirect at render time. */
  bookingUrl: string;
  /** Real property URL on the platform host, when the catalog has one. */
  directOfferUrl?: string;
  freeCancellation: boolean;
}

export interface UnifiedStay {
  id: string;
  name: LocalizedText;
  type: StayType;
  country: LocalizedText;
  countryCode: string;
  city: LocalizedText;
  cityId: string;
  neighborhood: LocalizedText;
  coordinates: Coordinates;
  images: string[];
  amenities: Amenity[];
  offers: Offer[];
  /** Review text returned for this property by a live source. Empty when the source has no snippets. */
  googleReviews: GoogleReview[];
  /** Direct page for this property's real reviews, when a source URL exists. */
  reviewsUrl?: string;
  /** SerpApi Google Hotels property token, used to resolve an off-Google booking link. */
  propertyToken?: string;
  maxGuests: number;
  description: LocalizedText;
}

export interface StaySearchQuery {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  /** Adults aged 18 or above. Booking.com allows 1–30. */
  adults?: number;
  /** One age from 0 to 17 for each child. */
  childAges?: number[];
  /** Rooms in the search. Booking.com allows 1–30, and at least one adult per room. */
  rooms?: number;
  type?: StayType | "all";
  minPriceSar?: number;
  maxPriceSar?: number;
  minRating?: number;
  platforms?: Platform[];
  amenities?: Amenity[];
  sort?: SortMode;
}

export interface RankedOffer extends Offer {
  pricePerNightSar: number;
  allInPerNightSar: number;
}

export interface ScoredStay extends UnifiedStay {
  visibleOffers: RankedOffer[];
  lowestOffer: RankedOffer;
  lowestNightlySar: number;
  aggregateRating: number;
  totalReviews: number;
  weightedRating: number;
  priceScore: number;
  smartScore: number;
  isBestValue: boolean;
}

export interface BookingClick {
  id: string;
  clickId: string;
  stayId: string;
  stayName: string;
  propertyName: string;
  stayType: StayType;
  city: string;
  platform: Platform;
  platformName: string;
  bookingUrl: string;
  price: number;
  pricePerNightSar: number;
  nightlyPrice: number;
  totalPrice: number;
  priceShown: number;
  affiliateApplied: boolean;
  nights: number;
  guests: number;
  currency: DisplayCurrency;
  locale: Locale;
  timestamp: string;
}
