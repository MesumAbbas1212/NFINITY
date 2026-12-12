"""Build crisp responsive WebP derivatives from the high-resolution supplied artwork.
Includes the mountain sunrise hero, pure sunset sky banner crop, featured planner scene,
3D hardcover book cut-out, editorial reflection mountains, and owner-supplied vault logo.
"""
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter, ImageDraw
import numpy as np
import cv2
import json, shutil, hashlib

root = Path(__file__).resolve().parent.parent
originals = root / "resources/original-artwork"
ref_dir = root / "public/images/reference"
out = root / "public/images/reference-hd"
originals.mkdir(parents=True, exist_ok=True)
ref_dir.mkdir(parents=True, exist_ok=True)
out.mkdir(parents=True, exist_ok=True)

uploads = Path("/home/user/uploads")
hero_upload = uploads / "Gemini_Generated_Image_7d91nc7d91nc7d91.jpg"
feat_upload = uploads / "Gemini_Generated_Image_sg4jjzsg4jjzsg4j.jpg"

if hero_upload.exists():
    hero_im = Image.open(hero_upload).convert("RGB")
    hero_im.save(originals / "mountain-hero.png", optimize=True)
    hero_im.save(ref_dir / "mountain-hero.png", optimize=True)

    # Pure sunset/sunrise sky band (top 428px of 1524x704) with the hiker silhouette
    # seamlessly replaced by natural horizontal cloud continuation (no rectangular seam).
    sky_arr = np.array(hero_im.crop((0, 0, hero_im.width, 428)))
    sky_float = sky_arr.astype(float)
    x1, x2, y1, y2 = 948, 1106, 194, 428
    left_band = np.median(sky_float[y1:y2, x1 - 36 : x1 - 8, :], axis=1)
    right_band = np.median(sky_float[y1:y2, x2 + 8 : x2 + 36, :], axis=1)
    left_band = cv2.GaussianBlur(left_band.reshape(-1, 1, 3), (1, 19), 0)[:, 0, :]
    right_band = cv2.GaussianBlur(right_band.reshape(-1, 1, 3), (1, 19), 0)[:, 0, :]

    span = x2 - x1
    horiz = np.zeros((y2 - y1, span, 3), dtype=float)
    for dx in range(span):
        t = dx / max(span - 1, 1)
        s = t * t * (3 - 2 * t)
        horiz[:, dx, :] = left_band * (1 - s) + right_band * s

    # Preserve real horizontal cloud wisps from an untouched sky strip just to the left
    wisp_src = sky_float[y1:y2, x1 - span - 16 : x1 - 16, :]
    wisp_low = cv2.GaussianBlur(wisp_src, (51, 21), 0)
    wisps = (wisp_src - wisp_low) * 0.65
    fill = horiz + wisps

    # Soft silhouette-shaped alpha mask with wide Gaussian feathering (zero hard edges)
    sub = sky_float[y1:y2, x1:x2, :]
    diff = np.linalg.norm(sub - horiz, axis=2)
    sil = ((diff > 26).astype(np.float32)) * 255.0
    sil = cv2.dilate(sil, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)), iterations=1)
    alpha_mask = cv2.GaussianBlur(sil, (45, 35), 0) / 255.0
    # Zero out outer 8px border of sub-window so edges never clip
    edge_y = np.minimum(np.arange(y2 - y1) / 14.0, 1.0)[:, None]
    edge_x = np.minimum(
        np.minimum(np.arange(span), np.arange(span)[::-1]) / 18.0, 1.0
    )[None, :]
    alpha_mask = np.clip(alpha_mask * edge_y * edge_x, 0.0, 1.0)[:, :, None]

    sky_float[y1:y2, x1:x2, :] = sub * (1.0 - alpha_mask) + fill * alpha_mask
    sky_clean = Image.fromarray(np.clip(sky_float, 0, 255).astype(np.uint8))
    sky_clean.save(originals / "sunset-sky.png", optimize=True)
    sky_clean.save(ref_dir / "sunset-sky.png", optimize=True)

if feat_upload.exists():
    feat_im = Image.open(feat_upload).convert("RGB")
    feat_im.save(originals / "featured-planner-scene.png", optimize=True)
    feat_im.save(ref_dir / "featured-planner-scene.png", optimize=True)

    # Extract crisp 3D hardcover book cut-out onto exact 460x598 (230:299) transparent canvas
    box = (792, 14, 1252, 612)
    book = feat_im.crop(box).convert("RGBA")
    mask = Image.new("L", book.size, 0)
    points = [
        (821, 61),
        (1213, 18),
        (1235, 36),
        (1247, 596),
        (816, 602),
        (811, 595),
        (819, 65),
    ]
    ImageDraw.Draw(mask).polygon(
        [(x - box[0], y - box[1]) for x, y in points], fill=255
    )
    mask = mask.filter(ImageFilter.GaussianBlur(0.85))
    book.putalpha(mask)
    book.save(originals / "hard-thing-first-book.png", optimize=True)
    book.save(ref_dir / "hard-thing-first-book.png", optimize=True)

