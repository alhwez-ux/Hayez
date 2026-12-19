import type { Amenity, Locale, StayType } from "./types";

export const BRAND = {
  ar: "حايز",
  en: "Hayez",
} as const;

export const SLOGAN = {
  ar: "الخيار الأذكى لأعلى تقييم وأرخص سعر",
  en: "Smartest Pick for Top Ratings & Best Prices",
} as const;

export const TAGLINE = {
  ar: "حايز — الخيار الأذكى لأعلى تقييم وأرخص سعر",
  en: "Hayez — Smartest Pick for Top Ratings & Best Prices",
} as const;

if (TAGLINE.ar !== `${BRAND.ar} — ${SLOGAN.ar}` || TAGLINE.en !== `${BRAND.en} — ${SLOGAN.en}`) {
  throw new Error("Official Hayez tagline does not match the brand and slogan.");
}

export interface Dictionary {
  brand: string;
  tagline: string;
  slogan: string;
  metaTitle: string;
  eyebrow: string;
  heroBody: string;
  trustDestinations: string;
  trustStays: string;
  trustPlatforms: string;
  destinationsLabel: string;
  allDestinations: string;
  search: {
    destination: string;
    destinationPlaceholder: string;
    checkIn: string;
    checkOut: string;
    guests: string;
    adults: string;
    adultsHint: string;
    children: string;
    childrenHint: string;
    rooms: string;
    occupancyDone: string;
    childAge: string;
    ageNeeded: string;
    ageMissing: string;
    decrease: string;
    increase: string;
    stayType: string;
    submit: string;
    dateError: string;
    prevMonth: string;
    nextMonth: string;
  };
  types: Record<StayType | "all", string>;
  amenities: Record<Amenity, string>;
  filters: {
    title: string;
    price: string;
    min: string;
    max: string;
    anyPrice: string;
    rating: string;
    anyRating: string;
    acceptable: string;
    satisfactory: string;
    good: string;
    veryGood: string;
    excellent: string;
    platforms: string;
    platformSearch: string;
    noPlatforms: string;
    groups: {
      all: string;
      local: string;
      ota: string;
      meta: string;
      chain: string;
    };
    amenities: string;
    clear: string;
    upTo: string;
    budget: string;
  };
  sort: {
    label: string;
    smart_value: string;
    price_asc: string;
    price_desc: string;
    rating_desc: string;
  };
  platformSearch: {
    title: string;
    body: string;
    action: string;
  };
  results: {
    emptyTitle: string;
    emptyBody: string;
    reset: string;
    loading: string;
    sampleNote: string;
    referenceBanner: string;
    liveNote: string;
    liveDisabled: string;
    liveUnavailable: string;
    serpApiOff: string;
    serpApiOffLive: string;
  };
  card: {
    perNight: string;
    bestValue: string;
    lowest: string;
    referencePrice: string;
    taxesIn: string;
    taxesOut: string;
    valueScore: string;
    sameStay: string;
    outOf: string;
    scoreHint: string;
    book: string;
    searchOn: string;
    searchOnNote: string;
    searchOnNoteLive: string;
    budget: string;
    badgeChain: string;
    badgeChalet: string;
    badgeLocal: string;
    referenceNotice: string;
    unconfirmedPrice: string;
    unconfirmedBadge: string;
    unconfirmedNotice: string;
    checkAvailability: string;
    compareOnGoogle: string;
    viewOffers: string;
    searchMore: string;
    previousPhoto: string;
    nextPhoto: string;
  };
  footer: {
    disclaimer: string;
    rights: string;
    product: string;
  };
  nav: {
    language: string;
    currency: string;
    themeToDark: string;
    themeToLight: string;
    home: string;
    install: string;
    installTitle: string;
    installIos: string;
    installBrowser: string;
    installClose: string;
  };
}

