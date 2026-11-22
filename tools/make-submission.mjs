#!/usr/bin/env node
/**
 * Packages this project for submission: `yarn submission` (or `node tools/make-submission.mjs`).
 *
 * Writes `submission.zip` in the project folder. It contains:
 * - the working tree, minus `node_modules/`, `build/`, `build-examplegallery/`, `.git/`, any earlier `submission.zip`
 *   and OS clutter (`.DS_Store`, `__MACOSX/`, `Thumbs.db`, `desktop.ini`);
 * - `history.bundle`, made with `git bundle create history.bundle --all`: every branch and commit, which can be
 *   restored with `git clone history.bundle`. It leaves out `.git/config` (remote URLs can hold access tokens), hooks
 *   and other local state.
 *
 * It stops if this folder isn't the top of its own git repository, or if the repository has no commits. If there are
 * uncommitted changes it stops and asks you to commit them; `yarn submission --force` packages the files anyway.
 *
 * Runs on any system with Node and Git: zipping is done here (with the `fflate` package), not by `zip`, `tar` or
 * PowerShell, and paths inside the zip always use `/`.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {Zip, ZipDeflate, ZipPassThrough} from "fflate";

/** The project folder: the parent of this script's folder, wherever the command is run from. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ZIP_NAME = "submission.zip";
const BUNDLE_NAME = "history.bundle";

/** Folders skipped at any depth. */
const SKIP_DIRS_ANYWHERE = new Set(["node_modules", ".git", "__MACOSX"]);
/** Folders skipped only at the top level (build output). */
const SKIP_DIRS_AT_ROOT = new Set(["build", "build-examplegallery"]);
/** Files skipped at any depth (`.git` can also be a file, in a linked worktree). */
const SKIP_FILES_ANYWHERE = new Set([".DS_Store", "Thumbs.db", "desktop.ini", ".git"]);
/** Files skipped only at the top level: earlier output, which would otherwise end up inside the new zip. */
const SKIP_FILES_AT_ROOT = new Set([ZIP_NAME, BUNDLE_NAME]);

/** Extensions of formats that are already compressed; they are stored as-is instead of being compressed again. */
const STORE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".glb", ".ktx2", ".mp3", ".mp4", ".ogg",
    ".m4a", ".webm", ".zip", ".gz", ".bundle"]);

/** Zip headers can only hold dates from 1980 to 2099; files dated outside that range get the nearest allowed date. */
const MIN_ZIP_DATE = new Date(1980, 0, 2).getTime();
const MAX_ZIP_DATE = new Date(2099, 11, 31).getTime();

/** The zip format used here (no ZIP64) can't address more than 4 GiB. */
const MAX_TOTAL_BYTES = 4 * 1024 * 1024 * 1024 - 64 * 1024 * 1024;

/** An error whose message is shown to the user as is, without a stack trace. */
class SubmissionError extends Error {}

/** Runs git with `args` in the project folder and returns its stdout. Throws a SubmissionError if git is missing. */
function git(args, options = {}) {
    try {
        return execFileSync("git", args, {cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
            stdio: ["ignore", "pipe", "pipe"], ...options});
    } catch (e) {
        if (e.code === "ENOENT") throw new SubmissionError("Git isn't installed (or isn't on your PATH). Install it from https://git-scm.com/ and try again.");
        throw e;
    }
}

/** Reads the command-line options. Only `--force` is accepted. */
function parseArgs(argv) {
    for (const a of argv) {
        if (a !== "--force") throw new SubmissionError(`Unknown option "${a}". The only option is --force.`);
    }
    return {force: argv.includes("--force")};
}

/** Stops unless the project folder is the top level of its own git repository, with at least one commit. */
function checkRepository() {
    let top;
    try {
        top = git(["rev-parse", "--show-toplevel"]).trim();
    } catch (e) {
        if (e instanceof SubmissionError) throw e;
        throw new SubmissionError(`${ROOT} isn't a git repository. Submit from your clone of the project (the folder with ` +
            `the .git folder in it), so the zip can include your commit history.`);
    }
    // Compare real paths: /tmp vs /private/tmp on macOS, C:/ vs C:\ and letter case on Windows.
    if (path.relative(fs.realpathSync.native(top), fs.realpathSync.native(ROOT)) !== "") {
        throw new SubmissionError(`${ROOT} isn't the top of its own git repository (the enclosing repository is ${top}). ` +
            `Submit from your clone of the project, which has its own .git folder.`);
    }
    try {
        git(["rev-parse", "--verify", "--quiet", "HEAD"]);
    } catch (e) {
        if (e instanceof SubmissionError) throw e;
        throw new SubmissionError("This repository has no commits yet. Commit your work first.");
    }
}

