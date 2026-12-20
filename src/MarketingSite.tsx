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
  Menu,
  X,
  Eye,
  HelpCircle,
} from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import MoveInEstimator from "./MoveInEstimator";
import { CHECKLIST } from "./types";
import { HouseTile, Glyph, Blueprint, Skyline, SurveyRule } from "./Art";
import { Words, useReveal, CountUp } from "./Motion";

type Props = { path: string };

function Brand({ light = false }: { light?: boolean }) {
  return (
    <a className={"site-brand" + (light ? " site-brand-light" : "")} href="/" aria-label="Good Ground home">
      <span className="site-brand-mark">
        <Glyph size={20} />
      </span>
      <b>Good Ground</b>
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
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={open ? "site-nav site-nav-open" : "site-nav"} aria-label="Main">
          <a href="/#how-it-works" onClick={() => setOpen(false)}>
            How it works
          </a>
          <a href="/#what-you-can-check" onClick={() => setOpen(false)}>
            What you can check
          </a>
          <a href="/#move-in-cost" onClick={() => setOpen(false)}>
            Move-in cost
          </a>
          <a href="/inspection-checklist" onClick={() => setOpen(false)}>
            Checklist
          </a>
          <a href="/#questions" onClick={() => setOpen(false)}>
            FAQs
          </a>
          <a className="site-nav-cta" href="/app" onClick={() => setOpen(false)}>
            Open workspace
            <span className="site-nav-cta-arrow">
              <ArrowRight size={16} />
            </span>
          </a>
        </nav>
      </div>
    </header>
  );
}
function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-card on-dark">
        <div className="site-footer-main">
          <div className="sf-brand">
            <Brand light />
            <p>Make a better move. A calm place to inspect a rental, count the real cost and compare your options.</p>
            <a className="sf-cta" href="/app">
              Open workspace
              <span className="site-nav-cta-arrow">
                <ArrowRight size={16} />
              </span>
            </a>
          </div>
          <div className="site-footer-links">
            <div>
              <b>Explore</b>
              <a href="/#how-it-works">How it works</a>
              <a href="/#what-you-can-check">What you can check</a>
              <a href="/#move-in-cost">Move-in calculator</a>
              <a href="/inspection-checklist">Inspection checklist</a>
              <a href="/#questions">FAQs</a>
            </div>
            <div>
              <b>Workspace</b>
              <a href="/app?start=property">Add a property</a>
              <a href="/app?view=costs">Costs</a>
              <a href="/app?view=compare">Compare</a>
            </div>
            <div>
              <b>Information</b>
              <a href="/contact">Contact</a>
              <a href="mailto:hello@findgoodgrounds.com">Email us</a>
              <a href="/privacy">Privacy policy</a>
              <a href="/terms">Terms of use</a>
            </div>
          </div>
        </div>
        <div className="sf-wordmark" aria-hidden="true">Good Ground</div>
        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} Good Ground</span>
          <span className="site-footer-disclaimer">
            Decision support, not a property safety certification or legal service.
          </span>
        </div>
      </div>
    </footer>
  );
}