export const dictionary: Record<Locale, Dictionary> = {
  ar: {
    brand: BRAND.ar,
    tagline: TAGLINE.ar,
    slogan: SLOGAN.ar,
    metaTitle: TAGLINE.ar,
    eyebrow: "مقارنة الفنادق والشقق والشاليهات",
    heroBody:
      "قارن أسعار وتقييمات الفنادق والشقق المفروشة والشاليهات في السعودية والخليج وأهم الوجهات، ثم أكمل الحجز على المنصة المصدر.",
    trustDestinations: "وجهات سياحية",
    trustStays: "فنادق، شقق، شاليهات ومنتجعات",
    trustPlatforms: "منصات حجز",
    destinationsLabel: "وجهات شائعة",
    allDestinations: "جميع الوجهات",
    search: {
      destination: "الوجهة",
      destinationPlaceholder: "مدينة أو حي، مثل مكة أو الخبر",
      checkIn: "الوصول",
      checkOut: "المغادرة",
      guests: "الضيوف",
      adults: "البالغون",
      adultsHint: "18 سنة أو أكثر",
      children: "الأطفال",
      childrenHint: "0–17 سنة",
      rooms: "الغرف",
      occupancyDone: "تم",
      childAge: "عمر الطفل",
      ageNeeded: "حدد العمر",
      ageMissing: "حدد عمر كل طفل قبل البحث.",
      decrease: "إنقاص",
      increase: "زيادة",
      stayType: "نوع السكن",
      submit: "اعثر على الخيار الأذكى",
      dateError: "تاريخ المغادرة لازم يكون بعد تاريخ الوصول.",
      prevMonth: "الشهر السابق",
      nextMonth: "الشهر التالي",
    },
    types: {
      all: "الكل",
      hotel: "فنادق",
      apartment: "شقق مفروشة",
      chalet: "شاليهات",
      resort: "منتجعات",
    },
    amenities: {
      wifi: "واي فاي",
      pool: "مسبح",
      view: "إطلالة",
      freeCancellation: "إلغاء مجاني",
      parking: "موقف",
      breakfast: "إفطار",
      kitchen: "مطبخ",
      beach: "شاطئ",
      gym: "نادي",
      family: "عائلي",
    },
    filters: {
      title: "فلاتر سريعة",
      price: "نطاق السعر لليلة",
      min: "من",
      max: "إلى",
      anyPrice: "الكل",
      rating: "الحد الأدنى للتقييم",
      anyRating: "الكل",
      acceptable: "مقبول",
      satisfactory: "مرضي",
      good: "جيد",
      veryGood: "جيد جداً",
      excellent: "ممتاز",
      platforms: "المنصة المصدر",
      platformSearch: "ابحث عن منصة",
      noPlatforms: "لا توجد منصة بهذا الاسم",
      groups: {
        all: "الكل",
        local: "محلي وشاليهات",
        ota: "منصات عالمية",
        meta: "مقارنة الأسعار",
        chain: "سلاسل الفنادق",
      },
      amenities: "المرافق",
      clear: "مسح الفلاتر",
      upTo: "حتى",
      budget: "اقتصادي",
    },
    sort: {
      label: "ترتيب النتائج",
      smart_value: "أفضل قيمة (متوازن)",
      price_asc: "السعر: من الأقل للأعلى ↑",
      price_desc: "السعر: من الأعلى للأقل ↓",
      rating_desc: "أعلى تقييم",
    },
    platformSearch: {
      title: "بحث المنصات عن {city}",
      body: "لا توجد إقامة مرجعية بهذه الوجهة. البطاقات التالية تفتح بحث المنصة لهذه المدينة بالتواريخ والضيوف الحاليين، وليست فنادق ولا تعرض سعراً.",
      action: "بحث {platform} عن {city}",
    },
    results: {
      emptyTitle: "ما لقينا إقامة بهالمواصفات",
      emptyBody: "وسّع نطاق السعر أو غيّر الوجهة أو أزل بعض الفلاتر.",
      reset: "إعادة ضبط البحث",
      loading: "جارٍ جلب الإقامات",
      sampleNote: "هذا سعر مرجعي تقريبي، وليس سعر المنصة لهذه التواريخ وعدد الضيوف. السعر النهائي الشامل يُؤكد على منصة الحجز.",
      referenceBanner: "الجلب اللحظي غير متاح، فالأسعار المعروضة مرجعية تقريبية وليست سعر المنصة لهذه التواريخ والضيوف.",
      liveNote: "الأسعار شاملة من نتيجة الجلب اللحظي لهذا البحث. الحجز يتم على موقع المنصة المصدر.",
      liveDisabled:
        "المفتاح غير مضبوط: SERPAPI_KEY غير موجود في بيئة تشغيل الخادم وقت هذا الطلب. الأسعار المعروضة سعر مرجعي تقريبي، والسعر النهائي يُؤكد على منصة الحجز.",
      liveUnavailable:
        "حدث خطأ أثناء الاتصال بمزود البيانات الحي. المفتاح موجود، لكن السعر اللحظي لم يُجلب. الأسعار المعروضة سعر مرجعي تقريبي حتى يعود الاتصال.",
      serpApiOff:
        "مفتاح SERPAPI_KEY غير مفعّل في بيئة التشغيل الحالية. النتائج المعروضة الآن مرجعية وليست حية من Google Hotels.",
      serpApiOffLive:
        "مفتاح SERPAPI_KEY غير مفعّل في بيئة التشغيل الحالية. الأسعار الحية المعروضة ليست من Google Hotels.",
    },
    card: {
      perNight: "متوسط الليلة",
      bestValue: "الأفضل قيمة",
      lowest: "أقل سعر شامل",
      referencePrice: "سعر مرجعي تقريبي",
      referenceNotice:
        "سعر مرجعي تقريبي، وليس سعراً لحظياً مطابقاً للمنصة. السعر النهائي الشامل للضرائب والرسوم يُحتسب وتُؤكّد إتاحته على منصة الحجز نفسها حسب التواريخ وعدد الضيوف والغرفة المختارة.",
      unconfirmedPrice: "سعر من نتيجة عامة",
      unconfirmedBadge: "إتاحة غير مؤكدة لهذه التواريخ",
      unconfirmedNotice: "الإتاحة غير مؤكدة لهذه التواريخ",
      checkAvailability: "تحقق من الإتاحة",
      compareOnGoogle: "قارن العروض في فنادق جوجل",
      viewOffers: "اعرض العروض المتاحة",
      searchMore: "بحث على منصات أخرى",
      taxesIn: "شامل الضريبة",
      taxesOut: "غير شامل الضريبة",
      valueScore: "القيمة",
      sameStay: "مقارنة نفس الوحدة",
      outOf: "من 100",
      scoreHint:
        "مؤشر القيمة يوازن بين التقييم وثقة عدد المراجعات وسعر الوحدة مقارنة بمتوسط نفس الفئة في المدينة.",
      book: "احجز",
      searchOn: "ابحث عن هذا العقار على {platform}",
      searchOnNote: "روابط بحث فقط، بلا سعر. السعر الظاهر يخص العرض المرجعي الموثّق.",
      searchOnNoteLive: "الأسعار والضرائب محدثة لحظة البحث · تأكيد الحجز والتواريخ النهائية يتم على منصة الحجز.",
      budget: "اقتصادي",
      badgeChain: "حجز مباشر من السلسلة",
      badgeChalet: "منصة شاليهات محلية",
      badgeLocal: "منصة إقامة محلية",
      previousPhoto: "الصورة السابقة",
      nextPhoto: "الصورة التالية",
    },
    footer: {
      disclaimer:
        "حايز واجهة مقارنة. زر الحجز يفتح المنصة المصدر في تبويب جديد، والدفع يتم هناك وليس داخل حايز.",
      rights: "جميع الحقوق محفوظة.",
      product: "مقارنة الإقامات في السعودية والخليج والعالم",
    },
    nav: {
      language: "اللغة",
      currency: "العملة",
      themeToDark: "تفعيل الوضع الليلي",
      themeToLight: "تفعيل الوضع النهاري",
      home: "الرئيسية",
      install: "حفظ كتطبيق",
      installTitle: "حفظ حايز كتطبيق",
      installIos: "من سفاري اضغط زر المشاركة، ثم اختر «إضافة إلى الشاشة الرئيسية».",
      installBrowser: "من قائمة المتصفح اختر «تثبيت حايز» أو «إضافة إلى الشاشة الرئيسية».",
      installClose: "حسناً",
    },
  },
  en: {
    brand: BRAND.en,
    tagline: TAGLINE.en,
    slogan: SLOGAN.en,
    metaTitle: TAGLINE.en,
    eyebrow: "Hotels, apartments, and chalets compared",
    heroBody:
      "Compare prices and ratings for hotels, furnished apartments, and chalets across Saudi Arabia, the Gulf, and top destinations, then book on the source platform.",
    trustDestinations: "destinations",
    trustStays: "Hotels, apartments, chalets, and resorts",
    trustPlatforms: "booking platforms",
    destinationsLabel: "Popular destinations",
    allDestinations: "All Destinations",
    search: {
      destination: "Destination",
      destinationPlaceholder: "City or neighborhood, such as Makkah or Khobar",
      checkIn: "Check-in",
      checkOut: "Check-out",
      guests: "Guests",
      adults: "Adults",
      adultsHint: "Ages 18 or above",
      children: "Children",
      childrenHint: "Ages 0–17",
      rooms: "Rooms",
      occupancyDone: "Done",
      childAge: "Child's age",
      ageNeeded: "Select age",
      ageMissing: "Select an age for every child before searching.",
      decrease: "Decrease",
      increase: "Increase",
      stayType: "Stay type",
      submit: "Find the smartest pick",
      dateError: "Check-out must be after check-in.",
      prevMonth: "Previous month",
      nextMonth: "Next month",
    },
    types: {
      all: "All",
      hotel: "Hotels",
      apartment: "Apartments",
      chalet: "Chalets",
      resort: "Resorts",
    },
    amenities: {
      wifi: "Wi-Fi",
      pool: "Pool",
      view: "View",
      freeCancellation: "Free cancellation",
      parking: "Parking",
      breakfast: "Breakfast",
      kitchen: "Kitchen",
      beach: "Beach",
      gym: "Gym",
      family: "Family",
    },
    filters: {
      title: "Quick filters",
      price: "Nightly price range",
      min: "Min",
      max: "Max",
      anyPrice: "Any",
      rating: "Minimum rating",
      anyRating: "Any",
      acceptable: "Acceptable",
      satisfactory: "Satisfactory",
      good: "Good",
      veryGood: "Very good",
      excellent: "Excellent",
      platforms: "Source platform",
      platformSearch: "Search platforms",
      noPlatforms: "No platform matches",
      groups: {
        all: "All",
        local: "Local & chalets",
        ota: "Global OTAs",
        meta: "Meta-search",
        chain: "Hotel chains",
      },
      amenities: "Amenities",
      clear: "Clear filters",
      upTo: "Up to",
      budget: "Budget",
    },
    sort: {
      label: "Sort results",
      smart_value: "Best value (balanced)",
      price_asc: "Price: low to high ↑",
      price_desc: "Price: high to low ↓",
      rating_desc: "Highest rating",
    },
    platformSearch: {
      title: "Platform search for {city}",
      body: "No reference stay is listed for this destination. These cards open a platform search for this city with the current dates and guests. They are not hotels and they do not show a price.",
      action: "Search {platform} for {city}",
    },
    results: {
      emptyTitle: "No stays match these filters",
      emptyBody: "Widen the price range, try another destination, or clear a few filters.",
      reset: "Reset search",
      loading: "Loading stays",
      sampleNote: "This is an approximate reference price, not the platform rate for these dates and guests. The final total is confirmed on the booking platform.",
      referenceBanner: "Live prices are unavailable, so the prices shown are approximate references rather than the platform rate for these dates and guests.",
      liveNote: "All-in prices come from the live result for this search. Booking happens on the source platform.",
      liveDisabled:
        "Key is not set: SERPAPI_KEY is missing from the server runtime for this request. The prices shown are approximate references.",
      liveUnavailable:
        "The live provider key is present, but connecting to the live data provider failed. The prices shown are approximate references until that connection succeeds.",
      serpApiOff:
        "SERPAPI_KEY is not enabled in the current runtime. These results are reference data, not live Google Hotels prices.",
      serpApiOffLive:
        "SERPAPI_KEY is not enabled in the current runtime. The live prices shown are not from Google Hotels.",
    },
    card: {
      perNight: "average per night",
      bestValue: "Best Value",
      lowest: "Lowest all-in",
      referencePrice: "Approximate reference price",
      referenceNotice:
        "Approximate reference price, not a live platform rate. The final total including taxes and fees is calculated and its availability is confirmed on the booking platform for the selected dates, guests, and room.",
      unconfirmedPrice: "Price from a general result",
      unconfirmedBadge: "Availability unconfirmed for these dates",
      unconfirmedNotice: "Availability is unconfirmed for these dates",
      checkAvailability: "Check availability",
      compareOnGoogle: "Compare offers on Google Hotels",
      viewOffers: "View available offers",
      searchMore: "Search other platforms",
      taxesIn: "Taxes included",
      taxesOut: "Taxes extra",
      valueScore: "Value",
      sameStay: "Same stay across platforms",
      outOf: "out of 100",
      scoreHint:
        "Value score balances the rating, confidence from the review count, and price against the city and category average.",
      book: "Book",
      searchOn: "Search this property on {platform}",
      searchOnNote: "Search links only, with no price. The shown price belongs to the verified reference offer.",
      searchOnNoteLive: "Prices and taxes were updated at search time. Booking and the final dates are confirmed on the booking platform.",
      budget: "Budget",
      badgeChain: "Direct chain booking",
      badgeChalet: "Local chalet platform",
      badgeLocal: "Local stay platform",
      previousPhoto: "Previous photo",
      nextPhoto: "Next photo",
    },
    footer: {
      disclaimer:
        "Hayez is a comparison layer. Booking buttons open the source platform in a new tab, and payment happens there.",
      rights: "All rights reserved.",
      product: "Stay comparison for Saudi Arabia, the Gulf, and beyond",
    },
    nav: {
      language: "Language",
      currency: "Currency",
      themeToDark: "Switch to dark mode",
      themeToLight: "Switch to light mode",
      home: "Home",
      install: "Save as app",
      installTitle: "Save Hayez as an app",
      installIos: "In Safari, tap Share, then choose Add to Home Screen.",
      installBrowser: "From the browser menu, choose Install Hayez or Add to Home Screen.",
      installClose: "OK",
    },
  },
};

