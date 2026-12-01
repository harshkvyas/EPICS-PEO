// Instanced, flat-shaded toy pieces. Each game describes its world in metres.
class QuestWorld {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.scene = new THREE.Scene();
    this.board = new THREE.Group();this.scene.add(this.board);
    this.camera = new THREE.OrthographicCamera();
    this.transform = new THREE.Object3D();
    this.color = new THREE.Color();
    this.edgeX = new THREE.Vector3();
    this.edgeY = new THREE.Vector3();
    this.faceNormal = new THREE.Vector3();
    this.faceMatrix = new THREE.Matrix4();
    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, 1,0,0, 0,1,0, 0,1,0, 1,0,0, 0,0,0],3));
    triangle.computeVertexNormals();
    this.batches = {};
    const shapes = {
      box: new THREE.BoxGeometry(), round: new THREE.CylinderGeometry(.5, .5, 1, 16),
      cone: new THREE.ConeGeometry(.5, 1, 8), ball: new THREE.IcosahedronGeometry(.5, 1),
      ring: new THREE.TorusGeometry(.44, .06, 6, 28),
      paper: this.paperGeometry(), triangle
    };
    try {
      this.renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, preserveDrawingBuffer:false});
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } catch {
      // The same projected meshes also run on school devices with WebGL disabled.
      const flat = canvas.cloneNode();
      canvas.replaceWith(flat);
      this.canvas = flat;
      this.ctx = flat.getContext('2d');
      this.polygons = [];
    }
    this.material = new THREE.MeshStandardMaterial({roughness:.84, flatShading:true});
    for (const [kind, geometry] of Object.entries(shapes)) {
      const mesh = new THREE.InstancedMesh(geometry, this.material, 480);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.board.add(mesh);
      this.batches[kind] = mesh;
    }
    this.scene.add(new THREE.HemisphereLight(0xfff8eb, 0xc0cfdf, 2));
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.3);
    this.sun.position.set(-5, 12, 7);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {left:-9,right:9,top:9,bottom:-9});
    this.sun.shadow.mapSize.set(1024,1024);
    this.sun.shadow.bias = -.0006;
    this.sun.shadow.normalBias = .025;
    this.scene.add(this.sun);
    this.resize();
  }
  paperGeometry(){
    const nose=[0,0,-.95], keel=[0,-.19,.56];
    const faces=[[nose,[-.98,.06,.63],[-.12,.15,.44]],[nose,[-.12,.15,.44],keel],
      [nose,keel,[.12,.15,.44]],[nose,[.12,.15,.44],[.98,.06,.63]]];
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(faces.flatMap(triangle=>[...triangle,...triangle.slice().reverse()].flat()),3));
    geo.computeVertexNormals();return geo;
  }
  tilt(rx,rz){this.board.rotation.set(rx,0,rz);this.board.updateMatrix();}
  resize(force=false) {
    const w = Math.max(1,this.canvas.clientWidth), h = Math.max(1,this.canvas.clientHeight);
    const changed=this.width!==w||this.height!==h;
    if (!force&&!changed) return;
    this.width = w; this.height = h;
    const aspect = w/h;
    const half = Math.max(this.game.frame || 4.5, (this.game.width || 6.3)/aspect);
    Object.assign(this.camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half,near:.1,far:85});
    this.camera.position.set(...(this.game.camera || [4,8.8,13]));
    this.camera.lookAt(0,this.game.aim ?? .6,0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    if(!changed)return;
    if (this.renderer) this.renderer.setSize(w,h,false);
    else { this.canvas.width=w; this.canvas.height=h; }
  }
  piece(kind,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,order='XYZ') {
    const mesh=this.batches[kind], tr=this.transform;
    tr.position.set(x,y,z); tr.scale.set(w,h,d); tr.rotation.set(rx,ry,rz,order);
    tr.updateMatrix();
    this.submit(mesh,tr.matrix,color);
  }
  triangle(a,b,c,color) {
    const x=this.edgeX.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const y=this.edgeY.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    const normal=this.faceNormal.crossVectors(x,y);
    if(normal.lengthSq()<1e-12)return;
    this.faceMatrix.makeBasis(x,y,normal.normalize()).setPosition(...a);
    this.submit(this.batches.triangle,this.faceMatrix,color);
  }
  submit(mesh,matrix,color) {
    if (this.ctx) { this.projectFaces(mesh.geometry,new THREE.Matrix4().multiplyMatrices(this.board.matrix,matrix),color); return; }
    mesh.setMatrixAt(mesh.count,matrix);
    mesh.setColorAt(mesh.count++,this.color.set(color));
  }
  box(...args) { this.piece('box',...args); }
  drum(...args) { this.piece('round',...args); }
  cone(...args) { this.piece('cone',...args); }
  ball(...args) { this.piece('ball',...args); }
  ring(...args) { this.piece('ring',...args); }
  beam(a,b,width,color) {
    const v = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const len=v.length();
    if(len<.00001)return;
    const rot = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));
    this.box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,len,width,color,rot.x,rot.y,rot.z);
  }
  base(w,d,top,side='#53676a',y=0) {
    this.paintLayer=-1;
    this.box(0,y-.39,0,w,.64,d,side);
    this.box(0,y-.065,0,w+.04,.14,d+.04,top);
    this.paintLayer=0;
  }
  tree(x,z,s=1) {
    this.drum(x,.3*s,z,.2*s,.65*s,.2*s,'#825e46');
    this.cone(x,.92*s,z,1*s,1.4*s,1*s,'#398569');
    this.cone(x,1.36*s,z,.78*s,1.1*s,.78*s,'#63ad76');
  }
  crate(x,y,z,s=.65,color='#dfa25b') {
    this.box(x,y+s/2,z,s,s,s,color);
    this.box(x,y+s+.012,z,.13*s,.022,s+.01,'#ffdd92');
    this.box(x,y+s/2,z+s/2+.008,.13*s,s,.014,'#fff0b3');
  }
  flag(x,y,z,color='#ffb841') {
    this.drum(x,y+.55,z,.065,1.1,.065,'#414b58');
    this.box(x+.22,y+.94,z,.43,.28,.05,color);
  }
  kart(x,y,z,color='#ed704b',yaw=0,stockWing=true) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const point=(dx,dy,dz)=>[x+dx*c+dz*s,y+dy,z-dx*s+dz*c];
    this.box(x,y+.26,z,.91,.27,1.22,color,0,yaw);
    this.box(...point(0,.43,.1),.54,.22,.5,'#354552',0,yaw);
    this.ball(...point(0,.66,.11),.45,.45,.45,'#fff4d4');
    this.box(...point(0,.66,-.08),.3,.13,.08,'#273c4c',0,yaw);
    if(stockWing)this.box(...point(0,.45,.59),1,.09,.22,'#283e4b',0,yaw);
    for(const dx of [-.48,.48]) for(const dz of [-.38,.4])
      this.drum(...point(dx,.21,dz),.41,.18,.41,'#29363e',0,yaw,Math.PI/2);
  }
  draw(model,time) {
    this.resize();
    for(const mesh of Object.values(this.batches)) mesh.count=0;
    if(this.ctx)this.polygons.length=0;
    model.draw(this,time);
    if(this.ctx) {
      const c=this.ctx;
      c.clearRect(0,0,this.width,this.height);
      this.polygons.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
      for(const {points,fill} of this.polygons){
        c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
        c.fillStyle=c.strokeStyle=fill;c.fill();c.lineWidth=.55;c.stroke();
      }
    } else {
      for(const mesh of Object.values(this.batches)){
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      }
      this.renderer.render(this.scene,this.camera);
    }
  }
  projectFaces(geometry,matrix,color) {
    const pos=geometry.attributes.position, index=geometry.index;
    const v=new THREE.Vector3(), points=[];
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(matrix).project(this.camera);
      points.push([(v.x+1)*this.width/2,(1-v.y)*this.height/2,v.z]);
    }
    const normals=geometry.attributes.normal, normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix);
    for(let i=0;i<(index?.count ?? pos.count);i+=3){
      const ids=index?[index.getX(i),index.getX(i+1),index.getX(i+2)]:[i,i+1,i+2];
      const [a,b,c]=ids.map(j=>points[j]);
      if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0) continue;
      v.fromBufferAttribute(normals,ids[0]).applyNormalMatrix(normalMatrix);
      this.polygons.push({points:[a,b,c],layer:this.paintLayer||0,depth:(a[2]+b[2]+c[2])/3,fill:this.color.set(color).multiplyScalar(.8+Math.max(0,(-v.x+2*v.y+v.z)/2.45)*.45).getStyle()});
    }
  }
  dispose() {
    for(const m of Object.values(this.batches)){m.geometry.dispose();m.dispose();}
    this.material.dispose(); this.sun.shadow.dispose();
    this.renderer?.dispose(); this.renderer?.forceContextLoss();
  }
}
