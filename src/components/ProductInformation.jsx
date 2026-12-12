import React from "react";
import { ChevronsUpDown } from "lucide-react";
import { productInformation } from "../../shared/product-information";

function Points({ items }) {
  return (
    <ul className="product-information-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
export function ProductInformation() {
  return (
    <section
      className="product-information"
      aria-labelledby="product-information-heading"
      data-quiet-skip
    >
      <div className="product-information-heading">
        <h2 id="product-information-heading">Product Details</h2>
        <span id="product-information-help">
          <ChevronsUpDown size={13} aria-hidden="true" />
          Scroll to read all 6 sections
        </span>
      </div>
      <div
        className="product-information-scroll"
        role="region"
        aria-label="Complete product information"
        aria-describedby="product-information-help"
        tabIndex={0}
        data-quiet-skip
        data-quiet-scroll
      >
        {productInformation.sections.map((section) => (
          <section
            className="product-information-section"
            data-section-number={section.number}
            key={section.number}
          >
            <h3>
              {section.number}. {section.title}
            </h3>
            {section.paragraphs?.map((paragraph, index) => (
              <p
                key={paragraph}
                className={
                  section.emphasis === index
                    ? "product-information-emphasis"
                    : undefined
                }
              >
                {paragraph}
              </p>
            ))}
            {section.barriers?.map((barrier) => (
              <section
                className="product-information-barrier"
                key={barrier.number}
              >
                <h4>
                  {barrier.number}. {barrier.title}
                </h4>
                <p>{barrier.description}</p>
                <p className="product-information-list-label">
                  {barrier.label}
                </p>
                <Points items={barrier.bullets} />
              </section>
            ))}
            {section.bullets && <Points items={section.bullets} />}
            {section.audience && (
              <>
                <p className="product-information-list-label">
                  {section.audienceLabel}
                </p>
                <p>{section.audience}</p>
              </>
            )}
            {section.closing && <p>{section.closing}</p>}
          </section>
        ))}
      </div>
    </section>
  );
}
