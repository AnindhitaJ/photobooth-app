(function () {
  const W = 1200, H = 1800;

  const FILTERS = {
    original: { label: 'Original', css: 'none', grain: false },
    softWarm: { label: 'Soft Warm', css: 'brightness(1.04) contrast(1.02) saturate(1.08) sepia(0.12)', grain: false },
    coolTone: { label: 'Cool Tone', css: 'brightness(1.02) contrast(1.04) saturate(0.98) hue-rotate(188deg)', grain: false },
    bw: { label: 'Black & White', css: 'grayscale(1) contrast(1.12)', grain: false },
    vintage: { label: 'Vintage', css: 'sepia(0.42) contrast(0.96) saturate(0.9) brightness(1.02)', grain: false },
    highContrast: { label: 'High Contrast', css: 'contrast(1.32) saturate(1.05)', grain: false },
    pastel: { label: 'Pastel', css: 'brightness(1.08) contrast(0.9) saturate(1.22)', grain: false },
    cinematic: { label: 'Cinematic', css: 'brightness(0.95) contrast(1.18) saturate(0.92)', grain: false },
    grainyFilm: { label: 'Grainy Film', css: 'sepia(0.22) contrast(1.08) saturate(0.88)', grain: true },
    cleanBright: { label: 'Clean Bright', css: 'brightness(1.16) contrast(1.04) saturate(1.04)', grain: false }
  };

  const MAGAZINE_THEMES = [
    {
      id:'vogue', name:'VOGUE Fashion', target:'fashion', recommendedFilter:'cinematic',
      colors:{ bg:'#0D0D10', text:'#FFFFFF', secondary:'#1B1B22', accent:'#DC2626', accent2:'#F87171' },
      defaultText:{ magazineName:'VOGUE', headline:'Crazy Cool Summer Style', subheadline:'Wild parties to celebrate in style. See your snaps here.', name:'Magazine', date:'BE THE BEST!', teaser1:'Guests looking absolutely stunning!', teaser2:'Picture Perfect!', teaser3:'Memories to last a lifetime' },
      decor:'vogue'
    },
    {
      id:'bride', name:'BRIDE TO BE', target:'wedding', recommendedFilter:'softWarm',
      colors:{ bg:'#F6EFE6', text:'#3F352B', secondary:'#FFFBF5', accent:'#B89B72', accent2:'#D6C2A5' },
      defaultText:{ magazineName:'BRIDE TO BE', headline:'Classic Cool!', subheadline:'All the best photos of the stunning guests captured here.', name:'Magazine', date:'BE THE BEST!', teaser1:'Beautiful moments & endless love', teaser2:'Picture Perfect!', teaser3:'Memories to Keep!' },
      decor:'bride'
    },
    {
      id:'time', name:'TIME Person of the Year', target:'icon', recommendedFilter:'bw',
      colors:{ bg:'#111111', text:'#FFFFFF', secondary:'#1F1F1F', accent:'#DC2626', accent2:'#FFFFFF' },
      defaultText:{ magazineName:'TIME', headline:'An unforgettable moment captured in monochrome.', subheadline:'The story behind today’s most iconic portrait.', name:'SPECIAL EDITION', date:'PERSON of the YEAR', teaser1:'Exclusive Cover Feature', teaser2:'The Iconic Portrait', teaser3:'Collector’s Print' },
      decor:'time'
    },
    {
      id:'newstyle', name:'NEWSTYLE Editorial', target:'editorial', recommendedFilter:'highContrast',
      colors:{ bg:'#0A101C', text:'#FFFFFF', secondary:'#162238', accent:'#38BDF8', accent2:'#0EA5E9' },
      defaultText:{ magazineName:'NEWSTYLE', headline:'What an Event!', subheadline:'Great memories made tonight — bold, stylish, unforgettable.', name:'MAGAZINE', date:'www.lux-photo.web.id', teaser1:'New Style, Great Photos!', teaser2:'Be Bold, Be Brave, Be You', teaser3:'Amazing Vibes Inside' },
      decor:'newstyle'
    },
    {
      id:'photobooth', name:'Photobooth Party', target:'party', recommendedFilter:'cleanBright',
      colors:{ bg:'#121216', text:'#FFFFFF', secondary:'#FFFFFF', accent:'#F97316', accent2:'#22C55E' },
      defaultText:{ magazineName:'Photobooth', headline:'Make memories for LIFE!', subheadline:'Wild parties to celebrate in style. Check out our best snaps!', name:'Magazine', date:'Now on the web', teaser1:'Amazing photos Everytime!', teaser2:'Guests loving the booth!', teaser3:'Something special for any event!' },
      decor:'photobooth'
    },
    {
      id:'bohemian', name:'Bohemian Dream', target:'boho', recommendedFilter:'softWarm',
      colors:{ bg:'#1E1916', text:'#F5E6D3', secondary:'#2D241E', accent:'#D4AF37', accent2:'#E8B4BC' },
      defaultText:{ magazineName:'Bohemian Dream', headline:'Dance like nobody’s watching!', subheadline:'The best things happen here — another great celebration.', name:'Magazine', date:'WILD SOUL EDITION', teaser1:'Wild soul, wild parties!', teaser2:'Great People, Great Times', teaser3:'Golden Hour Memories' },
      decor:'bohemian'
    },
    {
      id:'natgeo', name:'NATIONAL Travel', target:'travel', recommendedFilter:'cinematic',
      colors:{ bg:'#0C0F14', text:'#FFFFFF', secondary:'#1C2430', accent:'#FACC15', accent2:'#FEF08A' },
      defaultText:{ magazineName:'NATIONAL TRAVEL', headline:'DISCOVERING THE BEST DAY EVER', subheadline:'A visual journey through laughter, places, and unforgettable company.', name:'EXPLORER ISSUE', date:'DESTINATION 2026', teaser1:'HIDDEN GEMS INSIDE', teaser2:'FIELD NOTES & SNAPSHOTS', teaser3:'OFFICIAL EXPEDITION' },
      decor:'natgeo'
    },
    {
      id:'rolling', name:'ROLLING Beat', target:'music', recommendedFilter:'grainyFilm',
      colors:{ bg:'#140B0E', text:'#FFFFFF', secondary:'#271218', accent:'#E11D48', accent2:'#FACC15' },
      defaultText:{ magazineName:'ROLLING BEAT', headline:'THE SOUNDTRACK OF TONIGHT', subheadline:'Loud laughs, backstage energy, and pure rockstar charisma.', name:'SPECIAL ISSUE', date:'MUSIC & CULTURE', teaser1:'BACKSTAGE EXCLUSIVE', teaser2:'MAIN STAGE ENERGY', teaser3:'TOP 10 ICONIC POSES' },
      decor:'rolling'
    },
    {
      id:'forbes', name:'FORBES Icon', target:'business', recommendedFilter:'highContrast',
      colors:{ bg:'#0B132B', text:'#FFFFFF', secondary:'#1C2541', accent:'#D4AF37', accent2:'#93C5FD' },
      defaultText:{ magazineName:'FORBES', headline:'THE NEW GENERATION OF ICONS', subheadline:'Inside the style, confidence, and unstoppable energy of today’s cover star.', name:'30 UNDER 30', date:'EXECUTIVE EDITION', teaser1:'POWER LIST 2026', teaser2:'STYLE & LEADERSHIP', teaser3:'EXCLUSIVE PROFILE' },
      decor:'forbes'
    },
    {
      id:'harajuku', name:'TOKYO POP Zine', target:'pop', recommendedFilter:'pastel',
      colors:{ bg:'#FFF0F7', text:'#1E1B4B', secondary:'#FCE7F3', accent:'#EC4899', accent2:'#38BDF8' },
      defaultText:{ magazineName:'TOKYO POP', headline:'CUTEST LOOK OF THE SEASON!', subheadline:'Street style, pastel vibes, and main character energy all day.', name:'VOL. 26', date:'STREET FASHION ZINE', teaser1:'★ BEST OUTFIT CHECK', teaser2:'KAWAIICORE TREND', teaser3:'LIMITED PRINT!' },
      decor:'harajuku'
    }
  ];

  const NEWSPAPER_THEMES = [
    {
      id:'friendship', name:'Friendship News', target:'friends', recommendedFilter:'vintage',
      colors:{ bg:'#F6E8C9', text:'#111111', secondary:'#4A3328', accent:'#B9382F', line:'#111111' },
      defaultText:{ newspaperName:'THE BESTIE TIMES', headline:'local besties caught making memories again', subheadline:'sources say the vibes were immaculate', caption:'exclusive photo from today’s iconic moment', date:'JUNE 2026', reporter:'staff reporter', article:'witnesses reported laughter, chaos, and unforgettable friendship energy.', side1:'exclusive vibes update', side2:'bestie behavior confirmed' },
      decor:'friendship'
    },
    {
      id:'love', name:'Love Announcement', target:'couple', recommendedFilter:'softWarm',
      colors:{ bg:'#FFF7ED', text:'#3F2A1D', secondary:'#7F4F4F', accent:'#B76E79', line:'#6B3F33' },
      defaultText:{ newspaperName:'THE LOVE DAILY', headline:'couple of the year spotted together', subheadline:'a front page story written in sweet little moments', caption:'a lovely scene captured for the record', date:'ROMANCE EDITION', reporter:'love desk', article:'today’s edition celebrates a story filled with warmth, laughter, and affection.', side1:'heartwarming report', side2:'sweet moment archived' },
      decor:'love'
    },
    {
      id:'family', name:'Family Headline', target:'family', recommendedFilter:'softWarm',
      colors:{ bg:'#F8EBDD', text:'#4B2E1F', secondary:'#7A4A2E', accent:'#D97706', line:'#6F4223' },
      defaultText:{ newspaperName:'FAMILY GAZETTE', headline:'today’s top story: togetherness', subheadline:'a family moment worth remembering', caption:'captured with love and warm smiles', date:'SPECIAL FAMILY ISSUE', reporter:'family desk', article:'this special issue highlights the joy of being together and making simple moments feel meaningful.', side1:'home edition', side2:'togetherness wins' },
      decor:'family'
    },
    {
      id:'breaking', name:'Breaking News Funny', target:'fun', recommendedFilter:'highContrast',
      colors:{ bg:'#FFFFFF', text:'#000000', secondary:'#333333', accent:'#DC2626', line:'#111111' },
      defaultText:{ newspaperName:'BREAKING NEWS', headline:'main character energy reported in this area', subheadline:'experts confirm the moment was too iconic to ignore', caption:'rare evidence of peak photobooth behavior', date:'LIVE REPORT', reporter:'chaos correspondent', article:'the public remains amazed after witnessing an unforgettable display of confidence, chaos, and charm.', side1:'exclusive report', side2:'public reacts loudly' },
      decor:'breaking'
    },
    {
      id:'vintage', name:'Vintage Journal', target:'aesthetic', recommendedFilter:'grainyFilm',
      colors:{ bg:'#EBD8B7', text:'#2D2118', secondary:'#5A4635', accent:'#7C4A24', line:'#3C2A1B' },
      defaultText:{ newspaperName:'THE VINTAGE POST', headline:'a timeless moment captured today', subheadline:'preserved beautifully in the archives of memory', caption:'archival photo of a day worth keeping', date:'ARCHIVE EDITION', reporter:'archive notes', article:'this edition records a quiet yet meaningful moment, wrapped in nostalgia and timeless charm.', side1:'from the archives', side2:'old soul special' },
      decor:'vintage'
    },
    {
      id:'campus', name:'School / Campus Edition', target:'school', recommendedFilter:'cleanBright',
      colors:{ bg:'#F8FAFC', text:'#0F172A', secondary:'#334155', accent:'#EAB308', line:'#1D3557' },
      defaultText:{ newspaperName:'CAMPUS CHRONICLE', headline:'unforgettable day with unforgettable people', subheadline:'students spotted making another memory for the books', caption:'campus edition photo of the day', date:'CAMPUS EDITION', reporter:'student desk', article:'today’s story captures friendship, growth, and moments that deserve a permanent spot in the yearbook.', side1:'yearbook worthy', side2:'campus spotlight' },
      decor:'campus'
    },
    {
      id:'wedding', name:'Wedding News', target:'wedding', recommendedFilter:'softWarm',
      colors:{ bg:'#FFFDF5', text:'#161616', secondary:'#525252', accent:'#C9972A', line:'#B8A06A' },
      defaultText:{ newspaperName:'THE WEDDING TIMES', headline:'love story makes the front page', subheadline:'a beautiful chapter begins today', caption:'a cherished moment from the celebration', date:'WEDDING EDITION', reporter:'celebration desk', article:'this special wedding edition celebrates love, family, and the beginning of a meaningful journey together.', side1:'golden chapter', side2:'family celebrates' },
      decor:'wedding'
    },
    {
      id:'birthday', name:'Birthday Headline', target:'birthday', recommendedFilter:'pastel',
      colors:{ bg:'#FFF1F2', text:'#111827', secondary:'#4B5563', accent:'#EC4899', line:'#111827' },
      defaultText:{ newspaperName:'BIRTHDAY DAILY', headline:'star of the day celebrates another iconic year', subheadline:'fans report high levels of joy and cake energy', caption:'official birthday portrait of the day', date:'BIRTHDAY EDITION', reporter:'party reporter', article:'today’s issue is dedicated to celebration, wishes, laughter, and another year of becoming even more iconic.', side1:'cake energy rises', side2:'wishes pour in' },
      decor:'birthday'
    },
    {
      id:'travel', name:'Travel Newspaper', target:'travel', recommendedFilter:'cinematic',
      colors:{ bg:'#FFF7ED', text:'#123B3F', secondary:'#31565A', accent:'#0F766E', line:'#164E63' },
      defaultText:{ newspaperName:'TRAVEL TIMES', headline:'new memories discovered on today’s adventure', subheadline:'a special report from the happiest destination', caption:'travel documentation from the journey', date:'TRAVEL REPORT', reporter:'field notes', article:'today’s adventure brings a collection of small discoveries, good company, and memories worth printing.', side1:'postcard update', side2:'destination joy' },
      decor:'travel'
    },
    {
      id:'classic', name:'Classic Monochrome', target:'general', recommendedFilter:'bw',
      colors:{ bg:'#F3F4F6', text:'#0A0A0A', secondary:'#4B5563', accent:'#111111', line:'#111111' },
      defaultText:{ newspaperName:'DAILY RECORD', headline:'a moment worth remembering', subheadline:'today’s edition captures a simple but meaningful story', caption:'official photo documentation', date:'DAILY EDITION', reporter:'record desk', article:'this record preserves a memory from today, printed as a small keepsake for the future.', side1:'official record', side2:'timeless note' },
      decor:'classic'
    }
  ];

  function byId(list, id) { return list.find(x => x.id === id) || list[0]; }

  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.lineTo(x+w-r, y);
    ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    ctx.lineTo(x+w, y+h-r);
    ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    ctx.lineTo(x+r, y+h);
    ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    ctx.lineTo(x, y+r);
    ctx.quadraticCurveTo(x, y, x+r, y);
    ctx.closePath();
  }

  function drawCoverImage(ctx, img, x, y, w, h, zoom=1, offsetX=0, offsetY=0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.max(w / iw, h / ih) * zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, x + w/2 - dw/2 + offsetX, y + h/2 - dh/2 + offsetY, dw, dh);
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    const out = lines.slice(0, maxLines);
    if (lines.length > maxLines && out.length) {
      let last = out[out.length - 1];
      while (last.length > 3 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      out[out.length - 1] = last + '…';
    }
    return out;
  }

  function fitFont(ctx, text, maxWidth, start, min, weight='900', family='Segoe UI, system-ui, sans-serif') {
    let size = start;
    while (size > min) {
      ctx.font = `${weight} ${size}px ${family}`;
      const lines = wrapLines(ctx, text, maxWidth, 3);
      if (lines.every(l => ctx.measureText(l).width <= maxWidth)) break;
      size -= 4;
    }
    ctx.font = `${weight} ${size}px ${family}`;
    return size;
  }

  function fitSingleLineFont(ctx, text, maxWidth, start, min, weight='900', family='Georgia, serif') {
    let size = start;
    while (size > min) {
      ctx.font = `${weight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 4;
    }
    ctx.font = `${weight} ${size}px ${family}`;
    return size;
  }

  function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines, align='left') {
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    const lines = wrapLines(ctx, text, maxWidth, maxLines);
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
    return y + lines.length * lineHeight;
  }

  function applyPhotoFilter(ctx, img, x, y, w, h, filterKey, zoom=1, offsetX=0, offsetY=0) {
    const f = FILTERS[filterKey] || FILTERS.original;
    ctx.save();
    ctx.filter = [f.css, (typeof Beautify !== 'undefined' && window.__currentCoverBeautify && window.__currentCoverBeautify !== 'off') ? Beautify.css(window.__currentCoverBeautify) : 'none'].filter(v => v && v !== 'none').join(' ') || 'none';
    drawCoverImage(ctx, img, x, y, w, h, zoom, offsetX, offsetY);
    const bp = (typeof Beautify !== 'undefined' && window.__currentCoverBeautify) ? Beautify.get(window.__currentCoverBeautify) : { smooth: 0 };
    if (bp.smooth > 0) {
      ctx.globalAlpha = Math.min(0.30, 0.10 + bp.smooth * 0.045);
      ctx.filter = [f.css, bp.css, `blur(${bp.smooth}px)`].filter(v => v && v !== 'none').join(' ') || 'none';
      drawCoverImage(ctx, img, x, y, w, h, zoom, offsetX, offsetY);
      ctx.globalAlpha = 1;
    }
    ctx.filter = 'none';
    if (f.grain) drawGrain(ctx, x, y, w, h, .13);
    ctx.restore();
  }

  function drawGrain(ctx, x, y, w, h, alpha=.1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i=0; i<2200; i++) {
      const v = Math.random() * 255 | 0;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x + Math.random()*w, y + Math.random()*h, 1.2, 1.2);
    }
    ctx.restore();
  }

  function drawBarcode(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    let cur = x;
    const pattern = [3,1,1,2,4,1,2,2,1,3,1,1,5,2,1,4,2,1,3];
    pattern.forEach((bw, i) => {
      const ww = bw * w / 44;
      if (i % 2 === 0) ctx.fillRect(cur, y, ww, h);
      cur += ww;
    });
    ctx.restore();
  }

  function drawBarcodeBox(ctx, x, y, w, h, bg = '#FFFFFF', fg = '#111111') {
    ctx.save();
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    drawBarcode(ctx, x + 12, y + 10, w - 24, h - 26, fg);
    ctx.fillStyle = fg;
    ctx.font = '700 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('0 74820 88261 4', x + w / 2, y + h - 4);
    ctx.restore();
  }

  function drawFlowerCluster(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Leaves
    ctx.fillStyle = 'rgba(74, 124, 89, 0.85)';
    [[-36, 8, -0.5], [38, 10, 0.6], [-24, -20, -0.9], [28, -18, 0.8]].forEach(([lx, ly, rot]) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Main bloom
    const petals = ['#F9A8D4', '#FBCFE8', '#FDE68A', '#F472B6', '#FFF1F2'];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.fillStyle = petals[i % petals.length];
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 16, Math.sin(a) * 16, 14, 10, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    // Side mini blooms
    [[-32, 16, '#E879F9'], [34, -8, '#FDA4AF']].forEach(([bx, by, col]) => {
      ctx.fillStyle = col;
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(a) * 8, by + Math.sin(a) * 8, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawFairyLights(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 180, 0.38)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.quadraticCurveTo(W * 0.25, 118, W * 0.5, 62);
    ctx.quadraticCurveTo(W * 0.75, 118, W, 42);
    ctx.stroke();
    const bulbs = [
      [90, 68], [210, 86], [330, 88], [460, 76], [590, 64],
      [720, 78], [850, 88], [980, 82], [1100, 60]
    ];
    bulbs.forEach(([bx, by]) => {
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, 34);
      g.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
      g.addColorStop(0.35, 'rgba(253, 211, 106, 0.55)');
      g.addColorStop(1, 'rgba(253, 211, 106, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawDancingSilhouette(ctx, x, y, w, h, variant = 0) {
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.fillStyle = '#0D0B12';
    // Head
    const headX = variant % 2 === 0 ? -4 : 4;
    ctx.beginPath();
    ctx.arc(headX, -h * 0.72, w * 0.13, 0, Math.PI * 2);
    ctx.fill();
    // Torso + hips
    ctx.beginPath();
    ctx.moveTo(headX - w * 0.14, -h * 0.58);
    ctx.lineTo(headX + w * 0.15, -h * 0.58);
    ctx.lineTo(w * 0.18, -h * 0.28);
    ctx.lineTo(-w * 0.18, -h * 0.28);
    ctx.closePath();
    ctx.fill();
    // Legs
    ctx.lineWidth = w * 0.12;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0D0B12';
    ctx.beginPath();
    ctx.moveTo(-w * 0.08, -h * 0.30);
    ctx.lineTo(variant % 2 === 0 ? -w * 0.22 : -w * 0.14, 4);
    ctx.moveTo(w * 0.08, -h * 0.30);
    ctx.lineTo(variant % 2 === 0 ? w * 0.16 : w * 0.24, 4);
    ctx.stroke();
    // Raised dancing arms
    ctx.lineWidth = w * 0.095;
    ctx.beginPath();
    ctx.moveTo(headX - w * 0.12, -h * 0.54);
    ctx.quadraticCurveTo(-w * 0.34, -h * 0.68, variant === 1 ? -w * 0.28 : -w * 0.36, -h * (variant === 2 ? 0.88 : 0.84));
    ctx.moveTo(headX + w * 0.12, -h * 0.54);
    ctx.quadraticCurveTo(w * 0.34, -h * 0.68, variant === 0 ? w * 0.36 : w * 0.26, -h * (variant === 1 ? 0.90 : 0.76));
    ctx.stroke();
    ctx.restore();
  }

  function drawMagazine(state, photoImg) {
    const ctx = state.ctx;
    const theme = byId(MAGAZINE_THEMES, state.selectedTheme);
    const c = theme.colors;
    const t = state.text || {};
    const d = theme.decor;
    const magTitle = String(t.magazineName || '').trim();
    const headline = String(t.headline || '').trim();
    const subheadline = String(t.subheadline || '').trim();
    const nameTxt = String(t.name || '').trim();
    const dateTxt = String(t.date || '').trim();
    const t1 = String(t.teaser1 || '').trim();
    const t2 = String(t.teaser2 || '').trim();
    const t3 = String(t.teaser3 || '').trim();

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);

    // Determine photo bounding area per concept (full-bleed for vogue, bride, newstyle, bohemian, rolling, forbes, harajuku)
    let px = 0, py = 0, pw = W, ph = H;
    if (d === 'time') { px = 52; py = 52; pw = W - 104; ph = H - 104; }
    else if (d === 'natgeo') { px = 66; py = 66; pw = W - 132; ph = H - 132; }
    else if (d === 'photobooth') { px = 0; py = 232; pw = W; ph = H - 232; }

    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    if (photoImg) {
      applyPhotoFilter(ctx, photoImg, px, py, pw, ph, state.filter, state.zoom, state.photoX, state.photoY);
    } else {
      drawPlaceholder(ctx, px, py, pw, ph, c, state.lang === 'id' ? 'ambil foto untuk cover majalah' : 'take a photo to complete your cover');
    }
    ctx.restore();

    // ── 1. VOGUE CLASSIC FASHION (Matches Top-Left Reference) ──
    if (d === 'vogue') {
      // Subtle top vignette only behind masthead so photo stays crisp
      const topG = ctx.createLinearGradient(0, 0, 0, 310);
      topG.addColorStop(0, 'rgba(0,0,0,0.48)');
      topG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, W, 310);

      // Edge-to-edge crimson Didone serif VOGUE
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#E52323';
      const vSize = fitSingleLineFont(ctx, magTitle.toUpperCase(), 1100, 290, 110, '700', '"Playfair Display", Georgia, "Times New Roman", serif');
      ctx.fillText(magTitle.toUpperCase(), W / 2, 26);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'right';
      ctx.font = '700 34px "Playfair Display", Georgia, serif';
      ctx.fillStyle = '#E52323';
      ctx.fillText(nameTxt || 'Magazine', W - 64, 24 + vSize * 0.92);
      ctx.restore();

      // Narrow left & right editorial columns framing the center subjects
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 10;

      // Left top block
      ctx.fillStyle = '#E52323';
      ctx.font = '800 54px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, dateTxt, 48, 390, 280, 56, 2, 'left');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 28px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t1, 48, 514, 270, 34, 4, 'left');

      // Left middle big stacked red headline
      ctx.fillStyle = '#E52323';
      ctx.font = '800 66px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, headline, 48, 820, 310, 68, 4, 'left');

      // Left lower white blurb
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 26px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, 48, 1280, 310, 34, 4, 'left');

      // Right side blocks
      ctx.fillStyle = '#E52323';
      ctx.font = '800 50px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, t2, W - 48, 820, 290, 54, 2, 'right');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 27px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t3, W - 48, 945, 280, 34, 3, 'right');
      ctx.restore();

      drawBarcodeBox(ctx, 48, H - 152, 214, 106, '#FFFFFF', '#111111');
      return;
    }

    // ── 2. BRIDE TO BE WEDDING (Matches Top-Middle Reference) ──
    if (d === 'bride') {
      // Very light airy top glow behind gold masthead
      const topG = ctx.createLinearGradient(0, 0, 0, 280);
      topG.addColorStop(0, 'rgba(255,252,246,0.55)');
      topG.addColorStop(1, 'rgba(255,252,246,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, W, 280);

      // Edge-to-edge tall condensed champagne-gold BRIDE TO BE
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(255,255,255,0.7)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#9E825B';
      const bSize = fitSingleLineFont(ctx, magTitle.toUpperCase(), 1100, 250, 96, '700', '"Bebas Neue", Oswald, Impact, sans-serif');
      ctx.fillText(magTitle.toUpperCase(), W / 2, 34);
      ctx.textAlign = 'right';
      ctx.font = '700 32px Montserrat, "Segoe UI", sans-serif';
      ctx.fillStyle = '#8C6D46';
      ctx.fillText(nameTxt || 'Magazine', W - 56, 30 + bSize * 0.88);
      ctx.restore();

      // Narrow left & right airy wedding callouts
      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,0.92)';
      ctx.shadowBlur = 10;

      ctx.fillStyle = '#9E825B';
      ctx.font = '800 54px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, dateTxt, 48, 520, 285, 56, 2, 'left');
      ctx.fillStyle = '#3B3026';
      ctx.font = '700 25px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t1, 48, 646, 275, 32, 4, 'left');

      ctx.fillStyle = '#9E825B';
      ctx.font = '800 60px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, headline, 48, 990, 300, 62, 3, 'left');
      ctx.fillStyle = '#3B3026';
      ctx.font = '700 25px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, 48, 1230, 300, 32, 4, 'left');

      ctx.fillStyle = '#3B3026';
      ctx.font = '800 44px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, t2, W - 48, 860, 285, 48, 2, 'right');
      ctx.fillStyle = '#9E825B';
      ctx.font = '800 46px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, t3, W - 48, 1140, 290, 50, 3, 'right');
      ctx.restore();

      drawBarcodeBox(ctx, 48, H - 150, 214, 106, '#FFFFFF', '#2D241E');
      return;
    }

    // ── 3. TIME PERSON OF THE YEAR (Matches Top-Right Reference) ──
    if (d === 'time') {
      const topG = ctx.createLinearGradient(0, 52, 0, 460);
      topG.addColorStop(0, 'rgba(0,0,0,0.72)');
      topG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(52, 52, W - 104, 408);

      // Iconic thick red border + crisp white inner pinstripe
      ctx.save();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 52;
      ctx.strokeRect(26, 26, W - 52, H - 52);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.strokeRect(54, 54, W - 108, H - 108);

      // Centered "PERSON of the YEAR" eyebrow with italic "of the"
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 10;
      const eyebrow = dateTxt || 'PERSON of the YEAR';
      if (/person\s+of\s+the\s+year/i.test(eyebrow)) {
        ctx.font = '700 56px "Playfair Display", Georgia, serif';
        const w1 = ctx.measureText('PERSON ').width;
        ctx.font = 'italic 600 46px "Playfair Display", Georgia, serif';
        const w2 = ctx.measureText('of the ').width;
        ctx.font = '700 56px "Playfair Display", Georgia, serif';
        const w3 = ctx.measureText('YEAR').width;
        let curX = (W - (w1 + w2 + w3)) / 2;
        ctx.textAlign = 'left';
        ctx.fillText('PERSON ', curX, 74); curX += w1;
        ctx.font = 'italic 600 46px "Playfair Display", Georgia, serif';
        ctx.fillText('of the ', curX, 82); curX += w2;
        ctx.font = '700 56px "Playfair Display", Georgia, serif';
        ctx.fillText('YEAR', curX, 74);
      } else {
        ctx.textAlign = 'center';
        fitSingleLineFont(ctx, eyebrow, 960, 56, 32, '700', '"Playfair Display", Georgia, serif');
        ctx.fillText(eyebrow, W / 2, 74);
      }

      // Massive edge-to-edge classic red serif TIME
      ctx.textAlign = 'center';
      ctx.fillStyle = '#DC2626';
      fitSingleLineFont(ctx, magTitle.toUpperCase(), 1000, 310, 120, '700', '"Playfair Display", Georgia, "Times New Roman", serif');
      ctx.fillText(magTitle.toUpperCase(), W / 2, 134);

      // Clean white quote bottom-left (uncluttered portrait like reference!)
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 34px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, `"${headline}"`, 86, H - 300, 660, 44, 4, 'left');
      ctx.restore();

      drawBarcodeBox(ctx, W - 294, H - 190, 206, 102, '#FFFFFF', '#111111');
      return;
    }

    // ── 4. NEWSTYLE EDITORIAL (Matches Bottom-Left Reference) ──
    if (d === 'newstyle') {
      // Full-bleed photo with subtle dark top gradient for crisp white NEWSTYLE
      const topG = ctx.createLinearGradient(0, 0, 0, 320);
      topG.addColorStop(0, 'rgba(5,10,18,0.82)');
      topG.addColorStop(1, 'rgba(5,10,18,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, W, 320);

      // Massive bold condensed white NEWSTYLE edge-to-edge
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#FFFFFF';
      const nsSize = fitSingleLineFont(ctx, magTitle.toUpperCase(), 1100, 250, 100, '700', '"Bebas Neue", Oswald, Impact, sans-serif');
      ctx.fillText(magTitle.toUpperCase(), W / 2, 22);

      // Cyan URL / edition line directly beneath masthead + small MAGAZINE right
      const barY = 22 + nsSize * 0.88;
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 28px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(dateTxt || 'www.lux-photo.web.id', 52, barY);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 26px Montserrat, "Segoe UI", sans-serif';
      ctx.fillText((nameTxt || 'MAGAZINE').toUpperCase(), W - 52, barY);
      ctx.restore();

      // Expressive brush-script callouts on left & right edges (like reference!)
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.92)';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 6;

      // Left script column
      ctx.font = '700 62px "Dancing Script", Georgia, cursive';
      ctx.fillStyle = '#FFFFFF';
      drawWrapped(ctx, t1, 46, 540, 310, 62, 3, 'left');
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 54px "Dancing Script", Georgia, cursive';
      drawWrapped(ctx, t2, 46, 940, 310, 56, 3, 'left');

      // Right script column
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 56px "Dancing Script", Georgia, cursive';
      drawWrapped(ctx, t3, W - 46, 760, 320, 58, 3, 'right');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 60px "Dancing Script", Georgia, cursive';
      drawWrapped(ctx, headline, W - 46, 1020, 340, 62, 2, 'right');
      ctx.fillStyle = '#E11D48';
      ctx.font = '800 28px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, W - 46, 1200, 320, 34, 3, 'right');
      ctx.restore();

      drawBarcodeBox(ctx, 48, H - 152, 214, 106, '#FFFFFF', '#070A10');
      return;
    }

    // ── 5. PHOTOBOOTH PARTY MAGAZINE (Matches Bottom-Middle Reference) ──
    if (d === 'photobooth') {
      // Crisp white top header band (~13% height)
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, 236);

      // Vibrant orange script Photobooth masthead
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#EA580C';
      fitSingleLineFont(ctx, magTitle, 1040, 178, 86, '700', '"Dancing Script", Georgia, cursive');
      ctx.fillText(magTitle, W / 2, 10);

      // Signature bright green underline rule + left/right sub-labels
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(54, 182, W - 108, 7);
      ctx.fillStyle = '#EA580C';
      ctx.font = '700 30px "Dancing Script", Georgia, cursive';
      ctx.textAlign = 'left';
      ctx.fillText(dateTxt || 'Now on the web', 58, 196);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#DC2626';
      ctx.font = 'italic 800 30px "Playfair Display", Georgia, serif';
      ctx.fillText(nameTxt || 'Magazine', W - 58, 194);
      ctx.restore();

      // Side party callouts (narrow left & right columns so subjects stay clear)
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.88)';
      ctx.shadowBlur = 12;

      ctx.fillStyle = '#FB923C';
      ctx.font = '900 44px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t1, 46, 272, 340, 48, 2, 'left');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 25px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t2, 46, 376, 300, 32, 3, 'left');

      ctx.fillStyle = '#FB923C';
      ctx.font = '900 54px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, headline, 46, 860, 310, 58, 4, 'left');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 25px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, 46, 1170, 310, 32, 4, 'left');

      ctx.fillStyle = '#FB923C';
      ctx.font = '900 44px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t3, W - 46, 880, 300, 48, 4, 'right');
      ctx.restore();

      // Bottom 5 vibrant neon gradient tiles with real dancing silhouettes!
      ctx.save();
      const tileH = 220;
      const tileY = H - tileH - 18;
      const tileW = 104;
      const tileColors = [
        ['#FDE047', '#F97316'],
        ['#FB923C', '#EC4899'],
        ['#EC4899', '#A855F7'],
        ['#A855F7', '#3B82F6'],
        ['#38BDF8', '#22C55E']
      ];
      const stripStartX = W - 36 - tileColors.length * (tileW + 8);
      tileColors.forEach(([c1, c2], i) => {
        const tx = stripStartX + i * (tileW + 8);
        const tg = ctx.createLinearGradient(tx, tileY, tx, tileY + tileH);
        tg.addColorStop(0, c1);
        tg.addColorStop(1, c2);
        ctx.fillStyle = tg;
        ctx.fillRect(tx, tileY, tileW, tileH);
        drawDancingSilhouette(ctx, tx, tileY, tileW, tileH, i % 3);
      });

      // Bottom-left white barcode + red "Wow - Great photos!" promo box
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, H - 156, stripStartX - 18, 156);
      drawBarcodeBox(ctx, 20, H - 140, 190, 108, '#FFFFFF', '#111111');
      const boxX = 224;
      const boxW = Math.max(180, stripStartX - 256);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(boxX, H - 140, boxW, 38);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 20px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Wow - Great photos!', boxX + boxW / 2, H - 121);
      ctx.fillStyle = '#111111';
      ctx.font = '800 21px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, 'Check out our snaps & share!', boxX, H - 90, boxW, 25, 2, 'left');
      ctx.restore();
      return;
    }

    // ── 6. BOHEMIAN DREAM (Matches Bottom-Right Reference) ──
    if (d === 'bohemian') {
      const topG = ctx.createLinearGradient(0, 0, 0, 340);
      topG.addColorStop(0, 'rgba(18,14,11,0.72)');
      topG.addColorStop(1, 'rgba(18,14,11,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, W, 340);

      drawFairyLights(ctx);

      // Delicate gold script Bohemian Dream edge-to-edge + floral bouquet center
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#E8C68E';
      const bhSize = fitSingleLineFont(ctx, magTitle, 1100, 174, 80, '700', '"Dancing Script", Georgia, cursive');
      ctx.fillText(magTitle, W / 2, 62);
      ctx.textAlign = 'right';
      ctx.font = 'italic 700 34px "Playfair Display", Georgia, serif';
      ctx.fillStyle = '#F5E6D3';
      ctx.fillText(nameTxt || 'Magazine', W - 56, 62 + bhSize * 0.90);
      ctx.restore();

      drawFlowerCluster(ctx, W / 2, 62 + bhSize * 1.02, 1.55);

      // Delicate narrow left & right gold script callouts
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.88)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#E8C68E';
      ctx.font = '700 54px "Dancing Script", Georgia, cursive';
      drawWrapped(ctx, t1, 48, 470, 310, 56, 2, 'left');
      ctx.fillStyle = '#F5E6D3';
      ctx.font = '600 26px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, t2, 48, 594, 290, 34, 3, 'left');

      ctx.fillStyle = '#E8C68E';
      ctx.font = '700 58px "Dancing Script", Georgia, cursive';
      drawWrapped(ctx, headline, 48, 940, 320, 60, 3, 'left');

      ctx.fillStyle = '#E8C68E';
      ctx.font = '700 44px "Dancing Script", Georgia, cursive';
      drawWrapped(ctx, t3, W - 48, 1040, 300, 48, 2, 'right');
      ctx.fillStyle = '#F5E6D3';
      ctx.font = 'italic 600 28px "Playfair Display", Georgia, serif';
      drawWrapped(ctx, subheadline, W - 48, 1165, 310, 36, 4, 'right');
      ctx.restore();

      // Rich floral tapestry bottom strip + lush corner flowers
      ctx.save();
      const bGrad = ctx.createLinearGradient(0, H - 92, W, H);
      bGrad.addColorStop(0, '#9D4EDD');
      bGrad.addColorStop(0.28, '#E07A5F');
      bGrad.addColorStop(0.55, '#D4AF37');
      bGrad.addColorStop(0.8, '#F472B6');
      bGrad.addColorStop(1, '#81B29A');
      ctx.fillStyle = bGrad;
      ctx.fillRect(0, H - 84, W, 84);
      ctx.fillStyle = 'rgba(255,248,236,0.35)';
      ctx.fillRect(0, H - 88, W, 5);
      ctx.restore();
      drawFlowerCluster(ctx, 130, H - 122, 2.25);
      drawFlowerCluster(ctx, 290, H - 64, 1.35);
      drawFlowerCluster(ctx, W - 110, H - 86, 1.55);
      return;
    }

    // ── 7. NATIONAL TRAVEL (YELLOW FRAME DOCUMENTARY) ──
    if (d === 'natgeo') {
      const topG = ctx.createLinearGradient(0, 66, 0, 360);
      topG.addColorStop(0, 'rgba(0,0,0,0.68)');
      topG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(66, 66, W - 132, 294);

      const botG = ctx.createLinearGradient(0, 1220, 0, H - 66);
      botG.addColorStop(0, 'rgba(0,0,0,0)');
      botG.addColorStop(1, 'rgba(0,0,0,0.84)');
      ctx.fillStyle = botG;
      ctx.fillRect(66, 1220, W - 132, H - 66 - 1220);

      // Iconic thick golden-yellow documentary border
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 66;
      ctx.strokeRect(33, 33, W - 66, H - 66);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFFFFF';
      fitSingleLineFont(ctx, magTitle.toUpperCase(), 980, 126, 56, '900', 'Montserrat, "Segoe UI", sans-serif');
      ctx.fillText(magTitle.toUpperCase(), W / 2, 98);

      ctx.fillStyle = '#FACC15';
      ctx.font = '800 26px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(dateTxt.toUpperCase(), 104, 238);
      ctx.textAlign = 'right';
      ctx.fillText(nameTxt.toUpperCase(), W - 104, 238);

      ctx.fillStyle = '#FACC15';
      ctx.fillRect(102, 1280, 12, 210);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, headline.toUpperCase(), 920, 74, 42, '900', 'Montserrat, "Segoe UI", sans-serif');
      drawWrapped(ctx, headline.toUpperCase(), 134, 1278, 920, 78, 2, 'left');
      ctx.fillStyle = '#E5E7EB';
      ctx.font = '600 30px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, 134, 1446, 680, 38, 2, 'left');

      ctx.fillStyle = '#FACC15';
      ctx.font = '800 24px Montserrat, "Segoe UI", sans-serif';
      ctx.fillText(`▪ ${t1.toUpperCase()}`, 104, 1560);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`▪ ${t2.toUpperCase()}`, 104, 1600);
      ctx.restore();

      drawBarcodeBox(ctx, W - 308, H - 208, 206, 102, '#FFFFFF', '#111111');
      return;
    }

    // ── 8. ROLLING BEAT (MUSIC & ROCK CULTURE) ──
    if (d === 'rolling') {
      const topG = ctx.createLinearGradient(0, 0, 0, 360);
      topG.addColorStop(0, 'rgba(18,8,12,0.78)');
      topG.addColorStop(1, 'rgba(18,8,12,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, W, 360);

      const botG = ctx.createLinearGradient(0, 1200, 0, H);
      botG.addColorStop(0, 'rgba(18,8,12,0)');
      botG.addColorStop(1, 'rgba(18,8,12,0.88)');
      ctx.fillStyle = botG;
      ctx.fillRect(0, 1200, W, H - 1200);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const rSize = fitSingleLineFont(ctx, magTitle.toUpperCase(), 1080, 196, 80, '900', '"Playfair Display", Georgia, serif');
      ctx.font = `900 ${rSize}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = '#FACC15';
      ctx.fillText(magTitle.toUpperCase(), W / 2 + 8, 56);
      ctx.fillStyle = '#E11D48';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.strokeText(magTitle.toUpperCase(), W / 2, 48);
      ctx.fillText(magTitle.toUpperCase(), W / 2, 48);

      ctx.save();
      ctx.translate(W - 146, 335);
      ctx.rotate(0.14);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = '#111111';
      ctx.font = '900 24px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawWrapped(ctx, (nameTxt || 'SPECIAL ISSUE').toUpperCase(), 0, -24, 146, 28, 2, 'center');
      ctx.restore();

      const drawTape = (txt, x, y, bg, fg, rot) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.font = '900 32px "Bebas Neue", Oswald, Impact, sans-serif';
        const tw = Math.min(380, ctx.measureText(txt).width + 36);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, tw, 50);
        ctx.fillStyle = fg;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, 16, 26);
        ctx.restore();
      };
      drawTape(t1.toUpperCase(), 48, 420, '#E11D48', '#FFFFFF', -0.04);
      drawTape(t2.toUpperCase(), 48, 498, '#FACC15', '#111111', 0.03);
      drawTape(t3.toUpperCase(), 48, 576, '#FFFFFF', '#111111', -0.02);

      ctx.fillStyle = '#FACC15';
      ctx.font = '900 26px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(dateTxt.toUpperCase(), 58, 1260);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, headline.toUpperCase(), 800, 96, 48, '900', '"Bebas Neue", Oswald, Impact, sans-serif');
      drawWrapped(ctx, headline.toUpperCase(), 56, 1300, 820, 94, 3, 'left');
      ctx.fillStyle = '#E5E7EB';
      ctx.font = '700 30px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, 58, 1595, 780, 38, 2, 'left');
      ctx.restore();

      drawBarcodeBox(ctx, W - 270, H - 164, 214, 106, '#FFFFFF', '#111111');
      return;
    }

    // ── 9. FORBES ICON (EXECUTIVE / POWER PORTRAIT) ──
    if (d === 'forbes') {
      const topG = ctx.createLinearGradient(0, 0, 0, 350);
      topG.addColorStop(0, 'rgba(11,19,43,0.82)');
      topG.addColorStop(1, 'rgba(11,19,43,0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, W, 350);

      const botG = ctx.createLinearGradient(0, 1150, 0, H);
      botG.addColorStop(0, 'rgba(11,19,43,0)');
      botG.addColorStop(1, 'rgba(11,19,43,0.90)');
      ctx.fillStyle = botG;
      ctx.fillRect(0, 1150, W, H - 1150);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFFFFF';
      const fSize = fitSingleLineFont(ctx, magTitle, 1080, 260, 100, '700', '"Playfair Display", Georgia, serif');
      ctx.fillText(magTitle, W / 2, 28);

      const lineY = 28 + fSize * 0.94;
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(62, lineY, W - 124, 4);
      ctx.font = '800 24px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(dateTxt.toUpperCase(), 62, lineY + 14);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(t1.toUpperCase(), W - 62, lineY + 14);

      ctx.fillStyle = '#D4AF37';
      drawRoundRect(ctx, 62, 1140, 310, 56, 8);
      ctx.fill();
      ctx.fillStyle = '#0B132B';
      ctx.font = '900 28px Montserrat, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((nameTxt || '30 UNDER 30').toUpperCase(), 217, 1168);

      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, headline.toUpperCase(), 800, 82, 44, '700', '"Playfair Display", Georgia, serif');
      drawWrapped(ctx, headline.toUpperCase(), 62, 1222, 820, 86, 3, 'left');
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 30px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, subheadline, 62, 1500, 780, 38, 3, 'left');

      ctx.fillStyle = '#D4AF37';
      ctx.font = '800 26px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t2.toUpperCase(), W - 62, 520, 290, 34, 2, 'right');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 24px Montserrat, "Segoe UI", sans-serif';
      drawWrapped(ctx, t3, W - 62, 596, 290, 32, 2, 'right');
      ctx.restore();

      drawBarcodeBox(ctx, W - 274, H - 162, 210, 106, '#FFFFFF', '#0B132B');
      return;
    }

    // ── 10. TOKYO POP ZINE (Y2K / STREET FASHION) ──
    const topG = ctx.createLinearGradient(0, 0, 0, 320);
    topG.addColorStop(0, 'rgba(255,240,247,0.75)');
    topG.addColorStop(1, 'rgba(255,240,247,0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, W, 320);

    const botG = ctx.createLinearGradient(0, 1260, 0, H);
    botG.addColorStop(0, 'rgba(255,240,247,0)');
    botG.addColorStop(1, 'rgba(255,240,247,0.88)');
    ctx.fillStyle = botG;
    ctx.fillRect(0, 1260, W, H - 1260);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const pSize = fitSingleLineFont(ctx, magTitle.toUpperCase(), 1080, 210, 84, '900', 'Montserrat, "Segoe UI", sans-serif');
    ctx.font = `900 ${pSize}px Montserrat, "Segoe UI", sans-serif`;
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(magTitle.toUpperCase(), W / 2, 40);
    ctx.fillStyle = '#EC4899';
    ctx.fillText(magTitle.toUpperCase(), W / 2, 40);

    const drawStickerPill = (txt, x, y, bg, fg, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.font = '900 28px Montserrat, "Segoe UI", sans-serif';
      const pw2 = Math.min(390, ctx.measureText(txt).width + 42);
      ctx.fillStyle = bg;
      drawRoundRect(ctx, 0, 0, pw2, 54, 27);
      ctx.fill();
      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 20, 28);
      ctx.restore();
    };
    drawStickerPill(t1, 48, 330, '#FDE047', '#1E1B4B', -0.05);
    drawStickerPill(t2, 48, 412, '#38BDF8', '#FFFFFF', 0.04);
    drawStickerPill(t3, W - 320, 330, '#EC4899', '#FFFFFF', 0.06);

    ctx.fillStyle = '#1E1B4B';
    drawRoundRect(ctx, W - 90, 560, 56, 360, 28);
    ctx.fill();
    ctx.save();
    ctx.translate(W - 62, 740);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 24px Montserrat, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${dateTxt.toUpperCase()} · ${nameTxt.toUpperCase()}`, 0, 0);
    ctx.restore();

    ctx.fillStyle = '#1E1B4B';
    fitFont(ctx, headline.toUpperCase(), 800, 82, 44, '900', 'Montserrat, "Segoe UI", sans-serif');
    drawWrapped(ctx, headline.toUpperCase(), 54, 1280, 820, 86, 3, 'left');
    ctx.fillStyle = '#EC4899';
    ctx.font = '800 32px Montserrat, "Segoe UI", sans-serif';
    drawWrapped(ctx, subheadline, 56, 1560, 780, 40, 2, 'left');
    ctx.restore();

    ctx.save();
    ctx.translate(W - 278, H - 168);
    ctx.rotate(-0.04);
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 6;
    ctx.strokeRect(-4, -4, 218, 114);
    drawBarcodeBox(ctx, 0, 0, 210, 106, '#FFFFFF', '#1E1B4B');
    ctx.restore();
  }

  function drawPlaceholder(ctx, x, y, w, h, colors, text) {
    const grad = ctx.createLinearGradient(x,y,x+w,y+h);
    grad.addColorStop(0, colors.secondary || '#f8fafc');
    grad.addColorStop(1, colors.accent2 || '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(x,y,w,h);
    ctx.fillStyle = colors.text || '#1D3557';
    ctx.globalAlpha = .72;
    ctx.font = '900 64px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📷', x+w/2, y+h/2-42);
    ctx.font = '900 31px Segoe UI, sans-serif';
    ctx.fillText(text, x+w/2, y+h/2+44);
    ctx.globalAlpha = 1;
  }


  const SIDE_STORY_POOL = {
    id: {
      friendship: [
        'Warga sekitar melaporkan kadar ketawa meningkat 300% setelah sesi foto dimulai.',
        'Tim anti jaim kembali gagal menjaga image di depan kamera.',
        'Penelitian lokal menyebut candid lebih ampuh daripada pose serius.'
      ],
      love: [
        'Publik meminta pasangan ini berhenti terlalu gemes, namun permintaan ditolak.',
        'Pakar hubungan mendeteksi chemistry kuat sejak hitungan pertama.',
        'Saksi menyebut suasana mendadak manis tanpa aba-aba.'
      ],
      family: [
        'Rumah terasa lebih ramai setelah semua senyum berhasil diamankan.',
        'Sumber keluarga menyebut foto ini akan dikirim ke grup besar.',
        'Momen sederhana kembali terbukti paling berharga.'
      ],
      breaking: [
        'Warga panik melihat aura percaya diri muncul tanpa peringatan.',
        'Tim dokumentasi kewalahan karena pose terlalu iconic.',
        'Sumber terpercaya menyebut ini bukan sekadar foto biasa.'
      ],
      vintage: [
        'Arsip lama menerima tambahan kenangan yang sangat layak disimpan.',
        'Nuansa nostalgia mendadak memenuhi lokasi pemotretan.',
        'Kolektor momen menyebut foto ini punya nilai sentimental tinggi.'
      ],
      campus: [
        'Mahasiswa terpantau bahagia sebelum deadline kembali menyerang.',
        'Saksi menyebut outfit hari ini berada di atas rata-rata kelas.',
        'Yearbook committee dikabarkan langsung mengamankan halaman khusus.'
      ],
      wedding: [
        'Keluarga sepakat momen ini wajib masuk album utama.',
        'Garis emas dan senyum hangat mendominasi laporan hari ini.',
        'Tamu undangan menyebut vibes acara sangat layak dikenang.'
      ],
      birthday: [
        'Stok kue menurun drastis, kebahagiaan meningkat tajam.',
        'Wish list bocor: isinya bahagia terus dan foto bagus.',
        'Lilin ulang tahun dikabarkan sempat kewalahan.'
      ],
      travel: [
        'Peta lokal menandai lokasi ini sebagai titik kenangan baru.',
        'Postcard hari ini resmi naik level jadi front page.',
        'Tim jalan-jalan menyatakan perjalanan ini layak diulang.'
      ],
      classic: [
        'Catatan resmi menyebut momen ini sederhana tapi sulit dilupakan.',
        'Dokumentasi hari ini masuk arsip kenangan penting.',
        'Pembaca setuju: beberapa momen memang pantas dicetak.'
      ]
    },
    en: {
      friendship: [
        'Local sources report laughter levels rose by 300% after the camera started.',
        'The no-shame committee failed to stay serious in front of the lens.',
        'A local study claims candid shots beat serious poses every time.'
      ],
      love: [
        'The public asked this couple to stop being adorable. Request denied.',
        'Relationship experts detected strong chemistry before the countdown ended.',
        'Witnesses say the room suddenly became suspiciously sweet.'
      ],
      family: [
        'The room reportedly felt warmer after every smile was safely captured.',
        'Family sources confirm this photo is heading straight to the group chat.',
        'Simple moments have once again proven to be the most meaningful.'
      ],
      breaking: [
        'Residents were shocked as main character energy appeared without warning.',
        'The documentation team struggled to handle this level of iconic behavior.',
        'Trusted sources confirm this was not just another photo.'
      ],
      vintage: [
        'The archive received a new memory worthy of long-term preservation.',
        'A wave of nostalgia reportedly entered the scene during the session.',
        'Memory collectors described the photo as sentimentally valuable.'
      ],
      campus: [
        'Students were seen happy shortly before deadlines returned to attack.',
        'Witnesses claim today’s outfits were above classroom average.',
        'The yearbook committee reportedly reserved a special page immediately.'
      ],
      wedding: [
        'Families agreed this moment belongs in the main album.',
        'Gold accents and warm smiles dominated today’s report.',
        'Guests described the celebration vibes as highly memorable.'
      ],
      birthday: [
        'Cake supplies dropped sharply while happiness levels continued rising.',
        'A leaked wish list shows the top request: more joy and better photos.',
        'Birthday candles were reportedly overwhelmed by the excitement.'
      ],
      travel: [
        'Local maps marked this spot as a newly discovered memory point.',
        'Today’s postcard officially graduated into front-page material.',
        'The travel team confirms this adventure deserves a repeat.'
      ],
      classic: [
        'Official records describe this moment as simple but hard to forget.',
        'Today’s documentation has entered the archive of important memories.',
        'Readers agree some moments are simply worth printing.'
      ]
    }
  };

  function sideStory(theme, lang, idx) {
    const list = SIDE_STORY_POOL[lang]?.[theme.id] || SIDE_STORY_POOL.en[theme.id] || [];
    return list[idx % Math.max(1, list.length)] || '';
  }


  function footerTagline(theme, lang) {
    const map = {
      id: {
        friendship: 'NO RULES. JUST US. ♡',
        love: 'LOVE IS IN THE AIR ♡',
        family: 'LOVE • LAUGH • MEMORIES',
        breaking: 'CHAOS TERPANTAU, VIBES AMAN.',
        vintage: 'ARCHIVED WITH LOVE',
        campus: 'YEARBOOK ENERGY ONLY',
        wedding: 'A LOVE STORY IN PRINT',
        birthday: 'TODAY WE CELEBRATE YOU! ♡',
        travel: 'POSTCARD ENERGY ACTIVATED',
        classic: 'A MEMORY WORTH KEEPING'
      },
      en: {
        friendship: 'NO RULES. JUST US. ♡',
        love: 'LOVE IS IN THE AIR ♡',
        family: 'LOVE • LAUGH • MEMORIES',
        breaking: 'CHAOS DETECTED. VIBES APPROVED.',
        vintage: 'ARCHIVED WITH LOVE',
        campus: 'YEARBOOK ENERGY ONLY',
        wedding: 'A LOVE STORY IN PRINT',
        birthday: 'TODAY WE CELEBRATE YOU! ♡',
        travel: 'POSTCARD ENERGY ACTIVATED',
        classic: 'A MEMORY WORTH KEEPING'
      }
    };
    return map[lang]?.[theme.id] || map.en[theme.id] || 'A MEMORY WORTH KEEPING';
  }

  function sidebarHeadline(theme, lang) {
    const map = {
      id: {
        friendship: 'VIBES NAIK', love: 'TOO CUTE', family: 'RUMAH', breaking: 'WASPADA', vintage: 'ARSIP', campus: 'SPOTLIGHT', wedding: 'GOLDEN', birthday: 'ANOTHER YEAR', travel: 'POSTCARD', classic: 'OFFICIAL'
      },
      en: {
        friendship: 'VIBES UP', love: 'TOO CUTE', family: 'HOME', breaking: 'ALERT', vintage: 'ARCHIVE', campus: 'SPOTLIGHT', wedding: 'GOLDEN', birthday: 'ANOTHER YEAR', travel: 'POSTCARD', classic: 'OFFICIAL'
      }
    };
    return map[lang]?.[theme.id] || map.en[theme.id] || 'OFFICIAL';
  }
  function drawPhotoCell(ctx, img, x, y, w, h, state, c, label) {
    ctx.save();
    ctx.strokeStyle = c.line || c.text;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.rect(x + 7, y + 7, w - 14, h - 14);
    ctx.clip();
    if (img) applyPhotoFilter(ctx, img, x + 7, y + 7, w - 14, h - 14, state.filter, state.zoom, state.photoX, state.photoY);
    else drawPlaceholder(ctx, x + 7, y + 7, w - 14, h - 14, c, label || 'take photo');
    ctx.restore();
  }

  function drawNewspaper(state, photoImg) {
    const ctx = state.ctx;
    const theme = byId(NEWSPAPER_THEMES, state.selectedTheme);
    const c = theme.colors, t = state.text;
    const lang = state.lang || 'en';
    const paper = c.bg || '#f4ecdb';
    const ink = c.text || '#141414';
    const line = c.line || '#3a3026';

    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = paper;
    ctx.fillRect(0,0,W,H);

    // subtle paper texture & stains
    ctx.save();
    ctx.globalAlpha = .05;
    for (let i=0;i<1800;i++) {
      const v = 180 + (Math.random()*60|0);
      ctx.fillStyle = `rgb(${v},${v-8},${v-18})`;
      ctx.fillRect(Math.random()*W, Math.random()*H, 1.2, 1.2);
    }
    ctx.globalAlpha = .06;
    ctx.fillStyle = c.accent || '#b9935a';
    for (const [x,y,r] of [[140,120,76],[1040,118,62],[1080,1640,84],[150,1540,68]]) {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();

    // borders
    ctx.save();
    ctx.strokeStyle = line;
    ctx.lineWidth = 4;
    ctx.strokeRect(28,28,W-56,H-56);
    ctx.lineWidth = 1.7;
    ctx.strokeRect(46,46,W-92,H-92);
    ctx.restore();

    // masthead
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    fitFont(ctx, t.newspaperName, 980, 78, 44, '700', 'UnifrakturCook, Georgia, serif');
    ctx.fillText(t.newspaperName || '', W/2, 56);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(66,138); ctx.lineTo(W-66,138); ctx.stroke();
    ctx.font = '700 13px Libre Baskerville, Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(lang === 'id' ? 'SPECIAL EDITION' : 'SPECIAL EDITION', 70, 147);
    ctx.textAlign = 'right';
    ctx.fillText((t.date || '').toUpperCase(), W-70, 147);
    ctx.restore();

    // headline area
    const kicker = theme.id === 'breaking' ? (lang === 'id' ? 'BERITA HEBOH!' : 'BREAKING NEWS!') : '';
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textBaseline = 'top';
    if (kicker) {
      ctx.font = '900 22px Arial Black, Archivo, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(kicker, 72, 176);
    }
    fitFont(ctx, t.headline, 780, 66, 32, '900', 'Arial Black, Archivo, sans-serif');
    ctx.textAlign = 'left';
    const hLines = wrapLines(ctx, (t.headline || '').toUpperCase(), 780, 4);
    const headlineY = kicker ? 208 : 176;
    const headlineLH = 68;
    hLines.forEach((ln,i)=>ctx.fillText(ln, 72, headlineY + i*headlineLH));
    ctx.font = '700 22px Libre Baskerville, Georgia, serif';
    ctx.fillStyle = '#463833';
    drawWrapped(ctx, t.subheadline, 74, headlineY + hLines.length*headlineLH + 14, 760, 30, 2, 'left');
    ctx.restore();

    // media block
    const photoTop = 440;
    const bottomStart = 1220;
    if (state.photoLayout === 'quad') {
      const px = 70, py = photoTop, pw = 1060, ph = 620;
      const gap = 16;
      const cw = (pw - gap) / 2;
      const ch = (ph - gap) / 2;
      const imgs = state.photoImgs || [];
      const label = lang === 'id' ? 'ambil foto' : 'take photo';
      drawPhotoCell(ctx, imgs[0], px, py, cw, ch, state, c, label + ' 1');
      drawPhotoCell(ctx, imgs[1], px + cw + gap, py, cw, ch, state, c, label + ' 2');
      drawPhotoCell(ctx, imgs[2], px, py + ch + gap, cw, ch, state, c, label + ' 3');
      drawPhotoCell(ctx, imgs[3], px + cw + gap, py + ch + gap, cw, ch, state, c, label + ' 4');
      ctx.save();
      ctx.strokeStyle = line; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(70, 1088); ctx.lineTo(1130,1088); ctx.stroke();
      ctx.font = '700 15px Libre Baskerville, Georgia, serif';
      ctx.fillStyle = '#463833';
      ctx.textAlign = 'center';
      ctx.fillText(footerTagline(theme, lang), W/2, 1098);
      ctx.restore();
    } else {
      const px = 70, py = photoTop, pw = 760, ph = 600;
      const sx = 848, sy = photoTop, sw = 282, sh = 600;
      drawPhotoCell(ctx, photoImg, px, py, pw, ph, state, c, lang === 'id' ? 'ambil foto untuk halaman depan' : 'take a photo for the front page');

      // sidebar card like inspo
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.46)';
      ctx.strokeStyle = line; ctx.lineWidth = 2;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.font = '900 20px Arial Black, Archivo, sans-serif';
      ctx.fillStyle = ink;
      drawWrapped(ctx, sidebarHeadline(theme, lang), sx + 18, sy + 26, sw - 36, 28, 3);
      ctx.font = '700 15px Libre Baskerville, Georgia, serif';
      ctx.fillStyle = '#473d38';
      drawWrapped(ctx, sideStory(theme, lang, 0), sx + 18, sy + 108, sw - 36, 23, 9);
      ctx.font = '900 54px Segoe UI Emoji, Apple Color Emoji, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(theme.id === 'birthday' ? '🎂' : theme.id === 'family' ? '⌂' : theme.id === 'love' ? '♡' : theme.id === 'travel' ? '✈' : '☺', sx + sw/2, sy + sh - 120);
      ctx.font = '700 15px Libre Baskerville, Georgia, serif';
      ctx.fillStyle = line;
      ctx.fillText(footerTagline(theme, lang), sx + sw/2, sy + sh - 58);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = line; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(70, 1058); ctx.lineTo(1130,1058); ctx.stroke();
      ctx.font = 'italic 15px Libre Baskerville, Georgia, serif';
      ctx.fillStyle = '#463833';
      ctx.textAlign = 'left';
      drawWrapped(ctx, t.caption, 74, 1071, 740, 22, 2, 'left');
      ctx.restore();
    }

    // lower articles
    ctx.save();
    ctx.strokeStyle = line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(48, bottomStart); ctx.lineTo(W-48, bottomStart); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(430,bottomStart+35); ctx.lineTo(430,1662); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(790,bottomStart+35); ctx.lineTo(790,1662); ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = '900 23px Libre Baskerville, Georgia, serif';
    drawWrapped(ctx, `BY ${(t.reporter || 'STAFF').toUpperCase()}`, 66, bottomStart + 28, 320, 29, 2, 'left');
    ctx.font = '400 22px Libre Baskerville, Georgia, serif';
    drawWrapped(ctx, t.article || '', 66, bottomStart + 80, 320, 29, 7, 'left');

    ctx.font = '900 24px Arial Black, Archivo, sans-serif';
    drawWrapped(ctx, (t.side1 || '').toUpperCase(), 460, bottomStart + 28, 288, 28, 3, 'left');
    ctx.font = '400 21px Libre Baskerville, Georgia, serif';
    drawWrapped(ctx, sideStory(theme, lang, 1), 460, bottomStart + 150, 288, 28, 6, 'left');

    ctx.font = '900 24px Arial Black, Archivo, sans-serif';
    drawWrapped(ctx, (t.side2 || '').toUpperCase(), 820, bottomStart + 28, 286, 28, 3, 'left');
    ctx.font = '400 21px Libre Baskerville, Georgia, serif';
    drawWrapped(ctx, sideStory(theme, lang, 2), 820, bottomStart + 150, 286, 28, 6, 'left');
    ctx.restore();
  }

  function drawNewspaperDecor(ctx, theme) {
    // styling largely handled in drawNewspaper for cleaner newspaper look.
  }
function drawNewspaperDecor(ctx, theme) {
    const c = theme.colors;
    ctx.save();
    ctx.fillStyle = c.accent;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.globalAlpha = .92;
    if (theme.decor === 'breaking') {
      ctx.fillRect(80, 274, 260, 48);
      ctx.fillStyle = '#fff';
      ctx.font = '950 27px Segoe UI, sans-serif';
      ctx.fillText('BREAKING', 102, 285);
    } else if (theme.decor === 'love' || theme.decor === 'wedding') {
      ctx.font = '900 35px serif';
      ctx.fillText('♡', 96, 235);
      ctx.fillText('♡', 1070, 235);
    } else if (theme.decor === 'travel') {
      ctx.font = '900 30px Segoe UI, sans-serif';
      ctx.strokeRect(850, 282, 220, 72);
      ctx.fillText('TRAVEL STAMP', 872, 304);
    } else if (theme.decor === 'birthday') {
      ctx.font = '900 35px serif';
      ctx.fillText('✦', 96, 235);
      ctx.fillText('★', 1070, 235);
    } else if (theme.decor === 'classic' || theme.decor === 'vintage') {
      ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.moveTo(90, 260); ctx.lineTo(1110, 260); ctx.stroke();
    }
    ctx.restore();
  }

  function makeIssueNo(seed) {
    let n = 0;
    String(seed || 'cover').split('').forEach(ch => n += ch.charCodeAt(0));
    return String((n % 900) + 100);
  }


  const BILINGUAL_DEFAULTS = {
    magazine: {
      id: {
        vogue: { magazineName:'VOGUE', headline:'Gaya Pesta Paling Ikonik', subheadline:'Momen meriah penuh gaya yang pantas masuk halaman utama.', name:'Magazine', date:'TAMPIL TERBAIK!', teaser1:'Tamu tampil memukau malam ini!', teaser2:'Pose Sempurna!', teaser3:'Kenangan indah sepanjang masa' },
        bride: { magazineName:'BRIDE TO BE', headline:'Klasik & Romantis!', subheadline:'Momen terindah para tamu & pasangan diabadikan hari ini.', name:'Magazine', date:'HARI SPESIAL!', teaser1:'Cerita cinta penuh kehangatan', teaser2:'Pose Sempurna!', teaser3:'Kenangan Abadi!' },
        time: { magazineName:'TIME', headline:'Satu potret monokrom yang terlalu ikonik untuk dilupakan.', subheadline:'Kisah di balik bintang sampul paling berkesan tahun ini.', name:'EDISI KHUSUS', date:'PERSON of the YEAR', teaser1:'Liputan Eksklusif', teaser2:'Potret Ikonik', teaser3:'Edisi Kolektor' },
        newstyle: { magazineName:'NEWSTYLE', headline:'Acara Paling Seru!', subheadline:'Kenangan keren malam ini — berani, stylish, tak terlupakan.', name:'MAGAZINE', date:'www.lux-photo.web.id', teaser1:'Gaya Baru, Foto Keren!', teaser2:'Berani Tampil Beda', teaser3:'Vibes Paling Pecah' },
        photobooth: { magazineName:'Photobooth', headline:'Bikin Kenangan SEUMUR HIDUP!', subheadline:'Pesta makin meriah dengan hasil foto instan paling seru!', name:'Magazine', date:'Tersedia di web', teaser1:'Foto Keren Setiap Saat!', teaser2:'Semua tamu betah foto!', teaser3:'Spesial untuk setiap acara!' },
        bohemian: { magazineName:'Bohemian Dream', headline:'Nikmati momen tanpa ragu!', subheadline:'Hal-hal terbaik terjadi di sini — perayaan penuh kehangatan.', name:'Magazine', date:'EDISI BOHO', teaser1:'Jiwa bebas, pesta hangat!', teaser2:'Orang Hebat, Waktu Indah', teaser3:'Momen Golden Hour' },
        natgeo: { magazineName:'NATIONAL TRAVEL', headline:'MENEMUKAN HARI TERBAIK', subheadline:'Perjalanan visual penuh tawa, destinasi indah, dan teman terbaik.', name:'EDISI EKSPLORER', date:'DESTINASI 2026', teaser1:'SURGA TERSEMBUNYI', teaser2:'CATATAN PERJALANAN', teaser3:'EKSPEDISI RESMI' },
        rolling: { magazineName:'ROLLING BEAT', headline:'SOUNDTRACK MALAM INI', subheadline:'Tawa keras, energi panggung, dan karisma bintang rock.', name:'EDISI SPESIAL', date:'MUSIK & KULTUR', teaser1:'EKSKLUSIF BACKSTAGE', teaser2:'ENERGI PANGGUNG UTAMA', teaser3:'10 POSE PALING IKONIK' },
        forbes: { magazineName:'FORBES', headline:'GENERASI IKON BARU', subheadline:'Di balik gaya, percaya diri, dan energi tak terhentikan bintang sampul.', name:'30 UNDER 30', date:'EDISI EKSEKUTIF', teaser1:'DAFTAR PENGARUH 2026', teaser2:'GAYA & KARISMA', teaser3:'PROFIL EKSKLUSIF' },
        harajuku: { magazineName:'TOKYO POP', headline:'OUTFIT PALING GEMES!', subheadline:'Gaya jalanan, vibes pastel, dan energi main character seharian.', name:'VOL. 26', date:'STREET FASHION ZINE', teaser1:'★ OUTFIT TERBAIK', teaser2:'TREN PASTEL', teaser3:'CETAK TERBATAS!' }
      },
      en: {}
    },
    newspaper: {
      id: {
        friendship: { newspaperName:'KORAN BESTIE RAYA', headline:'bestie lokal kembali bikin momen ikonik', subheadline:'saksi menyebut vibes hari ini tidak bisa dilawan', caption:'foto eksklusif dari kejadian yang terlalu gemes untuk dilupakan', date:'JUNI 2026', reporter:'reporter anti jaim', article:'warga sekitar melaporkan tawa, chaos kecil, dan energi persahabatan yang sangat layak masuk halaman depan.', side1:'vibes naik drastis', side2:'bestie behavior terkonfirmasi' },
        love: { newspaperName:'HARIAN CINTA', headline:'pasangan paling gemes tertangkap kamera', subheadline:'kisah halaman depan yang ditulis pakai momen manis', caption:'potret resmi dari adegan yang bikin senyum sendiri', date:'EDISI SAYANG', reporter:'desk bucin', article:'edisi hari ini merayakan cerita yang penuh hangat, tawa kecil, dan affection yang tidak bisa disembunyikan.', side1:'laporan hati hangat', side2:'momen manis tercatat' },
        family: { newspaperName:'WARTA KELUARGA', headline:'berita utama hari ini: kumpul bareng', subheadline:'momen keluarga yang pantas disimpan lama', caption:'diabadikan dengan senyum dan rasa hangat', date:'EDISI KELUARGA', reporter:'meja keluarga', article:'edisi spesial ini mencatat kebahagiaan sederhana yang terasa besar karena dilakukan bersama orang tersayang.', side1:'edisi rumah', side2:'kebersamaan menang' },
        breaking: { newspaperName:'BERITA HEBOH', headline:'aura main character terdeteksi di area ini', subheadline:'para ahli memastikan momen ini terlalu iconic untuk diabaikan', caption:'bukti langka perilaku photobooth level maksimal', date:'LAPORAN LANGSUNG', reporter:'koresponden chaos', article:'publik dibuat tercengang setelah menyaksikan kombinasi percaya diri, pesona, dan sedikit drama yang sulit dilupakan.', side1:'laporan eksklusif', side2:'warga ikut teriak' },
        vintage: { newspaperName:'POS NOSTALGIA', headline:'momen klasik berhasil diabadikan hari ini', subheadline:'tersimpan rapi di arsip kenangan yang hangat', caption:'foto arsip dari hari yang patut disimpan', date:'EDISI ARSIP', reporter:'catatan lama', article:'edisi ini mencatat satu momen sederhana tapi berarti, dibungkus nuansa nostalgia dan pesona klasik.', side1:'dari arsip lama', side2:'edisi old soul' },
        campus: { newspaperName:'KAMPUS CHRONICLE', headline:'hari seru bersama orang-orang tak terlupakan', subheadline:'momen ini resmi layak masuk yearbook', caption:'foto hari ini edisi kampus/sekolah', date:'EDISI KAMPUS', reporter:'meja siswa', article:'cerita hari ini merekam pertemanan, pertumbuhan, dan momen yang pantas punya tempat permanen di album kenangan.', side1:'layak yearbook', side2:'campus spotlight' },
        wedding: { newspaperName:'WARTA WEDDING', headline:'kisah cinta resmi masuk halaman depan', subheadline:'bab baru yang indah dimulai hari ini', caption:'momen berharga dari hari perayaan', date:'EDISI WEDDING', reporter:'desk selebrasi', article:'edisi spesial ini merayakan cinta, keluarga, dan awal perjalanan yang penuh makna bersama.', side1:'bab emas dimulai', side2:'keluarga merayakan' },
        birthday: { newspaperName:'HARIAN ULANG TAHUN', headline:'bintang hari ini merayakan tahun paling iconic', subheadline:'laporan menyebut kadar bahagia dan cake energy meningkat', caption:'potret resmi birthday star hari ini', date:'EDISI BIRTHDAY', reporter:'reporter pesta', article:'edisi hari ini dipersembahkan untuk tawa, doa, kue, dan satu tahun baru yang makin bersinar.', side1:'cake energy naik', side2:'doa berdatangan' },
        travel: { newspaperName:'TRAVEL TIMES', headline:'kenangan baru ditemukan dalam perjalanan hari ini', subheadline:'laporan spesial dari destinasi paling bahagia', caption:'dokumentasi perjalanan yang wajib dicetak', date:'LAPORAN TRAVEL', reporter:'catatan lapangan', article:'petualangan hari ini membawa penemuan kecil, teman baik, dan memori yang terlalu sayang kalau cuma disimpan di galeri.', side1:'update postcard', side2:'destinasi bahagia' },
        classic: { newspaperName:'DAILY RECORD', headline:'sebuah momen yang pantas diingat', subheadline:'edisi hari ini mencatat cerita sederhana tapi bermakna', caption:'dokumentasi foto resmi', date:'EDISI HARIAN', reporter:'desk arsip', article:'catatan ini menyimpan satu kenangan dari hari ini, dicetak sebagai pengingat kecil untuk masa depan.', side1:'catatan resmi', side2:'momen timeless' }
      },
      en: {}
    }
  };

  // English defaults mirror the original theme defaults.
  MAGAZINE_THEMES.forEach(t => { BILINGUAL_DEFAULTS.magazine.en[t.id] = { ...t.defaultText }; });
  NEWSPAPER_THEMES.forEach(t => { BILINGUAL_DEFAULTS.newspaper.en[t.id] = { ...t.defaultText }; });

  function getDefaultText(type, themeId, lang) {
    const list = type === 'magazine' ? MAGAZINE_THEMES : NEWSPAPER_THEMES;
    const theme = byId(list, themeId);
    return { ...(BILINGUAL_DEFAULTS[type]?.[lang]?.[themeId] || theme.defaultText || {}) };
  }

  function createState(type, canvas, ctx) {
    const themes = type === 'magazine' ? MAGAZINE_THEMES : NEWSPAPER_THEMES;
    const selectedTheme = themes[0].id;
    const lang = 'id';
    return {
      type, canvas, ctx,
      lang,
      selectedTheme,
      filter: themes[0].recommendedFilter || 'original',
      photo: null,
      photoImg: null,
      photos: [],
      photoImgs: [],
      photoLayout: type === 'newspaper' ? 'hero' : 'hero',
      nextPhotoSlot: 0,
      zoom: 1,
      photoX: 0,
      photoY: 0,
      edited: {},
      text: getDefaultText(type, selectedTheme, lang)
    };
  }

  function render(state) {
    window.__currentCoverBeautify = state.beautify || 'off';
    if (state.type === 'magazine') drawMagazine(state, state.photoImg);
    else drawNewspaper(state, state.photoImg);
    if (window.Auth?.drawProWatermark) {
      Auth.drawProWatermark(state.ctx, W, H);
    }
  }

  window.CoverMaker = {
    W,H,FILTERS,MAGAZINE_THEMES,NEWSPAPER_THEMES,
    createState, render, byId, getDefaultText
  };
})();