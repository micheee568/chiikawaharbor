/**
 * Checks the rules every example scene follows, by reading the source files:
 * - imports come only from the engine (`src/anigraph`), from inside this folder, or from npm packages;
 * - every folder has a README.md with a "## Contents:" list;
 * - `@ASerializable` and `@ALabel` names are unique and start with "fpexamples.";
 * - every scene folder has an `index.ts`, a README.md and a gallery thumbnail;
 * - every scene's `index.ts` has a `Description` (shown on the page above the render window).
 * If you copy an example to start your own scene, these rules are good ones to keep.
 */
import * as fs from "fs";
import * as path from "path";

const ROOT = path.resolve(__dirname, "..");
const ENGINE = path.resolve(ROOT, "../../anigraph");
/** Folders directly under this one that are shared code or tests, not scenes. */
const NOT_SCENES = new Set(["common", "__tests__"]);

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else out.push(full);
    }
    return out;
}
/** `dir` and every folder inside it. */
function folders(dir: string): string[] {
    const out = [dir];
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        if (entry.isDirectory()) out.push(...folders(path.join(dir, entry.name)));
    }
    return out;
}
const sourceFiles = walk(ROOT).filter(f => /\.tsx?$/.test(f));
const rel = (f: string) => path.relative(ROOT, f);

describe("example scene rules", () => {
    test("finds the example scenes' files", () => {
        expect(sourceFiles.length).toBeGreaterThan(10);
    });

    test("imports come only from the engine, this folder, or npm packages", () => {
        const bad: string[] = [];
        const importRe = /(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
        for (const file of sourceFiles) {
            const text = fs.readFileSync(file, "utf8");
            for (const m of Array.from(text.matchAll(importRe))) {
                const spec = m[1] ?? m[2];
                if (!spec.startsWith(".")) continue; // an npm package such as "three"
                const target = path.resolve(path.dirname(file), spec);
                const inside = (dir: string) => target === dir || target.startsWith(dir + path.sep);
                if (!inside(ROOT) && !inside(ENGINE)) bad.push(`${rel(file)}: ${spec}`);
            }
        }
        expect(bad).toEqual([]);
    });

    test("every folder has a README.md with a '## Contents:' list", () => {
        const missing = folders(ROOT).filter(dir => {
            const readme = path.join(dir, "README.md");
            return !fs.existsSync(readme) || !fs.readFileSync(readme, "utf8").includes("## Contents:");
        }).map(d => rel(d) || ".");
        expect(missing).toEqual([]);
    });

    test("@ASerializable and @ALabel names are unique and start with 'fpexamples.'", () => {
        const seen = new Map<string, string>();
        const problems: string[] = [];
        for (const file of sourceFiles) {
            const text = fs.readFileSync(file, "utf8");
            for (const m of Array.from(text.matchAll(/@(ASerializable|ALabel)\(\s*["']([^"']+)["']\s*\)/g))) {
                const name = m[2];
                if (!name.startsWith("fpexamples.")) problems.push(`${rel(file)}: ${name} doesn't start with fpexamples.`);
                if (seen.has(name)) problems.push(`${name} is used in both ${seen.get(name)} and ${rel(file)}`);
                seen.set(name, rel(file));
            }
        }
        expect(problems).toEqual([]);
    });

    test("every scene folder has index.ts, README.md and thumbnail.png", () => {
        const scenes = fs.readdirSync(ROOT, {withFileTypes: true})
            .filter(e => e.isDirectory() && !NOT_SCENES.has(e.name)).map(e => e.name);
        expect(scenes.length).toBeGreaterThan(0);
        const missing: string[] = [];
        for (const scene of scenes) {
            for (const file of ["index.ts", "README.md", "thumbnail.png"]) {
                if (!fs.existsSync(path.join(ROOT, scene, file))) missing.push(`${scene}/${file}`);
            }
        }
        expect(missing).toEqual([]);
    });

    test("every scene's index.ts has a Description with a summary and features (shown above the render window)", () => {
        const scenes = fs.readdirSync(ROOT, {withFileTypes: true})
            .filter(e => e.isDirectory() && !NOT_SCENES.has(e.name)).map(e => e.name);
        const missing = scenes.filter(scene => {
            const text = fs.readFileSync(path.join(ROOT, scene, "index.ts"), "utf8");
            return !/Description:\s*\{/.test(text) || !/summary:/.test(text) || !/features:\s*\[/.test(text);
        });
        expect(missing).toEqual([]);
    });
});
