// Sorting: the algorithm tray's tiles for the shared Bar v3 tray (shared/signal-tray.js).
// Short descriptions follow the generators in algos.js.
const ABOUT = {
  bubble: 'Compare neighbours; larger rods bubble right on each pass.',
  cocktail: 'Bubble in both directions, moving extremes to both ends.',
  oddeven: 'Alternate odd and even neighbour pairs until none swap.',
  comb: 'Compare rods across a shrinking gap, then finish with neighbours.',
  gnome: 'Walk forward when neighbours are ordered; step back after a swap.',
  circle: 'Compare from the ends inward, then repeat within each half.',
  insertion: 'Take each rod and insert it into the sorted section.',
  binary: 'Use binary search to find each rod’s place in the sorted section.',
  shell: 'Sort rods far apart first, then reduce the gap to one.',
  selection: 'Find the shortest remaining rod and put it next in line.',
  double: 'Find both extremes and place them at opposite ends.',
  cycle: 'Count smaller rods to find each rod’s final position.',
  pancake: 'Flip sections from the front to move the tallest rod into place.',
  merge: 'Split the row into halves, then merge the sorted halves.',
  bottomup: 'Merge neighbouring runs of one, then two, then four rods.',
  natural: 'Find runs already in order and merge neighbouring runs.',
  quick: 'Choose a pivot, partition around it, then sort each side.',
  hoare: 'Scan inward from both ends, swapping rods across a pivot.',
  dualpivot: 'Use two pivots to divide the row into three sections.',
  threeway: 'Divide rods into groups below, equal to and above a pivot.',
  intro: 'Start with quicksort; switch to heap sort if partitions run deep.',
  heap: 'Build a heap, then move its largest rod to the end repeatedly.',
  ternary: 'Use a heap with up to three children per parent.',
  radix: 'Group by base-four digits, starting with the least significant digit.',
  msd: 'Group by base-four digits, starting with the most significant digit.',
  bitonic: 'Sort halves in opposite directions, then merge them with fixed comparisons.',
  batcher: 'Merge ordered runs with a fixed pattern of odd and even comparisons.',
  stooge: 'Sort overlapping two-thirds sections three times. Very slow.',
  slow: 'Recursively find the largest rod, place it last, and repeat. Very slow.',
};

// Preview frames come from the same generators as the toy.
function preview(algorithm) {
  const values = [5, 1, 9, 3, 7, 0, 10, 4, 8, 2, 11, 6];
  const steps = algorithm(values);
  const well = document.createElement('span');
  well.className = 'sort-algo-well';
  for (let f = 0; f < 7; f++) {
    let step;
    for (let i = 0; i < 10; i++) {
      const result = steps.next();
      if (result.done) break;
      step = result.value;
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('sort-algo-frame');
    svg.style.setProperty('--frame', f);
    values.forEach((v, i) => {
      const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const height = 12 + v * 5.8;
      bar.setAttribute('x', String(5 + i * 7.6));
      bar.setAttribute('y', String(86 - height));
      bar.setAttribute('width', '5');
      bar.setAttribute('height', String(height));
      bar.setAttribute('rx', '2.5');
      const active = step && (i === step.i || i === step.j || i === step.to || i === step.from);
      bar.setAttribute('fill', active ? '#fff' : `oklch(${0.58 + v * 0.015} 0.16 ${275 + v * 13})`);
      svg.append(bar);
    });
    well.append(svg);
  }
  return well;
}

/**
 * The algorithm tray's tiles: a flipbook preview, a name and one line on what it does.
 * @param {[string, string, string, string?][]} list
 * @param {Record<string, Function>} algorithms
 */
export function algorithmItems(list, algorithms) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('algorithm-tray.css', import.meta.url).href;
  document.head.append(link);
  return list.map(([value, label, group, key]) => ({
    value, label, group, ...(key ? { key } : {}),
    // Every preview fills its well.
    size: 1,
    preview: preview(algorithms[value]),
    about: ABOUT[value],
    aria: `${label}. ${ABOUT[value]}${key ? ` Key ${key}.` : ''}`,
  }));
}
