/** Business plans, shown on /for-business#pricing and in Billing. Payments are not switched on: nothing is charged. */
export const PLANS: {
  id: "starter" | "growth" | "enterprise";
  name: string;
  price: string;
  per: string;
  blurb: string;
  items: string[];
  cta: { label: string; href: string };
  featured?: boolean;
}[] = [
  {
    id: "starter",
    name: "Starter",
    price: "₦0",
    per: "while payments are being set up",
    blurb: "Everything you need to start.",
    items: ["Claim your registrations and add reference photos", "Reports inbox and confirm counterfeits", "API keys and webhooks", "Invite your team"],
    cta: { label: "Create a business account", href: "/business/sign-up" },
  },
  {
    id: "growth",
    name: "Growth",
    price: "₦150,000",
    per: "per month, planned",
    blurb: "Planned for brands with a growing catalogue.",
    items: ["Everything in Starter", "Insights by market, not just state", "Bulk reference upload", "Priority moderation"],
    cta: { label: "Start on Starter", href: "/business/sign-up" },
    featured: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Talk to us",
    per: "",
    blurb: "For large manufacturers and regulators.",
    items: ["Everything in Growth", "Data sharing with NAFDAC", "Single sign-on and audit log", "Dedicated support"],
    cta: { label: "Contact us", href: "/about#contact" },
  },
];
