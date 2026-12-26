/**
 * Draws src/shell/sprites.png, the game's sprite sheet. Run: node scripts/sprites/draw.mjs
 *
 * The sheet's first six sprites are hand-drawn: they are read from the sheet and kept as they are.
 * Everything else is drawn here, from shapes, in the order of `order` at the end. Moving a sprite
 * means updating its place in src/shell/constants.ts.
 */
import { decode, encode } from './png.mjs';

const SHEET_PATH = new URL('../../src/shell/sprites.png', import.meta.url).pathname;
const N = 32;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** @returns whether a point is inside a polygon, by counting the edges to its right */
const isInside = (pts, x, y) => {
  const crossed = pts.filter(([xi, yi], i) => {
    const [xj, yj] = pts.at(i - 1);
    return yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
  });
  return crossed.length % 2 === 1;
};

class Img {
  constructor(w = N, h = N) {
    this.w = w;
    this.h = h;
    this.data = Buffer.alloc(w * h * 4);
  }
  p(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = (y * this.w + x) * 4;
    if (c === null) this.data.fill(0, i, i + 4);
    else this.data.set([...rgb(c), 255], i);
    return this;
  }
  a(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.data[(y * this.w + x) * 4 + 3];
  }
  r(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c);
    return this;
  }
  e(cx, cy, rx, ry, c) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.p(x, y, c);
    return this;
  }
  l(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.p(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  poly(pts, c) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (isInside(pts, x + 0.5, y + 0.5)) this.p(x, y, c);
      }
    return this;
  }
  outline(c = INK) {
    const add = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (
          !this.a(x, y) &&
          (this.a(x - 1, y) || this.a(x + 1, y) || this.a(x, y - 1) || this.a(x, y + 1))
        )
          add.push([x, y]);
    add.forEach(([x, y]) => this.p(x, y, c));
    return this;
  }
  put(s, ox = 0, oy = 0) {
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const i = (y * s.w + x) * 4;
        const X = x + ox,
          Y = y + oy;
        const isOnImage = X >= 0 && Y >= 0 && X < this.w && Y < this.h;
        if (s.data[i + 3] && isOnImage) s.data.copy(this.data, (Y * this.w + X) * 4, i, i + 4);
      }
    return this;
  }
}
const INK = '#1b1c1f';
const src = decode(SHEET_PATH);
const crop = (cx, cy) => {
  const o = new Img();
  for (let y = 0; y < N; y++)
    src.data.copy(
      o.data,
      y * N * 4,
      ((cy * N + y) * src.w + cx * N) * 4,
      ((cy * N + y) * src.w + cx * N + N) * 4
    );
  return o;
};
const T = {
  block: crop(3, 0),
  dirt: crop(2, 0),
  floor: crop(0, 0),
  fractured: crop(5, 0),
  gravel: crop(4, 0),
  wall: crop(1, 0),
};
const on = (base, s) => new Img().put(base).put(s);
const COL = {
  blue: ['#7fb4f2', '#2f6fc4', '#1a3f7a'],
  green: ['#8ccb86', '#3b8a45', '#1d5229'],
  red: ['#e8665c', '#b8302c', '#741a1c'],
  yellow: ['#ffe48a', '#e0ae1c', '#8a6500'],
};
const O = {};

/** currencies (Keys) */
O.keyGreen = (() => {
  const s = new Img(),
    [l, m, d] = COL.green;
  s.r(4, 9, 24, 14, m)
    .r(4, 9, 24, 1, l)
    .r(4, 9, 1, 14, l)
    .r(6, 11, 20, 10, l)
    .r(7, 12, 18, 8, m)
    .e(15.5, 15.5, 4, 4, l)
    .r(15, 12, 2, 8, d)
    .r(13, 13, 5, 1, d)
    .r(13, 15, 5, 1, d)
    .r(14, 18, 5, 1, d)
    .p(13, 14, d)
    .p(18, 16, d)
    .p(18, 17, d)
    .r(8, 15, 2, 2, l)
    .r(22, 15, 2, 2, l);
  return s.outline();
})();
O.keyBlue = (() => {
  const s = new Img(),
    [l, m, d] = COL.blue;
  s.poly(
    [
      [9, 7],
      [23, 7],
      [28, 13],
      [16, 27],
      [4, 13],
    ],
    m
  )
    .poly(
      [
        [9, 7],
        [13, 7],
        [10, 13],
        [4, 13],
      ],
      l
    )
    .poly(
      [
        [13, 7],
        [19, 7],
        [21, 13],
        [11, 13],
      ],
      '#d4e8ff'
    )
    .poly(
      [
        [4, 13],
        [10, 13],
        [16, 27],
      ],
      l
    )
    .poly(
      [
        [21, 13],
        [28, 13],
        [16, 27],
      ],
      d
    )
    .l(4, 13, 27, 13, d);
  return s.outline();
})();
O.keyRed = (() => {
  const s = new Img(),
    [l, m, d] = COL.red;
  const oct = (R, k) => [
    [16 - k, 16 - R],
    [16 + k, 16 - R],
    [16 + R, 16 - k],
    [16 + R, 16 + k],
    [16 + k, 16 + R],
    [16 - k, 16 + R],
    [16 - R, 16 + k],
    [16 - R, 16 - k],
  ];
  const o = oct(11, 5),
    n = oct(6, 3),
    tone = ['#f7b0a6', m, d, '#4f1013', d, m, l, '#f7b0a6'];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    s.poly([o[i], o[j], n[j], n[i]], tone[i]);
  }
  s.poly(n, '#d8443c')
    .poly(
      [
        [13, 10],
        [19, 10],
        [10, 19],
        [10, 13],
      ],
      l
    )
    .r(12, 12, 3, 1, '#ffffff')
    .r(12, 13, 1, 2, '#ffffff');
  return s.outline();
})();
O.keyYellow = (() => {
  const s = new Img(),
    [l, m, d] = COL.yellow;
  s.e(15.5, 16.5, 11, 11, d)
    .e(15.5, 15.5, 11, 11, m)
    .e(14.8, 14.8, 10, 10, l)
    .e(15.5, 15.5, 9, 9, d)
    .e(15.8, 15.8, 8.6, 8.6, m);
  star(s, 15.5, 15.5, 6.8, d);
  star(s, 15, 15, 6, l);
  return s.outline();
})();
function star(s, cx, cy, R, c) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? R * 0.45 : R;
    pts.push([cx + 0.5 + q * Math.cos(a), cy + 0.5 + q * Math.sin(a)]);
  }
  s.poly(pts, c);
}

