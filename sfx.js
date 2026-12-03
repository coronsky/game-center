/**
 * コロン＆ムーンのゲームセンター - Web Audio API 効果音エンジン (ES2017)
 * 外部ファイル・ライブラリ不要 / iOS Safari 対応 / 自動ノード切断設計
 */
const SFX = (() => {
  'use strict';

  const STORAGE_KEY = 'lab_mm_snd';
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let isMuted = false;

  // localStorage から初期ミュート状態を読み込み ('0' または 'false' でミュート扱い)
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === '0' || saved === 'false') {
      isMuted = true;
    }
  } catch (e) {
    // プライベートブラウズ等でストレージ制限がある場合は無視
  }

  // AudioContext の遅延初期化と iOS Safari ロック解除
  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = isMuted ? 0 : 0.45; // マスターゲイン 0.5 以下

      // スマホスピーカーでの音割れ・連続再生時のピーク防止用リミッター
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 12;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.15;

      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      // 紙・木の質感用ホワイトノイズバッファ（1秒分を事前生成して使い回し）
      const sampleRate = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, sampleRate, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // 基本のオシレーター再生ヘルパー（クリックノイズ防止エンベロープ＆自動切断付き）
  function playTone(opts) {
    const c = ensureContext();
    if (!c) return;

    const now = c.currentTime + (opts.delay || 0);
    const dur = opts.duration || 0.15;
    const attack = opts.attack || 0.005;
    const peak = opts.gain || 0.4;
    const freq = opts.freq || 440;

    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (opts.endFreq) {
      if (opts.expFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + dur);
      } else {
        osc.frequency.linearRampToValueAtTime(opts.endFreq, now + dur);
      }
    }

    // クリックノイズを防ぐエンベロープ（0.0001から立ち上げ、最後もゼロ付近へ減衰）
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    let lastNode = osc;
    let filter = null;

    if (opts.filterFreq) {
      filter = c.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      filter.frequency.setValueAtTime(opts.filterFreq, now);
      if (opts.filterQ) filter.Q.setValueAtTime(opts.filterQ, now);
      lastNode.connect(filter);
      lastNode = filter;
    }

    lastNode.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + dur + 0.02);

    // 再生終了後にノードを確実に切断してメモリリーク防止
    osc.onended = () => {
      osc.disconnect();
      if (filter) filter.disconnect();
      gain.disconnect();
    };
  }

  // 紙・木の打撃感用ノイズ再生ヘルパー
  function playNoise(opts) {
    const c = ensureContext();
    if (!c || !noiseBuffer) return;

    const now = c.currentTime + (opts.delay || 0);
    const dur = opts.duration || 0.08;
    const attack = opts.attack || 0.004;
    const peak = opts.gain || 0.3;

    const src = c.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = c.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(opts.filterFreq || 1200, now);
    if (opts.endFilterFreq) {
      filter.frequency.linearRampToValueAtTime(opts.endFilterFreq, now + dur);
    }
    filter.Q.setValueAtTime(opts.filterQ || 2.0, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    src.start(now);
    src.stop(now + dur + 0.02);

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  // マリンバ・木琴風の温かみのある単音（基音＋柔らかい2倍音）
  function playMarimba(freq, duration, delay = 0, gainVal = 0.45) {
    playTone({
      type: 'sine',
      freq: freq,
      duration: duration,
      delay: delay,
      attack: 0.004,
      gain: gainVal
    });
    playTone({
      type: 'triangle',
      freq: freq * 2,
      duration: duration * 0.45,
      delay: delay,
      attack: 0.002,
      gain: gainVal * 0.22,
      filterType: 'lowpass',
      filterFreq: freq * 3
    });
  }

  // ベル・ハープ風のきらめき音（基音＋3倍音）
  function playBell(freq, duration, delay = 0, gainVal = 0.35) {
    playTone({
      type: 'sine',
      freq: freq,
      duration: duration,
      delay: delay,
      attack: 0.005,
      gain: gainVal
    });
    playTone({
      type: 'sine',
      freq: freq * 3,
      duration: duration * 0.35,
      delay: delay,
      attack: 0.003,
      gain: gainVal * 0.18
    });
  }

  // 各効果音の定義
  const SOUNDS = {
    // 普通のボタン。短くやわらかい「ポッ」
    ui_tap() {
      playTone({ type: 'sine', freq: 520, endFreq: 640, expFreq: true, duration: 0.065, attack: 0.004, gain: 0.38 });
    },

    // 大きい決定ボタン。明るい「ポン♪」
    ui_ok() {
      playMarimba(587.33, 0.14, 0, 0.42);    // D5
      playBell(880.00, 0.28, 0.06, 0.38);    // A5
    },

    // 戻る。下がる軽い「ポッ」
    ui_back() {
      playTone({ type: 'sine', freq: 560, endFreq: 390, expFreq: true, duration: 0.09, attack: 0.004, gain: 0.35 });
    },

    // やめる。小さく低い「コッ」
    ui_cancel() {
      playTone({ type: 'triangle', freq: 330, endFreq: 240, expFreq: true, duration: 0.075, attack: 0.003, gain: 0.35, filterFreq: 700 });
      playNoise({ filterType: 'bandpass', filterFreq: 900, filterQ: 3, duration: 0.03, gain: 0.15 });
    },

    // 紙をめくる「シャッ」（ノイズ+フィルタ）
    ui_page() {
      playNoise({ filterType: 'bandpass', filterFreq: 1100, endFilterFreq: 2400, filterQ: 1.4, duration: 0.13, attack: 0.015, gain: 0.35 });
      playNoise({ filterType: 'highpass', filterFreq: 1800, duration: 0.09, delay: 0.03, attack: 0.01, gain: 0.18 });
    },

    // パネルが開く。軽い「ポワッ」
    ui_open() {
      playTone({ type: 'sine', freq: 340, endFreq: 540, expFreq: true, duration: 0.16, attack: 0.025, gain: 0.32 });
      playBell(680, 0.22, 0.04, 0.2);
    },

    // ★獲得。きらっとした音。引数で1〜3を渡すと音程が段階的に上がる
    star_get(step = 1) {
      const s = Math.max(1, Math.min(3, Number(step) || 1));
      const baseNotes = [659.25, 783.99, 987.77]; // E5, G5, B5
      const root = baseNotes[s - 1];
      playBell(root, 0.22, 0, 0.38);
      playBell(root * 1.25, 0.32, 0.06, 0.36);
      playBell(root * 1.5, 0.45, 0.12, 0.34);
    },

    // クリア。短いファンファーレ（約2秒、長調・ハ長調）
    win() {
      // タ・タ・タ・ターン♪（C5 - E5 - G5 - C6）＋ハープ分散和音
      playMarimba(523.25, 0.22, 0.00, 0.42); // C5
      playMarimba(659.25, 0.22, 0.14, 0.42); // E5
      playMarimba(783.99, 0.24, 0.28, 0.44); // G5
      playBell(1046.50, 0.85, 0.44, 0.45);   // C6
      playMarimba(523.25, 0.75, 0.44, 0.30); // C5 和音支え

      // 後半のハープのきらめき（約1.95秒で完結）
      const harp = [659.25, 783.99, 1046.50, 1318.51, 1567.98];
      harp.forEach((f, idx) => {
        playBell(f, 0.65, 0.85 + idx * 0.09, 0.24);
      });
    },

    // 失敗。やさしい下降音（暗くしない）
    lose() {
      // F4 -> E4 -> D4 -> C4 の穏やかなマリンバ下降
      playMarimba(349.23, 0.26, 0.00, 0.36); // F4
      playMarimba(329.63, 0.26, 0.20, 0.34); // E4
      playMarimba(293.66, 0.28, 0.40, 0.32); // D4
      playTone({ type: 'sine', freq: 261.63, endFreq: 252, duration: 0.45, delay: 0.60, attack: 0.01, gain: 0.32 }); // C4
    },

    // 新ステージ解放。上昇するきらめき
    unlock() {
      const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1318.51];
      notes.forEach((f, i) => {
        playBell(f, 0.35 + i * 0.04, i * 0.065, 0.28 + i * 0.015);
      });
    },

    // コインを置く。木のカチッ
    coin_set() {
      playTone({ type: 'triangle', freq: 720, endFreq: 420, expFreq: true, duration: 0.055, attack: 0.002, gain: 0.45, filterFreq: 1600 });
      playNoise({ filterType: 'bandpass', filterFreq: 1800, filterQ: 4.0, duration: 0.035, attack: 0.001, gain: 0.32 });
    },

    // コインを外す。軽い「コトッ」
    coin_remove() {
      playTone({ type: 'sine', freq: 480, endFreq: 340, expFreq: true, duration: 0.065, attack: 0.003, gain: 0.36 });
      playNoise({ filterType: 'bandpass', filterFreq: 1300, filterQ: 3.5, duration: 0.03, delay: 0.015, attack: 0.002, gain: 0.18 });
    },

    // 立体ボタンを押し込むカチッ（短く）
    decide_press() {
      playTone({ type: 'triangle', freq: 620, endFreq: 310, expFreq: true, duration: 0.05, attack: 0.002, gain: 0.45, filterFreq: 1400 });
      playNoise({ filterType: 'bandpass', filterFreq: 2200, filterQ: 3.0, duration: 0.025, attack: 0.001, gain: 0.25 });
    },

    // 押せない時の鈍い「ポコ」
    decide_disabled() {
      playTone({ type: 'sine', freq: 210, endFreq: 165, expFreq: true, duration: 0.09, attack: 0.004, gain: 0.40 });
      playTone({ type: 'sine', freq: 185, endFreq: 140, expFreq: true, duration: 0.10, delay: 0.07, attack: 0.004, gain: 0.35 });
    },

    // ぴったり。明るい「ピコッ」（連続再生向けに0.15秒以内）
    reveal_paw() {
      playBell(880.00, 0.07, 0.00, 0.40);  // A5
      playBell(1318.51, 0.10, 0.04, 0.42); // E6（合計 0.14秒）
    },

    // 惜しい。少し控えめな「コロン」
    reveal_near() {
      playMarimba(493.88, 0.13, 0.00, 0.36); // B4
      playMarimba(587.33, 0.18, 0.08, 0.38); // D5
    },

    // 全部はずれ。ゆるい「ポヨン」
    reveal_none() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const dur = 0.26;
      const osc = c.createOscillator();
      const gain = c.createGain();

      osc.type = 'sine';
      // ゆるくたわむピッチカーブ
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(230, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.38, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    },

    // ヒント。ひらめきの「ピコーン」
    hint_use() {
      playBell(987.77, 0.12, 0.00, 0.36);  // B5
      playBell(1479.98, 0.48, 0.07, 0.42); // F#6
    },

    // 子犬の短い「ワン！」（周波数スイープ+フォルマント風フィルタ）
    dog_happy() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const dur = 0.16;

      const osc = c.createOscillator();
      osc.type = 'triangle';
      // 声帯の立ち上がりと落ち込み（ワン！）
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);
      osc.frequency.exponentialRampToValueAtTime(410, now + dur);

      // 子犬の口腔共鳴（フォルマント F1: ~850Hz, F2: ~1850Hz）
      const f1 = c.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(850, now);
      f1.Q.setValueAtTime(2.8, now);

      const f2 = c.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(1850, now);
      f2.Q.setValueAtTime(3.5, now);

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.65, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(gain);
      f2.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.02);
      osc.onended = () => {
        osc.disconnect();
        f1.disconnect();
        f2.disconnect();
        gain.disconnect();
      };
    },

    // 子犬の「クゥ〜ン」（ゆるやかな下降）
    dog_sad() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const dur = 0.48;

      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.linearRampToValueAtTime(650, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(430, now + dur);

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, now);
      filter.Q.setValueAtTime(2.2, now);

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.02);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    },

    // 事件解決の締め。winより短い2音のチャイム
    case_solved() {
      playMarimba(659.25, 0.35, 0.00, 0.42); // E5
      playBell(659.25, 0.45, 0.00, 0.25);
      playMarimba(880.00, 0.65, 0.24, 0.44); // A5
      playBell(880.00, 0.75, 0.24, 0.30);
    }
  };

  return {
    play(name, arg) {
      if (isMuted) return;
      const fn = SOUNDS[name];
      if (typeof fn === 'function') {
        fn(arg);
      }
    },

    mute(flag) {
      isMuted = Boolean(flag);
      try {
        localStorage.setItem(STORAGE_KEY, isMuted ? '0' : '1');
      } catch (e) {}

      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.45, now, 0.015);
      }
      return isMuted;
    },

    isMuted() {
      return isMuted;
    }
  };
})();
