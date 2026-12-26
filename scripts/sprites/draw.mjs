/**
 * Draws src/shell/sprites.png, the game's sprite sheet. Run: node scripts/sprites/draw.mjs
 *
 * The sheet's first six sprites are hand-drawn: they are read from the sheet and kept as they are.
 * Everything else is drawn here, from shapes, in the order of SHEET_ORDER at the end. Moving a
 * sprite means updating its place in src/shell/constants.ts.
 */
import { decode, encode } from './png.mjs';

const SHEET_PATH = new URL('../../src/shell/sprites.png', import.meta.url).pathname;
const SPRITE_SIZE_PX = 32;
const hexToRgb = (hexColor) =>
  [1, 3, 5].map((start) => parseInt(hexColor.slice(start, start + 2), 16));
/** @returns whether a point is inside a polygon, by counting the edges to its right */
const isInsidePolygon = (corners, x, y) => {
  const crossed = corners.filter(([endX, endY], index) => {
    const [startX, startY] = corners.at(index - 1);
    return endY > y !== startY > y && x < ((startX - endX) * (y - endY)) / (startY - endY) + endX;
  });
  return crossed.length % 2 === 1;
};

class Picture {
  constructor(width = SPRITE_SIZE_PX, height = SPRITE_SIZE_PX) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
  }
  setPixel(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return this;
    const index = (y * this.width + x) * 4;
    if (color === null) this.data.fill(0, index, index + 4);
    else this.data.set([...hexToRgb(color), 255], index);
    return this;
  }
  getAlpha(x, y) {
    return x < 0 || y < 0 || x >= this.width || y >= this.height
      ? 0
      : this.data[(y * this.width + x) * 4 + 3];
  }
  fillRect(left, top, width, height, color) {
    for (let row = 0; row < height; row++)
      for (let column = 0; column < width; column++) this.setPixel(left + column, top + row, color);
    return this;
  }
  fillEllipse(centerX, centerY, radiusX, radiusY, color) {
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (((x - centerX) / radiusX) ** 2 + ((y - centerY) / radiusY) ** 2 <= 1)
          this.setPixel(x, y, color);
    return this;
  }
  drawLine(x0, y0, x1, y1, color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let step = 0; step <= steps; step++)
      this.setPixel(x0 + ((x1 - x0) * step) / steps, y0 + ((y1 - y0) * step) / steps, color);
    return this;
  }
  fillPolygon(corners, color) {
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        if (isInsidePolygon(corners, x + 0.5, y + 0.5)) this.setPixel(x, y, color);
      }
    return this;
  }
  drawOutline(color = INK) {
    const edgePixels = [];
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (
          !this.getAlpha(x, y) &&
          (this.getAlpha(x - 1, y) ||
            this.getAlpha(x + 1, y) ||
            this.getAlpha(x, y - 1) ||
            this.getAlpha(x, y + 1))
        )
          edgePixels.push([x, y]);
    edgePixels.forEach(([x, y]) => this.setPixel(x, y, color));
    return this;
  }
  drawPicture(picture, left = 0, top = 0) {
    for (let y = 0; y < picture.height; y++)
      for (let x = 0; x < picture.width; x++) {
        const index = (y * picture.width + x) * 4;
        const targetX = x + left,
          targetY = y + top;
        const isOnImage =
          targetX >= 0 && targetY >= 0 && targetX < this.width && targetY < this.height;
        if (picture.data[index + 3] && isOnImage)
          picture.data.copy(this.data, (targetY * this.width + targetX) * 4, index, index + 4);
      }
    return this;
  }
}
const INK = '#1b1c1f';
const currentSheet = decode(SHEET_PATH);
const cropSprite = (column, row) => {
  const sprite = new Picture();
  for (let y = 0; y < SPRITE_SIZE_PX; y++)
    currentSheet.data.copy(
      sprite.data,
      y * SPRITE_SIZE_PX * 4,
      ((row * SPRITE_SIZE_PX + y) * currentSheet.width + column * SPRITE_SIZE_PX) * 4,
      ((row * SPRITE_SIZE_PX + y) * currentSheet.width + column * SPRITE_SIZE_PX + SPRITE_SIZE_PX) *
        4
    );
  return sprite;
};
/** Sprites that fill their whole Tile. */
const tiles = {
  dirtBlock: cropSprite(3, 0),
  dirtFloor: cropSprite(2, 0),
  fracturedWall: cropSprite(5, 0),
  gravel: cropSprite(4, 0),
  stoneFloor: cropSprite(0, 0),
  wall: cropSprite(1, 0),
};
const drawOver = (base, sprite) => new Picture().drawPicture(base).drawPicture(sprite);
/** Each color's light, base and dark tone. */
const KEY_COLORS = {
  blue: ['#7fb4f2', '#2f6fc4', '#1a3f7a'],
  green: ['#8ccb86', '#3b8a45', '#1d5229'],
  red: ['#e8665c', '#b8302c', '#741a1c'],
  yellow: ['#ffe48a', '#e0ae1c', '#8a6500'],
};
/** Sprites with see-through backgrounds. */
const cutouts = {};

/** currencies (Keys) */
cutouts.keyGreen = (() => {
  const sprite = new Picture(),
    [light, base, dark] = KEY_COLORS.green;
  sprite
    .fillRect(4, 9, 24, 14, base)
    .fillRect(4, 9, 24, 1, light)
    .fillRect(4, 9, 1, 14, light)
    .fillRect(6, 11, 20, 10, light)
    .fillRect(7, 12, 18, 8, base)
    .fillEllipse(15.5, 15.5, 4, 4, light)
    .fillRect(15, 12, 2, 8, dark)
    .fillRect(13, 13, 5, 1, dark)
    .fillRect(13, 15, 5, 1, dark)
    .fillRect(14, 18, 5, 1, dark)
    .setPixel(13, 14, dark)
    .setPixel(18, 16, dark)
    .setPixel(18, 17, dark)
    .fillRect(8, 15, 2, 2, light)
    .fillRect(22, 15, 2, 2, light);
  return sprite.drawOutline();
})();
cutouts.keyBlue = (() => {
  const sprite = new Picture(),
    [light, base, dark] = KEY_COLORS.blue;
  sprite
    .fillPolygon(
      [
        [9, 7],
        [23, 7],
        [28, 13],
        [16, 27],
        [4, 13],
      ],
      base
    )
    .fillPolygon(
      [
        [9, 7],
        [13, 7],
        [10, 13],
        [4, 13],
      ],
      light
    )
    .fillPolygon(
      [
        [13, 7],
        [19, 7],
        [21, 13],
        [11, 13],
      ],
      '#d4e8ff'
    )
    .fillPolygon(
      [
        [4, 13],
        [10, 13],
        [16, 27],
      ],
      light
    )
    .fillPolygon(
      [
        [21, 13],
        [28, 13],
        [16, 27],
      ],
      dark
    )
    .drawLine(4, 13, 27, 13, dark);
  return sprite.drawOutline();
})();
cutouts.keyRed = (() => {
  const sprite = new Picture(),
    [light, base, dark] = KEY_COLORS.red;
  const createOctagon = (radius, halfSide) => [
    [16 - halfSide, 16 - radius],
    [16 + halfSide, 16 - radius],
    [16 + radius, 16 - halfSide],
    [16 + radius, 16 + halfSide],
    [16 + halfSide, 16 + radius],
    [16 - halfSide, 16 + radius],
    [16 - radius, 16 + halfSide],
    [16 - radius, 16 - halfSide],
  ];
  const outer = createOctagon(11, 5),
    inner = createOctagon(6, 3),
    facetColors = ['#f7b0a6', base, dark, '#4f1013', dark, base, light, '#f7b0a6'];
  for (let i = 0; i < 8; i++) {
    const next = (i + 1) % 8;
    sprite.fillPolygon([outer[i], outer[next], inner[next], inner[i]], facetColors[i]);
  }
  sprite
    .fillPolygon(inner, '#d8443c')
    .fillPolygon(
      [
        [13, 10],
        [19, 10],
        [10, 19],
        [10, 13],
      ],
      light
    )
    .fillRect(12, 12, 3, 1, '#ffffff')
    .fillRect(12, 13, 1, 2, '#ffffff');
  return sprite.drawOutline();
})();
cutouts.keyYellow = (() => {
  const sprite = new Picture(),
    [light, base, dark] = KEY_COLORS.yellow;
  sprite
    .fillEllipse(15.5, 16.5, 11, 11, dark)
    .fillEllipse(15.5, 15.5, 11, 11, base)
    .fillEllipse(14.8, 14.8, 10, 10, light)
    .fillEllipse(15.5, 15.5, 9, 9, dark)
    .fillEllipse(15.8, 15.8, 8.6, 8.6, base);
  drawStar(sprite, 15.5, 15.5, 6.8, dark);
  drawStar(sprite, 15, 15, 6, light);
  return sprite.drawOutline();
})();
function drawStar(sprite, centerX, centerY, radius, color) {
  const corners = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5,
      reach = i % 2 ? radius * 0.45 : radius;
    corners.push([
      centerX + 0.5 + reach * Math.cos(angle),
      centerY + 0.5 + reach * Math.sin(angle),
    ]);
  }
  sprite.fillPolygon(corners, color);
}

