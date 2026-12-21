import { solve } from './solve.mjs';
onmessage = e => postMessage(solve(e.data));
