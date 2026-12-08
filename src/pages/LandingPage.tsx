import { BentoGrid } from '../components/landing/BentoGrid'
import { EcosystemSection } from '../components/landing/EcosystemSection'
import { Footer } from '../components/landing/Footer'
import { HeroSection } from '../components/landing/HeroSection'
import { HowItWorks } from '../components/landing/HowItWorks'
import { Navbar } from '../components/landing/Navbar'
import { PricingSection } from '../components/landing/PricingSection'

export function LandingPage() {
  return (
    <div className="bg-obsidian-grid min-h-screen text-[#F4F4F5]">
      <Navbar />
      <main>
        <HeroSection />
        <HowItWorks />
        <BentoGrid />
        <EcosystemSection />
        <PricingSection />
      </main>
      <Footer />
    </div>
  )
}
