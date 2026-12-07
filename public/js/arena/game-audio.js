(() => {
  'use strict';

  const Context = window.AudioContext || window.webkitAudioContext;
  const save = window.RPGSaveSystem;
  let settings = save.get().settings;
  let context;
  let musicGain;
  let effectsGain;
  let noiseBuffer;
  let musicLoad;
  let musicElement;

  function setSettings(next) {
    settings = next;
    if (!context) return;
    const now = context.currentTime;
    const enabled = settings.soundEnabled;
    musicGain.gain.setTargetAtTime(enabled ? settings.musicVolume * .0045 : 0, now, .025);
    effectsGain.gain.setTargetAtTime(enabled ? settings.effectsVolume * .007 : 0, now, .015);
    if (context.state === 'running') startMusic();
  }

  function startMusic() {
    if (musicLoad || !settings.soundEnabled || settings.musicVolume === 0) return;
    if (!musicElement) {
      musicElement = document.createElement('audio');
      musicElement.src = 'assets/audio/shippuden.mp3?v=1';
      musicElement.loop = true;
      musicElement.preload = 'auto';
      musicElement.hidden = true;
      document.body.append(musicElement);
      context.createMediaElementSource(musicElement).connect(musicGain);
    }
    if (!musicElement.paused) return;
    musicLoad = musicElement.play()
      .catch(() => console.warn('Não foi possível tocar a trilha ninja. Toque na tela para tentar novamente.'))
      .finally(() => { musicLoad = null; });
  }

  function unlockAudio() {
    if (!Context) return;
    if (!context) {
      try { context = new Context(); } catch { return; }
      musicGain = context.createGain();
      effectsGain = context.createGain();
      musicGain.gain.value = 0;
      effectsGain.gain.value = 0;
      musicGain.connect(context.destination);
      effectsGain.connect(context.destination);
      noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * .55), context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      setSettings(settings);
    }
    if (context.state === 'running') { startMusic(); return; }
    context.resume().then(startMusic, () => {});
  }

  function envelope(level, start, length) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + .009);
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    gain.connect(effectsGain);
    return gain;
  }

  function tone(from, to, length, level, type = 'sine', delay = 0) {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    oscillator.connect(envelope(level, start, length));
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  function noise(from, to, length, level, filterType = 'bandpass') {
    const start = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = .9;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(filter);
    filter.connect(envelope(level, start, length));
    source.start(start, Math.random() * (noiseBuffer.duration - length), length);
  }

  function chime(frequencies, step, level) {
    frequencies.forEach((frequency, index) => tone(frequency, frequency, .28, level, 'triangle', step * index));
  }

  const cues = {
    jump() { tone(160, 360, .17, .13, 'triangle'); noise(840, 420, .11, .08); },
    swing() { noise(2200, 630, .12, .26); },
    kick() { noise(1350, 400, .18, .31); },
    hit() { tone(145, 49, .16, .44); noise(1700, 250, .13, .45); },
    hurt() { tone(187, 62, .23, .45, 'triangle'); noise(920, 210, .22, .3); },
    dodge() { noise(760, 2500, .15, .22); },
    water() { noise(590, 2600, .31, .35); tone(520, 190, .27, .2); },
    fire() { noise(2300, 180, .46, .48, 'lowpass'); tone(160, 51, .29, .26, 'triangle'); },
    chakra() { tone(274, 115, .28, .32, 'triangle'); tone(645, 193, .21, .15, 'sine', .026); },
    summon() { tone(117, 44, .47, .55); noise(1920, 330, .35, .45); chime([392, 587, 784], .07, .14); },
    clear() { chime([294, 440, 587], .09, .18); },
    victory() { chime([294, 392, 440, 587, 698], .11, .22); },
    defeat() { chime([294, 233, 147], .16, .21); },
  };

  document.addEventListener('click', unlockAudio, { capture: true });
  document.addEventListener('keydown', unlockAudio, { capture: true });
  window.addEventListener('rpg:changed', event => setSettings(event.detail.settings));
  window.GameAudio = {
    setSettings,
    play(cue) {
      if (context?.state === 'running' && settings.soundEnabled && settings.effectsVolume > 0) cues[cue]?.();
    },
  };
})();
