import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/**
 * Daftar 69 ikon EDMB (peta komponen semantik -> ID simbol Flaticon UIcons).
 * Seluruh glyph diekstrak dari paket devDependency `@flaticon/flaticon-uicons`
 * menjadi satu sprite SVG same-origin `public/icons/flaticon-uicons.svg`.
 */
export const ICON_EXTRACTION_MAP = [
  { exportName: "AlertCircle", style: "rr", icon: "exclamation" },
  { exportName: "AlertTriangle", style: "rr", icon: "triangle-warning" },
  { exportName: "Archive", style: "rr", icon: "archive" },
  { exportName: "ArrowDown", style: "rr", icon: "arrow-small-down" },
  { exportName: "ArrowLeft", style: "rr", icon: "arrow-small-left" },
  { exportName: "ArrowRight", style: "rr", icon: "arrow-small-right" },
  { exportName: "ArrowUp", style: "rr", icon: "arrow-small-up" },
  { exportName: "Ban", style: "rr", icon: "ban" },
  { exportName: "BookOpen", style: "rr", icon: "book-open-cover" },
  { exportName: "Bookmark", style: "rr", icon: "bookmark" },
  { exportName: "BookmarkCheck", style: "sr", icon: "bookmark" },
  { exportName: "Check", style: "rr", icon: "check" },
  { exportName: "CheckCircle2", style: "rr", icon: "check-circle" },
  { exportName: "ChevronLeft", style: "rr", icon: "angle-small-left" },
  { exportName: "ChevronRight", style: "rr", icon: "angle-small-right" },
  { exportName: "ClipboardList", style: "rr", icon: "clipboard-list" },
  { exportName: "Clock", style: "rr", icon: "clock" },
  { exportName: "Clock3", style: "rr", icon: "clock-three" },
  { exportName: "Compass", style: "rr", icon: "map-location-track" },
  { exportName: "CopyPlus", style: "rr", icon: "duplicate" },
  { exportName: "DatabaseBackup", style: "rr", icon: "database" },
  { exportName: "Download", style: "rr", icon: "download" },
  {
    exportName: "ExternalLink",
    style: "rr",
    icon: "arrow-up-right-from-square",
  },
  { exportName: "Eye", style: "rr", icon: "eye" },
  { exportName: "EyeOff", style: "rr", icon: "eye-crossed" },
  { exportName: "FileCheck2", style: "rr", icon: "memo-circle-check" },
  { exportName: "FileEdit", style: "rr", icon: "file-edit" },
  { exportName: "FileText", style: "rr", icon: "document" },
  { exportName: "Film", style: "rr", icon: "clapperboard-play" },
  { exportName: "Filter", style: "rr", icon: "filter" },
  { exportName: "GraduationCap", style: "rr", icon: "graduation-cap" },
  { exportName: "HelpCircle", style: "rr", icon: "quiz-alt" },
  { exportName: "Home", style: "rr", icon: "home" },
  { exportName: "Image", style: "rr", icon: "picture" },
  { exportName: "KeyRound", style: "rr", icon: "key" },
  { exportName: "LayoutDashboard", style: "rr", icon: "apps" },
  { exportName: "LifeBuoy", style: "rr", icon: "life-ring" },
  { exportName: "Link2", style: "rr", icon: "link-alt" },
  { exportName: "Lock", style: "rr", icon: "lock" },
  { exportName: "LogOut", style: "rr", icon: "sign-out-alt" },
  { exportName: "MapPin", style: "rr", icon: "marker" },
  { exportName: "Menu", style: "rr", icon: "menu-burger" },
  { exportName: "Pause", style: "rr", icon: "pause" },
  { exportName: "PencilLine", style: "rr", icon: "pencil" },
  { exportName: "Play", style: "rr", icon: "play" },
  { exportName: "Plus", style: "rr", icon: "plus" },
  { exportName: "PlusCircle", style: "rr", icon: "add" },
  { exportName: "RefreshCw", style: "rr", icon: "refresh" },
  { exportName: "RotateCcw", style: "rr", icon: "rotate-left" },
  { exportName: "Save", style: "rr", icon: "disk" },
  { exportName: "School", style: "rr", icon: "school" },
  { exportName: "ScrollText", style: "rr", icon: "scroll-document-story" },
  { exportName: "Search", style: "rr", icon: "search" },
  { exportName: "Send", style: "rr", icon: "paper-plane" },
  { exportName: "Settings", style: "rr", icon: "settings" },
  { exportName: "ShieldAlert", style: "rr", icon: "shield-exclamation" },
  { exportName: "ShieldCheck", style: "rr", icon: "shield-check" },
  { exportName: "ShieldOff", style: "rr", icon: "shield-slash" },
  { exportName: "Sparkles", style: "rr", icon: "sparkles" },
  { exportName: "Trash2", style: "rr", icon: "trash" },
  { exportName: "Upload", style: "rr", icon: "upload" },
  { exportName: "UserCheck", style: "rr", icon: "user-check" },
  { exportName: "UserPlus", style: "rr", icon: "user-add" },
  { exportName: "UserX", style: "rr", icon: "user-xmark" },
  { exportName: "Users", style: "rr", icon: "users-alt" },
  { exportName: "WifiOff", style: "rr", icon: "wifi-slash" },
  { exportName: "Wrench", style: "rr", icon: "wrench-simple" },
  { exportName: "X", style: "rr", icon: "cross-small" },
  { exportName: "XCircle", style: "rr", icon: "cross-circle" },
];

