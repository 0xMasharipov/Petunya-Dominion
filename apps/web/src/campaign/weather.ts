import * as THREE from 'three';
/**
 * Falling snow as one batch of points that always surrounds the view: each flake wraps inside a box centred on the camera target,
 * so the cost is constant however far the player looks or zooms.
 */
export class Snowfall {
 readonly points:THREE.Points;private uniforms:{time:{value:number};center:{value:THREE.Vector3};extent:{value:THREE.Vector3};intensity:{value:number};flake:{value:number};pixels:{value:number}};
 constructor(count:number){
  const seeds=new Float32Array(count*3);let n=90217;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};for(let i=0;i<seeds.length;i++)seeds[i]=random();
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(seeds,3));
  this.uniforms={time:{value:0},center:{value:new THREE.Vector3()},extent:{value:new THREE.Vector3(200,90,200)},intensity:{value:0},flake:{value:.5},pixels:{value:900}};
  const material=new THREE.ShaderMaterial({uniforms:this.uniforms,transparent:true,depthWrite:false,vertexShader:`
uniform float time;uniform vec3 center;uniform vec3 extent;uniform float intensity;uniform float flake;uniform float pixels;varying float vAlpha;
void main(){
 vec3 seed=position,p=seed;
 // Each flake falls at its own pace and sways on the wind; fract wraps it back to the top of the box.
 p.y=fract(seed.y-time*(.05+seed.x*.035));
 p.x=fract(seed.x+time*.011+sin(time*.7+seed.z*40.)*.006);
 p.z=fract(seed.z+time*.006+cos(time*.5+seed.x*33.)*.004);
 vec3 world=vec3(center.x+(p.x-.5)*extent.x,center.y+p.y*extent.y,center.z+(p.z-.5)*extent.z);
 vec4 view=viewMatrix*vec4(world,1.);gl_Position=projectionMatrix*view;
 gl_PointSize=max(1.5,flake*(.6+seed.z*.9)*projectionMatrix[1][1]*pixels*.5/max(.1,-view.z));
 // Lighter snow simply shows fewer of the same flakes, so a flurry thickens without popping.
 vAlpha=step(fract(seed.x*91.7+seed.y*13.3),intensity)*smoothstep(0.,.08,p.y)*smoothstep(1.,.9,p.y)*(.55+seed.y*.4);
}`,fragmentShader:`
varying float vAlpha;
void main(){
 float d=length(gl_PointCoord-.5);float alpha=vAlpha*smoothstep(.5,.12,d);if(alpha<.01)discard;
 gl_FragColor=vec4(vec3(.97,.98,1.),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
  this.points=new THREE.Points(geometry,material);this.points.frustumCulled=false;this.points.renderOrder=900;this.points.visible=false;this.points.name='snowfall';
 }
 /** intensity runs from 0 (clear) to 1 (heavy); zoom is the camera distance, which sets how large a volume has to be filled. */
 update(time:number,target:THREE.Vector3,zoom:number,intensity:number,pixelHeight:number){
  this.points.visible=intensity>.01;if(!this.points.visible)return;
  const u=this.uniforms;u.time.value=time;u.center.value.copy(target);u.extent.value.set(zoom*2.6,zoom*.95,zoom*2.6);u.intensity.value=intensity;u.flake.value=Math.max(.16,zoom*.0052);u.pixels.value=pixelHeight;
 }
}