/** guards (Doors): suited agents; tie and briefcase take the currency's color and symbol */
const emblem = {
  blue: (s, x, y) =>
    s
      .poly(
        [
          [x - 2, y - 4],
          [x + 4, y - 4],
          [x + 6, y - 1],
          [x + 1, y + 4.5],
          [x - 4, y - 1],
        ],
        '#d4e8ff'
      )
      .l(x - 3, y - 1, x + 4, y - 1, COL.blue[1]),
  green: (s, x, y) =>
    s
      .r(x - 5, y - 3, 12, 6, '#b9e6b0')
      .r(x, y - 2, 2, 4, COL.green[2])
      .p(x - 3, y, COL.green[1])
      .p(x + 4, y, COL.green[1]),
  red: (s, x, y) =>
    s
      .poly(
        [
          [x - 1, y - 4],
          [x + 3, y - 4],
          [x + 5, y - 2],
          [x + 5, y + 2],
          [x + 3, y + 4],
          [x - 1, y + 4],
          [x - 3, y + 2],
          [x - 3, y - 2],
        ],
        '#f7b0a6'
      )
      .r(x - 1, y - 2, 4, 4, COL.red[1]),
  yellow: (s, x, y) => star(s, x + 0.5, y, 5, '#fff3b0'),
};
const guard = (c) => {
  const s = new Img(),
    [l, m, d] = COL[c];
  const sk = '#c99a73',
    skd = '#9c6f4e',
    su = '#2b2f3a',
    sl = '#4a5060',
    sd = '#1f222b';
  s.r(10, 28, 5, 3, sd).r(17, 28, 5, 3, sd);
  s.r(6, 12, 20, 16, su)
    .r(5, 14, 3, 10, su)
    .r(24, 14, 3, 10, sd)
    .r(6, 12, 20, 1, sl)
    .r(5, 14, 1, 10, sl);
  s.poly(
    [
      [12, 12],
      [20, 12],
      [16, 19],
    ],
    '#f1f1f4'
  )
    .r(15, 12, 2, 7, m)
    .r(15, 12, 2, 1, l)
    .l(11, 12, 14, 18, sl)
    .l(20, 12, 17, 18, sl);
  s.r(11, 3, 10, 9, sk)
    .r(19, 4, 2, 8, skd)
    .r(11, 1, 10, 3, '#33261d')
    .r(10, 2, 1, 4, '#33261d')
    .r(21, 2, 1, 4, '#33261d')
    .r(12, 1, 5, 1, '#5a4433');
  s.r(11, 6, 10, 1, INK)
    .r(11, 6, 4, 3, INK)
    .r(17, 6, 4, 3, INK)
    .p(12, 6, '#90949d')
    .p(18, 6, '#90949d')
    .r(14, 10, 4, 1, '#6b4030')
    .p(21, 8, '#f1f1f4')
    .p(22, 9, '#f1f1f4')
    .p(22, 10, '#f1f1f4');
  const b = new Img()
    .r(6, 19, 20, 11, m)
    .r(6, 19, 20, 1, l)
    .r(6, 19, 1, 11, l)
    .r(6, 29, 20, 1, d)
    .r(25, 20, 1, 10, d)
    .outline();
  b.r(12, 16, 8, 1, INK)
    .r(12, 17, 1, 1, INK)
    .r(19, 17, 1, 1, INK)
    .r(13, 17, 6, 2, sk)
    .r(13, 18, 6, 1, skd);
  emblem[c](b, 15, 25);
  return s.outline().put(b);
};
for (const c of ['red', 'blue', 'yellow', 'green'])
  O['door' + c[0].toUpperCase() + c.slice(1)] = guard(c);

/** Collectible: Insight, a light bulb */
O.collectible = (() => {
  const s = new Img();
  s.e(15.5, 12.5, 8, 8, '#ffd84d')
    .r(12, 19, 8, 3, '#ffd84d')
    .e(15, 12, 6, 6, '#ffee9c')
    .e(12.5, 9.5, 2, 2, '#ffffff')
    .l(13, 13, 14, 19, '#b87a00')
    .l(18, 13, 17, 19, '#b87a00')
    .l(13, 13, 15, 15, '#b87a00')
    .l(18, 13, 16, 15, '#b87a00')
    .r(12, 22, 8, 1, '#ccd1da')
    .r(12, 23, 8, 1, '#555a62')
    .r(12, 24, 8, 1, '#ccd1da')
    .r(13, 25, 6, 1, '#555a62')
    .r(14, 26, 4, 1, '#90949d');
  s.outline();
  for (const [a, b, c, d] of [
    [15, 0, 15, 1],
    [4, 3, 5, 4],
    [27, 3, 26, 4],
    [2, 12, 3, 12],
    [28, 12, 29, 12],
  ])
    s.l(a, b, c, d, '#fff3b0');
  return s;
})();

/** Gate: barred wall, unlit bulb in the lock */
T.gate = (() => {
  const s = new Img().put(T.wall);
  s.r(5, 5, 22, 22, INK);
  for (const x of [7, 12, 18, 23]) s.r(x, 5, 2, 22, '#90949d').r(x, 5, 1, 22, '#ccd1da');
  for (const y of [8, 22]) s.r(5, y, 22, 2, '#707070').r(5, y, 22, 1, '#ccd1da');
  const k = new Img().e(15.5, 15.5, 7, 7, '#9a7cc4').outline();
  k.e(15.5, 15.5, 6, 6, '#4b3570')
    .e(15.5, 14, 3.2, 3.2, '#ffd84d')
    .r(14, 16, 4, 2, '#ffd84d')
    .p(14, 13, '#ffffff')
    .r(14, 18, 4, 1, '#ccd1da')
    .r(15, 19, 2, 1, '#90949d');
  return s.put(k);
})();

/** Exit: a stairway climbing into light */
T.exit = (() => {
  const s = new Img();
  const sky = ['#fffbe0', '#fff3b0', '#ffe6a0', '#cfe6f5', '#a9d3ee', '#86bfe4'];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const q = Math.hypot(x - 15.5, (y - 5) * 1.1),
        ray =
          q > 7 && Math.floor(((Math.atan2(y - 5, x - 15.5) + Math.PI) / Math.PI) * 9) % 2
            ? 3.5
            : 0;
      s.p(x, y, sky[Math.min(5, Math.max(0, Math.floor((q - ray) / 4)))]);
    }
  const cloud = (x, y, k = 1) =>
    s
      .e(x, y + 1, 5 * k, 3 * k, '#b9cfe0')
      .e(x, y, 5 * k, 3 * k, '#ffffff')
      .e(x + 3 * k, y - 2 * k, 3 * k, 2.6 * k, '#ffffff');
  cloud(3, 15, 0.8);
  cloud(27, 13, 0.8);
  const steps = [
    [30, 13],
    [26, 11],
    [22, 9],
    [18.5, 7.4],
    [15.5, 6],
    [13, 5],
    [11, 4],
  ];
  steps.forEach(([y, w], i) => {
    y = Math.round(y);
    w = Math.round(w);
    const h = i ? Math.round(steps[i - 1][0]) - y : 2;
    s.r(16 - w, y, 2 * w, h, '#d9b65a')
      .r(16 - w, y, 2 * w, Math.max(1, h - 2), '#ffffff')
      .r(16 - w, y + h - 1, 2 * w, 1, '#a97e25')
      .r(15 - w, y, 1, h, '#a97e25')
      .r(16 + w, y, 1, h, '#a97e25');
  });
  s.e(15.5, 7, 5, 4, '#fffbe0').e(15.5, 6, 3, 3, '#ffffff');
  cloud(1, 27);
  cloud(29, 26);
  return s;
})();

