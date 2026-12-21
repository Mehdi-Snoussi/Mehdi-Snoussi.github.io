// Racks nobody pours: drawn once, and again when their room changes.
import { Rack } from './rack.mjs';

for (const el of document.querySelectorAll('[data-board]')) { const board = JSON.parse(el.dataset.board), r = new Rack(el); r.show(board); if (board.length > 1) new ResizeObserver(() => r.show(board)).observe(el); }
