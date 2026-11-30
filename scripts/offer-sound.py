"""Pechkas' offer sound, "Ringing" (the owner's choice, 1 December 2026, A157): three soft water
drops, each a nearly pure note that bends up into its pitch (E5, A5, C#6) and keeps ringing, so
the three build into one chord, with a soft E6 above the last and a low warm A under them. One
second, then a clean stop. Made from nothing: no samples, nobody else's sound.

    python3 scripts/offer-sound.py /tmp/sound          # writes /tmp/sound/ringing.wav

then, as the file in the app was made (apps/mobile/assets/sounds/offer.mp3, played by
apps/mobile/src/sound.ts): measure its loudness, bring it to -11.3 LUFS, mono mp3:

    ffmpeg -i ringing.wav -af ebur128 -f null -        # read "I:" in the summary, say -12.8
    ffmpeg -i ringing.wav -af "volume=1.5dB,alimiter=limit=0.9:attack=2:release=60:level=false" \
           -ac 1 -codec:a libmp3lame -b:a 160k offer.mp3

The offer notification plays the same sound when the app is closed (A158). A notification cannot
play an mp3 on an iPhone, so that copy is a .wav from the same master with the same loudness
(apps/mobile/assets/sounds/pechkas_offer.wav, put into the build by the expo-notifications plugin
in app.json; changing it needs a new build):

    ffmpeg -i ringing.wav -af "volume=1.5dB,alimiter=limit=0.9:attack=2:release=60:level=false" \
           -ac 1 -ar 44100 -c:a pcm_s16le pechkas_offer.wav
"""
import numpy as np, wave, sys, os
R = 44100
END = 1.03                                   # the sound; the rest of the file is the room dying away
N = int(1.30 * R)
T = np.arange(N) / R
rng = np.random.default_rng(9)
STOP = np.clip((END - T) / 0.04, 0, 1)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)   # a note's pitch from its MIDI number (69 is A4, 440 Hz)

def smooth(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)

def tone(f, on, level, tau, attack=0.016, octave=0.10, bend_from=None, bend=0.05):
    """A soft, almost pure note with a quiet octave above it that arrives a moment later. With
    bend_from it starts lower and bends up into its pitch in a few hundredths of a second: a drop.
    Returns (the sound, its loudness curve)."""
    t = T - on; live = t >= 0; t = np.where(live, t, 0)
    if bend_from:
        ph = 2 * np.pi * np.cumsum(f * (bend_from + (1 - bend_from) * (1 - np.exp(-t / bend))) * live) / R
    else:
        ph = 2 * np.pi * f * t
    env = smooth(t / attack) * np.exp(-t / tau) * live
    return (np.sin(ph) + octave * smooth(t / 0.05) * np.sin(2 * ph)) * env * level, env * level

def low(f, pushes, level, duck=0.84):
    """The low warm note: it dips under each drop and fills in again as the drop fades."""
    push = np.zeros(N)
    for e in pushes: push = np.maximum(push, e)
    push = np.clip(push / 0.9, 0, 1)
    k = np.exp(-1 / (0.012 * R)); s = 0.0; sm = np.empty(N)
    for i, v in enumerate(push): s = v if v > s else k * s + (1 - k) * v; sm[i] = s
    x = np.sin(2 * np.pi * f * T) + 0.10 * np.sin(2 * np.pi * 2 * f * T) + 0.14 * np.sin(2 * np.pi * 3 * f * T)
    return x * (1 - duck * sm) * smooth(T / 0.10) * level

def room(x, wet):
    """A small, soft room: about one part in seven of the sound is the room."""
    n = int(0.34 * R); t = np.arange(n) / R
    ir = rng.standard_normal(n) * np.exp(-t / 0.06); ir[: int(0.01 * R)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
    M = 1 << (len(x) + n - 1).bit_length()
    return x + wet * np.fft.irfft(np.fft.rfft(x, M) * np.fft.rfft(ir, M), M)[: len(x)]

def drop(m, on, level, tau):
    return tone(hz(m), on, level, tau, attack=0.006, bend_from=0.62, bend=0.035)

def ringing():
    p = [drop(76, 0.00, .66, 0.60), drop(81, 0.24, .66, 0.55), drop(85, 0.48, .86, 0.42), tone(hz(88), 0.52, .42, 0.42, attack=0.05)]
    return room(sum(a for a, _ in p) + low(hz(57), [e for _, e in p], 0.66), 0.14)

# The room is made from this generator's numbers. Two other sounds were made before Ringing on the
# day the owner chose it; their rooms are drawn here and thrown away, so this file comes out exactly
# as the one he heard, sample for sample.
rng.standard_normal(int(0.34 * R)); rng.standard_normal(int(0.34 * R))

out = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(out, exist_ok=True)
x = ringing() * STOP; x = x / np.max(np.abs(x)) * 0.8
with wave.open(f'{out}/ringing.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