/** Water and lava: one seamless pattern, two palettes */
const liquid = (tones) => {
  const s = new Img(),
    t = (2 * Math.PI) / N;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x * t,
        v = y * t,
        a =
          Math.sin(u + 1.3 * Math.sin(v + 0.6)) +
          Math.sin(2 * v + 1.1 * Math.sin(u + 2)) * 0.8 +
          Math.sin(u - 2 * v) * 0.35;
      const k = Math.abs(a);
      s.p(x, y, tones[[1.05, 0.42, 0.13].filter((limit) => k < limit).length]);
    }
  return s;
};
T.water = liquid(['#1c5a87', '#2874a6', '#3d93c4', '#9adcf0']);
T.lava = liquid(['#7d1a12', '#b8321a', '#e8661f', '#ffd65a']);

/** Water Gear: rowing boat */
O.waterGear = (() => {
  const s = new Img();
  s.poly(
    [
      [2, 13],
      [30, 13],
      [25, 24],
      [7, 24],
    ],
    '#aa8f4f'
  )
    .r(4, 13, 24, 2, '#c6b377')
    .poly(
      [
        [5, 15],
        [27, 15],
        [25.5, 18],
        [6.5, 18],
      ],
      '#4a3900'
    );
  s.r(10, 15, 3, 2, '#c6b377')
    .r(19, 15, 3, 2, '#c6b377')
    .l(7, 20, 25, 20, '#685001')
    .l(8, 22, 24, 22, '#685001');
  s.outline();
  const o = new Img()
    .l(8, 5, 21, 26, '#e3d2a0')
    .l(9, 5, 22, 26, '#aa8f4f')
    .poly(
      [
        [19, 22],
        [23, 21],
        [26, 28],
        [23, 30],
        [20, 27],
      ],
      '#e3d2a0'
    )
    .outline();
  return s.put(o);
})();

/** Sledgehammer (rules name: Dynamite) */
O.sledgehammer = (() => {
  const s = new Img();
  s.poly(
    [
      [2, 28],
      [21, 9],
      [23, 11],
      [4, 30],
    ],
    '#aa8f4f'
  )
    .l(2, 27, 20, 9, '#c6b377')
    .poly(
      [
        [2, 28],
        [8, 22],
        [10, 24],
        [4, 30],
      ],
      '#5a2d24'
    )
    .outline();
  const h = new Img()
    .poly(
      [
        [12, 8],
        [18, 2],
        [30, 14],
        [24, 20],
      ],
      '#707070'
    )
    .poly(
      [
        [12, 8],
        [18, 2],
        [20, 4],
        [14, 10],
      ],
      '#90949d'
    )
    .poly(
      [
        [22, 18],
        [28, 12],
        [30, 14],
        [24, 20],
      ],
      '#555a62'
    )
    .l(13, 7, 18, 2, '#ccd1da')
    .l(18, 2, 29, 13, '#ccd1da')
    .l(14, 9, 19, 4, '#3a3c42')
    .l(22, 17, 27, 12, '#3a3c42')
    .outline();
  return s.put(h);
})();

/** Hint: signpost */
O.hint = (() => {
  const s = new Img();
  s.r(14, 18, 4, 12, '#685001')
    .r(14, 18, 1, 12, '#aa8f4f')
    .r(3, 4, 26, 15, '#aa8f4f')
    .r(3, 4, 26, 1, '#c6b377')
    .r(3, 4, 1, 15, '#c6b377')
    .r(3, 18, 26, 1, '#685001')
    .r(28, 5, 1, 14, '#685001')
    .outline();
  const q = '#1b1c1f';
  s.r(13, 6, 6, 2, q)
    .r(12, 7, 2, 2, q)
    .r(18, 7, 2, 4, q)
    .r(16, 10, 3, 2, q)
    .r(15, 11, 2, 3, q)
    .r(15, 15, 2, 2, q);
  return s;
})();

/** the Guy: weary, one sprite per direction (left is right, mirrored) */
const G_ = {
  bag: '#94644a',
  bo: '#3d2f12',
  cd: '#55292a',
  cl: '#9c584b',
  co: '#7d4038',
  grey: '#8a8078',
  hair: '#4b3a30',
  hl: '#6b5647',
  pt: '#36405a',
  sc: '#a58a42',
  scd: '#75602a',
  sd: '#a67552',
  sk: '#cf9f7a',
};
const legs = (s) =>
  s.r(11, 26, 4, 3, G_.pt).r(17, 26, 4, 3, G_.pt).r(10, 29, 5, 2, G_.bo).r(17, 29, 5, 2, G_.bo);
const torso = (s) =>
  s
    .r(9, 17, 14, 10, G_.co)
    .r(7, 19, 3, 7, G_.co)
    .r(22, 19, 3, 7, G_.cd)
    .r(7, 19, 1, 7, G_.cl)
    .r(21, 18, 1, 9, G_.cd)
    .r(7, 25, 3, 2, G_.sk)
    .r(22, 25, 3, 2, G_.sd);