/** Decorative example of the workspace. Hidden from assistive tech; the text below stands in for it. */
function ProductWindow() {
  return (
    <>
      <p className="sr-only">
        Example of the Good Ground workspace: a saved place, a checklist with some checks answered, and a cost breakdown.
      </p>
      <div className="product" aria-hidden="true">
        <div className="product-bar">
          <i />
          <i />
          <i />
          <b>goodground / example place</b>
        </div>
        <div className="product-body">
          <div className="pm-col pm-place">
            <span className="pm-label">Place</span>
            <h3>Flat on Awolowo Road</h3>
            <p>Ibadan · 2 bed · viewed this week</p>
            <div className="pm-house">
              <HouseTile variant={1} />
            </div>
            <div className="pm-rent">
              <strong>₦1,800,000</strong>
              <span>per year</span>
            </div>
          </div>
          <div className="pm-col pm-checks">
            <span className="pm-label">Inspection</span>
            <div className="pm-ring-row">
              <div className="ring" style={{ "--p": 64 } as CSSProperties}>
                <span>64%</span>
              </div>
              <div>
                <b>Checks answered</b>
                <small>1 concern to look at again</small>
              </div>
            </div>
            <div className="pm-check" style={{ "--k": 0 } as CSSProperties}>
              <span>Water supply and pressure</span>
              <em className="chip chip-ok">Looks okay</em>
            </div>
            <div className="pm-check" style={{ "--k": 1 } as CSSProperties}>
              <span>Visible cracks or damp</span>
              <em className="chip chip-warn">Needs attention</em>
            </div>
            <div className="pm-check" style={{ "--k": 2 } as CSSProperties}>
              <span>Fees and payment details</span>
              <em className="chip chip-idle">Not checked</em>
            </div>
          </div>
          <div className="pm-col pm-cost">
            <span className="pm-label">Cost to move in</span>
            {[
              ["Rent", "₦1,800,000", "100%", false],
              ["Agent fee", "₦180,000", "10%", false],
              ["Legal fee", "₦180,000", "10%", false],
              ["Caution deposit", "₦200,000", "11%", true],
            ].map(([label, amount, width, soft], k) => (
              <div className="pm-line" key={label as string}>
                <div>
                  <span>{label}</span>
                  <b>{amount}</b>
                </div>
                <div className="pm-bar">
                  <i className={soft ? "soft" : ""} style={{ "--w": width, "--k": k } as CSSProperties} />
                </div>
              </div>
            ))}
            <div className="pm-total">
              <span>Cash due at start</span>
              <strong>₦2,360,000</strong>
            </div>
          </div>
        </div>
        <div className="pm-dock">
          <span>
            <House size={18} />
          </span>
          <span className="on">
            <ClipboardCheck size={18} />
          </span>
          <span>
            <Wallet size={18} />
          </span>
          <span>
            <SlidersHorizontal size={18} />
          </span>
          <span>
            <CircleHelp size={18} />
          </span>
        </div>
      </div>
    </>
  );
}

