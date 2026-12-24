import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const BYTES_PER_PIXEL = 4;
/** 8 bits a channel, RGBA, not interlaced. */
const RGBA_FORMAT = Buffer.from([8, 6, 0, 0, 0]);

/** @returns whichever neighbour is closest to left + up - upLeft, as the PNG format defines it */
function paeth(left, up, upLeft) {
  const estimate = left + up - upLeft;
  const distances = [left, up, upLeft].map((value) => Math.abs(estimate - value));
  return [left, up, upLeft][distances.indexOf(Math.min(...distances))];
}

/** How each PNG row filter predicts a byte from its neighbours, by filter number. */
const PREDICTORS = [
  () => 0,
  (left) => left,
  (left, up) => up,
  (left, up) => (left + up) >> 1,
  paeth,
];

function fileToChunks(file) {
  const chunks = [];
  let offset = SIGNATURE.length;
  while (chunks.at(-1)?.type !== 'IEND') {
    const length = file.readUInt32BE(offset);
    const type = file.toString('latin1', offset + 4, offset + 8);
    chunks.push({ data: file.subarray(offset + 8, offset + 8 + length), type });
    offset += length + 12;
  }
  return chunks;
}

/** Reads an RGBA PNG into its width, height and bytes, four to a pixel. */
export function decode(path) {
  const chunks = fileToChunks(readFileSync(path));
  const header = chunks[0].data;
  if (!header.subarray(8).equals(RGBA_FORMAT)) {
    throw new Error(`${path} must be saved as a plain 8-bit RGBA PNG`);
  }
  const w = header.readUInt32BE(0);
  const h = header.readUInt32BE(4);
  const pixels = chunks.filter(({ type }) => type === 'IDAT').map(({ data }) => data);
  const rows = inflateSync(Buffer.concat(pixels));
  const rowBytes = w * BYTES_PER_PIXEL;
  const data = Buffer.alloc(rowBytes * h);
  const at = (x, y) => (x < 0 || y < 0 ? 0 : data[y * rowBytes + x]);
  for (let y = 0; y < h; y += 1) {
    const rowStart = y * (rowBytes + 1);
    const predict = PREDICTORS[rows[rowStart]];
    for (let x = 0; x < rowBytes; x += 1) {
      const left = x - BYTES_PER_PIXEL;
      const predicted = predict(at(left, y), at(x, y - 1), at(left, y - 1));
      data[y * rowBytes + x] = rows[rowStart + 1 + x] + predicted;
    }
  }
  return { data, h, w };
}

function toChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

/** Writes an image, as decode returns it, to an RGBA PNG. */
export function encode({ data, h, w }, path) {
  const size = Buffer.alloc(8);
  size.writeUInt32BE(w);
  size.writeUInt32BE(h, 4);
  const rowBytes = w * BYTES_PER_PIXEL;
  const rows = Array.from({ length: h }, (_, y) =>
    Buffer.concat([Buffer.from([0]), data.subarray(y * rowBytes, (y + 1) * rowBytes)])
  );
  const file = Buffer.concat([
    SIGNATURE,
    toChunk('IHDR', Buffer.concat([size, RGBA_FORMAT])),
    toChunk('IDAT', deflateSync(Buffer.concat(rows))),
    toChunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, file);
}