O.guyDown = (() => {
  const s = new Img(),
    g = G_;
  legs(s);
  torso(s).r(15, 19, 2, 8, g.cd).r(18, 22, 3, 3, g.sc).p(18, 22, g.scd).p(20, 24, g.scd);
  s.r(10, 6, 12, 10, g.sk)
    .r(20, 7, 2, 9, g.sd)
    .r(10, 12, 12, 4, g.hair)
    .r(11, 16, 10, 1, g.hair)
    .p(12, 14, g.grey)
    .p(18, 15, g.grey)
    .p(15, 16, g.grey)
    .r(14, 14, 4, 1, g.bag)
    .r(15, 11, 2, 1, g.sd);
  s.r(12, 9, 3, 1, g.sd)
    .r(17, 9, 3, 1, g.sd)
    .r(12, 10, 3, 1, INK)
    .r(17, 10, 3, 1, INK)
    .r(12, 11, 3, 1, g.bag)
    .r(17, 11, 3, 1, g.bag)
    .p(14, 7, g.hair)
    .p(13, 7, g.hair)
    .p(12, 8, g.hair)
    .p(11, 8, g.hair)
    .p(17, 7, g.hair)
    .p(18, 7, g.hair)
    .p(19, 8, g.hair)
    .p(20, 8, g.hair);
  s.r(10, 3, 12, 3, g.hair)
    .r(9, 5, 2, 7, g.hair)
    .r(21, 5, 2, 7, g.hair)
    .r(11, 3, 5, 1, g.hl)
    .p(12, 2, g.hair)
    .p(17, 2, g.hair)
    .p(20, 2, g.hair)
    .p(9, 9, g.grey)
    .p(22, 8, g.grey)
    .p(15, 6, g.hair);
  s.r(9, 17, 14, 2, g.sc).r(9, 18, 14, 1, g.scd).r(10, 18, 3, 5, g.sc).r(12, 18, 1, 5, g.scd);
  return s.outline();
})();
O.guyUp = (() => {
  const s = new Img(),
    g = G_;
  legs(s);
  torso(s).r(15, 20, 1, 7, g.cd).r(11, 22, 3, 3, g.sc).p(11, 22, g.scd).p(13, 24, g.scd);
  s.r(10, 3, 12, 13, g.hair)
    .r(9, 5, 14, 9, g.hair)
    .r(11, 3, 5, 1, g.hl)
    .l(12, 6, 12, 11, g.hl)
    .l(16, 5, 16, 9, g.hl)
    .l(19, 8, 19, 13, g.hl)
    .p(14, 12, g.grey)
    .p(20, 6, g.grey)
    .p(11, 9, g.grey)
    .p(12, 2, g.hair)
    .p(17, 2, g.hair)
    .p(20, 2, g.hair)
    .r(13, 16, 6, 1, g.sd);
  s.r(9, 17, 14, 2, g.sc).r(9, 18, 14, 1, g.scd);
  return s.outline();
})();
O.guyRight = (() => {
  const s = new Img(),
    g = G_;
  s.poly(
    [
      [11, 25],
      [16, 25],
      [11, 30],
      [7, 29],
    ],
    '#283047'
  )
    .poly(
      [
        [15, 25],
        [20, 25],
        [24, 29],
        [20, 30],
      ],
      g.pt
    )
    .r(5, 27, 3, 2, g.bo)
    .r(6, 29, 4, 1, g.bo)
    .r(20, 29, 6, 2, g.bo)
    .p(25, 28, g.bo);
  s.r(10, 17, 11, 10, g.co)
    .r(10, 18, 1, 9, g.cl)
    .r(20, 18, 1, 9, g.cd)
    .r(13, 19, 4, 7, g.cl)
    .r(16, 19, 1, 7, g.cd)
    .r(14, 25, 3, 2, g.sk);
  s.r(12, 6, 10, 10, g.sk)
    .r(22, 10, 2, 2, g.sk)
    .p(23, 12, g.sd)
    .r(15, 12, 7, 4, g.hair)
    .r(16, 16, 6, 1, g.hair)
    .r(20, 13, 2, 1, g.bag)
    .p(17, 14, g.grey)
    .p(20, 15, g.grey)
    .r(18, 9, 3, 1, g.sd)
    .r(19, 10, 2, 1, INK)
    .r(19, 11, 2, 1, g.bag)
    .r(18, 8, 2, 1, g.hair)
    .r(20, 7, 2, 1, g.hair);
  s.r(10, 3, 11, 3, g.hair)
    .r(9, 5, 6, 8, g.hair)
    .r(10, 13, 5, 3, g.hair)
    .r(12, 3, 5, 1, g.hl)
    .r(13, 9, 2, 3, g.sd)
    .p(11, 2, g.hair)
    .p(16, 2, g.hair)
    .p(21, 5, g.hair)
    .p(11, 8, g.grey)
    .p(12, 12, g.grey);
  s.r(10, 17, 12, 2, g.sc).r(10, 18, 12, 1, g.scd).r(8, 18, 3, 4, g.sc).r(8, 21, 3, 1, g.scd);
  return s.outline();
})();
O.guyLeft = (() => {
  const s = new Img();
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      O.guyRight.data.copy(s.data, (y * N + x) * 4, (y * N + 31 - x) * 4, (y * N + 32 - x) * 4);
  return s;
})();

/** the Guy in the boat (his Water Gear), one sprite per direction */
const B_ = {
  d: '#685001',
  dd: '#4a3900',
  foam: '#9adcf0',
  l: '#c6b377',
  oar: '#e3d2a0',
  w: '#aa8f4f',
};
const upperBody = (guy) => {
  const s = new Img().put(guy, 0, -1);
  for (let y = 23; y < N; y++) for (let x = 0; x < N; x++) s.p(x, y, null);
  return s;
};
const boatEnd = (guy, isBow) => {
  const s = new Img();
  s.poly(
    [
      [4, 19],
      [28, 19],
      [27, 23],
      [5, 23],
    ],
    B_.dd
  ).outline();
  s.put(upperBody(guy));
  const h = new Img()
    .poly(
      [
        [3, 21],
        [29, 21],
        [25, 28],
        [19, 30],
        [13, 30],
        [7, 28],
      ],
      B_.w
    )
    .r(3, 21, 26, 2, B_.l)
    .l(6, 25, 25, 25, B_.d)
    .l(8, 28, 23, 28, B_.d);
  if (isBow) h.r(15, 21, 2, 9, B_.d).r(15, 21, 1, 9, B_.l);
  h.outline();
  s.put(h);
  const o = new Img().l(3, 20, 0, 26, B_.oar).l(28, 20, 31, 26, B_.oar);
  return s.put(o).l(6, 31, 25, 31, B_.foam);
};
O.boatDown = boatEnd(O.guyDown, true);
O.boatUp = boatEnd(O.guyUp, false);
O.boatRight = (() => {
  const s = new Img().put(upperBody(O.guyRight), -1, 0);
  const h = new Img()
    .poly(
      [
        [1, 21],
        [31, 20],
        [26, 29],
        [5, 29],
      ],
      B_.w
    )
    .poly(
      [
        [1, 21],
        [31, 20],
        [30, 22],
        [2, 23],
      ],
      B_.l
    )
    .l(4, 25, 27, 25, B_.d)
    .l(5, 27, 26, 27, B_.d)
    .outline();
  s.put(h);
  const o = new Img()
    .l(16, 18, 8, 28, B_.oar)
    .l(17, 18, 9, 28, B_.w)
    .poly(
      [
        [7, 26],
        [11, 27],
        [8, 31],
        [5, 30],
      ],
      B_.oar
    )
    .outline();
  return s.put(o).l(12, 31, 25, 31, B_.foam);
})();
const mirror = (m) => {
  const s = new Img();
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      m.data.copy(s.data, (y * N + x) * 4, (y * N + 31 - x) * 4, (y * N + 32 - x) * 4);
  return s;
};
O.boatLeft = mirror(O.boatRight);

