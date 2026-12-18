import {AMeshModel3D, AShaderMaterial, ASerializable, VertexArray3D} from "../../../anigraph";

//small ball that sits at CPU wave height to check it matches the drawn water
@ASerializable("WaveProbeModel")
export class WaveProbeModel extends AMeshModel3D {

    static CreateProbe(material: AShaderMaterial, radius: number = 0.15): WaveProbeModel {
        const probe = new WaveProbeModel();
        probe.setMaterial(material);
        probe.setVerts(VertexArray3D.Sphere(radius));
        return probe;
    }
}
