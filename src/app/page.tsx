import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { ScrollExperience } from "@/components/home/ScrollExperience";
import { SiteHeader } from "@/components/home/SiteHeader";
import { ServicesExperience } from "@/components/home/ServicesExperience";
import { BookingForm } from "@/components/home/BookingForm";
import { SelectedWorkGallery } from "@/components/home/SelectedWorkGallery";
import { getPublishedWork } from "@/lib/content/selectedWork";
import { HeroSection } from "@/components/home/HeroSection";
import { getPublishedHero } from "@/lib/content/hero";
import { AdminModeProvider } from "@/components/admin/AdminModeProvider";
import { HomeLoadExperience, HomeReady } from "@/components/loader/HomeLoadExperience";
import { FeaturedStorySection } from "@/components/home/FeaturedStorySection";
import { getPublishedFeaturedStory } from "@/lib/content/featuredStory";

export const instant = false;

export default function Home() {
  return <HomeLoadExperience><Suspense fallback={null}><HomeContent /></Suspense></HomeLoadExperience>;
}

async function HomeContent() {
  await connection();
  const hero = await getPublishedHero().catch(() => null);
  const work = await getPublishedWork().catch(() => null);
  const featured = await getPublishedFeaturedStory().catch(() => null);
  return <AdminModeProvider><ScrollExperience><main id="home">
    <SiteHeader />
    {hero ? <HeroSection published={hero} /> : <section className="hero hero-loading" aria-label="Introduction unavailable"><div className="hero-loading-error"><p>The introduction could not be loaded.</p><form action="/"><button type="submit">Try again</button></form></div></section>}
    <div className="curve-transition" aria-hidden="true"><svg viewBox="0 0 1440 1000" preserveAspectRatio="none"><path className="curve-path" d="M0,1000 C360,1000 1080,1000 1440,1000 L1440,1000 L0,1000 Z" /></svg></div>
    {work ? <SelectedWorkGallery published={work} /> : <section className="selected-work" id="work"><p>Selected work is temporarily unavailable.</p></section>}
    {featured && <FeaturedStorySection published={featured} />}
    <ServicesExperience />
    <section className="about" id="about"><div className="about-media"><Image src="/media/pre-wedding/60e604631204ba34cc9be228bc17069e.jpg" alt="Couple photographed outdoors before their wedding" fill sizes="(max-width: 800px) 100vw, 54vw" /></div><div className="about-copy reveal-on-scroll"><p className="eyebrow">03 / About the studio</p><h2>Images that feel<br />like <em>you.</em></h2><p>Meraj Visuals approaches every celebration with an observant presence: close enough to catch what matters, but spacious enough for real moments to unfold.</p><a href="#contact">More about the studio <span>↗</span></a></div></section>
    <section className="films"><div className="films-media"><video autoPlay muted loop playsInline poster="/media/wedding/42c007ed4f0084981ae1da032a67425d.jpg"><source src="/media/hero.mp4" type="video/mp4" /></video><span>Play film <i>↗</i></span></div><div className="films-copy reveal-on-scroll"><p className="eyebrow">04 / Photography films</p><h2>More than a<br />still <em>moment.</em></h2><p>Selected motion work from the celebrations we have been invited to witness.</p></div></section>
    <section className="contact" id="contact">
      <div className="contact-container">
        <div className="contact-info reveal-on-scroll">
          <p className="eyebrow">05 / Make an enquiry</p>
          <h2>Tell us about<br /><em>your day.</em></h2>
          <p>We would love to hear what you&apos;re planning and how you want it to feel.</p>
          <div className="contact-actions">
            <a className="primary-link" href="https://wa.me/919099292884?text=Hello%2C%20I%20would%20like%20to%20enquire%20about%20a%20photoshoot." target="_blank" rel="noreferrer">Start on WhatsApp <span>↗</span></a>
            <a href="mailto:hello@merajvisuals.com">hello@merajvisuals.com</a>
          </div>
          <div className="contact-meta">
            <div className="contact-meta-item">
              <span className="eyebrow">Location</span>
              <p>Based in India · Available worldwide</p>
            </div>
            <div className="contact-meta-item">
              <span className="eyebrow">Direct Contact</span>
              <p>+91 90992 92884 · hello@merajvisuals.com</p>
            </div>
          </div>
        </div>
        <div className="contact-form-wrap reveal-on-scroll">
          <BookingForm />
        </div>
      </div>
      <footer><a className="brand" href="#home"><Image src="/media/Logo/VM Logo.png" alt="" width={23} height={23} /> <span>Meraj Visuals</span></a><nav><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a></nav><span>© 2026 Meraj Visuals</span></footer>
    </section>
  </main><HomeReady /></ScrollExperience></AdminModeProvider>;
}
