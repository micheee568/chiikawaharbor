import {AShaderMaterial, V2, V3, V4, Vec2, Vec3} from "../../../anigraph";
import {WATER_LEVEL} from "../StormHarborConstants";

//1d wave
export interface WaveComponent {
    direction: Vec2;
    amplitude: number;
    wavelength: number;
    phase: number;
}

export class WaveSet {

    static MAX_WAVES = 4;

    //storm would raise wave amplitude
    amplitudeScale: number = 1;

    components: WaveComponent[];

    constructor(components?: WaveComponent[]) {
        this.components = components ?? [];
    }

    //4 waves
    static Default(): WaveSet {
        const wave = (dx: number, dy: number, amplitude: number, wavelength: number, phase: number): WaveComponent =>
            ({direction: V2(dx, dy).getNormalized(), amplitude, wavelength, phase});
        return new WaveSet([
            wave(1, 0.2, 0.25, 18, 0),
            wave(0.6, 1, 0.15, 9, 1.3),
            wave(-0.4, 1, 0.08, 5, 2.1),
            wave(1, -0.7, 0.04, 2.7, 4.0),
        ]);
    }

    waveNumber(c: WaveComponent): number {
        return 2 * Math.PI / c.wavelength;
    }

    angularFrequency(c: WaveComponent): number {
        return Math.sqrt(9.8 * this.waveNumber(c));
    }

    private phaseOf(c: WaveComponent, x: number, y: number, t: number): number {
        const k = this.waveNumber(c);
        return k * (c.direction.x * x + c.direction.y * y) - this.angularFrequency(c) * t + c.phase;
    }

    heightAt(x: number, y: number, t: number): number {
        let sum = 0;
        for (const c of this.components) {
            sum += c.amplitude * Math.sin(this.phaseOf(c, x, y, t));
        }
        return WATER_LEVEL + this.amplitudeScale * sum;
    }

    normalAt(x: number, y: number, t: number): Vec3 {
        let dzdx = 0;
        let dzdy = 0;
        for (const c of this.components) {
            const slope = c.amplitude * this.waveNumber(c) * Math.cos(this.phaseOf(c, x, y, t));
            dzdx += slope * c.direction.x;
            dzdy += slope * c.direction.y;
        }
        return V3(-this.amplitudeScale * dzdx, -this.amplitudeScale * dzdy, 1).getNormalized();
    }

    //send waves to water shader
    applyToMaterial(material: AShaderMaterial): void {
        const count = Math.min(this.components.length, WaveSet.MAX_WAVES);
        const waveA = [];
        const waveB = [];
        for (let i = 0; i < WaveSet.MAX_WAVES; i++) {
            if (i < count) {
                const c = this.components[i];
                waveA.push(V4(c.direction.x, c.direction.y, c.amplitude * this.amplitudeScale, this.waveNumber(c)));
                waveB.push(V4(this.angularFrequency(c), c.phase, 0, 0));
            } else {
                waveA.push(V4(0, 0, 0, 0));
                waveB.push(V4(0, 0, 0, 0));
            }
        }
        material.setUniform("waveA", waveA.map(v => v.asThreeJS()));
        material.setUniform("waveB", waveB.map(v => v.asThreeJS()));
        material.setUniform("waveCount", count, "int");
    }
}
