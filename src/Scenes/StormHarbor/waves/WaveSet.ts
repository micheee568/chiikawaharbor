import {AShaderMaterial, V3, Vec3} from "../../../anigraph";
import {WATER_LEVEL} from "../StormHarborConstants";

export class WaveSet {

    //storm would raise wave amplitude
    amplitudeScale: number = 1;

    //height of wave is amplitude * sin(frequency * x + speed * t)
    private wave = {amplitude: 0.3, frequency: 0.4, speed: 1.2};

    heightAt(x: number, y: number, t: number): number {
        const w = this.wave;
        return WATER_LEVEL + this.amplitudeScale * w.amplitude * Math.sin(w.frequency * x + w.speed * t);
    }

    normalAt(x: number, y: number, t: number): Vec3 {
        const w = this.wave;
        const dhdx = this.amplitudeScale * w.amplitude * w.frequency * Math.cos(w.frequency * x + w.speed * t);
        const dhdy = 0;
        return V3(-dhdx, -dhdy, 1).getNormalized();
    }

    //add water shader later
    applyToMaterial(material: AShaderMaterial): void {
    }
}
