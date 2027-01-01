import fs from 'fs';
import path from 'path';

const CERTS_DIR = path.resolve(__dirname, '../../../../public/certs');

// The certificate pictures, by the name each certification's card loads.
const PICTURES = [
  'introduction-to-subagents',
  'mcp-advanced-topics',
  'introduction-to-mcp',
  'claude-code-in-action',
  'claude-101',
];

// The size a WebP file declares in its first chunk: a simple lossy file starts with
// "VP8 ", an extended one (alpha, animation) with "VP8X".
const webpSize = (bytes) => {
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8X') {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`unexpected first WebP chunk ${JSON.stringify(chunk)}`);
};

describe('certificate pictures', () => {
  // The card is 240 x 185, the certificate's 792 x 612 pt page scaled down: twice that
  // keeps the text sharp on a high-density screen without cropping the page.
  test('each is a 480x371 WebP under 40 KB', () => {
    for (const name of PICTURES) {
      const bytes = fs.readFileSync(path.join(CERTS_DIR, `${name}.webp`));
      expect({ name, riff: bytes.toString('ascii', 0, 4), webp: bytes.toString('ascii', 8, 12) })
        .toEqual({ name, riff: 'RIFF', webp: 'WEBP' });
      expect({ name, ...webpSize(bytes) }).toEqual({ name, width: 480, height: 371 });
      expect({ name, small: bytes.byteLength < 40 * 1024 }).toEqual({ name, small: true });
    }
  });
});
