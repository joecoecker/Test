// Stadtverkehr. v und q in m/s (vorwärts, rechts), a in rad (positiv nach links).
// Die Außenwelt liefert Kollisionen über w, die Lenkung hat ihre eigene Gierrate.
const pkw = { radstand: 2.8, motor: 8.7, spitze: 52.78, bremse: 13, lenkung: .62, haftung: 12.8, traegheit: 1 };
const profile = [
  pkw,
  { radstand: 1.15, motor: 3.8, spitze: 10.5, bremse: 7, lenkung: .60, haftung: 7.6, traegheit: .68 },
  { radstand: 1.54, motor: 11.6, spitze: 47, bremse: 12.5, lenkung: .51, haftung: 12, traegheit: .76 },
  { ...pkw, motor: 8, traegheit: 1.06 },
  { radstand: 5.6, motor: 4.7, spitze: 30, bremse: 9, lenkung: .60, haftung: 9, traegheit: 1.52 }
];
const taxi = { ...pkw, motor: 7.4, spitze: 46, lenkung: .66, traegheit: 1.14 };
const begrenze = (x,limit=1) => Math.max(-limit,Math.min(x,limit));
const weich = (x,ziel,rate,dt) => x + (ziel-x)*(-Math.expm1(-rate*dt));
const abbau = (v,delta) => Math.sign(v)*Math.max(0,Math.abs(v)-delta);

export function fahrwerkReset(auto) {
  auto.fahrt = null;
  auto.st = auto.gas = auto.rt = 0;
  auto.gr = 14;
}

