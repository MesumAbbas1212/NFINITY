# The Hard Thing First — product media gallery

## Layout

`src/pages/Shop.jsx` renders one `ProductMediaGallery` on the left and one existing `.product-detail-copy` on the right. The original single-cover block is removed from the product detail page; other uses of `PlannerMockup` in catalog cards/admin/checkout remain unchanged.

The desktop grid uses `repeat(2, minmax(0, 1fr))` and `align-items: stretch`. The gallery is itself a grid: flexible main media, thumbnails, and the existing preview/format controls. Its large image/video is absolutely positioned within its media frame so changing media cannot change the overall layout height. The details' actual content height determines the shared row height. No ResizeObserver or repeatedly measured fixed heights are necessary.

At 780px and below, the gallery stacks above the details and has a bounded main-media height suitable for touch use.

## Five previews per edition

| Position | Standard                      | Premium                       |
| -------- | ----------------------------- | ----------------------------- |
| 1        | Existing cover                | Existing cover                |
| 2        | Daily planning sample         | Excuse Breaker sample         |
| 3        | Weekly planning sample        | Focus System sample           |
| 4        | Monthly overview sample       | Reset System sample           |
| 5        | 16-second silent sample video | 16-second silent sample video |

These are genuine previews of the existing packaged demo PDFs, not invented pages from a final product. The supplied `NFYNYTY_VAULT_Product_Information_Professional_Revised.pdf` describes the product rather than supplying finished gallery media, so it is retained in `resources/content/` as reference. The gallery update did not alter prices or paid download contents. In release 2.3, the right-hand product text is replaced with the full supplied product-information document. A separate preview notice distinguishes that complete system description from the existing demo sample files.

The video is a real H.264 MP4 with browser-compatible pixel format and fast-start metadata. It shows the cover and three sample pages. There is no audio and no autoplay. Existing Express static delivery supports byte-range requests, so native seeking works.

## Interaction and accessibility

- Click or hover a thumbnail to change the large view. Hover has a short intent delay and applies only to fine mouse pointers.
- Hover never interrupts an actively playing video; selecting another item explicitly does.
- Arrow Left/Right and Home/End move through the thumbnail tabs, with roving keyboard focus.
- Visible gallery labels are edition-neutral. The selected tab identifies the active panel; image alternatives and a polite media label describe the selection.
- Previous/next controls cycle through the gallery.
- Images open in an accessible full-size preview dialog.
- Video uses native controls, starts only after a user action, and pauses when leaving the item, changing edition, opening auth/checkout/page previews, or hiding the browser tab.
- Reduced-motion settings disable the brief image fade. Manual video playback remains a deliberate user action.
- Loading failures show a retry state, and the rest of the gallery remains usable.

## Files

- `src/components/ProductMediaGallery.jsx`: gallery behavior and accessible markup.
- `src/content/product-media.js`: five-item media definitions per edition.
- `src/theme/product-gallery.css`: isolated 50/50 layout, sizing, navy/gold styling, and responsive rules.
- `public/media/planner/`: sample page images, small thumbnails, video posters, and MP4 previews.
- `scripts/create-product-media.py`: reproducible asset generation from packaged samples.
- `scripts/gallery-test.js`: layout, media, playback, controls, and responsive tests.

To regenerate the shipped sample media:

```bash
python -m pip install Pillow pymupdf imageio-ffmpeg
python scripts/create-product-media.py
```

To use approved final photography/video later, replace the media definitions/assets and update their titles, alternative text, duration, and sample disclosure as appropriate. Do not publish private final product files as preview assets without deciding which pages are intended to be public.

## Verification

`npm run test:gallery` checks equal desktop widths/heights, exactly five previews, no duplicate details block, all image sources, hover/click/keyboard selection, image enlargement, actual video playback and seeking, pause behavior, edition switching, auth/page-preview controls, byte-range responses, mobile tap interaction, and graceful loading failure.

The ordinary browser suite separately verifies the complete demo checkout and protected PDF download flow.
