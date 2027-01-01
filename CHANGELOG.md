# Changelog

## 1.2.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.1.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.1.1 - 2026-12-24

### Performance

- The entities of the home are no longer all looked through at each change of a state

## 1.1.0 - 2026-12-24

### Features

- The header is drawn anew: the baby sitting with its bottle or asleep in a wicker basket, the giraffe, the window and the changing table, by day and by night

## 1.0.0 - 2026-12-24

### Features

- First version: `custom:baby-care-card` and `custom:baby-care-mini-card`, for the children of Baby Buddy, found by themselves
- Time since the last feeding, change and sleep, beside the baby's usual rhythm, with the probable time of the next one
- Feedings and changes added from the card, filled in from the last one; naps started and ended in one tap; undo
- Last 24 hours: sleep, feedings and changes on one ribbon
- Weight and height curves since the birth
- Illustrated nursery header, the baby awake or asleep, by day and by night
- 22 languages
