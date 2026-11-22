import {AObject} from "../base";
import {AModelGraph} from "./AModelGraph";
import {AGLSceneView, AGLSceneViewMap} from "./AGLSceneView";
import {ARenderTarget} from "../rendering/target/ARenderTarget";
import {ASceneController} from "./ASceneController";

/**
 * Holds an {@link AGLSceneController}'s scene views (by name) and its render targets.
 */
export class ASceneViewsAndTargets extends  AObject{
    protected _sceneViews:AGLSceneViewMap=new AGLSceneViewMap();
    _renderTargets:ARenderTarget[]=[];


    //<editor-fold desc="Render Targets">

    /** Render targets added with `addRenderTarget`/`addNamedRenderTarget`, in the order they were added. */
    get renderTargets(){
        return this._renderTargets;
    }

    /** Adds an unnamed floating-point RGBA render target of the given size (in pixels), gives it an automatic name
     * (`target0`, `target1`, ...), and returns it. */
    addRenderTarget(width:number, height:number):ARenderTarget{
        return this.addNamedRenderTarget(this.uniqueTargetName("target"), ARenderTarget.CreateFloatRGBA(width, height));
    }

    /** Registers `target` under `name` (setting `target.name`) and returns it. Throws if the name is taken or the
     * target is already registered. */
    addNamedRenderTarget(name:string, target:ARenderTarget):ARenderTarget{
        if(this.getRenderTarget(name)){
            throw new Error(`A render target named "${name}" already exists.`);
        }
        if(this._renderTargets.includes(target)){
            throw new Error(`Render target "${target.name}" is already registered.`);
        }
        target.name = name;
        this._renderTargets.push(target);
        return target;
    }

    /** Returns the render target named `name`, or `undefined`. */
    getRenderTarget(name:string):ARenderTarget|undefined{
        return this._renderTargets.find(t=>t.name===name);
    }

    /** Returns `prefix` followed by the smallest number that makes a name no target has yet. */
    uniqueTargetName(prefix:string):string{
        let i = 0;
        while(this.getRenderTarget(`${prefix}${i}`)){i++;}
        return `${prefix}${i}`;
    }

    /** Frees `target` and removes it from the list. Returns whether it was registered. */
    removeRenderTarget(target:ARenderTarget):boolean{
        const i = this._renderTargets.indexOf(target);
        if(i<0){return false;}
        this._renderTargets.splice(i,1);
        target.release();
        return true;
    }

    //</editor-fold>


    //<editor-fold desc="Scene Views">

    /** The scene views, keyed by name. */
    get sceneViews():AGLSceneViewMap{
        return this._sceneViews;
    }

    /** Calls `f` on every scene view. */
    mapOverSceneViews(f:(rp:AGLSceneView)=>void){
        this.sceneViews.mapOverSceneViews(f);
    }

    /**
     * Creates an {@link AGLSceneView} that shows `modelGraph` and stores it under `name`. Throws if a scene view with
     * that name already exists.
     * @returns the new scene view
     */
    createSceneView(sceneController:ASceneController, name:string, modelGraph:AModelGraph){
        if(this.sceneViews.has(name)){
            throw new Error(`SceneView ${name} already exists`);
        }
        this.sceneViews.set(name, new AGLSceneView(sceneController, modelGraph));
        return this.sceneViews.get(name);
    }
    //</editor-fold>

    /** Releases all scene views and render targets. */
    release(){
        this.releaseSceneViews();
        this.releaseTargets();
    }

    /** Releases all scene views. */
    releaseSceneViews(){
        this.sceneViews.release()
    }

    /** Frees all render targets and empties the list. */
    releaseTargets():void{
        for(let a of this.renderTargets){
            a.release();
        }
        this._renderTargets = [];
    }

}