const VIEWBOX_MIN = -8;
const VIEWBOX_SIZE = 316;
const VIEWBOX_MAX = VIEWBOX_MIN + VIEWBOX_SIZE;

function parseCssCodepoints(cssPath, stylePrefix) {
  const css = fs.readFileSync(cssPath, "utf8");
  const pattern = new RegExp(
    `\\.fi-${stylePrefix}-([a-z0-9-]+):before\\{content:"\\\\([0-9a-fA-F]+)"\\}`,
    "g"
  );
  const map = new Map();
  for (const match of css.matchAll(pattern)) {
    map.set(match[1], Number.parseInt(match[2], 16));
  }
  if (map.size === 0) {
    throw new Error(`Tidak ditemukan definisi CSS .fi-${stylePrefix}-* pada ${cssPath}`);
  }
  return map;
}

function parseWoffFont(woffPath) {
  const buf = fs.readFileSync(woffPath);
  const signature = buf.toString("ascii", 0, 4);
  if (signature !== "wOFF") {
    throw new Error(`Signature WOFF tidak valid pada ${woffPath}: ${signature}`);
  }
  const flavor = buf.readUInt32BE(4);
  if (flavor !== 0x00010000) {
    throw new Error(
      `Flavor font bukan TrueType glyf (0x00010000) pada ${woffPath}: 0x${flavor.toString(16)}`
    );
  }

  const numTables = buf.readUInt16BE(12);
  const tables = {};
  for (let i = 0; i < numTables; i++) {
    const off = 44 + i * 20;
    const tag = buf.toString("ascii", off, off + 4);
    const offset = buf.readUInt32BE(off + 4);
    const compLength = buf.readUInt32BE(off + 8);
    const origLength = buf.readUInt32BE(off + 12);
    const slice = buf.subarray(offset, offset + compLength);
    tables[tag] =
      compLength < origLength ? zlib.inflateSync(slice) : Buffer.from(slice);
  }

  for (const required of ["head", "hhea", "cmap", "loca", "glyf"]) {
    if (!tables[required]) {
      throw new Error(`Tabel TrueType '${required}' tidak ditemukan di ${woffPath}`);
    }
  }

  const indexToLocFormat = tables.head.readInt16BE(50);
  const ascent = tables.hhea.readInt16BE(4);

  const cmap = tables.cmap;
  const numSubtables = cmap.readUInt16BE(2);
  let format12Off = -1;
  let format4Off = -1;
  for (let i = 0; i < numSubtables; i++) {
    const subOff = cmap.readUInt32BE(8 + i * 8);
    const fmt = cmap.readUInt16BE(subOff);
    if (fmt === 12 && format12Off < 0) format12Off = subOff;
    if (fmt === 4 && format4Off < 0) format4Off = subOff;
  }

  const codeToGlyph = new Map();
  if (format12Off >= 0) {
    const nGroups = cmap.readUInt32BE(format12Off + 12);
    for (let i = 0; i < nGroups; i++) {
      const gOff = format12Off + 16 + i * 12;
      const startCode = cmap.readUInt32BE(gOff);
      const endCode = cmap.readUInt32BE(gOff + 4);
      const startGlyphId = cmap.readUInt32BE(gOff + 8);
      for (let cp = startCode; cp <= endCode; cp++) {
        codeToGlyph.set(cp, startGlyphId + (cp - startCode));
      }
    }
  } else if (format4Off >= 0) {
    const segCount = cmap.readUInt16BE(format4Off + 6) / 2;
    const endCountOff = format4Off + 14;
    const startCountOff = endCountOff + 2 * segCount + 2;
    const idDeltaOff = startCountOff + 2 * segCount;
    const idRangeOffsetOff = idDeltaOff + 2 * segCount;
    for (let i = 0; i < segCount; i++) {
      const endCode = cmap.readUInt16BE(endCountOff + i * 2);
      const startCode = cmap.readUInt16BE(startCountOff + i * 2);
      if (startCode === 0xffff && endCode === 0xffff) break;
      const idDelta = cmap.readInt16BE(idDeltaOff + i * 2);
      const idRangeOffset = cmap.readUInt16BE(idRangeOffsetOff + i * 2);
      for (let cp = startCode; cp <= endCode; cp++) {
        let gid = 0;
        if (idRangeOffset === 0) {
          gid = (cp + idDelta) & 0xffff;
        } else {
          const offsetAddr =
            idRangeOffsetOff + i * 2 + idRangeOffset + 2 * (cp - startCode);
          const rawGid = cmap.readUInt16BE(offsetAddr);
          gid = rawGid === 0 ? 0 : (rawGid + idDelta) & 0xffff;
        }
        if (gid !== 0) codeToGlyph.set(cp, gid);
      }
    }
  } else {
    throw new Error(`Subtable cmap format 4/12 tidak ditemukan di ${woffPath}`);
  }

  function extractGlyphPath(codepoint, iconLabel) {
    const gid = codeToGlyph.get(codepoint);
    if (gid == null) {
      throw new Error(`Glyph ID tidak ditemukan untuk ${iconLabel} (U+${codepoint.toString(16)})`);
    }

    const loca = tables.loca;
    const glyf = tables.glyf;
    const o1 =
      indexToLocFormat === 0
        ? loca.readUInt16BE(gid * 2) * 2
        : loca.readUInt32BE(gid * 4);
    const o2 =
      indexToLocFormat === 0
        ? loca.readUInt16BE((gid + 1) * 2) * 2
        : loca.readUInt32BE((gid + 1) * 4);

    if (o1 === o2) {
      throw new Error(`Glyph kosong untuk ${iconLabel}`);
    }

    const nContours = glyf.readInt16BE(o1);
    if (nContours <= 0) {
      throw new Error(`Glyph ${iconLabel} bukan simple glyph (nContours=${nContours})`);
    }

    let p = o1 + 10;
    const endPts = [];
    for (let c = 0; c < nContours; c++) {
      endPts.push(glyf.readUInt16BE(p));
      p += 2;
    }

    const numPts = endPts[endPts.length - 1] + 1;
    const instLen = glyf.readUInt16BE(p);
    p += 2 + instLen;

    const flags = [];
    while (flags.length < numPts) {
      const f = glyf[p++];
      flags.push(f);
      if (f & 8) {
        const repeat = glyf[p++];
        for (let r = 0; r < repeat; r++) flags.push(f);
      }
    }

    const xs = new Array(numPts);
    let xAcc = 0;
    for (let i = 0; i < numPts; i++) {
      const f = flags[i];
      if (f & 2) {
        const d = glyf[p++];
        xAcc += f & 16 ? d : -d;
      } else if (!(f & 16)) {
        xAcc += glyf.readInt16BE(p);
        p += 2;
      }
      xs[i] = xAcc;
    }

    const ys = new Array(numPts);
    let yAcc = 0;
    for (let i = 0; i < numPts; i++) {
      const f = flags[i];
      if (f & 4) {
        const d = glyf[p++];
        yAcc += f & 32 ? d : -d;
      } else if (!(f & 32)) {
        yAcc += glyf.readInt16BE(p);
        p += 2;
      }
      ys[i] = yAcc;
    }

    const formatNum = (n) =>
      Number.isInteger(n) ? String(n) : Number(n.toFixed(1)).toString();
    const toSvgX = (x) => x;
    const toSvgY = (y) => ascent - y;

    const commands = [];
    let start = 0;
    for (let c = 0; c < nContours; c++) {
      const end = endPts[c];
      const pts = [];
      for (let i = start; i <= end; i++) {
        const sx = toSvgX(xs[i]);
        const sy = toSvgY(ys[i]);
        if (
          sx < VIEWBOX_MIN ||
          sx > VIEWBOX_MAX ||
          sy < VIEWBOX_MIN ||
          sy > VIEWBOX_MAX
        ) {
          throw new Error(
            `Koordinat glyph ${iconLabel} keluar dari viewBox (${sx}, ${sy})`
          );
        }
        pts.push({ x: sx, y: sy, on: Boolean(flags[i] & 1) });
      }
      start = end + 1;
      if (pts.length === 0) continue;

      const len = pts.length;
      const firstOnIdx = pts.findIndex((pt) => pt.on);
      let startPt;
      const ordered = [];
      if (firstOnIdx === -1) {
        startPt = {
          x: (pts[len - 1].x + pts[0].x) / 2,
          y: (pts[len - 1].y + pts[0].y) / 2,
          on: true,
        };
        for (let i = 0; i < len; i++) ordered.push(pts[i]);
      } else {
        startPt = pts[firstOnIdx];
        for (let i = 1; i < len; i++) {
          ordered.push(pts[(firstOnIdx + i) % len]);
        }
      }

      commands.push(`M${formatNum(startPt.x)} ${formatNum(startPt.y)}`);
      let i = 0;
      while (i < ordered.length) {
        const pt = ordered[i];
        if (pt.on) {
          commands.push(`L${formatNum(pt.x)} ${formatNum(pt.y)}`);
          i++;
        } else {
          const next = i + 1 < ordered.length ? ordered[i + 1] : startPt;
          if (next.on) {
            commands.push(
              `Q${formatNum(pt.x)} ${formatNum(pt.y)} ${formatNum(next.x)} ${formatNum(next.y)}`
            );
            i += 2;
          } else {
            const mx = (pt.x + next.x) / 2;
            const my = (pt.y + next.y) / 2;
            commands.push(
              `Q${formatNum(pt.x)} ${formatNum(pt.y)} ${formatNum(mx)} ${formatNum(my)}`
            );
            i++;
          }
        }
      }
      commands.push("Z");
    }

    const d = commands.join("");
    if (!d || !/^[MLQZ0-9.\s-]+$/.test(d)) {
      throw new Error(`Path SVG tidak valid untuk ${iconLabel}`);
    }
    return d;
  }

  return { extractGlyphPath };
}

