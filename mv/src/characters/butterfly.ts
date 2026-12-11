// =====================================================================
//  KUPU-KUPU
//  Sprite pixel tetap (bukan parametrik). Versi kecil & besar (close-up).
//  Huruf di sprite: w = sayap, e = tepi sayap, b = badan, . = kosong.
//
//  ✏️  Ubah bentuk sayap langsung di BF_SMALL / BF_BIG.
// =====================================================================
import { put } from '../core/canvas.ts';
import { scalec } from '../core/math.ts';
import { COL } from '../core/palette.ts';

export const BF_SMALL = [
  ['ee...ee', 'eww.wwe', '.wwbww.', '.ew.we.', '..e.e..'],
  ['.......', '.ew.we.', '.wwbww.', '..wbw..', '.......'],
  ['.......', '...w...', '..wbw..', '...b...', '.......'],
];
export const BF_BIG = [
  ['ee.......ee', 'ewwe...ewwe', 'ewwwe.ewwwe', '.ewwwbwwwe.', '..eewbwee..', '..ewwbwwe..', '..ewe.ewe..', '...e...e...'],
  ['...........', '..ee...ee..', '..ewe.ewe..', '..ewwbwwe..', '...ewbwe...', '...ewbwe...', '....e.e....', '...........'],
  ['...........', '...........', '....ebe....', '....wbw....', '....ebe....', '.....b.....', '...........', '...........'],
];
export const BF_SEQ = [0, 1, 2, 1];
/** frame: bilangan bulat yang terus naik (kepakan); big: versi close-up; blue: sayap biru */
export function drawButterfly(x: number, y: number, frame: number, glow = 1, big = false, blue = false): void {
  const set = big ? BF_BIG : BF_SMALL, rows = set[BF_SEQ[((frame % 4) + 4) % 4]];
  const wing = scalec(blue ? COL.blueWing : COL.wing, glow), edge = scalec(blue ? COL.blueEdge : COL.wingEdge, glow);
  const hw = rows[0].length >> 1, hh = rows.length >> 1;
  for (let ry = 0; ry < rows.length; ry++)
    for (let rx = 0; rx < rows[ry].length; rx++) {
      const ch = rows[ry][rx];
      if (ch !== '.') put(x - hw + rx, y - hh + ry, ch === 'w' ? wing : ch === 'e' ? edge : COL.bfBody);
    }
}