/** Lava Gear: a steel hovercraft, floating on ripples of force */
const H = { d: '#666e7a', dd: '#3d434d', hi: '#eef2f6', l: '#ccd3dc', m: '#98a1ae' };
const RIPPLE_WAVE = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1];
const drawRipple = (s, y, x0, x1, c) => {
  for (let x = x0; x <= x1; x++) s.p(x, y + RIPPLE_WAVE[(x + y) % 10], c);
};
const ripples = (x0, x1) => {
  const s = new Img();
  drawRipple(s, 27, x0 + 1, x1 - 1, '#f4fbff');
  drawRipple(s, 30, x0 + 6, x1 - 6, '#a9d8f0');
  return s;
};
const fan = (cx, cy, r) =>
  new Img()
    .e(cx, cy, r, r, H.d)
    .e(cx, cy, r - 1.4, r - 1.4, H.dd)
    .l(cx - r + 2, cy - r + 3, cx + r - 2, cy + r - 3, H.l)
    .l(cx + r - 3, cy - r + 2, cx - r + 3, cy + r - 2, H.l)
    .l(cx - r + 3, cy - r + 3, cx + r - 2, cy + r - 2, H.m)
    .e(cx, cy, 1.5, 1.5, H.hi)
    .outline();
const drawRivets = (s, xs, y) => xs.forEach((x) => s.p(x, y, H.dd));
O.lavaGear = (() => {
  const hull = new Img()
    .poly(
      [
        [2, 15],
        [31, 15],
        [27, 24],
        [5, 24],
      ],
      H.m
    )
    .poly(
      [
        [2, 15],
        [31, 15],
        [30, 17],
        [3, 17],
      ],
      H.hi
    )
    .poly(
      [
        [6, 17],
        [27, 17],
        [25, 19],
        [8, 19],
      ],
      H.dd
    )
    .l(6, 22, 26, 22, H.d);
  drawRivets(hull, [9, 15, 21], 21);
  const windshield = new Img()
    .poly(
      [
        [19, 15],
        [23, 9],
        [25, 9],
        [24, 15],
      ],
      '#a9d3ee'
    )
    .l(23, 9, 25, 9, H.hi)
    .outline();
  return new Img()
    .put(fan(8, 9, 7))
    .put(ripples(3, 28))
    .put(hull.outline())
    .put(windshield);
})();

/** the Guy in the hovercraft, one sprite per direction */
const hoverBody = (guy) => {
  const s = upperBody(guy);
  for (let y = 21; y < N; y++) for (let x = 0; x < N; x++) s.p(x, y, null);
  return s;
};
const hoverEnd = (guy) => {
  const hull = new Img()
    .poly(
      [
        [2, 18],
        [30, 18],
        [26, 24],
        [6, 24],
      ],
      H.m
    )
    .r(2, 18, 28, 2, H.hi)
    .l(6, 22, 26, 22, H.d);
  return {
    back: new Img()
      .poly(
        [
          [4, 16],
          [28, 16],
          [27, 20],
          [5, 20],
        ],
        H.dd
      )
      .outline()
      .put(hoverBody(guy))
      .put(ripples(4, 27)),
    hull,
  };
};
O.hoverDown = (() => {
  const { back, hull } = hoverEnd(O.guyDown);
  return back.put(hull.r(7, 20, 3, 2, '#ffd65a').r(22, 20, 3, 2, '#ffd65a').outline());
})();
O.hoverUp = (() => {
  const { back, hull } = hoverEnd(O.guyUp);
  return back.put(hull.outline()).put(fan(15.5, 18, 6.5));
})();
O.hoverRight = (() => {
  const sideFan = new Img()
    .r(1, 4, 5, 13, H.m)
    .r(1, 4, 1, 13, H.l)
    .r(5, 4, 1, 13, H.d)
    .r(2, 10, 3, 2, H.dd)
    .l(3, 5, 3, 15, H.dd)
    .outline();
  const hull = new Img()
    .poly(
      [
        [1, 18],
        [31, 17],
        [27, 24],
        [4, 24],
      ],
      H.m
    )
    .poly(
      [
        [1, 18],
        [31, 17],
        [30, 19],
        [2, 20],
      ],
      H.hi
    )
    .l(4, 22, 27, 22, H.d);
  drawRivets(hull, [7, 13, 19, 25], 21);
  return new Img()
    .put(hoverBody(O.guyRight), 1, 0)
    .put(sideFan)
    .put(ripples(3, 28))
    .put(hull.outline());
})();
O.hoverLeft = mirror(O.hoverRight);

/** Conveyor belt: drawn running up, then turned */
const turn = (m, k) => {
  let s = m;
  for (let i = 0; i < k; i++) {
    const o = new Img();
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++)
        s.data.copy(o.data, (x * N + 31 - y) * 4, (y * N + x) * 4, (y * N + x) * 4 + 4);
    s = o;
  }
  return s;
};
const belt = (() => {
  const s = new Img().r(0, 0, N, N, '#5f646e');
  for (let y = 0; y < N; y += 8) s.r(3, y, 26, 1, '#474b54').r(3, y + 1, 26, 1, '#757b86');
  for (const y0 of [3, 19])
    for (let i = 0; i < 9; i++)
      s.r(15 - i, y0 + i, 1, 4, '#f0c24a').r(16 + i, y0 + i, 1, 4, '#f0c24a');
  s.r(0, 0, 3, N, '#90949d')
    .r(0, 0, 1, N, '#ccd1da')
    .r(2, 0, 1, N, '#1b1c1f')
    .r(29, 0, 3, N, '#90949d')
    .r(29, 0, 1, N, '#1b1c1f')
    .r(31, 0, 1, N, '#555a62');
  return s;
})();
T.beltUp = belt;
T.beltRight = turn(belt, 1);
T.beltDown = turn(belt, 2);
T.beltLeft = turn(belt, 3);

/** Ice and void */
T.ice = (() => {
  const s = new Img().r(0, 0, N, N, '#b4dcee'),
    w = (x, y, c) => s.p(((x % N) + N) % N, ((y % N) + N) % N, c);
  for (const [x, y, n, c] of [
    [3, 14, 10, '#f0fafe'],
    [5, 15, 8, '#d3edf8'],
    [17, 29, 9, '#f0fafe'],
    [20, 9, 5, '#d3edf8'],
    [27, 22, 9, '#d3edf8'],
    [28, 23, 6, '#f0fafe'],
    [9, 27, 4, '#9bcbe2'],
    [18, 17, 5, '#9bcbe2'],
    [30, 5, 6, '#9bcbe2'],
  ])
    for (let i = 0; i <= n; i++) w(x + i, y - i, c);
  return s;
})();