/** guards (Doors): suited agents; tie and briefcase take the currency's color and symbol */
const EMBLEM_DRAWERS = {
  blue: (sprite, x, y) =>
    sprite
      .fillPolygon(
        [
          [x - 2, y - 4],
          [x + 4, y - 4],
          [x + 6, y - 1],
          [x + 1, y + 4.5],
          [x - 4, y - 1],
        ],
        '#d4e8ff'
      )
      .drawLine(x - 3, y - 1, x + 4, y - 1, KEY_COLORS.blue[1]),
  green: (sprite, x, y) =>
    sprite
      .fillRect(x - 5, y - 3, 12, 6, '#b9e6b0')
      .fillRect(x, y - 2, 2, 4, KEY_COLORS.green[2])
      .setPixel(x - 3, y, KEY_COLORS.green[1])
      .setPixel(x + 4, y, KEY_COLORS.green[1]),
  red: (sprite, x, y) =>
    sprite
      .fillPolygon(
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
      .fillRect(x - 1, y - 2, 4, 4, KEY_COLORS.red[1]),
  yellow: (sprite, x, y) => drawStar(sprite, x + 0.5, y, 5, '#fff3b0'),
};
const createGuard = (color) => {
  const sprite = new Picture(),
    [light, base, dark] = KEY_COLORS[color];
  const skin = '#c99a73',
    skinDark = '#9c6f4e',
    suit = '#2b2f3a',
    suitLight = '#4a5060',
    suitDark = '#1f222b';
  sprite.fillRect(10, 28, 5, 3, suitDark).fillRect(17, 28, 5, 3, suitDark);
  sprite
    .fillRect(6, 12, 20, 16, suit)
    .fillRect(5, 14, 3, 10, suit)
    .fillRect(24, 14, 3, 10, suitDark)
    .fillRect(6, 12, 20, 1, suitLight)
    .fillRect(5, 14, 1, 10, suitLight);
  sprite
    .fillPolygon(
      [
        [12, 12],
        [20, 12],
        [16, 19],
      ],
      '#f1f1f4'
    )
    .fillRect(15, 12, 2, 7, base)
    .fillRect(15, 12, 2, 1, light)
    .drawLine(11, 12, 14, 18, suitLight)
    .drawLine(20, 12, 17, 18, suitLight);
  sprite
    .fillRect(11, 3, 10, 9, skin)
    .fillRect(19, 4, 2, 8, skinDark)
    .fillRect(11, 1, 10, 3, '#33261d')
    .fillRect(10, 2, 1, 4, '#33261d')
    .fillRect(21, 2, 1, 4, '#33261d')
    .fillRect(12, 1, 5, 1, '#5a4433');
  sprite
    .fillRect(11, 6, 10, 1, INK)
    .fillRect(11, 6, 4, 3, INK)
    .fillRect(17, 6, 4, 3, INK)
    .setPixel(12, 6, '#90949d')
    .setPixel(18, 6, '#90949d')
    .fillRect(14, 10, 4, 1, '#6b4030')
    .setPixel(21, 8, '#f1f1f4')
    .setPixel(22, 9, '#f1f1f4')
    .setPixel(22, 10, '#f1f1f4');
  const briefcase = new Picture()
    .fillRect(6, 19, 20, 11, base)
    .fillRect(6, 19, 20, 1, light)
    .fillRect(6, 19, 1, 11, light)
    .fillRect(6, 29, 20, 1, dark)
    .fillRect(25, 20, 1, 10, dark)
    .drawOutline();
  briefcase
    .fillRect(12, 16, 8, 1, INK)
    .fillRect(12, 17, 1, 1, INK)
    .fillRect(19, 17, 1, 1, INK)
    .fillRect(13, 17, 6, 2, skin)
    .fillRect(13, 18, 6, 1, skinDark);
  EMBLEM_DRAWERS[color](briefcase, 15, 25);
  return sprite.drawOutline().drawPicture(briefcase);
};
cutouts.doorBlue = createGuard('blue');
cutouts.doorGreen = createGuard('green');
cutouts.doorRed = createGuard('red');
cutouts.doorYellow = createGuard('yellow');

/** Collectible: Insight, a light bulb */
cutouts.collectible = (() => {
  const sprite = new Picture();
  sprite
    .fillEllipse(15.5, 12.5, 8, 8, '#ffd84d')
    .fillRect(12, 19, 8, 3, '#ffd84d')
    .fillEllipse(15, 12, 6, 6, '#ffee9c')
    .fillEllipse(12.5, 9.5, 2, 2, '#ffffff')
    .drawLine(13, 13, 14, 19, '#b87a00')
    .drawLine(18, 13, 17, 19, '#b87a00')
    .drawLine(13, 13, 15, 15, '#b87a00')
    .drawLine(18, 13, 16, 15, '#b87a00')
    .fillRect(12, 22, 8, 1, '#ccd1da')
    .fillRect(12, 23, 8, 1, '#555a62')
    .fillRect(12, 24, 8, 1, '#ccd1da')
    .fillRect(13, 25, 6, 1, '#555a62')
    .fillRect(14, 26, 4, 1, '#90949d');
  sprite.drawOutline();
  for (const [x0, y0, x1, y1] of [
    [15, 0, 15, 1],
    [4, 3, 5, 4],
    [27, 3, 26, 4],
    [2, 12, 3, 12],
    [28, 12, 29, 12],
  ])
    sprite.drawLine(x0, y0, x1, y1, '#fff3b0');
  return sprite;
})();

/** Gate: barred wall, unlit bulb in the lock */
tiles.gate = (() => {
  const sprite = new Picture().drawPicture(tiles.wall);
  sprite.fillRect(5, 5, 22, 22, INK);
  for (const x of [7, 12, 18, 23])
    sprite.fillRect(x, 5, 2, 22, '#90949d').fillRect(x, 5, 1, 22, '#ccd1da');
  for (const y of [8, 22]) sprite.fillRect(5, y, 22, 2, '#707070').fillRect(5, y, 22, 1, '#ccd1da');
  const lock = new Picture().fillEllipse(15.5, 15.5, 7, 7, '#9a7cc4').drawOutline();
  lock
    .fillEllipse(15.5, 15.5, 6, 6, '#4b3570')
    .fillEllipse(15.5, 14, 3.2, 3.2, '#ffd84d')
    .fillRect(14, 16, 4, 2, '#ffd84d')
    .setPixel(14, 13, '#ffffff')
    .fillRect(14, 18, 4, 1, '#ccd1da')
    .fillRect(15, 19, 2, 1, '#90949d');
  return sprite.drawPicture(lock);
})();

/** Exit: a stairway climbing into light */
tiles.exit = (() => {
  const sprite = new Picture();
  const sky = ['#fffbe0', '#fff3b0', '#ffe6a0', '#cfe6f5', '#a9d3ee', '#86bfe4'];
  for (let y = 0; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++) {
      const distance = Math.hypot(x - 15.5, (y - 5) * 1.1),
        rayOffset =
          distance > 7 && Math.floor(((Math.atan2(y - 5, x - 15.5) + Math.PI) / Math.PI) * 9) % 2
            ? 3.5
            : 0;
      sprite.setPixel(x, y, sky[Math.min(5, Math.max(0, Math.floor((distance - rayOffset) / 4)))]);
    }
  const drawCloud = (x, y, scale = 1) =>
    sprite
      .fillEllipse(x, y + 1, 5 * scale, 3 * scale, '#b9cfe0')
      .fillEllipse(x, y, 5 * scale, 3 * scale, '#ffffff')
      .fillEllipse(x + 3 * scale, y - 2 * scale, 3 * scale, 2.6 * scale, '#ffffff');
  drawCloud(3, 15, 0.8);
  drawCloud(27, 13, 0.8);
  const steps = [
    [30, 13],
    [26, 11],
    [22, 9],
    [18.5, 7.4],
    [15.5, 6],
    [13, 5],
    [11, 4],
  ];
  steps.forEach(([y, halfWidth], i) => {
    y = Math.round(y);
    halfWidth = Math.round(halfWidth);
    const height = i ? Math.round(steps[i - 1][0]) - y : 2;
    sprite
      .fillRect(16 - halfWidth, y, 2 * halfWidth, height, '#d9b65a')
      .fillRect(16 - halfWidth, y, 2 * halfWidth, Math.max(1, height - 2), '#ffffff')
      .fillRect(16 - halfWidth, y + height - 1, 2 * halfWidth, 1, '#a97e25')
      .fillRect(15 - halfWidth, y, 1, height, '#a97e25')
      .fillRect(16 + halfWidth, y, 1, height, '#a97e25');
  });
  sprite.fillEllipse(15.5, 7, 5, 4, '#fffbe0').fillEllipse(15.5, 6, 3, 3, '#ffffff');
  drawCloud(1, 27);
  drawCloud(29, 26);
  return sprite;
})();

/** Water and lava: one seamless pattern, two palettes */
const createLiquid = (colors) => {
  const sprite = new Picture(),
    radiansPerPixel = (2 * Math.PI) / SPRITE_SIZE_PX;
  for (let y = 0; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++) {
      const angleX = x * radiansPerPixel,
        angleY = y * radiansPerPixel,
        wave =
          Math.sin(angleX + 1.3 * Math.sin(angleY + 0.6)) +
          Math.sin(2 * angleY + 1.1 * Math.sin(angleX + 2)) * 0.8 +
          Math.sin(angleX - 2 * angleY) * 0.35;
      const waveSize = Math.abs(wave);
      sprite.setPixel(x, y, colors[[1.05, 0.42, 0.13].filter((limit) => waveSize < limit).length]);
    }
  return sprite;
};
tiles.water = createLiquid(['#1c5a87', '#2874a6', '#3d93c4', '#9adcf0']);
tiles.lava = createLiquid(['#7d1a12', '#b8321a', '#e8661f', '#ffd65a']);

/** Water Gear: rowing boat */
cutouts.waterGear = (() => {
  const sprite = new Picture();
  sprite
    .fillPolygon(
      [
        [2, 13],
        [30, 13],
        [25, 24],
        [7, 24],
      ],
      '#aa8f4f'
    )
    .fillRect(4, 13, 24, 2, '#c6b377')
    .fillPolygon(
      [
        [5, 15],
        [27, 15],
        [25.5, 18],
        [6.5, 18],
      ],
      '#4a3900'
    );
  sprite
    .fillRect(10, 15, 3, 2, '#c6b377')
    .fillRect(19, 15, 3, 2, '#c6b377')
    .drawLine(7, 20, 25, 20, '#685001')
    .drawLine(8, 22, 24, 22, '#685001');
  sprite.drawOutline();
  const oar = new Picture()
    .drawLine(8, 5, 21, 26, '#e3d2a0')
    .drawLine(9, 5, 22, 26, '#aa8f4f')
    .fillPolygon(
      [
        [19, 22],
        [23, 21],
        [26, 28],
        [23, 30],
        [20, 27],
      ],
      '#e3d2a0'
    )
    .drawOutline();
  return sprite.drawPicture(oar);
})();

/** Sledgehammer (rules name: Dynamite) */
cutouts.sledgehammer = (() => {
  const sprite = new Picture();
  sprite
    .fillPolygon(
      [
        [2, 28],
        [21, 9],
        [23, 11],
        [4, 30],
      ],
      '#aa8f4f'
    )
    .drawLine(2, 27, 20, 9, '#c6b377')
    .fillPolygon(
      [
        [2, 28],
        [8, 22],
        [10, 24],
        [4, 30],
      ],
      '#5a2d24'
    )
    .drawOutline();
  const head = new Picture()
    .fillPolygon(
      [
        [12, 8],
        [18, 2],
        [30, 14],
        [24, 20],
      ],
      '#707070'
    )
    .fillPolygon(
      [
        [12, 8],
        [18, 2],
        [20, 4],
        [14, 10],
      ],
      '#90949d'
    )
    .fillPolygon(
      [
        [22, 18],
        [28, 12],
        [30, 14],
        [24, 20],
      ],
      '#555a62'
    )
    .drawLine(13, 7, 18, 2, '#ccd1da')
    .drawLine(18, 2, 29, 13, '#ccd1da')
    .drawLine(14, 9, 19, 4, '#3a3c42')
    .drawLine(22, 17, 27, 12, '#3a3c42')
    .drawOutline();
  return sprite.drawPicture(head);
})();

/** Hint: signpost */
cutouts.hint = (() => {
  const sprite = new Picture();
  sprite
    .fillRect(14, 18, 4, 12, '#685001')
    .fillRect(14, 18, 1, 12, '#aa8f4f')
    .fillRect(3, 4, 26, 15, '#aa8f4f')
    .fillRect(3, 4, 26, 1, '#c6b377')
    .fillRect(3, 4, 1, 15, '#c6b377')
    .fillRect(3, 18, 26, 1, '#685001')
    .fillRect(28, 5, 1, 14, '#685001')
    .drawOutline();
  const markColor = '#1b1c1f';
  sprite
    .fillRect(13, 6, 6, 2, markColor)
    .fillRect(12, 7, 2, 2, markColor)
    .fillRect(18, 7, 2, 4, markColor)
    .fillRect(16, 10, 3, 2, markColor)
    .fillRect(15, 11, 2, 3, markColor)
    .fillRect(15, 15, 2, 2, markColor);
  return sprite;
})();

/** the Guy: weary, one sprite per direction (left is right, mirrored) */
const GUY_COLORS = {
  boots: '#3d2f12',
  coat: '#7d4038',
  coatDark: '#55292a',
  coatLight: '#9c584b',
  greyHair: '#8a8078',
  hair: '#4b3a30',
  hairLight: '#6b5647',
  scarf: '#a58a42',
  scarfDark: '#75602a',
  skin: '#cf9f7a',
  skinDark: '#a67552',
  trousers: '#36405a',
  wrinkle: '#94644a',
};
const drawLegs = (sprite) =>
  sprite
    .fillRect(11, 26, 4, 3, GUY_COLORS.trousers)
    .fillRect(17, 26, 4, 3, GUY_COLORS.trousers)
    .fillRect(10, 29, 5, 2, GUY_COLORS.boots)
    .fillRect(17, 29, 5, 2, GUY_COLORS.boots);
const drawTorso = (sprite) =>
  sprite
    .fillRect(9, 17, 14, 10, GUY_COLORS.coat)
    .fillRect(7, 19, 3, 7, GUY_COLORS.coat)
    .fillRect(22, 19, 3, 7, GUY_COLORS.coatDark)
    .fillRect(7, 19, 1, 7, GUY_COLORS.coatLight)
    .fillRect(21, 18, 1, 9, GUY_COLORS.coatDark)
    .fillRect(7, 25, 3, 2, GUY_COLORS.skin)
    .fillRect(22, 25, 3, 2, GUY_COLORS.skinDark);
cutouts.guyDown = (() => {
  const sprite = new Picture(),
    colors = GUY_COLORS;
  drawLegs(sprite);
  drawTorso(sprite)
    .fillRect(15, 19, 2, 8, colors.coatDark)
    .fillRect(18, 22, 3, 3, colors.scarf)
    .setPixel(18, 22, colors.scarfDark)
    .setPixel(20, 24, colors.scarfDark);
  sprite
    .fillRect(10, 6, 12, 10, colors.skin)
    .fillRect(20, 7, 2, 9, colors.skinDark)
    .fillRect(10, 12, 12, 4, colors.hair)
    .fillRect(11, 16, 10, 1, colors.hair)
    .setPixel(12, 14, colors.greyHair)
    .setPixel(18, 15, colors.greyHair)
    .setPixel(15, 16, colors.greyHair)
    .fillRect(14, 14, 4, 1, colors.wrinkle)
    .fillRect(15, 11, 2, 1, colors.skinDark);
  sprite
    .fillRect(12, 9, 3, 1, colors.skinDark)
    .fillRect(17, 9, 3, 1, colors.skinDark)
    .fillRect(12, 10, 3, 1, INK)
    .fillRect(17, 10, 3, 1, INK)
    .fillRect(12, 11, 3, 1, colors.wrinkle)
    .fillRect(17, 11, 3, 1, colors.wrinkle)
    .setPixel(14, 7, colors.hair)
    .setPixel(13, 7, colors.hair)
    .setPixel(12, 8, colors.hair)
    .setPixel(11, 8, colors.hair)
    .setPixel(17, 7, colors.hair)
    .setPixel(18, 7, colors.hair)
    .setPixel(19, 8, colors.hair)
    .setPixel(20, 8, colors.hair);
  sprite
    .fillRect(10, 3, 12, 3, colors.hair)
    .fillRect(9, 5, 2, 7, colors.hair)
    .fillRect(21, 5, 2, 7, colors.hair)
    .fillRect(11, 3, 5, 1, colors.hairLight)
    .setPixel(12, 2, colors.hair)
    .setPixel(17, 2, colors.hair)
    .setPixel(20, 2, colors.hair)
    .setPixel(9, 9, colors.greyHair)
    .setPixel(22, 8, colors.greyHair)
    .setPixel(15, 6, colors.hair);
  sprite
    .fillRect(9, 17, 14, 2, colors.scarf)
    .fillRect(9, 18, 14, 1, colors.scarfDark)
    .fillRect(10, 18, 3, 5, colors.scarf)
    .fillRect(12, 18, 1, 5, colors.scarfDark);
  return sprite.drawOutline();
})();
cutouts.guyUp = (() => {
  const sprite = new Picture(),
    colors = GUY_COLORS;
  drawLegs(sprite);
  drawTorso(sprite)
    .fillRect(15, 20, 1, 7, colors.coatDark)
    .fillRect(11, 22, 3, 3, colors.scarf)
    .setPixel(11, 22, colors.scarfDark)
    .setPixel(13, 24, colors.scarfDark);
  sprite
    .fillRect(10, 3, 12, 13, colors.hair)
    .fillRect(9, 5, 14, 9, colors.hair)
    .fillRect(11, 3, 5, 1, colors.hairLight)
    .drawLine(12, 6, 12, 11, colors.hairLight)
    .drawLine(16, 5, 16, 9, colors.hairLight)
    .drawLine(19, 8, 19, 13, colors.hairLight)
    .setPixel(14, 12, colors.greyHair)
    .setPixel(20, 6, colors.greyHair)
    .setPixel(11, 9, colors.greyHair)
    .setPixel(12, 2, colors.hair)
    .setPixel(17, 2, colors.hair)
    .setPixel(20, 2, colors.hair)
    .fillRect(13, 16, 6, 1, colors.skinDark);
  sprite.fillRect(9, 17, 14, 2, colors.scarf).fillRect(9, 18, 14, 1, colors.scarfDark);
  return sprite.drawOutline();
})();
cutouts.guyRight = (() => {
  const sprite = new Picture(),
    colors = GUY_COLORS;
  sprite
    .fillPolygon(
      [
        [11, 25],
        [16, 25],
        [11, 30],
        [7, 29],
      ],
      '#283047'
    )
    .fillPolygon(
      [
        [15, 25],
        [20, 25],
        [24, 29],
        [20, 30],
      ],
      colors.trousers
    )
    .fillRect(5, 27, 3, 2, colors.boots)
    .fillRect(6, 29, 4, 1, colors.boots)
    .fillRect(20, 29, 6, 2, colors.boots)
    .setPixel(25, 28, colors.boots);
  sprite
    .fillRect(10, 17, 11, 10, colors.coat)
    .fillRect(10, 18, 1, 9, colors.coatLight)
    .fillRect(20, 18, 1, 9, colors.coatDark)
    .fillRect(13, 19, 4, 7, colors.coatLight)
    .fillRect(16, 19, 1, 7, colors.coatDark)
    .fillRect(14, 25, 3, 2, colors.skin);
  sprite
    .fillRect(12, 6, 10, 10, colors.skin)
    .fillRect(22, 10, 2, 2, colors.skin)
    .setPixel(23, 12, colors.skinDark)
    .fillRect(15, 12, 7, 4, colors.hair)
    .fillRect(16, 16, 6, 1, colors.hair)
    .fillRect(20, 13, 2, 1, colors.wrinkle)
    .setPixel(17, 14, colors.greyHair)
    .setPixel(20, 15, colors.greyHair)
    .fillRect(18, 9, 3, 1, colors.skinDark)
    .fillRect(19, 10, 2, 1, INK)
    .fillRect(19, 11, 2, 1, colors.wrinkle)
    .fillRect(18, 8, 2, 1, colors.hair)
    .fillRect(20, 7, 2, 1, colors.hair);
  sprite
    .fillRect(10, 3, 11, 3, colors.hair)
    .fillRect(9, 5, 6, 8, colors.hair)
    .fillRect(10, 13, 5, 3, colors.hair)
    .fillRect(12, 3, 5, 1, colors.hairLight)
    .fillRect(13, 9, 2, 3, colors.skinDark)
    .setPixel(11, 2, colors.hair)
    .setPixel(16, 2, colors.hair)
    .setPixel(21, 5, colors.hair)
    .setPixel(11, 8, colors.greyHair)
    .setPixel(12, 12, colors.greyHair);
  sprite
    .fillRect(10, 17, 12, 2, colors.scarf)
    .fillRect(10, 18, 12, 1, colors.scarfDark)
    .fillRect(8, 18, 3, 4, colors.scarf)
    .fillRect(8, 21, 3, 1, colors.scarfDark);
  return sprite.drawOutline();
})();
cutouts.guyLeft = (() => {
  const sprite = new Picture();
  for (let y = 0; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++)
      cutouts.guyRight.data.copy(
        sprite.data,
        (y * SPRITE_SIZE_PX + x) * 4,
        (y * SPRITE_SIZE_PX + 31 - x) * 4,
        (y * SPRITE_SIZE_PX + 32 - x) * 4
      );
  return sprite;
})();

/** the Guy in the boat (his Water Gear), one sprite per direction */
const BOAT_COLORS = {
  foam: '#9adcf0',
  oar: '#e3d2a0',
  wood: '#aa8f4f',
  woodDark: '#685001',
  woodDarkest: '#4a3900',
  woodLight: '#c6b377',
};
const createUpperBody = (guy) => {
  const sprite = new Picture().drawPicture(guy, 0, -1);
  for (let y = 23; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++) sprite.setPixel(x, y, null);
  return sprite;
};
const createBoatEnd = (guy, isBow) => {
  const sprite = new Picture();
  sprite
    .fillPolygon(
      [
        [4, 19],
        [28, 19],
        [27, 23],
        [5, 23],
      ],
      BOAT_COLORS.woodDarkest
    )
    .drawOutline();
  sprite.drawPicture(createUpperBody(guy));
  const hull = new Picture()
    .fillPolygon(
      [
        [3, 21],
        [29, 21],
        [25, 28],
        [19, 30],
        [13, 30],
        [7, 28],
      ],
      BOAT_COLORS.wood
    )
    .fillRect(3, 21, 26, 2, BOAT_COLORS.woodLight)
    .drawLine(6, 25, 25, 25, BOAT_COLORS.woodDark)
    .drawLine(8, 28, 23, 28, BOAT_COLORS.woodDark);
  if (isBow)
    hull.fillRect(15, 21, 2, 9, BOAT_COLORS.woodDark).fillRect(15, 21, 1, 9, BOAT_COLORS.woodLight);
  hull.drawOutline();
  sprite.drawPicture(hull);
  const oars = new Picture()
    .drawLine(3, 20, 0, 26, BOAT_COLORS.oar)
    .drawLine(28, 20, 31, 26, BOAT_COLORS.oar);
  return sprite.drawPicture(oars).drawLine(6, 31, 25, 31, BOAT_COLORS.foam);
};
cutouts.boatDown = createBoatEnd(cutouts.guyDown, true);
cutouts.boatUp = createBoatEnd(cutouts.guyUp, false);
cutouts.boatRight = (() => {
  const sprite = new Picture().drawPicture(createUpperBody(cutouts.guyRight), -1, 0);
  const hull = new Picture()
    .fillPolygon(
      [
        [1, 21],
        [31, 20],
        [26, 29],
        [5, 29],
      ],
      BOAT_COLORS.wood
    )
    .fillPolygon(
      [
        [1, 21],
        [31, 20],
        [30, 22],
        [2, 23],
      ],
      BOAT_COLORS.woodLight
    )
    .drawLine(4, 25, 27, 25, BOAT_COLORS.woodDark)
    .drawLine(5, 27, 26, 27, BOAT_COLORS.woodDark)
    .drawOutline();
  sprite.drawPicture(hull);
  const oar = new Picture()
    .drawLine(16, 18, 8, 28, BOAT_COLORS.oar)
    .drawLine(17, 18, 9, 28, BOAT_COLORS.wood)
    .fillPolygon(
      [
        [7, 26],
        [11, 27],
        [8, 31],
        [5, 30],
      ],
      BOAT_COLORS.oar
    )
    .drawOutline();
  return sprite.drawPicture(oar).drawLine(12, 31, 25, 31, BOAT_COLORS.foam);
})();
const mirror = (sprite) => {
  const mirrored = new Picture();
  for (let y = 0; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++)
      sprite.data.copy(
        mirrored.data,
        (y * SPRITE_SIZE_PX + x) * 4,
        (y * SPRITE_SIZE_PX + 31 - x) * 4,
        (y * SPRITE_SIZE_PX + 32 - x) * 4
      );
  return mirrored;
};
cutouts.boatLeft = mirror(cutouts.boatRight);

/** Lava Gear: a steel hovercraft, floating on ripples of force */
const STEEL_COLORS = {
  base: '#98a1ae',
  dark: '#666e7a',
  darkest: '#3d434d',
  highlight: '#eef2f6',
  light: '#ccd3dc',
};
const RIPPLE_WAVE = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1];
const drawRipple = (sprite, y, x0, x1, color) => {
  for (let x = x0; x <= x1; x++) sprite.setPixel(x, y + RIPPLE_WAVE[(x + y) % 10], color);
};
const createRipples = (x0, x1) => {
  const sprite = new Picture();
  drawRipple(sprite, 27, x0 + 1, x1 - 1, '#f4fbff');
  drawRipple(sprite, 30, x0 + 6, x1 - 6, '#a9d8f0');
  return sprite;
};
const createFan = (centerX, centerY, radius) =>
  new Picture()
    .fillEllipse(centerX, centerY, radius, radius, STEEL_COLORS.dark)
    .fillEllipse(centerX, centerY, radius - 1.4, radius - 1.4, STEEL_COLORS.darkest)
    .drawLine(
      centerX - radius + 2,
      centerY - radius + 3,
      centerX + radius - 2,
      centerY + radius - 3,
      STEEL_COLORS.light
    )
    .drawLine(
      centerX + radius - 3,
      centerY - radius + 2,
      centerX - radius + 3,
      centerY + radius - 2,
      STEEL_COLORS.light
    )
    .drawLine(
      centerX - radius + 3,
      centerY - radius + 3,
      centerX + radius - 2,
      centerY + radius - 2,
      STEEL_COLORS.base
    )
    .fillEllipse(centerX, centerY, 1.5, 1.5, STEEL_COLORS.highlight)
    .drawOutline();