/** Stops if `git status` shows uncommitted changes (including new files), unless `force` is set. */
function checkCommitted(force) {
    const status = git(["status", "--porcelain"]).split("\n").filter(Boolean);
    if (!status.length) return;
    const shown = status.slice(0, 15).map((l) => `    ${l}`).join("\n");
    const more = status.length > 15 ? `\n    ... and ${status.length - 15} more` : "";
    if (force) {
        console.warn(`Warning: ${status.length} uncommitted change(s). Packaging them anyway (--force); they won't be in history.bundle.\n${shown}${more}\n`);
        return;
    }
    throw new SubmissionError(`You have ${status.length} uncommitted change(s):\n${shown}${more}\n\n` +
        `Commit them first (for example: git add -A, then git commit -m "Final submission"), then run yarn submission again.\n` +
        `To package the files without committing, run: yarn submission --force`);
}

/** Lists the files to zip: every regular file under the project folder except the skipped ones. Symlinks are skipped. */
function listFiles(dir = ROOT, out = []) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const full = path.join(dir, entry.name);
        const atRoot = dir === ROOT;
        if (entry.isDirectory()) {
            if (SKIP_DIRS_ANYWHERE.has(entry.name) || (atRoot && SKIP_DIRS_AT_ROOT.has(entry.name))) continue;
            listFiles(full, out);
        } else if (entry.isFile()) {
            if (SKIP_FILES_ANYWHERE.has(entry.name) || entry.name.startsWith("._")) continue;
            if (atRoot && SKIP_FILES_AT_ROOT.has(entry.name)) continue;
            out.push(full);
        }
    }
    return out;
}

/** Adds one file to the zip under `name` (a `/`-separated path), reading it in chunks. */
function addFile(zip, name, file) {
    const stat = fs.statSync(file);
    const store = STORE_EXTENSIONS.has(path.extname(name).toLowerCase());
    const entry = store ? new ZipPassThrough(name) : new ZipDeflate(name, {level: 6});
    entry.mtime = Math.min(Math.max(stat.mtimeMs, MIN_ZIP_DATE), MAX_ZIP_DATE);
    zip.add(entry);
    const fd = fs.openSync(file, "r");
    try {
        const size = stat.size;
        let offset = 0;
        if (size === 0) entry.push(new Uint8Array(0), true);
        while (offset < size) {
            const chunk = Buffer.alloc(Math.min(1024 * 1024, size - offset));
            const n = fs.readSync(fd, chunk, 0, chunk.length, offset);
            if (n === 0) throw new Error(`${file} got shorter while it was being read`);
            offset += n;
            entry.push(n === chunk.length ? chunk : chunk.subarray(0, n), offset >= size);
        }
    } finally {
        fs.closeSync(fd);
    }
}

/** Writes the zip of `files` (absolute paths under ROOT) plus the bundle to `zipPath`. */
function writeZip(zipPath, files, bundlePath) {
    const out = fs.openSync(zipPath, "w");
    try {
        const zip = new Zip((err, data) => {
            if (err) throw err;
            fs.writeSync(out, data);
        });
        for (const file of files) {
            // Forward slashes inside the zip on every system.
            addFile(zip, path.relative(ROOT, file).split(path.sep).join("/"), file);
        }
        addFile(zip, BUNDLE_NAME, bundlePath);
        zip.end();
    } finally {
        fs.closeSync(out);
    }
}

/** Formats a byte count for people. */
function formatSize(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function main() {
    const {force} = parseArgs(process.argv.slice(2));
    checkRepository();
    checkCommitted(force);

    const files = listFiles().sort();
    const total = files.reduce((sum, f) => sum + fs.statSync(f).size, 0);
    if (total > MAX_TOTAL_BYTES) {
        throw new SubmissionError(`The files to package add up to ${formatSize(total)}, more than a zip can hold here (4 GB). ` +
            `Remove large files you don't need (videos, extra models) and try again.`);
    }

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "submission-"));
    const zipPath = path.join(ROOT, ZIP_NAME);
    try {
        const bundlePath = path.join(tmp, BUNDLE_NAME);
        git(["bundle", "create", bundlePath, "--all"]);
        git(["bundle", "verify", bundlePath]);
        const commits = git(["rev-list", "--all", "--count"]).trim();

        // Write next to the bundle first, so a failure never leaves a half-written zip (or destroys an older one).
        const tmpZip = path.join(tmp, ZIP_NAME);
        writeZip(tmpZip, files, bundlePath);
        fs.copyFileSync(tmpZip, zipPath);
        console.log(`Packaged ${files.length} files and ${BUNDLE_NAME} (${commits} commit${commits === "1" ? "" : "s"}).`);
        console.log(`Created ${zipPath} (${formatSize(fs.statSync(zipPath).size)}). Upload this file.`);
    } finally {
        fs.rmSync(tmp, {recursive: true, force: true});
    }
}

try {
    main();
} catch (e) {
    if (e instanceof SubmissionError) {
        console.error(`\nNo submission was created: ${e.message}`);
    } else {
        const detail = e.stderr ? String(e.stderr).trim() : "";
        console.error(`\nNo submission was created: ${e.message}${detail ? `\n${detail}` : ""}`);
    }
    process.exitCode = 1;
}
