# Logo Color Analysis & Brand Design System Report

**Target Asset:** [`public/assets/images/logo.png`](file:///Users/shyamsv/Desktop/cycle/public/assets/images/logo.png)  
**Brand:** Freewheel Factory (`admin-cy` / Cycle Platform)  
**Tech Stack:** Angular `21.2.x` · PrimeNG `21.1.x` (`@primeuix/themes` Aura preset) · Tailwind CSS `4.3.x` (`@tailwindcss/postcss` + `tailwindcss-primeui`)  
**Analysis Method:** Direct lossless PNG binary decoding (`IHDR`/`IDAT` RGBA scanline reconstruction), alpha-bucket segmentation, Euclidean RGB clustering, and WCAG 2.1 relative-luminance contrast verification.

---

## 1. Executive Summary

Direct pixel-level analysis of [`public/assets/images/logo.png`](file:///Users/shyamsv/Desktop/cycle/public/assets/images/logo.png) confirms that the Freewheel Factory mark is a high-contrast, motorsport/cycling-inspired horizontal lockup built on **four intentional brand colors** over a **transparent canvas** (`72.41%` fully transparent):

1. **Signal Orange (`#FD5E00`)** — Primary Brand Color (`26.86%` of solid artwork; top/bottom speed rails and two left diagonal racing slashes).
2. **Charcoal Slate (`#5E5E5E`)** — Secondary Brand Color (`10.75%` of solid artwork; center-right diagonal slash).
3. **Metallic Silver (`#A1A0A0`)** — Neutral Accent (`6.23%` of solid artwork; rightmost diagonal slash).
4. **Pure Off-White (`#FDFDFD` / `#FFFFFF`)** — Wordmark Text Color (`55.67%` of solid artwork; `"FREEWHEEL"` primary wordmark and `"FACTORY"` subtext).

### Key Design & Engineering Findings

- **Dark-First Logo Geometry:** Because `"FREEWHEEL FACTORY"` is rendered in `#FDFDFD` white, `logo.png` achieves an extraordinary **17.77:1 – 19.46:1** contrast ratio on dark backgrounds (`#0A0A0B`–`#161618`), whereas on pure white (`#FFFFFF`) it drops to **1.02:1** (virtually invisible). Light-mode surfaces must either place `logo.png` inside a dark header/container (`#121212`–`#1A1A1A`) or swap to a dark-ink variant (matching the pattern already present in [`app.topbar.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/layout/component/app.topbar.ts#L58)).
- **Alignment Gap in Current Theme Code:** The current PrimeNG preset ([`bicycle-theme.preset.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/theme/bicycle-theme.preset.ts#L22)) defines brand orange as `#ff6a00`, whereas the actual logo's modal orange pixel is **`#FD5E00`** (`rgb(253, 94, 0)`), a slightly richer, deeper vermilion-orange.
- **WCAG Contrast Nuance on Orange:** `#FD5E00` paired with white text (`#FFFFFF`) yields **3.10:1** — compliant with **WCAG AA Large Text (`≥ 18pt` / `14pt bold`) and UI Graphics (`≥ 3.0:1`)**, but below `4.5:1` for small body text. Pairing `#FD5E00` with deep charcoal text (`#121212`) yields **6.05:1 (AA Normal)**, and using an accessible dark-orange hover/text token (`#C44900` or `#B84300`) on light surfaces achieves **4.88:1 – 5.47:1 (AA Normal)**.
- **Alpha-Feathering Artifact in PNG:** Only `0.1335%` of pixels (`2,099 px`) sit at strict `A = 255`; the solid interior of the artwork predominantly uses `A = 254` (`0.996`) and `A = 253` (`0.992`), accompanied by `6.36%` near-invisible edge residue (`1 ≤ A ≤ 15`). Color extraction must threshold solid-core pixels (`A ≥ 245`) rather than filtering strictly for `A = 255`.

---

## 2. Logo Image Information

| Property | Measured Value |
| :--- | :--- |
| **File Path** | `public/assets/images/logo.png` |
| **Format** | PNG (non-interlaced, color type `6` — Truecolor with Alpha) |
| **Dimensions** | `2137 × 736` px (`1,572,832` total pixels) |
| **Aspect Ratio** | `2.9035 : 1` (wide horizontal lockup) |
| **Bit Depth** | `8` bits per channel (`32`-bit RGBA) |
| **File Size** | `403,407` bytes (`393.95 KB`) |
| **Ancillary Chunks** | `caBX` (`23,597` bytes — C2PA / design-tool provenance metadata) |
| **Bounding Box (All `A ≥ 1`)** | `x = [65, 2100]` (`2036 px`), `y = [55, 735]` (`681 px`) |
| **Bounding Box (Visible `A ≥ 16`)** | `x = [68, 2069]` (`2002 px`), `y = [154, 541]` (`388 px`) |
| **Bounding Box (Solid Core `A ≥ 245`)** | `x = [70, 2068]` (`1999 px`), `y = [155, 539]` (`385 px`) |

---

## 3. Extracted Color Analysis

### 3.1 Alpha Channel & Transparency Breakdown

| Alpha Band | Pixel Count | % of Total Canvas | Visual Role |
| :--- | ---: | ---: | :--- |
| **`A = 0` (Fully Transparent)** | `1,138,828` | `72.4062%` | Transparent background (`rgba(0, 0, 0, 0.000)` across `100%` of `A=0` pixels). |
| **`1 ≤ A ≤ 15` (Ghost / Halo Residue)** | `100,038` | `6.3604%` | Invisible export/matting residue (`#FFFFFF` at `A=1` = `52,465 px`; `#FF0000` at `A=1` = `5,473 px`; `#FFFF00` at `A=1` = `3,915 px`). |
| **`16 ≤ A ≤ 127` (Low-Alpha Edge AA)** | `12,005` | `0.7633%` | Outer anti-aliasing fringes and faint overlap shadow beneath `"FREEWHEEL"`. |
| **`128 ≤ A ≤ 244` (High-Alpha Edge AA)** | `13,729` | `0.8729%` | Inner stroke smoothing along diagonal slashes and italic letterforms. |
| **`245 ≤ A ≤ 255` (Solid Graphic Core)** | `308,232` | `19.5973%` | Visually solid artwork (`A=254` / `253` predominates; `2,099 px` at `A=255`). |

### 3.2 Extracted Brand & Neutral Colors

Every cluster below was extracted from solid-core pixels (`A ≥ 245`) and cross-checked against alpha-weighted visible pixels (`A ≥ 16`, `320,074.4` effective opaque pixels).

| Role | Color Name | Modal HEX | Cluster Mean HEX | RGB | Modal RGBA (`A=254` / `255`) | Total Image Coverage | Solid Artwork Share | Purpose & Recommended Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| **Text / Light Neutral** | **Pure Wordmark White** | `#FDFDFD` *(peak `#FFFFFF`)* | `#FDFDFD` | `rgb(253, 253, 253)` | `rgba(253, 253, 253, 0.996)` / `rgba(255, 255, 255, 1.000)` | `10.91%` (`11.30%` eff.) | `55.67%` | `"FREEWHEEL"` & `"FACTORY"` typography. Use for primary dark-mode text, light-mode card surfaces, and dark-surface button labels. |
| **Primary Brand** | **Signal Racing Orange** | `#FD5E00` *(peak `#FF6001`)* | `#FD5F01` | `rgb(253, 94, 0)` | `rgba(253, 94, 0, 0.996)` / `rgba(255, 96, 1, 1.000)` | `5.26%` (`5.51%` eff.) | `26.86%` | Top/bottom speed bars and left two diagonal slashes. Use for primary CTAs, active nav indicators, focus rings, brand badges, and key metrics. |
| **Secondary Brand** | **Charcoal Slate** | `#5E5E5E` *(peak `#626161`)* | `#5E5E5E` | `rgb(94, 94, 94)` | `rgba(94, 94, 94, 0.996)` / `rgba(98, 97, 97, 1.000)` | `2.11%` (`2.13%` eff.) | `10.75%` | Third diagonal racing slash. Use for secondary text (light theme), secondary buttons, icon strokes, and structural UI anchors. |
| **Accent / Neutral** | **Metallic Silver** | `#A1A0A0` *(peak `#A5A4A4`)* | `#A0A0A0` | `rgb(161, 160, 160)` | `rgba(161, 160, 160, 0.996)` / `rgba(165, 164, 164, 1.000)` | `1.22%` (`1.24%` eff.) | `6.23%` | Fourth (trailing) diagonal slash. Use for dark-mode secondary text, disabled/subtle icons, dividers, and brushed-metal trim. |
| **Background** | **Transparent Canvas** | *N/A* | *N/A* | `rgb(0, 0, 0)` | `rgba(0, 0, 0, 0.000)` | `72.41%` | *N/A* | No baked background fill; floats cleanly over dark headers, hero banners, and dark-mode surfaces. |

### 3.3 Separating True Brand Colors from Anti-Aliasing & Compression Artifacts

Because the PNG underwent raster export/compression, `2,700+` micro-variants exist around the 4 core colors. They fall into three non-brand artifact categories and **must not** be added to the design system:

1. **Quantization / Compression Jitter (`±1–3` channel steps):**
   - Around `#FDFDFD`: `389` shades (`#FDFCFC`, `#FCFCFC`, `#FEFEFE`, `#FDFCFD`).
   - Around `#FD5E00`: `1,372` shades (`#FD5F00`, `#FD5D00`, `#FE5F01`, `#FD6000`).
   - Around `#5E5E5E`: `703` shades (`#5D5D5D`, `#5E5D5D`, `#5F5F5F`, `#606060`).
   - Around `#A1A0A0`: `291` shades (`#A09F9F`, `#A2A1A1`, `#A0A0A0`, `#9F9E9E`).
2. **Letter-Over-Stripe Anti-Aliasing & Overlap Blending (`0.49%` of solid core, `~1,502 px`):**
   - `#DDDDDD` (`251 px`), `#B5B5B5` / `#C4C4C5` (`435 px`), `#C7C7C7` (`67 px`), and `#8B8B8B` (`47 px`) occur strictly along the `1–2 px` boundary where white `"FREEWHEEL"` glyphs cross over the `#5E5E5E` and `#A1A0A0` slashes (e.g., `y ≈ 306`).
   - `#FCA973` (`169 px`), `#FDD3B6` (`105 px`), `#FEECDB` (`92 px`), `#FD6E19` (`91 px`), `#FB9C59` (`65 px`), and `#FD8237` (`42 px`) occur where white glyphs cross over `#FD5E00`.
   - `#E35E0C` (`51 px`) and semi-transparent `#565656` / `#5F5F5F` (`257 px`, `16 ≤ A < 245`) form a subtle `1–2 px` separation shadow where white letters overlap the orange and grey diagonal slashes.
3. **Near-Invisible Alpha Halo (`1 ≤ A ≤ 15`, `6.36%` of canvas):**
   - `100,038` pixels contain residual color channels (`#FFFFFF`, `#FF0000`, `#FFFF00`, `#FF7F00`) at `0.4%–1.2%` opacity (`A = 1–3`) outside the visible artwork bounds—purely an export feathering artifact.

---

## 4. Dominant Brand Colors

The Freewheel Factory identity relies on a **60 / 30 / 10 visual balance** typical of high-energy performance automotive and cycling brands:

1. **Primary Brand Color — Signal Racing Orange (`#FD5E00`)**
   - **Visual Identity:** High-velocity, mechanical warmth, and precision engineering. Visually dominates the emblem's motion geometry (full-width top/bottom rails and twin leading slashes).
   - **Application Role:** Brand signature, primary action buttons, active navigation states, progress/telemetry highlights, and key KPI callouts.
2. **Secondary Brand Color — Charcoal Slate (`#5E5E5E`)**
   - **Visual Identity:** Industrial graphite / carbon-frame neutrality that grounds the vibrant orange without introducing competing hues.
   - **Application Role:** Secondary UI controls, light-mode secondary typography, structural icons, and neutral badges.
3. **Neutral Accent — Metallic Silver (`#A1A0A0`)**
   - **Visual Identity:** Brushed aluminum / alloy sheen trailing the dark grey slash, creating a three-step speed gradient (`#FD5E00` → `#5E5E5E` → `#A1A0A0`).
   - **Application Role:** Dark-mode secondary labels, metallic borders/dividers, table metadata, and inactive icon states.
4. **Typography Anchor — Pure Wordmark White (`#FDFDFD` / `#FFFFFF`)**
   - **Visual Identity:** Crisp, forward-slanting geometric contrast against dark backdrops.
   - **Application Role:** Dark-mode primary headings/body text, light-mode card surfaces, and dark-theme logo framing.

---

## 5. Complete Brand Color Palette

All complementary tokens below are derived directly from the extracted logo hue (`~22°` warm orange) and achromatic neutral axis (`0°` saturation, matching `#FDFDFD`, `#A1A0A0`, `#5E5E5E`), preserving strict brand fidelity.

| Token Category | Token Name | Light Mode HEX | Dark Mode HEX | Source | Intended Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary** | `primary` | `#FD5E00` | `#FD5E00` | **Extracted** | Primary brand fill, active indicators, focus rings, brand accents |
| **Primary Hover** | `primary-hover` | `#E05200` | `#FF7A29` | **Recommended** | Hover/active state (darkened in light mode, luminous in dark mode) |
| **Primary Accessible** | `primary-text` | `#C44900` | `#FF7A29` | **Recommended** | AA-compliant orange text & small-button fill on light/dark surfaces |
| **Primary Light** | `primary-light` | `#FFF1E8` | `#2E1608` | **Recommended** | Soft tint for active sidebar pills, tag backgrounds, row hover highlights |
| **Secondary** | `secondary` | `#5E5E5E` | `#A1A0A0` | **Extracted** | Secondary buttons, neutral badges, structural UI icons |
| **Secondary Hover** | `secondary-hover` | `#474747` | `#BDBDBD` | **Recommended** | Hover state for secondary controls |
| **Accent** | `accent` | `#A1A0A0` | `#A1A0A0` | **Extracted** | Brushed-alloy accents, chart neutral series, subtle UI trim |
| **Background** | `background` | `#F8F9FA` | `#0A0A0B` | **Recommended** | Global page canvas (`--surface-ground`) |
| **Surface** | `surface` | `#F1F2F4` | `#121212` | **Recommended** | Secondary containers, table headers, sidebar, navbar |
| **Card Background** | `card-background` | `#FFFFFF` | `#1A1A1A` | **Extracted (`#FFFFFF`) / Rec.** | Elevated cards, modals, drawers, login panels |
| **Primary Text** | `text-primary` | `#18181B` | `#FDFDFD` | **Rec. / Extracted (`#FDFDFD`)** | Headings, body copy, primary table values |
| **Secondary Text** | `text-secondary` | `#5E5E5E` | `#A1A0A0` | **Extracted** | Subtitles, form labels, helper descriptions, metadata |
| **Border** | `border` | `#DCDDE0` *(inputs `#85878D`)* | `#2C2C30` *(inputs `#66666B`)* | **Recommended** | Card dividers (`DCDDE0`/`2C2C30`) & AA 3:1 input borders |
| **Muted** | `muted` | `#6E6E73` | `#858585` | **Recommended** | Captions, placeholders, timestamps, disabled labels |
| **Success** | `success` | `#15803D` *(bg `#F0FDF4`)* | `#4ADE80` *(bg `#052E16`)* | **Recommended** | Completed orders, active stock, positive telemetry |
| **Warning** | `warning` | `#B45309` *(bg `#FFFBEB`)* | `#FBBF24` *(bg `#451A03`)* | **Recommended** | Low inventory, pending service, caution alerts |
| **Error** | `error` | `#C81E1E` *(bg `#FEF2F2`)* | `#F87171` *(bg `#450A0A`)* | **Recommended** | Validation errors, failed syncs, destructive actions |

---

## 6. Extracted vs Recommended Colors

| Color | HEX | Classification | Rationale |
| :--- | :--- | :--- | :--- |
| **Signal Racing Orange** | `#FD5E00` | **Extracted** (Logo) | Exact modal solid color of bars & primary slashes (`rgb(253, 94, 0)`). |
| **Charcoal Slate** | `#5E5E5E` | **Extracted** (Logo) | Exact modal solid color of dark grey diagonal slash (`rgb(94, 94, 94)`). |
| **Metallic Silver** | `#A1A0A0` | **Extracted** (Logo) | Exact modal solid color of light grey diagonal slash (`rgb(161, 160, 160)`). |
| **Pure Wordmark White** | `#FDFDFD` / `#FFFFFF` | **Extracted** (Logo) | Exact solid interior (`#FDFDFD`) and peak opaque (`#FFFFFF`) wordmark colors. |
| **Hover / Accessible Oranges** | `#E05200`, `#FF7A29`, `#C44900`, `#FFF1E8`, `#2E1608` | **Recommended** | Derived strictly along the `#FD5E00` (`22°` hue) ramp for hover feedback, light tints, and WCAG AA small-text compliance. |
| **Dark & Light Canvas Neutrals** | `#0A0A0B`, `#121212`, `#1A1A1A`, `#F8F9FA`, `#F1F2F4`, `#18181B` | **Recommended** | Achromatic/cool-neutral surfaces matching the logo's dark-first character and neutral grey axis without introducing blue/purple cast. |
| **Borders & Muted Greys** | `#DCDDE0`, `#85878D`, `#6E6E73`, `#2C2C30`, `#66666B`, `#858585` | **Recommended** | Interpolated between `#FDFDFD`, `#A1A0A0`, `#5E5E5E`, and `#121212` to guarantee subtle elevation and WCAG 3:1 interactive borders. |
| **Semantic Status Colors** | `#15803D`/`#4ADE80`, `#B45309`/`#FBBF24`, `#C81E1E`/`#F87171` | **Recommended** | Standard semantic green/amber/red tuned to avoid clashing with `#FD5E00` (amber `#B45309` stays yellower and `#C81E1E` stays crimson so neither blurs into brand orange). |

---

## 7. Color Distribution

### 7.1 Full Canvas Distribution (`1,572,832` total pixels)

```
Fully Transparent (A = 0)        ████████████████████████████████████  72.41%  (1,138,828 px)
Wordmark White (#FDFDFD cluster) █████                                 10.91%    (171,595 px)
Ghost Alpha Halo (1 <= A <= 15)  ███                                    6.36%    (100,038 px)
Signal Orange (#FD5E00 cluster)  ███                                    5.26%     (82,800 px)
Charcoal Slate (#5E5E5E cluster) █                                      2.11%     (33,143 px)
Anti-Aliasing Edge (16<=A<=244)  █                                      1.64%     (25,734 px)
Metallic Silver (#A1A0A0 clust.) ▏                                      1.22%     (19,192 px)
Edge Blend / Overlap Shadow      ▏                                      0.10%      (1,502 px)
```

### 7.2 Solid Artwork Distribution (`308,232` pixels where `A ≥ 245`)

| Graphic Element | Color Cluster | Solid Pixels | Share of Solid Artwork | Alpha-Weighted Visible Share (`A ≥ 16`) |
| :--- | :--- | ---: | ---: | ---: |
| `"FREEWHEEL"` + `"FACTORY"` text | `#FDFDFD` | `171,595` | `55.67%` | `55.52%` |
| Speed rails + 2 orange slashes | `#FD5E00` | `82,800` | `26.86%` | `27.08%` |
| 3rd diagonal slash | `#5E5E5E` | `33,143` | `10.75%` | `10.46%` |
| 4th diagonal slash | `#A1A0A0` | `19,192` | `6.23%` | `6.12%` |
| Inter-element AA / overlap blend | Mixed | `1,502` | `0.49%` | `0.82%` |

---

## 8. Accessibility and Contrast Analysis

All contrast ratios below were computed using the **WCAG 2.1 relative luminance formula** (`L = 0.2126R + 0.7152G + 0.0722B`).

### 8.1 Brand Color & Button Contrast Matrix

| Foreground | Background | Contrast Ratio | WCAG 2.1 Compliance | Recommendation |
| :--- | :--- | ---: | :--- | :--- |
| `#FFFFFF` (White Text) | `#FD5E00` (Brand Orange) | **3.10 : 1** | **AA Large / UI Only** (Fails `4.5:1` small text) | Use `#FD5E00` + `#FFFFFF` **only** for large/bold CTA headings (`≥ 18.67px bold` or `≥ 24px`) or icons; for `14px` button text use `#121212` text or `#C44900` fill. |
| `#121212` (Dark Text) | `#FD5E00` (Brand Orange) | **6.05 : 1** | **AA Normal & AAA Large** | Recommended high-contrast text pairing on solid `#FD5E00` buttons/badges. |
| `#FFFFFF` (White Text) | `#E05200` (Orange Hover) | **3.91 : 1** | **AA Large / UI Only** | Pair with `#121212` text (`4.80:1`, **AA Normal**) or bold `≥ 18.67px` white text. |
| `#FFFFFF` (White Text) | `#C44900` (AA Orange) | **4.88 : 1** | **AA Normal & AAA Large** | Ideal white-text orange button/link variant in Light Mode. |
| `#FD5E00` (Brand Orange) | `#FFFFFF` (Light Card) | **3.10 : 1** | **AA Large / UI Only** | Safe for borders, icons, progress bars, and large headings—not `14px` body links. |
| `#FD5E00` (Brand Orange) | `#F8F9FA` (Light Bg) | **2.94 : 1** | **FAIL (< 3.0)** | Do **not** place `#FD5E00` text or thin icons directly on `#F8F9FA`; use `#C44900` (**4.63:1 AA**). |
| `#FD5E00` (Brand Orange) | `#121212` (Dark Surface) | **6.05 : 1** | **AA Normal & AAA Large** | Fully accessible at all text sizes in Dark Mode. |
| `#FF7A29` (Orange Hover) | `#1A1A1A` (Dark Card) | **6.69 : 1** | **AA Normal & AAA Large** | Optimal dark-mode hover link/accent color (`7.20:1` on `#121212`). |
| `#FFFFFF` (White Text) | `#5E5E5E` (Secondary) | **6.48 : 1** | **AA Normal & AAA Large** | Fully accessible secondary button in both themes. |

### 8.2 Typography, Navigation, Cards, Forms & Logo Contrast

| Element Pair | Contrast Ratio | WCAG 2.1 Rating | Notes |
| :--- | ---: | :--- | :--- |
| **Logo `#FDFDFD` on White `#FFFFFF`** | **1.02 : 1** | **FAIL** | Never render `logo.png` on a light background; use dark navbar or `logo-dark.png`. |
| **Logo `#FDFDFD` on Dark Nav `#121212`** | **18.42 : 1** | **AAA** | Crisp visibility on dark topbars, footers, and login headers. |
| **Light Primary Text `#18181B` on `#FFFFFF`** | **17.72 : 1** | **AAA** | `16.81:1` on `#F8F9FA` page background. |
| **Light Secondary Text `#5E5E5E` on `#FFFFFF`** | **6.48 : 1** | **AA / AAA Large** | `6.15:1` on `#F8F9FA`; `5.79:1` on `#F1F2F4`. |
| **Light Muted Text `#6E6E73` on `#FFFFFF`** | **5.07 : 1** | **AA** | Exceeds `4.5:1` even for small metadata/captions. |
| **Light Input Border `#85878D` on `#FFFFFF`** | **3.59 : 1** | **AA Non-Text (≥ 3.0)** | Meets WCAG 2.1 SC 1.4.11 for form input boundaries. |
| **Dark Primary Text `#FDFDFD` on `#0A0A0B`** | **19.46 : 1** | **AAA** | `17.11:1` on `#1A1A1A` card background. |
| **Dark Secondary Text `#A1A0A0` on `#121212`** | **7.18 : 1** | **AAA** | `6.67:1` on `#1A1A1A` card background. |
| **Dark Muted Text `#858585` on `#1A1A1A`** | **4.90 : 1** | **AA** | Safe for placeholders and table timestamps. |
| **Dark Input Border `#66666B` on `#121212`** | **3.28 : 1** | **AA Non-Text (≥ 3.0)** | `3.05:1` on `#1A1A1A` card background. |
| **Success `#15803D` / `#4ADE80`** | **5.02 : 1** / **10.37 : 1** | **AA / AAA** | Light on `#FFFFFF` (`4.79:1` on `#F0FDF4`); Dark on `#161618`. |
| **Warning `#B45309` / `#FBBF24`** | **5.02 : 1** / **10.83 : 1** | **AA / AAA** | Light on `#FFFFFF` (`5.23:1` `#9A5B00` on `#FFFBEB`); Dark on `#161618`. |
| **Error `#C81E1E` / `#F87171`** | **5.74 : 1** / **6.53 : 1** | **AA** | Light on `#FFFFFF` (`5.24:1` on `#FEF2F2`); Dark on `#161618`. |

---

## 9. Light and Dark Theme Recommendations

### Dark Theme (Primary Brand Mode — Recommended Default)
Because `logo.png` is white-wordmark-first and `ThemeService` already defaults to `'dark'`, dark mode is the most cohesive expression of the brand:
- **Canvas & Elevation:** `#0A0A0B` body → `#121212` navbar/sidebar/inputs → `#1A1A1A` elevated cards/modals, separated by `1px solid #2C2C30` hairline borders.
- **Hierarchy:** `#FDFDFD` headings & key metrics, `#A1A0A0` secondary labels (echoing the logo's silver slash), `#858585` muted hints.
- **Orange Restraint:** Reserve `#FD5E00` for primary CTAs, active sidebar border/pill (`#2E1608` tint), and key telemetry charts so the screen avoids orange glare.

### Light Theme (Daylight / Showroom Mode)
- **Canvas & Elevation:** `#F8F9FA` body → `#F1F2F4` subtle surface bands → `#FFFFFF` crisp cards with `#DCDDE0` borders and soft `0 1px 3px rgba(0,0,0,0.06)` elevation.
- **Logo Handling:** Keep a dark brand topbar (`#121212`) when displaying `logo.png`, **or** render `logo-dark.png` on `#FFFFFF` topbars (as implemented in [`app.topbar.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/layout/component/app.topbar.ts#L58)).
- **Accessible Orange:** Use `#C44900` (`4.88:1`) for inline orange links, active text, and small white-text buttons; keep `#FD5E00` for `3px` accent borders, icons, focus rings, and bold hero CTAs with `#121212` text.

---

## 10. Angular / PrimeNG / Tailwind Implementation

Your repository already runs **Tailwind CSS v4** (`@import 'tailwindcss';` and `@custom-variant dark` in [`src/assets/tailwind.css`](file:///Users/shyamsv/Desktop/cycle/src/assets/tailwind.css#L1-L14)), **PrimeNG v21** with `@primeuix/themes` `Aura` in [`bicycle-theme.preset.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/theme/bicycle-theme.preset.ts#L136), and dynamic switching in [`ThemeService`](file:///Users/shyamsv/Desktop/cycle/src/app/theme/theme.service.ts).

### 10.1 Component-by-Component Implementation Guide

| UI Surface | Recommended Implementation |
| :--- | :--- |
| **Navbar & Navigation Links** | **Dark:** `bg-[#121212] border-b border-[#2C2C30]`; active link text `#FF7A29` on `#2E1608` tint or `3px` left/bottom `#FD5E00` indicator. **Light:** `bg-white border-b border-[#DCDDE0]` (with `logo-dark.png`) or persistent `bg-[#121212]` header (with `logo.png`); active link `#C44900` on `#FFF1E8`. |
| **Hero Section** | Deep matte charcoal gradient (`linear-gradient(135deg, #0A0A0B 0%, #161618 60%, #261409 100%)`), `#FDFDFD` display headline, `#A1A0A0` lead copy, optional subtle `3px` diagonal `#FD5E00` / `#5E5E5E` / `#A1A0A0` accent bar echoing the logo. |
| **Buttons & CTAs** | **Primary CTA (Standard `14px`):** `bg-[#FD5E00] text-[#121212] font-semibold hover:bg-[#E05200]` (**6.05:1 AA**) OR white-text accessible CTA `bg-[#C44900] text-white hover:bg-[#A63D00]` (**4.88:1 AA**). **Large Hero CTA (`≥18px bold`):** `bg-[#FD5E00] text-white` (**3.10:1 AA Large**). **Secondary:** `bg-[#5E5E5E] text-white hover:bg-[#474747]` (Light) / `border border-[#66666B] text-[#FDFDFD] hover:bg-[#262629]` (Dark). |
| **Cards & Containers** | **Light:** `bg-white border border-[#DCDDE0] rounded-[10px]`. **Dark:** `bg-[#1A1A1A] border border-[#2C2C30] rounded-[10px]`. Use a top `border-t-2 border-t-[#FD5E00]` only on featured KPI or checkout summary cards. |
| **Forms & Input Fields** | **Light:** `bg-white border-[#85878D] text-[#18181B] placeholder:text-[#6E6E73]`. **Dark:** `bg-[#121212] border-[#66666B] text-[#FDFDFD] placeholder:text-[#858585]`. Focus ring: `focus:border-[#FD5E00] focus:ring-2 focus:ring-[#FD5E00]/25`. Invalid: `#C81E1E` (light) / `#F87171` (dark). |
| **Footer** | Dark brand anchor in both themes (`bg-[#0A0A0B] text-[#A1A0A0] border-t border-[#2C2C30]`), allowing `logo.png` to remain crisp (`19.46:1`) with `#FF7A29` link hovers. |
| **Admin Dashboard** | Use `#F8F9FA` / `#0A0A0B` grounds with high-density `p-datatable` rows (`hover:bg-[#FD5E00]/5` light, `hover:bg-[#FD5E00]/10` dark). Keep charts multi-tone using `#FD5E00` (primary series), `#5E5E5E` (comparison), `#A1A0A0` (baseline), and `#15803D`/`#4ADE80` (growth). |
| **Login Page** | In [`admin-login.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/admin-login.component.ts#L47), `logo.png` is rendered directly—ensure its parent header/card uses `#121212`–`#1A1A1A` even if the user toggles light mode, or swap to `logo-dark.png` on `#FFFFFF` login cards. |
| **Interactive States** | **Hover:** `#E05200` (light fill) / `#FF7A29` (dark text/accent). **Active:** `#B84300` (light) / `#FD5E00` (dark). **Focus:** `2px solid #FD5E00` with `2px` offset (`--p-focus-ring-color`). **Disabled:** `opacity-50` + `#F1F2F4`/`#1A1A1A` fill with `#6E6E73`/`#858585` text and `cursor-not-allowed`. |

### 10.2 PrimeNG `BicyclePreset` Alignment (`src/app/theme/bicycle-theme.preset.ts`)

Update `PRIMARY_COLOR_PALETTES['orange']` and `BICYCLE_BRAND_SURFACES` so PrimeNG tokens match the true extracted `#FD5E00` logo orange instead of `#ff6a00`:

```ts
// Recommended update for PRIMARY_COLOR_PALETTES['orange'] in src/app/theme/bicycle-theme.preset.ts
orange: {
  50: '#fff1e8',
  100: '#ffe0cc',
  200: '#ffc099',
  300: '#ff9b5e',
  400: '#ff7a29', // Dark-mode hover / accessible highlight
  500: '#fd5e00', // Extracted Logo Primary Orange
  600: '#e05200', // Light-mode hover fill
  700: '#c44900', // WCAG AA Light-mode text & small-button fill (4.88:1)
  800: '#9a3900',
  900: '#782d00',
  950: '#431600',
},
```

### 10.3 Tailwind CSS v4 Configuration (`src/assets/tailwind.css`)

Tailwind CSS v4 uses CSS-first `@theme` blocks rather than `tailwind.config.js`. Extend [`src/assets/tailwind.css`](file:///Users/shyamsv/Desktop/cycle/src/assets/tailwind.css) using `@theme inline` mapped to your CSS variables so utilities like `bg-brand-primary`, `text-brand-secondary`, `border-brand-border`, and `bg-brand-card` automatically adapt to `.app-dark`:

```css
/* Add inside src/assets/tailwind.css */
@theme inline {
  --color-brand-primary: var(--color-primary);
  --color-brand-primary-hover: var(--color-primary-hover);
  --color-brand-primary-accessible: var(--color-primary-accessible);
  --color-brand-primary-light: var(--color-primary-light);

  --color-brand-secondary: var(--color-secondary);
  --color-brand-secondary-hover: var(--color-secondary-hover);
  --color-brand-accent: var(--color-accent);

  --color-brand-background: var(--color-background);
  --color-brand-surface: var(--color-surface);
  --color-brand-card: var(--color-card);

  --color-brand-text: var(--color-text-primary);
  --color-brand-text-secondary: var(--color-text-secondary);
  --color-brand-muted: var(--color-muted);
  --color-brand-border: var(--color-border);
  --color-brand-input-border: var(--color-input-border);

  --color-brand-success: var(--color-success);
  --color-brand-warning: var(--color-warning);
  --color-brand-error: var(--color-error);
}
```

---

## 11. CSS Variables

Ready-to-use design tokens supporting both `:root` (Light Mode) and `.app-dark` / `[data-theme='dark']` (Dark Mode, synchronized with `ThemeService`):

```css
:root {
  /* Core Requested Brand Tokens */
  --color-primary: #FD5E00;
  --color-secondary: #5E5E5E;
  --color-accent: #A1A0A0;
  --color-background: #F8F9FA;
  --color-surface: #F1F2F4;
  --color-text-primary: #18181B;
  --color-text-secondary: #5E5E5E;
  --color-border: #DCDDE0;

  /* Extended State & Surface Tokens */
  --color-primary-hover: #E05200;
  --color-primary-active: #B84300;
  --color-primary-accessible: #C44900;
  --color-primary-light: #FFF1E8;
  --color-primary-contrast: #121212;
  --color-secondary-hover: #474747;
  --color-card: #FFFFFF;
  --color-muted: #6E6E73;
  --color-input-border: #85878D;
  --color-focus-ring: rgba(253, 94, 0, 0.35);

  /* Semantic Status Tokens */
  --color-success: #15803D;
  --color-success-bg: #F0FDF4;
  --color-warning: #B45309;
  --color-warning-bg: #FFFBEB;
  --color-error: #C81E1E;
  --color-error-bg: #FEF2F2;
}

html.app-dark,
[data-theme='dark'] {
  /* Core Requested Brand Tokens (Dark) */
  --color-primary: #FD5E00;
  --color-secondary: #A1A0A0;
  --color-accent: #A1A0A0;
  --color-background: #0A0A0B;
  --color-surface: #121212;
  --color-text-primary: #FDFDFD;
  --color-text-secondary: #A1A0A0;
  --color-border: #2C2C30;

  /* Extended State & Surface Tokens (Dark) */
  --color-primary-hover: #FF7A29;
  --color-primary-active: #E05200;
  --color-primary-accessible: #FF7A29;
  --color-primary-light: #2E1608;
  --color-primary-contrast: #121212;
  --color-secondary-hover: #BDBDBD;
  --color-card: #1A1A1A;
  --color-muted: #858585;
  --color-input-border: #66666B;
  --color-focus-ring: rgba(253, 94, 0, 0.45);

  /* Semantic Status Tokens (Dark) */
  --color-success: #4ADE80;
  --color-success-bg: #052E16;
  --color-warning: #FBBF24;
  --color-warning-bg: #451A03;
  --color-error: #F87171;
  --color-error-bg: #450A0A;
}
```

---

## 12. Design System Recommendations

1. **Migrate Brand Orange from `#FF6A00` to `#FD5E00`:** Consolidate hardcoded `#ff6a00` fallbacks in [`src/styles.scss`](file:///Users/shyamsv/Desktop/cycle/src/styles.scss#L24) and [`bicycle-theme.preset.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/theme/bicycle-theme.preset.ts#L22) onto `--color-primary: #FD5E00` so UI controls match the physical `logo.png` asset without hue drift.
2. **Enforce Dark-Surface Safe Zone for `logo.png`:** Add a CSS rule or component wrapper ensuring `logo.png` is never mounted over light backgrounds (`< 4.5:1` contrast on `#FDFDFD`), and crop/clean the `1 ≤ A ≤ 15` halo padding (`x = 65..2100, y = 55..735` vs visible `68..2069, 154..541`) in any future vector/SVG export.
3. **Standardize Button Text Rules:** Adopt `#121212` dark ink on `#FD5E00` primary buttons (`6.05:1`), or `#FFFFFF` white ink on `#C44900` (`4.88:1`), rather than small `14px` white text on `#FD5E00` (`3.10:1`).
4. **Unify Dark Neutral Scales:** [`src/styles.scss`](file:///Users/shyamsv/Desktop/cycle/src/styles.scss#L64-L70) currently uses Tailwind Zinc (`#09090b`, `#18181b`, `#94a3b8` cool slate), while [`bicycle-theme.preset.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/theme/bicycle-theme.preset.ts#L120-L133) uses pure neutral greys (`#050505`, `#121212`, `#1a1a1a`, `#a3a3a3`). Standardizing both onto `#0A0A0B` / `#121212` / `#1A1A1A` with `#A1A0A0` secondary text eliminates blue-grey vs neutral-grey mismatches alongside the logo's `#5E5E5E` and `#A1A0A0` slashes.

---

## 13. Final Recommended Brand Palette

| Role | Light Mode | Dark Mode | Origin |
| :--- | :--- | :--- | :--- |
| **Primary** | `#FD5E00` | `#FD5E00` | Extracted (`logo.png`) |
| **Primary Hover** | `#E05200` | `#FF7A29` | Recommended |
| **Primary Light** | `#FFF1E8` | `#2E1608` | Recommended |
| **Secondary** | `#5E5E5E` | `#A1A0A0` | Extracted (`logo.png`) |
| **Secondary Hover** | `#474747` | `#BDBDBD` | Recommended |
| **Accent** | `#A1A0A0` | `#A1A0A0` | Extracted (`logo.png`) |
| **Background** | `#F8F9FA` | `#0A0A0B` | Recommended |
| **Surface** | `#F1F2F4` | `#121212` | Recommended |
| **Card Background** | `#FFFFFF` | `#1A1A1A` | Extracted (`#FFFFFF`) / Recommended |
| **Primary Text** | `#18181B` | `#FDFDFD` | Recommended / Extracted (`#FDFDFD`) |
| **Secondary Text** | `#5E5E5E` | `#A1A0A0` | Extracted (`logo.png`) |
| **Border** | `#DCDDE0` (`#85878D` inputs) | `#2C2C30` (`#66666B` inputs) | Recommended |
| **Muted** | `#6E6E73` | `#858585` | Recommended |
| **Success** | `#15803D` | `#4ADE80` | Recommended |
| **Warning** | `#B45309` | `#FBBF24` | Recommended |
| **Error** | `#C81E1E` | `#F87171` | Recommended |