const drawRivets = (sprite, xs, y) =>
  xs.forEach((x) => sprite.setPixel(x, y, STEEL_COLORS.darkest));
cutouts.lavaGear = (() => {
  const hull = new Picture()
    .fillPolygon(
      [
        [2, 15],
        [31, 15],
        [27, 24],
        [5, 24],
      ],
      STEEL_COLORS.base
    )
    .fillPolygon(
      [
        [2, 15],
        [31, 15],
        [30, 17],
        [3, 17],
      ],
      STEEL_COLORS.highlight
    )
    .fillPolygon(
      [
        [6, 17],
        [27, 17],
        [25, 19],
        [8, 19],
      ],
      STEEL_COLORS.darkest
    )
    .drawLine(6, 22, 26, 22, STEEL_COLORS.dark);
  drawRivets(hull, [9, 15, 21], 21);
  const windshield = new Picture()
    .fillPolygon(
      [
        [19, 15],
        [23, 9],
        [25, 9],
        [24, 15],
      ],
      '#a9d3ee'
    )
    .drawLine(23, 9, 25, 9, STEEL_COLORS.highlight)
    .drawOutline();
  return new Picture()
    .drawPicture(createFan(8, 9, 7))
    .drawPicture(createRipples(3, 28))
    .drawPicture(hull.drawOutline())
    .drawPicture(windshield);
})();

