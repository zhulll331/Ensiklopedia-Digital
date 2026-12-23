import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  FLATICON_ICON_IDS,
  FLATICON_SPRITE_HREF,
} from "@/components/icons/FlaticonIcon";
import * as IconsBarrel from "@/components/icons";

function walkSrcFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSrcFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("Migrasi Ikon Flaticon UIcons (Same-Origin SVG Sprite)", () => {
  it("sprite SVG berisi seluruh 69 simbol Flaticon dengan viewBox & currentColor valid serta aman CSP", () => {
    const spritePath = path.join(
      process.cwd(),
      "public",
      FLATICON_SPRITE_HREF.replace(/^\/+/, "")
    );
    expect(fs.existsSync(spritePath)).toBe(true);

    const svg = fs.readFileSync(spritePath, "utf8");
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" aria-hidden="true">/);
    expect(svg).not.toMatch(/<script|onload=|onerror=|javascript:/i);
    expect(
      svg.replace('xmlns="http://www.w3.org/2000/svg"', "")
    ).not.toMatch(/https?:\/\//i);

    const symbolMatches = [
      ...svg.matchAll(
        /<symbol id="([^"]+)" viewBox="-8 -8 316 316"><path fill="currentColor" d="([^"]+)"\/><\/symbol>/g
      ),
    ];
    expect(symbolMatches.length).toBe(69);
    expect(FLATICON_ICON_IDS.length).toBe(69);

    const extractedIds = symbolMatches.map((m) => m[1]);
    expect(new Set(extractedIds).size).toBe(69);
    for (const id of FLATICON_ICON_IDS) {
      expect(extractedIds).toContain(id);
    }

    for (const match of symbolMatches) {
      expect(match[2]).toMatch(/^[MLQZ0-9.\s-]+$/);
    }
  });

  it("barrel @/components/icons mengekspor seluruh 69 komponen semantik", () => {
    const expectedExports = [
      "AlertCircle",
      "AlertTriangle",
      "Archive",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "Ban",
      "BookOpen",
      "Bookmark",
      "BookmarkCheck",
      "Check",
      "CheckCircle2",
      "ChevronLeft",
      "ChevronRight",
      "ClipboardList",
      "Clock",
      "Clock3",
      "Compass",
      "CopyPlus",
      "DatabaseBackup",
      "Download",
      "ExternalLink",
      "Eye",
      "EyeOff",
      "FileCheck2",
      "FileEdit",
      "FileText",
      "Film",
      "Filter",
      "GraduationCap",
      "HelpCircle",
      "Home",
      "Image",
      "KeyRound",
      "LayoutDashboard",
      "LifeBuoy",
      "Link2",
      "Lock",
      "LogOut",
      "MapPin",
      "Menu",
      "Pause",
      "PencilLine",
      "Play",
      "Plus",
      "PlusCircle",
      "RefreshCw",
      "RotateCcw",
      "Save",
      "School",
      "ScrollText",
      "Search",
      "Send",
      "Settings",
      "ShieldAlert",
      "ShieldCheck",
      "ShieldOff",
      "Sparkles",
      "Trash2",
      "Upload",
      "UserCheck",
      "UserPlus",
      "UserX",
      "Users",
      "WifiOff",
      "Wrench",
      "X",
      "XCircle",
    ];
    expect(expectedExports.length).toBe(69);
    for (const name of expectedExports) {
      expect(typeof IconsBarrel[name as keyof typeof IconsBarrel]).toBe(
        "function"
      );
    }
  });

  it("tidak ada import lucide-react atau CDN font Flaticon eksternal di src/", () => {
    const srcDir = path.join(process.cwd(), "src");
    const files = walkSrcFiles(srcDir);
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["']lucide-react["']/);
      expect(content).not.toMatch(/cdn-uicons\.flaticon\.com/);
      expect(content).not.toMatch(/@flaticon\/flaticon-uicons/);
    }

    const pkgJson = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")
    ) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(pkgJson.dependencies?.["lucide-react"]).toBeUndefined();
    expect(pkgJson.devDependencies?.["lucide-react"]).toBeUndefined();
    expect(pkgJson.dependencies?.["@flaticon/flaticon-uicons"]).toBeUndefined();
    expect(pkgJson.devDependencies?.["@flaticon/flaticon-uicons"]).toBeDefined();
  });
});
