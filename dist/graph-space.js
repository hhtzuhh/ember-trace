'use strict';

(() => {
  const ui = (en, zh) => document.documentElement.lang === 'en' ? en : zh;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const fov = 39;
  const tan = Math.tan(fov * Math.PI / 360);

  function randomStream() {
    let seed = 5381;
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // A bounded, seeded layout on the complete book. Reciprocal records contribute
  // to one spring here; their separate identities survive in the rendered graph.
  function layout(nodes, edges, disk = false) {
    const rng = randomStream();
    const byId = new Map(nodes.map((n, i) => [n.id, i]));
    const adj = nodes.map(() => new Map());
    for (const edge of edges) {
      const a = byId.get(edge.source), b = byId.get(edge.target);
      if (a === undefined || b === undefined || a === b) continue;
      const weight = (adj[a].get(b) || 0) + (edge.weight ?? 1);
      adj[a].set(b, weight);
      adj[b].set(a, weight);
    }
    for (const neighbors of adj) {
      for (const [id, w] of neighbors) neighbors.set(id, 1 + Math.log1p(Math.max(0, w)));
    }

    // Modularity-guided initialization keeps dense local webs recognizable.
    const groups = nodes.map((_, i) => i);
    const degrees = adj.map(map => [...map.values()].reduce((sum, w) => sum + w, 0));
    const totalWeight = degrees.reduce((sum, d) => sum + d, 0) || 1;
    const groupWeights = [...degrees];
    const order = nodes.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (let step = 0; step < 22; step++) {
      let changed = false;
      for (const i of order) {
        const old = groups[i];
        groupWeights[old] -= degrees[i];
        const affinity = new Map();
        for (const [neighbor, w] of adj[i]) {
          const g = groups[neighbor];
          affinity.set(g, (affinity.get(g) || 0) + w);
        }
        const score = g => (affinity.get(g) || 0) - degrees[i] * groupWeights[g] / totalWeight;
        let best = old, high = score(old);
        for (const g of affinity.keys()) {
          const s = score(g);
          if (s > high + 1e-8) { best = g; high = s; }
        }
        groups[i] = best;
        groupWeights[best] += degrees[i];
        changed ||= best !== old;
      }
      if (!changed) break;
    }
    const occupied = new Map();
    const points = nodes.map((_, i) => {
      if (!occupied.has(groups[i])) {
        occupied.set(groups[i], [(rng() - .5) * 115, (rng() - .5) * 75, (rng() - .5) * 50]);
      }
      const [x, y, z] = occupied.get(groups[i]);
      return {x:x + (rng() - .5) * 16, y:y + (rng() - .5) * 14, z:z + (rng() - .5) * 12, dx:0, dy:0, dz:0};
    });
    const springs = [];
    for (let i = 0; i < adj.length; i++) {
      for (const [j, w] of adj[i]) if (i < j) springs.push([i, j, w]);
    }
    const connected = order.filter(i => adj[i].size);
    for (let step = 0; step < 180; step++) {
      const centroids = new Map();
      for (const i of connected) {
        const p = points[i], g = groups[i];
        if (!centroids.has(g)) centroids.set(g, [0, 0, 0, 0]);
        const c = centroids.get(g);
        c[0] += p.x; c[1] += p.y; c[2] += p.z; c[3]++;
      }
      for (let k = 0; k < connected.length; k++) {
        const i = connected[k], p = points[i], c = centroids.get(groups[i]);
        p.dx = (c[0] / c[3] - p.x) * .10 - p.x * .010;
        p.dy = (c[1] / c[3] - p.y) * .10 - p.y * .020;
        p.dz = (c[2] / c[3] - p.z) * .10 - p.z * .027;
      }
      for (let k = 1; k < connected.length; k++) {
        const p = points[connected[k]];
        // Rotate a bounded sample of repulsive pairs on large graphs. Every actual edge still has a spring.
        const stride = Math.max(1, Math.ceil(connected.length / 400));
        for (let j = step % stride; j < k; j += stride) {
          const q = points[connected[j]];
          const x = p.x-q.x, y = p.y-q.y, z = p.z-q.z;
          const charge = 1 + .25*Math.sqrt(Math.min(adj[connected[k]].size,adj[connected[j]].size));
          const f = 125 * stride * charge / (x*x + y*y + z*z + 9);
          p.dx += x*f; q.dx -= x*f;
          p.dy += y*f; q.dy -= y*f;
          p.dz += z*f; q.dz -= z*f;
        }
      }
      for (const [i, j, w] of springs) {
        const p = points[i], q = points[j];
        const x = q.x-p.x, y = q.y-p.y, z = q.z-p.z;
        const d = Math.sqrt(x*x + y*y + z*z) || 1;
        const f = (1 - 12/d) * (.095 + .030*w) * (Math.min(adj[i].size,adj[j].size) === 1 ? 1.5 : 1);
        p.dx += x*f; q.dx -= x*f;
        p.dy += y*f; q.dy -= y*f;
        p.dz += z*f; q.dz -= z*f;
      }
      const cap = 4.3 * (1-step/180) + .18;
      for (const i of connected) {
        const p = points[i];
        const limit = Math.min(1, cap / (Math.sqrt(p.dx*p.dx + p.dy*p.dy + p.dz*p.dz) || 1));
        p.x += p.dx*limit; p.y += p.dy*limit; p.z += p.dz*limit;
      }
    }
    // A landscape initial projection leaves room between labels in the reading pane.
    // All three axes remain available to orbit and none encodes a measured quantity.
    const positions = points.map(p => new THREE.Vector3(p.x*1.38 + p.y*.16,p.y*.84 + p.x*.27,p.z));
    // Isolated mentions have no springs. Give them stable unoccupied space
    // around the network without letting them dominate its framing.
    const extent = new THREE.Box3().setFromPoints(connected.map(i => positions[i]));
    const center = extent.getCenter(new THREE.Vector3());
    const size = extent.getSize(new THREE.Vector3());
    positions.forEach(p => p.sub(center));
    const isolates = order.filter(i => !adj[i].size);
    const placed = connected.map(i => positions[i]);
    const spanX = Math.max(60,size.x), spanY = Math.max(50,size.y);
    for (const i of isolates) {
      if (disk) {
        // An unconnected mention belongs to its work, but has no justified
        // neighbor. Give it a diffuse, tapered distribution around that work.
        const angle = rng()*2*Math.PI;
        const radius = Math.sqrt(-Math.log(Math.max(.006,rng()))) * .40;
        positions[i].set(Math.cos(angle)*radius*spanX, Math.sin(angle)*radius*spanY,
          (rng()+rng()-1)*Math.max(20,size.z)*.38);
        continue;
      }
      let best = -1;
      for (let attempt = 0; attempt < 18; attempt++) {
        const x = (rng()-.5)*1.13*spanX, y = (rng()-.5)*1.13*spanY;
        let clearance = Infinity;
        const stride = Math.max(1, Math.ceil(placed.length / 400));
        for (let j = attempt % stride; j < placed.length; j += stride) {
          const p = placed[j];
          clearance = Math.min(clearance, ((x-p.x)/spanX)**2 + ((y-p.y)/spanY)**2);
        }
        if (clearance > best) {
          positions[i].set(x,y,(rng()-.5)*Math.max(20,size.z));
          best = clearance;
        }
      }
      placed.push(positions[i]);
    }
    return positions;
  }

  function universeLayout(nodes, edges) {
    const works = new Map();
    for (const node of nodes) for (const id of node.workIds) {
      if (!works.has(id)) works.set(id, {id, nodes:[], edges:[], shared:0});
      const work = works.get(id);
      work.nodes.push(node);
      if (node.workIds.length > 1) work.shared++;
    }
    if (works.size < 2) return layout(nodes,edges);
    for (const edge of edges) works.get(edge.workId).edges.push(edge);

    const positions = new Map();
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const recurring = nodes.filter(n => n.workIds.length > 1)
      .sort((a,b) => b.workIds.length-a.workIds.length || a.id.localeCompare(b.id));
    const radius = 14 * Math.sqrt(nodes.length);
    const coreRadius = radius * .17;
    // Spread the core enough to pick individual people. The most widely recurring
    // character sits at the origin, regardless of the active work filter.
    recurring.forEach((node,i) => {
      const r = coreRadius * Math.sqrt(i / Math.max(1,recurring.length-1));
      const a = i * goldenAngle;
      positions.set(node.id,new THREE.Vector3(1.22*r*Math.cos(a), r*Math.sin(a), r*.22*Math.sin(2*a)));
    });

    const maxPopulation = Math.max(...[...works.values()].map(w => w.nodes.length));
    const orderedWorks = [...works.values()].sort((a,b) =>
      b.shared-a.shared || b.nodes.length-a.nodes.length || a.id.localeCompare(b.id));
    orderedWorks.forEach((work,index) => {
      // Within a work, use real graph distance to the nearest recurring character.
      // Edge direction remains intact in the renderer and in the evidence panel.
      const neighbors = new Map(work.nodes.map(n => [n.id,[]]));
      for (const {source,target} of work.edges) {
        neighbors.get(source).push(target);
        neighbors.get(target).push(source);
      }
      const queue = work.nodes.filter(n => n.workIds.length > 1).map(n => n.id);
      const hops = new Map(queue.map(id => [id,0]));
      for (let cursor=0; cursor<queue.length; cursor++) {
        const id=queue[cursor];
        for (const next of neighbors.get(id)) if (!hops.has(next)) {
          hops.set(next,hops.get(id)+1);
          queue.push(next);
        }
      }
      const local = layout(work.nodes,work.edges,true);
      const lengths = local.map(p => p.length()).sort((a,b) => a-b);
      const extent = Math.max(1,lengths[Math.floor(lengths.length*.94)]);
      const spread = .09 + .10*Math.sqrt(work.nodes.length / maxPopulation);
      const bearing = index * goldenAngle;
      work.nodes.forEach((node,k) => {
        if (node.workIds.length > 1) return;
        const p = local[k];
        const hop = hops.get(node.id);
        const band = hop === undefined ? .81+.12*Math.sin(2*bearing) : .23+.52*(1-Math.exp(-(hop-1)*.53));
        const r = Math.max(.205, band+spread*p.x/extent);
        const a = bearing+.94*r+spread*p.y/(extent*r);
        const x = radius*r*Math.cos(a), y = radius*r*Math.sin(a);
        const z = radius*(spread*p.z/extent+.09*r*Math.sin(3*bearing));
        positions.set(node.id,new THREE.Vector3(x*1.67, y*.88+z*.26, z-y*.35));
      });
    });
    return nodes.map(n => positions.get(n.id));
  }

  // Animate a bounded sample of the projected evidence paths on a transparent
  // canvas. A still camera doesn't need to redraw the graph or reflow labels.
  function createRelationshipMotion(host, layer) {
    const canvas = document.createElement('canvas');
    canvas.className = 'atlas-motion-layer';
    canvas.setAttribute('aria-hidden','true');
    host.insertBefore(canvas,layer);
    const ctx = canvas.getContext('2d');
    let routes = [], core = [], frame = 0, elapsed = 0, lastDraw = 0, impulseAt = -10, impulseId;
    let w = 0, h = 0;

    function schedule() {
      if (!frame && routes.length && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function clear() {
      ctx.clearRect(0,0,w,h);
    }
    function draw(now) {
      frame = 0;
      if (document.hidden || !routes.length) return;
      if (now-lastDraw < 32) { schedule(); return; }
      elapsed += Math.min(now-lastDraw,70)/1000;
      lastDraw = now;
      clear();
      // Halos belong only to visible, verified recurring characters.
      for (const star of core) {
        const breath=.5+.5*Math.sin(elapsed*1.55+star.phase);
        const size=star.radius*(2.6+.35*breath);
        const halo=ctx.createRadialGradient(star.x,star.y,0,star.x,star.y,size);
        halo.addColorStop(0,star.color);
        halo.addColorStop(1,'transparent');
        ctx.fillStyle=halo;
        ctx.globalAlpha=.18+.10*breath;
        ctx.fillRect(star.x-size,star.y-size,size*2,size*2);
      }
      for (const route of routes) {
        const {points,edge,seed} = route;
        const phase = (elapsed*(.09+.075*seed)+seed*13) % 1;
        const progress = phase*(points.length-1);
        const j = Math.min(points.length-2,Math.floor(progress));
        const a=points[j], b=points[j+1], t=progress-j;
        const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t;
        const fade=Math.min(1,phase*12,(1-phase)*12);
        const emphasized=edge.active || impulseId===edge.a.id || impulseId===edge.b.id;
        ctx.strokeStyle=route.color;
        ctx.lineCap='round';
        // A short comet tail traces the actual direction of the relationship.
        const back=Math.min(progress,.043*(points.length-1));
        const prev=progress-back, k=Math.floor(prev), u=prev-k;
        const c=points[k], d=points[k+1];
        ctx.globalAlpha=fade*(emphasized ? .8 : .45);
        ctx.lineWidth=emphasized ? 1.7 : 1.15;
        ctx.beginPath(); ctx.moveTo(c.x+(d.x-c.x)*u,c.y+(d.y-c.y)*u);
        for (let s=k+1;s<=j;s++) ctx.lineTo(points[s].x,points[s].y);
        ctx.lineTo(x,y); ctx.stroke();
        ctx.fillStyle=route.color;
        ctx.globalAlpha=fade*.13;
        ctx.beginPath(); ctx.arc(x,y,emphasized ? 4.2 : 2.8,0,2*Math.PI); ctx.fill();
        ctx.fillStyle='#f8f2ff';
        ctx.globalAlpha=fade*(emphasized ? .95 : .76);
        ctx.beginPath(); ctx.arc(x,y,emphasized ? 1.45 : .95,0,2*Math.PI); ctx.fill();

        // A plucked line oscillates about its evidence path and settles;
        // its endpoints, selectable path and character positions stay anchored.
        const age=elapsed-impulseAt;
        if (age>1.35 || (edge.a.id!==impulseId && edge.b.id!==impulseId)) continue;
        const travel = edge.a.id===impulseId ? 1 : -1;
        ctx.globalAlpha=.63*Math.exp(-2.1*age);
        ctx.lineWidth=1.3;
        ctx.beginPath();
        for (let s=0;s<=24;s++) {
          const f=s/24, p=f*(points.length-1), i=Math.min(points.length-2,Math.floor(p));
          const a=points[i], b=points[i+1], dx=b.x-a.x, dy=b.y-a.y;
          const length=Math.hypot(dx,dy) || 1;
          const offset=6*Math.sin(Math.PI*f)*Math.sin(4*Math.PI*f-travel*15*age)*Math.exp(-3*age);
          const px=a.x+dx*(p-i)-dy/length*offset, py=a.y+dy*(p-i)+dx/length*offset;
          if (!s) ctx.moveTo(px,py); else ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha=1;
      schedule();
    }
    document.addEventListener('visibilitychange',schedule);
    return {
      excite(id) { impulseId=id; impulseAt=elapsed; },
      update(edges, stars, project, width, height, dpr) {
        w=width; h=height;
        if (canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {
          canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
          ctx.setTransform(dpr,0,0,dpr,0,0);
        }
        core=stars.map((n,i) => ({x:n.x,y:n.y,radius:n.screenRadius,color:n.workColors[0],phase:i*2.4}));
        routes=edges.filter(e=>!e.a.behind && !e.b.behind).map(edge=>({
          edge, seed:edge.phase, color:edge.data.color || '#b5a1ec', points:edge.path.map(project)
        }));
        if (routes.length) schedule(); else { cancelAnimationFrame(frame); frame=0; clear(); }
      }
    };
  }

  function installStyles() {
    if (document.getElementById('atlas-projection-style')) return;
    const styles = document.createElement('style');
    styles.id = 'atlas-projection-style';
    styles.textContent = `
      .atlas-projection,.atlas-annotation-layer{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
      .atlas-motion-layer{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
      .atlas-projection{touch-action:none;cursor:grab;outline-offset:-3px;display:block}
      .atlas-projection:active{cursor:grabbing}
      .atlas-annotation-layer{pointer-events:none;user-select:none}
      .atlas-point-label,.atlas-hover-tip{position:absolute;top:0;left:0;white-space:nowrap;line-height:1.4;font:500 12px/1.4 system-ui,sans-serif;letter-spacing:.045em}
      .atlas-point-label{color:#d5cced;text-shadow:0 1px 3px #080915,0 0 6px #080915,0 0 10px #080915}
      .atlas-point-label[data-active]{color:#fcf9ff;font-weight:650}
      .atlas-hover-tip{background:#181525f2;color:#f4edf9;border:1px solid #4d425d;border-radius:5px;padding:7px 10px;box-shadow:0 4px 16px #04030970}
      .atlas-work-ring{position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;mask:radial-gradient(circle closest-side,transparent calc(100% - 2px),black calc(100% - 1.5px));-webkit-mask:radial-gradient(circle closest-side,transparent calc(100% - 2px),black calc(100% - 1.5px))}
      .atlas-hover-tip small{display:block;font:10px/1.6 system-ui,sans-serif;color:#b8aecb}
      .atlas-focus-ring{position:absolute;left:0;top:0;width:26px;height:26px;border:1px solid #d9c9ffad;border-radius:50%;box-shadow:0 0 15px #baa1ee33}
      .atlas-annotation-layer [hidden]{display:none!important}
    `;
    document.head.append(styles);
  }

  function createAtlasSpace({host, onSelect, onEdge}) {
    installStyles();
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const makeCanvas = () => {
      const el = document.createElement('canvas');
      el.className = 'atlas-projection';
      el.tabIndex = 0;
      el.setAttribute('aria-label',ui("3D relationship graph. Use arrow keys to rotate, Shift and arrow keys to pan, and plus or minus to zoom. Use search to select a node.", '立體關係圖。方向鍵旋轉，Shift 加方向鍵平移，加減鍵縮放。可使用搜尋選取節點。'));
      return el;
    };
    let canvas = makeCanvas();
    let renderer, ctx;
    try {
      renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
      renderer.setClearColor(0,0);
    } catch {
      canvas = makeCanvas();
      ctx = canvas.getContext('2d');
    }
    const layer = document.createElement('div');
    layer.className = 'atlas-annotation-layer';
    layer.setAttribute('aria-hidden','true');
    const tooltip = document.createElement('div');
    const tipTitle = document.createElement('strong'), tipInfo = document.createElement('small');
    tooltip.className = 'atlas-hover-tip'; tooltip.hidden = true;
    const ring = document.createElement('span');
    ring.className = 'atlas-focus-ring'; ring.hidden = true;
    tooltip.append(tipTitle,tipInfo); layer.append(ring,tooltip);
    host.prepend(canvas,layer);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fov,1,.1,50000);
    const target = new THREE.Vector3(), temp = new THREE.Vector3();
    let marks = [], segments = [], byId = new Map(), drawnNodes = [], drawnEdges = [], ranked = [];
    let width = 0, height = 0, dpr = 1, frame = 0, motion, hovered, hoverBox;
    let yaw = .08, pitch = .065, roll = 0, distance = 100, overviewDistance = 100, initialFit = true, panMode = false;
    const view = {
      visibleIds:null, visibleEdgeIds:null, edgeWeights:null, selectedId:null, relatedIds:null,
      relatedEdgeIds:null, matchIds:null, labels:true, edges:true, animate:false, workPalette:false,
      activeWorkColor:null, nodeColors:null, edgeColors:null
    };
    let flows, flowEdges = [];
    const workPeers = new Map();
    const colors = new Map();
    function displayColor(value) {
      if (!colors.has(value)) colors.set(value,new THREE.Color(value).convertLinearToSRGB());
      return colors.get(value);
    }
    const fineMotion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pointGeometry = new THREE.BufferGeometry(), lineGeometry = new THREE.BufferGeometry();
    const pointMaterial = new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,
      uniforms:{pixelRatio:{value:1}, scaleDepth:{value:100}},
      vertexShader:`
        attribute vec3 ink; attribute float diameter; attribute float luminosity; attribute float glint;
        varying vec3 tint; varying float strength; varying float glimmer;
        uniform float pixelRatio; uniform float scaleDepth;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=diameter*pixelRatio*clamp(pow(scaleDepth/max(1.,-mv.z),.57),.58,2.6)*4.;
          tint=ink;strength=luminosity;glimmer=glint;
        }`,
      fragmentShader:`
        varying vec3 tint; varying float strength; varying float glimmer;
        void main(){
          vec2 p=abs(gl_PointCoord-.5)*8.;
          float d=length(p);
          float core=1.-smoothstep(.67,1.,d);
          float ray=exp(-9.*min(p.x,p.y)) * exp(-.65*d*d) * glimmer;
          float halo=.19*exp(-1.4*d*d)+(.075+.11*glimmer)*exp(-.38*d*d)+.24*ray;
          vec3 col=mix(tint,vec3(1.),.60*(1.-smoothstep(0.,.7,d)));
          gl_FragColor=vec4(col, (core+.9*halo*(1.-core))*strength);
        }`});
    const lineMaterial = new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,
      uniforms:{scaleDepth:{value:100}},
      vertexShader:`
        attribute vec4 ink; varying vec4 tint; uniform float scaleDepth;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;
          tint=vec4(ink.rgb,ink.a*clamp(scaleDepth/max(1.,-mv.z),.45,1.3));
        }`,
      fragmentShader:'varying vec4 tint; void main(){gl_FragColor=tint;}'});
    const clouds = new THREE.Points(pointGeometry,pointMaterial);
    const wires = new THREE.LineSegments(lineGeometry,lineMaterial);
    wires.renderOrder = 0; clouds.renderOrder = 1;
    clouds.frustumCulled = wires.frustumCulled = false;
    scene.add(wires,clouds);

    function schedule() { if (!frame) frame = requestAnimationFrame(render); }
    function placeCamera() {
      camera.aspect = width / height || 1;
      camera.position.set(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
      camera.position.multiplyScalar(distance).add(target); camera.lookAt(target); camera.rotateZ(roll);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    function fly(to, depth, smooth) {
      if (smooth && fineMotion()) {
        motion = {start:performance.now(), from:target.clone(), to, d0:distance, d1:depth};
      } else {
        motion = null; target.copy(to); distance = depth;
      }
      schedule();
    }
    function initialFrame() {
      initialFit = false;
      if (width/height < .90 && drawnNodes.length > 1) {
        // Align the graph's long axis with a tall viewport only at startup.
        // Use its actual projected covariance instead of rearranging nodes.
        roll = 0;
        placeCamera();
        const inv = camera.quaternion.clone().invert();
        const center = drawnNodes.reduce((sum,n)=>sum.add(n.p),new THREE.Vector3())
          .multiplyScalar(1/drawnNodes.length);
        let xx=0, xy=0, yy=0;
        for (const n of drawnNodes) {
          temp.copy(n.p).sub(center).applyQuaternion(inv);
          xx += temp.x*temp.x; xy += temp.x*temp.y; yy += temp.y*temp.y;
        }
        const tilt = .5*Math.atan2(2*xy,xx-yy);
        const wanted = tilt >= 0 ? Math.PI*.45 : -Math.PI*.45;
        roll = tilt-wanted;
      }
      fit(false);
    }
    function framingDistance(nodes, center, horizontal, vertical, minimum) {
      const inverse = camera.quaternion.clone().invert();
      let depth = minimum;
      for (const node of nodes) {
        temp.copy(node.p).sub(center).applyQuaternion(inverse);
        depth = Math.max(depth, temp.z + Math.abs(temp.x)/(tan*camera.aspect*horizontal),
          temp.z + Math.abs(temp.y)/(tan*vertical));
      }
      return depth;
    }
    function fit(smooth = true) {
      if (!width || !height || !drawnNodes.length) return;
      placeCamera();
      const box = new THREE.Box3().setFromPoints(drawnNodes.map(n => n.p));
      const center = box.getCenter(new THREE.Vector3());
      const depth = framingDistance(drawnNodes,center,.89,height < 360 ? .72 : .81,32);
      overviewDistance = depth;
      // Keep clear of the controls along the bottom edge.
      center.addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,1), -depth * tan * .025);
      fly(center, depth, smooth);
    }
    function focus(id) {
      const n = byId.get(id);
      // The drawer can resize the stage in the same frame as this selection.
      if (host.clientWidth !== width || host.clientHeight !== height) resize();
      if (!n || !n.visible || !height || !width) return;
      if (initialFit) initialFrame();
      if (n.shared && workPeers.size) {
        placeCamera();
        const group = [n, ...workPeers.keys()];
        const center = new THREE.Box3().setFromPoints(group.map(peer=>peer.p))
          .getCenter(new THREE.Vector3()).lerp(n.p,.25);
        const depth = framingDistance(group,center,.72,height < 360 ? .54 : .66,overviewDistance*.26);
        fly(center,depth,true);
        return;
      }
      const lengths = drawnEdges.filter(e => e.active).map(e => e.a.p.distanceTo(e.b.p)).sort((a,b)=>a-b);
      const radius = lengths[Math.floor(lengths.length*.60)] || overviewDistance * .085;
      const goal = clamp(radius/(tan*.87*Math.min(1,width/height)), overviewDistance*.32, overviewDistance*.71);
      fly(n.p.clone(), Math.min(distance,goal), true);
    }

    function allocate(geometry, count, attributes) {
      geometry.dispose();
      for (const [name, size] of attributes) {
        geometry.setAttribute(name,new THREE.BufferAttribute(new Float32Array(count * size),size)
          .setUsage(THREE.DynamicDrawUsage));
      }
    }
    function setGraph(nodes, edges, {universe = false} = {}) {
      if (universe && !flows) flows = createRelationshipMotion(host,layer);
      const positions = universe ? universeLayout(nodes,edges) : layout(nodes,edges);
      for (const n of marks) {
        n.labelEl?.remove();
        n.membershipRing?.remove();
      }
      marks = nodes.map((node,i) => {
        const color = displayColor(node.color || '#b5a1ec');
        return {...node,p:positions[i],color,labelEl:null};
      });
      byId = new Map(marks.map(n => [n.id,n]));
      const phases = randomStream();
      segments = edges.map(edge => ({phase:phases(),sample:phases(),data:edge,a:byId.get(edge.source),b:byId.get(edge.target)}))
        .filter(e => e.a && e.b);
      allocate(pointGeometry,marks.length,[['position',3],['ink',3],['diameter',1],['luminosity',1],['glint',1]]);
      // Separate reciprocal directions with shallow opposite bends. Endpoints and
      // picking follow the same polylines at every camera angle.
      const outgoing = new Map();
      for (const e of segments) {
        if (!outgoing.has(e.a)) outgoing.set(e.a,new Map());
        const targets = outgoing.get(e.a);
        e.parallelIndex = targets.get(e.b) || 0;
        targets.set(e.b,e.parallelIndex+1);
      }
      let lineVertices = 0;
      for (const e of segments) {
        e.path = [e.a.p];
        // When two works attest the same pair, give each directed record path
        // its own bend so both remain visible and independently selectable.
        const count = outgoing.get(e.a).get(e.b);
        const reciprocal = outgoing.get(e.b)?.has(e.a);
        const bend = reciprocal ? e.parallelIndex + 1 : 2*e.parallelIndex-(count-1);
        const radial = universe && (e.a.workIds.length>1) !== (e.b.workIds.length>1);
        if (e.a !== e.b && (bend || radial)) {
          const delta = e.b.p.clone().sub(e.a.p);
          const length = delta.length();
          const normal = new THREE.Vector3(0,0,1);
          if (Math.abs(delta.z) > length*.9) normal.set(0,1,0);
          const sweep = radial ? (e.a.workIds.length>1 ? .045 : -.045) : 0;
          normal.cross(delta).normalize().multiplyScalar(length*(sweep+bend*(marks.length<80 ? .065 : .028)));
          for (let i=1;i<8;i++) {
            const t = i/8;
            e.path.push(e.a.p.clone().lerp(e.b.p,t).addScaledVector(normal,4*t*(1-t)));
          }
        }
        e.path.push(e.b.p);
        lineVertices += (e.path.length-1)*2;
      }
      allocate(lineGeometry,lineVertices,[['position',3],['ink',4]]);
      hovered = null; initialFit = true; refreshVisibility();
    }
    function setView(next) {
      if (next.selectedId && next.selectedId !== view.selectedId) flows?.excite(next.selectedId);
      if (view.selectedId != null && 'selectedId' in next && next.selectedId !== view.selectedId) motion = null;
      for (const [key,value] of Object.entries(next)) {
        if (!(key in view)) continue;
        view[key] = key.endsWith('Ids') && value != null && !(value instanceof Set) ? new Set(value) : value;
      }
      refreshVisibility();
    }
    function refreshVisibility() {
      drawnNodes = marks.filter(n => {
        n.visible = !view.visibleIds || view.visibleIds.has(n.id);
        const membership = view.nodeColors?.get(n.id) || n.workColors || [];
        n.shared = view.workPalette && !view.activeWorkColor && membership.length > 1;
        const hue = view.workPalette && (view.activeWorkColor || membership[0]);
        n.displayColor = hue ? displayColor(hue) : n.color;
        if (n.shared) {
          if (!n.membershipRing) {
            n.membershipRing = document.createElement('i');
            n.membershipRing.className = 'atlas-work-ring';
            layer.insertBefore(n.membershipRing,layer.firstChild);
          }
          const angle = 360 / membership.length;
          const sectors = membership.map((color,i) => color+' '+i*angle+'deg '+(i+1)*angle+'deg');
          n.membershipRing.style.background = 'conic-gradient(from -90deg,'+sectors.join(',')+')';
        }
        if (n.membershipRing) n.membershipRing.hidden = true;
        n.degree = 0; n.related = false; n.selected = n.id === view.selectedId;
        n.match = view.matchIds?.has(n.id); n.labelBox = null; if (n.labelEl) n.labelEl.hidden = true;
        return n.visible;
      });
      if (!hovered?.visible) hovered = null;
      drawnEdges = segments.filter(e => {
        if (!e.a.visible || !e.b.visible || (view.visibleEdgeIds && !view.visibleEdgeIds.has(e.data.id))) return false;
        e.a.degree++; e.b.degree++;
        const neighbor = e.a.selected ? e.b : e.b.selected ? e.a : null;
        e.active = !!neighbor && (!view.relatedIds || view.relatedIds.has(neighbor.id)) &&
          (!view.relatedEdgeIds || view.relatedEdgeIds.has(e.data.id));
        if (e.active) neighbor.related = true;
        return true;
      });
      ranked = [...drawnNodes].sort((a,b) => b.degree-a.degree || (b.count||0)-(a.count||0));
      ranked.forEach((n,i) => { n.rank = i; });
      chooseWorkPeers();
      updateInk(); schedule();
    }
    function chooseWorkPeers() {
      workPeers.clear();
      const selected = byId.get(view.selectedId);
      if (!selected?.visible || !selected.shared) return;
      const byColor = new Map();
      for (const edge of drawnEdges) {
        if (!edge.active) continue;
        const peer = edge.a === selected ? edge.b : edge.a;
        const color = view.edgeColors?.get(edge.data.id) || edge.data.color;
        if (!color || peer === selected) continue;
        if (!byColor.has(color)) byColor.set(color,new Map());
        const weights = byColor.get(color);
        const weight = view.edgeWeights?.get(edge.data.id) ?? edge.data.weight ?? 1;
        weights.set(peer,(weights.get(peer) || 0)+weight);
      }
      // A work-specific neighbor makes the two branches recognizable. Among
      // equivalent candidates use the total attested weight in both directions.
      for (const [color,weights] of byColor) {
        const peers = [...weights.keys()].sort((a,b)=>
          Number(workPeers.has(a))-Number(workPeers.has(b)) || Number(a.shared)-Number(b.shared)
          || weights.get(b)-weights.get(a) || a.p.distanceToSquared(selected.p)-b.p.distanceToSquared(selected.p));
        if (!workPeers.has(peers[0])) workPeers.set(peers[0],color);
      }
    }
    function updateInk() {
      const selected = byId.get(view.selectedId)?.visible;
      if (flows) {
        const limit = width < 700 ? 42 : 92;
        const candidates = view.animate && view.edges ? drawnEdges.filter(e => e.a!==e.b && (!selected || e.active)) : [];
        const priority = e => (e.a===hovered || e.b===hovered ? 2 : 0) +
          (e.a.shared || e.b.shared ? .045 : 0) + e.sample;
        flowEdges = candidates.sort((a,b) => priority(b)-priority(a)).slice(0,limit);
      }
      const pa = pointGeometry.attributes, la = lineGeometry.attributes;
      const sparse = drawnNodes.length < 75;
      const maxDegree = Math.max(1,ranked[0]?.degree || 0);
      drawnNodes.forEach((n,i) => {
        const bright = n.selected || n === hovered || n.match;
        const faded = selected && !n.selected && !n.related && !n.match;
        const prominence = Math.sqrt(n.degree/maxDegree);
        n.diameter = (sparse ? 4 + 6.5*prominence : 2.8 + 5*prominence) * (bright ? 1.45 : n.related ? 1.14 : 1);
        n.strength = bright ? 1 : faded ? .33 : n.degree ? .72 + prominence*.27 : .53;
        pa.position.setXYZ(i,n.p.x,n.p.y,n.p.z);
        pa.ink.setXYZ(i,n.displayColor.r,n.displayColor.g,n.displayColor.b);
        if (n.shared) n.membershipRing.style.opacity = faded && !bright ? .36 : .98;
        pa.diameter.setX(i,n.diameter); pa.luminosity.setX(i,n.strength);
        pa.glint.setX(i,bright ? 1 : prominence*prominence);
      });
      for (const a of Object.values(pa)) a.needsUpdate = true;
      pointGeometry.setDrawRange(0,drawnNodes.length);
      const density = Math.max(.23, Math.min(1, Math.sqrt(1100 / Math.max(1,drawnEdges.length))));
      let lineVertex = 0;
      drawnEdges.forEach(e => {
        const hoverEdge = hovered && (e.a === hovered || e.b === hovered);
        const lit = e.active || hoverEdge;
        const boost = Math.min(1,Math.log1p(view.edgeWeights?.get(e.data.id) ?? e.data.weight ?? 1)/3.8);
        const brightness = lit ? .63 + .20*boost : selected ? .095 : density * ((sparse ? .34 : .23) + boost*.21);
        const hue = view.workPalette && (view.activeWorkColor || view.edgeColors?.get(e.data.id) || e.data.color);
        const c = hue ? displayColor(hue).toArray() : lit ? [.79,.71,.99] : [.67,.65,.79];
        e.css = 'rgba('+c.map(v=>Math.round(v*255)).join(',')+','+brightness+')';
        for (let j=1;j<e.path.length;j++) {
          const p = e.path[j-1], q = e.path[j];
          la.position.setXYZ(lineVertex,p.x,p.y,p.z);
          la.position.setXYZ(lineVertex+1,q.x,q.y,q.z);
          la.ink.setXYZW(lineVertex,...c,brightness);
          la.ink.setXYZW(lineVertex+1,...c,brightness);
          lineVertex += 2;
        }
      });
      for (const a of Object.values(la)) a.needsUpdate = true;
      lineGeometry.setDrawRange(0,view.edges ? lineVertex : 0);
    }
    function labelPriority(n) {
      return (n === hovered ? 1000000 : n.selected ? 800000 : workPeers.has(n) ? 600000 :
        n.match ? 400000 : n.related ? 200000 : n.shared ? 100000 : 0) - n.rank;
    }
    const measure = document.createElement('canvas').getContext('2d');
    function annotate() {
      const focus = byId.get(view.selectedId);
      ring.hidden = !focus?.visible || focus.clip;
      if (!ring.hidden) {
        const r = Math.max(12,focus.screenRadius+6);
        ring.style.width = ring.style.height = (2*r)+'px';
        ring.style.transform = 'translate('+Math.round(focus.x-r)+'px,'+Math.round(focus.y-r)+'px)';
      }
      const zoom = clamp(overviewDistance/distance,.6,3);
      const budget = Math.round(clamp(width*height / 54000,4,16) * Math.sqrt(zoom));
      const occupied = [];
      const selected = byId.get(view.selectedId)?.visible;
      const candidates = drawnNodes.filter(n => {
        n.labelBox = null; if (n.labelEl) n.labelEl.hidden = true;
        if (n.shared && !n.clip) {
          const radius = Math.max(5.5,n.screenRadius+2.5);
          n.membershipRing.style.width = n.membershipRing.style.height = (radius*2)+'px';
          n.membershipRing.style.transform = 'translate('+(n.x-radius)+'px,'+(n.y-radius)+'px)';
          n.membershipRing.hidden = false;
        } else if (n.membershipRing) {
          n.membershipRing.hidden = true;
        }
        if (n === hovered || n.clip || !view.labels && !n.selected) return false;
        return n.selected || n.match || n.related || (!selected && n.shared) || (!selected && (n.degree || drawnNodes.length<=budget || !ranked[0]?.degree) && n.rank < budget*2);
      }).sort((a,b) => labelPriority(b)-labelPriority(a));
      if (hovered && !hovered.clip) {
        tipTitle.textContent = hovered.label;
        let workNames = '';
        if (view.workPalette && hovered.workLabels) {
          workNames = view.activeWorkColor
            ? hovered.workLabels[hovered.workColors?.indexOf(view.activeWorkColor)]
            : hovered.workLabels.join('／');
        }
        tipInfo.textContent = [hovered.type, workNames, hovered.degree+ui(" connections", ' 條連線')].filter(Boolean).join(' · ');
        tooltip.hidden = false;
        const w = tooltip.offsetWidth, h = tooltip.offsetHeight;
        const left = clamp(hovered.x+12,4,Math.max(4,width-w-4));
        const top = clamp(hovered.y-h-8,4,Math.max(4,height-h-4));
        tooltip.style.transform = 'translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
        occupied.push({left,top,right:left+w,bottom:top+h});
      } else tooltip.hidden = true;
      for (const n of candidates) {
        if (occupied.length >= budget) break;
        if (!n.labelEl) {
          n.labelEl = document.createElement('span');
          n.labelEl.className = 'atlas-point-label';
          n.labelEl.textContent = n.label;
          n.labelEl.hidden = true;
          layer.insertBefore(n.labelEl,tooltip);
        }
        n.labelEl.toggleAttribute('data-active', !!(n.selected || n.match || n === hovered));
        n.labelEl.style.color = workPeers.get(n) || '';
        if (!n.textWidth) {
          measure.font = getComputedStyle(n.labelEl).font || '500 12px system-ui';
          n.textWidth = Math.ceil(measure.measureText(n.label).width + String(n.label).length*.55) + 2;
        }
        const w = n.textWidth;
        const gap = (n.shared ? Math.max(5.5,n.screenRadius+2.5) : n.screenRadius) + 5;
        const choices = [[n.x+gap,n.y-9],[n.x-gap-w,n.y-9],[n.x-w/2,n.y-gap-18],[n.x-w/2,n.y+gap]];
        for (const [left,top] of choices) {
          const box = {left,top,right:left+w,bottom:top+18};
          if (left < 4 || box.right > width-4 || top < 6 || box.bottom > height-28) continue;
          if (occupied.some(p => p.left < box.right+6 && p.right > left-6 && p.top < box.bottom+3 && p.bottom > top-3)) continue;
          n.labelEl.style.transform = 'translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
          n.labelEl.hidden = false; n.labelBox = box; occupied.push(box);
          break;
        }
      }
    }
    function projectPathPoint(p) {
      temp.copy(p).project(camera);
      return {x:(temp.x+1)*width/2, y:(1-temp.y)*height/2};
    }
    function drawFallback() {
      ctx.clearRect(0,0,width,height);
      ctx.lineWidth = .85;
      if (view.edges) for (const e of drawnEdges) {
        if (e.a.behind || e.b.behind) continue;
        ctx.strokeStyle = e.css;
        ctx.beginPath();ctx.moveTo(e.a.x,e.a.y);
        for (let j=1;j<e.path.length;j++) {
          const p = projectPathPoint(e.path[j]);ctx.lineTo(p.x,p.y);
        }
        ctx.stroke();
      }
      const sorted = [...drawnNodes].sort((a,b) => b.depth-a.depth);
      for (const n of sorted) {
        if (n.clip) continue;
        const r = n.screenRadius;
        const rgb = n.displayColor.toArray().map(c => Math.round(255*c)).join(',');
        const glow = ctx.createRadialGradient(n.x,n.y,0,n.x,n.y,r*3.6);
        glow.addColorStop(0,'rgba('+rgb+','+(.4*n.strength)+')');
        glow.addColorStop(1,'rgba('+rgb+',0)');
        ctx.fillStyle = glow; ctx.fillRect(n.x-r*3.6,n.y-r*3.6,r*7.2,r*7.2);
        ctx.beginPath();ctx.arc(n.x,n.y,r*.9,0,Math.PI*2);
        ctx.fillStyle = 'rgba('+rgb+','+n.strength+')';ctx.fill();
        ctx.beginPath();ctx.arc(n.x,n.y,r*.40,0,Math.PI*2);
        ctx.fillStyle = 'rgba(246,243,255,'+n.strength*.8+')';ctx.fill();
      }
    }
    function render(time) {
      frame = 0;
      if (!width || !height) return;
      if (initialFit && drawnNodes.length) initialFrame();
      if (motion) {
        const t = clamp((time-motion.start)/560,0,1), k = t*t*(3-2*t);
        target.lerpVectors(motion.from,motion.to,k);
        distance = motion.d0+(motion.d1-motion.d0)*k;
        if (t<1) schedule(); else motion = null;
      }
      placeCamera();
      for (const n of drawnNodes) {
        temp.copy(n.p).applyMatrix4(camera.matrixWorldInverse);
        n.depth = -temp.z; n.behind = n.depth < camera.near;
        temp.applyMatrix4(camera.projectionMatrix);
        n.x = (temp.x+1)*width/2; n.y = (1-temp.y)*height/2;
        n.clip = n.behind || temp.z>1 || n.x<0 || n.x>width || n.y<0 || n.y>height;
        n.screenRadius = n.diameter*.5*clamp(Math.pow(overviewDistance/Math.max(1,n.depth),.57),.58,2.6);
      }
      if (renderer) {
        pointMaterial.uniforms.scaleDepth.value = overviewDistance;
        lineMaterial.uniforms.scaleDepth.value = distance;
        renderer.render(scene,camera);
      } else drawFallback();
      flows?.update(flowEdges,drawnNodes.filter(n => n.shared && !n.clip),projectPathPoint,width,height,dpr);
      annotate();
    }
    function resize() {
      width = host.clientWidth; height = host.clientHeight;
      if (!width || !height) return;
      dpr = Math.min(devicePixelRatio || 1,2);
      if (renderer) { renderer.setPixelRatio(dpr); renderer.setSize(width,height,false); }
      else { canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); }
      pointMaterial.uniforms.pixelRatio.value = dpr; schedule();
    }
    function nearest(x,y) {
      let best = 13, hit = null;
      if (hovered && hoverBox && x >= hoverBox.left && x <= hoverBox.right && y >= hoverBox.top && y <= hoverBox.bottom) return hovered;
      for (const n of drawnNodes) {
        if (n.clip) continue;
        const b = n.labelBox;
        if (b && x>=b.left && x<=b.right && y>=b.top && y<=b.bottom) return n;
        const d = Math.hypot(x-n.x,y-n.y);
        if (d<best && d<=Math.max(9,n.screenRadius+4)) { best=d;hit=n; }
      }
      return hit;
    }
    function pick(x,y) {
      const n = nearest(x,y);
      if (n) { onSelect(n.id); return; }
      if (!view.edges || !onEdge) return;
      let winner, best = 4;
      for (const e of drawnEdges) {
        const {a,b} = e;
        if (a.behind || b.behind || (byId.get(view.selectedId)?.visible && !e.active)) continue;
        let p = a;
        for (let j=1;j<e.path.length;j++) {
          const q = j===e.path.length-1 ? b : projectPathPoint(e.path[j]);
          const dx = q.x-p.x, dy = q.y-p.y;
          const t = clamp(((x-p.x)*dx+(y-p.y)*dy)/(dx*dx+dy*dy||1),0,1);
          const d = Math.hypot(x-p.x-t*dx,y-p.y-t*dy);
          if (d<best) { best=d;winner=e; }
          p = q;
        }
      }
      if (winner) onEdge(winner.data);
    }
    function zoomBy(factor) {
      motion = null; distance = clamp(distance*factor,Math.max(2,overviewDistance*.025),Math.max(500,overviewDistance*8)); schedule();
    }
    function pan(dx,dy) {
      const scale = 2*distance*tan/height;
      target.addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,0),-dx*scale);
      target.addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,1),dy*scale);
    }
    function orbit(dx,dy) {
      const across = dx*Math.cos(roll) + dy*Math.sin(roll);
      const down = dy*Math.cos(roll) - dx*Math.sin(roll);
      yaw -= across*.0065;
      pitch = clamp(pitch+down*.0065,-1.54,1.54);
    }
    function hover(n) {
      if (hovered === n) return;
      if (n) flows?.excite(n.id);
      hovered = n; hoverBox = n?.labelBox; canvas.style.cursor = n ? 'pointer' : 'grab';
      updateInk(); schedule();
    }
    function bindCanvas() {
      const pointers = new Map();
      let dragged = false, start;
      const local = e => {
        const b = canvas.getBoundingClientRect();
        return {x:e.clientX-b.left,y:e.clientY-b.top};
      };
      canvas.oncontextmenu = e => e.preventDefault();
      canvas.onpointerdown = e => {
        if (e.button>2) return;
        motion = null;
        if (!pointers.size) { start = local(e); dragged = false; }
        else dragged = true;
        pointers.set(e.pointerId,local(e));canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove = e => {
        const p = local(e), old = pointers.get(e.pointerId);
        if (!old) { hover(nearest(p.x,p.y)); return; }
        pointers.set(e.pointerId,p);
        if (pointers.size===2) {
          const other = [...pointers].find(([id])=>id!==e.pointerId)[1];
          const previous = Math.hypot(old.x-other.x,old.y-other.y);
          pan((p.x-old.x)/2,(p.y-old.y)/2);
          zoomBy(previous/Math.max(1,Math.hypot(p.x-other.x,p.y-other.y)));
        } else if (pointers.size===1) {
          if (Math.hypot(p.x-start.x,p.y-start.y)>4) dragged = true;
          if (!dragged) return;
          if (panMode || e.shiftKey || (e.buttons&6)) pan(p.x-old.x,p.y-old.y);
          else orbit(p.x-old.x,p.y-old.y);
          schedule();
        }
        hover(null);
      };
      canvas.onpointerup = e => {
        if (!pointers.delete(e.pointerId)) return;
        const p = local(e);
        if (!dragged && e.button===0) { pick(p.x,p.y);hover(null); }
      };
      canvas.onpointercancel = canvas.onlostpointercapture = e => pointers.delete(e.pointerId);
      canvas.onpointerleave = () => hover(null);
      canvas.addEventListener('wheel',e => {
        e.preventDefault();hover(null);zoomBy(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0015,-1,1)));
      },{passive:false});
      canvas.onkeydown = e => {
        const step = {ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
        if (step) { e.preventDefault();motion=null;(e.shiftKey?pan:orbit)(...step);schedule(); }
        if (['+','=','-'].includes(e.key)) { e.preventDefault();zoomBy(e.key==='-'?1.2:1/1.2); }
      };
    }
    bindCanvas();
    const observer = new ResizeObserver(resize);
    observer.observe(host); resize();
    canvas.addEventListener('webglcontextlost',e => {
      e.preventDefault();
      const replacement = makeCanvas();
      canvas.replaceWith(replacement);canvas = replacement;
      renderer = null;ctx = canvas.getContext('2d');bindCanvas();resize();
    },{once:true});
    return {setGraph,setView,focus,fit,zoomBy,setPan:val=>{panMode=!!val;}};
  }
  window.createAtlasSpace = createAtlasSpace;
})();
