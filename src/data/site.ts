export const WHATSAPP = "https://wa.me/2349025151604";
export const EMAIL = "partnerships@growwithkma.com";

export type Service = {
  name: string;
  desc: string;
  category: "Strategy" | "Content" | "Brand" | "Growth" | "Advisory";
  featured?: boolean;
};

export const services: Service[] = [
  { name: "Digital marketing strategy", desc: "Positioning, channel mix, budgets and the KPIs we hold ourselves to.", category: "Strategy", featured: true },
  { name: "Sports marketing",           desc: "Clubs, academies, athletes and sponsorship programmes.",                  category: "Growth",   featured: true },
  { name: "Social media management",    desc: "Always-on channels, planned a month ahead and consistently on brand.",    category: "Content",  featured: true },
  { name: "Content creation",           desc: "Copy, video and photography built to convert, not just to fill a feed.",  category: "Content",  featured: true },
  { name: "Paid advertising",           desc: "Meta and Google campaigns with spend tracked against pipeline.",          category: "Growth",   featured: true },
  { name: "Brand identity",             desc: "Naming, voice and a visual system your team can actually apply.",         category: "Brand",    featured: true },
  { name: "Website design",             desc: "Fast, mobile-first, search-ready sites that load in under two seconds.",  category: "Brand" },
  { name: "Search engine optimisation", desc: "Rank for the searches your buyers actually make.",                        category: "Growth" },
  { name: "Email marketing",            desc: "Sequences and newsletters people open on purpose.",                       category: "Content" },
  { name: "Graphic design",             desc: "Campaign assets sized and tuned for every placement.",                    category: "Brand" },
  { name: "Event promotion",            desc: "Fill the room, then turn the room into a mailing list.",                  category: "Growth" },
  { name: "Business consulting",        desc: "Growth advisory for founders deciding where to put the next naira.",      category: "Advisory" },
];

export const stats = [
  { label: "Academies signed",     value: "15" },
  { label: "Partnerships secured", value: "4" },
  { label: "Services offered",     value: "12" },
  { label: "Focus",                value: "Africa", plain: true },
];

export const shots = [
  { src: "/onboarding.png",     alt: "SportyKore academy onboarding screen",   caption: "Onboarding",       w: 885,  h: 1920 },
  { src: "/match-center.png",   alt: "SportyKore live match centre",           caption: "Match centre",     w: 1206, h: 2622 },
  { src: "/manage-leagues.png", alt: "SportyKore league management dashboard", caption: "League management", w: 1206, h: 2622 },
  { src: "/player-profile.png", alt: "SportyKore player profile screen",       caption: "Player profiles",  w: 1206, h: 2622 },
];

export const caseMetrics = [
  { value: "15", label: "Academies onboarded" },
  { value: "4",  label: "Partnerships secured" },
  { value: "Weekly", label: "Fixtures now running" },
];
