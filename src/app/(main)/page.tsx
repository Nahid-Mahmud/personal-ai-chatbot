import About from "@/components/home/About";
import CtaSection from "@/components/home/CtaSection";
import Features from "@/components/home/Features";
import HeroSection from "@/components/home/HeroSection";
import WhyChooseUs from "@/components/home/WhyChooseUs";

export default function HomePage() {
  return (
    <div className="bg-background text-foreground">
      <HeroSection />
      <Features />
      <About />
      <WhyChooseUs />
      <CtaSection />
    </div>
  );
}
