export function linearizeDepth(d: number, near: number, far: number): number {
    const zNdc = 2 * d - 1;
    return 2 * near * far / (far + near - zNdc * (far - near));
}

export function depthFromEyeDistance(z: number, near: number, far: number): number {
    const zNdc = (far + near - 2 * near * far / z) / (far - near);
    return (zNdc + 1) / 2;
}
