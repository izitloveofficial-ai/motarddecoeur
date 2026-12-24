// Musique de Noël générée note par note : « Jingle Bells » (James Lord Pierpont, 1857, domaine public),
// jouée par des clochettes, une basse et des grelots de traîneau. Aucun enregistrement existant n'est utilisé.
// jingleBells(seconds, rate) → Float32Array mono, valeurs entre -1 et 1.

const BPM = 150;
const BEAT = 60 / BPM;
const HZ = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25 };
const note = (n, oct = 1) => HZ[n] * oct;

// Refrain : [note, durée en temps]
const L1 = [["E4", 1], ["E4", 1], ["E4", 2], ["E4", 1], ["E4", 1], ["E4", 2], ["E4", 1], ["G4", 1], ["C4", 1.5], ["D4", 0.5], ["E4", 4]];
const L2 = [["F4", 1], ["F4", 1], ["F4", 1.5], ["F4", 0.5], ["F4", 1], ["E4", 1], ["E4", 1], ["E4", 0.5], ["E4", 0.5], ["E4", 1], ["D4", 1], ["D4", 1], ["E4", 1], ["D4", 2], ["G4", 2]];
const L4 = [["F4", 1], ["F4", 1], ["F4", 1], ["F4", 1], ["F4", 1], ["E4", 1], ["E4", 1], ["E4", 0.5], ["E4", 0.5], ["G4", 1], ["G4", 1], ["F4", 1], ["D4", 1], ["C4", 4]];
const MELODY = [...L1, ...L2, ...L1, ...L4];
// Un accord (fondamentale) par mesure de 4 temps.
const CHORDS = ["C4", "C4", "C4", "C4", "F4", "C4", "D4", "G4", "C4", "C4", "C4", "C4", "F4", "C4", "G4", "C4"];
const LOOP_BEATS = 64;

/** Clochette : partiels inharmoniques à décroissance rapide (son de glockenspiel). */
function bell(out, rate, t0, f, amp) {
  const parts = [
    [1, 1, 2.2],
    [2.76, 0.35, 5],
    [5.4, 0.15, 9],
  ];
  const len = Math.floor(rate * 1.6);
  const s0 = Math.floor(t0 * rate);
  for (let i = 0; i < len && s0 + i < out.length; i++) {
    const t = i / rate;
    const attack = Math.min(1, t / 0.004);
    let v = 0;
    for (const [m, a, d] of parts) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-d * t);
    out[s0 + i] += amp * attack * v;
  }
}

/** Basse douce (sinus + harmonique) pour soutenir la mélodie. */
function bass(out, rate, t0, f, dur, amp) {
  const len = Math.floor(rate * dur);
  const s0 = Math.floor(t0 * rate);
  for (let i = 0; i < len && s0 + i < out.length; i++) {
    const t = i / rate;
    const env = Math.min(1, t / 0.01) * Math.exp(-3 * t);
    out[s0 + i] +=
      amp * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * 2 * f * t));
  }
}

/** Grelots de traîneau : bruit aigu très bref (bruit blanc filtré passe-haut). */
function sleigh(out, rate, t0, amp, seed) {
  let x = seed * 9301 + 49297;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  const len = Math.floor(rate * 0.12);
  const s0 = Math.floor(t0 * rate);
  let prev = 0;
  for (let i = 0; i < len && s0 + i < out.length; i++) {
    const t = i / rate;
    const n = rnd();
    const hp = n - prev; // passe-haut simple
    prev = n;
    const shimmer = 0.6 + 0.4 * Math.sin(2 * Math.PI * 38 * t);
    out[s0 + i] += amp * hp * shimmer * Math.exp(-28 * t);
  }
}

export function jingleBells(seconds, rate) {
  const out = new Float32Array(Math.ceil(seconds * rate));
  const loopDur = LOOP_BEATS * BEAT;
  for (let loop = 0; loop * loopDur < seconds; loop++) {
    const base = loop * loopDur;
    let beat = 0;
    for (const [n, d] of MELODY) {
      bell(out, rate, base + beat * BEAT, note(n, 2), 0.32);
      beat += d;
    }
    CHORDS.forEach((n, bar) => {
      const t = base + bar * 4 * BEAT;
      bass(out, rate, t, note(n, 0.5), 2 * BEAT, 0.28);
      bass(out, rate, t + 2 * BEAT, note(n, 0.5) * 1.5, 2 * BEAT, 0.2); // quinte
    });
    for (let e = 0; e < LOOP_BEATS * 2; e++) {
      const accent = e % 4 === 2 ? 1 : 0.45; // accent sur les temps 2 et 4
      sleigh(out, rate, base + e * BEAT * 0.5, 0.22 * accent, loop * 1000 + e);
    }
  }
  // Fondu de sortie d'une seconde et normalisation.
  const fade = Math.floor(rate * 1);
  for (let i = 0; i < fade && i < out.length; i++) out[out.length - 1 - i] *= i / fade;
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < out.length; i++) out[i] /= peak;
  return out;
}
