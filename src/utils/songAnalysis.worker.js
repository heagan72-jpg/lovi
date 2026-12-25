import { analyse } from './songAnalysis.js';

onmessage = ({ data: { id, samples, rate, part } }) => {
  let traits = null;
  try { traits = analyse(samples, rate, part); } catch { /* then it is mixed without */ }
  postMessage({ id, traits });
};
