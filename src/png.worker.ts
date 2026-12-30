import { zlibSync, unzlibSync } from "fflate";
// Recompress the existing filtered scanlines, preserving samples and transparency.
self.onmessage = async (e: MessageEvent<Blob>) => {
  try {
    const data = new Uint8Array(await e.data.arrayBuffer()),
      view = new DataView(data.buffer);
    const parts: BlobPart[] = [data.slice(0, 8)],
      chunks: Uint8Array[] = [];
    let pos = 8;
    while (pos < data.length) {
      const len = view.getUint32(pos),
        kind = view.getUint32(pos + 4);
      if (kind === 0x49444154) chunks.push(data.slice(pos + 8, pos + 8 + len));
      else if (kind !== 0x49454e44) parts.push(data.slice(pos, pos + 12 + len));
      pos += 12 + len;
    }
    const joined = new Uint8Array(chunks.reduce((n, x) => n + x.length, 0));
    let offset = 0;
    for (const c of chunks) {
      joined.set(c, offset);
      offset += c.length;
    }
    const compressed = zlibSync(unzlibSync(joined), { level: 9 });
    const idat = new Uint8Array(compressed.length + 12),
      dv = new DataView(idat.buffer);
    dv.setUint32(0, compressed.length);
    dv.setUint32(4, 0x49444154);
    idat.set(compressed, 8);
    let crc = -1;
    for (let i = 4; i < idat.length - 4; i++) {
      crc ^= idat[i];
      for (let j = 0; j < 8; j++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    dv.setUint32(idat.length - 4, ~crc);
    const output = new Blob([...parts, idat, data.slice(-12)], {
      type: "image/png",
    });
    self.postMessage(output.size < e.data.size ? output : e.data);
  } catch {
    self.postMessage(e.data);
  }
};
