import Footer from "@/components/home/Footer";
import HomePageHeader from "@/components/home/HomePageHeader";
import React from "react";

function HomePageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-background text-foreground">
      <HomePageHeader />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default HomePageLayout;
