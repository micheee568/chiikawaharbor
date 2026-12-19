import {SeededRandom} from "../../../anigraph";
import {AudioManager} from "../../../anigraph/audio/AAudioManager";

export const THUNDER_SOUNDS = ["thunder1"];
const FLASH_DURATION = 0.4;

interface RunsTimedActions {
    addTimedAction(callback: (progress: number) => any, duration: number, actionOverCallback?: () => void,
                   tween?: undefined, handle?: string): string | undefined;
}

export function flashEnvelope(progress: number): number {
    const pulse = (center: number, width: number) => Math.exp(-(((progress - center) / width) ** 2));
    return progress >= 1 ? 0 : Math.max(pulse(0.12, 0.08), 0.8 * pulse(0.55, 0.12));
}

export class Lightning {
    brightness = 0;
    enabled = true;
    nextStrikeTime?: number;
    random = new SeededRandom(7620);

    constructor(public scene: RunsTimedActions) {
    }

    update(t: number, stormLevel: number) {
        if (!this.enabled || stormLevel <= 0.5) {
            this.nextStrikeTime = undefined;
            return;
        }
        if (this.nextStrikeTime === undefined) {
            const longest = 15 - 11 * Math.min((stormLevel - 0.5) / 0.5, 1);
            this.nextStrikeTime = t + 4 + this.random.rand() * (longest - 4);
        } else if (t >= this.nextStrikeTime) {
            this.nextStrikeTime = undefined;
            this.strike();
        }
    }

    strike() {
        this.scene.addTimedAction(p => this.brightness = flashEnvelope(p), FLASH_DURATION,
            () => this.brightness = 0, undefined, "lightning");
        const delay = 0.5 + this.random.rand() * 2.5;
        const thunder = THUNDER_SOUNDS[this.random.randInt(THUNDER_SOUNDS.length - 1)];
        this.scene.addTimedAction(() => {}, delay, () => AudioManager.getSound(thunder)?.play());
    }
}
