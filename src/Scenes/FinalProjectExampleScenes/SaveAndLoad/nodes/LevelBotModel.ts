import {ASerializable} from "../../../../anigraph";
import {LevelPieceModel} from "./LevelPieceModel";

/**
 * A bot: a cube with a cat face on every side. It adds nothing to {@link LevelPieceModel} except its own
 * `@ASerializable` name, which is what lets a saved bot load back as a bot. (Without it, this class would have no
 * name of its own and would be saved as a plain object.)
 */
@ASerializable("fpexamples.saveandload.LevelBotModel")
export class LevelBotModel extends LevelPieceModel {
}
