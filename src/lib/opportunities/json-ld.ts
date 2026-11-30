import type { OpportunityDetail } from "@/lib/opportunities/opportunities.server";
import type { JsonLd } from "@/lib/seo/json-ld";

const ATTENDANCE_MODE = {
  onsite: "https://schema.org/OfflineEventAttendanceMode",
  remote: "https://schema.org/OnlineEventAttendanceMode",
  hybrid: "https://schema.org/MixedEventAttendanceMode",
} as const;

export function opportunityJsonLd({
  opportunity,
  url,
  applyUrl,
  description,
  region,
}: {
  opportunity: OpportunityDetail;
  url: string;
  applyUrl: string;
  description: string;
  region: string | null;
}): JsonLd {
  const place = {
    "@type": "Place",
    name: opportunity.locationName ?? opportunity.city ?? region ?? "Uzbekistan",
    address: {
      "@type": "PostalAddress",
      ...(opportunity.city ? { addressLocality: opportunity.city } : {}),
      ...(region ? { addressRegion: region } : {}),
      addressCountry: "UZ",
    },
  };
  const virtual = { "@type": "VirtualLocation", url };
  const location =
    opportunity.format === "remote" ? virtual : opportunity.format === "hybrid" ? [place, virtual] : place;

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: opportunity.title,
    description,
    url,
    startDate: opportunity.startsAt,
    ...(opportunity.endsAt ? { endDate: opportunity.endsAt } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: ATTENDANCE_MODE[opportunity.format],
    location,
    ...(opportunity.imageUrl ? { image: [opportunity.imageUrl] } : {}),
    organizer: {
      "@type": "Organization",
      name: opportunity.organization.name,
      ...(opportunity.organization.logoUrl ? { logo: opportunity.organization.logoUrl } : {}),
    },
    isAccessibleForFree: true,
    ...(opportunity.open
      ? {
          offers: {
            "@type": "Offer",
            url: applyUrl,
            price: 0,
            priceCurrency: "UZS",
            availability: "https://schema.org/InStock",
            validThrough: opportunity.applicationDeadline,
          },
        }
      : {}),
  };
}

export function trailJsonLd(trail: ReadonlyArray<{ name: string; url: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