export function fahrwerk(auto, dt, lenken, pedal, handbremse, empfindlichkeit, boden) {
  const typ = auto.fz || 0;
  const profil = typ===3 && auto.fk===117 ? taxi : profile[typ] || pkw;
  const rad = typ===1 || typ===2;
  const f = auto.fahrt ??= { gier:0, griff:1, pause:0, nick:0, rolle:0, tempo:0, blick:0 };
  auto.q ??= 0;
  auto.w ??= 0;
  const blockiert = !!(auto.ex || auto.luft);
  if (blockiert) { pedal=0; handbremse=false }
  if (auto.ex) lenken=0;
  const n = Math.max(1,Math.ceil(dt*120));
  const h = dt/n;
  for(let i=0;i<n;i++){
    const alt = auto.v, tempo = Math.abs(alt);
    const bremst = pedal*alt < -.025;
    const hb = handbremse && !rad;
    f.griff = weich(f.griff,boden,5,h);
    const grip = f.griff;
    const last = bremst || handbremse || f.pause>0 ? 0 : Math.abs(pedal);
    auto.gas = weich(auto.gas,last,last>auto.gas?10:21,h);
    f.pause = pedal ? Math.max(0,f.pause-h) : 0;
    if(!auto.luft){
      // S bremst zuerst. Kurz im Stand halten, bevor der Rückwärtsgang greift.
      if(bremst || handbremse){
        const bremskraft = bremst ? profil.bremse : rad ? profil.bremse*.9 : 6.4;
        auto.v = abbau(alt,bremskraft*grip*h);
        if(bremst && !auto.v) f.pause=.23;
      }else if(pedal && !f.pause){
        const vmax = pedal>0 ? profil.spitze : typ===1 ? 1.5 : typ===4 ? 6 : 9;
        const kraft = pedal>0 ? profil.motor : 4.6;
        const faktor = Math.max(0,1-(tempo/vmax)**1.65);
        auto.v += Math.sign(pedal)*kraft*auto.gas*faktor*Math.sqrt(grip)*h;
      }
      const widerstand = (auto.ex?4*tempo:0) + (1-grip)*tempo*.22 +
        (!pedal || f.pause ? (typ===1 ? .36 : .92)+tempo*.035+tempo*tempo*.0008 : 0);
      auto.v = abbau(auto.v,widerstand*h);
    }

    // Bei Schrittgeschwindigkeit voller Einschlag, bei Tempo begrenzte Querbeschleunigung.
    const L = profil.radstand, mu = profil.haftung*grip;
    const direkt = Math.max(.75,begrenze(empfindlichkeit || 1,1.3));
    const maxWinkel = Math.min(profil.lenkung, Math.atan(L*mu*(hb?2.45:1.24)/(tempo*tempo+.01)));
    const ziel = Math.min(profil.lenkung,maxWinkel*direkt)*begrenze(lenken);
    const ruecklauf = ziel*auto.st<0 || Math.abs(ziel)<Math.abs(auto.st);
    auto.st = weich(auto.st,ziel,(ruecklauf?15:9.5)/profil.traegheit,h);
    let quer = 0;
    if(!auto.luft){
      const soll = auto.v*Math.tan(auto.st)/L;
      const dynamik = Math.min(1,Math.max(0,(tempo-3)/4));
      // Kräfte am Vorder- und Hinterrad. Die Handbremse reduziert nur den Halt hinten.
      auto.gr = Math.min(14,(auto.gr??14)+h*22);
      const halt = mu*(.5+.5*auto.gr/14);
      const hebel = L*.5;
      const feder = 88/Math.max(6,tempo);
      const vorn = begrenze((auto.v*Math.tan(auto.st)-auto.q-hebel*f.gier)*feder,halt*(bremst ? .79 : 1));
      const hinten = begrenze((hebel*f.gier-auto.q)*feder*1.14,halt*(hb ? .24 : 1.06));
      const moment = (vorn-hinten)/(L*profil.traegheit);
      const sicher = begrenze(soll,mu/Math.max(tempo,1));
      const gier = f.gier + (moment + (sicher-f.gier)*(hb?1.4:5.8))*h;
      const langsam = weich(f.gier,soll,17/profil.traegheit,h);
      f.gier = begrenze(langsam+(gier-langsam)*dynamik,Math.min(1.95,(hb?2.2:1.12)*mu/Math.max(1,tempo)));
      quer = (vorn+hinten)*.5;
      const rangieren = weich(auto.q,hebel*f.gier,19,h);
      auto.q = rangieren + (auto.q+quer*h-rangieren)*dynamik;
      auto.v = abbau(auto.v,Math.abs(vorn*Math.sin(auto.st))*.5*h);
    }else f.gier = weich(f.gier,0,1.25,h);

    // Impuls in die gedrehte Fahrzeugbasis übertragen, auch bei Sprüngen und Remplern.
    const da = (auto.w-f.gier)*h;
    auto.a += da;
    auto.w *= Math.exp(-h*(auto.luft ? .5 : 2.8));
    const c=Math.cos(da),s=Math.sin(da),v=auto.v;
    auto.v = v*c-auto.q*s;
    auto.q = auto.q*c+v*s;
    // Auch nach einer Kurve im Stand einrasten. Rundungsreste dürfen
    // den Richtungswechsel nicht bei jedem Teilschritt neu auslösen.
    if(!auto.luft && (!pedal || f.pause || handbremse) && Math.hypot(auto.v,auto.q)<.025) {
      auto.v=auto.q=f.gier=0;
    }
    const ca=Math.cos(auto.a),sa=Math.sin(auto.a);
    auto.x += (-sa*auto.v+ca*auto.q)*h;
    auto.z += (-ca*auto.v-sa*auto.q)*h;

    f.nick = weich(f.nick,auto.luft?0:begrenze((auto.v-alt)/h,14)*.003,8,h);
    f.rolle = weich(f.rolle,begrenze(quer/13)*(rad?-.32:.052),8,h);
    f.tempo = weich(f.tempo,Math.min(1,tempo/43),3,h);
    f.blick = weich(f.blick,begrenze(auto.q/Math.max(9,tempo),.45)*.55,7,h);
  }
  const schlupf = Math.abs(auto.q-profil.radstand*.5*f.gier);
  auto.rt = auto.luft || typ===1 ? 0 : Math.max(0,schlupf-2.2)+(handbremse&&Math.abs(auto.v)>4?2:0);
}
