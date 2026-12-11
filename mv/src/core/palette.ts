// =====================================================================
//  PALET BERSAMA
//  Warna yang dipakai lintas adegan supaya gayanya konsisten.
//
//  ✏️  Ganti warna kupu-kupu, kunang-kunang, daun, dll. di sini.
// =====================================================================
import { hex } from './math.ts';

export const COL = {
  sparkle: hex('#fff6d8'), glow: hex('#ffd98a'), firefly: hex('#e8ffa0'),
  wing: hex('#fff0b8'), wingEdge: hex('#ffc957'), bfBody: hex('#8a5a22'),
  blueWing: hex('#e8f6ff'), blueEdge: hex('#8fd0f0'),
  leafNight: ['#2e5e36', '#1e452a', '#12301d'].map(hex),
  leafDeep: ['#1d3f26', '#132e1b', '#0b1f12'].map(hex),
  leafMid: ['#6aa640', '#467f33', '#2c5e28'].map(hex),
  leafBright: ['#c4e05a', '#8cc43a', '#4f9a32'].map(hex),
  outline: hex('#1a1020'),
};
