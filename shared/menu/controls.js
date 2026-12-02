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
  createRerollLimiter,
  localDay
};
