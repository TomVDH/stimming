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
  "whiteout",
  "sonder"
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
const EVEN_DEAL_UNTIL = "2027-01-01";
function evenDeal(now) {
  return localDay(now) < EVEN_DEAL_UNTIL;
}
const REROLL_KEY = "stimming.reroll.day";
const REROLLS_PER_DAY = 5;
function localDay(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function createRerollLimiter(storage, unlimited = false, now = () => /* @__PURE__ */ new Date()) {
  const used = () => {
    try {
      const [day, count] = (storage?.getItem(REROLL_KEY) ?? "").split(" ");
      return day === localDay(now()) ? Number(count ?? 1) || 0 : 0;
    } catch {
      return 0;
    }
  };
  const available = () => unlimited || used() < REROLLS_PER_DAY;
  return {
    available,
    consume() {
      if (!available()) return false;
      if (!unlimited) {
        try {
          storage?.setItem(REROLL_KEY, `${localDay(now())} ${used() + 1}`);
        } catch {
        }
      }
      return true;
    }
  };
}
export {
  EVEN_DEAL_UNTIL,
  REROLLS_PER_DAY,
  SHOWCASE_IDS,
  SPACE_TRIO_CHANCE,
  SPACE_TRIO_IDS,
  SPACE_TRIO_UNTIL,
  createRerollLimiter,
  evenDeal,
  localDay,
  spaceTrioDue,
  spaceTrioOpen
};
