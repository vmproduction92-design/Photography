export type ServiceDetail = {
  id: "wedding" | "pre-wedding" | "engagement" | "baby-shower" | "other-occasions";
  number: string;
  title: string;
  label: string;
  description: string;
  heading: string;
  story: string;
  image: string;
  imageAlt: string;
  gallery: Array<{ image: string; alt: string }>;
};

export const serviceDetails: ServiceDetail[] = [
  {
    id: "wedding", number: "01", title: "Wedding photography", label: "The celebration",
    description: "Complete, considered coverage for the rhythm, rituals and people that make a wedding personal.", heading: "The day, just as it felt.", story: "From the preparations to the ceremony and the celebrations that follow, we look for the gestures and details that bring your wedding day back to life.",
    image: "/media/wedding/55d86c64e6d1278d7e7d73faa0d82294.jpg", imageAlt: "Bride and groom during a wedding celebration",
    gallery: [
      { image: "/media/wedding/e1888a34369e177eed3672a60777ea06.jpg", alt: "Newly married couple surrounded by rose petals" },
      { image: "/media/wedding/9c2d962ab35114635d4d0b3792be30fa.jpg", alt: "Wedding celebration portrait" },
      { image: "/media/wedding/8f5b09479a28f648db49bc3e0c5bb46e.jpg", alt: "Wedding ceremony moment" },
    ],
  },
  {
    id: "pre-wedding", number: "02", title: "Pre-wedding photography", label: "Before the day",
    description: "Relaxed portraits that make space for connection, movement and the places that feel like yours.", heading: "A little time, just for you.", story: "Before the celebrations begin, a portrait session offers space to slow down. We work with your surroundings and guide you gently, leaving room for natural moments together.",
    image: "/media/pre-wedding/5ee1395bb9a51dce8432504ded75b1dc.jpg", imageAlt: "Couple photographed in a pre-wedding portrait session",
    gallery: [
      { image: "/media/pre-wedding/8221f5b66c26e48d4eedbd6bfafa1f6f.jpg", alt: "Couple photographed before their wedding" },
      { image: "/media/pre-wedding/e2fb511ac68bb0081dc34b99e9dd0c10.jpg", alt: "Couple sharing a pre-wedding moment" },
      { image: "/media/pre-wedding/5248cbf12b0506677ce663d9f9468c0a.jpg", alt: "Outdoor pre-wedding portrait" },
      { image: "/media/pre-wedding/e83a3f4238bcfb613cc4bc9af0afc09e.jpg", alt: "Couple in a quiet pre-wedding moment" },
      { image: "/media/pre-wedding/60e604631204ba34cc9be228bc17069e.jpg", alt: "Couple photographed outdoors before their wedding" },
    ],
  },
  {
    id: "engagement", number: "03", title: "Engagement photography", label: "The promise",
    description: "Vivid coverage of the rituals, people and small exchanges that begin a new chapter.", heading: "The promise and the people around it.", story: "Engagement celebrations bring families, traditions and anticipation together. We pay attention to the ceremony as well as the exchanges happening around it.",
    image: "/media/wedding/42c007ed4f0084981ae1da032a67425d.jpg", imageAlt: "Couple photographed during an engagement celebration",
    gallery: [
      { image: "/media/wedding/42c007ed4f0084981ae1da032a67425d.jpg", alt: "Engagement celebration portrait" },
    ],
  },
  {
    id: "baby-shower", number: "04", title: "Baby shower photography", label: "A new chapter",
    description: "Warm, natural photography for the people gathering around an arrival worth celebrating.", heading: "A gathering full of anticipation.", story: "The preparations, family portraits and conversations all form part of this chapter. We document the gathering with care for the little details and the people sharing it.",
    image: "/media/baby shower/ad732c03f9ca47ee36f4268ba4b1891a.jpg", imageAlt: "Baby shower celebration portrait",
    gallery: [
      { image: "/media/baby shower/eaa1a190673471e1c51624d01cc8ac27.jpg", alt: "Baby shower celebration detail" },
      { image: "/media/baby shower/dd0487cab18262b422c5e5d435c4f8d6.jpg", alt: "Baby shower guests gathered together" },
      { image: "/media/baby shower/43f539a856a8b66db51a66be6664adc5.jpg", alt: "Baby shower celebration moment" },
    ],
  },
  {
    id: "other-occasions", number: "05", title: "Other occasions", label: "Milestones, considered",
    description: "Thoughtful photography for the celebrations and achievements that deserve to be held onto.", heading: "Make space for your milestone.", story: "Every occasion has its own pace and personality. Tell us what you are planning, and we can discuss a photography approach that fits the occasion.",
    image: "/media/baby shower/43f539a856a8b66db51a66be6664adc5.jpg", imageAlt: "Milestone celebration portrait",
    gallery: [],
  },
];