/** the Guy in the hovercraft, one sprite per direction */
const createHovercraftRider = (guy) => {
  const sprite = createUpperBody(guy);
  for (let y = 21; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++) sprite.setPixel(x, y, null);
  return sprite;
};
const createHovercraftEnd = (guy) => {
  const hull = new Picture()
    .fillPolygon(
      [
        [2, 18],
        [30, 18],
        [26, 24],
        [6, 24],
      ],
      STEEL_COLORS.base
    )
    .fillRect(2, 18, 28, 2, STEEL_COLORS.highlight)
    .drawLine(6, 22, 26, 22, STEEL_COLORS.dark);
  return {
    back: new Picture()
      .fillPolygon(
        [
          [4, 16],
          [28, 16],
          [27, 20],
          [5, 20],
        ],
        STEEL_COLORS.darkest
      )
      .drawOutline()
      .drawPicture(createHovercraftRider(guy))
      .drawPicture(createRipples(4, 27)),
    hull,
  };
};
cutouts.hovercraftDown = (() => {
  const { back, hull } = createHovercraftEnd(cutouts.guyDown);
  return back.drawPicture(
    hull.fillRect(7, 20, 3, 2, '#ffd65a').fillRect(22, 20, 3, 2, '#ffd65a').drawOutline()
  );
})();
cutouts.hovercraftUp = (() => {
  const { back, hull } = createHovercraftEnd(cutouts.guyUp);
  return back.drawPicture(hull.drawOutline()).drawPicture(createFan(15.5, 18, 6.5));
})();
cutouts.hovercraftRight = (() => {
  const sideFan = new Picture()
    .fillRect(1, 4, 5, 13, STEEL_COLORS.base)
    .fillRect(1, 4, 1, 13, STEEL_COLORS.light)
    .fillRect(5, 4, 1, 13, STEEL_COLORS.dark)
    .fillRect(2, 10, 3, 2, STEEL_COLORS.darkest)
    .drawLine(3, 5, 3, 15, STEEL_COLORS.darkest)
    .drawOutline();
  const hull = new Picture()
    .fillPolygon(
      [
        [1, 18],
        [31, 17],
        [27, 24],
        [4, 24],
      ],
      STEEL_COLORS.base
    )
    .fillPolygon(
      [
        [1, 18],
        [31, 17],
        [30, 19],
        [2, 20],
      ],
      STEEL_COLORS.highlight
    )
    .drawLine(4, 22, 27, 22, STEEL_COLORS.dark);
  drawRivets(hull, [7, 13, 19, 25], 21);
  return new Picture()
    .drawPicture(createHovercraftRider(cutouts.guyRight), 1, 0)
    .drawPicture(sideFan)
    .drawPicture(createRipples(3, 28))
    .drawPicture(hull.drawOutline());
})();
cutouts.hovercraftLeft = mirror(cutouts.hovercraftRight);

