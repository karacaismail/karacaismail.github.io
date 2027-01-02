// Her hareketli parça tek geometri ve tek çizim çağrısı kullanır.
// Karakter seçimi motorun hücre, can ve süre bilgilerine erişmez.
export const KAHRAMANLAR = ['Bora', 'Alev', 'Luna', 'Kaya'];
export const KARAKTER_KUTUSU = Object.freeze({ yari: 0.48, boy: 1.43 });

export function karakterKur(T, G, M, ad = 'Bora', portre = false) {
  const govde = new T.Group();
  const bodyMat = M(new T.MeshStandardMaterial({vertexColors:true, roughness:0.62}));
  const [ten,zirh,sim] = {
    Bora:[0x1acaa9,0x134764,0xffbc41], Alev:[0xff603d,0x69223b,0xffdd66],
    Luna:[0xb391ff,0x422588,0x61efff], Kaya:[0xffac27,0x523043,0xe6fcff],
  }[ad];
  const koyu=0x13182c, beyaz=0xfff9df;
  const kure = new T.SphereGeometry(1,12,8);
  const sivri = new T.ConeGeometry(1,2,9);
  const kristal = new T.OctahedronGeometry(1);
  function parca(ust,x,y,z,ciz){
    const konum=[], normal=[], renk=[], indis=[];
    function ekle(r,px,py,pz,w,h,d,aci=0,tur=kure){
      const g=tur.clone().scale(w,h,d).rotateZ(aci).translate(px,py,pz);
      const c=new T.Color(r), bas=konum.length/3;
      const n=g.attributes.position.count;
      for(let i=0;i<n;i++) renk.push(c.r,c.g,c.b);
      if(g.index) for(const j of g.index.array) indis.push(bas+j);
      else for(let j=0;j<n;j++) indis.push(bas+j);
      konum.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
    }
    ciz(ekle);
    const geo=G(new T.BufferGeometry());
    geo.setIndex(indis);
    for(const [k,v] of Object.entries({position:konum,normal,color:renk}))
      geo.setAttribute(k,new T.Float32BufferAttribute(v,3));
    const m=new T.Mesh(geo,bodyMat);
    m.position.set(x,y,z);
    m.castShadow=true;
    ust.add(m);
    return m;
  }
  const ust=new T.Group();
  govde.add(ust);
  const kollar=[],ayaklar=[];
  parca(ust,0,0,0,p=>{
    p(zirh,0,.7,0,.365,.36,.26);
    p(ten,0,.89,0,.475,.31,.32);
    p(sim,0,1.05,0,.39,.11,.32);
    p(zirh,0,.85,.30,.21,.19,.09,0,kristal);
    p(sim,0,.85,.36,.132,.16,.07,0,kristal);
    p(sim,0,.86,-.31,.16,.22,.07,0,kristal);
    if(ad==='Luna') for (const s of [-1,1]) {
      p(sim,s*.47,.88,-.22,.13,.39,.093,-s*.65,kristal);
    }
  });
  // Dik oyun kamerasına doğru bakar. Portre kamerası zaten göz hizasında.
  const bas = parca(ust,0,1.39,0,ekle=>{
    const p = (renk,x,y,...diger) => ekle(renk,x,y-1.39,...diger);
    p(ten,0,1.39,0,.45,.39,.38);
    p(zirh,0,1.41,.275,.411,.213,.14);
    for(const s of [-1,1]){
      p(beyaz,s*.176,1.405,.402,.131,.079,.04,s*.24);
      p(koyu,s*.147,1.41,.435,.047,.067,.018);
      p(beyaz,s*.134,1.434,.454,.017,.017,.008);
      p(zirh,s*.185,1.507,.379,.179,.046,.048,s*.27);
      if(ad==='Bora'){
        // Bekçinin dışa kıvrılan fildişi boynuzları
        p(sim,s*.38,1.59,0,.143,.133,.154);
        p(beyaz,s*.495,1.737,0,.127,.225,.127,-s*.43,sivri);
      }else if(ad==='Luna'){
        p(zirh,s*.24,1.69,0,.123,.36,.095,-s*.31);
        p(sim,s*.24,1.72,.056,.073,.27,.059,-s*.31);
      }else if(ad==='Kaya'){
        p(zirh,s*.395,1.42,0,.128,.217,.202);
        p(sim,s*.41,1.46,0,.105,.14,.217);
      }else{
        p(sim,s*.18,1.73,0,.12,.19,.15,-s*.45,kristal);
      }
    }
    if(ad==='Alev') for(let i=0;i<4;i++) p(sim,0,1.78-i*.095,.1-i*.17,.142,.272,.158,0,kristal);
    if(ad==='Kaya') p(zirh,0,1.708,0,.468,.152,.39);
    p(sim,0,1.633,.3,.083,.115,.052,0,kristal);
  });
  if (!portre) bas.rotation.x = -.62;
  for(const s of [-1,1]){
    kollar.push(parca(ust,s*.435,.93,0,p=>{
      p(ten,s*.043,-.162,0,.142,.242,.159,s*.23);
      p(zirh,s*.034,.03,0,.191,.157,.211);
      if(ad==='Kaya') p(sim,s*.06,.135,0,.207,.19,.216,-s*.6,kristal);
      p(sim,s*.093,-.239,.042,.163,.078,.164,s*.19);
      p(ten,s*.103,-.376,.098,.179,.17,.179);
      p(ten,s*.018,-.36,.222,.082,.092,.073);
    }));
    ayaklar.push(parca(govde,s*.205,.48,0,p=>{
      p(ten,0,-.116,0,.136,.215,.146);
      p(zirh,s*.03,-.317,.056,.193,.162,.25);
      p(sim,s*.028,-.227,.012,.16,.062,.157);
    }));
  }
  const glow=new T.PointLight(ten,1.5,6);
  glow.position.y=1.2;
  govde.add(glow);
  function canlandir(saat,yuru,az){
    const nefes=az||yuru?0:Math.sin(saat*.003);
    const adim=az||!yuru?0:Math.sin(saat*.021);
    ust.position.y=.018*nefes+.029*Math.abs(adim);
    ust.rotation.y=adim*.11;
    for(let i=0;i<2;i++){
      const yon=i?1:-1;
      ayaklar[i].rotation.x=yon*adim*.52;
      ayaklar[i].position.y=.48+Math.max(0,yon*adim)*.072;
      kollar[i].rotation.x=-yon*adim*.55-.12;
      kollar[i].rotation.z=yon*nefes*.035;
    }
  }
  govde.userData={bodyMat,glow,canlandir};
  govde.scale.setScalar(.68);
  return govde;
}
