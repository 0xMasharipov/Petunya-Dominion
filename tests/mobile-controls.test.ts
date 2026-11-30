import test from 'node:test';
import assert from 'node:assert/strict';
import {touchMetrics,touchCamera,zoomDistance} from '../apps/web/src/campaign/touchCamera.ts';
test('touch camera combines pinch, translation and rotation without changing focus on a stationary pinch',()=>{
 const start=touchMetrics([{x:100,y:200},{x:200,y:200}])!;
 const pinch=touchCamera(start,touchMetrics([{x:50,y:200},{x:250,y:200}])!,100,0,800);
 assert.equal(pinch.distance,50);assert.equal(pinch.angle,0);assert.ok(pinch.pan.x===0&&pinch.pan.z===0);
 const moved=touchCamera(start,touchMetrics([{x:180,y:180},{x:180,y:380}])!,100,0,800);
 assert.equal(moved.distance,50);assert.equal(moved.angle,-Math.PI/2);assert.ok(moved.pan.x<0&&moved.pan.z<0);
});
test('touch rotation crosses the angle seam continuously and zoom remains bounded',()=>{
 const start={x:0,y:0,distance:100,angle:Math.PI-.01},current={...start,angle:-Math.PI+.01};
 assert.ok(Math.abs(touchCamera(start,current,100,1,800).angle-.98)<1e-10);
 assert.equal(zoomDistance(100,.001),25);assert.equal(zoomDistance(100,1000),850);
 assert.equal(touchMetrics([{x:0,y:0}]),null);
 const overlap=touchMetrics([{x:0,y:0},{x:0,y:0}])!;assert.equal(overlap.distance,1);assert.ok(Number.isFinite(touchCamera(start,overlap,100,0,800).distance));
});
