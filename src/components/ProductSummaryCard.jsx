import React from "react";
import { User, TriangleAlert, Target } from "lucide-react";

const PROBLEM_TAGS = ["Procrastination", "Loss of Focus", "Falling Off Track"];

export function ProductSummaryCard() {
  return (
    <div
      className="product-summary-card"
      role="region"
      aria-label="Product summary highlights"
      data-quiet-skip
    >
      <div className="product-summary-column">
        <span className="product-summary-icon" aria-hidden="true">
          <User size={20} strokeWidth={1.7} />
        </span>
        <span className="product-summary-label">
          WHO IT&apos;S DESIGNED FOR
        </span>
        <p className="product-summary-copy">
          For people who know what matters but struggle to take action
          consistently.
        </p>
      </div>

      <div className="product-summary-column">
        <span className="product-summary-icon" aria-hidden="true">
          <TriangleAlert size={20} strokeWidth={1.7} />
        </span>
        <span className="product-summary-label">THE PROBLEMS IT ADDRESSES</span>
        <div className="product-summary-tags" aria-label="Addressed challenges">
          {PROBLEM_TAGS.map((tag) => (
            <span className="product-summary-tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="product-summary-column">
        <span className="product-summary-icon" aria-hidden="true">
          <Target size={20} strokeWidth={1.7} />
        </span>
        <span className="product-summary-label">WHAT IT HELPS YOU DO</span>
        <p className="product-summary-copy">
          Build discipline, take meaningful action, stay focused, and return to
          your routine after setbacks.
        </p>
      </div>
    </div>
  );
}