export function nightsLabel(count: number, locale: Locale): string {
  if (locale === "en") return count === 1 ? "1 night" : `${count} nights`;
  if (count === 1) return "ليلة واحدة";
  if (count === 2) return "ليلتان";
  if (count >= 3 && count <= 10) return `${count} ليالٍ`;
  return `${count} ليلة`;
}

export function priceBreakdown(
  locale: Locale,
  total: string,
  nights: string,
  nightly: string,
  base: string,
  taxes: string,
): string {
  if (locale === "ar") {
    return `${total} إجمالي شامل للضرائب والرسوم لـ ${nights} · متوسط الليلة ${nightly} · ${base} + ${taxes} ضرائب ورسوم = ${total}`;
  }
  return `${total} all-in for ${nights} · ${nightly} average per night · ${base} + ${taxes} taxes and fees = ${total}`;
}

export function occupancyLabel(adults: number, children: number, rooms: number, locale: Locale): string {
  if (locale === "en") {
    const adultText = adults === 1 ? "1 adult" : `${adults} adults`;
    const childText = children === 1 ? "1 child" : `${children} children`;
    const roomText = rooms === 1 ? "1 room" : `${rooms} rooms`;
    return `${adultText} · ${childText} · ${roomText}`;
  }
  const adultText = adults === 1 ? "بالغ واحد" : adults === 2 ? "بالغان" : adults <= 10 ? `${adults} بالغين` : `${adults} بالغاً`;
  const childText =
    children === 0 ? "0 أطفال" : children === 1 ? "طفل واحد" : children === 2 ? "طفلان" : children <= 10 ? `${children} أطفال` : `${children} طفلاً`;
  const roomText = rooms === 1 ? "غرفة واحدة" : rooms === 2 ? "غرفتان" : rooms <= 10 ? `${rooms} غرف` : `${rooms} غرفة`;
  return `${adultText} · ${childText} · ${roomText}`;
}

