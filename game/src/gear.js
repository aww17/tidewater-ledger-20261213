// Gear and clock helpers: tiny read-only views over the player's owned and equipped kit, plus the
// day clock formatting the HUD and the shop share. Kept apart from state.js's rule engine so the
// HUD can compute labels without pulling in the bite or shop code.

import { BAITS, LINES, LURES, RODS, DAY, SHIFTS, shiftAt } from './data.js';

export function gearById(list, id) {
  return list.find((g) => g.id === id) ?? list[0];
}

export function rodOf(s) {
  return gearById(RODS, s.equipped.rod);
}

export function lineOf(s) {
  return gearById(LINES, s.equipped.line);
}

export function lureOf(s) {
  return gearById(LURES, s.equipped.lure);
}

export function baitOf(s) {
  return gearById(BAITS, s.equipped.bait);
}

export function baitCount(s) {
  return s.owned.baits[s.equipped.bait] ?? 0;
}

export function shiftOf(s) {
  return shiftAt(s.dayT);
}

export function clockOf(s) {
  return DAY.startHour + (DAY.endHour - DAY.startHour) * s.dayT;
}

export function formatClock(hours) {
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  const suffix = h < 12 ? 'am' : 'pm';
  const shown = h % 12 === 0 ? 12 : h % 12;
  return `${shown}:${m.toString().padStart(2, '0')} ${suffix}`;
}

/** Hours of game time left before dusk. */
export function hoursLeft(s) {
  return Math.max(0, DAY.endHour - clockOf(s));
}

export { SHIFTS, BAITS, RODS, LINES, LURES };
