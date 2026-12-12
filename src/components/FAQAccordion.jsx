import React, { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { Info, Minus, Plus } from "lucide-react";
import { useApp } from "../lib";

export function FAQPreviewNotice({ editionNeutral = false }) {
  const { demoMode } = useApp();
  if (!demoMode) return null;
  return (
    <aside
      className="demo-notice faq-preview-notice"
      aria-label="Working preview information"
      data-quiet-skip
    >
      <Info size={17} />
      <p>
        <strong>Working preview.</strong> Checkout is simulated and currently
        delivers{" "}
        {editionNeutral
          ? "sample PDFs"
          : "sample PDFs (3 Standard pages / 6 Premium pages)"}
        , not the complete final system described below. Confirm the final
        files, compatibility, delivery, and policies on the{" "}
        <Link to="/products/the-hard-thing-first">product page</Link> and at
        checkout before a live purchase.
      </p>
    </aside>
  );
}

/** One source of wording, semantic controls, and stable links for every FAQ placement. */
export function FAQAccordion({
  items,
  numbered = false,
  sectioned = false,
  requestedId = null,
  focusToken = "",
}) {
  const prefix = useId();
  const [open, setOpen] = useState(requestedId);
  useEffect(() => {
    setOpen(requestedId);
  }, [requestedId, focusToken]);
  return (
    <div className={`faq-list${numbered ? " faq-list-numbered" : ""}`}>
      {items.map((input, index) => {
        const item = Array.isArray(input)
          ? { id: `item-${index}`, question: input[0], answer: input[1] }
          : input;
        const expanded = open === item.id;
        const controlId = `${prefix}-${item.id}-control`;
        const panelId = `${prefix}-${item.id}-answer`;
        const heading =
          sectioned &&
          item.category &&
          (index === 0 || items[index - 1].category !== item.category);
        return (
          <React.Fragment key={item.id}>
            {heading && <h2 className="faq-group-heading">{item.category}</h2>}
            <article
              className={`faq-item${expanded ? " open" : ""}`}
              id={item.id}
            >
              <button
                id={controlId}
                type="button"
                onClick={() => setOpen(expanded ? null : item.id)}
                aria-expanded={expanded}
                aria-controls={panelId}
              >
                {numbered && (
                  <span className="faq-number" aria-hidden="true">
                    {String(item.number).padStart(2, "0")}
                  </span>
                )}
                <span className="faq-question">{item.question}</span>
                {expanded ? (
                  <Minus size={17} aria-hidden="true" />
                ) : (
                  <Plus size={17} aria-hidden="true" />
                )}
              </button>
              <div
                className="faq-answer"
                id={panelId}
                role="region"
                aria-labelledby={controlId}
                hidden={!expanded}
              >
                <p>{item.answer}</p>
              </div>
            </article>
          </React.Fragment>
        );
      })}
    </div>
  );
}
