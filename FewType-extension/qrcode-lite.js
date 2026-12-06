// ---- 轻量纯 JS 二维码生成器（ISO-18004 Byte 模式, ECC Level M, Version 1~10）----
// 零外部依赖，离线局域网可用。
(function (global) {
  "use strict";

  // Level M 参数表: [totalDataCw, ecCwPerBlock, numBlocksGroup1, dataCwGroup1, numBlocksGroup2, dataCwGroup2]
  const VERSION_M = {
    1:  [16,  10, 1, 16, 0, 0],
    2:  [28,  16, 1, 28, 0, 0],
    3:  [44,  26, 1, 44, 0, 0],
    4:  [64,  18, 2, 32, 0, 0],
    5:  [86,  24, 2, 43, 0, 0],
    6:  [108, 16, 4, 27, 0, 0],
    7:  [124, 18, 4, 31, 0, 0],
    8:  [154, 22, 2, 38, 2, 39],
    9:  [182, 22, 3, 36, 2, 37],
    10: [216, 26, 4, 43, 1, 44],
  };

  const ALIGN_POS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
  };

  // GF(256) with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  function encodeDataBytes(utf8Bytes) {
    let version = 0;
    for (let v = 1; v <= 10; v++) {
      const totalDataCw = VERSION_M[v][0];
      const ccBits = v >= 10 ? 16 : 8;
      const neededBits = 4 + ccBits + utf8Bytes.length * 8;
      if (neededBits <= totalDataCw * 8) {
        version = v;
        break;
      }
    }
    if (!version) throw new Error("URL too long for QR V1~V10");

    const [totalDataCw, ecCw, g1Count, g1Data, g2Count, g2Data] = VERSION_M[version];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Byte mode = 0100
    pushBits(0b0100, 4);
    pushBits(utf8Bytes.length, version >= 10 ? 16 : 8);
    for (const b of utf8Bytes) pushBits(b, 8);

    const maxBits = totalDataCw * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const cw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      cw.push(byte);
    }
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (cw.length < totalDataCw) {
      cw.push(padBytes[pIdx % 2]);
      pIdx++;
    }

    // Split into blocks & compute ECC
    const blocks = [];
    const eccBlocks = [];
    let offset = 0;
    for (let i = 0; i < g1Count; i++) {
      const b = cw.slice(offset, offset + g1Data);
      blocks.push(b);
      eccBlocks.push(rsEncode(b, ecCw));
      offset += g1Data;
    }
    for (let i = 0; i < g2Count; i++) {
      const b = cw.slice(offset, offset + g2Data);
      blocks.push(b);
      eccBlocks.push(rsEncode(b, ecCw));
      offset += g2Data;
    }

    const interleaved = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (const b of blocks) {
        if (i < b.length) interleaved.push(b[i]);
      }
    }
    for (let i = 0; i < ecCw; i++) {
      for (const eb of eccBlocks) interleaved.push(eb[i]);
    }
    return { version, codewords: interleaved };
  }

  function makeMatrix(version) {
    const size = version * 4 + 17;
    const mod = Array.from({ length: size }, () => new Int8Array(size)); // 0 empty, 1 dark, -1 light
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mod[r][c] = dark ? 1 : -1;
      isFunc[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const in7 = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark =
            in7 &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r, c, dark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const centers = ALIGN_POS[version];
    for (const r of centers) {
      for (const c of centers) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(r + dr, c + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      if (!isFunc[6][i]) setFunc(6, i, dark);
      if (!isFunc[i][6]) setFunc(i, 6, dark);
    }

    // Dark module
    setFunc(size - 8, 8, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][size - 1 - i] = 1;
      if (i < 7) isFunc[size - 1 - i][8] = 1;
    }

    // Version info for >= 7
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, dark);
        setFunc(b, a, dark);
      }
    }

    return { size, mod, isFunc };
  }

  function placeData(size, mod, isFunc, codewords) {
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const r = up ? size - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!isFunc[r][c]) {
            let dark = false;
            if (bitIdx < totalBits) {
              dark = ((codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1;
              bitIdx++;
            }
            mod[r][c] = dark ? 1 : -1;
          }
        }
      }
      up = !up;
    }
  }

  function applyMaskAndFormat(size, mod, isFunc, maskId) {
    const out = mod.map((row) => Int8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFunc[r][c]) continue;
        let inv = false;
        switch (maskId) {
          case 0: inv = (r + c) % 2 === 0; break;
          case 1: inv = r % 2 === 0; break;
          case 2: inv = c % 3 === 0; break;
          case 3: inv = (r + c) % 3 === 0; break;
          case 4: inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: inv = ((r * c) % 2) + ((r * c) % 3) === 0; break;
          case 6: inv = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          case 7: inv = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        }
        if (inv) out[r][c] = -out[r][c];
      }
    }

    // Format info: Level M = 00
    const data5 = (0b00 << 3) | maskId;
    let rem = data5;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const fmt = ((data5 << 10) | rem) ^ 0x5412;

    const bitAt = (k) => ((fmt >> k) & 1) === 1;
    for (let i = 0; i <= 5; i++) out[8][i] = bitAt(14 - i) ? 1 : -1;
    out[8][7] = bitAt(8) ? 1 : -1;
    out[8][8] = bitAt(7) ? 1 : -1;
    out[7][8] = bitAt(6) ? 1 : -1;
    for (let i = 9; i <= 14; i++) out[14 - i][8] = bitAt(14 - i) ? 1 : -1;

    for (let i = 0; i <= 7; i++) out[8][size - 1 - i] = bitAt(i) ? 1 : -1;
    for (let i = 0; i <= 6; i++) out[size - 1 - i][8] = bitAt(14 - i) ? 1 : -1;
    return out;
  }

  function penaltyScore(size, m) {
    let score = 0;
    for (let r = 0; r < size; r++) {
      let runColor = m[r][0], runLen = 1;
      for (let c = 1; c < size; c++) {
        if (m[r][c] === runColor) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score += 1;
        } else {
          runColor = m[r][c];
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let runColor = m[0][c], runLen = 1;
      for (let r = 1; r < size; r++) {
        if (m[r][c] === runColor) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score += 1;
        } else {
          runColor = m[r][c];
          runLen = 1;
        }
      }
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    return score;
  }

  function generateQrMatrix(text) {
    const utf8 = new TextEncoder().encode(String(text));
    const { version, codewords } = encodeDataBytes(utf8);
    const { size, mod, isFunc } = makeMatrix(version);
    placeData(size, mod, isFunc, codewords);

    let best = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = applyMaskAndFormat(size, mod, isFunc, mask);
      const s = penaltyScore(size, candidate);
      if (s < bestScore) {
        bestScore = s;
        best = candidate;
      }
    }
    return { size, matrix: best };
  }

  function renderQrToCanvas(canvas, text, options) {
    const opts = options || {};
    const quiet = opts.quiet != null ? opts.quiet : 3;
    const targetPx = opts.size || 168;
    const { size, matrix } = generateQrMatrix(text);
    const totalModules = size + quiet * 2;
    const scale = Math.max(2, Math.floor(targetPx / totalModules));
    const px = totalModules * scale;

    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = "#000000";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c] > 0) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
  }

  global.FewTypeQR = { generateQrMatrix, renderQrToCanvas };
})(typeof window !== "undefined" ? window : globalThis);
