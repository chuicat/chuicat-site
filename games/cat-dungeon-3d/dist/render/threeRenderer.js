import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildUnitRig, createPbrTextures } from './models3d.js';
const WORLD_X_HALF = 4.6;
const WORLD_Z_HALF = 2.65;
const SCROLL_SPAN = 26;
export class ThreeJs3DRenderer {
    container = null;
    webglCanvas = null;
    hudCanvas = null;
    hudCtx = null;
    renderer = null;
    composer = null;
    bloomPass = null;
    scene = null;
    camera = null;
    textures = null;
    ambientLight = null;
    keyLight = null;
    bossFillLight = null;
    scrollProps = [];
    unitRigs = new Map();
    projectileMeshes = new Map();
    vfxParticles = [];
    floaters = [];
    width = 390;
    height = 600;
    dpr = 1;
    clock = 0;
    dustTimer = 0;
    shakeTime = 0;
    shakeIntensity = 0;
    baseCamPos = new THREE.Vector3(0, 6.2, 13.4);
    baseCamTarget = new THREE.Vector3(0.05, 0.95, 0.05);
    sharedSphereGeo = new THREE.SphereGeometry(1, 10, 8);
    sharedRingGeo = new THREE.RingGeometry(0.65, 1.0, 24);
    sharedTorusArcGeo = new THREE.TorusGeometry(0.95, 0.14, 8, 18, Math.PI * 0.85);
    sharedPillarGeo = new THREE.CylinderGeometry(0.55, 0.72, 2.5, 14, 1, true);
    projVec = new THREE.Vector3();
    mount(container) {
        this.container = container;
        container.innerHTML = '';
        container.style.position = 'relative';
        const glCanvas = document.createElement('canvas');
        glCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
        glCanvas.setAttribute('aria-label', '奶黃包地牢遠征 3D 戰鬥畫面');
        container.appendChild(glCanvas);
        this.webglCanvas = glCanvas;
        const hudCanvas = document.createElement('canvas');
        hudCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
        container.appendChild(hudCanvas);
        this.hudCanvas = hudCanvas;
        this.hudCtx = hudCanvas.getContext('2d');
        const glRenderer = new THREE.WebGLRenderer({
            canvas: glCanvas,
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance'
        });
        glRenderer.shadowMap.enabled = true;
        glRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
        glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
        glRenderer.toneMappingExposure = 1.18;
        glRenderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer = glRenderer;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#0c0a1a');
        scene.fog = new THREE.FogExp2('#0e0b1f', 0.032);
        this.scene = scene;
        const camera = new THREE.PerspectiveCamera(42, 390 / 600, 0.2, 60);
        this.camera = camera;
        this.textures = createPbrTextures();
        this.setupLighting(scene);
        this.buildDungeonWorld(scene);
        const composer = new EffectComposer(glRenderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(new THREE.Vector2(390, 600), 0.34, 0.45, 0.78);
        composer.addPass(bloom);
        composer.addPass(new OutputPass());
        this.composer = composer;
        this.bloomPass = bloom;
        this.resize();
    }
    resize() {
        if (!this.container || !this.renderer || !this.camera || !this.hudCanvas || !this.hudCtx) return;
        const rect = this.container.getBoundingClientRect();
        this.width = Math.max(240, Math.round(rect.width || 390));
        this.height = Math.max(260, Math.round(rect.height || 600));
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.renderer.setPixelRatio(this.dpr);
        this.renderer.setSize(this.width, this.height, false);
        if (this.composer) {
            this.composer.setPixelRatio(this.dpr);
            this.composer.setSize(this.width, this.height);
        }
        if (this.bloomPass) {
            this.bloomPass.setSize(this.width, this.height);
        }
        this.hudCanvas.width = Math.round(this.width * this.dpr);
        this.hudCanvas.height = Math.round(this.height * this.dpr);
        this.hudCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        const aspect = this.width / this.height;
        this.camera.aspect = aspect;
        if (aspect < 0.85) {
            const fov = Math.min(54, Math.max(44, 48 / Math.max(aspect, 0.55) * 0.62));
            this.camera.fov = fov;
            const neededDist = 5.4 / (Math.tan(THREE.MathUtils.degToRad(fov * 0.5)) * aspect);
            const zDist = Math.min(18.5, Math.max(12.5, neededDist * 0.9));
            this.baseCamPos.set(0, zDist * 0.44, zDist);
            this.baseCamTarget.set(0, 1.05, 0.05);
        } else {
            this.camera.fov = 38;
            this.baseCamPos.set(0, 5.4, 12.6);
            this.baseCamTarget.set(0, 0.95, 0);
        }
        this.camera.position.copy(this.baseCamPos);
        this.camera.lookAt(this.baseCamTarget);
        this.camera.updateProjectionMatrix();
    }
    render(snapshot, events, dt) {
        if (!this.scene || !this.camera || !this.renderer) return;
        const safeDt = Math.min(Math.max(dt, 0), 0.1);
        this.clock += safeDt;
        this.ingestEvents(events);
        this.updateDungeonScroll(snapshot);
        this.syncUnits(snapshot, safeDt);
        this.syncProjectiles(snapshot);
        this.updateVfxParticles(safeDt);
        this.updateFloaters(safeDt);
        this.updateCameraMotion(snapshot, safeDt);
        if (this.bossFillLight) {
            this.bossFillLight.intensity = snapshot.isBossWave ? 2.2 + Math.sin(this.clock * 6) * 0.5 : 0;
        }
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
        this.renderHudOverlay(snapshot);
    }
    dispose() {
        this.unitRigs.clear();
        this.projectileMeshes.clear();
        this.vfxParticles = [];
        this.floaters = [];
        this.scrollProps = [];
        if (this.textures) {
            this.textures.dispose();
            this.textures = null;
        }
        this.sharedSphereGeo.dispose();
        this.sharedRingGeo.dispose();
        this.sharedTorusArcGeo.dispose();
        this.sharedPillarGeo.dispose();
        if (this.renderer) {
            this.renderer.dispose();
            this.renderer = null;
        }
        if (this.container) {
            this.container.innerHTML = '';
        }
        this.container = null;
    }
    toWorld(nx, nz) {
        return {
            x: nx * WORLD_X_HALF,
            z: nz * WORLD_Z_HALF
        };
    }
    setupLighting(scene) {
        const hemi = new THREE.HemisphereLight('#a5b4fc', '#2b1e42', 1.15);
        scene.add(hemi);
        this.ambientLight = hemi;
        const key = new THREE.DirectionalLight('#fff1d6', 2.05);
        key.position.set(-4.5, 11.5, 7.5);
        key.castShadow = true;
        key.shadow.mapSize.width = 1024;
        key.shadow.mapSize.height = 1024;
        key.shadow.camera.near = 2;
        key.shadow.camera.far = 28;
        key.shadow.camera.left = -8.5;
        key.shadow.camera.right = 8.5;
        key.shadow.camera.top = 6.5;
        key.shadow.camera.bottom = -6.5;
        key.shadow.bias = -0.0008;
        scene.add(key);
        this.keyLight = key;
        const rim = new THREE.DirectionalLight('#818cf8', 0.9);
        rim.position.set(6, 5, -7);
        scene.add(rim);
        const bossLight = new THREE.PointLight('#ef4444', 0, 14);
        bossLight.position.set(3.2, 3.2, 0.5);
        scene.add(bossLight);
        this.bossFillLight = bossLight;
    }
    buildDungeonWorld(scene) {
        if (!this.textures) return;
        const floorMat = new THREE.MeshStandardMaterial({
            map: this.textures.floorColor,
            bumpMap: this.textures.floorBump,
            bumpScale: 0.08,
            roughness: 0.72,
            metalness: 0.12
        });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.4), floorMat);
        floor.rotation.x = -Math.PI * 0.5;
        floor.position.set(0, 0, 0);
        floor.receiveShadow = true;
        scene.add(floor);
        const rimMat = new THREE.MeshStandardMaterial({
            color: '#1b1730',
            roughness: 0.9
        });
        const frontEdge = new THREE.Mesh(new THREE.BoxGeometry(26, 0.9, 0.45), rimMat);
        frontEdge.position.set(0, -0.45, 4.75);
        scene.add(frontEdge);
        const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 15), new THREE.MeshStandardMaterial({
            color: '#0d0a1c',
            roughness: 0.95
        }));
        backWall.position.set(0, 5.2, -5.8);
        scene.add(backWall);
        const stalMat = new THREE.MeshStandardMaterial({
            color: '#231f3a',
            roughness: 0.88,
            flatShading: true
        });
        for(let i = 0; i < 24; i++){
            const len = 1.6 + i * 37 % 10 * 0.24;
            const rad = 0.24 + i * 19 % 5 * 0.07;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 5), stalMat);
            cone.rotation.x = Math.PI;
            const bx = -SCROLL_SPAN * 0.5 + i / 24 * SCROLL_SPAN;
            const bz = -3.8 + i % 3 * 1.1;
            const by = 6.2 - len * 0.35;
            cone.position.set(bx, by, bz);
            scene.add(cone);
            this.scrollProps.push({
                mesh: cone,
                baseX: bx,
                parallax: 0.55,
                span: SCROLL_SPAN,
                baseY: by,
                phase: i
            });
        }
        const rockMat = new THREE.MeshStandardMaterial({
            color: '#3b3754',
            roughness: 0.85,
            flatShading: true
        });
        const purpleCrystalMat = new THREE.MeshStandardMaterial({
            color: '#c084fc',
            emissive: '#a855f7',
            emissiveIntensity: 1.45,
            roughness: 0.18,
            metalness: 0.15,
            flatShading: true
        });
        const cyanCrystalMat = new THREE.MeshStandardMaterial({
            color: '#67e8f9',
            emissive: '#06b6d4',
            emissiveIntensity: 1.35,
            roughness: 0.18,
            metalness: 0.15,
            flatShading: true
        });
        const addCrystalCluster = (bx, bz, isCyan, scale)=>{
            const group = new THREE.Group();
            const mat = isCyan ? cyanCrystalMat : purpleCrystalMat;
            const spikes = [
                {
                    x: 0,
                    h: 1.05,
                    r: 0.22,
                    rx: 0.08,
                    rz: -0.1
                },
                {
                    x: 0.2,
                    h: 0.72,
                    r: 0.16,
                    rx: -0.12,
                    rz: -0.35
                },
                {
                    x: -0.18,
                    h: 0.64,
                    r: 0.15,
                    rx: 0.15,
                    rz: 0.3
                }
            ];
            for (const sp of spikes){
                const shard = new THREE.Mesh(new THREE.ConeGeometry(sp.r, sp.h, 5), mat);
                shard.position.set(sp.x, sp.h * 0.45, 0);
                shard.rotation.set(sp.rx, 0, sp.rz);
                shard.castShadow = true;
                group.add(shard);
            }
            group.scale.setScalar(scale);
            group.position.set(bx, 0, bz);
            scene.add(group);
            this.scrollProps.push({
                mesh: group,
                baseX: bx,
                parallax: 1.0,
                span: SCROLL_SPAN,
                baseY: 0,
                phase: bx
            });
        };
        for(let i = 0; i < 9; i++){
            const bx = -SCROLL_SPAN * 0.5 + i * (SCROLL_SPAN / 9) + 0.8;
            addCrystalCluster(bx, -3.55 - i % 2 * 0.35, i % 3 === 0, 0.85 + i % 3 * 0.2);
            if (i % 2 === 0) {
                addCrystalCluster(bx + 1.1, 3.65, i % 4 === 0, 0.72);
            }
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62 + i % 3 * 0.2, 0), rockMat);
            rock.scale.set(1.2, 0.85, 0.95);
            rock.position.set(bx - 1.3, 0.36, -3.95);
            rock.castShadow = true;
            rock.receiveShadow = true;
            scene.add(rock);
            this.scrollProps.push({
                mesh: rock,
                baseX: bx - 1.3,
                parallax: 1.0,
                span: SCROLL_SPAN,
                baseY: 0.36,
                phase: i
            });
        }
        const woodMat = new THREE.MeshStandardMaterial({
            color: '#7c3f1d',
            roughness: 0.82
        });
        const flameMat = new THREE.MeshStandardMaterial({
            color: '#fef08a',
            emissive: '#fb923c',
            emissiveIntensity: 2.6,
            roughness: 0.2
        });
        for(let t = 0; t < 4; t++){
            const bx = -SCROLL_SPAN * 0.5 + (t + 0.5) * (SCROLL_SPAN / 4);
            const torch = new THREE.Group();
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.85, 7), woodMat);
            pole.position.y = 0.92;
            pole.castShadow = true;
            torch.add(pole);
            const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.2, 7), new THREE.MeshStandardMaterial({
                color: '#334155',
                metalness: 0.7
            }));
            cup.position.y = 1.85;
            torch.add(cup);
            const flame = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 6), flameMat);
            flame.position.y = 2.15;
            torch.add(flame);
            const light = new THREE.PointLight('#fb923c', 3.4, 9.5, 1.6);
            light.position.set(0, 2.35, 0.5);
            torch.add(light);
            torch.position.set(bx, 0, -3.7);
            scene.add(torch);
            this.scrollProps.push({
                mesh: torch,
                baseX: bx,
                parallax: 1.0,
                span: SCROLL_SPAN,
                flame,
                light,
                baseY: 0,
                phase: t * 1.7
            });
        }
        const chestWood = new THREE.MeshStandardMaterial({
            color: '#92400e',
            roughness: 0.65
        });
        const chestGold = new THREE.MeshStandardMaterial({
            color: '#fbbf24',
            metalness: 0.82,
            roughness: 0.25
        });
        for(let c = 0; c < 2; c++){
            const bx = -6 + c * 13;
            const chest = new THREE.Group();
            const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.58, 0.62), chestWood);
            box.position.y = 0.29;
            box.castShadow = true;
            chest.add(box);
            const trim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.66), chestGold);
            trim.position.y = 0.48;
            chest.add(trim);
            const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), chestGold);
            lock.position.set(0, 0.42, 0.34);
            chest.add(lock);
            chest.position.set(bx, 0, -3.3);
            chest.rotation.y = -0.25;
            scene.add(chest);
            this.scrollProps.push({
                mesh: chest,
                baseX: bx,
                parallax: 1.0,
                span: SCROLL_SPAN,
                baseY: 0,
                phase: c
            });
        }
        const mushCapMat = new THREE.MeshStandardMaterial({
            color: '#5eead4',
            emissive: '#14b8a6',
            emissiveIntensity: 1.4,
            roughness: 0.3
        });
        const mushStemMat = new THREE.MeshStandardMaterial({
            color: '#e2e8f0',
            roughness: 0.7
        });
        for(let m = 0; m < 4; m++){
            const bx = -9 + m * 6.5;
            const mush = new THREE.Group();
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 7), mushStemMat);
            stem.position.y = 0.14;
            mush.add(stem);
            const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), mushCapMat);
            cap.position.y = 0.26;
            mush.add(cap);
            mush.position.set(bx, 0, 3.85);
            scene.add(mush);
            this.scrollProps.push({
                mesh: mush,
                baseX: bx,
                parallax: 1.0,
                span: SCROLL_SPAN,
                baseY: 0,
                phase: m
            });
        }
    }
    updateDungeonScroll(snapshot) {
        const scrollDist = snapshot.marchOffset * 3.1;
        if (this.textures) {
            const uvShift = scrollDist / 26 * 6;
            this.textures.floorColor.offset.x = uvShift;
            this.textures.floorBump.offset.x = uvShift;
        }
        for (const prop of this.scrollProps){
            const half = prop.span * 0.5;
            let x = prop.baseX - scrollDist * prop.parallax;
            x = ((x + half) % prop.span + prop.span) % prop.span - half;
            prop.mesh.position.x = x;
            if (prop.flame && prop.light) {
                const flick = 0.86 + Math.sin(this.clock * 11 + prop.phase) * 0.14 + Math.cos(this.clock * 19 + prop.phase) * 0.06;
                prop.flame.scale.set(flick, 0.9 + flick * 0.25, flick);
                prop.light.intensity = 2.8 + flick * 1.1;
            }
        }
    }
    syncUnits(snapshot, dt) {
        if (!this.scene || !this.textures) return;
        const allUnits = [
            ...snapshot.heroes,
            ...snapshot.enemies
        ];
        if (snapshot.guestUnit) allUnits.push(snapshot.guestUnit);
        const activeUids = new Set();
        const isMovingFast = snapshot.phase === 'WAVE_INTRO' && !snapshot.effectivePaused;
        const isWalking = (snapshot.phase === 'BATTLING' || snapshot.phase === 'WAVE_INTRO') && !snapshot.effectivePaused;
        if (isWalking) {
            this.dustTimer -= dt * (isMovingFast ? 2.6 : 1.0);
            if (this.dustTimer <= 0) {
                this.dustTimer = 0.22;
                const aliveHeroes = snapshot.heroes.filter((h)=>h.alive);
                if (aliveHeroes.length > 0) {
                    const picked = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                    const wp = this.toWorld(picked.x, picked.z);
                    this.spawnDustPuff(wp.x - 0.35, wp.z);
                }
            }
        }
        for (const unit of allUnits){
            activeUids.add(unit.uid);
            let rig = this.unitRigs.get(unit.uid);
            if (!rig || rig.templateId !== unit.templateId) {
                if (rig) this.scene.remove(rig.root);
                rig = buildUnitRig(unit, this.textures);
                this.scene.add(rig.root);
                this.unitRigs.set(unit.uid, rig);
            }
            const wp = this.toWorld(unit.x, unit.z);
            let offsetX = 0;
            let offsetZ = 0;
            if (unit.attackAnimTimer > 0 && unit.alive) {
                const p = Math.sin(unit.attackAnimTimer / 0.28 * Math.PI);
                const dir = unit.team === 'enemy' ? -1 : 1;
                offsetX += dir * 0.55 * p;
                const tw = this.toWorld(unit.targetX, unit.targetZ);
                offsetZ += (tw.z - wp.z) * 0.14 * p;
            }
            rig.root.position.set(wp.x + offsetX, 0, wp.z + offsetZ);
            if (unit.alive) {
                rig.bodyPivot.rotation.z = 0;
                const walkRate = isMovingFast ? 15 : 8.5;
                const phase = snapshot.marchOffset * walkRate + unit.homeX * 6 + unit.homeZ * 4;
                const bounce = isWalking ? Math.abs(Math.sin(phase)) * (isMovingFast ? 0.22 : 0.11) : Math.sin(this.clock * 3.5 + unit.homeX * 4) * 0.04;
                const castLift = unit.castAnimTimer > 0 ? Math.sin(unit.castAnimTimer / 0.65 * Math.PI) * 0.34 : 0;
                rig.bodyPivot.position.y = bounce + castLift;
                const sway = isWalking ? Math.sin(phase) * (isMovingFast ? 0.09 : 0.045) : 0;
                rig.bodyPivot.rotation.x = sway;
                rig.bodyPivot.rotation.z = unit.team === 'enemy' ? 0.04 * Math.sin(phase) : -0.05 - 0.04 * Math.abs(Math.sin(phase));
                if (rig.leftLeg && rig.rightLeg) {
                    const legSwing = isWalking ? Math.sin(phase) * 0.16 : 0;
                    rig.leftLeg.position.x = 0.04 + legSwing;
                    rig.rightLeg.position.x = 0.04 - legSwing;
                    rig.leftLeg.position.y = 0.14 + Math.max(0, legSwing * 0.5);
                    rig.rightLeg.position.y = 0.14 + Math.max(0, -legSwing * 0.5);
                }
                if (rig.tail) {
                    rig.tail.rotation.y = Math.sin(this.clock * 7 + unit.homeZ * 3) * 0.32;
                }
                if (rig.weaponPivot) {
                    const swing = unit.attackAnimTimer > 0 ? Math.sin(unit.attackAnimTimer / 0.28 * Math.PI) * -0.95 : unit.castAnimTimer > 0 ? -0.55 : Math.sin(phase) * 0.1;
                    rig.weaponPivot.rotation.z = (unit.templateId === 'samurai' ? -0.45 : 0) + swing;
                }
                if (rig.wingLeft && rig.wingRight) {
                    const flap = Math.sin(this.clock * 14 + unit.homeX * 5) * 0.55;
                    rig.wingLeft.rotation.x = flap;
                    rig.wingRight.rotation.x = -flap;
                }
                if (rig.spinPart) {
                    rig.spinPart.rotation.x += dt * 4.5;
                }
            } else {
                rig.bodyPivot.position.y = 0.22;
                rig.bodyPivot.rotation.z = unit.team === 'enemy' ? -Math.PI * 0.48 : Math.PI * 0.48;
            }
            if (rig.shieldDome) {
                rig.shieldDome.visible = unit.alive && unit.shieldTimer > 0;
                if (rig.shieldDome.visible) {
                    rig.shieldDome.rotation.y += dt * 1.4;
                }
            }
            if (rig.groundRing) {
                rig.groundRing.visible = unit.alive && (unit.team === 'guest' || unit.atkBuffTimer > 0 || unit.isBoss);
                if (rig.groundRing.visible) {
                    const pulse = 1 + Math.sin(this.clock * 5) * 0.06;
                    rig.groundRing.scale.setScalar(pulse);
                }
            }
            const flashing = unit.hitFlashTimer > 0 && unit.alive;
            const casting = unit.castAnimTimer > 0 && unit.alive;
            for (const entry of rig.flashMats){
                if (flashing) {
                    entry.mat.emissive.setHex(0xffffff);
                    entry.mat.emissiveIntensity = 0.9;
                } else if (casting) {
                    entry.mat.emissive.setHex(0xfbbf24);
                    entry.mat.emissiveIntensity = 0.35;
                } else {
                    entry.mat.emissive.setHex(entry.baseEmissive);
                    entry.mat.emissiveIntensity = entry.baseEmissive === 0 ? 0 : 0.25;
                }
            }
        }
        for (const [uid, rig] of this.unitRigs.entries()){
            if (!activeUids.has(uid)) {
                this.scene.remove(rig.root);
                this.unitRigs.delete(uid);
            }
        }
    }
    syncProjectiles(snapshot) {
        if (!this.scene) return;
        const activeIds = new Set();
        for (const p of snapshot.projectiles){
            activeIds.add(p.id);
            let mesh = this.projectileMeshes.get(p.id);
            if (!mesh) {
                mesh = this.createProjectileMesh(p);
                this.scene.add(mesh);
                this.projectileMeshes.set(p.id, mesh);
            }
            const from = this.toWorld(p.fromX, p.fromZ);
            const to = this.toWorld(p.toX, p.toZ);
            const t = Math.max(0, Math.min(1, p.progress));
            if (p.kind === 'laser') {
                const start = new THREE.Vector3(from.x - 0.5, 1.85, from.z);
                const end = new THREE.Vector3(to.x, 1.0, to.z);
                const mid = start.clone().lerp(end, 0.5);
                const dist = start.distanceTo(end);
                mesh.position.copy(mid);
                mesh.lookAt(end);
                mesh.scale.set(1, 1, Math.max(0.1, dist * Math.min(1, t * 2.2)));
            } else {
                const curX = from.x + (to.x - from.x) * t;
                const curZ = from.z + (to.z - from.z) * t;
                const arc = p.kind === 'cannon' || p.kind === 'soup' ? Math.sin(t * Math.PI) * 1.95 : 0.25 * Math.sin(t * Math.PI);
                const curY = 1.05 + arc;
                mesh.position.set(curX, curY, curZ);
                if (p.kind === 'arrow') {
                    const angle = Math.atan2(to.z - from.z, to.x - from.x);
                    mesh.rotation.y = -angle;
                } else if (p.kind === 'slash') {
                    mesh.position.set(to.x, 1.05, to.z);
                    mesh.rotation.z = -1.2 + t * 2.4;
                    const s = 0.8 + t * 0.7;
                    mesh.scale.setScalar(s);
                } else {
                    mesh.rotation.x += 0.18;
                    mesh.rotation.y += 0.22;
                }
            }
        }
        for (const [id, mesh] of this.projectileMeshes.entries()){
            if (!activeIds.has(id)) {
                this.scene.remove(mesh);
                this.projectileMeshes.delete(id);
            }
        }
    }
    createProjectileMesh(p) {
        const col = new THREE.Color(p.color);
        const glowMat = new THREE.MeshStandardMaterial({
            color: '#ffffff',
            emissive: col,
            emissiveIntensity: 2.2,
            roughness: 0.1
        });
        if (p.kind === 'arrow') {
            const grp = new THREE.Group();
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), glowMat);
            shaft.rotation.z = Math.PI * 0.5;
            grp.add(shaft);
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 5), glowMat);
            tip.rotation.z = -Math.PI * 0.5;
            tip.position.x = 0.52;
            grp.add(tip);
            return grp;
        }
        if (p.kind === 'cannon') {
            const grp = new THREE.Group();
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({
                color: '#fb923c',
                emissive: '#ef4444',
                emissiveIntensity: 2.3,
                roughness: 0.2
            }));
            grp.add(ball);
            const halo = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), new THREE.MeshBasicMaterial({
                color: '#fde047',
                transparent: true,
                opacity: 0.35
            }));
            grp.add(halo);
            return grp;
        }
        if (p.kind === 'laser') {
            const grp = new THREE.Group();
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 10), new THREE.MeshStandardMaterial({
                color: '#fef08a',
                emissive: '#ef4444',
                emissiveIntensity: 3.0
            }));
            beam.rotation.x = Math.PI * 0.5;
            grp.add(beam);
            return grp;
        }
        if (p.kind === 'slash') {
            return new THREE.Mesh(this.sharedTorusArcGeo, new THREE.MeshStandardMaterial({
                color: '#ffffff',
                emissive: col,
                emissiveIntensity: 2.5,
                transparent: true,
                opacity: 0.9
            }));
        }
        return new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), glowMat);
    }
    ingestEvents(events) {
        for (const ev of events){
            const wp = this.toWorld(ev.x, ev.z);
            const isCrit = ev.kind === 'crit';
            const isSkill = ev.kind === 'skill' || ev.kind === 'shield' || ev.kind === 'buff' || ev.kind === 'boss_spawn';
            const isHeal = ev.kind === 'heal' || ev.kind === 'revive' || ev.kind === 'upgrade';
            if (isCrit || ev.kind === 'boss_spawn' || ev.kind === 'ko' && ev.isBoss) {
                this.shakeTime = 0.24;
                this.shakeIntensity = ev.kind === 'boss_spawn' ? 0.34 : 0.18;
            }
            this.floaters.push({
                worldX: wp.x + (Math.random() - 0.5) * 0.4,
                worldY: ev.isBoss ? 3.2 : isSkill ? 2.6 : 2.1,
                worldZ: wp.z,
                text: isCrit ? ev.text.replace('💥-', '') + '!' : ev.text,
                color: isCrit ? '#fb923c' : ev.color,
                age: 0,
                duration: isSkill ? 1.15 : 0.85,
                scale: isCrit ? 1.55 : isSkill ? 1.18 : 1.0,
                isCrit,
                isSkill
            });
            if (ev.kind === 'damage' || isCrit) {
                this.spawnImpactBurst(wp.x, 1.05, wp.z, isCrit ? '#fb923c' : ev.color, isCrit ? 12 : 6, isCrit);
            } else if (ev.kind === 'ko') {
                this.spawnImpactBurst(wp.x, 1.1, wp.z, ev.isBoss ? '#fef08a' : '#f87171', ev.isBoss ? 22 : 14, true);
            } else if (isHeal) {
                this.spawnHealPillar(wp.x, wp.z, ev.kind === 'revive' ? '#34d399' : '#fde047');
            } else if (ev.kind === 'skill' || ev.kind === 'shield' || ev.kind === 'buff') {
                this.spawnShockwaveRing(wp.x, 0.18, wp.z, ev.color, 2.3);
                this.spawnImpactBurst(wp.x, 1.25, wp.z, ev.color, 10, false);
            }
        }
        if (this.floaters.length > 44) {
            this.floaters.splice(0, this.floaters.length - 44);
        }
    }
    spawnImpactBurst(x, y, z, colorHex, count, big) {
        if (!this.scene) return;
        const color = new THREE.Color(colorHex);
        if (big) {
            this.spawnShockwaveRing(x, y * 0.45, z, colorHex, 1.9);
            const flashMat = new THREE.MeshBasicMaterial({
                color: '#fef08a',
                transparent: true,
                opacity: 0.72
            });
            const flash = new THREE.Mesh(this.sharedSphereGeo, flashMat);
            flash.position.set(x, y, z);
            this.scene.add(flash);
            this.vfxParticles.push({
                mesh: flash,
                vx: 0,
                vy: 0,
                vz: 0,
                age: 0,
                duration: 0.22,
                gravity: 0,
                startScale: 0.25,
                endScale: 1.05,
                kind: 'explosion'
            });
        }
        for(let i = 0; i < count; i++){
            const mat = new THREE.MeshBasicMaterial({
                color,
                transparent: true,
                opacity: 1
            });
            const mesh = new THREE.Mesh(this.sharedSphereGeo, mat);
            mesh.position.set(x, y, z);
            this.scene.add(mesh);
            const ang = Math.random() * Math.PI * 2;
            const spd = (big ? 3.2 : 2.1) + Math.random() * 2.5;
            this.vfxParticles.push({
                mesh,
                vx: Math.cos(ang) * spd,
                vy: 1.8 + Math.random() * 3.0,
                vz: Math.sin(ang) * spd,
                age: 0,
                duration: 0.32 + Math.random() * 0.2,
                gravity: 10.5,
                startScale: big ? 0.13 : 0.085,
                endScale: 0.01,
                kind: 'spark'
            });
        }
    }
    spawnShockwaveRing(x, y, z, colorHex, endScale) {
        if (!this.scene) return;
        const mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(colorHex),
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85
        });
        const ring = new THREE.Mesh(this.sharedRingGeo, mat);
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(x, y, z);
        this.scene.add(ring);
        this.vfxParticles.push({
            mesh: ring,
            vx: 0,
            vy: 0,
            vz: 0,
            age: 0,
            duration: 0.38,
            gravity: 0,
            startScale: 0.3,
            endScale,
            kind: 'ring'
        });
    }
    spawnHealPillar(x, z, colorHex) {
        if (!this.scene) return;
        const mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(colorHex),
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.45
        });
        const pillar = new THREE.Mesh(this.sharedPillarGeo, mat);
        pillar.position.set(x, 1.25, z);
        this.scene.add(pillar);
        this.vfxParticles.push({
            mesh: pillar,
            vx: 0,
            vy: 0.6,
            vz: 0,
            age: 0,
            duration: 0.48,
            gravity: 0,
            startScale: 0.75,
            endScale: 1.25,
            kind: 'pillar'
        });
        for(let i = 0; i < 6; i++){
            const spMat = new THREE.MeshBasicMaterial({
                color: '#fef08a',
                transparent: true,
                opacity: 1
            });
            const sp = new THREE.Mesh(this.sharedSphereGeo, spMat);
            sp.position.set(x + (Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 0.6, z + (Math.random() - 0.5) * 0.7);
            this.scene.add(sp);
            this.vfxParticles.push({
                mesh: sp,
                vx: 0,
                vy: 2.2 + Math.random() * 1.4,
                vz: 0,
                age: 0,
                duration: 0.55,
                gravity: 0,
                startScale: 0.09,
                endScale: 0.01,
                kind: 'spark'
            });
        }
    }
    spawnDustPuff(x, z) {
        if (!this.scene) return;
        const mat = new THREE.MeshBasicMaterial({
            color: '#94a3b8',
            transparent: true,
            opacity: 0.38
        });
        const puff = new THREE.Mesh(this.sharedSphereGeo, mat);
        puff.position.set(x, 0.14, z + (Math.random() - 0.5) * 0.25);
        this.scene.add(puff);
        this.vfxParticles.push({
            mesh: puff,
            vx: -1.6,
            vy: 0.55,
            vz: 0,
            age: 0,
            duration: 0.42,
            gravity: 0,
            startScale: 0.1,
            endScale: 0.26,
            kind: 'dust'
        });
    }
    updateVfxParticles(dt) {
        if (!this.scene) return;
        for(let i = this.vfxParticles.length - 1; i >= 0; i--){
            const p = this.vfxParticles[i];
            p.age += dt;
            const t = Math.min(1, p.age / p.duration);
            if (t >= 1) {
                this.scene.remove(p.mesh);
                p.mesh.material.dispose();
                this.vfxParticles.splice(i, 1);
                continue;
            }
            p.vy -= p.gravity * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
            p.mesh.position.z += p.vz * dt;
            const s = p.startScale + (p.endScale - p.startScale) * t;
            if (p.kind === 'pillar') {
                p.mesh.scale.set(s, 1, s);
            } else {
                p.mesh.scale.setScalar(s);
            }
            const mat = p.mesh.material;
            mat.opacity = (p.kind === 'dust' ? 0.38 : p.kind === 'pillar' ? 0.45 : 0.92) * (1 - t);
        }
    }
    updateFloaters(dt) {
        for(let i = this.floaters.length - 1; i >= 0; i--){
            this.floaters[i].age += dt;
            if (this.floaters[i].age >= this.floaters[i].duration) {
                this.floaters.splice(i, 1);
            }
        }
    }
    updateCameraMotion(snapshot, dt) {
        if (!this.camera) return;
        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - dt);
        }
        const marching = (snapshot.phase === 'WAVE_INTRO' || snapshot.phase === 'BATTLING') && !snapshot.effectivePaused;
        const bobAmp = snapshot.phase === 'WAVE_INTRO' ? 0.14 : 0.045;
        const camBobY = marching ? Math.sin(snapshot.marchOffset * 10) * bobAmp : 0;
        let sx = 0;
        let sy = 0;
        if (this.shakeTime > 0) {
            const mag = this.shakeIntensity * (this.shakeTime / 0.24);
            sx = (Math.random() - 0.5) * mag * 2;
            sy = (Math.random() - 0.5) * mag * 2;
        }
        this.camera.position.set(this.baseCamPos.x + sx, this.baseCamPos.y + camBobY + sy, this.baseCamPos.z);
        this.camera.lookAt(this.baseCamTarget.x, this.baseCamTarget.y + camBobY * 0.4, this.baseCamTarget.z);
    }
    projectToScreen(wx, wy, wz) {
        if (!this.camera) return {
            sx: 0,
            sy: 0
        };
        this.projVec.set(wx, wy, wz).project(this.camera);
        return {
            sx: (this.projVec.x * 0.5 + 0.5) * this.width,
            sy: (-this.projVec.y * 0.5 + 0.5) * this.height
        };
    }
    renderHudOverlay(snapshot) {
        const ctx = this.hudCtx;
        if (!ctx) return;
        ctx.clearRect(0, 0, this.width, this.height);
        const allUnits = [
            ...snapshot.heroes,
            ...snapshot.enemies
        ];
        if (snapshot.guestUnit) allUnits.push(snapshot.guestUnit);
        for (const unit of allUnits){
            const rig = this.unitRigs.get(unit.uid);
            if (!rig) continue;
            const pos = this.projectToScreen(rig.root.position.x, rig.headHeight + 0.22, rig.root.position.z);
            if (!unit.alive) {
                ctx.save();
                ctx.font = '900 11px "Noto Sans TC", sans-serif';
                ctx.textAlign = 'center';
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'rgba(10, 8, 22, 0.9)';
                ctx.strokeText('倒地', pos.sx, pos.sy + 14);
                ctx.fillStyle = '#fca5a5';
                ctx.fillText('倒地', pos.sx, pos.sy + 14);
                ctx.restore();
                continue;
            }
            const barW = unit.isBoss ? 72 : 46;
            const bx = pos.sx - barW * 0.5;
            const by = pos.sy;
            if (unit.team === 'guest') {
                ctx.save();
                ctx.font = '900 10.5px "Noto Sans TC", sans-serif';
                ctx.textAlign = 'center';
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'rgba(10, 8, 22, 0.92)';
                ctx.strokeText(`${unit.icon} ${unit.shortName}`, pos.sx, by - 4);
                ctx.fillStyle = '#fef08a';
                ctx.fillText(`${unit.icon} ${unit.shortName}`, pos.sx, by - 4);
                this.drawPillBar(ctx, bx, by + 1, barW, 5.5, unit.mp / unit.maxMp, '#fbbf24', '#fef08a');
                ctx.restore();
                continue;
            }
            const hpRatio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
            const hpCol1 = unit.team === 'enemy' ? '#ef4444' : hpRatio <= 0.3 ? '#ef4444' : '#22c55e';
            const hpCol2 = unit.team === 'enemy' ? '#f87171' : hpRatio <= 0.3 ? '#fca5a5' : '#4ade80';
            this.drawPillBar(ctx, bx, by, barW, 6.5, hpRatio, hpCol1, hpCol2);
            if (unit.team === 'hero' || unit.isBoss) {
                const mpRatio = Math.max(0, Math.min(1, unit.mp / unit.maxMp));
                this.drawPillBar(ctx, bx, by + 8, barW, 4.5, mpRatio, '#0284c7', '#38bdf8');
            }
        }
        for (const f of this.floaters){
            const t = Math.min(1, f.age / f.duration);
            const sp = this.projectToScreen(f.worldX, f.worldY + Math.pow(t, 0.6) * 1.45, f.worldZ);
            const alpha = t < 0.68 ? 1 : (1 - t) / 0.32;
            const pop = t < 0.16 ? 0.8 + t / 0.16 * 0.35 : 1.15 - Math.min(0.15, (t - 0.16) * 0.4);
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            const px = Math.round((f.isCrit ? 19 : f.isSkill ? 14 : 13.5) * f.scale * pop);
            ctx.font = `900 ${px}px "Noto Sans TC", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = f.isCrit ? 4.5 : 3.4;
            ctx.strokeStyle = 'rgba(12, 8, 24, 0.94)';
            ctx.strokeText(f.text, sp.sx, sp.sy);
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, sp.sx, sp.sy);
            ctx.restore();
        }
        const boss = snapshot.enemies.find((e)=>e.isBoss && e.alive);
        if (boss) {
            const pad = 14;
            const barW = this.width - pad * 2;
            const y = 10;
            ctx.save();
            ctx.fillStyle = 'rgba(15, 10, 28, 0.84)';
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(pad, y, barW, 34, 10);
            ctx.fill();
            ctx.stroke();
            ctx.font = '900 11px "Noto Sans TC", sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'left';
            ctx.fillText(`🤖 BOSS ${boss.name}`, pad + 10, y + 14);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#fecaca';
            ctx.fillText(`${boss.hp} / ${boss.maxHp}`, pad + barW - 10, y + 14);
            this.drawPillBar(ctx, pad + 10, y + 20, barW - 20, 8, boss.hp / boss.maxHp, '#b91c1c', '#f87171');
            ctx.restore();
        }
        if (snapshot.waveBannerTimer > 0 && snapshot.phase !== 'GUEST_WHEEL') {
            const alpha = Math.min(1, snapshot.waveBannerTimer / 0.4);
            ctx.save();
            ctx.globalAlpha = alpha;
            const label = snapshot.isBossWave ? `⚠️ 第 ${snapshot.stage} 關 · 機械貓王 BOSS 戰！` : `⚔️ 第 ${snapshot.stage} 關 · 波次 ${snapshot.wave} / ${snapshot.totalWaves}`;
            const ribbonW = Math.min(this.width - 36, 280);
            const rx = (this.width - ribbonW) * 0.5;
            const ry = 54;
            ctx.fillStyle = snapshot.isBossWave ? 'rgba(153, 27, 27, 0.9)' : 'rgba(20, 16, 40, 0.88)';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(rx, ry, ribbonW, 34, 17);
            ctx.fill();
            ctx.stroke();
            ctx.font = '900 13px "Noto Sans TC", sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, this.width * 0.5, ry + 17);
            ctx.restore();
        }
    }
    drawPillBar(ctx, x, y, w, h, ratio, c1, c2) {
        const r = h * 0.5;
        const clamped = Math.max(0, Math.min(1, ratio));
        ctx.fillStyle = 'rgba(10, 8, 22, 0.78)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fill();
        if (clamped > 0.01) {
            const grad = ctx.createLinearGradient(x, y, x + w, y);
            grad.addColorStop(0, c1);
            grad.addColorStop(1, c2);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(x + 1, y + 1, Math.max(h - 2, (w - 2) * clamped), h - 2, r);
            ctx.fill();
        }
    }
}
