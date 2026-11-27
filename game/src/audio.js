// All sound is synthesised with WebAudio: no audio files, no network.
// Each effect is a short envelope over one or two oscillators, and the
// little tunes are schedules of notes. Sound starts only after the first
// user gesture, and M toggles it.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let alarmTimer = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function unlock() {
    ensure();
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (muted) this.stopAlarm();
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone(320, 0.16, 'square', 0.10, 0, 620);
    },
    gobble() {
      // Two quick descending clucks, the turkey's signature.
      tone(520, 0.09, 'square', 0.12, 0, 300);
      tone(430, 0.09, 'square', 0.12, 0.1, 260);
      tone(360, 0.12, 'square', 0.1, 0.2, 220);
    },
    pickup() {
      tone(660, 0.08, 'sine', 0.14);
      tone(880, 0.12, 'sine', 0.14, 0.07);
    },
    feather() {
      tone(523, 0.09, 'triangle', 0.14);
      tone(659, 0.09, 'triangle', 0.14, 0.08);
      tone(784, 0.16, 'triangle', 0.14, 0.16);
    },
    hurt() {
      tone(200, 0.25, 'sawtooth', 0.16, 0, 90);
      tone(140, 0.2, 'sawtooth', 0.12, 0.05, 70);
    },
    hide() {
      tone(300, 0.3, 'sine', 0.08, 0, 180);
    },
    click() {
      tone(700, 0.05, 'square', 0.08);
    },
    startAlarm() {
      if (alarmTimer !== null || muted) return;
      alarmTimer = window.setInterval(() => {
        if (!muted) tone(980, 0.12, 'square', 0.05, 0, 920);
      }, 420);
    },
    stopAlarm() {
      if (alarmTimer !== null) {
        window.clearInterval(alarmTimer);
        alarmTimer = null;
      }
    },
    caught() {
      // A sad little descending line.
      tone(392, 0.22, 'triangle', 0.16);
      tone(330, 0.22, 'triangle', 0.16, 0.2);
      tone(262, 0.22, 'triangle', 0.16, 0.4);
      tone(196, 0.5, 'triangle', 0.16, 0.6);
    },
    escaped() {
      // A bright Thanksgiving-morning jingle.
      const notes = [523, 659, 784, 1047, 784, 1047, 1319];
      notes.forEach((freq, i) => tone(freq, 0.18, 'triangle', 0.15, i * 0.13));
    },
  };
}
