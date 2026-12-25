const initLiquidEther = async () => {
    const container = document.getElementById('liquid-ether-container');
    if (!container || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
        // Load Three.js from CDN
        const THREE = await new Promise((resolve, reject) => {
            if (window.THREE) { resolve(window.THREE); return; }
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
            script.onload = () => resolve(window.THREE);
            script.onerror = reject;
            document.head.appendChild(script);
        });

        // === Configuration ===
        const CONFIG = {
            mouseForce: 25,
            cursorSize: 120,
            isViscous: false,
            viscous: 30,
            iterationsViscous: 32,
            iterationsPoisson: 32,
            dt: 0.014,
            BFECC: true,
            resolution: 0.35,
            isBounce: false,
            colors: ['#D4AF37', '#fef08a', '#4b5563'],
            autoDemo: true,
            autoSpeed: 0.6,
            autoIntensity: 2.5,
            takeoverDuration: 0.25,
            autoResumeDelay: 1000,
            autoRampDuration: 0.6
        };

        // === Palette Texture ===
        function makePaletteTexture(stops) {
            let arr = (Array.isArray(stops) && stops.length > 0)
                ? (stops.length === 1 ? [stops[0], stops[0]] : stops)
                : ['#ffffff', '#ffffff'];
            const w = arr.length;
            const data = new Uint8Array(w * 4);
            for (let i = 0; i < w; i++) {
                const c = new THREE.Color(arr[i]);
                data[i*4] = Math.round(c.r*255);
                data[i*4+1] = Math.round(c.g*255);
                data[i*4+2] = Math.round(c.b*255);
                data[i*4+3] = 255;
            }
            const tex = new THREE.DataTexture(data, w, 1, THREE.RGBAFormat);
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearFilter;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            return tex;
        }

        const paletteTex = makePaletteTexture(CONFIG.colors);
        const bgVec4 = new THREE.Vector4(0, 0, 0, 0);

        // === Common ===
        const Common = {
            width: 0, height: 0, aspect: 1, pixelRatio: 1,
            time: 0, delta: 0, container: null, renderer: null, clock: null,
            init(el) {
                this.container = el;
                this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
                this.resize();
                this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
                this.renderer.autoClear = false;
                this.renderer.setClearColor(new THREE.Color(0x000000), 0);
                this.renderer.setPixelRatio(this.pixelRatio);
                this.renderer.setSize(this.width, this.height);
                const cv = this.renderer.domElement;
                cv.style.width = '100%'; cv.style.height = '100%'; cv.style.display = 'block';
                this.clock = new THREE.Clock(); this.clock.start();
            },
            resize() {
                if (!this.container) return;
                const r = this.container.getBoundingClientRect();
                this.width = Math.max(1, Math.floor(r.width));
                this.height = Math.max(1, Math.floor(r.height));
                this.aspect = this.width / this.height;
                if (this.renderer) this.renderer.setSize(this.width, this.height, false);
            },
            update() {
                if (!this.clock) return;
                this.delta = this.clock.getDelta();
                this.time += this.delta;
            }
        };

        // === Mouse ===
        const Mouse = {
            mouseMoved: false, coords: new THREE.Vector2(), coords_old: new THREE.Vector2(),
            diff: new THREE.Vector2(), timer: null, container: null,
            isHoverInside: false, hasUserControl: false, isAutoActive: false,
            autoIntensity: CONFIG.autoIntensity,
            takeoverActive: false, takeoverStartTime: 0, takeoverDuration: CONFIG.takeoverDuration,
            takeoverFrom: new THREE.Vector2(), takeoverTo: new THREE.Vector2(),
            onInteract: null, _listeners: [],
            init(el) {
                this.container = el;
                const w = window;
                const mm = (e) => this._onMouseMove(e);
                const ts = (e) => this._onTouchStart(e);
                const tmv = (e) => this._onTouchMove(e);
                const te = () => { this.isHoverInside = false; };
                const ml = () => { this.isHoverInside = false; };
                w.addEventListener('mousemove', mm);
                w.addEventListener('touchstart', ts, { passive: true });
                w.addEventListener('touchmove', tmv, { passive: true });
                w.addEventListener('touchend', te);
                document.addEventListener('mouseleave', ml);
                this._listeners = [
                    ['mousemove', mm, w], ['touchstart', ts, w], ['touchmove', tmv, w],
                    ['touchend', te, w], ['mouseleave', ml, document]
                ];
            },
            dispose() {
                this._listeners.forEach(([evt, fn, tgt]) => tgt.removeEventListener(evt, fn));
                this._listeners = [];
            },
            _isInside(x, y) {
                if (!this.container) return false;
                const r = this.container.getBoundingClientRect();
                return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
            },
            _setCoords(x, y) {
                if (!this.container) return;
                if (this.timer) clearTimeout(this.timer);
                const r = this.container.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                this.coords.set(((x - r.left)/r.width)*2-1, -(((y - r.top)/r.height)*2-1));
                this.mouseMoved = true;
                this.timer = setTimeout(() => { this.mouseMoved = false; }, 100);
            },
            _onMouseMove(e) {
                this.isHoverInside = this._isInside(e.clientX, e.clientY);
                if (!this.isHoverInside) return;
                if (this.onInteract) this.onInteract();
                if (this.isAutoActive && !this.hasUserControl && !this.takeoverActive) {
                    if (!this.container) return;
                    const r = this.container.getBoundingClientRect();
                    const nx = (e.clientX - r.left)/r.width, ny = (e.clientY - r.top)/r.height;
                    this.takeoverFrom.copy(this.coords);
                    this.takeoverTo.set(nx*2-1, -(ny*2-1));
                    this.takeoverStartTime = performance.now();
                    this.takeoverActive = true;
                    this.hasUserControl = true;
                    this.isAutoActive = false;
                    return;
                }
                this._setCoords(e.clientX, e.clientY);
                this.hasUserControl = true;
            },
            _onTouchStart(e) {
                if (e.touches.length !== 1) return;
                const t = e.touches[0];
                this.isHoverInside = this._isInside(t.clientX, t.clientY);
                if (!this.isHoverInside) return;
                if (this.onInteract) this.onInteract();
                this._setCoords(t.clientX, t.clientY);
                this.hasUserControl = true;
            },
            _onTouchMove(e) {
                if (e.touches.length !== 1) return;
                const t = e.touches[0];
                this.isHoverInside = this._isInside(t.clientX, t.clientY);
                if (!this.isHoverInside) return;
                if (this.onInteract) this.onInteract();
                this._setCoords(t.clientX, t.clientY);
            },
            update() {
                if (this.takeoverActive) {
                    const t = (performance.now() - this.takeoverStartTime)/(this.takeoverDuration*1000);
                    if (t >= 1) {
                        this.takeoverActive = false;
                        this.coords.copy(this.takeoverTo);
                        this.coords_old.copy(this.coords);
                        this.diff.set(0,0);
                    } else {
                        const k = t*t*(3-2*t);
                        this.coords.copy(this.takeoverFrom).lerp(this.takeoverTo, k);
                    }
                }
                this.diff.subVectors(this.coords, this.coords_old);
                this.coords_old.copy(this.coords);
                if (this.coords_old.x === 0 && this.coords_old.y === 0) this.diff.set(0,0);
                if (this.isAutoActive && !this.takeoverActive) this.diff.multiplyScalar(this.autoIntensity);
            }
        };

        // === Shaders ===
        const face_vert = `
            attribute vec3 position; uniform vec2 px; uniform vec2 boundarySpace; varying vec2 uv; precision highp float;
            void main(){ vec3 pos=position; vec2 scale=1.0-boundarySpace*2.0; pos.xy=pos.xy*scale; uv=vec2(0.5)+(pos.xy)*0.5; gl_Position=vec4(pos,1.0); }`;
        const line_vert = `
            attribute vec3 position; uniform vec2 px; precision highp float; varying vec2 uv;
            void main(){ vec3 pos=position; uv=0.5+pos.xy*0.5; vec2 n=sign(pos.xy); pos.xy=abs(pos.xy)-px*1.0; pos.xy*=n; gl_Position=vec4(pos,1.0); }`;
        const mouse_vert = `
            precision highp float; attribute vec3 position; attribute vec2 uv; uniform vec2 center; uniform vec2 scale; uniform vec2 px; varying vec2 vUv;
            void main(){ vec2 pos=position.xy*scale*2.0*px+center; vUv=uv; gl_Position=vec4(pos,0.0,1.0); }`;
        const advection_frag = `
            precision highp float; uniform sampler2D velocity; uniform float dt; uniform bool isBFECC; uniform vec2 fboSize; uniform vec2 px; varying vec2 uv;
            void main(){ vec2 ratio=max(fboSize.x,fboSize.y)/fboSize;
            if(!isBFECC){ vec2 vel=texture2D(velocity,uv).xy; vec2 uv2=uv-vel*dt*ratio; gl_FragColor=vec4(texture2D(velocity,uv2).xy,0.0,0.0); }
            else{ vec2 sn=uv; vec2 vo=texture2D(velocity,uv).xy; vec2 so=sn-vo*dt*ratio; vec2 vn1=texture2D(velocity,so).xy; vec2 sn2=so+vn1*dt*ratio;
            vec2 err=sn2-sn; vec2 sn3=sn-err/2.0; vec2 v2=texture2D(velocity,sn3).xy; vec2 so2=sn3-v2*dt*ratio; gl_FragColor=vec4(texture2D(velocity,so2).xy,0.0,0.0); } }`;
        const color_frag = `
            precision highp float; uniform sampler2D velocity; uniform sampler2D palette; uniform vec4 bgColor; varying vec2 uv;
            void main(){ vec2 vel=texture2D(velocity,uv).xy; float lenv=clamp(length(vel),0.0,1.0); vec3 c=texture2D(palette,vec2(lenv,0.5)).rgb;
            vec3 outRGB=mix(bgColor.rgb,c,lenv); float outA=mix(bgColor.a,1.0,lenv); gl_FragColor=vec4(outRGB,outA); }`;
        const divergence_frag = `
            precision highp float; uniform sampler2D velocity; uniform float dt; uniform vec2 px; varying vec2 uv;
            void main(){ float x0=texture2D(velocity,uv-vec2(px.x,0.0)).x; float x1=texture2D(velocity,uv+vec2(px.x,0.0)).x;
            float y0=texture2D(velocity,uv-vec2(0.0,px.y)).y; float y1=texture2D(velocity,uv+vec2(0.0,px.y)).y; gl_FragColor=vec4((x1-x0+y1-y0)/2.0/dt); }`;
        const externalForce_frag = `
            precision highp float; uniform vec2 force; uniform vec2 center; uniform vec2 scale; uniform vec2 px; varying vec2 vUv;
            void main(){ vec2 circle=(vUv-0.5)*2.0; float d=1.0-min(length(circle),1.0); d*=d; gl_FragColor=vec4(force*d,0.0,1.0); }`;
        const poisson_frag = `
            precision highp float; uniform sampler2D pressure; uniform sampler2D divergence; uniform vec2 px; varying vec2 uv;
            void main(){ float p0=texture2D(pressure,uv+vec2(px.x*2.0,0.0)).r; float p1=texture2D(pressure,uv-vec2(px.x*2.0,0.0)).r;
            float p2=texture2D(pressure,uv+vec2(0.0,px.y*2.0)).r; float p3=texture2D(pressure,uv-vec2(0.0,px.y*2.0)).r;
            float div=texture2D(divergence,uv).r; gl_FragColor=vec4((p0+p1+p2+p3)/4.0-div); }`;
        const pressure_frag = `
            precision highp float; uniform sampler2D pressure; uniform sampler2D velocity; uniform vec2 px; uniform float dt; varying vec2 uv;
            void main(){ float p0=texture2D(pressure,uv+vec2(px.x,0.0)).r; float p1=texture2D(pressure,uv-vec2(px.x,0.0)).r;
            float p2=texture2D(pressure,uv+vec2(0.0,px.y)).r; float p3=texture2D(pressure,uv-vec2(0.0,px.y)).r;
            vec2 v=texture2D(velocity,uv).xy; vec2 gradP=vec2(p0-p1,p2-p3)*0.5; v=v-gradP*dt; gl_FragColor=vec4(v,0.0,1.0); }`;
        const viscous_frag = `
            precision highp float; uniform sampler2D velocity; uniform sampler2D velocity_new; uniform float v; uniform vec2 px; uniform float dt; varying vec2 uv;
            void main(){ vec2 old=texture2D(velocity,uv).xy; vec2 n0=texture2D(velocity_new,uv+vec2(px.x*2.0,0.0)).xy; vec2 n1=texture2D(velocity_new,uv-vec2(px.x*2.0,0.0)).xy;
            vec2 n2=texture2D(velocity_new,uv+vec2(0.0,px.y*2.0)).xy; vec2 n3=texture2D(velocity_new,uv-vec2(0.0,px.y*2.0)).xy;
            vec2 nv=4.0*old+v*dt*(n0+n1+n2+n3); nv/=4.0*(1.0+v*dt); gl_FragColor=vec4(nv,0.0,0.0); }`;

        // === ShaderPass ===
        class ShaderPass {
            constructor(props) {
                this.props = props||{}; this.uniforms = (this.props.material||{}).uniforms;
                this.scene = null; this.camera = null; this.material = null; this.geometry = null; this.plane = null;
            }
            init() {
                this.scene = new THREE.Scene(); this.camera = new THREE.Camera();
                if (this.uniforms) {
                    this.material = new THREE.RawShaderMaterial(this.props.material);
                    this.geometry = new THREE.PlaneGeometry(2,2);
                    this.plane = new THREE.Mesh(this.geometry, this.material);
                    this.scene.add(this.plane);
                }
            }
            update() {
                if (!Common.renderer||!this.scene||!this.camera) return;
                Common.renderer.setRenderTarget(this.props.output||null);
                Common.renderer.render(this.scene, this.camera);
                Common.renderer.setRenderTarget(null);
            }
        }

        // === Advection ===
        class Advection extends ShaderPass {
            constructor(sp) {
                super({ material:{ vertexShader:face_vert, fragmentShader:advection_frag,
                    uniforms:{ boundarySpace:{value:sp.cellScale}, px:{value:sp.cellScale}, fboSize:{value:sp.fboSize},
                    velocity:{value:sp.src.texture}, dt:{value:sp.dt}, isBFECC:{value:true} }}, output:sp.dst });
                this.init();
                // boundary
                const bg = new THREE.BufferGeometry();
                bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1,-1,0,-1,1,0,-1,1,0,1,1,0,1,1,0,1,-1,0,1,-1,0,-1,-1,0]),3));
                this.line = new THREE.LineSegments(bg, new THREE.RawShaderMaterial({ vertexShader:line_vert, fragmentShader:advection_frag, uniforms:this.uniforms }));
                this.scene.add(this.line);
            }
            update(a) {
                if (!this.uniforms) return;
                this.uniforms.dt.value = a.dt; this.line.visible = a.isBounce; this.uniforms.isBFECC.value = a.BFECC;
                super.update();
            }
        }

        // === ExternalForce ===
        class ExternalForce extends ShaderPass {
            constructor(sp) {
                super({ output:sp.dst });
                this.init();
                const mg = new THREE.PlaneGeometry(1,1);
                const mm = new THREE.RawShaderMaterial({ vertexShader:mouse_vert, fragmentShader:externalForce_frag,
                    blending:THREE.AdditiveBlending, depthWrite:false,
                    uniforms:{ px:{value:sp.cellScale}, force:{value:new THREE.Vector2(0,0)}, center:{value:new THREE.Vector2(0,0)}, scale:{value:new THREE.Vector2(sp.cursor_size,sp.cursor_size)} }});
                this.mouse = new THREE.Mesh(mg, mm);
                this.scene.add(this.mouse);
            }
            update(a) {
                const u = this.mouse.material.uniforms;
                u.force.value.set((Mouse.diff.x/2)*a.mouse_force, (Mouse.diff.y/2)*a.mouse_force);
                u.center.value.set(Mouse.coords.x, Mouse.coords.y);
                u.scale.value.set(a.cursor_size, a.cursor_size);
                super.update();
            }
        }

        // === Viscous ===
        class Viscous extends ShaderPass {
            constructor(sp) {
                super({ material:{ vertexShader:face_vert, fragmentShader:viscous_frag,
                    uniforms:{ boundarySpace:{value:sp.boundarySpace}, velocity:{value:sp.src.texture}, velocity_new:{value:sp.dst_.texture},
                    v:{value:sp.viscous}, px:{value:sp.cellScale}, dt:{value:sp.dt} }},
                    output:sp.dst, output0:sp.dst_, output1:sp.dst });
                this.init();
            }
            update(a) {
                for (let i=0; i<a.iterations; i++) {
                    const fi=i%2===0?this.props.output0:this.props.output1;
                    const fo=i%2===0?this.props.output1:this.props.output0;
                    this.uniforms.velocity_new.value=fi.texture; this.props.output=fo; this.uniforms.dt.value=a.dt; super.update();
                }
                return a.iterations%2===0?this.props.output0:this.props.output1;
            }
        }

        // === Divergence ===
        class Divergence extends ShaderPass {
            constructor(sp) {
                super({ material:{ vertexShader:face_vert, fragmentShader:divergence_frag,
                    uniforms:{ boundarySpace:{value:sp.boundarySpace}, velocity:{value:sp.src.texture}, px:{value:sp.cellScale}, dt:{value:sp.dt} }}, output:sp.dst });
                this.init();
            }
            update(a) { if (this.uniforms) this.uniforms.velocity.value=a.vel.texture; super.update(); }
        }

        // === Poisson ===
        class Poisson extends ShaderPass {
            constructor(sp) {
                super({ material:{ vertexShader:face_vert, fragmentShader:poisson_frag,
                    uniforms:{ boundarySpace:{value:sp.boundarySpace}, pressure:{value:sp.dst_.texture}, divergence:{value:sp.src.texture}, px:{value:sp.cellScale} }},
                    output:sp.dst, output0:sp.dst_, output1:sp.dst });
                this.init();
            }
            update(a) {
                for (let i=0; i<a.iterations; i++) {
                    const pi=i%2===0?this.props.output0:this.props.output1;
                    const po=i%2===0?this.props.output1:this.props.output0;
                    this.uniforms.pressure.value=pi.texture; this.props.output=po; super.update();
                }
                return a.iterations%2===0?this.props.output0:this.props.output1;
            }
        }

        // === Pressure ===
        class Pressure extends ShaderPass {
            constructor(sp) {
                super({ material:{ vertexShader:face_vert, fragmentShader:pressure_frag,
                    uniforms:{ boundarySpace:{value:sp.boundarySpace}, pressure:{value:sp.src_p.texture}, velocity:{value:sp.src_v.texture}, px:{value:sp.cellScale}, dt:{value:sp.dt} }}, output:sp.dst });
                this.init();
            }
            update(a) { this.uniforms.velocity.value=a.vel.texture; this.uniforms.pressure.value=a.pressure.texture; super.update(); }
        }

        // === Simulation ===
        class Simulation {
            constructor() {
                this.options = {
                    iterations_poisson: CONFIG.iterationsPoisson, iterations_viscous: CONFIG.iterationsViscous,
                    mouse_force: CONFIG.mouseForce, resolution: CONFIG.resolution, cursor_size: CONFIG.cursorSize,
                    viscous: CONFIG.viscous, isBounce: CONFIG.isBounce, dt: CONFIG.dt, isViscous: CONFIG.isViscous, BFECC: CONFIG.BFECC
                };
                this.fbos = {}; this.fboSize = new THREE.Vector2(); this.cellScale = new THREE.Vector2(); this.boundarySpace = new THREE.Vector2();
                this.calcSize(); this.createFBOs(); this.createPasses();
            }
            getFloatType() { return /(iPad|iPhone|iPod)/i.test(navigator.userAgent) ? THREE.HalfFloatType : THREE.FloatType; }
            calcSize() {
                const w = Math.max(1, Math.round(this.options.resolution * Common.width));
                const h = Math.max(1, Math.round(this.options.resolution * Common.height));
                this.cellScale.set(1/w, 1/h); this.fboSize.set(w, h);
            }
            createFBOs() {
                const type = this.getFloatType();
                const opts = { type, depthBuffer:false, stencilBuffer:false, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, wrapS:THREE.ClampToEdgeWrapping, wrapT:THREE.ClampToEdgeWrapping };
                ['vel_0','vel_1','vel_viscous0','vel_viscous1','div','pressure_0','pressure_1'].forEach(k => {
                    this.fbos[k] = new THREE.WebGLRenderTarget(this.fboSize.x, this.fboSize.y, opts);
                });
            }
            createPasses() {
                const o = this.options, f = this.fbos, cs = this.cellScale, bs = this.boundarySpace, fs = this.fboSize;
                this.advection = new Advection({ cellScale:cs, fboSize:fs, dt:o.dt, src:f.vel_0, dst:f.vel_1 });
                this.externalForce = new ExternalForce({ cellScale:cs, cursor_size:o.cursor_size, dst:f.vel_1 });
                this.viscous = new Viscous({ cellScale:cs, boundarySpace:bs, viscous:o.viscous, src:f.vel_1, dst:f.vel_viscous1, dst_:f.vel_viscous0, dt:o.dt });
                this.divergence = new Divergence({ cellScale:cs, boundarySpace:bs, src:f.vel_viscous0, dst:f.div, dt:o.dt });
                this.poisson = new Poisson({ cellScale:cs, boundarySpace:bs, src:f.div, dst:f.pressure_1, dst_:f.pressure_0 });
                this.pressure = new Pressure({ cellScale:cs, boundarySpace:bs, src_p:f.pressure_0, src_v:f.vel_viscous0, dst:f.vel_0, dt:o.dt });
            }
            resize() { this.calcSize(); Object.values(this.fbos).forEach(f => f.setSize(this.fboSize.x, this.fboSize.y)); }
            update() {
                const o = this.options;
                this.boundarySpace.copy(o.isBounce ? new THREE.Vector2(0,0) : this.cellScale);
                this.advection.update({ dt:o.dt, isBounce:o.isBounce, BFECC:o.BFECC });
                this.externalForce.update({ cursor_size:o.cursor_size, mouse_force:o.mouse_force, cellScale:this.cellScale });
                let vel = this.fbos.vel_1;
                if (o.isViscous) vel = this.viscous.update({ iterations:o.iterations_viscous, dt:o.dt });
                this.divergence.update({ vel });
                const pressure = this.poisson.update({ iterations:o.iterations_poisson });
                this.pressure.update({ vel, pressure });
            }
        }

        // === Output ===
        class Output {
            constructor() {
                this.simulation = new Simulation();
                this.scene = new THREE.Scene(); this.camera = new THREE.Camera();
                this.output = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.RawShaderMaterial({
                    vertexShader:face_vert, fragmentShader:color_frag, transparent:true, depthWrite:false,
                    uniforms:{ velocity:{value:this.simulation.fbos.vel_0.texture}, boundarySpace:{value:new THREE.Vector2()}, palette:{value:paletteTex}, bgColor:{value:bgVec4} }
                }));
                this.scene.add(this.output);
            }
            resize() { this.simulation.resize(); }
            render() { if (Common.renderer) { Common.renderer.setRenderTarget(null); Common.renderer.render(this.scene, this.camera); } }
            update() { this.simulation.update(); this.render(); }
        }

        // === AutoDriver ===
        class AutoDriver {
            constructor(mouse, manager, opts) {
                this.mouse = mouse; this.manager = manager;
                this.enabled = opts.enabled; this.speed = opts.speed;
                this.resumeDelay = opts.resumeDelay || 3000;
                this.rampDurationMs = (opts.rampDuration || 0) * 1000;
                this.active = false; this.current = new THREE.Vector2(0,0);
                this.target = new THREE.Vector2(); this.lastTime = performance.now();
                this.activationTime = 0; this.margin = 0.2; this._tmpDir = new THREE.Vector2();
                this.pickNewTarget();
            }
            pickNewTarget() { this.target.set((Math.random()*2-1)*(1-this.margin), (Math.random()*2-1)*(1-this.margin)); }
            forceStop() { this.active = false; this.mouse.isAutoActive = false; }
            update() {
                if (!this.enabled) return;
                const now = performance.now();
                const idle = now - this.manager.lastUserInteraction;
                if (idle < this.resumeDelay || this.mouse.isHoverInside) { if (this.active) this.forceStop(); return; }
                if (!this.active) { this.active = true; this.current.copy(this.mouse.coords); this.lastTime = now; this.activationTime = now; }
                this.mouse.isAutoActive = true;
                let dtSec = (now - this.lastTime)/1000; this.lastTime = now;
                if (dtSec > 0.2) dtSec = 0.016;
                const dir = this._tmpDir.subVectors(this.target, this.current);
                const dist = dir.length();
                if (dist < 0.01) { this.pickNewTarget(); return; }
                dir.normalize();
                let ramp = 1;
                if (this.rampDurationMs > 0) { const t = Math.min(1, (now-this.activationTime)/this.rampDurationMs); ramp = t*t*(3-2*t); }
                const move = Math.min(this.speed * dtSec * ramp, dist);
                this.current.addScaledVector(dir, move);
                this.mouse.coords.set(this.current.x, this.current.y);
                this.mouse.mouseMoved = true;
            }
        }

        // === Manager ===
        Common.init(container);
        Mouse.init(container);
        container.prepend(Common.renderer.domElement);

        const output = new Output();
        let lastUserInteraction = performance.now();
        const manager = { lastUserInteraction };

        Mouse.onInteract = () => {
            manager.lastUserInteraction = performance.now();
            if (autoDriver) autoDriver.forceStop();
        };

        const autoDriver = new AutoDriver(Mouse, manager, {
            enabled: CONFIG.autoDemo, speed: CONFIG.autoSpeed,
            resumeDelay: CONFIG.autoResumeDelay, rampDuration: CONFIG.autoRampDuration
        });

        let running = false, rafId = null;
        function loop() {
            if (!running) return;
            autoDriver.update(); Mouse.update(); Common.update(); output.update();
            rafId = requestAnimationFrame(loop);
        }
        function start() { if (!running) { running = true; loop(); } }
        function pause() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = null; }

        start();

        // Visibility
        let vis = true;
        const visObs = new IntersectionObserver(entries => {
            vis = entries[0].isIntersecting;
            vis && !document.hidden ? start() : pause();
        }, { threshold: 0.1 });
        visObs.observe(container);

        document.addEventListener('visibilitychange', () => {
            document.hidden || !vis ? pause() : start();
        });

        // Resize
        let resizeRaf = null;
        const resObs = new ResizeObserver(() => {
            if (resizeRaf) cancelAnimationFrame(resizeRaf);
            resizeRaf = requestAnimationFrame(() => { Common.resize(); output.resize(); });
        });
        resObs.observe(container);

    } catch (err) {
        console.warn('LiquidEther init failed:', err);
    }
};
initLiquidEther();
