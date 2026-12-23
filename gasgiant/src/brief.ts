// Gas giant dive: the Scryer briefing. A flat panel over the view at Orbit.

// The fourth pod is the player's.
const PODS = [1, 2, 3, 4];
const FACTS: [string, string][] = [
  ['Objective', 'Locate the substance. Report until loss of signal.'],
  ['Return', 'None. The descent carries out the sentence.'],
];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};

export function makeBrief(stage: HTMLElement) {
  const root = el('aside', 'gg-brief tx');
  root.setAttribute('aria-label', 'Mission briefing');
  root.append(el('h2', 'tx-head', 'Scryer programme'), el('p', 'tx-note', 'Descent order 4 of 4'));
  const facts = el('dl', 'gg-brief-facts');
  for (const [label, value] of FACTS) facts.append(el('dt', 'tx-label', label), el('dd', 'tx-aside', value));
  const pods = el('ol', 'gg-brief-pods');
  for (const n of PODS) {
    const row = el('li', n === 4 ? 'is-own' : '');
    row.append(el('span', 'tx-head', `Scryer ${n}`), el('span', 'tx-label', 'One operator'),
      el('span', 'tx-label', n === 4 ? 'This pod' : 'In orbit'));
    pods.append(row);
  }
  root.append(facts, pods);
  stage.append(root);
  let shown = false;
  return {
    root,
    // The class change costs nothing while the state holds.
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      root.classList.toggle('on', on);
    },
  };
}
