# ha-baby-care-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-baby-care-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-baby-care-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-baby-care-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-baby-care-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-baby-care-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-baby-care-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-baby-care-card)](https://github.com/juju35/ha-baby-care-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-baby-care-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/images/icon.svg" alt="Baby Care Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-baby-care-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://github.com/babybuddy/babybuddy"><img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/images/babybuddy.png" alt="Baby Buddy" height="48"></a>
</p>

A baby's day at a glance in Home Assistant, on top of **Baby Buddy**: how long since the last **feeding**, the last **change** and the last **sleep**, beside the baby's own rhythm, and one tap to add the next one. For the parent who gets up at four in the morning and wonders when the last bottle was.

It reads the entities of the [Baby Buddy integration](https://github.com/jcgoette/baby_buddy_homeassistant): add the card, and your children are **found automatically**.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-baby-care-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Baby Care Card](#baby-care-card) | `custom:baby-care-card` | The three times, the buttons to add an entry, the last 24 hours and the growth |
| [Baby Care Mini Card](#baby-care-mini-card) | `custom:baby-care-mini-card` | The three times as buttons, with a zoom to the full card |

| Baby Care Card | Baby Care Mini Card |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card.png" alt="Baby care card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card.png" alt="Baby care mini card" width="380"></picture> |

## Features

- Visual editor for both cards; options left at their default are kept out of the YAML
- Light and dark themes, `prefers-reduced-motion` honoured (everything stays still)
- French, English, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- No external dependency: the header and the icons are drawn in SVG

### Baby Care Card

- **Three dials**: the time since the last feeding, the last change and the last sleep, filling up to the baby's usual interval, with the probable time of the next one
- **A nap in one tap**: « Falls asleep » starts a timer in Baby Buddy, « Woke up » turns it into a sleep; the third dial counts the nap meanwhile
- **Feedings and changes**: a form filled in from the last feeding, so that the same again takes two taps; bottle, breast (with its duration) or solid food, now or up to an hour ago
- **Undo** for five minutes after an entry, once Baby Buddy has it; a warning when Baby Buddy never confirms it
- **The last 24 hours**: the sleep as a ribbon, a bar per feeding, a dot per change, and their totals
- **Growth**: weight and height since the birth, folded
- Several children: a tab each, or one card per child with `child`
- The header follows the day: the baby awake on its rug, or asleep in its basket under the moon

### Baby Care Mini Card

- The same header and three buttons with the three times: a tap opens the form, or starts and ends a nap
- A detail button that unfolds the full card; a click anywhere outside folds it back

## Supported integrations

| Integration | What the cards show |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/images/babybuddy.png" alt="" width="16"> [Baby Buddy](https://github.com/jcgoette/baby_buddy_homeassistant) | Its children, their last feeding, sleep, change, weight and height, and their timer; its actions to add and delete an entry |

## Prerequisites

- Home Assistant 2026.11 or later
- A [Baby Buddy](https://github.com/babybuddy/babybuddy) server (an app for Home Assistant exists) and its [integration](https://github.com/jcgoette/baby_buddy_homeassistant), 2.9 or later
- The recorder, for the usual rhythm, the last 24 hours and the growth

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-baby-care-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-baby-care-card` — Category: **Dashboard** (Lovelace)
3. Open **Baby Care Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you (`/local/community/ha-baby-care-card/baby-care-card.js`); the single file provides both cards.

### Manual

1. Download `baby-care-card.js` and the `baby-care-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-baby-care-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/baby-care-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **Baby Care Card** or **Baby Care Mini Card**. The mini card's editor also has the full card's options, used by its unfolded view. The units and `feeding_type` are set in YAML only.

### Minimal

```yaml
type: custom:baby-care-card
```

```yaml
type: custom:baby-care-mini-card
```

### Full options

```yaml
type: custom:baby-care-card
title: Baby
child: sensor.baby_doe_baby
show_title: true
show_subtitle: true
show_buttons: true
show_day: true
show_growth: true
feeding_type: formula
feeding_unit: ml
weight_unit: kg
height_unit: cm
illustration: true
illustration_theme: auto
language: en
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `title` | both | The child's name | Card title |
| `child` | both | Every child | One child only: its entity (`sensor.…_baby`) or its name |
| `show_title` | both | `true` | Show the title in the header; the status pill stays |
| `show_subtitle` | both | `true` | Show the line under the title (age, last feeding) |
| `show_buttons` | both | `true` | The buttons that add an entry |
| `show_day` | both | `true` | The last 24 hours |
| `show_growth` | both | `true` | The growth |
| `feeding_type` | both | The last one | **YAML only.** What a bottle holds when nothing tells it yet: `formula`, `breast milk` or `fortified breast milk` |
| `feeding_unit`, `weight_unit`, `height_unit` | both | The integration's | **YAML only.** Units to show when the integration's options have none |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | Detail button at the top right: unfolds the full card and back (`false` removes it) |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` |

## Screenshots

### Animations

A 6-second loop. With `prefers-reduced-motion`, everything stays still.

Awake:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/banner.gif" alt="header animation, the baby awake" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/banner-dark.gif" alt="header animation, the baby awake, dark theme" width="400"> |

A nap running:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/banner-nap.gif" alt="header animation, the baby asleep" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/banner-nap-dark.gif" alt="header animation, the baby asleep, dark theme" width="400"> |

### Baby Care Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card.png" alt="baby care card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-dark.png" alt="baby care card, dark theme" width="400"> |

A nap running, a change just added:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-nap.png" alt="a nap running" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-nap-dark.png" alt="a nap running, dark theme" width="400"> |

Adding a feeding:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-feeding.png" alt="feeding form" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-feeding-dark.png" alt="feeding form, dark theme" width="400"> |

The growth, unfolded:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-growth.png" alt="growth curves" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-growth-dark.png" alt="growth curves, dark theme" width="400"> |

Classic header (`illustration: false`):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-classic.png" alt="classic header" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/card-classic-dark.png" alt="classic header, dark theme" width="400"> |

### Baby Care Mini Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card.png" alt="mini card" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card-dark.png" alt="mini card, dark theme" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card-nap.png" alt="mini card, a nap running" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card-nap-dark.png" alt="mini card, a nap running, dark theme" width="380"> |

Unfolded with its detail button (top right; click it again or anywhere outside the card to go back):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card-zoom.png" alt="mini card unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-baby-care-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card unfolded, dark theme" width="400"> |

## How it works

### The usual rhythm

The card takes the **median** of the baby's own intervals over the last three days, at about this time of the day (within four hours), or over the whole days when there are too few. It says « Learning the rhythm » under three entries. These are averages, not advice: a baby's needs are for you and your doctor to judge.

### Entries

Baby Buddy's integration only holds the **last** entry of each kind. The card reads the others back from Home Assistant's history of its sensors: entries added in Baby Buddy while Home Assistant was stopped, or two of the same kind within one update of the integration, are missing from the ribbon. The growth comes from the long-term statistics, so it starts when the integration was installed.

### Adding an entry

The integration writes an error in its log without telling the page. The card therefore waits until the new entry comes back in the sensor: « Saving… », then « Saved in Baby Buddy », or a warning after 45 seconds. **Undo** deletes that very entry, never another one entered meanwhile.

### Naps

A running timer counts as a nap, unless its name says something else (a feeding, a pumping…). Name your other timers in Baby Buddy.

### Who sees it

The card shows what the entities hold, and the entities are visible to every user of Home Assistant.

### Trademarks

Baby Buddy belongs to its authors; this project is not affiliated with it. The children of the screenshots are fictional.

## Development

```bash
npm install
npm run build        # bundles src/ into dist/baby-care-card.js and stamps the version of package.json
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests, and the browser layout tests (Chromium through Playwright)
npm run screenshots  # renders the cards with mock data (scripts/screenshots/mock.mjs) into screenshots/, and the animation GIFs (needs ffmpeg)
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built file to the release, which is where the Marketplace installs it from. The **Screenshots** workflow renders the captures again on every pull request that changes the sources and commits them to its branch.

### Releasing

1. Bump `version` in `package.json` (and `package-lock.json`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-baby-care-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `baby-care-card.js` and its translation files

## Translations

The cards follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-baby-care-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
