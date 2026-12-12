import fs from "node:fs";
import postcss from "postcss";
const file = "src/styles.css";
const root = postcss.parse(fs.readFileSync(file, "utf8"));
function decode(hex) {
  let s = hex.slice(1);
  if (s.length <= 4)
    s = s
      .split("")
      .map((c) => c + c)
      .join("");
  return {
    rgb: [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)),
    alpha: s.length === 8 ? s.slice(6) : "",
  };
}
function color(hex, property, selector) {
  const {
    rgb: [r, g, b],
    alpha,
  } = decode(hex);
  const lum = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255;
  const red = r > 100 && r > g * 1.35 && g < 130 && r > b * 1.3;
  if (red && /danger|error|refund|revers/.test(selector))
    return "#963f35" + alpha;
  if (/shadow/.test(property)) return "#011627" + alpha;
  if (/border|outline/.test(property))
    return (lum < 0.5 ? "#b49865" : "#d6c9ad") + alpha;
  if (/background/.test(property) || property.startsWith("--"))
    return (
      (lum > 0.94
        ? "#f5f4f0"
        : lum > 0.72
          ? "#ece8de"
          : lum > 0.5
            ? "#d6c9ad"
            : lum > 0.26
              ? "#29465a"
              : "#031c30") + alpha
    );
  const dark =
    /footer|quote-card-dark|quote-feature|button-primary|button-danger|mission-section/.test(
      selector,
    );
  if (/placeholder/.test(selector)) return "#7d878d" + alpha;
  if (lum > 0.92) return "#efefea" + alpha;
  if (dark && lum > 0.46) return "#c6d1d7" + alpha;
  return (lum > 0.57 ? "#687b87" : lum > 0.28 ? "#526b7c" : "#102a3c") + alpha;
}
root.walkDecls((d) => {
  const selector = d.parent.selector || "";
  d.value = d.value.replace(
    /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b/g,
    (h) => color(h, d.prop, selector),
  );
});
fs.writeFileSync(file, root.toString());
console.log(
  "Legacy green/cream declarations converted throughout all page, dialog, and workspace styles.",
);