function findWoffFile(cssDir, prefixPattern) {
  const entries = fs.readdirSync(cssDir);
  const match = entries.find((name) => prefixPattern.test(name));
  if (!match) {
    throw new Error(`Berkas WOFF tidak ditemukan untuk pola ${prefixPattern} di ${cssDir}`);
  }
  return path.join(cssDir, match);
}

function main() {
  const root = process.cwd();
  const uiconsCssDir = path.join(
    root,
    "node_modules",
    "@flaticon",
    "flaticon-uicons",
    "css"
  );
  if (!fs.existsSync(uiconsCssDir)) {
    throw new Error(
      "Paket @flaticon/flaticon-uicons belum terinstal di node_modules. Jalankan npm install -D @flaticon/flaticon-uicons."
    );
  }

  const sources = {
    rr: {
      codepoints: parseCssCodepoints(
        path.join(uiconsCssDir, "regular", "rounded.css"),
        "rr"
      ),
      font: parseWoffFont(
        findWoffFile(uiconsCssDir, /^uicons-regular-rounded-.*\.woff$/)
      ),
    },
    sr: {
      codepoints: parseCssCodepoints(
        path.join(uiconsCssDir, "solid", "rounded.css"),
        "sr"
      ),
      font: parseWoffFont(
        findWoffFile(uiconsCssDir, /^uicons-solid-rounded-.*\.woff$/)
      ),
    },
  };

  const symbolLines = [];
  const seenIds = new Set();

  for (const entry of ICON_EXTRACTION_MAP) {
    const symbolId = `fi-${entry.style}-${entry.icon}`;
    if (seenIds.has(symbolId)) {
      throw new Error(`Duplikasi symbolId pada konfigurasi ekstraksi: ${symbolId}`);
    }
    seenIds.add(symbolId);

    const src = sources[entry.style];
    const cp = src.codepoints.get(entry.icon);
    if (cp == null) {
      throw new Error(
        `Ikon '${symbolId}' (${entry.exportName}) tidak ditemukan di CSS Flaticon.`
      );
    }

    const d = src.font.extractGlyphPath(cp, `${entry.exportName} (${symbolId})`);
    symbolLines.push(
      `  <symbol id="${symbolId}" viewBox="${VIEWBOX_MIN} ${VIEWBOX_MIN} ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}"><path fill="currentColor" d="${d}"/></symbol>`
    );
  }

  const outPath = path.join(root, "public", "icons", "flaticon-uicons.svg");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const svgContent = [
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
    "  <!-- Generated from @flaticon/flaticon-uicons (Regular Rounded & Solid Rounded) via scripts/extract-flaticon-icons.mjs -->",
    ...symbolLines,
    "</svg>",
    "",
  ].join("\n");

  fs.writeFileSync(outPath, svgContent, "utf8");
  console.log(
    `Sprite Flaticon berhasil dibuat: ${path.relative(root, outPath)} (${symbolLines.length} ikon, ${Buffer.byteLength(svgContent, "utf8")} byte).`
  );
}

main();