/** Conveyor belt: drawn running up, then turned */
const turn = (sprite, quarterTurns) => {
  let turned = sprite;
  for (let turnIndex = 0; turnIndex < quarterTurns; turnIndex++) {
    const next = new Picture();
    for (let y = 0; y < SPRITE_SIZE_PX; y++)
      for (let x = 0; x < SPRITE_SIZE_PX; x++)
        turned.data.copy(
          next.data,
          (x * SPRITE_SIZE_PX + 31 - y) * 4,
          (y * SPRITE_SIZE_PX + x) * 4,
          (y * SPRITE_SIZE_PX + x) * 4 + 4
        );
    turned = next;
  }
  return turned;
};
const conveyor = (() => {
  const sprite = new Picture().fillRect(0, 0, SPRITE_SIZE_PX, SPRITE_SIZE_PX, '#5f646e');
  for (let y = 0; y < SPRITE_SIZE_PX; y += 8)
    sprite.fillRect(3, y, 26, 1, '#474b54').fillRect(3, y + 1, 26, 1, '#757b86');
  for (const chevronTop of [3, 19])
    for (let i = 0; i < 9; i++)
      sprite
        .fillRect(15 - i, chevronTop + i, 1, 4, '#f0c24a')
        .fillRect(16 + i, chevronTop + i, 1, 4, '#f0c24a');
  sprite
    .fillRect(0, 0, 3, SPRITE_SIZE_PX, '#90949d')
    .fillRect(0, 0, 1, SPRITE_SIZE_PX, '#ccd1da')
    .fillRect(2, 0, 1, SPRITE_SIZE_PX, '#1b1c1f')
    .fillRect(29, 0, 3, SPRITE_SIZE_PX, '#90949d')
    .fillRect(29, 0, 1, SPRITE_SIZE_PX, '#1b1c1f')
    .fillRect(31, 0, 1, SPRITE_SIZE_PX, '#555a62');
  return sprite;
})();
tiles.conveyorUp = conveyor;
tiles.conveyorRight = turn(conveyor, 1);
tiles.conveyorDown = turn(conveyor, 2);
tiles.conveyorLeft = turn(conveyor, 3);

