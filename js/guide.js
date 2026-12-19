// Guiden: en gul pil som guppar och pekar på det man ska trycka på, med en kort text (Carl 2026-12-13: «pilen så den
// kan hjälpa till att komma igång … bygga rum, anställa, sätta ut saker, flytta saker, snurra rummen»). Mönstret kommer
// från Cafe Tycoon (nextStep + drawArrow i scenes/day.js): steget räknas fram ur spelets läge varje bildruta, inget
// manus att hålla i takt. Knapparna anmäler sin ruta med mark(id, …) när de ritas; game.js väljer vilket id pilen
// pekar på (eller en punkt i världen).
import { text, tw } from './ui.js';

const rects = new Map();
export const guide = {
  reset() { rects.clear(); },
  mark(id, x, y, w, h) { rects.set(id, { x, y, w, h }); },
  rect(id) { return rects.get(id) || null; },
};

// pil mot (x, y): pekar nedåt från ovan, eller uppåt när målet ligger högt upp på skärmen
export function drawArrow(c, x, y, label, tm, W, up = y < 64, step = null) {
  const bob = Math.round(Math.sin(tm * 6) * 2);
  x = Math.round(x);
  const tip = up ? Math.round(y) + 2 + bob : Math.round(y) - 2 + bob;
  const s = up ? -1 : 1;                       // s = 1: spetsen nedåt
  const ink = '#17151a', gold = '#ffd23f';
  // kontur + fyllning: skaft 5 brett, huvud 11 brett
  const row = (dy, half, col) => { c.fillStyle = col; c.fillRect(x - half, tip - s * dy, half * 2 + 1, 1); };
  for (let i = 0; i <= 6; i++) row(i, i + 1, ink);
  for (let i = 7; i <= 14; i++) row(i, 3, ink);
  for (let i = 1; i <= 5; i++) row(i, i - 1, gold);
  row(6, 5, gold);
  for (let i = 7; i <= 13; i++) row(i, 2, gold);
  // texten bakom skaftet
  if (!label) return;
  // «Steg 3 av 12» efter texten (rapporten 17 dec: «så att spelaren ser att det tar slut»)
  const sw = step ? tw(step) + 8 : 0;
  const lw = tw(label) + 8 + sw, lh = 11;
  const lx = Math.max(2, Math.min(W - lw - 2, x - (lw >> 1)));
  const ly = up ? tip + 16 : tip - 16 - lh;
  c.fillStyle = ink; c.fillRect(lx - 1, ly - 1, lw + 2, lh + 2);
  c.fillStyle = '#2b1d2e'; c.fillRect(lx, ly, lw, lh);
  text(c, label, lx + 4, ly + 3, { color: gold });
  if (step) { c.fillStyle = '#4a3a55'; c.fillRect(lx + lw - sw, ly, sw, lh); text(c, step, lx + lw - sw + 4, ly + 3, { color: '#d8cfe8' }); }
}
