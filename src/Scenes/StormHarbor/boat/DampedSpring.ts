export class DampedSpring {
    static step(x: number, v: number, target: number, stiffness: number, damping: number, dt: number): [number, number] {
        // velocity first, then position with the new velocity
        const newV = v + (stiffness * (target - x) - damping * v) * dt;
        const newX = x + newV * dt;
        return [newX, newV];
    }
}