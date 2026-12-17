import {WaveSet} from "../WaveSet";
import {WATER_LEVEL} from "../../StormHarborConstants";

const XS = [-40, -7.3, 0, 2.5, 18, 55];
const YS = [-30, 0, 12.5];
const TS = [0, 0.7, 3.1, 25];

describe("WaveSet", () => {
    test("heightAt stays within WATER_LEVEL +/- 0.3 * amplitudeScale", () => {
        for (const scale of [1, 2.5]) {
            const waves = new WaveSet();
            waves.amplitudeScale = scale;
            for (const x of XS) for (const y of YS) for (const t of TS) {
                expect(Math.abs(waves.heightAt(x, y, t) - WATER_LEVEL)).toBeLessThanOrEqual(0.3 * scale + 1e-12);
            }
        }
    });

    test("normalAt has length 1", () => {
        const waves = new WaveSet();
        waves.amplitudeScale = 3;
        for (const x of XS) for (const y of YS) for (const t of TS) {
            expect(Math.abs(waves.normalAt(x, y, t).L2() - 1)).toBeLessThan(1e-9);
        }
    });

    test("normalAt matches a central finite difference of heightAt", () => {
        const waves = new WaveSet();
        waves.amplitudeScale = 2;
        const h = 1e-4;
        for (const x of XS) for (const y of YS) for (const t of TS) {
            const dhdx = (waves.heightAt(x + h, y, t) - waves.heightAt(x - h, y, t)) / (2 * h);
            const dhdy = (waves.heightAt(x, y + h, t) - waves.heightAt(x, y - h, t)) / (2 * h);
            const len = Math.sqrt(dhdx * dhdx + dhdy * dhdy + 1);
            const n = waves.normalAt(x, y, t);
            expect(Math.abs(n.x - (-dhdx / len))).toBeLessThan(1e-3);
            expect(Math.abs(n.y - (-dhdy / len))).toBeLessThan(1e-3);
            expect(Math.abs(n.z - (1 / len))).toBeLessThan(1e-3);
        }
    });
});
