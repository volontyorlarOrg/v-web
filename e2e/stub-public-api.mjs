import { createServer } from "node:http";

const host = "127.0.0.1";
const port = 3213;

const profile = {
  displayName: "Aziza Karimova",
  username: "aziza_uz",
  avatarUrl: null,
  bio: "Toshkentdagi taʼlim va ekologiya loyihalarida volontyorlik qilaman.",
  region: "tashkent-city",
  city: "Tashkent",
  school: "School 110",
  gradeYear: "11",
  languages: ["uz", "ru", "en"],
  phone: "+998901234567",
  telegram: "aziza_volunteer",
  instagram: "aziza.volunteers",
  linkedin: "https://www.linkedin.com/in/aziza-karimova",
  links: ["https://example.com/aziza"],
  joinedAt: "2025-09-01T09:30:00.000Z",
  level: "active",
  xp: 780,
  stats: { attendedEvents: 12, confirmedHours: 48 },
  rewards: [
    {
      id: "profile-reward",
      key: "profile",
      xpAwarded: 50,
      claimedAt: "2026-10-10T21:30:00.000Z",
    },
  ],
  pastEvents: [
    {
      id: "event-1",
      title: "Community cleanup",
      organization: "Community Foundation",
      eventDate: "2026-09-20",
      hours: 4.5,
      xpAwarded: 80,
      countsTowardProgress: true,
    },
  ],
  activity: [
    {
      id: "attendance-1",
      source: "attendance",
      kind: "volunteering",
      title: "Riverside tree planting",
      organization: "Green City",
      eventDate: "2026-09-27",
      hours: 3,
      placement: null,
      xpAwarded: 30,
      countsTowardProgress: true,
    },
    {
      id: "event-1",
      source: "manual",
      kind: "volunteering",
      title: "Community cleanup",
      organization: "Community Foundation",
      eventDate: "2026-09-20",
      hours: 4.5,
      placement: null,
      xpAwarded: 80,
      countsTowardProgress: true,
    },
  ],
};

const reserved = {
  ...profile,
  displayName: "Sardor Aliyev",
  username: "sardor_uz",
  region: null,
  city: "",
  school: "",
  gradeYear: "",
  languages: [],
  phone: "",
  telegram: "",
  instagram: "",
  linkedin: "",
  links: [],
  joinedAt: null,
  pastEvents: [],
  activity: [],
  rewards: [],
};

const leaderboard = {
  items: [
    { rank: 1, displayName: "Aziza Karimova", username: "aziza_uz", avatarUrl: null, xp: 420 },
    { rank: 2, displayName: "Bekzod Toshev", username: "bekzod_t", avatarUrl: null, xp: 310 },
    { rank: 3, displayName: "Dilnoza Rahimova", username: "dilnoza_r", avatarUrl: null, xp: 250 },
    { rank: 4, displayName: "Sardor Aliyev", username: "sardor_a", avatarUrl: null, xp: 180 },
  ],
};


function opportunity(slug, title, kind, open, extra = {}) {
  return {
    slug,
    title,
    kind,
    organization: { name: "Green City", logoUrl: null, verified: true },
    region: "tashkent-city",
    city: "Tashkent",
    locationName: "Yunusobod park",
    format: "onsite",
    startsAt: open ? "2027-03-15T04:00:00.000Z" : "2026-09-15T04:00:00.000Z",
    endsAt: open ? "2027-03-15T08:00:00.000Z" : "2026-09-15T08:00:00.000Z",
    applicationDeadline: open ? "2027-03-10T18:59:00.000Z" : "2026-09-10T18:59:00.000Z",
    imageUrl: null,
    hours: kind === "volunteering" ? 4 : null,
    xp: kind === "volunteering" ? { min: 40, max: 40 } : { min: 10, max: 50 },
    xpPerHour: kind === "volunteering" ? 10 : null,
    applicantCount: 12,
    open,
    capacity: 30,
    spotsRemaining: open ? 18 : 0,
    acceptanceMode: "manual",
    ...extra,
  };
}

const openOpportunities = [
  opportunity("spring-tree-planting", "Spring tree planting", "volunteering", true),
  opportunity("harbour-quiz-night", "Harbour quiz night", "competition", true),
  opportunity("library-reading-day", "Library reading day", "volunteering", true),
  opportunity("robotics-cup", "Robotics cup", "competition", true),
];
const pastOpportunities = [
  opportunity("autumn-clean-up", "Autumn clean-up", "volunteering", false),
  opportunity("charity-concert", "Charity concert", "volunteering", false),
];

function opportunityDetail(item) {
  return {
    ...item,
    description: "Volunteers plant saplings along the park paths.\n\nGloves and water are provided.",
    requirements: ["Arrive on time", "Wear comfortable shoes"],
    essayPrompt: item.open ? "Why do you want to help the park?" : null,
    schedule: [
      { date: "2027-03-15", startTime: "09:00", endTime: "13:00" },
      { date: "2027-03-16", startTime: "09:00", endTime: "13:00" },
    ],
    allDaysRequired: true,
    publishedAt: "2027-02-01T10:00:00.000Z",
    updatedAt: "2027-02-02T10:00:00.000Z",
  };
}

function listOpportunities(url) {
  const state = url.searchParams.get("state") === "past" ? "past" : "open";
  const kind = url.searchParams.get("kind");
  const q = url.searchParams.get("q")?.toLowerCase() ?? "";
  const pageSize = Number(url.searchParams.get("pageSize") ?? "6");
  const page = Number(url.searchParams.get("page") ?? "1");
  const items = (state === "open" ? openOpportunities : pastOpportunities).filter(
    (item) => (!kind || item.kind === kind) && (!q || item.title.toLowerCase().includes(q)),
  );
  return { items: items.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: items.length };
}

createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${host}`);
  if (url.pathname === "/public/opportunities") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(listOpportunities(url)));
    return;
  }
  if (url.pathname === "/public/opportunity-sitemap") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(
      JSON.stringify({
        items: [...openOpportunities, ...pastOpportunities].map((item) => ({ slug: item.slug, updatedAt: "2027-02-02T10:00:00.000Z" })),
      }),
    );
    return;
  }
  const found = [...openOpportunities, ...pastOpportunities].find(
    (item) => url.pathname === `/public/opportunities/${item.slug}`,
  );
  if (found) {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(opportunityDetail(found)));
    return;
  }
  if (request.url === "/public/leaderboard") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(leaderboard));
    return;
  }
  if (request.url === "/public/stats") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ volunteerTotal: 4012 }));
    return;
  }
  if (request.url === "/health") {
    response.writeHead(200).end("ok");
    return;
  }
  if (request.url === "/public/profiles/aziza_uz") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(profile));
    return;
  }
  if (request.url === "/public/profiles/sardor_uz") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(reserved));
    return;
  }
  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ message: "Not found" }));
}).listen(port, host);
