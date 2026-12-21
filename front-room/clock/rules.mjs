// What the web clock shows, and when. The app's own door does the same (lib/features/door/rest_face.dart).

/** The time as the door has it: no "am", no leading nought. */
export const face = (d, twelve) => `${twelve ? d.getHours() % 12 || 12 : d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

/** [mode]: 'auto' is night from 22:00 to 6:30; 'on' and 'off' are the owner's word. */
export function night(d, mode) {
  if (mode !== 'auto') return mode === 'on';
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= 22 * 60 || m < 6 * 60 + 30;
}

/** Where everything stands this minute, in points from its place: a slow loop, so no screen keeps one bright shape. */
export function drift(d) {
  const a = (d.getMinutes() / 60) * 2 * Math.PI;
  return [Math.round(Math.sin(a) * 110) / 10, Math.round(Math.sin(a * 2) * 70) / 10];
}