/** Ice corners: a stone brace fills one corner, and its steel rail turns a slide 90 degrees. */
const braceColor = (x, y, right, bottom) => {
  const R = 21,
    k = (right ? 31 - x : x) + (bottom ? 31 - y : y);
  const bands = [
    [k > R + 2, null],
    [k > R + 1, INK],
    [k > R - 1, right && bottom ? '#ffffff' : '#ccd1da'],
    [k > R - 3, '#90949d'],
    [k > R - 4, INK],
    [y < 3 && !bottom, '#90949d'],
    [x < 3 && !right, '#90949d'],
    [y > 28 && bottom, '#3a3c42'],
    [x > 28 && right, '#3a3c42'],
    [true, '#707070'],
  ];
  return bands.find(([applies]) => applies)[1];
};
const iceCorner = (right, bottom) => {
  const s = new Img().put(T.ice);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = braceColor(x, y, right, bottom);
      if (c) s.p(x, y, c);
    }
  return s;
};
T.iceTL = iceCorner(false, false);
T.iceTR = iceCorner(true, false);
T.iceBL = iceCorner(false, true);
T.iceBR = iceCorner(true, true);
T.void = new Img().r(0, 0, N, N, '#000000');
const voidDust = new Img()
  .put(T.void)
  .r(19, 11, 1, 1, '#8d8a80')
  .p(18, 12, '#3c3a36')
  .p(17, 13, '#1f1e1c');

/** Work boots, crampons, grappling hook */
const boot = (m, l, d) =>
  new Img()
    .r(8, 4, 9, 15, m)
    .poly(
      [
        [8, 15],
        [17, 15],
        [27, 20],
        [27, 25],
        [8, 25],
      ],
      m
    )
    .r(8, 4, 9, 2, l)
    .r(8, 6, 1, 18, l)
    .l(17, 15, 26, 20, l)
    .r(15, 6, 2, 9, d);
O.workBoots = (() => {
  const s = boot('#b8803c', '#dcaa62', '#8a5a22');
  for (const y of [8, 11, 14]) s.r(12, y, 5, 1, '#f1e3c0');
  s.r(7, 25, 21, 3, '#3d2f12')
    .r(7, 25, 21, 1, '#685001')
    .r(22, 20, 5, 4, '#90949d')
    .r(22, 20, 5, 1, '#ccd1da');
  s.outline();
  const back = new Img().put(s, 3, 1),
    o = new Img().put(back, 0, 0);
  for (let i = 0; i < o.data.length; i += 4) for (let k = 0; k < 3; k++) o.data[i + k] *= 0.65;
  return new Img().put(o, 0, -1).put(s, -4, 2);
})();

/** Ice boot: a fur-topped winter boot on long steel spikes */
O.iceBoots = (() => {
  const s = new Img().put(boot('#3f6fa8', '#7fb0dc', '#274a75'), 0, -2);
  s.r(6, 1, 13, 5, '#f4f1ea')
    .r(6, 5, 13, 1, '#c9c4b8')
    .p(8, 3, '#c9c4b8')
    .p(12, 2, '#c9c4b8')
    .p(16, 3, '#c9c4b8');
  for (const y of [9, 12]) s.r(12, y, 5, 1, '#f4f1ea');
  s.r(6, 22, 22, 3, '#555a62').r(6, 22, 22, 1, '#ccd1da');
  for (const x of [6, 12, 18, 24])
    s.poly(
      [
        [x, 25],
        [x + 4, 25],
        [x + 2, 31],
      ],
      '#eef1f6'
    )
      .p(x + 2, 26, '#90949d')
      .p(x + 2, 27, '#90949d');
  return s.outline();
})();
O.grapplingHook = (() => {
  const r = new Img();
  r.e(11, 23, 8, 6, '#c9a566').e(11, 23, 5, 3, null);
  for (let i = 0; i < 26; i += 2) {
    const a = (i / 26) * 2 * Math.PI;
    r.p(11 + 6.6 * Math.cos(a), 23 + 4.6 * Math.sin(a), '#7d5f2c');
  }
  r.outline();
  const c = new Img().l(17, 21, 21, 16, '#c9a566').l(18, 21, 22, 16, '#7d5f2c').outline();
  const h = new Img()
    .l(20, 17, 20, 5, '#90949d')
    .l(21, 17, 21, 5, '#555a62')
    .r(19, 15, 4, 3, '#707070')
    .l(20, 5, 14, 3, '#ccd1da')
    .l(20, 6, 14, 4, '#90949d')
    .l(14, 3, 11, 7, '#ccd1da')
    .l(14, 4, 12, 8, '#90949d')
    .l(11, 7, 11, 11, '#ccd1da')
    .l(12, 8, 12, 10, '#90949d')
    .l(21, 5, 26, 3, '#ccd1da')
    .l(21, 6, 26, 4, '#90949d')
    .l(26, 3, 29, 7, '#90949d')
    .l(26, 4, 28, 8, '#555a62')
    .l(29, 7, 29, 11, '#90949d')
    .l(28, 8, 28, 10, '#555a62')
    .l(20, 6, 18, 11, '#ccd1da')
    .l(18, 11, 18, 13, '#ccd1da')
    .outline();
  return new Img().put(r).put(c).put(h);
})();

/** Tools to come: fire extinguisher, flamethrower */

/** One canister shape for both; the color and the label's icon tell them apart. */
const canister = ([l, m, d], icon) => {
  const s = new Img();
  s.r(8, 10, 14, 19, m)
    .r(9, 8, 12, 2, m)
    .r(8, 10, 2, 18, l)
    .r(20, 10, 2, 19, d)
    .r(8, 28, 14, 2, '#555a62')
    .r(12, 5, 6, 3, '#555a62')
    .r(12, 5, 6, 1, '#ccd1da')
    .r(10, 13, 10, 12, '#f4f1ea')
    .outline();
  icon(s);
  const h = new Img()
    .r(8, 2, 12, 2, '#3a3c42')
    .r(6, 1, 4, 2, '#3a3c42')
    .l(18, 6, 25, 7, '#3a3c42')
    .l(25, 7, 27, 11, '#3a3c42')
    .l(27, 11, 27, 18, '#3a3c42')
    .l(26, 11, 26, 18, '#3a3c42')
    .poly(
      [
        [25, 18],
        [29, 18],
        [31, 25],
        [24, 25],
      ],
      '#26282d'
    )
    .r(24, 24, 7, 1, '#90949d')
    .outline();
  return s.put(h);
};
O.extinguisher = canister(['#ee7a6d', '#c8352e', '#7a1b1c'], (s) =>
  s
    .e(14.5, 20, 3.4, 3.4, '#2f6fc4')
    .poly(
      [
        [14.5, 13.5],
        [18, 19],
        [11.5, 19],
      ],
      '#2f6fc4'
    )
    .r(13, 19, 1, 3, '#a9d3ee')
);
O.flamethrower = canister(['#d6f0fb', '#86c5e6', '#4584a8'], (s) =>
  s
    .poly(
      [
        [15, 13.5],
        [18, 17],
        [19, 20],
        [17.5, 24],
        [12, 24],
        [10.6, 20],
        [12, 17],
        [13.5, 18],
      ],
      '#d8421f'
    )
    .poly(
      [
        [15, 18],
        [17, 21],
        [16, 24],
        [13, 24],
        [12.6, 21],
      ],
      '#ffd65a'
    )
);