/** Ice: its streaks wrap around the edges, so Tiles join without a seam. */
tiles.ice = (() => {
  const sprite = new Picture().fillRect(0, 0, SPRITE_SIZE_PX, SPRITE_SIZE_PX, '#b4dcee'),
    setWrappedPixel = (x, y, color) =>
      sprite.setPixel(
        ((x % SPRITE_SIZE_PX) + SPRITE_SIZE_PX) % SPRITE_SIZE_PX,
        ((y % SPRITE_SIZE_PX) + SPRITE_SIZE_PX) % SPRITE_SIZE_PX,
        color
      );
  for (const [x, y, length, color] of [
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
    for (let i = 0; i <= length; i++) setWrappedPixel(x + i, y - i, color);
  return sprite;
})();

/** Ice corners: a stone brace fills one corner, and its steel rail turns a slide 90 degrees. */
const getBraceColor = (x, y, isRight, isBottom) => {
  const railDistance = 21,
    distance = (isRight ? 31 - x : x) + (isBottom ? 31 - y : y);
  const bands = [
    [distance > railDistance + 2, null],
    [distance > railDistance + 1, INK],
    [distance > railDistance - 1, isRight && isBottom ? '#ffffff' : '#ccd1da'],
    [distance > railDistance - 3, '#90949d'],
    [distance > railDistance - 4, INK],
    [y < 3 && !isBottom, '#90949d'],
    [x < 3 && !isRight, '#90949d'],
    [y > 28 && isBottom, '#3a3c42'],
    [x > 28 && isRight, '#3a3c42'],
    [true, '#707070'],
  ];
  return bands.find(([applies]) => applies)[1];
};
const createIceCorner = (isRight, isBottom) => {
  const sprite = new Picture().drawPicture(tiles.ice);
  for (let y = 0; y < SPRITE_SIZE_PX; y++)
    for (let x = 0; x < SPRITE_SIZE_PX; x++) {
      const color = getBraceColor(x, y, isRight, isBottom);
      if (color) sprite.setPixel(x, y, color);
    }
  return sprite;
};
tiles.iceCornerTopLeft = createIceCorner(false, false);
tiles.iceCornerTopRight = createIceCorner(true, false);
tiles.iceCornerBottomLeft = createIceCorner(false, true);
tiles.iceCornerBottomRight = createIceCorner(true, true);
tiles.void = new Picture().fillRect(0, 0, SPRITE_SIZE_PX, SPRITE_SIZE_PX, '#000000');
const voidDust = new Picture()
  .drawPicture(tiles.void)
  .fillRect(19, 11, 1, 1, '#8d8a80')
  .setPixel(18, 12, '#3c3a36')
  .setPixel(17, 13, '#1f1e1c');

/** One boot shape for both pairs. */
const createBoot = (base, light, dark) =>
  new Picture()
    .fillRect(8, 4, 9, 15, base)
    .fillPolygon(
      [
        [8, 15],
        [17, 15],
        [27, 20],
        [27, 25],
        [8, 25],
      ],
      base
    )
    .fillRect(8, 4, 9, 2, light)
    .fillRect(8, 6, 1, 18, light)
    .drawLine(17, 15, 26, 20, light)
    .fillRect(15, 6, 2, 9, dark);
cutouts.workBoots = (() => {
  const sprite = createBoot('#b8803c', '#dcaa62', '#8a5a22');
  for (const y of [8, 11, 14]) sprite.fillRect(12, y, 5, 1, '#f1e3c0');
  sprite
    .fillRect(7, 25, 21, 3, '#3d2f12')
    .fillRect(7, 25, 21, 1, '#685001')
    .fillRect(22, 20, 5, 4, '#90949d')
    .fillRect(22, 20, 5, 1, '#ccd1da');
  sprite.drawOutline();
  const back = new Picture().drawPicture(sprite, 3, 1),
    shadedBack = new Picture().drawPicture(back, 0, 0);
  for (let i = 0; i < shadedBack.data.length; i += 4)
    for (let channel = 0; channel < 3; channel++) shadedBack.data[i + channel] *= 0.65;
  return new Picture().drawPicture(shadedBack, 0, -1).drawPicture(sprite, -4, 2);
})();

/** Ice boot: a fur-topped winter boot on long steel spikes */
cutouts.iceBoots = (() => {
  const sprite = new Picture().drawPicture(createBoot('#3f6fa8', '#7fb0dc', '#274a75'), 0, -2);
  sprite
    .fillRect(6, 1, 13, 5, '#f4f1ea')
    .fillRect(6, 5, 13, 1, '#c9c4b8')
    .setPixel(8, 3, '#c9c4b8')
    .setPixel(12, 2, '#c9c4b8')
    .setPixel(16, 3, '#c9c4b8');
  for (const y of [9, 12]) sprite.fillRect(12, y, 5, 1, '#f4f1ea');
  sprite.fillRect(6, 22, 22, 3, '#555a62').fillRect(6, 22, 22, 1, '#ccd1da');
  for (const x of [6, 12, 18, 24])
    sprite
      .fillPolygon(
        [
          [x, 25],
          [x + 4, 25],
          [x + 2, 31],
        ],
        '#eef1f6'
      )
      .setPixel(x + 2, 26, '#90949d')
      .setPixel(x + 2, 27, '#90949d');
  return sprite.drawOutline();
})();
cutouts.grapplingHook = (() => {
  const rope = new Picture();
  rope.fillEllipse(11, 23, 8, 6, '#c9a566').fillEllipse(11, 23, 5, 3, null);
  for (let i = 0; i < 26; i += 2) {
    const angle = (i / 26) * 2 * Math.PI;
    rope.setPixel(11 + 6.6 * Math.cos(angle), 23 + 4.6 * Math.sin(angle), '#7d5f2c');
  }
  rope.drawOutline();
  const ropeEnd = new Picture()
    .drawLine(17, 21, 21, 16, '#c9a566')
    .drawLine(18, 21, 22, 16, '#7d5f2c')
    .drawOutline();
  const hook = new Picture()
    .drawLine(20, 17, 20, 5, '#90949d')
    .drawLine(21, 17, 21, 5, '#555a62')
    .fillRect(19, 15, 4, 3, '#707070')
    .drawLine(20, 5, 14, 3, '#ccd1da')
    .drawLine(20, 6, 14, 4, '#90949d')
    .drawLine(14, 3, 11, 7, '#ccd1da')
    .drawLine(14, 4, 12, 8, '#90949d')
    .drawLine(11, 7, 11, 11, '#ccd1da')
    .drawLine(12, 8, 12, 10, '#90949d')
    .drawLine(21, 5, 26, 3, '#ccd1da')
    .drawLine(21, 6, 26, 4, '#90949d')
    .drawLine(26, 3, 29, 7, '#90949d')
    .drawLine(26, 4, 28, 8, '#555a62')
    .drawLine(29, 7, 29, 11, '#90949d')
    .drawLine(28, 8, 28, 10, '#555a62')
    .drawLine(20, 6, 18, 11, '#ccd1da')
    .drawLine(18, 11, 18, 13, '#ccd1da')
    .drawOutline();
  return new Picture().drawPicture(rope).drawPicture(ropeEnd).drawPicture(hook);
})();

/** One canister shape for both; the color and the label's icon tell them apart. */
const createCanister = ([light, base, dark], drawIcon) => {
  const sprite = new Picture();
  sprite
    .fillRect(8, 10, 14, 19, base)
    .fillRect(9, 8, 12, 2, base)
    .fillRect(8, 10, 2, 18, light)
    .fillRect(20, 10, 2, 19, dark)
    .fillRect(8, 28, 14, 2, '#555a62')
    .fillRect(12, 5, 6, 3, '#555a62')
    .fillRect(12, 5, 6, 1, '#ccd1da')
    .fillRect(10, 13, 10, 12, '#f4f1ea')
    .drawOutline();
  drawIcon(sprite);
  const hose = new Picture()
    .fillRect(8, 2, 12, 2, '#3a3c42')
    .fillRect(6, 1, 4, 2, '#3a3c42')
    .drawLine(18, 6, 25, 7, '#3a3c42')
    .drawLine(25, 7, 27, 11, '#3a3c42')
    .drawLine(27, 11, 27, 18, '#3a3c42')
    .drawLine(26, 11, 26, 18, '#3a3c42')
    .fillPolygon(
      [
        [25, 18],
        [29, 18],
        [31, 25],
        [24, 25],
      ],
      '#26282d'
    )
    .fillRect(24, 24, 7, 1, '#90949d')
    .drawOutline();
  return sprite.drawPicture(hose);
};
cutouts.extinguisher = createCanister(['#ee7a6d', '#c8352e', '#7a1b1c'], (sprite) =>
  sprite
    .fillEllipse(14.5, 20, 3.4, 3.4, '#2f6fc4')
    .fillPolygon(
      [
        [14.5, 13.5],
        [18, 19],
        [11.5, 19],
      ],
      '#2f6fc4'
    )
    .fillRect(13, 19, 1, 3, '#a9d3ee')
);
cutouts.flamethrower = createCanister(['#d6f0fb', '#86c5e6', '#4584a8'], (sprite) =>
  sprite
    .fillPolygon(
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
    .fillPolygon(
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
cutouts.map = (() => {
  const sprite = new Picture();
  sprite
    .fillPolygon(
      [
        [2, 7],
        [11, 4],
        [11, 25],
        [2, 28],
      ],
      '#ead9a8'
    )
    .fillPolygon(
      [
        [11, 4],
        [21, 7],
        [21, 28],
        [11, 25],
      ],
      '#cdb87e'
    )
    .fillPolygon(
      [
        [21, 7],
        [30, 4],
        [30, 25],
        [21, 28],
      ],
      '#ead9a8'
    );
  sprite.drawOutline();
  sprite
    .drawLine(5, 22, 8, 18, '#8a6500')
    .drawLine(10, 17, 13, 18, '#8a6500')
    .drawLine(15, 19, 18, 16, '#8a6500')
    .drawLine(20, 14, 22, 13, '#8a6500')
    .drawLine(24, 9, 28, 13, '#c8352e')
    .drawLine(24, 10, 27, 13, '#c8352e')
    .drawLine(28, 9, 24, 13, '#c8352e')
    .drawLine(28, 10, 25, 13, '#c8352e')
    .fillEllipse(6, 12, 2, 2, '#4f9e4a')
    .fillEllipse(16, 11, 2, 2, '#4f9e4a')
    .drawLine(23, 21, 28, 19, '#3d93c4')
    .drawLine(23, 23, 28, 21, '#3d93c4');
  return sprite;
})();
cutouts.creatureSense = (() => {
  const sprite = new Picture(),
    base = '#d8622a',
    light = '#f7a266',
    dark = '#8f3512';
  sprite
    .fillRect(14, 3, 4, 3, dark)
    .fillEllipse(15.5, 13, 8, 8, base)
    .fillRect(8, 13, 16, 9, base)
    .fillRect(5, 22, 22, 3, base)
    .fillRect(5, 22, 22, 1, light)
    .fillRect(5, 24, 22, 1, dark)
    .fillEllipse(12, 12, 3, 5, light)
    .fillRect(9, 13, 2, 8, light)
    .fillRect(21, 12, 3, 10, dark)
    .fillEllipse(15.5, 27, 3, 2.5, dark);
  sprite.drawOutline();
  sprite.fillRect(15, 11, 2, 6, '#fff3b0').fillRect(15, 19, 2, 2, '#fff3b0');
  for (const [x0, y0, x1, y1] of [
    [3, 7, 1, 11],
    [1, 11, 2, 15],
    [28, 7, 30, 11],
    [30, 11, 29, 15],
  ])
    sprite.drawLine(x0, y0, x1, y1, '#c8352e');
  return sprite;
})();
cutouts.collectibleSense = (() => {
  const sprite = new Picture();
  sprite
    .fillRect(13, 1, 6, 4, '#aa8f4f')
    .fillEllipse(15.5, 17, 13, 13, '#aa8f4f')
    .fillEllipse(15, 16.5, 11.6, 11.6, '#e0c67c')
    .fillEllipse(15.5, 17, 10, 10, '#f4f1ea');
  sprite.drawOutline();
  for (const [x, y] of [
    [15, 8],
    [15, 24],
    [7, 16],
    [23, 16],
  ])
    sprite.fillRect(x, y, 2, 2, '#90949d');
  sprite
    .fillPolygon(
      [
        [23, 9],
        [18, 19.5],
        [13, 14.5],
      ],
      '#e0ae1c'
    )
    .fillPolygon(
      [
        [8, 25],
        [18, 19.5],
        [13, 14.5],
      ],
      '#555a62'
    )
    .drawLine(22, 10, 15, 16, '#ffee9c')
    .fillEllipse(15.5, 17, 1.6, 1.6, INK);
  return sprite;
})();

const isSamePixel = ([x0, y0], [x1, y1]) => x0 === x1 && y0 === y1;
/** @returns whether the middle pixel only fills the corner of a diagonal step */
const isCornerPixel = (before, middle, after) =>
  Math.abs(before[0] - after[0]) === 1 &&
  Math.abs(before[1] - after[1]) === 1 &&
  (middle[0] === after[0] || middle[1] === after[1]);
/** @returns the pixels along a curve, one pixel thick all the way */
const tracePixels = (getPoint) => {
  const pixels = [];
  for (let i = 0; i <= 3000; i++) {
    const next = getPoint(i / 3000).map(Math.round);
    const last = pixels.at(-1);
    if (last && isSamePixel(last, next)) continue;
    if (pixels.length > 1 && isCornerPixel(pixels.at(-2), last, next)) pixels.pop();
    pixels.push(next);
  }
  return pixels;
};

/** Worry: a comic-strip squiggle. Drawn heading right; turned in code */
const createSquiggle = (getPoint, marks = []) => {
  const sprite = new Picture(),
    pixels = tracePixels(getPoint);
  for (const [x, y] of pixels) sprite.setPixel(x, y, INK).setPixel(x + 1, y, INK);
  const highlighted = new Picture();
  for (const [x, y] of pixels)
    highlighted.setPixel(x, y + 1, '#a88be6').setPixel(x + 1, y + 1, '#a88be6');
  highlighted.drawPicture(sprite);
  for (const mark of marks) highlighted.drawLine(...mark, INK);
  return highlighted;
};
const TAU = 2 * Math.PI;
cutouts.worryFrame1 = createSquiggle((progress) => {
  const angle = (progress * 3 - 0.25) * TAU;
  return [4 + 22 * progress + 4.2 * Math.cos(angle), 15 - (4 + 3 * progress) * Math.sin(angle)];
});
cutouts.worryFrame2 = createSquiggle((progress) => {
  const angle = (progress * 3 - 0.25) * TAU;
  return [2 + 24 * progress + 3.6 * Math.cos(angle), 15 - (1.5 + 3.5 * progress) * Math.sin(angle)];
});
cutouts.worrySplat = createSquiggle(
  (progress) => {
    const angle = (progress * 3 - 0.25) * TAU;
    return [25 + 4.4 * Math.sin(angle), 5 + 21 * progress + 4.4 * Math.cos(angle)];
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
const GRUDGE_COLORS = { base: '#7a5f55', dark: '#4f3a35', light: '#a98a7a' };
const createBoulder = () =>
  new Picture()
    .fillPolygon(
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
      GRUDGE_COLORS.base
    )
    .fillPolygon(
      [
        [3, 20],
        [6, 9],
        [13, 4],
        [20, 5],
        [12, 8],
        [7, 14],
      ],
      GRUDGE_COLORS.light
    )
    .fillPolygon(
      [
        [27, 11],
        [30, 20],
        [29, 28],
        [18, 28],
        [25, 22],
      ],
      GRUDGE_COLORS.dark
    );
const drawMoss = (sprite) =>
  sprite.fillRect(12, 6, 3, 1, '#6f8a4a').fillRect(9, 8, 3, 1, '#6f8a4a');
cutouts.grudgeDown = (() => {
  const sprite = createBoulder();
  sprite
    .fillRect(2, 21, 7, 8, GRUDGE_COLORS.base)
    .fillRect(2, 21, 7, 1, GRUDGE_COLORS.light)
    .fillRect(2, 21, 1, 8, GRUDGE_COLORS.light)
    .fillRect(23, 21, 7, 8, GRUDGE_COLORS.dark)
    .fillRect(23, 21, 7, 1, GRUDGE_COLORS.base)
    .drawOutline();
  sprite
    .fillPolygon(
      [
        [7, 13],
        [15, 16],
        [15, 18],
        [7, 16],
      ],
      INK
    )
    .fillPolygon(
      [
        [25, 13],
        [17, 16],
        [17, 18],
        [25, 16],
      ],
      INK
    )
    .fillRect(10, 16, 4, 3, INK)
    .fillRect(18, 16, 4, 3, INK)
    .fillRect(11, 17, 2, 1, '#ff8a3c')
    .fillRect(19, 17, 2, 1, '#ff8a3c')
    .fillRect(12, 23, 8, 1, INK)
    .setPixel(11, 24, INK)
    .setPixel(20, 24, INK)
    .drawLine(17, 6, 19, 9, GRUDGE_COLORS.dark)
    .drawLine(19, 9, 18, 12, GRUDGE_COLORS.dark);
  return drawMoss(sprite);
})();
cutouts.grudgeUp = (() => {
  const sprite = createBoulder();
  sprite
    .fillRect(1, 20, 5, 8, GRUDGE_COLORS.base)
    .fillRect(1, 20, 5, 1, GRUDGE_COLORS.light)
    .fillRect(26, 20, 5, 8, GRUDGE_COLORS.dark)
    .drawOutline();
  sprite
    .drawLine(15, 6, 13, 11, GRUDGE_COLORS.dark)
    .drawLine(13, 11, 17, 16, GRUDGE_COLORS.dark)
    .drawLine(17, 16, 15, 22, GRUDGE_COLORS.dark)
    .drawLine(17, 16, 22, 18, GRUDGE_COLORS.dark)
    .drawLine(13, 11, 8, 13, GRUDGE_COLORS.dark)
    .fillRect(8, 21, 4, 1, GRUDGE_COLORS.dark)
    .fillRect(18, 24, 5, 1, INK);
  return drawMoss(sprite).fillRect(20, 9, 3, 1, '#6f8a4a').fillRect(10, 17, 3, 1, '#6f8a4a');
})();
cutouts.grudgeRight = (() => {
  const sprite = new Picture()
    .fillPolygon(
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
      GRUDGE_COLORS.base
    )
    .fillPolygon(
      [
        [2, 22],
        [6, 11],
        [14, 5],
        [21, 6],
        [12, 9],
        [6, 16],
      ],
      GRUDGE_COLORS.light
    )
    .fillPolygon(
      [
        [2, 28],
        [4, 24],
        [16, 25],
        [27, 28],
      ],
      GRUDGE_COLORS.dark
    );
  sprite.drawOutline();
  const fist = new Picture()
    .fillRect(18, 21, 11, 7, GRUDGE_COLORS.base)
    .fillRect(18, 21, 11, 1, GRUDGE_COLORS.light)
    .fillRect(18, 27, 11, 1, GRUDGE_COLORS.dark)
    .fillRect(26, 23, 1, 3, GRUDGE_COLORS.dark)
    .drawOutline();
  sprite
    .drawPicture(fist)
    .fillPolygon(
      [
        [18, 11],
        [29, 15],
        [29, 17],
        [18, 14],
      ],
      INK
    )
    .fillRect(23, 15, 5, 3, INK)
    .fillRect(25, 16, 2, 1, '#ff8a3c')
    .fillRect(24, 20, 5, 1, INK)
    .drawLine(11, 10, 13, 15, GRUDGE_COLORS.dark)
    .drawLine(13, 15, 10, 19, GRUDGE_COLORS.dark);
  return drawMoss(sprite);
})();
cutouts.grudgeLeft = mirror(cutouts.grudgeRight);

/** Envy: a floating, coveting green eye */
const ENVY_COLORS = { base: '#4f9a3c', dark: '#2a5e27', light: '#93d060' };
const createEnvy = (tails, center, gazeX, gazeY, lid) => {
  const sprite = new Picture();
  for (const tail of tails) sprite.fillPolygon(tail, ENVY_COLORS.dark);
  const [centerX, centerY] = center;
  sprite
    .fillEllipse(centerX, centerY, 10, 10, ENVY_COLORS.base)
    .fillEllipse(centerX - 1.5, centerY - 2, 7.5, 7, ENVY_COLORS.light)
    .fillEllipse(centerX, centerY + 0.5, 8.6, 8.2, ENVY_COLORS.base);
  sprite.drawOutline();
  if (lid !== 'up') {
    sprite
      .fillEllipse(centerX + gazeX * 0.4, centerY + gazeY * 0.4 + 0.5, 7, 5.4, INK)
      .fillEllipse(centerX + gazeX * 0.4, centerY + gazeY * 0.4 + 0.5, 6, 4.5, '#f6f3c8')
      .fillEllipse(centerX + gazeX, centerY + gazeY + 0.5, 3.4, 4, '#d6a400')
      .fillEllipse(centerX + gazeX, centerY + gazeY + 0.5, 1.2, 3.6, INK)
      .setPixel(centerX + gazeX - 1, centerY + gazeY - 1, '#ffffff');
    for (let i = -7; i <= 7; i++)
      sprite.fillRect(
        Math.round(centerX + gazeX * 0.4 + i),
        Math.round(centerY + gazeY * 0.4 - 6),
        1,
        4,
        ENVY_COLORS.dark
      );
  } else {
    sprite
      .fillEllipse(centerX, centerY - 5, 6, 3, INK)
      .fillEllipse(centerX, centerY - 5.4, 5, 2.2, '#f6f3c8')
      .fillEllipse(centerX, centerY - 6, 2, 1.6, INK)
      .drawLine(centerX - 6, centerY + 3, centerX - 3, centerY + 6, ENVY_COLORS.dark)
      .drawLine(centerX + 6, centerY + 3, centerX + 3, centerY + 6, ENVY_COLORS.dark);
  }
  return sprite;
};
cutouts.envyDown = createEnvy(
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
cutouts.envyUp = createEnvy(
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
cutouts.envyRight = createEnvy(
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
cutouts.envyLeft = mirror(cutouts.envyRight);

const SHEET_ORDER = [
  tiles.stoneFloor,
  tiles.wall,
  tiles.dirtFloor,
  tiles.dirtBlock,
  tiles.gravel,
  tiles.fracturedWall,
  tiles.water,
  tiles.lava,
  tiles.exit,
  tiles.gate,
  cutouts.collectible,
  cutouts.hint,
  cutouts.keyRed,
  cutouts.keyBlue,
  cutouts.keyYellow,
  cutouts.keyGreen,
  cutouts.waterGear,
  cutouts.sledgehammer,
  cutouts.doorRed,
  cutouts.doorBlue,
  cutouts.doorYellow,
  cutouts.doorGreen,
  cutouts.guyDown,
  cutouts.guyUp,
  cutouts.guyLeft,
  cutouts.guyRight,
  cutouts.boatDown,
  cutouts.boatUp,
  cutouts.boatLeft,
  cutouts.boatRight,
  tiles.conveyorUp,
  tiles.conveyorDown,
  tiles.conveyorLeft,
  tiles.conveyorRight,
  tiles.ice,
  tiles.void,
  cutouts.workBoots,
  cutouts.iceBoots,
  cutouts.grapplingHook,
  cutouts.extinguisher,
  cutouts.flamethrower,
  cutouts.map,
  cutouts.creatureSense,
  cutouts.collectibleSense,
  cutouts.worryFrame1,
  cutouts.worryFrame2,
  cutouts.worrySplat,
  cutouts.grudgeDown,
  cutouts.grudgeUp,
  cutouts.grudgeLeft,
  cutouts.grudgeRight,
  cutouts.envyDown,
  cutouts.envyUp,
  cutouts.envyLeft,
  cutouts.envyRight,
  tiles.iceCornerTopLeft,
  tiles.iceCornerTopRight,
  tiles.iceCornerBottomLeft,
  tiles.iceCornerBottomRight,
  cutouts.lavaGear,
  cutouts.hovercraftDown,
  cutouts.hovercraftUp,
  cutouts.hovercraftLeft,
  cutouts.hovercraftRight,
];
const sheet = new Picture(6 * SPRITE_SIZE_PX, Math.ceil(SHEET_ORDER.length / 6) * SPRITE_SIZE_PX);
SHEET_ORDER.forEach((t, i) =>
  sheet.drawPicture(t, (i % 6) * SPRITE_SIZE_PX, Math.floor(i / 6) * SPRITE_SIZE_PX)
);
encode(sheet, SHEET_PATH);

export { cutouts, drawOver, Picture, sheet, SHEET_ORDER, SPRITE_SIZE_PX, tiles, voidDust };
