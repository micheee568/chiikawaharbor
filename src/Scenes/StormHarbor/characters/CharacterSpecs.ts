import {Color, V3, Vec3} from "../../../anigraph";
import {Palette} from "../StormHarborConstants";

export interface CharacterSpec {
    name: string;
    bodyColor: Color;
    bodyRadii: Vec3;
    earColor: Color;
    innerEarColor: Color;
    earRadii: Vec3;
    earSpread: number;
    cheekColor: Color;
}

export const Chiikawa: CharacterSpec = {
    name: "Chiikawa",
    bodyColor: Palette.cream,
    bodyRadii: V3(0.45, 0.42, 0.5),
    earColor: Palette.cream,
    innerEarColor: Palette.blush,
    earRadii: V3(0.13, 0.13, 0.13),
    earSpread: 0.28,
    cheekColor: Color.FromString("#ff6b94"),
};
