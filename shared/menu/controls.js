const SHOWCASE_IDS = [
  "morpher",
  "pop",
  "fidget",
  "domino",
  "pins",
  "galaxy",
  "prism",
  "kaleido",
  "glass",
  "chladni",
  "pendulum",
  "pool",
  "scope",
  "fire",
  "rain",
  "bubbles",
  "eyes",
  "window",
  "fireworks",
  "trainride",
  "cauldron",
  "windtunnel",
  "starchart",
  "whiteout"
];
const SPACE_TRIO_IDS = ["starchart", "planetarium", "deepfield"];
const SPACE_TRIO_UNTIL = "2026-12-21";
const SPACE_TRIO_CHANCE = 0.6;
function spaceTrioOpen(now) {
  return localDay(now) < SPACE_TRIO_UNTIL;
}
function spaceTrioDue(now, roll) {
  return spaceTrioOpen(now) && roll < SPACE_TRIO_CHANCE;
}
const REROLL_KEY = "stimming.reroll.day";
function localDay(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function createRerollLimiter(storage, unlimited = false, now = () => /* @__PURE__ */ new Date()) {
  const available = () => {
    if (unlimited) return true;
    try {
      return storage?.getItem(REROLL_KEY) !== localDay(now());
    } catch {
      return true;
    }
  };
  return {
    available,
    consume() {
      if (!available()) return false;
      if (!unlimited) {
        try {
          storage?.setItem(REROLL_KEY, localDay(now()));
        } catch {
        }
      }
      return true;
    }
  };
}
export {
  SHOWCASE_IDS,
  SPACE_TRIO_CHANCE,
  SPACE_TRIO_IDS,
  SPACE_TRIO_UNTIL,
  createRerollLimiter,
  localDay,
  spaceTrioDue,
  spaceTrioOpen
};
