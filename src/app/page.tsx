import Image from "next/image";
import { Fragment } from "react";
import { ScrollExperience } from "@/components/home/ScrollExperience";
import { SiteHeader } from "@/components/home/SiteHeader";
import { ServicesExperience } from "@/components/home/ServicesExperience";
import { BookingForm } from "@/components/home/BookingForm";
import { galleryInterludes, selectedProjects } from "@/components/home/siteContent";

export default function Home() {
  return <ScrollExperience><main id="home">
    <SiteHeader />
    <section className="hero" aria-label="Meraj Visuals introduction">
      <video className="hero-media" autoPlay muted loop playsInline poster="/media/wedding/e1888a34369e177eed3672a60777ea06.jpg"><source src="/media/hero2.mp4" type="video/mp4" /></video>
      <div className="hero-overlay" />
      <div className="hero-content"><p className="eyebrow">Meraj Visuals · India</p><h1>Hold on to<br /><em>the feeling.</em></h1><div className="hero-intro"><p>Contemporary wedding photography for the moments that stay with you long after the day.</p><a href="#work">Explore work <span>↓</span></a></div></div>
      <p className="hero-side-note">Wedding · Portrait · Celebration</p>
    </section>
    <div className="curve-transition" aria-hidden="true"><svg viewBox="0 0 1440 1000" preserveAspectRatio="none"><path className="curve-path" d="M0,1000 C360,1000 1080,1000 1440,1000 L1440,1000 L0,1000 Z" /></svg></div>
    <section className="selected-work" id="work">
      <div className="section-heading reveal-on-scroll">
        <p className="eyebrow">01 / Selected work</p>
        <h2>Stories in<br />their own light.</h2>
        <p>A selection of weddings, portraits and celebrations, seen through the moments that make each one distinct.</p>
      </div>
      <div className="project-gallery">
        {selectedProjects.map((project, index) => {
          const interlude = galleryInterludes[index];
          return (
            <Fragment key={`${project.title}-${index}`}>
              <article className={`work-card work-card--${project.shape}`}>
                <div className="work-image">
                  <Image
                    src={project.image}
                    alt={project.alt}
                    fill
                    sizes="(max-width: 600px) 90vw, (max-width: 960px) 66vw, 58vw"
                  />
                </div>
                <div className="work-caption">
                  <div className="work-caption__meta">
                    <span className="work-caption__num">{String(index + 1).padStart(2, "0")}</span>
                    <span className="work-caption__cat">{project.category}</span>
                  </div>
                  <h3 className="work-caption__title">{project.title}</h3>
                  <p className="work-caption__note">{project.caption}</p>
                </div>
              </article>
              {interlude && (
                <aside className="gallery-interlude reveal-on-scroll" aria-label={interlude.eyebrow}>
                  <span className="eyebrow">{interlude.eyebrow}</span>
                  <h3>{interlude.heading}</h3>
                  <p>{interlude.description}</p>
                </aside>
              )}
            </Fragment>
          );
        })}
      </div>
    </section>
    <section className="feature-zoom" aria-label="Wedding photography feature"><div className="feature-zoom__stage"><div className="feature-zoom__image"><Image src="/media/wedding/55d86c64e6d1278d7e7d73faa0d82294.jpg" alt="Wedding couple during their celebration" fill sizes="100vw" priority /></div><div className="feature-zoom__shade" /></div><div className="feature-zoom__content"><p className="eyebrow">Wedding photography</p><h2>Every beginning deserves<br />to be <em>remembered.</em></h2><p>From quiet ceremonies to exuberant celebrations, we document the gestures, details and people that make your wedding unmistakably yours.</p><a href="#contact">Explore wedding stories <span>↗</span></a></div><p className="feature-zoom__counter">06 / A new beginning</p></section>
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
  </main></ScrollExperience>;
}