/** Pickups that show the Player something */
O.map = (() => {
  const s = new Img();
  s.poly(
    [
      [2, 7],
      [11, 4],
      [11, 25],
      [2, 28],
    ],
    '#ead9a8'
  )
    .poly(
      [
        [11, 4],
        [21, 7],
        [21, 28],
        [11, 25],
      ],
      '#cdb87e'
    )
    .poly(
      [
        [21, 7],
        [30, 4],
        [30, 25],
        [21, 28],
      ],
      '#ead9a8'
    );
  s.outline();
  s.l(5, 22, 8, 18, '#8a6500')
    .l(10, 17, 13, 18, '#8a6500')
    .l(15, 19, 18, 16, '#8a6500')
    .l(20, 14, 22, 13, '#8a6500')
    .l(24, 9, 28, 13, '#c8352e')
    .l(24, 10, 27, 13, '#c8352e')
    .l(28, 9, 24, 13, '#c8352e')
    .l(28, 10, 25, 13, '#c8352e')
    .e(6, 12, 2, 2, '#4f9e4a')
    .e(16, 11, 2, 2, '#4f9e4a')
    .l(23, 21, 28, 19, '#3d93c4')
    .l(23, 23, 28, 21, '#3d93c4');
  return s;
})();
O.bell = (() => {
  const s = new Img(),
    m = '#d8622a',
    l = '#f7a266',
    d = '#8f3512';
  s.r(14, 3, 4, 3, d)
    .e(15.5, 13, 8, 8, m)
    .r(8, 13, 16, 9, m)
    .r(5, 22, 22, 3, m)
    .r(5, 22, 22, 1, l)
    .r(5, 24, 22, 1, d)
    .e(12, 12, 3, 5, l)
    .r(9, 13, 2, 8, l)
    .r(21, 12, 3, 10, d)
    .e(15.5, 27, 3, 2.5, d);
  s.outline();
  s.r(15, 11, 2, 6, '#fff3b0').r(15, 19, 2, 2, '#fff3b0');
  for (const [a, b, c, e] of [
    [3, 7, 1, 11],
    [1, 11, 2, 15],
    [28, 7, 30, 11],
    [30, 11, 29, 15],
  ])
    s.l(a, b, c, e, '#c8352e');
  return s;
})();
O.compass = (() => {
  const s = new Img();
  s.r(13, 1, 6, 4, '#aa8f4f')
    .e(15.5, 17, 13, 13, '#aa8f4f')
    .e(15, 16.5, 11.6, 11.6, '#e0c67c')
    .e(15.5, 17, 10, 10, '#f4f1ea');
  s.outline();
  for (const [x, y] of [
    [15, 8],
    [15, 24],
    [7, 16],
    [23, 16],
  ])
    s.r(x, y, 2, 2, '#90949d');
  s.poly(
    [
      [23, 9],
      [18, 19.5],
      [13, 14.5],
    ],
    '#e0ae1c'
  )
    .poly(
      [
        [8, 25],
        [18, 19.5],
        [13, 14.5],
      ],
      '#555a62'
    )
    .l(22, 10, 15, 16, '#ffee9c')
    .e(15.5, 17, 1.6, 1.6, INK);
  return s;
})();

const isSamePixel = ([x0, y0], [x1, y1]) => x0 === x1 && y0 === y1;
/** @returns whether the middle pixel only fills the corner of a diagonal step */
const isCornerPixel = (before, middle, after) =>
  Math.abs(before[0] - after[0]) === 1 &&
  Math.abs(before[1] - after[1]) === 1 &&
  (middle[0] === after[0] || middle[1] === after[1]);
/** @returns the pixels along a curve, one pixel thick all the way */
const tracePixels = (at) => {
  const pts = [];
  for (let i = 0; i <= 3000; i++) {
    const next = at(i / 3000).map(Math.round);
    const last = pts.at(-1);
    if (last && isSamePixel(last, next)) continue;
    if (pts.length > 1 && isCornerPixel(pts.at(-2), last, next)) pts.pop();
    pts.push(next);
  }
  return pts;
};

/** Worry: a comic-strip squiggle. Drawn heading right; turned in code */
const squiggle = (at, marks = []) => {
  const s = new Img(),
    pts = tracePixels(at);
  for (const [x, y] of pts) s.p(x, y, INK).p(x + 1, y, INK);
  const lit = new Img();
  for (const [x, y] of pts) lit.p(x, y + 1, '#a88be6').p(x + 1, y + 1, '#a88be6');
  lit.put(s);
  for (const m of marks) lit.l(...m, INK);
  return lit;
};
const TAU = 2 * Math.PI;
O.worryQuick = squiggle((k) => {
  const t = (k * 3 - 0.25) * TAU;
  return [4 + 22 * k + 4.2 * Math.cos(t), 15 - (4 + 3 * k) * Math.sin(t)];
});
O.worryFast = squiggle((k) => {
  const t = (k * 3 - 0.25) * TAU;
  return [2 + 24 * k + 3.6 * Math.cos(t), 15 - (1.5 + 3.5 * k) * Math.sin(t)];
});
O.worrySplat = squiggle(
  (k) => {
    const t = (k * 3 - 0.25) * TAU;
    return [25 + 4.4 * Math.sin(t), 5 + 21 * k + 4.4 * Math.cos(t)];
  },
  [
    [17, 4, 14, 1],
    [15, 10, 11, 8],
    [14, 16, 9, 16],
    [15, 22, 11, 24],
    [17, 28, 14, 31],
  ]
);

/** Grudge */
const GR = { d: '#4f3a35', l: '#a98a7a', m: '#7a5f55' };
const lump = () =>
  new Img()
    .poly(
      [
        [3, 28],
        [2, 18],
        [6, 9],
        [13, 4],
        [21, 5],
        [27, 11],
        [30, 20],
        [29, 28],
      ],
      GR.m
    )
    .poly(
      [
        [3, 20],
        [6, 9],
        [13, 4],
        [20, 5],
        [12, 8],
        [7, 14],
      ],
      GR.l
    )
    .poly(
      [
        [27, 11],
        [30, 20],
        [29, 28],
        [18, 28],
        [25, 22],
      ],
      GR.d
    );
