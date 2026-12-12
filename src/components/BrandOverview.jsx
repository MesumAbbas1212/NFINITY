import React from "react";
import { brandOverview } from "../content/brand-overview";

export function BrandOverview() {
  return (
    <>
      <span
        id="brand-overview-scroll-help"
        className="brand-overview-scroll-help"
      >
        This overview has its own scrollbar. Focus this area and use the arrow
        keys or Page Up and Page Down to read the full text.
      </span>
      <div
        className="brand-about-scroll"
        role="region"
        aria-label="Full NFYNYTY VAULT brand overview"
        aria-describedby="brand-overview-scroll-help"
        tabIndex={0}
        data-quiet-skip
        data-quiet-scroll
      >
        <h3 className="brand-overview-title">{brandOverview.title}</h3>
        <p className="brand-overview-lead">{brandOverview.lead}</p>
        <p className="brand-overview-kicker">{brandOverview.subtitle}</p>
        {brandOverview.introduction.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {brandOverview.sections.map((section) => (
          <section className="brand-overview-section" key={section.title}>
            <h3>{section.title}</h3>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.vaults && (
              <ul>
                {section.vaults.map(([name, description]) => (
                  <li key={name}>
                    <strong>{name}:</strong> {description}
                  </li>
                ))}
              </ul>
            )}
            {section.closing && <p>{section.closing}</p>}
          </section>
        ))}
      </div>
    </>
  );
}
