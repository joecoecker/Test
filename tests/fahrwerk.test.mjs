// Aus dem Projektordner mit Node 24: node --test tests/fahrwerk.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { fahrwerk, fahrwerkReset } from '../fahrwerk.js';

const wagen = (v=0,fz=0,fk=0) => ({x:0,z:0,a:0,v,fz,fk,st:0,gas:0});
function fahre(auto,sekunden,ix=0,iy=0,hb=false,boden=1,fps=60){
  for(let i=0;i<Math.round(sekunden*fps);i++) fahrwerk(auto,1/fps,ix,iy,hb,1,boden);
  return auto;
}
test('Anfahren, Ausrollen und Betriebsbremse',()=>{
  const a=fahre(wagen(),2,0,1);
  assert.ok(a.v>14 && a.v<17);
  fahre(a,1);
  assert.ok(a.v>12 && a.v<15);
  fahre(a,1.15,0,-1);
  assert.equal(a.v,0);
  fahre(a,.8,0,-1);
  assert.ok(a.v < -1);
});
test('Nach der Rechtskurve bis zum Rückwärtsgang durchbremsen',()=>{
  const a=fahre(wagen(),2,0,1);
  fahre(a,.5,1);
  assert.ok(a.x>0 && a.a<0);
  fahre(a,1.7,0,-1);
  assert.ok(a.v < -1);
  const vorher=a.a;
  fahre(a,1,1,-1);
  assert.ok(a.a>vorher);
});
test('Gleiche Fahrt bei verschiedenen Bildraten',()=>{
  const runde=fps=>{
    const a=wagen();
    for(const [t,x,y,b] of [[3,0,1,false],[.5,1,0,false],[.5,-1,0,true],[1,0,1,false]])
      fahre(a,t,x,y,b,1,fps);
    return a;
  };
  const b=runde(60);
  for(const fps of [20,30,90,120,144]){
    const a=runde(fps);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.25);
    assert.ok(Math.abs(a.a-b.a)<.015);
  }
});
test('Handbremse löst das Heck, nach dem Loslassen fängt es sich',()=>{
  const a=fahre(wagen(22),.6,1,0,true);
  const b=fahre(wagen(22),.6,1);
  assert.ok(Math.abs(a.q)>Math.abs(b.q)+1 && a.rt>b.rt);
  fahre(a,1);
  assert.ok(Math.abs(a.q)<.2 && Math.abs(a.fahrt.gier)<.05);
});
test('Auf Schnee verlängert sich der Bremsweg',()=>{
  const a=fahre(wagen(20),1.5,0,-1,false,.73);
  const b=fahre(wagen(20),1.5,0,-1);
  assert.ok(a.v>b.v+3 && a.z<b.z);
});
test('Bei hohem Tempo kleinerer Lenkeinschlag, im Stand keine Drehung',()=>{
  const a=fahre(wagen(9),.4,1);
  const b=fahre(wagen(35),.4,1);
  assert.ok(a.st>b.st && Math.abs(a.a)>Math.abs(b.a));
  assert.equal(fahre(wagen(),1,1).a,0);
});
test('Fahrzeugprofile unterscheiden sich, Wechsel löscht Lenk- und Driftzustand',()=>{
  const tempo=[[1],[4],[3,117],[3],[0],[2]].map(([typ,id])=>fahre(wagen(0,typ,id),2,0,1).v);
  assert.deepEqual(tempo,[...tempo].sort((a,b)=>a-b));
  assert.equal(new Set(tempo).size,6);
  const a=fahre(wagen(18),.5,1,0,true);
  fahrwerkReset(a);
  assert.equal(a.fahrt,null);
  assert.equal(a.rt+a.st+a.gas,0);
});
test('In der Luft kein Antrieb, Stoß dreht das Auto ohne den Flugimpuls zu ändern',()=>{
  const a=Object.assign(wagen(21),{luft:1,w:1});
  fahre(a,.5,1,1,true);
  assert.ok(a.a>0 && Math.abs(a.x)<1e-8 && Math.abs(a.z+10.5)<1e-8);
});
