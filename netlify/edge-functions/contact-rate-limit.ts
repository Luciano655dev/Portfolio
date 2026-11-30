export default async function contactRateLimit() {
  // Returning without a response continues to the Next.js route handler.
}

export const config = {
  path: "/api/contact",
  rateLimit: {
    windowLimit: 3,
    windowSize: 180,
    aggregateBy: ["ip", "domain"],
  },
};
