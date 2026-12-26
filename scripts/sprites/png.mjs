import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const BYTES_PER_PIXEL = 4;
/** 8 bits a channel, RGBA, not interlaced. */
const RGBA_FORMAT = Buffer.from([8, 6, 0, 0, 0]);
/** The PNG format's own names for its chunks. */
const CHUNK_TYPE = { END: 'IEND', HEADER: 'IHDR', PIXELS: 'IDAT' };
const CHUNK_TYPE_ENCODING = 'latin1';
/** A chunk is its data's length, its type, its data, then a checksum. */
const LENGTH_BYTES = 4;
const TYPE_BYTES = 4;
const CHECKSUM_BYTES = 4;
/** Starts a row whose bytes are stored as they are, not as differences from a prediction. */
const UNFILTERED_ROW = Buffer.from([0]);

/**
 * The PNG format calls this the Paeth filter, after its inventor, Alan Paeth.
 * @returns whichever neighbour is closest to left + up - upLeft
 */
function getClosestNeighbour(left, up, upLeft) {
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
  getClosestNeighbour,
];

function fileToChunks(file) {
  const chunks = [];
  let offset = SIGNATURE.length;
  while (chunks.at(-1)?.type !== CHUNK_TYPE.END) {
    const typeStart = offset + LENGTH_BYTES;
    const dataStart = typeStart + TYPE_BYTES;
    const dataEnd = dataStart + file.readUInt32BE(offset);
    const type = file.toString(CHUNK_TYPE_ENCODING, typeStart, dataStart);
    chunks.push({ data: file.subarray(dataStart, dataEnd), type });
    offset = dataEnd + CHECKSUM_BYTES;
  }
  return chunks;
}

/** @returns the pixel rows, each still filtered and starting with its filter number */
function chunksToFilteredRows(chunks) {
  const pixelChunks = chunks.filter(({ type }) => type === CHUNK_TYPE.PIXELS);
  return inflateSync(Buffer.concat(pixelChunks.map(({ data }) => data)));
}

/** @returns a function that reads one byte of a row, or 0 outside the image */
function makeByteAt(data, rowBytes) {
  return (x, y) => (x < 0 || y < 0 ? 0 : data[y * rowBytes + x]);
}

/** Reads an RGBA PNG into its width, height and bytes, four to a pixel. */
export function decode(path) {
  const chunks = fileToChunks(readFileSync(path));
  const header = chunks[0].data;
  if (!header.subarray(8).equals(RGBA_FORMAT)) {
    throw new Error(`${path} must be saved as a plain 8-bit RGBA PNG`);
  }
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const rows = chunksToFilteredRows(chunks);
  const rowBytes = width * BYTES_PER_PIXEL;
  const data = Buffer.alloc(rowBytes * height);
  const byteAt = makeByteAt(data, rowBytes);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (rowBytes + 1);
    const predict = PREDICTORS[rows[rowStart]];
    for (let x = 0; x < rowBytes; x += 1) {
      const left = x - BYTES_PER_PIXEL;
      const predicted = predict(byteAt(left, y), byteAt(x, y - 1), byteAt(left, y - 1));
      data[y * rowBytes + x] = rows[rowStart + 1 + x] + predicted;
    }
  }
  return { data, height, width };
}

function toChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, CHUNK_TYPE_ENCODING), data]);
  const length = Buffer.alloc(LENGTH_BYTES);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(CHECKSUM_BYTES);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

/** Writes an image, as decode returns it, to an RGBA PNG. */
export function encode({ data, height, width }, path) {
  const size = Buffer.alloc(8);
  size.writeUInt32BE(width);
  size.writeUInt32BE(height, 4);
  const rowBytes = width * BYTES_PER_PIXEL;
  const rows = Array.from({ length: height }, (_, y) =>
    Buffer.concat([UNFILTERED_ROW, data.subarray(y * rowBytes, (y + 1) * rowBytes)])
  );
  const file = Buffer.concat([
    SIGNATURE,
    toChunk(CHUNK_TYPE.HEADER, Buffer.concat([size, RGBA_FORMAT])),
    toChunk(CHUNK_TYPE.PIXELS, deflateSync(Buffer.concat(rows))),
    toChunk(CHUNK_TYPE.END, Buffer.alloc(0)),
  ]);
  writeFileSync(path, file);
}