function Landing() {
  useReveal();
  const checkCount = CHECKLIST.flatMap((section) => section.items).length;
  const steps = [
    { icon: <House size={20} />, title: "Add the place", text: "Record the address, rent, property type and viewing date.", href: "/app?start=property", cta: "Add a property" },
    { icon: <ClipboardCheck size={20} />, title: "Look closely", text: "Work through practical checks, flag concerns and save photos.", href: "#what-you-can-check", cta: "See the checks" },
    { icon: <Wallet size={20} />, title: "Count the cost", text: "Separate rent, upfront payments, refundable deposits and recurring charges.", href: "/app?view=costs", cta: "Open costs" },
    { icon: <SlidersHorizontal size={20} />, title: "Compare calmly", text: "Set your options side by side with what you saw and what it costs.", href: "/app?view=compare", cta: "Compare places" },
  ];
  const principles = [
    { icon: <Eye size={20} />, title: "Evidence, not scores", text: "There is no opaque property score. You see what you recorded and what is still unknown." },
    { icon: <HelpCircle size={20} />, title: "Unchecked is not a pass", text: "Anything you could not verify stays marked as unknown. It is never quietly counted as okay." },
    { icon: <ShieldCheck size={20} />, title: "Uncertainty stays visible", text: "Checklists and matches help you notice things. They do not certify a property, a person or a document." },
  ];
  return (
    <>
      <SiteHeader />
      <main className="marketing-page">
        <section className="hero hero-split">
          <div className="hero-copy">
            <h1>
              <Words text="Make a better move," /> <em><Words text="with the full picture." start={4} /></em>
            </h1>
            <p className="hero-description">
              Compare the real cost of a place, keep your observations and unanswered questions together, and decide with confidence.
            </p>
            <div className="hero-actions">
              <a className="pill-button" href="/app?start=property">
                Add a property
                <span className="pill-arrow">
                  <ArrowRight size={16} />
                </span>
              </a>
              <a className="button-secondary" href="/inspection-checklist">
                Preview the checklist
              </a>
            </div>
          </div>
          <div className="ov-visual hero-visual">
            <Blueprint />
            <span className="float-tag tag-a" aria-hidden="true"><i className="dot dot-cobalt" />Water: okay</span>
            <span className="float-tag tag-b" aria-hidden="true"><i className="dot dot-clay" />Damp by the window</span>
            <span className="float-tag tag-c" aria-hidden="true"><b>₦2,360,000</b> cash at start</span>
          </div>
        </section>
        <div className="hero-product">
          <ProductWindow />
        </div>

        <section className="covers" aria-label="What a viewing should cover">
          <p>{checkCount} checks for every viewing</p>
          <div className="marquee">
            {[0, 1].map(copy => (
              <ul key={copy} className="marquee-track" aria-hidden={copy === 1 ? true : undefined}>
                {CHECKLIST.flatMap(section => section.items).map((item, i) => (
                  <li key={item.id} className={"mq-chip mq-" + (i % 5)}>{item.label}</li>
                ))}
              </ul>
            ))}
          </div>
        </section>

        <section className="section-how" id="how-it-works">
          <span className="kicker kicker-cobalt">How it works</span>
          <h2 className="section-title">
            Everything you need to decide on <em>a place</em>
          </h2>
          <div className="steps-grid">
            {steps.map((step, i) => (
              <a className="step-card" href={step.href} key={step.title}>
                <div className="step-top">
                  <span className="step-icon">{step.icon}</span>
                  <span className="step-index">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <span className="step-more">
                  {step.cta} <ArrowRight size={15} />
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="split" id="what-you-can-check">
          <div className="split-copy">
            <h2>
              Remember the things that are <em>easy to miss</em>
            </h2>
            <hr />
            <p>When you are viewing a place, there is a lot to take in. A guided checklist gives each part of the decision some attention.</p>
            <ul className="split-list">
              <li>
                <CheckCircle2 size={20} />
                <span>
                  <b>Building and utilities.</b> Cracks, damp, water flow, drainage, sockets and ventilation.
                </span>
              </li>
              <li>
                <CheckCircle2 size={20} />
                <span>
                  <b>Surroundings and daily life.</b> Noise, mobile reception, access roads and drainage.
                </span>
              </li>
              <li>
                <CheckCircle2 size={20} />
                <span>
                  <b>Questions before payment.</b> Fees, tenancy terms, repair promises and receipts.
                </span>
              </li>
            </ul>
            <a className="pill-button" href="/inspection-checklist">
              Explore the checklist
              <span className="pill-arrow">
                <ArrowRight size={16} />
              </span>
            </a>
          </div>
          <div className="split-stage">
            <div className="checklist-mockup">
              <div className="mockup-top">
                <div>
                  <span className="mockup-kicker">Property inspection</span>
                  <h3>Viewing checklist</h3>
                </div>
                <span className="mockup-count">1 of 4</span>
              </div>
              <div className="mockup-progress">
                <span />
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <House size={18} />
                </span>
                <div>
                  <b>Visible cracks or damp</b>
                  <small>Look at corners, ceilings and window edges.</small>
                </div>
                <span className="mock-status">Check</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <Wallet size={18} />
                </span>
                <div>
                  <b>Water supply and pressure</b>
                  <small>Run taps and ask how reliable it is.</small>
                </div>
                <span className="mock-status">Check</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <b>Fees and payment details</b>
                  <small>Request a written breakdown before paying.</small>
                </div>
                <span className="mock-status">Ask</span>
              </div>
              <p className="mockup-note">
                <CircleHelp size={16} /> Unknown is not the same as okay.
              </p>
            </div>
          </div>
        </section>

        <section className="split reverse" id="made-for-this-property">
          <div className="split-stage">
            <div className="checklist-mockup">
              <div className="mockup-top">
                <div>
                  <span className="mockup-kicker">Suggested checks</span>
                  <h3>For a top-floor flat</h3>
                </div>
                <span className="mockup-count">2 suggested</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <House size={18} />
                </span>
                <div>
                  <b>Ask about roof leaks and ceiling repairs</b>
                  <small>Look for stains, sagging or peeling paint on ceilings.</small>
                </div>
                <span className="mock-status">Check</span>
              </div>
              <div className="mock-check">
                <span className="mock-check-icon">
                  <Wallet size={18} />
                </span>
                <div>
                  <b>Understand shared meter billing</b>
                  <small>Ask how each household’s share is calculated.</small>
                </div>
                <span className="mock-status">Ask</span>
              </div>
              <p className="mockup-note">
                <Check size={16} /> You choose which suggestions to add.
              </p>
            </div>
          </div>
          <div className="split-copy">
            <h2>
              A checklist that fits <em>the place you are viewing</em>
            </h2>
            <hr />
            <p>
              Tell the app which floor the flat is on, how water and power are supplied, and what matters most to you. It suggests extra checks and questions for that property.
            </p>
            <p>
              Review the suggestions, add the ones you want, and leave out the rest. They come from a built-in set of rules and what you enter, and they stay in your browser.
            </p>
            <a className="pill-button" href="/app?start=property">
              Try it on a property
              <span className="pill-arrow">
                <ArrowRight size={16} />
              </span>
            </a>
          </div>
        </section>

        <MoveInEstimator />

        <SurveyRule />
        <section className="numbers">
          <h2 className="section-title">
            We are all about the <em>details</em>
          </h2>
          <div className="numbers-row">
            <div>
              <CountUp to={checkCount} />
              <span>guided checks</span>
            </div>
            <div>
              <CountUp to={CHECKLIST.length} />
              <span>sections to work through</span>
            </div>
            <div>
              <CountUp to={0} />
              <span>accounts needed</span>
            </div>
          </div>
        </section>

        <section className="principles">
          <h2 className="section-title">
            Honest about what <em>it cannot see</em>
          </h2>
          <div className="principles-grid">
            {principles.map((item) => (
              <article className="principle-card" key={item.title}>
                <span className="principle-icon">{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="statement on-dark">
          <Skyline className="statement-art" />
          <div>
            <span className="statement-label">Our one rule</span>
            <h2>
              An item you did not check is unknown. <em>It is never counted as fine.</em>
            </h2>
          </div>
          <div className="statement-quote">
            <p>
              Good Ground keeps your observations, costs and follow-ups together, and shows you what is still unanswered before you pay anything.
            </p>
            <a className="pill-button" href="/app?start=property">
              Start with a property
              <span className="pill-arrow">
                <ArrowRight size={16} />
              </span>
            </a>
          </div>
        </section>

        <section className="questions-section" id="questions">
          <div className="questions-head">
            <h2 className="section-title left">
              Questions, <em>answered</em>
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
      </main>
      <SiteFooter />
    </>
  );
}
const CHECKLIST_KEY = "gg-quick-checklist";
function ChecklistPage() {
  const [responses, setResponses] = useState<Record<string, "checked" | "concern">>(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(CHECKLIST_KEY) || "{}") as Record<string, unknown>;
      const valid = new Set(CHECKLIST.flatMap((section) => section.items.map((item) => item.id)));
      return Object.fromEntries(Object.entries(saved).filter(([id, v]) => valid.has(id) && (v === "checked" || v === "concern"))) as Record<string, "checked" | "concern">;
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      if (Object.keys(responses).length) window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(responses));
      else window.localStorage.removeItem(CHECKLIST_KEY);
    } catch {
      /* storage unavailable: progress lasts for this visit only */
    }
  }, [responses]);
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
          <span className="section-eyebrow">Your viewing companion</span>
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
            <span>{items.length} practical checks. No safety score.</span>
          </div>
        </section>
        <section className="checklist-live-summary">
          <div>
            <span>Checks recorded</span>
            <strong>
              {answered} <small>of {items.length}</small>
            </strong>
          </div>
          <div>
            <span>Needs follow-up</span>
            <strong className="checklist-concern-total">{concerns}</strong>
          </div>
          <div className="checklist-live-progress">
            <div className="mockup-progress">
              <span style={{ width: (answered / items.length) * 100 + "%" }} />
            </div>
            <p>
              {answered === items.length
                ? "You have responded to every item. Review your concerns before deciding."
                : "Saved in this browser as you go, so you can come back to it."}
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
            <span className="section-eyebrow">When you’re done</span>
            <h2>Keep the details with the property.</h2>
            <p>
              Create a property record to save your responses alongside photos,
              costs, and questions. This quick checklist remembers your answers
              in this browser, but they are not attached to a property.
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
        <span className="section-eyebrow">Good Ground</span>
        <h1>{title}</h1>
        <p className="legal-updated">Last updated: 20 December 2026</p>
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
              The website is hosted by Vercel, which may receive basic technical
              information when your browser loads the site. Fonts are served from
              this site. If you use text recognition on a scanned PDF, your browser
              downloads the recognition engine from jsDelivr; the document itself
              stays in your browser. The app does not use analytics to track how
              you use it.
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
              protection law. Questions can be sent to{" "}
              <a href="mailto:hello@findgoodgrounds.com">hello@findgoodgrounds.com</a>.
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
              Email{" "}
              <a href="mailto:hello@findgoodgrounds.com">hello@findgoodgrounds.com</a>.
            </p>
          </>
        ) : (
          <>
            <p className="legal-lead">
              Questions or feedback about Good Ground?
            </p>
            <p>
              Email us at{" "}
              <a href="mailto:hello@findgoodgrounds.com">hello@findgoodgrounds.com</a>.
              We read every message.
            </p>
            <p>
              Good Ground helps you organise your own research and records. It does not
              provide property verification, legal advice, or professional
              building inspections.
            </p>
            <div className="contact-cta">
              <a className="site-button site-button-primary" href="mailto:hello@findgoodgrounds.com">Email Good Ground <ArrowRight size={17} /></a>
              <a className="button-secondary" href="/app">Open your workspace</a>
              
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
