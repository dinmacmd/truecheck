import type { Metadata } from "next";
import { Page } from "@/components/layout/AppShell";
import { PhotosBody } from "./PhotosBody";

export const metadata: Metadata = { title: "Add photos · TrueCheck" };

export default function GuidedPhotosPage() {
  return (
    <Page>
      <PhotosBody />
    </Page>
  );
}
