import { SiteFooter } from "@/components/site/Site";

/** Public website: each page renders its own header (the landing page adds an announcement above it). */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </>
  );
}