for name in [
    "mountain-hero",
    "sunset-sky",
    "featured-planner-scene",
    "reflection-mountains",
    "hard-thing-first-book",
]:
    source = ref_dir / f"{name}.png"
    master = originals / f"{name}.png"
    if not master.exists() and source.exists():
        shutil.copy2(source, master)

logo = Image.open(originals / "vault-logo-original.jpeg").convert("RGBA")
a = np.array(logo)
brightness = a[:, :, :3].max(axis=2).astype(float)
a[:, :, 3] = np.clip((brightness - 6) / 15 * 255, 0, 255).astype("uint8")
logo = Image.fromarray(a)
bbox = logo.getchannel("A").getbbox()
logo = logo.crop(bbox)
logoCanvas = Image.new("RGBA", (1440, 880), (0, 0, 0, 0))
fit = ImageOps.contain(logo, (1400, 840), Image.Resampling.LANCZOS)
logoCanvas.alpha_composite(fit, ((1440 - fit.width) // 2, (880 - fit.height) // 2))

manifest = {
    "method": "High-resolution supplied brand masters with Lanczos responsive scaling and gentle sharpening.",
    "limitation": "4K-sized WebP files are scaled from the highest-resolution supplied masters.",
    "assets": {},
}
for w in [360, 720, 1440]:
    image = logoCanvas.resize((w, round(w * 880 / 1440)), Image.Resampling.LANCZOS)
    image.save(out / f"vault-logo-{w}.webp", "WEBP", quality=100, method=6, exact=True)
manifest["assets"]["vault-logo"] = {
    "sourceSize": list(Image.open(originals / "vault-logo-original.jpeg").size),
    "variants": [
        {"file": f"vault-logo-{w}.webp", "width": w, "height": round(w * 880 / 1440)}
        for w in [360, 720, 1440]
    ],
    "source": "Higher-resolution owner-supplied logo; original colors retained.",
}

for name in [
    "mountain-hero",
    "sunset-sky",
    "featured-planner-scene",
    "reflection-mountains",
    "hard-thing-first-book",
]:
    image = Image.open(originals / f"{name}.png").convert("RGBA")
    maxWidth = (
        3840
        if image.width >= image.height
        else round(3840 * image.width / image.height)
    )
    widths = (
        [1280, 2560, 3840]
        if image.width >= image.height
        else [640, 1280, 2560, maxWidth]
    )
    variants = []
    for width in widths:
        size = (width, round(width * image.height / image.width))
        enlarged = image.resize(size, Image.Resampling.LANCZOS)
        alpha = enlarged.getchannel("A")
        rgb = enlarged.convert("RGB").filter(
            ImageFilter.UnsharpMask(radius=0.9, percent=65, threshold=3)
        )
        rgb.putalpha(alpha)
        filename = f"{name}-{width}.webp"
        rgb.save(out / filename, "WEBP", quality=95, method=6, exact=True)
        variants.append(
            {
                "file": filename,
                "width": width,
                "height": size[1],
                "bytes": (out / filename).stat().st_size,
            }
        )
    manifest["assets"][name] = {
        "sourceSize": list(image.size),
        "variants": variants,
        "sourceSha256": hashlib.sha256(
            (originals / f"{name}.png").read_bytes()
        ).hexdigest(),
    }
    print(
        name,
        "source:",
        image.size,
        "-> max:",
        variants[-1]["width"],
        variants[-1]["height"],
        round(variants[-1]["bytes"] / 1024),
        "KB",
        flush=True,
    )

raw = Image.open(originals / "vault-logo-original.jpeg").convert("RGBA")
symbol = raw.crop((50, 265, 1204, 795))
p = np.array(symbol)
v = p[:, :, :3].max(axis=2).astype(float)
p[:, :, 3] = np.clip((v - 6) / 15 * 255, 0, 255).astype("uint8")
symbol = Image.fromarray(p)
icon = Image.new("RGBA", (128, 128), "#081627")
fit = ImageOps.contain(symbol, (116, 104), Image.Resampling.LANCZOS)
icon.alpha_composite(fit, ((128 - fit.width) // 2, (128 - fit.height) // 2))
icon.save(root / "public/favicon.png")
(out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(
    "HD derivatives and high-resolution logo ready; total MB:",
    round(sum(p.stat().st_size for p in out.iterdir()) / 1024 / 1024, 2),
)
