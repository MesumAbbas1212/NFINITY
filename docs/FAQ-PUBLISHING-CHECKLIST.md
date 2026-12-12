# FAQ publishing checklist — owner documentation

Source: `resources/content/NFYNYTY_VAULT_FAQ_Revised.pdf`, revised edition, five pages.

The public FAQ contains all 41 numbered questions and answers, in the source order and eight source topics. PDF running headers/page numbers are omitted and wrapped lines are joined; answer wording is preserved. The public product-page FAQs use a subset of the same content, not a separate copy.

## The document’s “Before publishing” note

> To keep the website accurate, confirm these operational details before publishing: final file format; supported devices and apps; print compatibility; update terms; exact delivery timing; re-download access; refund policy; licence terms; official support contact; and expected support response time. These details are intentionally not invented in this FAQ. Publish the confirmed policies consistently on the product page, checkout, and support page.

This is an editorial checklist, not a 42nd customer-facing question.

## Current implementation boundaries

- The working preview still uses demo checkout and the existing three-/six-page sample PDFs. Importing this FAQ does not create the full final product described in the document.
- The FAQ displays a separate preview notice explaining the sample-file/demo-payment limitation. The authored answers themselves are unchanged.
- Contact submissions are stored in the private Studio inbox. No email provider or response-time commitment is configured.
- Before a commercial launch, reconcile the final product files, product/checkout descriptions, delivery rules, licence/refund terms, official support channel, and response window with this FAQ.
- No new provider, delivery schedule, device/app compatibility, refund entitlement, or update promise has been invented.

## Maintaining the FAQ

Edit `shared/faq-content.js` for deliberate copy changes. To re-import this exact source PDF, install `pypdf` and run `python scripts/import-faq.py`. The website, product FAQ excerpts, site-search answers, and FAQ structured data read the same source file.
