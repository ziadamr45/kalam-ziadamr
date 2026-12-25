import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import SavedClient from "./saved-client";

export const metadata: Metadata = {
  title: "قراءاتي المحفوظة",
  robots: { index: false, follow: false },
};

export default function SavedPage() {
  return (
    <>
      <SiteHeader />
      <SavedClient />
      <SiteFooter />
    </>
  );
}
