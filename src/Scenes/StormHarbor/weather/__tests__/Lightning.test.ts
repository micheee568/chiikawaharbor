import {flashEnvelope, Lightning} from "../Lightning";

describe("flashEnvelope", () => {
    it("has two peaks and ends dark", () => {
        const samples = Array.from({length: 101}, (_, i) => flashEnvelope(i / 100));
        const peaks = samples.filter((v, i) => i > 0 && i < 100 && v > samples[i - 1] && v >= samples[i + 1]);
        expect(peaks.length).toBe(2);
        expect(samples[0]).toBeLessThan(0.2);
        expect(samples[100]).toBe(0);
    });
});

describe("Lightning", () => {
    const scene = {calls: [] as number[], addTimedAction(_: any, duration: number) { this.calls.push(duration); return "x"; }};

    it("never strikes in calm weather", () => {
        const lightning = new Lightning(scene);
        for (let t = 0; t < 60; t += 0.1) lightning.update(t, 0.4);
        expect(scene.calls.length).toBe(0);
    });

    it("strikes every 4 to 15 s in a storm", () => {
        const lightning = new Lightning(scene);
        lightning.update(0, 0.6);
        const wait = lightning.nextStrikeTime!;
        expect(wait).toBeGreaterThanOrEqual(4);
        expect(wait).toBeLessThanOrEqual(15);
        lightning.update(wait, 0.6);
        expect(scene.calls[0]).toBeCloseTo(0.4);
    });
});
