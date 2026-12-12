import { artwork } from "../content/reference-artwork";
import React from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Lightbulb,
  Infinity as InfinityIcon,
  ArrowRight,
  BookOpen,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { Eyebrow, Button } from "../lib";
import { PageBanner } from "./Connect";
import { BrandOverview } from "../components/BrandOverview";

export function About() {
  return (
    <>
      <PageBanner
        eyebrow="WHAT IS NFYNYTY VAULT?"
        title="More Than"
        accent="Just Products."
        description="An independent digital brand. A clear purpose. A world of possibilities."
      />
      <section className="container brand-about-story" id="mission">
        <div className="brand-about-copy">
          <header className="brand-about-heading">
            <Eyebrow>THE PURPOSE BEHIND THE VAULT</Eyebrow>
            <h2>
              Real people.
              <br />
              Real needs.
              <br />
              <em>Meaningful solutions.</em>
            </h2>
          </header>
          <BrandOverview />
        </div>
        <div className="brand-about-art">
          <img
            {...artwork("mountain-hero", "(max-width: 780px) 100vw, 45vw")}
            alt="A new perspective from a mountain summit at sunrise"
            data-quiet-image
          />
          <span>Purpose Beyond Categories. Ideas Into Solutions.</span>
        </div>
      </section>
      <section className="brand-about-beginning">
        <div className="container brand-about-beginning-grid">
          <div>
            <Eyebrow>ONE PURPOSEFUL BEGINNING</Eyebrow>
            <h2>The Hard Thing First.</h2>
            <p>
              A discipline planner built around a simple idea: meaningful
              progress begins with doing what matters, even when it feels
              difficult. Small steps. Big changes.
            </p>
            <Button to="/products" arrow>
              Explore the planner
            </Button>
          </div>
          <div className="brand-next">
            <MessageSquare size={33} />
            <h3>The next idea could start with you.</h3>
            <p>Tell us what you need or what you wish existed.</p>
            <Link className="text-link" to="/reflection">
              Share your reflection <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      <section className="brand-values" id="values">
        <div className="container">
          <Eyebrow>HOW WE CHOOSE WHAT TO CREATE</Eyebrow>
          <h2>Purpose is the common thread.</h2>
          <div className="brand-value-grid">
            {[
              [
                Compass,
                "Purposeful Creation",
                "Every product is built with a clear purpose—to solve, support and create value.",
              ],
              [
                Lightbulb,
                "Real Needs, Real People",
                "The best ideas come from listening closely to the people who will use them.",
              ],
              [
                InfinityIcon,
                "Beyond Categories",
                "A meaningful solution deserves to exist, even when it doesn’t fit neatly into a box.",
              ],
            ].map(([Icon, title, copy]) => (
              <article key={title} data-quiet-block>
                <Icon size={40} strokeWidth={1.2} />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="brand-resource-strip">
        <div className="container">
          <BookOpen size={29} />
          <div>
            <h3>Ideas are part of the journey.</h3>
            <p>
              Explore the articles and reflections already inside the vault.
            </p>
          </div>
          <Link className="text-link" to="/knowledge">
            Visit the Knowledge Hub <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
