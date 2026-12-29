(function () {
  'use strict';

  /* ==========================================================================
     1. Cat Breeds, Gender Traits, Foods & Kawaii Cantonese Dialogues
     ========================================================================== */
  var STORAGE_KEY = 'chuicat_cat_care_v1';

  var BREEDS = [
    {
      id: 'milk',
      name: '奶黃包',
      swatch: '#fffdf9',
      emoji: '🍡',
      coat: '#fffdf8',
      shade: '#f5e8dc',
      belly: '#ffffff',
      innerEar: '#ffc0cb',
      eye: '#e59a1a',
      eyeHi: '#ffd866',
      nose: '#ff9ebb',
      pattern: 'none',
      intro: '喵～我係雪白軟綿綿嘅奶黃包，最鍾意比你摸頭啦 💕'
    },
    {
      id: 'orange',
      name: '阿橘',
      swatch: '#ffb26b',
      emoji: '🍊',
      coat: '#ffb870',
      shade: '#e9944d',
      belly: '#fff7ed',
      innerEar: '#ffb6c1',
      eye: '#b85d19',
      eyeHi: '#f5a623',
      nose: '#ff8da1',
      pattern: 'orange_tabby',
      stripe: '#d97236',
      intro: '喵嗚！我係肥美暖笠笠嘅阿橘，屋企有冇罐罐食呀 🥫'
    },
    {
      id: 'calico',
      name: '上水珍珠',
      swatch: '#f6d1b3',
      emoji: '🧋',
      coat: '#fffaf3',
      shade: '#f2e2d2',
      belly: '#ffffff',
      innerEar: '#ffb8c9',
      eye: '#749635',
      eyeHi: '#a9cf54',
      nose: '#ff92aa',
      pattern: 'calico',
      patchA: '#f29e65',
      patchB: '#5a4d54',
      intro: '喵～我係上水珍珠，最鍾意喺窗邊曬太陽同你傾偈 ✨'
    },
    {
      id: 'tabby',
      name: '虎斑斑',
      swatch: '#c8c0b8',
      emoji: '🍞',
      coat: '#d4ccc4',
      shade: '#b5aba2',
      belly: '#f8f5f0',
      innerEar: '#f7b2c4',
      eye: '#2f9e66',
      eyeHi: '#6ee7b7',
      nose: '#e88b9c',
      pattern: 'gray_tabby',
      stripe: '#7d726a',
      intro: '喵！我係元氣滿滿嘅虎斑斑，快啲拎逗貓棒同我玩呀 🧶'
    },
    {
      id: 'black',
      name: '黑糖',
      swatch: '#463f4c',
      emoji: '🌑',
      coat: '#463f4c',
      shade: '#352f3a',
      belly: '#595061',
      innerEar: '#d998ad',
      eye: '#eab308',
      eyeHi: '#fde047',
      nose: '#f09cb1',
      pattern: 'none',
      intro: '喵…我係小黑貓黑糖，雖然少少怕醜但係好黏人㗎 🌙'
    }
  ];

  var FOODS = {
    fish: { name: '脆脆小魚乾', emoji: '🐟', hunger: 24, happy: 8, energy: 6, xp: 10 },
    can: { name: '頂級肉泥罐罐', emoji: '🥫', hunger: 38, happy: 16, energy: 10, xp: 16 },
    treat: { name: '鮮蝦貓條', emoji: '🍤', hunger: 16, happy: 24, energy: 5, xp: 14 }
  };

  var AFFINITY_TITLES = [
    '初次見面',
    '慢慢熟絡',
    '貼心小跟班',
    '形影不離',
    '屋企小太陽',
    '心有靈犀',
    '靈魂貓伴侶'
  ];

  var PET_REACTIONS = {
    head: [
      {
        expr: 'purr',
        action: 'purr',
        fx: ['💕', '♪', '✨'],
        female: ['呼嚕呼嚕～摸頭仔最舒服啦，唔好停呀 💕', '主人隻手暖笠笠，人家好鍾意呀～ 🎀'],
        male: ['呼嚕呼嚕～摸頭好爽呀，再摸多兩下！✨', '本喵准你繼續幫我按摩頭頂～ 🐾']
      },
      {
        expr: 'happy',
        action: 'squish',
        fx: ['💖', '🌸', '✨'],
        female: ['嘻嘻～摸到我眼都眯埋喇 (*´▽`*)', '最錫主人喇，日日都要摸我頭仔呀 💗'],
        male: ['嘿嘿～今日算你識做，摸得好舒服！', '呼嚕～你一摸我即刻充滿電呀 ⚡']
      },
      {
        expr: 'love',
        action: 'squish',
        fx: ['❤️', '💕', '✨'],
        female: ['心心眼呀～主人係全世界最好嘅！😍', '喵嗚～想成日痴住你唔分開呀 💕'],
        male: ['嗚哇～比你摸到暈陀陀喇！😍', '最鍾意你喇，以後都唔好唔理我呀 💕']
      }
    ],
    cheek: [
      {
        expr: 'purr',
        action: 'purr',
        fx: ['✨', '💕', '🎵'],
        female: ['呀～撓下巴好正呀，咕嚕咕嚕～ 🎶', '面珠登軟綿綿㗎，任你輕輕搓啦～ 💕'],
        male: ['正係呢個位！撓下巴簡直係人間享受～ ✨', '呼嚕嚕～奴才手法越來越專業喎！😎']
      },
      {
        expr: 'love',
        action: 'squish',
        fx: ['💖', '🌷', '✨'],
        female: ['用塊面蹭蹭你隻手～標記你係我嘅！💗', '喵～撓完左邊面珠，仲要撓右邊呀～'],
        male: ['蹭蹭你～以後你身上都有我嘅味道喇！🐾', '嘿嘿，你係唔係覺得我面珠好肥好好搣？']
      }
    ],
    belly: [
      {
        expr: 'shy',
        action: 'squish',
        fx: ['😳', '💢', '✨'],
        female: ['嘩！肚腩仔好怕痕呀～唔好咁大力搓啦 🙈', '呀呀～只係得你一個可以摸我軟綿綿肚腩㗎 💕'],
        male: ['喂呀！唔好偷襲我個珍貴肥肚腩啦 😳', '好痕呀哈哈～再搓我就用肉球輕輕拍你！🐾']
      },
      {
        expr: 'happy',
        action: 'purr',
        fx: ['💕', '⭐', '✨'],
        female: ['呼嚕～肚腩暖笠笠，攤平晒比你吸貓啦～ ☁️', '咁溫柔搓肚腩，差啲舒服到瞓著呀 💤'],
        male: ['算啦～露個肚腩比你摸吓當獎勵你啦！✨', '咕嚕咕嚕～摸肚腩好似做 SPA 咁爽～']
      }
    ],
    tail: [
      {
        expr: 'wink',
        action: 'squish',
        fx: ['⚡', '🐾', '✨'],
        female: ['哎呀～條尾搖下搖下，唔係玩具嚟㗎嘛 😉', '輕輕掂一下就得，再捉我條尾我就扭計啦 🎀'],
        male: ['喂！條尾係我平衡器嚟㗎，唔好亂掹喎 😉', '想捉我條尾？你手速未夠快呀哈哈！🐾']
      },
      {
        expr: 'pout',
        action: 'squish',
        fx: ['💢', '💭', '🐾'],
        female: ['哼～摸親人哋條尾，要俾條貓條氹返我先得 😤', '唔准玩尾尾啦～摸返頭仔好唔好嘛 🥺'],
        male: ['哼！條尾好敏感㗎，要開個罐罐賠罪！😤', '唔好搞條尾啦，不如同我玩逗貓棒好過！🧶']
      }
    ]
  };

  var WEATHER_MODES = ['live', 'clear', 'rain', 'sunset', 'night'];
  var WEATHER_MODE_LABELS = {
    live: '實時',
    clear: '晴天',
    rain: '落雨',
    sunset: '黃昏',
    night: '星空'
  };

  /* ==========================================================================
     2. Web Audio API Kawaii Sound Synthesizer (Zero external files)
     ========================================================================== */
  var audioCtx = null;
  var soundEnabled = true;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, dur, type, vol, delay) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.08, now + Math.min(0.02, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function sfxMeow(pitchBoost) {
    var base = pitchBoost ? 640 : 540;
    playTone(base, base * 1.32, 0.12, 'triangle', 0.075, 0);
    playTone(base * 1.3, base * 0.88, 0.18, 'sine', 0.07, 0.1);
  }

  function sfxPurr() {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, now);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(0.032, now);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.45);
    lfo.stop(now + 0.45);
  }

  function sfxEat() {
    playTone(420, 560, 0.06, 'triangle', 0.07, 0);
    playTone(500, 360, 0.07, 'triangle', 0.065, 0.11);
    playTone(460, 620, 0.07, 'triangle', 0.07, 0.22);
  }

  function sfxBubble() {
    var f = 480 + Math.random() * 340;
    playTone(f, f * 1.55, 0.08, 'sine', 0.055, 0);
  }

  function sfxBell() {
    playTone(1175, 1175, 0.14, 'sine', 0.06, 0);
    playTone(1568, 1568, 0.18, 'sine', 0.05, 0.06);
  }

  function sfxScoop() {
    playTone(280, 180, 0.09, 'sawtooth', 0.035, 0);
    playTone(660, 990, 0.12, 'sine', 0.06, 0.08);
  }

  function sfxSparkle() {
    playTone(784, 784, 0.1, 'sine', 0.055, 0);
    playTone(988, 988, 0.1, 'sine', 0.055, 0.07);
    playTone(1318, 1318, 0.18, 'sine', 0.06, 0.14);
  }

  /* ==========================================================================
     3. Handcrafted Kawaii SVG Cat Renderer
     ========================================================================== */
  function getBreed(breedId) {
    for (var i = 0; i < BREEDS.length; i++) {
      if (BREEDS[i].id === breedId) return BREEDS[i];
    }
    return BREEDS[0];
  }

  function buildCatSVG(breedId, gender, isMain) {
    var b = getBreed(breedId);
    var stroke = '#5c4033';
    var isDark = b.id === 'black';
    var blushColor = isDark ? '#ff8fab' : '#ff9ebb';
    var blushOp = isDark ? '0.68' : '0.58';

    // Coat pattern details (tabby stripes or calico patches)
    var headPattern = '';
    var bodyPattern = '';
    if (b.pattern === 'orange_tabby' || b.pattern === 'gray_tabby') {
      headPattern =
        '<path d="M100 44 L103 58 M110 42 L110 60 M120 44 L117 58" stroke="' + b.stripe + '" stroke-width="4" stroke-linecap="round" opacity="0.85"/>' +
        '<path d="M54 88 L68 90 M52 97 L66 97 M166 88 L152 90 M168 97 L154 97" stroke="' + b.stripe + '" stroke-width="3.2" stroke-linecap="round" opacity="0.72"/>';
      bodyPattern =
        '<path d="M68 148 Q80 144 86 150 M152 148 Q140 144 134 150" stroke="' + b.stripe + '" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.72"/>';
    } else if (b.pattern === 'calico') {
      headPattern =
        '<path d="M56 76 C56 46 84 38 104 44 C94 60 80 72 58 84 Z" fill="' + b.patchA + '" opacity="0.92"/>' +
        '<path d="M164 78 C162 50 138 40 122 44 C132 58 146 70 162 84 Z" fill="' + b.patchB + '" opacity="0.86"/>';
      bodyPattern =
        '<ellipse cx="76" cy="148" rx="16" ry="13" fill="' + b.patchA + '" opacity="0.88"/>' +
        '<ellipse cx="146" cy="154" rx="14" ry="12" fill="' + b.patchB + '" opacity="0.84"/>';
    }

    // Gender accessory
    var earBow = '';
    var neckAcc = '';
    if (gender === 'female') {
      // Cute pastel pink ribbon by right ear + pink collar with golden bell
      earBow =
        '<g class="cat-ear-bow" transform="translate(148,50) rotate(18)">' +
        '  <ellipse cx="-11" cy="0" rx="11" ry="7.5" fill="#ff8fab" stroke="' + stroke + '" stroke-width="2.6"/>' +
        '  <ellipse cx="11" cy="0" rx="11" ry="7.5" fill="#ff8fab" stroke="' + stroke + '" stroke-width="2.6"/>' +
        '  <circle cx="0" cy="0" r="5" fill="#ffd6e2" stroke="' + stroke + '" stroke-width="2.4"/>' +
        '</g>';
      neckAcc =
        '<path d="M77 129 Q110 142 143 129" fill="none" stroke="#ff7aa2" stroke-width="7.5" stroke-linecap="round"/>' +
        '<path d="M77 129 Q110 142 143 129" fill="none" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" opacity="0.35"/>' +
        '<circle cx="110" cy="140" r="7" fill="#ffd43b" stroke="' + stroke + '" stroke-width="2.4"/>' +
        '<circle cx="110" cy="141" r="1.8" fill="' + stroke + '"/>';
    } else {
      // Cute sky-blue collar + dapper bow-tie & star charm for boy
      neckAcc =
        '<path d="M77 129 Q110 142 143 129" fill="none" stroke="#60c5f1" stroke-width="7.5" stroke-linecap="round"/>' +
        '<g transform="translate(110,137)">' +
        '  <polygon points="-15,-7 -2,0 -15,7" fill="#38bdf8" stroke="' + stroke + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '  <polygon points="15,-7 2,0 15,7" fill="#38bdf8" stroke="' + stroke + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '  <circle cx="0" cy="0" r="4.8" fill="#fef08a" stroke="' + stroke + '" stroke-width="2.2"/>' +
        '</g>';
    }

    var pupilIds = isMain ? [' id="catPupilL"', ' id="catPupilR"'] : ['', ''];

    return (
      '<svg viewBox="0 0 220 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '  <!-- Fluffy Animated Tail -->' +
      '  <g class="cat-tail-group">' +
      '    <path d="M156 154 C186 154 202 128 190 105 C182 91 167 99 173 113 C178 125 170 137 154 140" fill="' + b.coat + '" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '    <ellipse cx="187" cy="104" rx="5.5" ry="4.5" fill="' + b.belly + '" opacity="0.7"/>' +
      '  </g>' +

      '  <!-- Chubby Kawaii Body -->' +
      '  <g class="cat-body-group">' +
      '    <path d="M66 126 C54 144 54 182 76 190 L144 190 C166 182 166 144 154 126 Z" fill="' + b.coat + '" stroke="' + stroke + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '    <ellipse cx="110" cy="162" rx="28" ry="24" fill="' + b.belly + '"/>' +
           bodyPattern +
      '    <!-- Cute Front Paws -->' +
      '    <ellipse cx="86" cy="186" rx="15" ry="10.5" fill="' + b.belly + '" stroke="' + stroke + '" stroke-width="3.4"/>' +
      '    <path d="M82 184 L82 191 M89 184 L89 191" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" opacity="0.55"/>' +
      '    <ellipse cx="134" cy="186" rx="15" ry="10.5" fill="' + b.belly + '" stroke="' + stroke + '" stroke-width="3.4"/>' +
      '    <path d="M131 184 L131 191 M138 184 L138 191" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" opacity="0.55"/>' +
      '  </g>' +

      '  <!-- Collar / Bow-tie -->' +
         neckAcc +

      '  <!-- Left & Right Ears -->' +
      '  <g class="cat-ear-l">' +
      '    <path d="M62 72 L55 28 C54 22 61 19 66 23 L95 45 Z" fill="' + (b.pattern === 'calico' ? b.patchA : b.coat) + '" stroke="' + stroke + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '    <path d="M66 64 L63 36 L84 50 Z" fill="' + b.innerEar + '"/>' +
      '  </g>' +
      '  <g class="cat-ear-r">' +
      '    <path d="M158 72 L165 28 C166 22 159 19 154 23 L125 45 Z" fill="' + (b.pattern === 'calico' ? b.patchB : b.coat) + '" stroke="' + stroke + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '    <path d="M154 64 L157 36 L136 50 Z" fill="' + b.innerEar + '"/>' +
      '  </g>' +

      '  <!-- Big Round Squishy Head -->' +
      '  <g class="cat-head-group">' +
      '    <ellipse cx="110" cy="88" rx="60" ry="50" fill="' + b.coat + '" stroke="' + stroke + '" stroke-width="3.6"/>' +
      '    <!-- Soft cheek highlight -->' +
      '    <ellipse cx="110" cy="107" rx="34" ry="20" fill="' + b.belly + '" opacity="' + (isDark ? '0.12' : '0.68') + '"/>' +
           headPattern +
           earBow +

      '    <!-- Rosy Kawaii Cheeks -->' +
      '    <ellipse cx="72" cy="100" rx="11.5" ry="6.8" fill="' + blushColor + '" opacity="' + blushOp + '"/>' +
      '    <ellipse cx="148" cy="100" rx="11.5" ry="6.8" fill="' + blushColor + '" opacity="' + blushOp + '"/>' +

      '    <!-- Cute Whiskers -->' +
      '    <path d="M44 92 L60 95 M42 102 L59 102 M176 92 L160 95 M178 102 L161 102" stroke="' + stroke + '" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>' +

      '    <!-- Tiny Pink Nose -->' +
      '    <ellipse cx="110" cy="99" rx="4.4" ry="3.2" fill="' + b.nose + '"/>' +

      '    <!-- ===== 10 EXPRESSIONS ===== -->' +

      '    <!-- 1. NORMAL: Big Sparkly Eyes + :3 -->' +
      '    <g class="expr-group expr-normal">' +
      '      <circle cx="85" cy="88" r="10.5" fill="' + b.eye + '" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '      <circle cx="135" cy="88" r="10.5" fill="' + b.eye + '" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '      <g' + pupilIds[0] + '>' +
      '        <circle cx="85" cy="88" r="6.2" fill="#2d1e17"/>' +
      '        <circle cx="81.8" cy="84" r="3.2" fill="#ffffff"/>' +
      '        <circle cx="88.5" cy="91.5" r="1.5" fill="#ffffff"/>' +
      '      </g>' +
      '      <g' + pupilIds[1] + '>' +
      '        <circle cx="135" cy="88" r="6.2" fill="#2d1e17"/>' +
      '        <circle cx="131.8" cy="84" r="3.2" fill="#ffffff"/>' +
      '        <circle cx="138.5" cy="91.5" r="1.5" fill="#ffffff"/>' +
      '      </g>' +
      '      <path d="M99 106 Q104.5 112 110 106 Q115.5 112 121 106" fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '    </g>' +

      '    <!-- 2. HAPPY: Joyful ^ ^ Eyes + Big Smile -->' +
      '    <g class="expr-group expr-happy">' +
      '      <path d="M74 91 Q85 77 96 91" fill="none" stroke="' + stroke + '" stroke-width="3.8" stroke-linecap="round"/>' +
      '      <path d="M124 91 Q135 77 146 91" fill="none" stroke="' + stroke + '" stroke-width="3.8" stroke-linecap="round"/>' +
      '      <path d="M100 105 Q110 119 120 105 Z" fill="#ff7aa2" stroke="' + stroke + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '    </g>' +

      '    <!-- 3. LOVE: Sparkling Heart Eyes -->' +
      '    <g class="expr-group expr-love">' +
      '      <path d="M85 97 C73 89 72 78 79 78 C83 78 85 82 85 82 C85 82 87 78 91 78 C98 78 97 89 85 97 Z" fill="#ff4d7d" stroke="' + stroke + '" stroke-width="2.2"/>' +
      '      <path d="M135 97 C123 89 122 78 129 78 C133 78 135 82 135 82 C135 82 137 78 141 78 C148 78 147 89 135 97 Z" fill="#ff4d7d" stroke="' + stroke + '" stroke-width="2.2"/>' +
      '      <path d="M98 106 Q104 113 110 106 Q116 113 122 106" fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round"/>' +
      '    </g>' +

      '    <!-- 4. PURR: Blissful U U Relaxed Eyes -->' +
      '    <g class="expr-group expr-purr">' +
      '      <path d="M74 86 Q85 96 96 86" fill="none" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round"/>' +
      '      <path d="M124 86 Q135 96 146 86" fill="none" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round"/>' +
      '      <path d="M101 106 Q110 113 119 106" fill="none" stroke="' + stroke + '" stroke-width="3" stroke-linecap="round"/>' +
      '    </g>' +

      '    <!-- 5. SHY / TICKLISH: Wide Surprised O ▽ O -->' +
      '    <g class="expr-group expr-shy">' +
      '      <circle cx="85" cy="87" r="11" fill="#ffffff" stroke="' + stroke + '" stroke-width="2.8"/>' +
      '      <circle cx="85" cy="87" r="4.5" fill="' + stroke + '"/>' +
      '      <circle cx="135" cy="87" r="11" fill="#ffffff" stroke="' + stroke + '" stroke-width="2.8"/>' +
      '      <circle cx="135" cy="87" r="4.5" fill="' + stroke + '"/>' +
      '      <ellipse cx="110" cy="109" rx="5.5" ry="6.5" fill="#ff7aa2" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '      <path d="M67 98 L72 103 M74 98 L79 103 M141 98 L146 103 M148 98 L153 103" stroke="#ff5c8a" stroke-width="2" stroke-linecap="round"/>' +
      '    </g>' +

      '    <!-- 6. WINK: Cheeky > ω • -->' +
      '    <g class="expr-group expr-wink">' +
      '      <path d="M76 82 L92 88 L76 94" fill="none" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '      <circle cx="135" cy="88" r="10" fill="' + b.eye + '" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '      <circle cx="135" cy="88" r="5.6" fill="#2d1e17"/>' +
      '      <circle cx="132" cy="84" r="3" fill="#ffffff"/>' +
      '      <path d="M99 106 Q104.5 112 110 106 Q115.5 112 121 106" fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round"/>' +
      '    </g>' +

      '    <!-- 7. POUT: Cute Tsundere Grumpy -->' +
      '    <g class="expr-group expr-pout">' +
      '      <line x1="74" y1="81" x2="96" y2="85" stroke="' + stroke + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '      <line x1="146" y1="81" x2="124" y2="85" stroke="' + stroke + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '      <circle cx="85" cy="91" r="6.5" fill="#2d1e17"/>' +
      '      <circle cx="83" cy="89" r="2.2" fill="#ffffff"/>' +
      '      <circle cx="135" cy="91" r="6.5" fill="#2d1e17"/>' +
      '      <circle cx="133" cy="89" r="2.2" fill="#ffffff"/>' +
      '      <path d="M103 110 Q110 105 117 110" fill="none" stroke="' + stroke + '" stroke-width="3" stroke-linecap="round"/>' +
      '    </g>' +

      '    <!-- 8. EAT: Delighted > < Nom Nom -->' +
      '    <g class="expr-group expr-eat">' +
      '      <path d="M75 82 L92 88 L75 94" fill="none" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '      <path d="M145 82 L128 88 L145 94" fill="none" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '      <ellipse cx="110" cy="109" rx="7.5" ry="6.5" fill="#ff7aa2" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '    </g>' +

      '    <!-- 9. BATH: Big Glossy Blinking Watery Eyes -->' +
      '    <g class="expr-group expr-bath">' +
      '      <circle cx="85" cy="88" r="11" fill="' + b.eye + '" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '      <circle cx="85" cy="88" r="6.8" fill="#2d1e17"/>' +
      '      <circle cx="81" cy="84" r="3.8" fill="#ffffff"/>' +
      '      <circle cx="88" cy="92" r="2.2" fill="#bae6fd"/>' +
      '      <circle cx="135" cy="88" r="11" fill="' + b.eye + '" stroke="' + stroke + '" stroke-width="2.4"/>' +
      '      <circle cx="135" cy="88" r="6.8" fill="#2d1e17"/>' +
      '      <circle cx="131" cy="84" r="3.8" fill="#ffffff"/>' +
      '      <circle cx="138" cy="92" r="2.2" fill="#bae6fd"/>' +
      '      <path d="M103 108 Q106.5 104 110 108 Q113.5 104 117 108" fill="none" stroke="' + stroke + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '    </g>' +

      '    <!-- 10. SLEEPY / HUNGRY -->' +
      '    <g class="expr-group expr-sleepy">' +
      '      <path d="M75 89 Q85 93 95 89" fill="none" stroke="' + stroke + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '      <path d="M125 89 Q135 93 145 89" fill="none" stroke="' + stroke + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '      <circle cx="110" cy="109" r="3.8" fill="#ff9ebb" stroke="' + stroke + '" stroke-width="2"/>' +
      '    </g>' +
      '  </g>' +

      (isMain
        ? '  <!-- Interactive Touch Hit Zones -->' +
          '  <ellipse data-zone="head" cx="110" cy="58" rx="54" ry="30" fill="transparent"/>' +
          '  <ellipse data-zone="cheek" cx="110" cy="102" rx="58" ry="26" fill="transparent"/>' +
          '  <ellipse data-zone="belly" cx="110" cy="160" rx="46" ry="34" fill="transparent"/>' +
          '  <ellipse data-zone="tail" cx="182" cy="126" rx="28" ry="34" fill="transparent"/>'
        : '') +
      '</svg>'
    );
  }

  /* ==========================================================================
     4. Game State & DOM References
     ========================================================================== */
  var state = {
    adopted: false,
    breed: 'milk',
    gender: 'female',
    name: '奶黃包',
    hunger: 82,
    clean: 86,
    happy: 85,
    energy: 90,
    xp: 0,
    poops: 1,
    weatherMode: 'live',
    lastSavedAt: Date.now()
  };

  var liveWeather = {
    temp: 22,
    weather: 'clear',
    desc: '晴朗',
    ico: '☀️',
    sky: 'day',
    loaded: false
  };

  var currentMode = 'pet'; // 'pet' | 'play' | 'clean' | 'scoop'
  var exprTimer = null;
  var speechTimer = null;
  var bathProgress = 0;
  var lastStrokeTime = 0;
  var lastPounceTime = 0;

  // DOM Elements
  var appShell = document.getElementById('appShell');
  var adoptScreen = document.getElementById('adoptScreen');
  var roomScreen = document.getElementById('roomScreen');
  var adoptPreviewMount = document.getElementById('adoptPreviewMount');
  var adoptPreviewBubble = document.getElementById('adoptPreviewBubble');
  var breedGrid = document.getElementById('breedGrid');
  var genderRow = document.getElementById('genderRow');
  var catNameInput = document.getElementById('catNameInput');
  var startCareBtn = document.getElementById('startCareBtn');

  var hudGender = document.getElementById('hudGender');
  var hudName = document.getElementById('hudName');
  var hudLevel = document.getElementById('hudLevel');
  var soundBtn = document.getElementById('soundBtn');
  var adoptAgainBtn = document.getElementById('adoptAgainBtn');

  var roomStage = document.getElementById('roomStage');
  var windowTapBtn = document.getElementById('windowTapBtn');
  var weatherIco = document.getElementById('weatherIco');
  var weatherTxt = document.getElementById('weatherTxt');
  var weatherCycleBtn = document.getElementById('weatherCycleBtn');

  var speechBubble = document.getElementById('speechBubble');
  var modeBanner = document.getElementById('modeBanner');
  var modeBannerTxt = document.getElementById('modeBannerTxt');
  var modeDoneBtn = document.getElementById('modeDoneBtn');

  var catWrapper = document.getElementById('catWrapper');
  var mainCatMount = document.getElementById('mainCatMount');
  var catDirtLayer = document.getElementById('catDirtLayer');
  var catFoamLayer = document.getElementById('catFoamLayer');
  var fxLayer = document.getElementById('fxLayer');

  var foodBowlBtn = document.getElementById('foodBowlBtn');
  var bowlFood = document.getElementById('bowlFood');
  var litterBoxBtn = document.getElementById('litterBoxBtn');
  var litterStink = document.getElementById('litterStink');
  var litterPoops = document.getElementById('litterPoops');
  var litterTag = document.getElementById('litterTag');

  var featherWand = document.getElementById('featherWand');
  var bathSponge = document.getElementById('bathSponge');
  var litterScoop = document.getElementById('litterScoop');
  var foodTray = document.getElementById('foodTray');
  var closeFoodTrayBtn = document.getElementById('closeFoodTrayBtn');

  var affinityLvText = document.getElementById('affinityLvText');
  var affinityFill = document.getElementById('affinityFill');
  var affinityPts = document.getElementById('affinityPts');

  var barHunger = document.getElementById('barHunger');
  var valHunger = document.getElementById('valHunger');
  var statHunger = document.getElementById('statHunger');
  var barClean = document.getElementById('barClean');
  var valClean = document.getElementById('valClean');
  var statClean = document.getElementById('statClean');
  var barHappy = document.getElementById('barHappy');
  var valHappy = document.getElementById('valHappy');
  var statHappy = document.getElementById('statHappy');
  var barEnergy = document.getElementById('barEnergy');
  var valEnergy = document.getElementById('valEnergy');
  var statEnergy = document.getElementById('statEnergy');

  var scoopBadge = document.getElementById('scoopBadge');
  var careBtns = document.querySelectorAll('.care-btn');

  var resetModal = document.getElementById('resetModal');
  var cancelResetBtn = document.getElementById('cancelResetBtn');
  var confirmResetBtn = document.getElementById('confirmResetBtn');

  /* ==========================================================================
     5. Persistence & Helper Utilities
     ========================================================================== */
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function saveState() {
    state.lastSavedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        Object.keys(state).forEach(function (k) {
          if (parsed[k] !== undefined) state[k] = parsed[k];
        });
        // Gentle time passage when user comes back
        var elapsedMins = Math.max(0, (Date.now() - (state.lastSavedAt || Date.now())) / 60000);
        if (elapsedMins > 5 && state.adopted) {
          var steps = Math.min(18, Math.floor(elapsedMins / 10));
          state.hunger = clamp(state.hunger - steps * 2, 22, 100);
          state.clean = clamp(state.clean - steps * 1.5, 25, 100);
          state.happy = clamp(state.happy - steps * 1.2, 30, 100);
          state.energy = clamp(state.energy + steps * 3, 25, 100);
          if (steps >= 2 && state.poops < 3) {
            state.poops = Math.min(3, state.poops + 1);
          }
        }
      }
    } catch (e) {}
  }

  function getLevelInfo(xp) {
    var lv = Math.floor(xp / 100) + 1;
    var pct = xp % 100;
    var title = AFFINITY_TITLES[Math.min(AFFINITY_TITLES.length - 1, lv - 1)];
    return { lv: lv, pct: pct, title: title };
  }

  function addXP(amount) {
    var beforeLv = getLevelInfo(state.xp).lv;
    state.xp += amount;
    var afterLv = getLevelInfo(state.xp).lv;
    if (afterLv > beforeLv) {
      sfxSparkle();
      spawnBurstAtCat(['🎉', '💖', '✨', '🌟'], 6);
      showSpeech('親密度升到 Lv.' + afterLv + '「' + getLevelInfo(state.xp).title + '」喇！好愛你呀 💕', 4200);
    }
  }

  /* ==========================================================================
     6. Live Real-Time Weather Window (Open-Meteo Hong Kong + Day/Night Cycle)
     ========================================================================== */
  function getSkyPeriodFromHour(h) {
    if (h >= 6 && h < 9) return 'morning';
    if (h >= 9 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'sunset';
    return 'night';
  }

  function decodeWmoWeather(code, sky) {
    var isNight = sky === 'night';
    if (code === 0) {
      return { weather: 'clear', desc: isNight ? '晴朗夜空' : '陽光晴朗', ico: isNight ? '🌙' : '☀️' };
    }
    if (code >= 1 && code <= 3) {
      return { weather: 'cloudy', desc: code === 1 ? '天晴少雲' : '多雲涼爽', ico: isNight ? '☁️' : '⛅' };
    }
    if (code === 45 || code === 48) {
      return { weather: 'fog', desc: '薄霧朦朧', ico: '🌫️' };
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return { weather: 'rain', desc: '落緊微微雨', ico: '🌧️' };
    }
    if (code >= 95) {
      return { weather: 'storm', desc: '雷陣雨', ico: '⛈️' };
    }
    return { weather: 'cloudy', desc: '陰天微風', ico: '☁️' };
  }

  function applyWeatherWindow() {
    var mode = state.weatherMode || 'live';
    var sky = liveWeather.sky;
    var weather = liveWeather.weather;
    var ico = liveWeather.ico;
    var txt = '香港 ' + Math.round(liveWeather.temp) + '°C · ' + liveWeather.desc;

    if (mode === 'clear') {
      sky = 'day';
      weather = 'clear';
      ico = '☀️';
      txt = '預覽 · 23°C 陽光普照';
    } else if (mode === 'rain') {
      sky = 'day';
      weather = 'rain';
      ico = '🌧️';
      txt = '預覽 · 19°C 落緊大雨';
    } else if (mode === 'sunset') {
      sky = 'sunset';
      weather = 'clear';
      ico = '🌇';
      txt = '預覽 · 21°C 溫柔黃昏';
    } else if (mode === 'night') {
      sky = 'night';
      weather = 'clear';
      ico = '🌙';
      txt = '預覽 · 18°C 滿天星斗';
    }

    appShell.setAttribute('data-sky', sky);
    appShell.setAttribute('data-weather', weather);
    weatherIco.textContent = ico;
    weatherTxt.textContent = txt;
    weatherCycleBtn.textContent = WEATHER_MODE_LABELS[mode] || '實時';
  }

  function fetchRealWeather() {
    // Set immediate local-time sky fallback before network resolves
    var nowH = new Date().getHours();
    liveWeather.sky = getSkyPeriodFromHour(nowH);
    var fallback = decodeWmoWeather(1, liveWeather.sky);
    liveWeather.weather = fallback.weather;
    liveWeather.desc = fallback.desc;
    liveWeather.ico = fallback.ico;
    applyWeatherWindow();

    var url =
      'https://api.open-meteo.com/v1/forecast?latitude=22.3193&longitude=114.1694&current=temperature_2m,weather_code,is_day&timezone=Asia%2FHong_Kong';
    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.current) return;
        var temp = data.current.temperature_2m;
        var code = data.current.weather_code;
        var hour = new Date().getHours();
        var sky = getSkyPeriodFromHour(hour);
        if (data.current.is_day === 0 && (sky === 'day' || sky === 'morning')) {
          sky = 'night';
        }
        var decoded = decodeWmoWeather(code, sky);
        liveWeather.temp = typeof temp === 'number' ? temp : 22;
        liveWeather.sky = sky;
        liveWeather.weather = decoded.weather;
        liveWeather.desc = decoded.desc;
        liveWeather.ico = decoded.ico;
        liveWeather.loaded = true;
        applyWeatherWindow();
      })
      .catch(function () {
        // Keep graceful local-time fallback
      });
  }

  function speakAboutWeather() {
    var sky = appShell.getAttribute('data-sky');
    var w = appShell.getAttribute('data-weather');
    var lines;
    if (w === 'rain' || w === 'storm') {
      lines = [
        '外面落緊雨呀 🌧️，唔好出街喇，留喺屋企攬住我啦 💕',
        '聽住窗外滴答雨聲，同你一齊窩喺屋企最幸福～ ☔'
      ];
    } else if (sky === 'night') {
      lines = [
        '夜深喇 🌙，窗外星星閃閃發光，今晚一齊早啲瞓啦～',
        '夜晚涼浸浸，快啲過嚟抱住我當暖包啦 ✨'
      ];
    } else if (sky === 'sunset') {
      lines = [
        '嘩～窗外個黃昏晚霞粉橙色好靚呀 🌇，似唔似我嘅毛色？',
        '太陽落山喇，係咪準備食晚餐罐罐時間呢？🥫'
      ];
    } else if (w === 'cloudy' || w === 'fog') {
      lines = [
        '今日陰陰涼涼好舒服 ☁️，啱晒喺窗邊發呆同打瞌睡～',
        '外面有啲雲呀，唔怕曬黑，一齊喺客廳玩啦 🧶'
      ];
    } else {
      lines = [
        '今日陽光好好呀 ☀️！好想攤喺窗台曬到成身暖笠笠～',
        '望住出面個藍天白雲，心情都跟住特別靚呀 💕'
      ];
    }
    setCatExpression('happy', 'squish', 1600);
    sfxMeow(state.gender === 'female');
    showSpeech(pickRandom(lines), 3400);
    spawnBurstAtCat(['✨', weatherIco.textContent], 3);
  }

  /* ==========================================================================
     7. Visual Feedback: Expressions, Speech & Floating FX
     ========================================================================== */
  function setCatExpression(expr, action, durationMs) {
    clearTimeout(exprTimer);
    catWrapper.setAttribute('data-expr', expr || 'normal');
    catWrapper.setAttribute('data-action', action || 'idle');
    if (durationMs && durationMs > 0) {
      exprTimer = setTimeout(function () {
        if (currentMode === 'clean') {
          catWrapper.setAttribute('data-expr', 'bath');
          catWrapper.setAttribute('data-action', 'idle');
        } else {
          catWrapper.setAttribute('data-expr', getIdleExpression());
          catWrapper.setAttribute('data-action', 'idle');
        }
      }, durationMs);
    }
  }

  function getIdleExpression() {
    if (state.hunger < 28 || state.energy < 24) return 'sleepy';
    if (state.poops >= 2 || state.clean < 30) return 'pout';
    return 'normal';
  }

  function showSpeech(text, durationMs) {
    clearTimeout(speechTimer);
    speechBubble.textContent = text;
    speechBubble.style.animation = 'none';
    // Force reflow so pop animation replays crisply
    void speechBubble.offsetWidth;
    speechBubble.style.animation = '';
    if (durationMs) {
      speechTimer = setTimeout(function () {
        showIdleThought();
      }, durationMs);
    }
  }

  function showIdleThought() {
    var msg;
    if (state.poops > 0) {
      msg = '喵～貓砂盆有便便呀，可唔可以幫我鏟走佢呀 💩';
    } else if (state.hunger < 35) {
      msg = '個肚仔咕咕聲喇…我想食罐罐或者小魚乾呀 🐟';
    } else if (state.clean < 40) {
      msg = '毛毛有啲立痴痴，幫我泡泡清潔一下好唔好 🛁';
    } else if (state.happy < 45) {
      msg = '有啲悶呀～摸下我或者拎逗貓棒同我玩啦 🧶';
    } else {
      var idleLines =
        state.gender === 'female'
          ? [
              '摸我頭仔、面珠、肚腩或者尾尾，我會有唔同反應㗎 💕',
              '有你陪住，每日都好開心好安心呀～ 🎀',
              '喵～試下撳個窗戶，睇下出面而家咩天氣呀 ☀️'
            ]
          : [
              '摸我唔同部位試下？頭頂、下巴、肚腩反應都唔同㗎 🐾',
              '本喵今日心情超靚，想同你玩逗貓棒呀！🧶',
              '撳下個窗戶，一齊望下今日香港咩天氣啦 🌤️'
            ];
      msg = pickRandom(idleLines);
    }
    speechBubble.textContent = msg;
  }

  function spawnFX(symbol, x, y) {
    var el = document.createElement('span');
    el.className = 'fx-float';
    el.textContent = symbol;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    fxLayer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1080);
  }

  function spawnBubbleFX(x, y) {
    var el = document.createElement('span');
    el.className = 'fx-bubble';
    var sz = 14 + Math.random() * 18;
    el.style.width = sz + 'px';
    el.style.height = sz + 'px';
    el.style.left = (x + (Math.random() - 0.5) * 28) + 'px';
    el.style.top = (y + (Math.random() - 0.5) * 22) + 'px';
    fxLayer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1180);
  }

  function spawnBurstAtCat(symbols, count) {
    var stageRect = roomStage.getBoundingClientRect();
    var catRect = catWrapper.getBoundingClientRect();
    var cx = catRect.left - stageRect.left + catRect.width * 0.5;
    var cy = catRect.top - stageRect.top + catRect.height * 0.35;
    for (var i = 0; i < (count || 4); i++) {
      (function (idx) {
        setTimeout(function () {
          var ox = (Math.random() - 0.5) * 110;
          var oy = (Math.random() - 0.5) * 55;
          spawnFX(symbols[idx % symbols.length], cx + ox, cy + oy);
        }, idx * 75);
      })(i);
    }
  }

  /* ==========================================================================
     8. HUD & Room Props Rendering
     ========================================================================== */
  function renderHUD() {
    var lvInfo = getLevelInfo(state.xp);
    hudGender.textContent = state.gender === 'female' ? '♀️' : '♂️';
    hudName.textContent = state.name || getBreed(state.breed).name;
    hudLevel.textContent = 'Lv.' + lvInfo.lv;

    affinityLvText.textContent = 'Lv.' + lvInfo.lv + ' ' + lvInfo.title;
    affinityFill.style.width = lvInfo.pct + '%';
    affinityPts.textContent = state.xp + ' XP';

    var h = Math.round(state.hunger);
    var c = Math.round(state.clean);
    var ha = Math.round(state.happy);
    var en = Math.round(state.energy);

    valHunger.textContent = h;
    barHunger.style.width = h + '%';
    statHunger.classList.toggle('is-low', h < 32);

    valClean.textContent = c;
    barClean.style.width = c + '%';
    statClean.classList.toggle('is-low', c < 35);

    valHappy.textContent = ha;
    barHappy.style.width = ha + '%';
    statHappy.classList.toggle('is-low', ha < 35);

    valEnergy.textContent = en;
    barEnergy.style.width = en + '%';
    statEnergy.classList.toggle('is-low', en < 25);

    catDirtLayer.classList.toggle('is-visible', c < 55);

    // Render poops in litter box
    litterPoops.innerHTML = '';
    for (var p = 0; p < state.poops; p++) {
      var poopEl = document.createElement('span');
      poopEl.className = 'poop-item';
      poopEl.textContent = '💩';
      poopEl.dataset.poopIdx = String(p);
      litterPoops.appendChild(poopEl);
    }
    litterStink.hidden = state.poops <= 0;
    litterBoxBtn.classList.toggle('is-scoop-ready', state.poops > 0);
    litterTag.textContent = state.poops > 0 ? '要鏟屎 (' + state.poops + ')' : '乾乾淨淨';

    if (state.poops > 0) {
      scoopBadge.hidden = false;
      scoopBadge.textContent = String(state.poops);
    } else {
      scoopBadge.hidden = true;
    }

    saveState();
  }

  /* ==========================================================================
     9. Interactive Modes: Petting, Feeding, Playing, Cleaning, Scooping
     ========================================================================== */
  function setMode(mode) {
    currentMode = mode;
    foodTray.hidden = true;
    featherWand.hidden = mode !== 'play';
    bathSponge.hidden = mode !== 'clean';
    litterScoop.hidden = mode !== 'scoop';
    catFoamLayer.hidden = mode !== 'clean';

    careBtns.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.mode === mode);
    });

    if (mode === 'pet') {
      modeBanner.hidden = true;
      resetEyePupils();
      setCatExpression(getIdleExpression(), 'idle', 0);
    } else if (mode === 'play') {
      modeBanner.hidden = false;
      modeBannerTxt.textContent = '🪶 揮動手指同 ' + state.name + ' 玩逗貓棒！';
      featherWand.style.left = '50%';
      featherWand.style.top = '38%';
      setCatExpression('normal', 'idle', 0);
      showSpeech('係逗貓棒呀！！快啲郁畀我撲呀 🧶✨', 3000);
      sfxBell();
    } else if (mode === 'clean') {
      bathProgress = 0;
      modeBanner.hidden = false;
      modeBannerTxt.textContent = '🫧 喺貓咪身上打圈搓泡泡沖涼！';
      bathSponge.style.left = '50%';
      bathSponge.style.top = '54%';
      setCatExpression('bath', 'idle', 0);
      showSpeech('唔…有少少怕水，但係泡泡暖笠笠好香呀 🫧', 3200);
      sfxBubble();
    } else if (mode === 'scoop') {
      if (state.poops <= 0) {
        modeBanner.hidden = true;
        currentMode = 'pet';
        careBtns.forEach(function (btn) {
          btn.classList.toggle('is-active', btn.dataset.mode === 'pet');
        });
        litterScoop.hidden = true;
        setCatExpression('happy', 'squish', 1400);
        sfxSparkle();
        showSpeech('貓砂盆已經閃閃發光乾乾淨淨喇，唔使鏟呀 ✨', 2800);
        return;
      }
      modeBanner.hidden = false;
      modeBannerTxt.textContent = '🧹 輕撳或掃過右下角貓砂盆鏟走便便！';
      litterScoop.style.left = '80%';
      litterScoop.style.top = '72%';
      showSpeech('快啲幫我鏟走臭臭便便啦～唔該你呀 💩✨', 3000);
    }
  }

  function handlePetZone(zone, stageX, stageY) {
    var list = PET_REACTIONS[zone] || PET_REACTIONS.head;
    var reaction = pickRandom(list);
    var lines = state.gender === 'female' ? reaction.female : reaction.male;

    state.happy = clamp(state.happy + 5, 0, 100);
    state.energy = clamp(state.energy + 1, 0, 100);
    addXP(6);

    setCatExpression(reaction.expr, reaction.action, 1850);
    showSpeech(pickRandom(lines), 3200);

    if (reaction.expr === 'purr' || reaction.expr === 'love') {
      sfxPurr();
    } else {
      sfxMeow(state.gender === 'female');
    }

    spawnFX(pickRandom(reaction.fx), stageX, stageY - 12);
    spawnFX(pickRandom(reaction.fx), stageX + (Math.random() - 0.5) * 44, stageY - 26);
    renderHUD();
  }

  function handleFeed(foodKey) {
    var f = FOODS[foodKey] || FOODS.can;
    foodTray.hidden = true;
    setMode('pet');

    bowlFood.textContent = f.emoji;
    bowlFood.hidden = false;

    state.hunger = clamp(state.hunger + f.hunger, 0, 100);
    state.happy = clamp(state.happy + f.happy, 0, 100);
    state.energy = clamp(state.energy + f.energy, 0, 100);
    addXP(f.xp);

    setCatExpression('eat', 'eat', 1800);
    sfxEat();
    spawnBurstAtCat([f.emoji, '😋', '💕', '✨'], 5);

    var feedLines =
      state.gender === 'female'
        ? [
            '嚼嚼嚼～' + f.name + '超級好味呀！多謝主人 💕',
            '好香好鮮甜呀 ' + f.emoji + '～食飽飽好幸福呀！'
          ]
        : [
            '好味呀！' + f.name + '一啖掃晒！仲有冇呀？😋',
            '嚼嚼嚼～食完' + f.name + '即刻精力充沛！⚡'
          ];
    showSpeech(pickRandom(feedLines), 3200);
    renderHUD();

    setTimeout(function () {
      bowlFood.hidden = true;
      // After eating nicely, sometimes cat visits litter box a bit later
      if (state.poops < 3 && Math.random() < 0.48) {
        setTimeout(function () {
          if (!state.adopted) return;
          state.poops = Math.min(3, state.poops + 1);
          renderHUD();
        }, 6500);
      }
    }, 2200);
  }

  function trackEyePupils(clientX, clientY) {
    var pL = document.getElementById('catPupilL');
    var pR = document.getElementById('catPupilR');
    if (!pL || !pR) return;
    var rect = catWrapper.getBoundingClientRect();
    var cx = rect.left + rect.width * 0.5;
    var cy = rect.top + rect.height * 0.42;
    var dx = clamp((clientX - cx) / 28, -3.5, 3.5);
    var dy = clamp((clientY - cy) / 28, -3, 3);
    pL.setAttribute('transform', 'translate(' + dx.toFixed(1) + ',' + dy.toFixed(1) + ')');
    pR.setAttribute('transform', 'translate(' + dx.toFixed(1) + ',' + dy.toFixed(1) + ')');
  }

  function resetEyePupils() {
    var pL = document.getElementById('catPupilL');
    var pR = document.getElementById('catPupilR');
    if (pL) pL.removeAttribute('transform');
    if (pR) pR.removeAttribute('transform');
  }

  function handlePlayMove(clientX, clientY) {
    var stageRect = roomStage.getBoundingClientRect();
    var sx = clamp(clientX - stageRect.left, 20, stageRect.width - 20);
    var sy = clamp(clientY - stageRect.top, 28, stageRect.height - 28);
    featherWand.style.left = sx + 'px';
    featherWand.style.top = sy + 'px';
    trackEyePupils(clientX, clientY);

    // Check if feather is close to the cat -> playful pounce!
    var catRect = catWrapper.getBoundingClientRect();
    var catCx = catRect.left + catRect.width * 0.5;
    var catCy = catRect.top + catRect.height * 0.46;
    var dist = Math.hypot(clientX - catCx, clientY - catCy);
    var now = Date.now();
    if (dist < 102 && now - lastPounceTime > 720) {
      lastPounceTime = now;
      state.happy = clamp(state.happy + 7, 0, 100);
      state.energy = clamp(state.energy - 3, 5, 100);
      addXP(7);
      sfxBell();
      setCatExpression(Math.random() < 0.5 ? 'happy' : 'love', 'jump', 650);
      spawnFX(pickRandom(['⭐', '✨', '🐾', '💕']), sx, sy - 10);
      var playLines = [
        '捉到羽毛喇！喵哈哈哈好刺激呀 🪶✨',
        '睇我無敵貓貓肉球連拍！！🐾',
        '再飛高啲呀～我跳得好高㗎！🌟',
        '好開心呀～同主人玩逗貓棒最正！💕'
      ];
      showSpeech(pickRandom(playLines), 2400);
      renderHUD();
    }
  }

  function handleCleanRub(clientX, clientY) {
    var stageRect = roomStage.getBoundingClientRect();
    var sx = clamp(clientX - stageRect.left, 18, stageRect.width - 18);
    var sy = clamp(clientY - stageRect.top, 24, stageRect.height - 24);
    bathSponge.style.left = sx + 'px';
    bathSponge.style.top = sy + 'px';

    var catRect = catWrapper.getBoundingClientRect();
    var overCat =
      clientX >= catRect.left + 12 &&
      clientX <= catRect.right - 12 &&
      clientY >= catRect.top + 12 &&
      clientY <= catRect.bottom - 10;

    var now = Date.now();
    if (overCat && now - lastStrokeTime > 150) {
      lastStrokeTime = now;
      bathProgress += 1;
      state.clean = clamp(state.clean + 6, 0, 100);
      state.happy = clamp(state.happy + 2, 0, 100);
      spawnBubbleFX(sx, sy);
      if (bathProgress % 2 === 0) sfxBubble();
      catWrapper.setAttribute('data-action', 'bath');

      if (bathProgress >= 7 || state.clean >= 100) {
        state.clean = 100;
        addXP(15);
        sfxSparkle();
        setMode('pet');
        setCatExpression('happy', 'squish', 2200);
        spawnBurstAtCat(['✨', '🫧', '🌸', '💖'], 7);
        showSpeech('沖完泡泡涼香噴噴又鬆軟軟！摸落係咪滑溜溜呀 ✨🫧', 3600);
      }
      renderHUD();
    }
  }

  function scoopOnePoop(clientX, clientY) {
    if (state.poops <= 0) return;
    state.poops = Math.max(0, state.poops - 1);
    state.clean = clamp(state.clean + 14, 0, 100);
    state.happy = clamp(state.happy + 10, 0, 100);
    addXP(12);
    sfxScoop();

    var stageRect = roomStage.getBoundingClientRect();
    var boxRect = litterBoxBtn.getBoundingClientRect();
    var sx = clientX ? clientX - stageRect.left : boxRect.left - stageRect.left + boxRect.width * 0.5;
    var sy = clientY ? clientY - stageRect.top : boxRect.top - stageRect.top;
    spawnFX('✨', sx, sy - 10);
    spawnFX('🌸', sx + 14, sy - 22);

    if (state.poops === 0) {
      sfxSparkle();
      setMode('pet');
      setCatExpression('love', 'squish', 2000);
      spawnBurstAtCat(['✨', '💕', '🌟'], 5);
      showSpeech('鏟乾淨晒喇！貓砂盆好香好舒服，多謝貼心鏟屎官 💕✨', 3500);
    } else {
      setCatExpression('happy', 'squish', 1200);
      showSpeech('鏟走一舊喇！仲有 ' + state.poops + ' 舊，加油呀鏟屎官 🧹', 2400);
    }
    renderHUD();
  }

  /* ==========================================================================
     10. Adoption Screen Logic
     ========================================================================== */
  var draftBreed = 'milk';
  var draftGender = 'female';
  var nameTouched = false;

  function renderAdoptPreview() {
    var b = getBreed(draftBreed);
    adoptPreviewMount.innerHTML = buildCatSVG(draftBreed, draftGender, false);
    adoptPreviewBubble.textContent = b.intro;
    if (!nameTouched) {
      catNameInput.value = b.name;
    }

    breedGrid.querySelectorAll('.breed-btn').forEach(function (btn) {
      var active = btn.dataset.breed === draftBreed;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });

    genderRow.querySelectorAll('.gender-btn').forEach(function (btn) {
      var active = btn.dataset.gender === draftGender;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  function initAdoptScreen() {
    breedGrid.innerHTML = '';
    BREEDS.forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'breed-btn';
      btn.dataset.breed = b.id;
      btn.innerHTML =
        '<span class="breed-swatch" style="background:' + b.swatch + '">' + b.emoji + '</span>' +
        '<span class="breed-name">' + b.name + '</span>';
      btn.addEventListener('click', function () {
        draftBreed = b.id;
        ensureAudio();
        sfxMeow(draftGender === 'female');
        renderAdoptPreview();
      });
      breedGrid.appendChild(btn);
    });

    genderRow.querySelectorAll('.gender-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        draftGender = btn.dataset.gender;
        ensureAudio();
        sfxBell();
        renderAdoptPreview();
      });
    });

    catNameInput.addEventListener('input', function () {
      nameTouched = catNameInput.value.trim().length > 0;
    });

    startCareBtn.addEventListener('click', function () {
      ensureAudio();
      sfxSparkle();
      var chosenName = catNameInput.value.trim() || getBreed(draftBreed).name;
      state.adopted = true;
      state.breed = draftBreed;
      state.gender = draftGender;
      state.name = chosenName;
      state.hunger = 80;
      state.clean = 84;
      state.happy = 85;
      state.energy = 90;
      state.xp = 0;
      state.poops = 1; // 1 cute poop waiting so player can try scooping right away!
      saveState();
      enterRoom();
    });

    renderAdoptPreview();
  }

  function enterRoom() {
    adoptScreen.hidden = true;
    roomScreen.hidden = false;
    mainCatMount.innerHTML = buildCatSVG(state.breed, state.gender, true);
    applyWeatherWindow();
    setMode('pet');
    renderHUD();
    setCatExpression('happy', 'jump', 1400);
    spawnBurstAtCat(['💕', '✨', '🏠'], 5);
    showSpeech(
      '喵～我係「' + state.name + '」' + (state.gender === 'female' ? '女仔🎀' : '男仔⭐') + '，以後請多多照顧我呀 💕',
      4500
    );
  }

  /* ==========================================================================
     11. Room Pointer & Button Event Bindings
     ========================================================================== */
  function initRoomEvents() {
    // Unified touch/mouse interaction across the room stage
    var pointerDown = false;
    var lastPetAt = 0;

    function resolveZone(target, clientX, clientY) {
      var zEl = target && target.closest ? target.closest('[data-zone]') : null;
      if (zEl) return zEl.getAttribute('data-zone');
      // Fallback vertical zones on catWrapper
      var rect = catWrapper.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        var relX = (clientX - rect.left) / rect.width;
        var relY = (clientY - rect.top) / rect.height;
        if (relX > 0.72 && relY > 0.42) return 'tail';
        if (relY < 0.38) return 'head';
        if (relY < 0.62) return 'cheek';
        return 'belly';
      }
      return null;
    }

    roomStage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button') && !e.target.closest('#litterBoxBtn')) return;
      ensureAudio();
      pointerDown = true;

      var stageRect = roomStage.getBoundingClientRect();
      var sx = e.clientX - stageRect.left;
      var sy = e.clientY - stageRect.top;

      if (currentMode === 'play') {
        handlePlayMove(e.clientX, e.clientY);
        return;
      }
      if (currentMode === 'clean') {
        handleCleanRub(e.clientX, e.clientY);
        return;
      }
      if (currentMode === 'scoop') {
        litterScoop.style.left = sx + 'px';
        litterScoop.style.top = sy + 'px';
        if (e.target.closest('#litterBoxBtn')) {
          scoopOnePoop(e.clientX, e.clientY);
        }
        return;
      }

      // Default: Petting mode!
      if (!foodTray.hidden && !e.target.closest('#foodTray')) {
        foodTray.hidden = true;
      }
      var zone = resolveZone(e.target, e.clientX, e.clientY);
      if (zone) {
        lastPetAt = Date.now();
        handlePetZone(zone, sx, sy);
      }
    });

    roomStage.addEventListener('pointermove', function (e) {
      if (!pointerDown && currentMode !== 'play') return;

      if (currentMode === 'play') {
        if (pointerDown || e.pointerType === 'mouse') {
          handlePlayMove(e.clientX, e.clientY);
        }
        return;
      }

      if (currentMode === 'clean' && pointerDown) {
        handleCleanRub(e.clientX, e.clientY);
        return;
      }

      if (currentMode === 'scoop' && pointerDown) {
        var stageRect = roomStage.getBoundingClientRect();
        litterScoop.style.left = (e.clientX - stageRect.left) + 'px';
        litterScoop.style.top = (e.clientY - stageRect.top) + 'px';
        var boxRect = litterBoxBtn.getBoundingClientRect();
        if (
          e.clientX >= boxRect.left - 14 &&
          e.clientX <= boxRect.right + 14 &&
          e.clientY >= boxRect.top - 24 &&
          e.clientY <= boxRect.bottom + 10
        ) {
          if (Date.now() - lastStrokeTime > 420) {
            lastStrokeTime = Date.now();
            scoopOnePoop(e.clientX, e.clientY);
          }
        }
        return;
      }

      // Gentle stroking while dragging finger over cat in pet mode
      if (currentMode === 'pet' && pointerDown && Date.now() - lastPetAt > 560) {
        var zone = resolveZone(document.elementFromPoint(e.clientX, e.clientY), e.clientX, e.clientY);
        if (zone) {
          var sRect = roomStage.getBoundingClientRect();
          lastPetAt = Date.now();
          handlePetZone(zone, e.clientX - sRect.left, e.clientY - sRect.top);
        }
      }
    });

    window.addEventListener('pointerup', function () {
      pointerDown = false;
    });
    window.addEventListener('pointercancel', function () {
      pointerDown = false;
    });

    // Bottom 5 Care Buttons
    document.getElementById('btnPet').addEventListener('click', function () {
      ensureAudio();
      setMode('pet');
      showSpeech('直接用手指摸我頭仔、面珠、肚腩或者尾尾試下啦 💕', 2800);
    });

    document.getElementById('btnFeed').addEventListener('click', function () {
      ensureAudio();
      var wasHidden = foodTray.hidden;
      setMode('pet');
      foodTray.hidden = !wasHidden;
      if (!foodTray.hidden) {
        careBtns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.mode === 'feed'); });
      }
    });

    document.getElementById('btnPlay').addEventListener('click', function () {
      ensureAudio();
      setMode(currentMode === 'play' ? 'pet' : 'play');
    });

    document.getElementById('btnClean').addEventListener('click', function () {
      ensureAudio();
      setMode(currentMode === 'clean' ? 'pet' : 'clean');
    });

    document.getElementById('btnScoop').addEventListener('click', function () {
      ensureAudio();
      setMode(currentMode === 'scoop' ? 'pet' : 'scoop');
    });

    modeDoneBtn.addEventListener('click', function () {
      setMode('pet');
    });

    // Food Tray & Bowl
    foodBowlBtn.addEventListener('click', function () {
      ensureAudio();
      setMode('pet');
      foodTray.hidden = false;
      careBtns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.mode === 'feed'); });
    });

    closeFoodTrayBtn.addEventListener('click', function () {
      foodTray.hidden = true;
      setMode('pet');
    });

    foodTray.querySelectorAll('.food-opt-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleFeed(btn.dataset.food);
      });
    });

    // Direct tap on Litter Box also scoops immediately when poop is present!
    litterBoxBtn.addEventListener('click', function (e) {
      ensureAudio();
      if (state.poops > 0) {
        scoopOnePoop(e.clientX, e.clientY);
      } else {
        setCatExpression('happy', 'squish', 1100);
        showSpeech('貓砂盆好乾淨呀，多謝主人咁勤力 ✨', 2400);
      }
    });

    // Weather Window tap & preview mode cycle
    windowTapBtn.addEventListener('click', function () {
      ensureAudio();
      speakAboutWeather();
    });

    weatherCycleBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      ensureAudio();
      var idx = WEATHER_MODES.indexOf(state.weatherMode);
      state.weatherMode = WEATHER_MODES[(idx + 1) % WEATHER_MODES.length];
      applyWeatherWindow();
      saveState();
      speakAboutWeather();
    });

    // Sound toggle & Re-adopt modal
    soundBtn.addEventListener('click', function () {
      soundEnabled = !soundEnabled;
      soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
      if (soundEnabled) sfxBell();
    });

    adoptAgainBtn.addEventListener('click', function () {
      resetModal.hidden = false;
    });
    cancelResetBtn.addEventListener('click', function () {
      resetModal.hidden = true;
    });
    confirmResetBtn.addEventListener('click', function () {
      resetModal.hidden = true;
      draftBreed = state.breed;
      draftGender = state.gender;
      nameTouched = false;
      roomScreen.hidden = true;
      adoptScreen.hidden = false;
      renderAdoptPreview();
    });
    resetModal.addEventListener('click', function (e) {
      if (e.target === resetModal) resetModal.hidden = true;
    });

    // Gentle real-time care loop (every 20s)
    setInterval(function () {
      if (!state.adopted || roomScreen.hidden) return;
      state.hunger = clamp(state.hunger - 1.2, 8, 100);
      state.clean = clamp(state.clean - (state.poops > 0 ? 2.2 : 0.7), 10, 100);
      state.happy = clamp(state.happy - (state.poops > 0 ? 1.5 : 0.6), 12, 100);
      state.energy = clamp(state.energy + (currentMode === 'play' ? 0 : 1.5), 10, 100);
      if (state.poops < 3 && Math.random() < 0.08) {
        state.poops += 1;
      }
      renderHUD();
    }, 20000);

    // Refresh real HK weather every 15 minutes
    setInterval(fetchRealWeather, 15 * 60 * 1000);

    // Block iOS Safari pinch/double-tap zoom cleanly
    var lastTouchEnd = 0;
    document.addEventListener('touchend', function (e) {
      var now = Date.now();
      if (now - lastTouchEnd <= 320 && e.cancelable && !e.target.closest('input')) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    }, { passive: false });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  }

  /* ==========================================================================
     12. Boot
     ========================================================================== */
  loadState();
  initAdoptScreen();
  initRoomEvents();
  fetchRealWeather();

  if (state.adopted) {
    enterRoom();
  } else {
    adoptScreen.hidden = false;
    roomScreen.hidden = true;
  }
})();
