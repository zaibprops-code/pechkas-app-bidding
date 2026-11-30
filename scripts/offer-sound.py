"""Pechkas' offer sound, made from nothing (no samples, no library): a soft
celesta-like keyboard tone, in tune, with a felt hammer and a small real room.
Each sound has a full version (first offer) and a short one (its last notes,
for the offers after it). The app plays sound 1: apps/mobile/assets/sounds/
offer.mp3 and offer-short.mp3, played by apps/mobile/src/sound.ts.

    python3 scripts/offer-sound.py /tmp/sound     # writes 1-full.wav, 1-short.wav, ...

then, for each file, measure its loudness and bring it to -12 LUFS, mono mp3:

    ffmpeg -i 1-full.wav -af ebur128 -f null -     # read "I:" in the summary, say -16.4
    ffmpeg -i 1-full.wav -af "volume=4.4dB,alimiter=limit=0.89:attack=1:release=50:level=false" \
           -ac 1 -codec:a libmp3lame -b:a 96k offer.mp3
"""
import numpy as np, wave, sys, os
R = 44100
rng = np.random.default_rng(7)          # fixed, so the file is always the same

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / R); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y

HAMMER = lowpass(rng.standard_normal(int(0.006 * R)), 5000) * np.hanning(int(0.006 * R))

def key(f, length, ring):
    """One note. Partials in tune (a hair of piano stretch), higher ones die
    sooner, a 1.5 ms rise (no click), a second string 1.6 cents sharp for warmth."""
    t = np.arange(int(length * R)) / R
    amps = [1.0, 0.42, 0.20, 0.09, 0.045, 0.02]
    s = np.zeros_like(t)
    for k, a in enumerate(amps, 1):
        fk = k * f * np.sqrt(1 + 0.00025 * k * k)
        if fk > 16000: break
        tau = ring / (1 + 1.1 * (k - 1))
        dec = np.exp(-t / tau)
        s += a * dec * (np.sin(2 * np.pi * fk * t) + 0.45 * np.sin(2 * np.pi * fk * 2 ** (1.6 / 1200) * t + 1.1))
    s *= np.minimum(1, t / 0.0015)
    s[:len(HAMMER)] += 0.35 * HAMMER          # the felt touching the bar
    return s

def room(x):
    """A small furnished room: 12 ms before the first reflection, then a soft
    tail that is mostly gone in 0.4 s. About one part in six is room."""
    n = int(0.7 * R); t = np.arange(n) / R
    ir = lowpass(rng.standard_normal(n), 4500) * np.exp(-t / 0.11)
    ir[: int(0.012 * R)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    L = len(x) + n; N = 1 << (L - 1).bit_length()
    wet = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[: len(x)]
    return x + 0.42 * wet

def render(notes, length):
    out = np.zeros(int(length * R))
    for at, midi, gain, ring in notes:
        s = key(hz(midi), length - at, ring) * gain
        a = int(at * R); out[a:a + len(s)] += s[: len(out) - a]
    out = room(out)
    f0 = int((length - 0.22) * R); out[f0:] *= np.linspace(1, 0, len(out) - f0) ** 2
    return out / np.max(np.abs(out)) * 0.8

def save(name, x):
    with wave.open(name, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes((x * 32767).astype('<i2').tobytes())

# Notes are (seconds, MIDI note, loudness, ring in seconds). A major: A5=81 C#6=85 E6=88 F#6=90 A6=93; B5=83, A4=69.
SOUNDS = {
  # 1 "Arrive": up, a step down, up again, and it settles on a two-note chord that ends on A, home.
  '1': ([(0.00, 81, .70, .30), (0.11, 88, .75, .30), (0.22, 85, .65, .30), (0.36, 90, .80, .35),
         (0.56, 88, .80, 1.0), (0.56, 93, 1.0, 1.0), (0.56, 69, .30, 1.0)], 1.95),
  # 2 "Swoop": down three notes, then back up three, landing high and open.
  '2': ([(0.00, 88, .75, .25), (0.09, 85, .70, .25), (0.18, 81, .70, .28), (0.34, 85, .75, .28),
         (0.43, 88, .80, .30), (0.56, 93, 1.0, 1.0), (0.56, 85, .55, 1.0), (0.56, 69, .30, 1.0)], 1.95),
  # 3 "Calm": a question and its answer, slower; the answer ends on the chord.
  '3': ([(0.00, 81, .75, .40), (0.16, 85, .80, .45), (0.44, 83, .75, .40), (0.60, 88, .85, .50),
         (0.86, 85, .65, 1.0), (0.86, 93, 1.0, 1.0), (0.86, 69, .30, 1.0)], 2.1),
}
SHORT_FROM = {'1': 0.36, '2': 0.43, '3': 0.60}   # the short version: from the note before the last chord

out = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(out, exist_ok=True)
for name, (notes, length) in SOUNDS.items():
    save(f'{out}/{name}-full.wav', render(notes, length))
    s0 = SHORT_FROM[name]
    short = [(at - s0, m, g, r) for at, m, g, r in notes if at >= s0 - 1e-9]
    save(f'{out}/{name}-short.wav', render(short, 1.0))
