/**
 * コロン＆ムーンのゲームセンター - Web Audio API 効果音エンジン (ES2017)
 * 外部ファイル・ライブラリ不要 / iOS Safari 対応 / 自動ノード切断設計
 * 拡張版：ボードゲーム・パズル・ブロック・アクション・進行システム共通SE搭載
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
    // =========================================================================
    // 【既存23音（変更禁止）】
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
    // 【新規追加：盤上の駒・石・牌】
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

    // 石・オセロ駒を置く。やや丸い「カッ」
    stone_place() {
      playTone({ type: 'sine', freq: 860, endFreq: 380, expFreq: true, duration: 0.06, attack: 0.002, gain: 0.44 });
      playNoise({ filterType: 'bandpass', filterFreq: 2800, filterQ: 5.0, duration: 0.022, attack: 0.001, gain: 0.28 });
    },

    // 駒を取る・オセロでひっくり返す。「パチパチッ」（引数で枚数を渡すと連続回数が増える）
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
    // 【新規追加：カード・めくり系】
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
    // 【新規追加：パズル・ブロック系】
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
      // Cメジャーペンタトニック上昇（耳に刺さらない心地よい音階）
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
    // 【新規追加：アクション・ミニゲーム】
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
    // 【新規追加：進行・システム】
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
      // 前半：明るいハープの分散上昇（Cメジャー9th）
      const harpUp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
      harpUp.forEach((f, idx) => {
        playBell(f, 0.55, idx * 0.085, 0.28 + idx * 0.012);
      });

      // 中盤：ファンファーレの決め（0.65s〜）
      playMarimba(783.99, 0.22, 0.68, 0.40);  // G5
      playMarimba(1046.50, 0.24, 0.84, 0.42); // C6
      playBell(1318.51, 0.95, 1.02, 0.44);    // E6
      playMarimba(523.25, 0.85, 1.02, 0.30);  // C5 支え

      // 後半：余韻のきらめきベル（〜約2.45秒で減衰完了）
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
    },

    names() {
      return Object.keys(SOUNDS);
    }
  };
})();