const moss = (s) => s.r(12, 6, 3, 1, '#6f8a4a').r(9, 8, 3, 1, '#6f8a4a');
O.grudgeDown = (() => {
  const s = lump();
  s.r(2, 21, 7, 8, GR.m)
    .r(2, 21, 7, 1, GR.l)
    .r(2, 21, 1, 8, GR.l)
    .r(23, 21, 7, 8, GR.d)
    .r(23, 21, 7, 1, GR.m)
    .outline();
  s.poly(
    [
      [7, 13],
      [15, 16],
      [15, 18],
      [7, 16],
    ],
    INK
  )
    .poly(
      [
        [25, 13],
        [17, 16],
        [17, 18],
        [25, 16],
      ],
      INK
    )
    .r(10, 16, 4, 3, INK)
    .r(18, 16, 4, 3, INK)
    .r(11, 17, 2, 1, '#ff8a3c')
    .r(19, 17, 2, 1, '#ff8a3c')
    .r(12, 23, 8, 1, INK)
    .p(11, 24, INK)
    .p(20, 24, INK)
    .l(17, 6, 19, 9, GR.d)
    .l(19, 9, 18, 12, GR.d);
  return moss(s);
})();
O.grudgeUp = (() => {
  const s = lump();
  s.r(1, 20, 5, 8, GR.m).r(1, 20, 5, 1, GR.l).r(26, 20, 5, 8, GR.d).outline();
  s.l(15, 6, 13, 11, GR.d)
    .l(13, 11, 17, 16, GR.d)
    .l(17, 16, 15, 22, GR.d)
    .l(17, 16, 22, 18, GR.d)
    .l(13, 11, 8, 13, GR.d)
    .r(8, 21, 4, 1, GR.d)
    .r(18, 24, 5, 1, INK);
  return moss(s).r(20, 9, 3, 1, '#6f8a4a').r(10, 17, 3, 1, '#6f8a4a');
})();
O.grudgeRight = (() => {
  const s = new Img()
    .poly(
      [
        [2, 28],
        [2, 19],
        [6, 11],
        [14, 5],
        [23, 6],
        [28, 12],
        [29, 21],
        [27, 28],
      ],
      GR.m
    )
    .poly(
      [
        [2, 22],
        [6, 11],
        [14, 5],
        [21, 6],
        [12, 9],
        [6, 16],
      ],
      GR.l
    )
    .poly(
      [
        [2, 28],
        [4, 24],
        [16, 25],
        [27, 28],
      ],
      GR.d
    );
  s.outline();
  const f = new Img()
    .r(18, 21, 11, 7, GR.m)
    .r(18, 21, 11, 1, GR.l)
    .r(18, 27, 11, 1, GR.d)
    .r(26, 23, 1, 3, GR.d)
    .outline();
  s.put(f)
    .poly(
      [
        [18, 11],
        [29, 15],
        [29, 17],
        [18, 14],
      ],
      INK
    )
    .r(23, 15, 5, 3, INK)
    .r(25, 16, 2, 1, '#ff8a3c')
    .r(24, 20, 5, 1, INK)
    .l(11, 10, 13, 15, GR.d)
    .l(13, 15, 10, 19, GR.d);
  return moss(s);
})();
O.grudgeLeft = mirror(O.grudgeRight);

/** Envy: a floating, coveting green eye */
const EN = { d: '#2a5e27', l: '#93d060', m: '#4f9a3c' };
const envy = (tails, body, px, py, lid) => {
  const s = new Img();
  for (const t of tails) s.poly(t, EN.d);
  const [cx, cy] = body;
  s.e(cx, cy, 10, 10, EN.m)
    .e(cx - 1.5, cy - 2, 7.5, 7, EN.l)
    .e(cx, cy + 0.5, 8.6, 8.2, EN.m);
  s.outline();
  if (lid !== 'up') {
    s.e(cx + px * 0.4, cy + py * 0.4 + 0.5, 7, 5.4, INK)
      .e(cx + px * 0.4, cy + py * 0.4 + 0.5, 6, 4.5, '#f6f3c8')
      .e(cx + px, cy + py + 0.5, 3.4, 4, '#d6a400')
      .e(cx + px, cy + py + 0.5, 1.2, 3.6, INK)
      .p(cx + px - 1, cy + py - 1, '#ffffff');
    for (let i = -7; i <= 7; i++)
      s.r(Math.round(cx + px * 0.4 + i), Math.round(cy + py * 0.4 - 6), 1, 4, EN.d);
  } else {
    s.e(cx, cy - 5, 6, 3, INK)
      .e(cx, cy - 5.4, 5, 2.2, '#f6f3c8')
      .e(cx, cy - 6, 2, 1.6, INK)
      .l(cx - 6, cy + 3, cx - 3, cy + 6, EN.d)
      .l(cx + 6, cy + 3, cx + 3, cy + 6, EN.d);
  }
  return s;
};
O.envyDown = envy(
  [
    [
      [7, 10],
      [5, 0],
      [13, 7],
    ],
    [
      [12, 8],
      [16, 0],
      [20, 8],
    ],
    [
      [19, 7],
      [27, 0],
      [25, 10],
    ],
  ],
  [15.5, 18],
  0,
  2
);
O.envyUp = envy(
  [
    [
      [7, 18],
      [5, 31],
      [13, 23],
    ],
    [
      [12, 22],
      [16, 32],
      [20, 22],
    ],
    [
      [19, 23],
      [27, 31],
      [25, 18],
    ],
  ],
  [15.5, 13],
  0,
  0,
  'up'
);
O.envyRight = envy(
  [
    [
      [14, 6],
      [0, 5],
      [10, 13],
    ],
    [
      [10, 12],
      [0, 16],
      [10, 20],
    ],
    [
      [14, 25],
      [0, 27],
      [10, 18],
    ],
  ],
  [19, 15.5],
  4,
  0
);
O.envyLeft = mirror(O.envyRight);

const order = [
  T.floor,
  T.wall,
  T.dirt,
  T.block,
  T.gravel,
  T.fractured,
  T.water,
  T.lava,
  T.exit,
  T.gate,
  O.collectible,
  O.hint,
  O.keyRed,
  O.keyBlue,
  O.keyYellow,
  O.keyGreen,
  O.waterGear,
  O.sledgehammer,
  O.doorRed,
  O.doorBlue,
  O.doorYellow,
  O.doorGreen,
  O.guyDown,
  O.guyUp,
  O.guyLeft,
  O.guyRight,
  O.boatDown,
  O.boatUp,
  O.boatLeft,
  O.boatRight,
  T.beltUp,
  T.beltDown,
  T.beltLeft,
  T.beltRight,
  T.ice,
  T.void,
  O.workBoots,
  O.iceBoots,
  O.grapplingHook,
  O.extinguisher,
  O.flamethrower,
  O.map,
  O.bell,
  O.compass,
  O.worryQuick,
  O.worryFast,
  O.worrySplat,
  O.grudgeDown,
  O.grudgeUp,
  O.grudgeLeft,
  O.grudgeRight,
  O.envyDown,
  O.envyUp,
  O.envyLeft,
  O.envyRight,
  T.iceTL,
  T.iceTR,
  T.iceBL,
  T.iceBR,
  O.lavaGear,
  O.hoverDown,
  O.hoverUp,
  O.hoverLeft,
  O.hoverRight,
];
const sheet = new Img(6 * N, Math.ceil(order.length / 6) * N);
order.forEach((t, i) => sheet.put(t, (i % 6) * N, Math.floor(i / 6) * N));
encode(sheet, SHEET_PATH);

export { Img, N, O, on, order, sheet, T, voidDust };
