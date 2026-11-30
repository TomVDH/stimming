// Load order: cabin/bokeh runs first.
import './bokeh.ts';
import * as THREE from 'three';
import { qs } from '../setup.ts';
import { ROUTE } from '../route/load.ts';
import { TAU } from '../world/base.ts';
import { W } from './window.ts';

// The train's railway: ?train= first, then ride.json; else the Swiss one.
const TRAIN = qs.get('train') ?? ROUTE.ride.train ?? 'sbb';
// The NS mark at centre x, y and width w: two arrows, each the other turned half round.
function nsMark(g: CanvasRenderingContext2D, x: number, y: number, w: number) {
  g.save();
  g.translate(x, y);
  g.scale(w / 750, w / 750);
  g.beginPath(); g.rect(-375, -146.5, 750, 293); g.clip();
  g.lineWidth = 58.5; g.lineJoin = 'miter'; g.miterLimit = 10; g.lineCap = 'butt';
  for (const s of [1, -1]) {
    // The arrowhead: two arms that run out past the mark's edge.
    g.beginPath();
    g.moveTo(s * -134, s * 200); g.lineTo(s * -334, 0); g.lineTo(s * -134, s * -200);
    g.stroke();
    // The shaft: along one edge, a bend across, then along the middle to the far head.
    g.beginPath();
    g.moveTo(s * -230, s * -117);
    g.arcTo(s * -55, s * -117, s * 80, 0, 60);
    g.arcTo(s * 80, 0, s * 334, 0, 60);
    g.lineTo(s * 334, 0);
    g.stroke();
  }
  g.restore();
}
// The NMBS mark: a B in an oval ring.
function nmbsMark(g: CanvasRenderingContext2D, x: number, y: number) {
  g.lineWidth = 8;
  g.beginPath(); g.ellipse(x, y, 50, 33, 0, 0, TAU); g.stroke();
  g.font = '800 46px Gabarito, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('B', x, y + 2);
}

// The seat-number plate: two seat numbers either side of a thin rule.
{
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  W.tSeat.value = t;
  const draw = () => {
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = '#fff';
    g.font = '700 70px Gabarito, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('45', 66, 68);
    g.fillText('46', 190, 68);
    g.fillRect(126, 30, 4, 68);
    t.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
}
// The maker's etching: small frosted marks in the low corner of the pane.
{
  // Top half: the maker's stamp. Bottom half: the railway's double arrow and cross.
  const c = Object.assign(document.createElement('canvas'), { width: 600, height: 240 });
  const tStamp = new THREE.CanvasTexture(c);
  W.tStamp.value = tStamp;
  const draw = () => {
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 600, 240);
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineWidth = 4;
    g.beginPath(); g.arc(52, 60, 34, 0, TAU); g.stroke();
    g.font = '700 34px Gabarito, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('E2', 52, 62);
    g.textAlign = 'left';
    g.font = '600 30px Gabarito, sans-serif';
    g.fillText('43R-00 1907  AS2', 104, 42);
    g.font = '500 24px Gabarito, sans-serif';
    g.fillText('TEMPERED · 6 mm · M 117', 104, 84);
    if (TRAIN === 'ns') nsMark(g, 505, 180, 150);
    else if (TRAIN === 'nmbs') nmbsMark(g, 505, 180);
    else {
      // The Swiss mark: a frame, a cross, and an arrowhead at each end of its bar.
      g.lineWidth = 3;
      g.strokeRect(430, 142, 150, 76);
      g.fillRect(498, 155, 14, 50);
      g.fillRect(456, 173, 98, 14);
      g.lineWidth = 13; g.lineJoin = 'miter';
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(505 + sx * 31, 158); g.lineTo(505 + sx * 53, 180); g.lineTo(505 + sx * 31, 202);
        g.stroke();
      }
    }
    g.font = '600 26px Gabarito, sans-serif';
    g.textAlign = 'right';
    g.fillText(TRAIN === 'ns' ? 'NS' : TRAIN === 'nmbs' ? 'NMBS SNCB' : 'SBB CFF FFS', 416, 181);
    tStamp.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
}
