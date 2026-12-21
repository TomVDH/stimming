// Only the dive starts the renderer.
export {};
if (document.body.hasAttribute('data-sound-lab')) await import('./soundlab.js');
else await import('./dive.js');
