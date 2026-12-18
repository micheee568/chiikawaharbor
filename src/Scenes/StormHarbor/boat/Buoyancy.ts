import {Vec2} from "../../../anigraph";

export interface HeightField {
    heightAt(x: number, y: number, t: number): number;
}

export interface SurfacePose {
    height: number;
    pitch: number;
    roll: number;
}

export function sampleSurfacePose(
    field: HeightField,
    center: Vec2,
    heading: number,
    length: number,
    width: number,
    t: number
): SurfacePose {
    // forward unit vector and port unit vector (forward turned 90 degrees to the left)
    const fx = Math.cos(heading);
    const fy = Math.sin(heading);
    const sx = -fy;
    const sy = fx;

    // four points under the hull
    const hBow = field.heightAt(center.x + fx * length / 2, center.y + fy * length / 2, t);
    const hStern = field.heightAt(center.x - fx * length / 2, center.y - fy * length / 2, t);
    const hPort = field.heightAt(center.x + sx * width / 2, center.y + sy * width / 2, t);
    const hStarboard = field.heightAt(center.x - sx * width / 2, center.y - sy * width / 2, t);

    return {
        height: (hBow + hStern + hPort + hStarboard) / 4,
        pitch: Math.atan2(hBow - hStern, length),
        roll: Math.atan2(hPort - hStarboard, width),
    };
}