export function childAgeLabel(age: number, locale: Locale): string {
  if (locale === "en") return age === 0 ? "Under 1" : age === 1 ? "1 year old" : `${age} years old`;
  if (age === 0) return "أقل من سنة";
  if (age === 1) return "سنة واحدة";
  if (age === 2) return "سنتان";
  if (age <= 10) return `${age} سنوات`;
  return `${age} سنة`;
}

export function guestsLabel(count: number, locale: Locale): string {
  if (locale === "en") return count === 1 ? "1 guest" : `${count} guests`;
  if (count === 1) return "ضيف واحد";
  if (count === 2) return "ضيفان";
  if (count >= 3 && count <= 10) return `${count} ضيوف`;
  return `${count} ضيفاً`;
}

export function reviewsLabel(count: number, locale: Locale): string {
  const formatted = new Intl.NumberFormat("en-US").format(count);
  if (locale === "en") return `${formatted} reviews`;
  if (count === 1) return "مراجعة واحدة";
  if (count === 2) return "مراجعتان";
  return `${formatted} مراجعة`;
}

export function resultsLabel(count: number, locale: Locale): string {
  if (locale === "en") return count === 1 ? "1 stay" : `${count} stays`;
  if (count === 0) return "لا توجد نتائج";
  if (count === 1) return "إقامة واحدة";
  if (count === 2) return "إقامتان";
  if (count >= 3 && count <= 10) return `${count} إقامات`;
  return `${count} إقامة`;
}

export function bookOnLabel(platform: string, locale: Locale): string {
  return locale === "ar" ? `احجز عبر ${platform}` : `Book on ${platform}`;
}

export function redirectToast(platform: string, locale: Locale): string {
  return locale === "ar"
    ? `جارٍ نقلك إلى ${platform} بنفس التواريخ وعدد الضيوف...`
    : `Taking you to ${platform} with the same dates and guests...`;
}

export function lowestViaLabel(platform: string, locale: Locale): string {
  return locale === "ar" ? `أرخص عرض عبر ${platform}` : `Lowest offer via ${platform}`;
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}
