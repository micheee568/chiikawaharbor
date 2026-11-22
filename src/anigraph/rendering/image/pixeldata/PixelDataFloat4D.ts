import * as THREE from "three";
import {PixelData} from "./PixelData";

/** A four-channel (RGBA) `Float32Array` pixel buffer, uploaded as `THREE.RGBAFormat` / `THREE.FloatType`. */
export class PixelDataFloat4D extends PixelData<Float32Array>{

    get _threeformat(){
        return THREE.RGBAFormat;
    }
    get _threetype(){
        return THREE.FloatType;
    }


    get nChannels(){return 4;}

    /** Returns a copy of the pixel nearest to `(x, y)` as `[r, g, b, a]`. */
    getPixelNN(x:number,y:number): Float32Array{
        return super.getPixelNN(x, y) as Float32Array;
    }
    constructor(width?:number, height?:number, data?:Float32Array, ...args:any[]) {
        super(width, height, 4, data);
    }
}
