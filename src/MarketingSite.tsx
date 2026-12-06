import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  House,
  Wallet,
  CircleHelp,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Menu,
  X,
  Eye,
  HelpCircle,
} from "lucide-react";
import { useState } from "react";
import { CHECKLIST } from "./types";
import { HeroScene, Marquee } from "./Art";

type Props = { path: string };

function Brand() {
  return (
    <a className="site-brand" href="/" aria-label="Good Ground home">
      <span className="site-brand-mark">
        <House size={20} />
      </span>
      <span>
        <b>Good Ground</b>
      </span>
    </a>
  );
}
function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Brand />
        <button
          className="site-menu-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={open ? "site-nav site-nav-open" : "site-nav"}>
          <a href="/#how-it-works" onClick={() => setOpen(false)}>
            How it works
          </a>
          <a href="/#what-you-can-check" onClick={() => setOpen(false)}>
            What you can check
          </a>
          <a href="/#questions" onClick={() => setOpen(false)}>
            FAQs
          </a>
          <a
            className="site-nav-cta"
            href="/app?start=property"
            onClick={() => setOpen(false)}
          >
            Open your workspace <ArrowRight size={16} />
          </a>
        </nav>
      </div>
    </header>
  );
}
function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-main">
        <div className="site-footer-brand">
          <Brand />
          <p>
            A clearer way to assess a place, understand the costs, and make your next move.
          </p>
        </div>
        <div className="site-footer-links">
          <div>
            <b>Explore</b>
            <a href="/#how-it-works">How it works</a>
            <a href="/inspection-checklist">Inspection checklist</a>
            <a href="/app?start=property">Open your workspace</a>
          </div>
          <div>
            <b>Information</b>
            <a href="/contact">Contact</a>
            <a href="/privacy">Privacy policy</a>
            <a href="/terms">Terms of use</a>
          </div>
        </div>
      </div>
      <div className="site-footer-bottom">
        <span>© {new Date().getFullYear()} Good Ground</span>
        <span>Make a better move.</span>
        <span className="site-footer-disclaimer">
          Not a property safety certification or legal service.
        </span>
      </div>
      <div className="site-footer-ghost" aria-hidden="true">Good Ground</div>
    </footer>
  );
}
function Landing() {
  const checkCount = CHECKLIST.flatMap((section) => section.items).length;
  const steps = [
    { tone: "peach", icon: <House size={28} />, title: "Add the place", text: "Record the address, rent, property type and viewing date. Start with what you already know.", href: "/app?start=property", cta: "Add a property" },
    { tone: "sky", icon: <ClipboardCheck size={28} />, title: "Look closely", text: "Work through practical checks, flag concerns, save photos and keep follow-up questions together.", href: "#what-you-can-check", cta: "See the checks" },
    { tone: "butter", icon: <Wallet size={28} />, title: "Count the cost", text: "Separate rent, upfront payments, refundable deposits and recurring charges, then test them against a budget.", href: "/app?view=costs", cta: "Open costs" },
    { tone: "lilac", icon: <SlidersHorizontal size={28} />, title: "Compare calmly", text: "Set your options side by side with what you observed, what it costs and what still needs an answer.", href: "/app?view=compare", cta: "Compare places" },
  ];
  const principles = [
    { tone: "peach", icon: <Eye size={26} />, title: "Evidence, not scores", text: "There is no opaque property score. You see what you recorded and what is still unknown." },
    { tone: "sky", icon: <HelpCircle size={26} />, title: "Unchecked is not a pass", text: "Anything you could not verify stays marked as unknown. It is never quietly counted as okay." },
    { tone: "lilac", icon: <ShieldCheck size={26} />, title: "Uncertainty stays visible", text: "Checklists and matches help you notice things. They do not certify a property, a person or a document." },
  ];
  return (
    <>
      <SiteHeader />
      <main className="marketing-page">
        <section className="hero-section">
          <div className="hero-card">
            <div className="hero-copy">
              <span className="hero-eyebrow">
                <Sparkles size={15} /> Housing decisions, made clearer
              </span>
              <h1>
                Make a better move, <em>with the full picture.</em>
              </h1>
              <p className="hero-description">
                Compare the real cost of a place, keep your observations and unanswered questions together, and make a decision you can stand behind.
              </p>
              <div className="hero-actions">
                <a className="pill-button" href="/app?start=property">
                  Add a property{" "}
                  <span className="pill-arrow">
                    <ArrowRight size={18} />
                  </span>
                </a>
                <a className="site-text-link" href="#how-it-works">
                  See how it works
                </a>
              </div>
            </div>
            <HeroScene />
            <div className="float-chip chip-a">
              <span>
                <CheckCircle2 size={20} />
              </span>
              <div>
                <b>Viewing checklist</b>
                <small>{checkCount} practical things to check</small>
              </div>
            </div>
            <div className="float-chip chip-b">
              <span>
                <Wallet size={20} />
              </span>
              <div>
                <b>Cost breakdown</b>
                <small>Rent, fees and deposits</small>
              </div>
            </div>
          </div>
        </section>

        <Marquee items={["Notice the details", "Ask the questions", "Count the cost", "Keep the evidence", "Compare calmly", "Take your time"]} />

        <section className="section-how" id="how-it-works">
          <div className="section-intro centered">
            <span className="section-eyebrow">A simple process</span>
            <h2>
              From viewing to a <em>clearer decision.</em>
            </h2>
            <p>Use it while you are at the property, then come back to your notes when you have room to think.</p>
          </div>
          <div className="steps-grid">
            {steps.map((step, index) => (
              <a className={"step-card tone-" + step.tone} href={step.href} key={step.title}>
                <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="step-icon">{step.icon}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <span className="step-more">
                  {step.cta}
                  <span>
                    <ArrowRight size={18} />
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="feature-section" id="what-you-can-check">
          <div className="feature-copy">
            <span className="section-eyebrow">More than a quick look</span>
            <h2>
              Remember the things that are <em>easy to miss.</em>
            </h2>
            <p>When you are viewing a place, there is a lot to take in. A guided checklist gives each part of the decision some attention.</p>
            <ul className="feature-list">
              <li>
                <CheckCircle2 size={22} />
                <span>
                  <b>Building and utilities</b>
                  <small>Visible cracks, damp, water flow, drainage, sockets and ventilation.</small>
                </span>
              </li>
              <li>
                <CheckCircle2 size={22} />
                <span>
                  <b>Surroundings and daily life</b>
                  <small>Noise, mobile reception, access roads and signs of poor drainage.</small>
                </span>
              </li>
              <li>
                <CheckCircle2 size={22} />
                <span>
                  <b>Questions before payment</b>
                  <small>Fees, tenancy terms, repair promises, receipts and who receives payment.</small>
                </span>
              </li>
            </ul>
            <a className="site-text-link" href="/inspection-checklist">
              Explore the inspection checklist <ArrowRight size={16} />
            </a>
          </div>
          <div className="feature-stage">
            <div className="checklist-mockup">
              <div className="mockup-top">
                <div>
                  <span className="mockup-kicker">PROPERTY INSPECTION</span>
                  <h3>Viewing checklist</h3>
                </div>
                <span className="mockup-count">01 / 04</span>
              </div>
              <div className="mockup-progress">
                <span />
              </div>
              <p className="mockup-progress-label">A few checks to guide your walkthrough</p>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <House size={19} />
                </span>
                <div>
                  <b>Visible cracks or damp</b>
                  <small>Look at corners, ceilings and window edges.</small>
                </div>
                <span className="mock-status">Check</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <Wallet size={19} />
                </span>
                <div>
                  <b>Water supply and pressure</b>
                  <small>Run taps and ask how reliable it is.</small>
                </div>
                <span className="mock-status">Check</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <b>Fees and payment details</b>
                  <small>Request a written breakdown before paying.</small>
                </div>
                <span className="mock-status">Ask</span>
              </div>
              <div className="mockup-bottom">
                <span>
                  <CircleHelp size={17} /> Unknown is not the same as okay.
                </span>
                <ArrowRight size={18} />
              </div>
            </div>
          </div>
        </section>

        <section className="feature-section reverse" id="made-for-this-property">
          <div className="feature-copy">
            <span className="section-eyebrow">Made for this property</span>
            <h2>
              A checklist that fits <em>the place you are viewing.</em>
            </h2>
            <p>
              Tell the app which floor the flat is on, how water and power are supplied, and what matters most to you. It suggests extra checks and questions for that property.
            </p>
            <p style={{ marginTop: 18 }}>
              Review the suggestions, add the ones you want, and leave out the rest. They come from a built-in set of rules and what you enter, and they stay in your browser.
            </p>
          </div>
          <div className="feature-stage cool">
            <div className="checklist-mockup">
              <div className="mockup-top">
                <div>
                  <span className="mockup-kicker">SUGGESTED CHECKS</span>
                  <h3>For a top-floor flat</h3>
                </div>
                <span className="mockup-count">2 suggested</span>
              </div>
              <div className="mock-check" style={{ marginTop: 24 }}>
                <span className="mock-check-icon">
                  <House size={19} />
                </span>
                <div>
                  <b>Ask about roof leaks and ceiling repairs</b>
                  <small>Look for stains, sagging or peeling paint on ceilings.</small>
                </div>
                <span className="mock-status">Check</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <Wallet size={19} />
                </span>
                <div>
                  <b>Understand shared meter billing</b>
                  <small>Ask how each household’s share is calculated.</small>
                </div>
                <span className="mock-status">Ask</span>
              </div>
              <div className="mockup-bottom">
                <span>
                  <Check size={17} /> You choose which suggestions to add.
                </span>
                <ArrowRight size={18} />
              </div>
            </div>
          </div>
        </section>

        <section className="numbers">
          <div className="numbers-copy">
            <span className="section-eyebrow">Make the details count</span>
            <h2>
              Choose with the <em>full picture</em> in view.
            </h2>
            <p>
              A property can look right on the day and still leave important questions unanswered. Keep your observations, costs and follow-ups together so you can weigh each option more clearly.
            </p>
          </div>
          <div className="numbers-stage">
            <div className="numbers-card">
              <h3>What you get in every workspace</h3>
              <div className="numbers-row">
                <div>
                  <strong>{checkCount}</strong>
                  <span>guided checks to work through</span>
                </div>
                <div>
                  <strong>{CHECKLIST.length}</strong>
                  <span>sections, from the building to the paperwork</span>
                </div>
                <div>
                  <strong>0</strong>
                  <span>accounts needed to get started</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="principles">
          <div className="section-intro centered">
            <span className="section-eyebrow">How we think about it</span>
            <h2>
              Honest about what <em>it can’t see.</em>
            </h2>
          </div>
          <div className="principles-grid">
            {principles.map((item) => (
              <article className={"principle-card tone-" + item.tone} key={item.title}>
                <span>{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="questions-section" id="questions">
          <div>
            <span className="section-eyebrow">Good to know</span>
            <h2>
              Questions, <em>answered.</em>
            </h2>
            <p>Clear expectations make for better decisions.</p>
          </div>
          <div className="faq-list">
            <details>
              <summary>Does Good Ground find properties for me?</summary>
              <p>No. It helps you assess and compare places you’ve already found. It is not a property marketplace or agent directory.</p>
            </details>
            <details>
              <summary>Does it verify a landlord or certify a property as safe?</summary>
              <p>No. It helps you organise observations and questions. It cannot verify identity, ownership, authority to rent, or hidden building defects.</p>
            </details>
            <details>
              <summary>What costs can I record?</summary>
              <p>You can record rent, one-off fees, refundable deposits, and recurring charges, then compare the monthly total with your housing budget.</p>
            </details>
            <details>
              <summary>Can I compare more than one property?</summary>
              <p>Yes. Add multiple properties, record what you learn about each one, and open the comparison view in the app.</p>
            </details>
            <details>
              <summary>Where is my information stored?</summary>
              <p>
                Your records are saved in the browser you use, and you do not need an account. They do not move between devices automatically. You can download a backup file at any time and restore it later or on another device.
              </p>
            </details>
          </div>
        </section>

        <section className="closing-cta">
          <div className="closing-cta-art" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div>
            <span className="section-eyebrow">Your next viewing</span>
            <h2>
              Go in with <em>better questions.</em>
            </h2>
            <p>Make room to notice the details before you make a commitment.</p>
            <a className="site-button site-button-light" href="/app?start=property">
              Start your shortlist <ArrowRight size={18} />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function ChecklistPage() {
  const [responses, setResponses] = useState<
    Record<string, "checked" | "concern">
  >({});
  const items = CHECKLIST.flatMap((section) => section.items);
  const answered = Object.keys(responses).length;
  const concerns = Object.values(responses).filter(
    (value) => value === "concern",
  ).length;
  function setResponse(id: string, status: "checked" | "concern") {
    setResponses((current) => {
      const next = { ...current };
      if (next[id] === status) delete next[id];
      else next[id] = status;
      return next;
    });
  }
  return (
    <>
      <SiteHeader />
      <main className="checklist-page">
        <a className="legal-back" href="/">
          <ArrowRight size={15} /> Back to home
        </a>
        <section className="checklist-page-hero">
          <span className="section-eyebrow">YOUR VIEWING COMPANION</span>
          <h1>
            A checklist for looking <em>a little closer.</em>
          </h1>
          <p>
            Work through the property one section at a time. Mark what you have
            checked, flag what needs follow-up, and leave anything you could not
            verify unanswered.
          </p>
          <div className="checklist-page-actions">
            <a
              className="site-button site-button-primary"
              href="/app?start=property"
            >
              Save this to a property <ArrowRight size={17} />
            </a>
            <span>16 practical checks · No safety score</span>
          </div>
        </section>
        <section className="checklist-live-summary">
          <div>
            <span>CHECKS RECORDED</span>
            <strong>
              {answered} <small>of {items.length}</small>
            </strong>
          </div>
          <div>
            <span>NEEDS FOLLOW-UP</span>
            <strong className="checklist-concern-total">{concerns}</strong>
          </div>
          <div className="checklist-live-progress">
            <div className="mockup-progress">
              <span style={{ width: (answered / items.length) * 100 + "%" }} />
            </div>
            <p>
              {answered === items.length
                ? "You have responded to every item. Review your concerns before deciding."
                : "Your progress updates as you mark each item."}
            </p>
          </div>
          <button
            className="checklist-reset"
            onClick={() => setResponses({})}
            disabled={!answered}
          >
            Reset
          </button>
        </section>
        <div className="checklist-page-notice">
          <CircleHelp size={19} />
          <p>
            <b>Not checked is not the same as okay.</b> This checklist helps
            organise your observations. It cannot identify hidden defects,
            verify ownership, or certify a property as safe.
          </p>
        </div>
        <div className="checklist-page-sections">
          {CHECKLIST.map((section, index) => {
            const sectionAnswered = section.items.filter(
              (item) => responses[item.id],
            ).length;
            return (
              <section className="checklist-page-section" key={section.section}>
                <div className="checklist-page-section-head">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h2>{section.section}</h2>
                    <p>
                      {sectionAnswered} of {section.items.length} responded
                    </p>
                  </div>
                </div>
                <div className="checklist-page-items">
                  {section.items.map((item) => {
                    const response = responses[item.id];
                    return (
                      <article
                        className={
                          "checklist-page-item " +
                          (response === "checked"
                            ? "item-is-checked"
                            : response === "concern"
                              ? "item-is-concern"
                              : "")
                        }
                        key={item.id}
                      >
                        <div className="checklist-page-item-copy">
                          <h3>{item.label}</h3>
                          <p>{item.help}</p>
                        </div>
                        <div className="checklist-page-item-actions">
                          <button
                            className={
                              response === "checked" ? "picked-check" : ""
                            }
                            aria-pressed={response === "checked"}
                            onClick={() => setResponse(item.id, "checked")}
                          >
                            <Check size={15} /> Checked
                          </button>
                          <button
                            className={
                              response === "concern" ? "picked-concern" : ""
                            }
                            aria-pressed={response === "concern"}
                            onClick={() => setResponse(item.id, "concern")}
                          >
                            <CircleHelp size={15} /> Follow up
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
        <section className="checklist-page-end">
          <div>
            <span className="section-eyebrow">WHEN YOU’RE DONE</span>
            <h2>Keep the details with the property.</h2>
            <p>
              Create a property record to save your responses alongside photos,
              costs, and questions. This quick checklist page is a working
              walkthrough; its selections are not saved to a property.
            </p>
          </div>
          <a
            className="site-button site-button-primary"
            href="/app?start=property"
          >
            Start with a property <ArrowRight size={17} />
          </a>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function LegalPage({ path }: { path: string }) {
  const privacy = path === "/privacy";
  const terms = path === "/terms";
  const title = privacy ? "Privacy policy" : terms ? "Terms of use" : "Contact";
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <a className="legal-back" href="/">
          <ArrowRight size={15} /> Back to home
        </a>
        <span className="section-eyebrow">GOOD GROUND</span>
        <h1>{title}</h1>
        <p className="legal-updated">Last updated: 11 October 2026</p>
        {privacy ? (
          <>
            <p className="legal-lead">
              This page explains how the current version of Good Ground
              handles information you enter into the app.
            </p>
            <h2>Information you enter</h2>
            <p>
              You may enter property names and addresses, rent and fee details,
              inspection responses, notes, questions, and photos. These records
              are stored in your browser on the device you are using.
            </p>
            <h2>Where your records are stored</h2>
            <p>
              Your property details, inspection notes, costs, and photos are
              saved in the browser you use. You can use the app without creating
              an account. Records do not automatically move between devices.
            </p>
            <p>
              You can download a backup or restore records from a backup file.
              Keep downloaded files somewhere private, as they may contain
              personal notes, property details, and photos. You can remove
              records from the app using its data controls.
            </p>
            <h2>Website services</h2>
            <p>
              The website uses Google Fonts and is hosted by Vercel. These
              providers may receive basic technical information when your
              browser loads the site. The app does not use analytics to track
              how you use it.
            </p>
            <h2>Your choices</h2>
            <p>
              Only record information you are comfortable keeping in the app.
              You can export a copy of your records or delete them from the
              browser using the app's data controls. If additional backup
              options become available, information about them will be provided
              before you choose to use them.
            </p>
            <h2>Privacy rights and concerns</h2>
            <p>
              Depending on applicable law and the circumstances, you may have
              rights to request information about processing and to seek access,
              correction, deletion, restriction, or objection. You can manage
              the property records saved in your browser through the app,
              including exporting a backup or deleting all local records. For
              questions about website-level data, contact us using the details
              below. You can also find information about data protection rights
              through the{" "}
              <a href="https://ndpc.gov.ng/" target="_blank" rel="noreferrer">
                Nigeria Data Protection Commission
              </a>
              .
            </p>
            <h2>Changes and contact</h2>
            <p>
              This policy may change as the product develops. It is a
              plain-language description of how the app works, not legal advice
              and not a statement that the product meets any specific data
              protection law. Contact details will be published here before launch.
            </p>
          </>
        ) : terms ? (
          <>
            <p className="legal-lead">
              Good Ground is a decision-support tool for people considering
              residential rentals. By using it, you agree to these terms.
            </p>
            <h2>Informational use only</h2>
            <p>
              The app helps you organise observations, questions, evidence, and
              cost estimates. It does not provide property inspection,
              engineering, legal, financial, or real-estate agency services.
            </p>
            <h2>No verification or guarantee</h2>
            <p>
              The app does not verify landlords, agents, ownership, authority to
              rent, documents, payment recipients, or property safety. A
              checklist response is based on your own observations and is not a
              professional assessment. The absence of a recorded concern does
              not mean a property is safe or suitable.
            </p>
            <h2>Your decisions and records</h2>
            <p>
              You are responsible for checking information independently,
              seeking qualified advice when appropriate, and deciding whether to
              proceed with a rental. You are responsible for the accuracy of the
              records you enter and for keeping exported backup files secure.
            </p>
            <h2>Availability and limitations</h2>
            <p>
              The app is provided on an “as available” basis. Features may
              change, and local browser data may be lost due to device, browser,
              or storage issues. Do not rely on the app as the only copy of
              important information.
            </p>
            <h2>Acceptable use</h2>
            <p>
              Do not use the app unlawfully or to store information you do not
              have permission to collect. These terms may be updated as the
              product develops.
            </p>
            <h2>Contact</h2>
            <p>
              Contact details will be published here before launch.
            </p>
          </>
        ) : (
          <>
            <p className="legal-lead">
              Questions or feedback about Good Ground?
            </p>
            <p>
              Contact details will be published here before launch.
            </p>
            <p>
              Good Ground helps you organise your own research and records. It does not
              provide property verification, legal advice, or professional
              building inspections.
            </p>
            <div className="contact-cta">
              <a className="site-button site-button-primary" href="/app?start=property">Open your workspace <ArrowRight size={17} /></a>
              
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
export default function MarketingSite({ path }: Props) {
  if (path === "/app" || path.startsWith("/app/")) return <div />;
  if (path === "/inspection-checklist") return <ChecklistPage />;
  if (path === "/privacy" || path === "/terms" || path === "/contact")
    return <LegalPage path={path} />;
  return <Landing />;
}
