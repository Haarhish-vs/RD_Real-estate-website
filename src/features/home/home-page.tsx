import Image from "next/image";
import { ArrowDown, ArrowUpRight, Compass, House, Map, PenTool, Ruler } from "lucide-react";
import { PropertyExplorer } from "@/features/projects/property-explorer";
import { SiteHeader } from "@/components/navigation/site-header";

const processSteps = [
  {
    number: "01",
    title: "Listen",
    text: "Start with your priorities, the site and the way you want to live.",
  },
  {
    number: "02",
    title: "Plan",
    text: "Shape the brief into a considered home or property plan.",
  },
  {
    number: "03",
    title: "Build",
    text: "Move from an agreed plan into a clear construction journey.",
  },
  {
    number: "04",
    title: "Welcome home",
    text: "Review the finished work and prepare for the next chapter.",
  },
];

export function HomePage() {
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hello RD HOMES, I would like to enquire about Momitha Avenue.")}`
    : null;

  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero-section" id="home" aria-labelledby="hero-title">
          <div className="hero-heading">
            <span className="eyebrow">Real estate · Construction · Developers</span>
            <h1 id="hero-title">A place to begin.</h1>
            <p>Discover Momitha Avenue from a new perspective.</p>
          </div>
          <PropertyExplorer />
          <a className="hero-scroll" href="#project">
            <span>Explore RD HOMES</span>
            <ArrowDown size={15} aria-hidden="true" />
          </a>
        </section>

        <section className="project-section content-section" id="project" aria-labelledby="project-title">
          <div className="section-kicker">
            <span>01</span>
            <span>Featured development</span>
          </div>
          <div className="project-story-grid">
            <div className="project-story-copy">
              <span className="eyebrow">Momitha Avenue</span>
              <h2 id="project-title">A thoughtful layout. A world of possibility.</h2>
              <p>
                Explore the 25-plot Momitha Avenue layout in the interactive model above. Plot areas
                shown in the selector are transcribed from the supplied brochure; units and current
                availability have not been independently verified.
              </p>
              <a className="text-link" href="#explore">
                Return to the masterplan <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <div className="project-facts">
                <div>
                  <strong>25</strong>
                  <span>plots in the reference layout</span>
                </div>
                <div>
                  <strong>01</strong>
                  <span>featured development</span>
                </div>
              </div>
            </div>
            <div className="brochure-card">
              <Image
                src="/brochure/brochure.jpeg"
                alt="Supplied Momitha Avenue brochure plan and plot area table"
                width={1124}
                height={690}
                sizes="(max-width: 760px) 100vw, 48vw"
              />
              <span className="image-caption">
                <Compass size={14} aria-hidden="true" />
                Brochure reference · layout is conceptual, not survey-approved
              </span>
            </div>
          </div>
        </section>

        <section className="services-section content-section" id="services" aria-labelledby="services-title">
          <div className="section-kicker">
            <span>02</span>
            <span>What we do</span>
          </div>
          <div className="section-heading-row">
            <div>
              <span className="eyebrow">From land to living</span>
              <h2 id="services-title">A more considered way to build.</h2>
            </div>
            <p>
              Real estate, construction and development brought together under the RD HOMES name.
            </p>
          </div>
          <div className="service-grid">
            <article className="service-card">
              <span className="service-icon"><Map size={19} aria-hidden="true" /></span>
              <span className="service-index">01 / PROPERTY</span>
              <h3>Find your place</h3>
              <p>Explore the Momitha Avenue layout and review the brochure-listed plot areas.</p>
              <a href="#explore" aria-label="Explore Momitha Avenue plots">
                Explore plots <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
            <article className="service-card">
              <span className="service-icon"><House size={19} aria-hidden="true" /></span>
              <span className="service-index">02 / CONSTRUCTION</span>
              <h3>Build with intention</h3>
              <p>Bring your home-building brief forward for a considered conversation.</p>
              <a href="#contact" aria-label="Discuss a construction project">
                Discuss a project <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
            <article className="service-card">
              <span className="service-icon"><PenTool size={19} aria-hidden="true" /></span>
              <span className="service-index">03 / HOUSE DESIGN</span>
              <h3>Make space for life</h3>
              <p>Start shaping the spaces, routines and details that make a house your own.</p>
              <a href="#design" aria-label="Explore house design">
                Explore design <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
          </div>
        </section>

        <section className="design-section content-section" id="design" aria-labelledby="design-title">
          <div className="section-kicker">
            <span>03</span>
            <span>House design</span>
          </div>
          <div className="design-grid">
            <div className="design-illustration" aria-hidden="true">
              <div className="drawing-label">A HOME, DRAWN AROUND YOU</div>
              <svg viewBox="0 0 640 440" role="presentation">
                <path d="M92 223 318 67l229 156" />
                <path d="M145 201v171h347V201" />
                <path d="M268 372V244h99v128" />
                <path d="M183 242h55v60h-55zM396 242h55v60h-55z" />
                <path d="M118 388h403M78 405h485" />
                <path d="M310 68V35h23v17" />
                <path d="M123 188 318 53l191 135" />
                <path d="M75 220h45M505 220h51" />
              </svg>
              <span className="drawing-caption">Concept sketch · illustrative only</span>
            </div>
            <div className="design-copy">
              <span className="eyebrow">Spaces shaped around real life</span>
              <h2 id="design-title">A home should feel like yours before the first brick.</h2>
              <p>
                Good design begins with the people who will live there. Share what matters to you,
                and start a conversation about a home that fits your way of living.
              </p>
              <ul className="design-points">
                <li><Ruler size={17} aria-hidden="true" /> A clear brief before the details</li>
                <li><Compass size={17} aria-hidden="true" /> Thoughtful planning for the site</li>
                <li><House size={17} aria-hidden="true" /> Spaces with everyday purpose</li>
              </ul>
              <a className="button button-outline" href="#contact">
                Start with a conversation <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <section className="process-section content-section" aria-labelledby="process-title">
          <div className="section-kicker">
            <span>04</span>
            <span>A considered process</span>
          </div>
          <div className="section-heading-row">
            <div>
              <span className="eyebrow">From first thought to finished home</span>
              <h2 id="process-title">Four steps. One clear direction.</h2>
            </div>
            <p>A simple starting point for the conversations that shape a home.</p>
          </div>
          <ol className="process-grid">
            {processSteps.map((step) => (
              <li key={step.number}>
                <span className="process-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="about-section content-section" aria-labelledby="about-title">
          <div className="about-mark">
            <Image
              src="/images/branding/rdhomelogo.jpg"
              alt=""
              width={390}
              height={260}
              sizes="(max-width: 760px) 72vw, 32vw"
            />
          </div>
          <div className="about-copy">
            <span className="eyebrow">RD HOMES</span>
            <h2 id="about-title">Real estate. Construction. Developers.</h2>
            <p>
              RD HOMES brings these disciplines together with a focus on the place you want to call
              home. Begin with a project, a plot or simply an idea.
            </p>
            <a className="text-link" href="#contact">
              Get in touch <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="gallery-section content-section" aria-labelledby="gallery-title">
          <div className="section-kicker">
            <span>05</span>
            <span>Project reference</span>
          </div>
          <div className="gallery-grid">
            <div className="gallery-copy">
              <span className="eyebrow">Momitha Avenue</span>
              <h2 id="gallery-title">The original plan, kept close.</h2>
              <p>
                The brochure remains the reference for the areas shown in the interactive layout.
                The 3D plot geometry is a visual interpretation and is not survey-approved.
              </p>
              <a className="text-link" href="/brochure/brochure.jpeg" target="_blank" rel="noreferrer">
                View brochure image <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
            <div className="gallery-image">
              <Image
                src="/brochure/brochure.jpeg"
                alt="Momitha Avenue brochure site plan"
                width={1124}
                height={690}
                sizes="(max-width: 760px) 100vw, 58vw"
              />
            </div>
          </div>
        </section>

        <section className="contact-section content-section" id="contact" aria-labelledby="contact-title">
          <div className="contact-orbit" aria-hidden="true" />
          <div className="contact-copy">
            <span className="eyebrow">Your next chapter starts here</span>
            <h2 id="contact-title">Let’s talk about what you’re looking for.</h2>
            <p>Ask about Momitha Avenue, home construction or a design conversation.</p>
          </div>
          <div className="contact-actions">
            {whatsappHref ? (
              <a className="button button-gold" href={whatsappHref} target="_blank" rel="noreferrer">
                Continue on WhatsApp <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ) : (
              <span className="button button-disabled" aria-disabled="true">
                WhatsApp contact to be configured
              </span>
            )}
            <span className="contact-note">
              {whatsappHref
                ? "Opens a new WhatsApp conversation."
                : "A verified contact number has not been supplied yet."}
            </span>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-brand" href="#home">RD HOMES</a>
        <span>Real estate · Construction · Developers</span>
        <a href="#home">Back to top <ArrowUpRight size={14} aria-hidden="true" /></a>
      </footer>
    </>
  );
}
