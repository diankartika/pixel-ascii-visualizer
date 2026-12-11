// =====================================================================
//  NOT MUSIK
//  Sprite not untuk adegan kotak musik.
//
// =====================================================================
import type { RGB } from '../types.ts';
import { dput } from '../core/canvas.ts';

export const NOTE = ['..##.', '..#.#', '..#..', '..#..', '###..', '###..', '.#...'];
export function drawNote(x: number, y: number, col: RGB, alpha = 1): void {
  for (let ry = 0; ry < NOTE.length; ry++)
    for (let rx = 0; rx < NOTE[ry].length; rx++)
      if (NOTE[ry][rx] === '#') dput(x + rx, y + ry, col, alpha);
}
