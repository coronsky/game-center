/**
 * コロン＆ムーンのゲームセンター - Web Audio API 効果音エンジン (ES2017)
 * 外部ファイル・ライブラリ不要 / iOS Safari 対応 / 自動ノード切断設計
 * 拡張版：基本・ボード・パズル・アクション・進行・レトロ8bit・サイバーネオン・演出SE搭載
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
      masterGain.gain.value = 0.45; // マスターゲイン 0.5 以下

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

  // レトロ8ビット風ヘルパー（矩形波＋軽いローパス＆階段状ピッチ刻み）
  function playRetroStep(opts) {
    const c = ensureContext();
    if (!c) return;

    const now = c.currentTime + (opts.delay || 0);
    const freqs = opts.freqs || [440];
    const stepDur = opts.stepDur || 0.035;
    const dur = freqs.length * stepDur;
    const attack = opts.attack || 0.002;
    const peak = opts.gain || 0.24;

    const osc = c.createOscillator();
    osc.type = opts.type || 'square';

    freqs.forEach((f, idx) => {
      osc.frequency.setValueAtTime(Math.max(20, f), now + idx * stepDur);
    });

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterFreq || 3400, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    if (opts.holdEnd) {
      gain.gain.setValueAtTime(peak * 0.85, now + dur * 0.7);
    }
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
  }

  // サイバーネオン風ヘルパー（デチューン2音＋ローパススイープ）
  function playNeonSynth(opts) {
    const c = ensureContext();
    if (!c) return;

    const now = c.currentTime + (opts.delay || 0);
    const dur = opts.duration || 0.22;
    const attack = opts.attack || 0.008;
    const peak = opts.gain || 0.24;
    const freq = opts.freq || 440;
    const detune = opts.detune || 9;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = opts.type || 'sawtooth';
    osc2.type = opts.type || 'sawtooth';

    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq, now);
    osc1.detune.setValueAtTime(-detune, now);
    osc2.detune.setValueAtTime(detune, now);

    if (opts.endFreq) {
      const target = Math.max(20, opts.endFreq);
      if (opts.expFreq) {
        osc1.frequency.exponentialRampToValueAtTime(target, now + dur);
        osc2.frequency.exponentialRampToValueAtTime(target, now + dur);
      } else {
        osc1.frequency.linearRampToValueAtTime(target, now + dur);
        osc2.frequency.linearRampToValueAtTime(target, now + dur);
      }
    }

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterStart || 1600, now);
    if (opts.filterEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.filterEnd), now + dur);
    }
    filter.Q.setValueAtTime(opts.filterQ || 3.2, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);

    osc1.onended = () => {
      osc1.disconnect();
      osc2.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  // 各効果音の定義
  const SOUNDS = {
    // =========================================================================
    // 【既存基本音（変更禁止）】
    // =========================================================================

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
      playMarimba(523.25, 0.22, 0.00, 0.42); // C5
      playMarimba(659.25, 0.22, 0.14, 0.42); // E5
      playMarimba(783.99, 0.24, 0.28, 0.44); // G5
      playBell(1046.50, 0.85, 0.44, 0.45);   // C6
      playMarimba(523.25, 0.75, 0.44, 0.30); // C5 和音支え

      const harp = [659.25, 783.99, 1046.50, 1318.51, 1567.98];
      harp.forEach((f, idx) => {
        playBell(f, 0.65, 0.85 + idx * 0.09, 0.24);
      });
    },

    // 失敗。やさしい下降音（暗くしない）
    lose() {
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
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);
      osc.frequency.exponentialRampToValueAtTime(410, now + dur);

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
    },

    // =========================================================================
    // 【既存：盤上の駒・石・牌（変更禁止）】
    // =========================================================================

    // 駒を持ち上げる。軽い「コッ」（短く高め）
    piece_pick() {
      playTone({ type: 'sine', freq: 580, endFreq: 740, expFreq: true, duration: 0.055, attack: 0.003, gain: 0.34 });
      playNoise({ filterType: 'bandpass', filterFreq: 1900, filterQ: 4.5, duration: 0.02, attack: 0.001, gain: 0.14 });
    },

    // 駒を盤に置く。木の「パチッ」（将棋盤の音）
    piece_place() {
      playTone({ type: 'triangle', freq: 760, endFreq: 260, expFreq: true, duration: 0.075, attack: 0.002, gain: 0.48, filterFreq: 1800 });
      playTone({ type: 'sine', freq: 220, endFreq: 140, expFreq: true, duration: 0.085, attack: 0.003, gain: 0.35 });
      playNoise({ filterType: 'bandpass', filterFreq: 2400, filterQ: 3.5, duration: 0.03, attack: 0.001, gain: 0.36 });
    },

    // 石・リバーシの駒を置く。やや丸い「カッ」
    stone_place() {
      playTone({ type: 'sine', freq: 860, endFreq: 380, expFreq: true, duration: 0.06, attack: 0.002, gain: 0.44 });
      playNoise({ filterType: 'bandpass', filterFreq: 2800, filterQ: 5.0, duration: 0.022, attack: 0.001, gain: 0.28 });
    },

    // 駒を取る・リバーシでひっくり返す。「パチパチッ」（引数で枚数を渡すと連続回数が増える）
    piece_capture(count = 2) {
      const n = Math.max(1, Math.min(8, Math.floor(Number(count) || 2)));
      const step = n > 4 ? 0.055 : 0.07;
      for (let i = 0; i < n; i++) {
        const d = i * step;
        const pitchBoost = 1 + i * 0.05;
        playTone({
          type: 'triangle',
          freq: 680 * pitchBoost,
          endFreq: 280 * pitchBoost,
          expFreq: true,
          duration: 0.055,
          delay: d,
          attack: 0.002,
          gain: 0.38,
          filterFreq: 1700
        });
        playNoise({
          filterType: 'bandpass',
          filterFreq: 2200 * pitchBoost,
          filterQ: 4.0,
          duration: 0.025,
          delay: d,
          attack: 0.001,
          gain: 0.24
        });
      }
    },

    // 駒やタイルをすべらせる。短い「スッ」
    piece_slide() {
      playNoise({ filterType: 'bandpass', filterFreq: 950, endFilterFreq: 1550, filterQ: 2.2, duration: 0.085, attack: 0.01, gain: 0.28 });
      playTone({ type: 'sine', freq: 290, endFreq: 360, expFreq: true, duration: 0.07, attack: 0.01, gain: 0.14 });
    },

    // 同じ牌・カードが揃った。明るい「ピンッ」
    tile_pair() {
      playBell(1046.50, 0.24, 0.00, 0.38); // C6
      playBell(1567.98, 0.32, 0.03, 0.26); // G6
    },

    // 揃わなかった。やわらかい「ポッ」（下降）
    tile_mismatch() {
      playTone({ type: 'sine', freq: 440, endFreq: 310, expFreq: true, duration: 0.12, attack: 0.005, gain: 0.34 });
    },

    // =========================================================================
    // 【既存：カード・めくり系（変更禁止）】
    // =========================================================================

    // カードをめくる。短い紙の「パッ」
    card_flip() {
      playNoise({ filterType: 'bandpass', filterFreq: 1500, endFilterFreq: 2700, filterQ: 1.8, duration: 0.065, attack: 0.004, gain: 0.32 });
      playTone({ type: 'sine', freq: 420, endFreq: 560, expFreq: true, duration: 0.05, attack: 0.004, gain: 0.16 });
    },

    // カードを配る。「シュッ」を軽く連続（引数で枚数）
    card_deal(count = 3) {
      const n = Math.max(1, Math.min(10, Math.floor(Number(count) || 3)));
      const interval = n > 5 ? 0.065 : 0.085;
      for (let i = 0; i < n; i++) {
        const d = i * interval;
        playNoise({
          filterType: 'bandpass',
          filterFreq: 1700 + (i % 3) * 180,
          endFilterFreq: 2600,
          filterQ: 2.0,
          duration: 0.055,
          delay: d,
          attack: 0.005,
          gain: 0.28
        });
      }
    },

    // 同じ絵が揃った。きらっと明るく短い音
    card_match() {
      playBell(783.99, 0.16, 0.00, 0.36);  // G5
      playBell(1046.50, 0.22, 0.05, 0.38); // C6
      playBell(1318.51, 0.30, 0.10, 0.34); // E6
    },

    // =========================================================================
    // 【既存：パズル・ブロック系（変更禁止）】
    // =========================================================================

    // ブロックや駒が1マス動く。極小の「ツッ」（0.04秒、連打OK）
    block_move() {
      playTone({ type: 'sine', freq: 460, endFreq: 540, expFreq: true, duration: 0.04, attack: 0.003, gain: 0.26 });
    },

    // 回転。軽い「クルッ」
    block_rotate() {
      playTone({ type: 'sine', freq: 420, endFreq: 680, expFreq: true, duration: 0.075, attack: 0.004, gain: 0.32 });
      playTone({ type: 'triangle', freq: 680, endFreq: 560, expFreq: true, duration: 0.05, delay: 0.04, attack: 0.003, gain: 0.18, filterFreq: 1200 });
    },

    // 着地。やわらかい「トンッ」
    block_land() {
      playTone({ type: 'sine', freq: 240, endFreq: 135, expFreq: true, duration: 0.095, attack: 0.003, gain: 0.42 });
      playNoise({ filterType: 'lowpass', filterFreq: 650, duration: 0.04, attack: 0.002, gain: 0.20 });
    },

    // ラインが消える。きらめく上昇音（引数で消した行数1〜4、数が多いほど豪華に）
    line_clear(lines = 1) {
      const lv = Math.max(1, Math.min(4, Math.floor(Number(lines) || 1)));
      const scales = [
        [523.25, 659.25, 783.99],                             // 1行: C5-E5-G5
        [523.25, 659.25, 783.99, 1046.50],                    // 2行: +C6
        [587.33, 739.99, 880.00, 1174.66, 1479.98],           // 3行: Dメジャー上昇
        [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98]   // 4行: フルハープきらめき
      ];
      const notes = scales[lv - 1];
      notes.forEach((f, idx) => {
        playBell(f, 0.28 + lv * 0.06, idx * 0.05, 0.30 + idx * 0.02);
      });
      if (lv >= 3) {
        playMarimba(notes[0] * 0.5, 0.45, 0.02, 0.30);
      }
    },

    // コンボ。引数 n（1〜8）で音程が上がるマリンバ音
    combo(n = 1) {
      const idx = Math.max(1, Math.min(8, Math.floor(Number(n) || 1))) - 1;
      const penta = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
      const freq = penta[idx];
      playMarimba(freq, 0.24, 0.00, 0.40);
      if (idx >= 2) {
        playBell(freq * 1.5, 0.28, 0.04, 0.24 + idx * 0.02);
      }
    },

    // 同じ色を消す・破裂。ぷるんと可愛い「ポンッ」
    tile_pop() {
      playTone({ type: 'sine', freq: 360, endFreq: 760, expFreq: true, duration: 0.095, attack: 0.004, gain: 0.40 });
      playBell(1046.50, 0.14, 0.04, 0.22);
    },

    // スイッチ・ライトON。小さな「カチッ」（高め）
    toggle_on() {
      playTone({ type: 'triangle', freq: 820, endFreq: 1080, expFreq: true, duration: 0.05, attack: 0.002, gain: 0.34, filterFreq: 1900 });
      playNoise({ filterType: 'bandpass', filterFreq: 2600, filterQ: 4.5, duration: 0.02, attack: 0.001, gain: 0.20 });
    },

    // スイッチ・ライトOFF。小さな「カチッ」（低め）
    toggle_off() {
      playTone({ type: 'triangle', freq: 620, endFreq: 420, expFreq: true, duration: 0.05, attack: 0.002, gain: 0.34, filterFreq: 1400 });
      playNoise({ filterType: 'bandpass', filterFreq: 1900, filterQ: 4.5, duration: 0.02, attack: 0.001, gain: 0.18 });
    },

    // 数字を入れる。木の「コツッ」
    num_input() {
      playMarimba(659.25, 0.08, 0.00, 0.36);
      playNoise({ filterType: 'bandpass', filterFreq: 1700, filterQ: 4.0, duration: 0.022, attack: 0.001, gain: 0.18 });
    },

    // 数字を消す。軽い「スッ」
    num_erase() {
      playNoise({ filterType: 'bandpass', filterFreq: 1400, endFilterFreq: 900, filterQ: 2.0, duration: 0.075, attack: 0.006, gain: 0.26 });
      playTone({ type: 'sine', freq: 440, endFreq: 320, expFreq: true, duration: 0.06, attack: 0.004, gain: 0.18 });
    },

    // メモ書き。細い「サッ」
    pencil_memo() {
      playNoise({ filterType: 'bandpass', filterFreq: 2500, endFilterFreq: 3200, filterQ: 3.2, duration: 0.055, attack: 0.005, gain: 0.24 });
    },

    // 線やパイプがつながった。「ピロッ」と上昇
    connect_ok() {
      playMarimba(587.33, 0.10, 0.00, 0.36); // D5
      playBell(880.00, 0.18, 0.045, 0.36);   // A5
    },

    // 迷路・ソコバンで1歩進む。極小「ポッ」（連打OK）
    path_step() {
      playTone({ type: 'sine', freq: 390, endFreq: 450, expFreq: true, duration: 0.045, attack: 0.003, gain: 0.28 });
    },

    // 箱を押す。木の「ゴトッ」
    box_push() {
      playTone({ type: 'triangle', freq: 210, endFreq: 145, expFreq: true, duration: 0.11, attack: 0.005, gain: 0.42, filterFreq: 520 });
      playNoise({ filterType: 'bandpass', filterFreq: 750, filterQ: 2.5, duration: 0.07, attack: 0.004, gain: 0.26 });
    },

    // 並べ替え・シャッフル。軽いノイズ交じりの「シャラッ」
    shuffle() {
      for (let i = 0; i < 4; i++) {
        playNoise({
          filterType: 'bandpass',
          filterFreq: 1400 + i * 320,
          filterQ: 2.2,
          duration: 0.06,
          delay: i * 0.045,
          attack: 0.005,
          gain: 0.26
        });
      }
      playBell(880, 0.18, 0.16, 0.18);
    },

    // =========================================================================
    // 【既存：アクション・ミニゲーム（変更禁止）】
    // =========================================================================

    // ボールがはずむ。「ポヨッ」
    ball_bounce() {
      playTone({ type: 'sine', freq: 330, endFreq: 580, expFreq: true, duration: 0.085, attack: 0.004, gain: 0.36 });
    },

    // パドル・マレットで打つ。木の「コンッ」（引数で強さ0〜1）
    paddle_hit(power = 0.7) {
      const p = power === undefined || power === null
        ? 0.7
        : Math.max(0.1, Math.min(1.0, Number(power)));
      const freq = 420 + p * 220;
      playMarimba(freq, 0.09, 0.00, 0.25 + p * 0.23);
      playNoise({ filterType: 'bandpass', filterFreq: 1500 + p * 600, filterQ: 3.5, duration: 0.025, attack: 0.001, gain: 0.12 + p * 0.18 });
    },

    // 壁に当たる。小さく低い「トッ」
    wall_hit() {
      playTone({ type: 'sine', freq: 280, endFreq: 210, expFreq: true, duration: 0.055, attack: 0.003, gain: 0.30 });
    },

    // ブロック崩しで壊す。「パリッ」＋軽いベル
    brick_break() {
      playNoise({ filterType: 'bandpass', filterFreq: 2300, endFilterFreq: 1400, filterQ: 2.5, duration: 0.065, attack: 0.002, gain: 0.28 });
      playBell(987.77, 0.16, 0.015, 0.30); // B5
    },

    // ゴール・得点。短い明るいジングル（約1秒）
    goal() {
      playMarimba(523.25, 0.18, 0.00, 0.38); // C5
      playMarimba(659.25, 0.18, 0.11, 0.38); // E5
      playMarimba(783.99, 0.20, 0.22, 0.40); // G5
      playBell(1046.50, 0.65, 0.34, 0.42);   // C6
      playBell(1318.51, 0.55, 0.42, 0.26);   // E6
    },

    // アイテム取得。小さな「チャリン」（コインより柔らかく）
    item_get() {
      playBell(987.77, 0.14, 0.00, 0.32);  // B5
      playBell(1318.51, 0.26, 0.045, 0.34); // E6
    },

    // パワーアップ。上昇する3音
    power_up() {
      playMarimba(523.25, 0.16, 0.00, 0.36); // C5
      playMarimba(659.25, 0.16, 0.09, 0.38); // E5
      playBell(1046.50, 0.42, 0.18, 0.40);   // C6
    },

    // ミス・ダメージ。やさしい「ポコッ」＋下降（怖くしない）
    damage() {
      playTone({ type: 'sine', freq: 320, endFreq: 210, expFreq: true, duration: 0.12, attack: 0.004, gain: 0.38 });
      playTone({ type: 'sine', freq: 250, endFreq: 175, expFreq: true, duration: 0.16, delay: 0.09, attack: 0.005, gain: 0.34 });
    },

    // ジャンプ・飛ぶ。軽い上昇の「ピョン」
    jump() {
      playTone({ type: 'sine', freq: 340, endFreq: 720, expFreq: true, duration: 0.13, attack: 0.006, gain: 0.34 });
    },

    // =========================================================================
    // 【既存：進行・システム（変更禁止）】
    // =========================================================================

    // ゲーム開始。短い2音の元気なジングル
    game_start() {
      playMarimba(523.25, 0.18, 0.00, 0.40); // C5
      playMarimba(783.99, 0.34, 0.12, 0.42); // G5
      playBell(783.99, 0.38, 0.12, 0.24);
    },

    // カウントダウン 3・2・1。ウッドブロック「コッ」
    countdown_tick() {
      playTone({ type: 'triangle', freq: 680, endFreq: 520, expFreq: true, duration: 0.075, attack: 0.002, gain: 0.40, filterFreq: 1300 });
    },

    // カウントダウンのGO。明るい「ポーン」
    countdown_go() {
      playMarimba(783.99, 0.32, 0.00, 0.42); // G5
      playBell(1046.50, 0.52, 0.02, 0.38);   // C6
    },

    // 残り時間わずか。やさしい「ピッ」（うるさくしない）
    timer_warning() {
      playBell(880.00, 0.11, 0.00, 0.28); // A5
    },

    // 時間切れ。下降する2音
    time_up() {
      playMarimba(440.00, 0.24, 0.00, 0.36); // A4
      playMarimba(329.63, 0.42, 0.18, 0.36); // E4
    },

    // 手番交代。小さな「ポンッ」
    turn_change() {
      playMarimba(587.33, 0.15, 0.00, 0.32); // D5
    },

    // 王手・チェック・リーチなどの注意。短く目立つが優しい2音
    check_alert() {
      playBell(783.99, 0.14, 0.00, 0.34); // G5
      playBell(987.77, 0.24, 0.10, 0.36); // B5
    },

    // 置けない・反則。鈍い「ブッ」ではなく柔らかい「ポコ」2回
    invalid_move() {
      playTone({ type: 'sine', freq: 240, endFreq: 195, expFreq: true, duration: 0.08, attack: 0.004, gain: 0.36 });
      playTone({ type: 'sine', freq: 225, endFreq: 180, expFreq: true, duration: 0.09, delay: 0.085, attack: 0.004, gain: 0.34 });
    },

    // 一手戻す。逆再生っぽい下降「シュッ」
    undo() {
      playTone({ type: 'sine', freq: 620, endFreq: 310, expFreq: true, duration: 0.12, attack: 0.015, gain: 0.32 });
      playNoise({ filterType: 'bandpass', filterFreq: 1800, endFilterFreq: 900, filterQ: 2.0, duration: 0.10, attack: 0.01, gain: 0.18 });
    },

    // 引き分け。穏やかな2音
    draw_game() {
      playMarimba(440.00, 0.26, 0.00, 0.34); // A4
      playMarimba(440.00, 0.38, 0.22, 0.32); // A4
    },

    // パズル完成（winより短くて控えめ）。約1.2秒のきらめき
    puzzle_complete() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.50];
      notes.forEach((f, idx) => {
        playBell(f, 0.45 + idx * 0.06, idx * 0.11, 0.32);
      });
      playMarimba(523.25, 0.55, 0.44, 0.28);
    },

    // 新記録。winより華やか。約2.5秒（ハープ上昇＋ベル）
    new_record() {
      const harpUp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
      harpUp.forEach((f, idx) => {
        playBell(f, 0.55, idx * 0.085, 0.28 + idx * 0.012);
      });

      playMarimba(783.99, 0.22, 0.68, 0.40);  // G5
      playMarimba(1046.50, 0.24, 0.84, 0.42); // C6
      playBell(1318.51, 0.95, 1.02, 0.44);    // E6
      playMarimba(523.25, 0.85, 1.02, 0.30);  // C5 支え

      const sparkle = [1046.50, 1318.51, 1567.98, 2093.00];
      sparkle.forEach((f, idx) => {
        playBell(f, 0.70, 1.38 + idx * 0.10, 0.22);
      });
    },

    // ゲームオーバー（loseより短くやさしい）。約1秒
    game_over() {
      playMarimba(392.00, 0.24, 0.00, 0.34); // G4
      playMarimba(349.23, 0.24, 0.19, 0.32); // F4
      playMarimba(329.63, 0.48, 0.38, 0.30); // E4
    },

    // スライダー・設定の目盛り。極小「ティッ」
    slider_tick() {
      playTone({ type: 'sine', freq: 920, endFreq: 1050, expFreq: true, duration: 0.032, attack: 0.002, gain: 0.20 });
    },

    // お知らせ。小さな2音のチャイム
    notify() {
      playBell(783.99, 0.20, 0.00, 0.32);  // G5
      playBell(1046.50, 0.34, 0.11, 0.34); // C6
    },

    // =========================================================================
    // 【新規追加：レトロ8ビット風（retro_）】
    // =========================================================================

    // ボタン。短い「ピッ」（矩形波）
    retro_tap() {
      playRetroStep({ freqs: [880, 1046.5], stepDur: 0.025, gain: 0.22, filterFreq: 3500 });
    },

    // 決定。「ピロリン」2音（上昇）
    retro_ok() {
      playRetroStep({ freqs: [659.25], stepDur: 0.055, gain: 0.24, filterFreq: 3600 });
      playRetroStep({ freqs: [1318.51], stepDur: 0.15, delay: 0.055, gain: 0.24, filterFreq: 3800, holdEnd: true });
    },

    // 戻る。「ポッ」下降の2音
    retro_back() {
      playRetroStep({ freqs: [587.33, 440.00], stepDur: 0.045, gain: 0.22, filterFreq: 3000 });
    },

    // キャンセル。低い「ブッ」ではなく柔らかい「ポッ」
    retro_cancel() {
      playRetroStep({ type: 'triangle', freqs: [392.00, 293.66], stepDur: 0.045, gain: 0.32, filterFreq: 2400 });
    },

    // カーソル移動。極小「ピッ」（連打OK）
    retro_select() {
      playRetroStep({ freqs: [987.77], stepDur: 0.03, gain: 0.18, filterFreq: 3200 });
    },

    // コイン取得。有名な「ピロン」系の2音（高いほうを長めに・独自音程 F5->C6）
    retro_coin() {
      playRetroStep({ freqs: [698.46], stepDur: 0.065, gain: 0.24, filterFreq: 3600 });
      playRetroStep({ freqs: [1046.50], stepDur: 0.24, delay: 0.065, gain: 0.24, filterFreq: 3800, holdEnd: true });
    },

    // ジャンプ。上昇する「ピョッ」
    retro_jump() {
      playRetroStep({
        freqs: [330, 392, 466, 554, 659, 784],
        stepDur: 0.022,
        gain: 0.22,
        filterFreq: 3400
      });
    },

    // 着地。短い低い「トッ」
    retro_land() {
      playRetroStep({ type: 'triangle', freqs: [220, 165, 130], stepDur: 0.022, gain: 0.34, filterFreq: 1800 });
    },

    // 打撃・ヒット。ノイズ＋矩形波の「バシッ」
    retro_hit() {
      playNoise({ filterType: 'bandpass', filterFreq: 1800, filterQ: 1.5, duration: 0.06, attack: 0.002, gain: 0.28 });
      playRetroStep({ freqs: [440, 293.66, 196.00], stepDur: 0.025, gain: 0.24, filterFreq: 3000 });
    },

    // ダメージ。階段状に下がる「ピポポポ」
    retro_damage() {
      playRetroStep({
        freqs: [587.33, 493.88, 415.30, 349.23, 293.66, 246.94],
        stepDur: 0.04,
        gain: 0.24,
        filterFreq: 3200
      });
    },

    // パワーアップ。上昇アルペジオ（5音）
    retro_powerup() {
      const notes = [392.00, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((f, i) => {
        playRetroStep({
          freqs: [f, f * 1.06],
          stepDur: 0.04,
          delay: i * 0.08,
          gain: 0.23,
          filterFreq: 3600
        });
      });
    },

    // アイテム取得。「ピコッ」3音
    retro_item() {
      playRetroStep({ freqs: [783.99], stepDur: 0.045, delay: 0.00, gain: 0.22, filterFreq: 3500 });
      playRetroStep({ freqs: [987.77], stepDur: 0.045, delay: 0.05, gain: 0.22, filterFreq: 3500 });
      playRetroStep({ freqs: [1318.51], stepDur: 0.11, delay: 0.10, gain: 0.24, filterFreq: 3800 });
    },

    // 発射。高→低へ駆け下りる「ピューン」
    retro_laser() {
      playRetroStep({
        freqs: [1320, 1120, 940, 780, 640, 510, 400, 300],
        stepDur: 0.018,
        gain: 0.22,
        filterFreq: 3600
      });
    },

    // 小さな爆発。ノイズ＋下降の「ボンッ」（怖くしない・短く）
    retro_explosion() {
      playNoise({ filterType: 'lowpass', filterFreq: 1400, endFilterFreq: 320, duration: 0.22, attack: 0.004, gain: 0.30 });
      playRetroStep({ type: 'triangle', freqs: [196, 155, 123, 98, 82], stepDur: 0.038, gain: 0.32, filterFreq: 1200 });
    },

    // ゲーム開始。元気な4音ジングル（約1秒）
    retro_start() {
      const seq = [
        { f: 523.25, d: 0.00, len: 0.11 }, // C5
        { f: 659.25, d: 0.13, len: 0.11 }, // E5
        { f: 783.99, d: 0.26, len: 0.11 }, // G5
        { f: 1046.50, d: 0.40, len: 0.42 } // C6
      ];
      seq.forEach(n => {
        playRetroStep({ freqs: [n.f], stepDur: n.len, delay: n.d, gain: 0.24, filterFreq: 3600, holdEnd: true });
      });
    },

    // ステージクリア。明るいファンファーレ（約1.5秒）
    retro_clear() {
      const melody = [
        { f: 523.25, d: 0.00, len: 0.10 },  // C5
        { f: 659.25, d: 0.11, len: 0.10 },  // E5
        { f: 783.99, d: 0.22, len: 0.10 },  // G5
        { f: 1046.50, d: 0.34, len: 0.22 }, // C6
        { f: 880.00, d: 0.58, len: 0.12 },  // A5
        { f: 1046.50, d: 0.72, len: 0.65 }  // C6
      ];
      melody.forEach(n => {
        playRetroStep({ freqs: [n.f], stepDur: n.len, delay: n.d, gain: 0.24, filterFreq: 3700, holdEnd: true });
      });
      // 三角波のベース伴奏
      playRetroStep({ type: 'triangle', freqs: [261.63], stepDur: 0.32, delay: 0.00, gain: 0.26, filterFreq: 2000 });
      playRetroStep({ type: 'triangle', freqs: [349.23], stepDur: 0.36, delay: 0.34, gain: 0.26, filterFreq: 2000 });
      playRetroStep({ type: 'triangle', freqs: [261.63], stepDur: 0.65, delay: 0.72, gain: 0.28, filterFreq: 2000 });
    },

    // ゲームオーバー。階段状に下がる4音（約1.2秒）
    retro_gameover() {
      const notes = [
        { f: 493.88, d: 0.00, len: 0.22 }, // B4
        { f: 440.00, d: 0.24, len: 0.22 }, // A4
        { f: 392.00, d: 0.48, len: 0.22 }, // G4
        { f: 329.63, d: 0.72, len: 0.45 }  // E4
      ];
      notes.forEach(n => {
        playRetroStep({ type: 'triangle', freqs: [n.f], stepDur: n.len, delay: n.d, gain: 0.32, filterFreq: 2400, holdEnd: true });
      });
    },

    // 1UP。上昇する6音の小ジングル
    retro_1up() {
      const notes = [659.25, 783.99, 1318.51, 1046.50, 1174.66, 1567.98]; // E5-G5-E6-C6-D6-G6
      notes.forEach((f, idx) => {
        playRetroStep({
          freqs: [f],
          stepDur: idx === 5 ? 0.18 : 0.075,
          delay: idx * 0.08,
          gain: 0.24,
          filterFreq: 3800,
          holdEnd: idx === 5
        });
      });
    },

    // ポーズ。「ピッ…ピッ」の2音
    retro_pause() {
      playRetroStep({ freqs: [987.77], stepDur: 0.06, delay: 0.00, gain: 0.22, filterFreq: 3400 });
      playRetroStep({ freqs: [783.99], stepDur: 0.08, delay: 0.12, gain: 0.22, filterFreq: 3400 });
    },

    // 汎用の小さな「ポッ」（引数 n で音程を変えられる）
    retro_blip(n = 1) {
      const idx = Math.max(0, Math.min(12, Math.floor(Number(n) || 1)));
      const base = 392.00 * Math.pow(1.06, idx); // 半音ステップで上昇
      playRetroStep({ freqs: [base, base * 1.12], stepDur: 0.03, gain: 0.22, filterFreq: 3200 });
    },

    // コンボ。引数 n（1〜8）で音程が階段状に上がる
    retro_combo(n = 1) {
      const idx = Math.max(1, Math.min(8, Math.floor(Number(n) || 1))) - 1;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
      const f = scale[idx];
      playRetroStep({
        freqs: [f, f * 1.25, f * 1.5],
        stepDur: 0.035,
        gain: 0.23,
        filterFreq: 3600
      });
    },

    // 警告。やさしい「ピッピッ」（うるさくしない）
    retro_warning() {
      playRetroStep({ type: 'triangle', freqs: [783.99], stepDur: 0.07, delay: 0.00, gain: 0.28, filterFreq: 2600 });
      playRetroStep({ type: 'triangle', freqs: [783.99], stepDur: 0.07, delay: 0.13, gain: 0.28, filterFreq: 2600 });
    },

    // 隠し要素発見。「ピロロロロ」と早く上昇
    retro_secret() {
      const notes = [440, 523.25, 659.25, 783.99, 880, 1046.5, 1318.51, 1567.98];
      playRetroStep({ freqs: notes, stepDur: 0.042, gain: 0.23, filterFreq: 3800, holdEnd: true });
    },

    // =========================================================================
    // 【新規追加：サイバーネオン風（neon_）】
    // =========================================================================

    // ボタン。短いきらめく「ピッ」（サイン波＋少しのシンセ成分）
    neon_tap() {
      playTone({ type: 'sine', freq: 880, endFreq: 1174.66, expFreq: true, duration: 0.06, attack: 0.004, gain: 0.30 });
      playNeonSynth({ freq: 880, endFreq: 1174.66, expFreq: true, duration: 0.065, gain: 0.14, filterStart: 2200, filterEnd: 3400 });
    },

    // 決定。「シュイン」＋短いチャイム
    neon_ok() {
      playNeonSynth({ freq: 523.25, endFreq: 1046.50, expFreq: true, duration: 0.16, gain: 0.24, filterStart: 1200, filterEnd: 3600 });
      playBell(1046.50, 0.28, 0.06, 0.30);
      playBell(1567.98, 0.34, 0.11, 0.22);
    },

    // 戻る。逆再生のような下降「シュッ」
    neon_back() {
      playNeonSynth({ freq: 780, endFreq: 360, expFreq: true, duration: 0.11, attack: 0.015, gain: 0.22, filterStart: 2800, filterEnd: 800 });
    },

    // キャンセル。低めの「ブゥン」を短く（暗くしない）
    neon_cancel() {
      playNeonSynth({ freq: 293.66, endFreq: 220.00, expFreq: true, duration: 0.13, gain: 0.24, filterStart: 1200, filterEnd: 650, detune: 12 });
    },

    // カーソル移動。極小「ティッ」（連打OK）
    neon_select() {
      playTone({ type: 'sine', freq: 1174.66, endFreq: 1396.91, expFreq: true, duration: 0.035, attack: 0.002, gain: 0.24 });
    },

    // パネルが開く。フィルターが開く「ウィーン」
    neon_open() {
      playNeonSynth({ freq: 392.00, endFreq: 587.33, expFreq: true, duration: 0.22, attack: 0.02, gain: 0.22, filterStart: 600, filterEnd: 3200, filterQ: 4.5 });
      playBell(1174.66, 0.20, 0.08, 0.16);
    },

    // パネルが閉じる。フィルターが閉じる「ウゥン」
    neon_close() {
      playNeonSynth({ freq: 587.33, endFreq: 349.23, expFreq: true, duration: 0.19, attack: 0.01, gain: 0.22, filterStart: 2800, filterEnd: 520, filterQ: 4.0 });
    },

    // スキャン。往復する「ピュイーン」（約0.6秒）
    neon_scan() {
      playNeonSynth({ freq: 440, endFreq: 980, expFreq: true, duration: 0.28, delay: 0.00, gain: 0.22, filterStart: 1200, filterEnd: 3400, filterQ: 5.0 });
      playNeonSynth({ freq: 980, endFreq: 520, expFreq: true, duration: 0.30, delay: 0.26, gain: 0.20, filterStart: 3400, filterEnd: 1100, filterQ: 4.5 });
    },

    // エネルギーチャージ。上昇する「ヴゥゥーン」（引数 sec で長さ0.3〜2秒）
    neon_charge(sec = 0.8) {
      const dur = Math.max(0.3, Math.min(2.0, Number(sec) || 0.8));
      playNeonSynth({
        freq: 261.63,
        endFreq: 880.00,
        expFreq: true,
        duration: dur,
        attack: dur * 0.15,
        gain: 0.25,
        filterStart: 500,
        filterEnd: 3600,
        filterQ: 4.0,
        detune: 14
      });
      playTone({
        type: 'sine',
        freq: 523.25,
        endFreq: 1760.00,
        expFreq: true,
        duration: dur,
        attack: dur * 0.2,
        gain: 0.18
      });
    },

    // チャージ解放。「ドンッ」ではなくきらめく拡散音
    neon_release() {
      playNeonSynth({ freq: 880, endFreq: 1318.51, expFreq: true, duration: 0.24, gain: 0.24, filterStart: 3600, filterEnd: 1400 });
      [1046.50, 1318.51, 1567.98, 2093.00].forEach((f, i) => {
        playBell(f, 0.36, i * 0.03, 0.24);
      });
    },

    // 発射。のこぎり波が急降下する「ピュンッ」
    neon_laser() {
      playNeonSynth({ freq: 1480, endFreq: 260, expFreq: true, duration: 0.15, attack: 0.003, gain: 0.24, filterStart: 3800, filterEnd: 900, filterQ: 3.8 });
    },

    // ヒット。ノイズ＋短いシンセの「ビシッ」
    neon_hit() {
      playNoise({ filterType: 'bandpass', filterFreq: 2400, filterQ: 2.0, duration: 0.06, attack: 0.002, gain: 0.26 });
      playNeonSynth({ freq: 620, endFreq: 240, expFreq: true, duration: 0.09, attack: 0.003, gain: 0.24, filterStart: 3000, filterEnd: 800 });
    },

    // グリッチ。デジタルノイズ風の細かい「ピピピッ」（約0.3秒）
    neon_glitch() {
      const steps = [1320, 740, 1680, 520, 1480, 980];
      steps.forEach((f, idx) => {
        playTone({ type: 'square', freq: f, duration: 0.032, delay: idx * 0.042, attack: 0.002, gain: 0.15, filterFreq: 3200 });
      });
      playNoise({ filterType: 'bandpass', filterFreq: 3000, filterQ: 3.0, duration: 0.04, delay: 0.08, gain: 0.18 });
    },

    // パワーアップ。デチューンした上昇アルペジオ（約0.8秒）
    neon_powerup() {
      const notes = [440.00, 554.37, 659.25, 880.00, 1108.73, 1318.51];
      notes.forEach((f, i) => {
        playNeonSynth({
          freq: f,
          duration: 0.24,
          delay: i * 0.095,
          gain: 0.21,
          filterStart: 1600 + i * 300,
          filterEnd: 3200,
          detune: 12
        });
      });
    },

    // アイテム取得。きらめく2音
    neon_item() {
      playNeonSynth({ freq: 987.77, duration: 0.12, delay: 0.00, gain: 0.20, filterStart: 2600, filterEnd: 3600 });
      playBell(1479.98, 0.28, 0.055, 0.30);
    },

    // 成功。明るい上昇コード（約0.9秒）
    neon_success() {
      const chord = [523.25, 659.25, 783.99, 1046.50]; // Cメジャー
      chord.forEach((f, i) => {
        playNeonSynth({
          freq: f,
          duration: 0.65,
          delay: i * 0.065,
          attack: 0.02,
          gain: 0.17,
          filterStart: 1400,
          filterEnd: 3400,
          detune: 10
        });
      });
      playBell(1567.98, 0.55, 0.22, 0.24);
    },

    // 失敗・エラー。やさしい下降2音（怖くしない）
    neon_error() {
      playNeonSynth({ freq: 440.00, endFreq: 392.00, duration: 0.14, delay: 0.00, gain: 0.22, filterStart: 1600, filterEnd: 900 });
      playNeonSynth({ freq: 349.23, endFreq: 293.66, duration: 0.22, delay: 0.14, gain: 0.22, filterStart: 1400, filterEnd: 700 });
    },

    // ワープ・ステージ移動。音程とフィルターが大きく動く「ヒュイーン」（約1秒）
    neon_warp() {
      playNeonSynth({
        freq: 280,
        endFreq: 1320,
        expFreq: true,
        duration: 0.55,
        attack: 0.04,
        gain: 0.24,
        filterStart: 600,
        filterEnd: 3800,
        filterQ: 5.0,
        detune: 15
      });
      playNeonSynth({
        freq: 1320,
        endFreq: 523.25,
        expFreq: true,
        duration: 0.45,
        delay: 0.50,
        attack: 0.02,
        gain: 0.20,
        filterStart: 3600,
        filterEnd: 1200,
        filterQ: 4.0
      });
    },

    // ゲーム開始。近未来風の力強い3音ジングル（約1.2秒）
    neon_start() {
      playNeonSynth({ freq: 523.25, duration: 0.18, delay: 0.00, gain: 0.24, filterStart: 2200, filterEnd: 3200 });
      playNeonSynth({ freq: 659.25, duration: 0.18, delay: 0.18, gain: 0.24, filterStart: 2400, filterEnd: 3400 });
      playNeonSynth({ freq: 1046.50, duration: 0.72, delay: 0.36, gain: 0.25, filterStart: 1800, filterEnd: 3800, detune: 12 });
      playBell(1046.50, 0.75, 0.36, 0.24);
    },

    // ステージクリア。華やかなシンセファンファーレ（約2秒）
    neon_clear() {
      const lead = [
        { f: 523.25, d: 0.00, dur: 0.18 },
        { f: 659.25, d: 0.15, dur: 0.18 },
        { f: 783.99, d: 0.30, dur: 0.18 },
        { f: 1046.50, d: 0.48, dur: 0.95 }
      ];
      lead.forEach(n => {
        playNeonSynth({ freq: n.f, duration: n.dur, delay: n.d, gain: 0.23, filterStart: 2000, filterEnd: 3800, detune: 11 });
      });
      // エコー感の重ね＆きらめきベル
      playBell(1318.51, 0.85, 0.54, 0.26);
      playBell(1567.98, 0.85, 0.62, 0.24);
      [1046.50, 1318.51, 1567.98, 2093.00].forEach((f, idx) => {
        playBell(f, 0.60, 1.05 + idx * 0.11, 0.20);
      });
    },

    // ゲームオーバー。下降するシンセ3音（約1.2秒）
    neon_gameover() {
      playNeonSynth({ freq: 440.00, endFreq: 415.30, duration: 0.30, delay: 0.00, gain: 0.22, filterStart: 1800, filterEnd: 1000 });
      playNeonSynth({ freq: 392.00, endFreq: 369.99, duration: 0.30, delay: 0.28, gain: 0.21, filterStart: 1500, filterEnd: 850 });
      playNeonSynth({ freq: 329.63, endFreq: 261.63, duration: 0.60, delay: 0.56, gain: 0.20, filterStart: 1300, filterEnd: 550 });
    },

    // 起動音。段階的に立ち上がる和音（約1.5秒）
    neon_boot() {
      const notes = [261.63, 392.00, 523.25, 659.25, 987.77]; // Cmaj9
      notes.forEach((f, idx) => {
        playNeonSynth({
          freq: f,
          duration: 1.25 - idx * 0.12,
          delay: idx * 0.16,
          attack: 0.08,
          gain: 0.15,
          filterStart: 700,
          filterEnd: 3200,
          detune: 10
        });
      });
      playBell(1318.51, 0.65, 0.82, 0.22);
    },

    // コンボ。引数 n（1〜8）で音程と明るさが上がる
    neon_combo(n = 1) {
      const idx = Math.max(1, Math.min(8, Math.floor(Number(n) || 1))) - 1;
      const penta = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
      const f = penta[idx];
      playNeonSynth({
        freq: f,
        endFreq: f * 1.03,
        duration: 0.22,
        gain: 0.22,
        filterStart: 1600 + idx * 260,
        filterEnd: 2400 + idx * 200,
        detune: 10
      });
      playBell(f * 2, 0.24, 0.03, 0.18 + idx * 0.015);
    },

    // 緊張感の鼓動。低めの「ドクン」2回（怖くしない・短く）
    neon_heartbeat() {
      playTone({ type: 'sine', freq: 145, endFreq: 85, expFreq: true, duration: 0.11, delay: 0.00, attack: 0.008, gain: 0.36 });
      playTone({ type: 'sine', freq: 130, endFreq: 78, expFreq: true, duration: 0.13, delay: 0.15, attack: 0.008, gain: 0.30 });
    },

    // =========================================================================
    // 【新規追加：その他の味付け・演出（fx_）】
    // =========================================================================

    // きらきら。高音の細かい上昇粒子（約0.6秒、紙吹雪やクリア演出向け）
    fx_sparkle() {
      const notes = [1046.50, 1318.51, 1567.98, 1760.00, 2093.00, 2349.32, 2637.02];
      notes.forEach((f, idx) => {
        playBell(f, 0.24, idx * 0.055, 0.22);
      });
    },

    // 風を切る「ヒュッ」（0.25秒）
    fx_whoosh() {
      playNoise({ filterType: 'bandpass', filterFreq: 500, endFilterFreq: 2200, filterQ: 1.6, duration: 0.25, attack: 0.04, gain: 0.30 });
      playTone({ type: 'sine', freq: 240, endFreq: 480, expFreq: true, duration: 0.20, attack: 0.03, gain: 0.12 });
    },

    // シャボン玉が割れる「ポンッ」
    fx_pop_bubble() {
      playTone({ type: 'sine', freq: 420, endFreq: 1180, expFreq: true, duration: 0.065, attack: 0.003, gain: 0.36 });
      playNoise({ filterType: 'bandpass', filterFreq: 2600, filterQ: 3.0, duration: 0.025, delay: 0.03, gain: 0.18 });
    },

    // ドラムロール（引数 sec で長さ0.5〜3秒、結果発表の前に使う）
    fx_drum_roll(sec = 1.2) {
      const dur = Math.max(0.5, Math.min(3.0, Number(sec) || 1.2));
      const interval = 0.055;
      const count = Math.floor(dur / interval);
      for (let i = 0; i < count; i++) {
        const progress = i / Math.max(1, count - 1);
        const accent = i % 2 === 0 ? 1.0 : 0.78;
        const g = (0.14 + progress * 0.16) * accent;
        playNoise({
          filterType: 'bandpass',
          filterFreq: 1100 + (i % 3) * 140,
          filterQ: 2.2,
          duration: 0.045,
          delay: i * interval,
          attack: 0.004,
          gain: g
        });
        playTone({
          type: 'triangle',
          freq: 175 + (i % 2) * 15,
          endFreq: 120,
          expFreq: true,
          duration: 0.04,
          delay: i * interval,
          attack: 0.002,
          gain: g * 0.65,
          filterFreq: 600
        });
      }
    },

    // 結果発表の「ジャン！」（やさしいシンバル＋ベル）
    fx_cymbal() {
      playNoise({ filterType: 'highpass', filterFreq: 2400, duration: 0.65, attack: 0.008, gain: 0.26 });
      playNoise({ filterType: 'bandpass', filterFreq: 4200, filterQ: 1.2, duration: 0.55, attack: 0.005, gain: 0.20 });
      playBell(523.25, 0.70, 0.00, 0.34); // C5
      playBell(783.99, 0.70, 0.00, 0.30); // G5
      playBell(1046.50, 0.75, 0.00, 0.32); // C6
    },

    // 正解の「ピンポン」
    fx_ding() {
      playBell(987.77, 0.26, 0.00, 0.36); // B5
      playBell(783.99, 0.48, 0.20, 0.38); // G5
    },

    // 不正解のやさしい「ブッ」（怖くしない、約0.3秒）
    fx_buzzer_soft() {
      playTone({ type: 'triangle', freq: 196.00, endFreq: 185.00, duration: 0.28, attack: 0.012, gain: 0.36, filterFreq: 620 });
      playTone({ type: 'sine', freq: 146.83, duration: 0.28, attack: 0.012, gain: 0.24 });
    },

    // 拍手（ノイズの短い連打、約1.2秒）
    fx_clap() {
      const hits = 14;
      for (let i = 0; i < hits; i++) {
        const d = i * 0.075 + (i % 3) * 0.012;
        const fade = i > 9 ? 1 - (i - 9) * 0.16 : 1;
        playNoise({
          filterType: 'bandpass',
          filterFreq: 1500 + (i % 4) * 260,
          filterQ: 1.8,
          duration: 0.065,
          delay: d,
          attack: 0.004,
          gain: 0.24 * Math.max(0.2, fade)
        });
      }
    },

    // 子犬が楽しそうに「ワンワン！」（dog_happy を2回、少しピッチを変えて重ねる）
    fx_cheer_dog() {
      const c = ensureContext();
      if (!c) return;

      const barks = [
        { delay: 0.00, startF: 380, peakF: 640, endF: 410 },
        { delay: 0.18, startF: 430, peakF: 720, endF: 460 }
      ];

      barks.forEach(b => {
        const now = c.currentTime + b.delay;
        const dur = 0.15;

        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(b.startF, now);
        osc.frequency.exponentialRampToValueAtTime(b.peakF, now + 0.042);
        osc.frequency.exponentialRampToValueAtTime(b.endF, now + dur);

        const f1 = c.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(880, now);
        f1.Q.setValueAtTime(2.8, now);

        const f2 = c.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime(1900, now);
        f2.Q.setValueAtTime(3.5, now);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.60, now + 0.016);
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
      });
    }
  };

  const api = {
    // force=true: 各ゲーム側のサウンド設定(SND.on)で判定済みの場合に使う
    play(name, arg, force) {
      if (isMuted && !force) return;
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
    },

    names() {
      return Object.keys(SOUNDS);
    },

    // 各ゲームの既存呼び出し(SFX.tap() など)を効果音名に割り当てる。
    // map: { 旧メソッド名: '効果音名' | ['効果音名', 引数] }, isOn: そのゲームの音ON判定
    bind(map, isOn) {
      Object.keys(map).forEach(k => {
        const v = map[k];
        const name = Array.isArray(v) ? v[0] : v;
        const def = Array.isArray(v) ? v[1] : undefined;
        api[k] = (a) => { if (isOn && !isOn()) return; api.play(name, a === undefined ? def : a, true); };
      });
      return api;
    }
  };
  return api;
})();
