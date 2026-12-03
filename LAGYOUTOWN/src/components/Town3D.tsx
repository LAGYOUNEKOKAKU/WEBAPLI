
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

const TIPS = [
  "宝箱はフタが赤くて旗が立ってるよ。",
  "ネコは時々、無意味にターンするよ",
  "コントローラーの左右が左右とは限らないぜ？",
  "建造物を無視して動けるのは今のうちだよ。"
];

function TipsTicker({ catGone }: { catGone: boolean }) {
  const [tipsIndex, setTipsIndex] = useState(0);
  const [top, setTop] = useState(70);
  const [x, setX] = useState(450);

  useEffect(() => {
    if (catGone) return;

    let frameId = 0;
    let position = 450;

    const animate = () => {
      position -= 1.5;
      setX(position);

      if (position < -500) {
        setTipsIndex((prev) => (prev + 1) % TIPS.length);
        setTop(10 + Math.random() * 75);
        position = 450;
      }

      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frameId);
  }, [catGone, tipsIndex]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 100,
      }}
    >
      {catGone ? (
        <div
          style={{
            position: "absolute",
            bottom: "20%",
            width: "100%",
            textAlign: "center",
            color: "white",
            fontSize: "16px",
            fontWeight: "bold",
            textShadow: "2px 2px 5px black",
          }}
        >
          猫がいなくなったので画面をとじるか再読み込みしてください
        </div>
      ) : (
        <div
          style={{
            position: "absolute",
            left: `${x}px`,
            top: `${top}%`,
            whiteSpace: "nowrap",
            color: "white",
            fontSize: "18px",
            fontWeight: "bold",
            textShadow: "2px 2px 4px black",
          }}
        >
          {TIPS[tipsIndex]}
        </div>
      )}
    </div>
  );
}

export function Town3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const movementPadRef = useRef<HTMLDivElement>(null);
  const movementPointerIdRef = useRef<number | null>(null);
  const movementVectorRef = useRef(new THREE.Vector2());
  const [padStick, setPadStick] = useState({ x: 0, y: 0 });
  const [catGone, setCatGone] = useState(false);    //LAGYOU_ADD
  const updateMovementPad = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const maxRadius = rect.width * 0.34;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > maxRadius ? maxRadius / length : 1;
    const knobX = dx * scale;
    const knobY = dy * scale;
    movementVectorRef.current.set(knobX / maxRadius, -knobY / maxRadius);
    setPadStick({ x: knobX, y: knobY });
  };

  const releaseMovementPad = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (movementPointerIdRef.current !== event.pointerId) return;
    movementPointerIdRef.current = null;
    movementVectorRef.current.set(0, 0);
    setPadStick({ x: 0, y: 0 });
  };

  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let townReady = false;
    let catReady = false;
    let cameraFlight: { startedAt: number; fromPosition: THREE.Vector3; fromTarget: THREE.Vector3 } | null = null;
    let cameraFlightComplete = false;
    let followAnchor: THREE.Object3D | null = null;
    let followMotionRoot: THREE.Object3D | null = null;
    let lastFollowPosition: THREE.Vector3 | null = null;
    let followOffsetLocal = new THREE.Vector3();
    let frontOffsetLocal = new THREE.Vector3();
    let followLocalHeight = 6;
    let townBounds: THREE.Box3 | null = null;
    let catRoot: THREE.Object3D | null = null;
    let treasureChest: THREE.Group | null = null;
    let catMixer: THREE.AnimationMixer | null = null;
    const catActions = new Map<string, THREE.AnimationAction>();
    const movementKeys = new Set<string>();
    let currentCatAction: THREE.AnimationAction | null = null;
    let gameState: "playing" | "turning" | "facing" | "discovering" | "flying" | "gone" = "playing";
    let walkedDistance = 0;
    let faceElapsed = 0;
    let flyElapsed = 0;
    let previousFrameTime: number | null = null;
    let flyDirection = new THREE.Vector3(1, 0, 1).normalize();
    const catMoveSpeed = 5;
    const catStepDistance = 3.2;
    const turnEverySteps = 10;

    // シーン
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202a35);

    // カメラ
    const camera = new THREE.PerspectiveCamera(
      75,
      mount.clientWidth / mount.clientHeight,
      0.1,
      1000
    );

    camera.position.set(4, 40, 50);
    camera.lookAt(0, 0, 0);

    // レンダラー
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(
      mount.clientWidth,
      mount.clientHeight
    );

    mount.appendChild(renderer.domElement);

    // マウス操作
    const controls = new OrbitControls(
      camera,
      renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.15;
    controls.target.set(0, 0, 0);
    controls.update();

    const startCameraFlightIfReady = () => {
      if (!townReady || !catReady || cameraFlight) return;
      cameraFlight = {
        startedAt: performance.now(),
        fromPosition: camera.position.clone(),
        fromTarget: controls.target.clone(),
      };
      cameraFlightComplete = false;
      controls.enabled = false;
    };

    const getFollowCameraPose = () => {
      if (!followAnchor || !followMotionRoot) return null;
      followAnchor.updateWorldMatrix(true, false);
      followMotionRoot.updateWorldMatrix(true, false);
      const target = followAnchor.getWorldPosition(new THREE.Vector3());
      const rotation = followMotionRoot.getWorldQuaternion(new THREE.Quaternion());
      const scale = followMotionRoot.getWorldScale(new THREE.Vector3());
      const toWorldOffset = (localOffset: THREE.Vector3) =>
        localOffset.clone().multiply(scale).applyQuaternion(rotation);
      const frontTarget = target.clone().add(
        toWorldOffset(new THREE.Vector3(0, followLocalHeight * 0.14, 0))
      );
      const frontPosition = target.clone().add(toWorldOffset(frontOffsetLocal));
      const position = target.clone().add(toWorldOffset(followOffsetLocal));
      const orbitPosition = (progress: number) => {
        const angle = Math.PI * progress;
        const radius = THREE.MathUtils.lerp(
          frontOffsetLocal.z,
          Math.abs(followOffsetLocal.z),
          progress
        );
        const height = THREE.MathUtils.lerp(
          frontOffsetLocal.y,
          followOffsetLocal.y,
          progress
        );
        const localOffset = new THREE.Vector3(
          Math.sin(angle) * radius,
          height,
          Math.cos(angle) * radius
        );
        return target.clone().add(toWorldOffset(localOffset));
      };
      return { target, frontTarget, frontPosition, position, orbitPosition };
    };

    const playCatAction = (name: string, loop = true) => {
      const nextAction = catActions.get(name);
      if (!nextAction) {
        console.warn(`Missing cat animation: ${name}`);
        return null;
      }
      if (currentCatAction === nextAction && nextAction.isRunning() && loop) {
        return nextAction;
      }

      currentCatAction?.fadeOut(0.2);
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      nextAction.clampWhenFinished = !loop;
      nextAction.fadeIn(0.2).play();
      currentCatAction = nextAction;
      return nextAction;
    };

    const tintCatRed = () => {
      catRoot?.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) {
          if ("color" in material) {
            (material as THREE.MeshStandardMaterial).color.set(0xe51f2a);
          }
          if ("emissive" in material) {
            (material as THREE.MeshStandardMaterial).emissive.set(0x4a0508);
          }
        }
      });
      catRoot?.scale.multiplyScalar(2);       //LAGYOU_ADD
    };

    const createTreasureChest = () => {
      const chest = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a4b22, roughness: 0.78 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.65, roughness: 0.3 });
      const red = new THREE.MeshStandardMaterial({ color: 0xc92724, roughness: 0.55, side: THREE.DoubleSide });
      const lockMaterial = new THREE.MeshStandardMaterial({ color: 0x553b0b, metalness: 0.35, roughness: 0.4 });
      const addBox = (
        size: [number, number, number],
        position: [number, number, number],
        material: THREE.Material
      ) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
        mesh.position.set(...position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        chest.add(mesh);
      };

      // 大きく単純な形にして、テスト中に見つけやすくします。
      addBox([3.2, 1.8, 2.1], [0, 0.9, 0], wood);
      addBox([3.35, 0.72, 2.25], [0, 2.15, 0], red);
      for (const x of [-1.48, 1.48]) {
        addBox([0.18, 1.86, 2.22], [x, 0.92, 0], gold);
      }
      addBox([0.2, 2.65, 2.24], [0, 1.35, 0], gold);
      addBox([0.62, 0.58, 0.16], [0, 1.75, -1.14], gold);
      addBox([0.22, 0.32, 0.1], [0, 1.72, -1.25], lockMaterial);
      addBox([0.14, 3.6, 0.14], [1.9, 3.9, 0], gold);
      addBox([1.8, 1.0, 0.12], [2.75, 4.9, 0], red);
      // 宝箱全体のテスト用サイズ。addBoxの各寸法を個別に変えずに拡大できます。
      chest.scale.setScalar(3.0);
      return chest;
    };

    const spawnTreasureChest = (town: THREE.Object3D, bounds: THREE.Box3) => {
      const size = bounds.getSize(new THREE.Vector3());
      const marginX = Math.min(5, size.x * 0.08);
      const marginZ = Math.min(5, size.z * 0.08);
      const raycaster = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      const catStart = new THREE.Vector3(0, 0, 0);
      const spawnRadius = Math.max(18, Math.min(100, size.x * 0.2, size.z * 0.2));   //LAGYOU_PARAM
      // const spawnRadius = Math.max(18, Math.min(36, size.x * 0.2, size.z * 0.2));
      // console.log("Town size:", size.x, size.z);
      // console.log("Spawn radius:", spawnRadius);
      // Town3D.tsx:240 Town size: 15999.9697265625 15999.9697265625
      // Town3D.tsx:241 Spawn radius: 36
        const minX = bounds.min.x + marginX;
      const maxX = bounds.max.x - marginX;
      const minZ = bounds.min.z + marginZ;
      const maxZ = bounds.max.z - marginZ;
      let best = new THREE.Vector3(
        THREE.MathUtils.clamp(catStart.x + spawnRadius, minX, maxX),
        bounds.min.y,
        THREE.MathUtils.clamp(catStart.z, minZ, maxZ)
      );

      // 原点から遠い場所を選ばず、初期位置の近くでランダムに探します。
      for (let attempt = 0; attempt < 24; attempt += 1) {
        const angle = Math.random() * Math.PI * 2;
        // const angle = Math.random() * Math.PI * 2;
        const distance = THREE.MathUtils.randFloat(Math.min(16, spawnRadius), spawnRadius);
        // const distance = THREE.MathUtils.randFloat(Math.min(16, spawnRadius), spawnRadius);
        const x = THREE.MathUtils.clamp(catStart.x + Math.cos(angle) * distance, minX, maxX);
        const z = THREE.MathUtils.clamp(catStart.z + Math.sin(angle) * distance, minZ, maxZ);
        raycaster.set(new THREE.Vector3(x, bounds.max.y + Math.max(size.y, 20), z), down);
        const hits = raycaster.intersectObject(town, true);
        const groundHit = hits
          .filter((hit) => {
            if (!hit.face) return false;
            const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            return normal.y > 0.75;
          })
          [0]; // 上から最初に当たる地表面に置き、地面下への埋まりを防ぎます。
        if (groundHit) {
          best.set(x, groundHit.point.y + 0.1, z);
          break;
        }
      }

      treasureChest = createTreasureChest();
      treasureChest.position.copy(best);
      treasureChest.name = "TreasureChest";
      scene.add(treasureChest);
      console.log("Treasure chest placed at", best);
    };

    const startCatFlight = () => {
      if (!catRoot) return;
      gameState = "flying";
      flyElapsed = 0;
        if (followMotionRoot) {
        followMotionRoot.getWorldDirection(flyDirection);
      } else {
        catRoot.getWorldDirection(flyDirection);
      }

      flyDirection.y = 0;
      flyDirection.normalize();   //LAGYOU_PARAM
      // flyDirection.set(Math.sin(catRoot.rotation.y), 0, Math.cos(catRoot.rotation.y));
      playCatAction("FLY", false);   
      // playCatAction("FLY", false);
    };

    const onCatAnimationFinished = (event: THREE.AnimationMixerEventMap["finished"]) => {
      if (gameState === "discovering" && event.action === catActions.get("DISCOVER")) {
        startCatFlight();
      } else if (gameState === "turning" && event.action === catActions.get("TURN")) {
        gameState = "playing";
        playCatAction(movementKeys.size > 0 ? "WALK" : "IDOL");
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        movementKeys.add(key);
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => movementKeys.delete(event.key.toLowerCase());
    const clearMovementKeys = () => movementKeys.clear();
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearMovementKeys);
    // ライト
    const light = new THREE.DirectionalLight(
      0xffffff,
      3
    );

    light.position.set(5, 10, 5);
    scene.add(light);

    scene.add(
      new THREE.AmbientLight(0xffffff, 1)
    );

    // 画面サイズ変更への対応
    const resizeObserver = new ResizeObserver(() => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    });

    resizeObserver.observe(mount);

    // GLB読み込み
    const loader = new GLTFLoader();

    loader.load(
      "/models/TOWN.glb",
      (gltf) => {
        if (disposed) return;

        const town = gltf.scene;
        scene.add(town);
        town.updateWorldMatrix(true, true);

        // 街の境界から俯瞰位置を決め、全体が画面に入るようにします。
        const bounds = new THREE.Box3().setFromObject(town);
        if (!bounds.isEmpty()) {
          townBounds = bounds.clone();
          const center = bounds.getCenter(new THREE.Vector3());
          const radius = Math.max(bounds.getSize(new THREE.Vector3()).length() * 0.5, 10);
          const verticalFov = THREE.MathUtils.degToRad(camera.fov);
          const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
          const fitDistance = (radius / Math.sin(Math.min(verticalFov, horizontalFov) / 2)) * 0.05; //LAGYOU_PARAM
          const overviewDirection = new THREE.Vector3(0.48, 0.78, 1).normalize();
          controls.target.copy(center);
          camera.position.copy(center).addScaledVector(overviewDirection, fitDistance);
          controls.update();
          spawnTreasureChest(town, bounds);
        }

        townReady = true;
        startCameraFlightIfReady();
        console.log("Town loaded!");
        setProgress(100);
        if (catReady) setLoading(false);
      },
      (event) => {
        if (event.total > 0) {
          setProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
      (error) => {
        if (disposed) return;
        console.error("Town GLB loading error:", error);
        setLoadError(true);
      }
    );

    // 猫モデルの読み込み
    loader.load(
      "/models/Nyan2_Animations.glb",
      (gltf) => {
        if (disposed) return;

        const cat = gltf.scene;
        catRoot = cat;
        cat.position.set(0, 8, 0);
        cat.scale.setScalar(2);
        scene.add(cat);
        cat.updateWorldMatrix(true, true);

        catMixer = new THREE.AnimationMixer(cat);
        for (const clip of gltf.animations) {
          catActions.set(clip.name, catMixer.clipAction(clip));
        }
        catMixer.addEventListener("finished", onCatAnimationFinished);
        playCatAction("IDOL");

        // リグがあればリグを追跡対象にします。なければGLBルートを追跡します。
        // Follow the GLB root so IDOL's rig bob does not move the camera vertically.
        const motionRoot = cat;
        const catBounds = new THREE.Box3().setFromObject(cat);
        const worldHeight = catBounds.isEmpty() ? 12 : catBounds.getSize(new THREE.Vector3()).y;
        const rootScale = motionRoot.getWorldScale(new THREE.Vector3());
        const localHeight = worldHeight / Math.max(rootScale.y, 0.001);
        followLocalHeight = localHeight;
        const localCenter = catBounds.isEmpty()
          ? new THREE.Vector3(0, localHeight * 0.5, 0)
          : motionRoot.worldToLocal(catBounds.getCenter(new THREE.Vector3()));

        const anchor = new THREE.Object3D();
        anchor.position.copy(localCenter);
        anchor.position.y += localHeight * 0.08;
        motionRoot.add(anchor);
        followAnchor = anchor;
        followMotionRoot = motionRoot;

        // 猫のローカル前方を +Z と想定し、後方かつ少し高い位置に置きます。
        followOffsetLocal.set(0, localHeight * 1.05, -localHeight * 1.45);
        frontOffsetLocal.set(0, localHeight * 0.32, localHeight * 1.25);

        catReady = true;
        startCameraFlightIfReady();
        if (townReady) {
          setProgress(100);
          setLoading(false);
        }
        console.log("Nyan2 loaded!", gltf.animations);
      },
      undefined,
      (error) => {
        if (disposed) return;
        console.error("Cat loading error:", error);
      }
    );

    // 俯瞰から猫の正面を見せてから後方へ回り、最後は猫の移動を追従します。
    const approachDuration = 1000; //LAGYOU_PARAM (3200)
    const frontHoldDuration = 500; //LAGYOU_PARAM (1800)
    const orbitDuration = 500; //LAGYOU_PARAM (4800)
    const flightDuration = approachDuration + frontHoldDuration + orbitDuration;
    const smoothStep = (value: number) => value * value * (3 - 2 * value);

    renderer.setAnimationLoop((time) => {
      const delta = previousFrameTime === null
        ? 0
        : Math.min(Math.max((time - previousFrameTime) / 1000, 0), 0.05);
      previousFrameTime = time;
      catMixer?.update(delta);

      if (gameState === "facing" && catRoot) {
        const cameraPosition = camera.getWorldPosition(new THREE.Vector3());
        const desiredYaw = Math.atan2(
          cameraPosition.x - catRoot.position.x,
          cameraPosition.z - catRoot.position.z
        );
        const yawDifference = Math.atan2(
          Math.sin(desiredYaw - catRoot.rotation.y),
          Math.cos(desiredYaw - catRoot.rotation.y)
        );
        const turnRate = Math.PI * 1.8;
        catRoot.rotation.y += THREE.MathUtils.clamp(
          yawDifference,
          -turnRate * delta,
          turnRate * delta
        );
        faceElapsed += delta;
        if (Math.abs(yawDifference) < 0.06 || faceElapsed >= 1.2) {
          catRoot.rotation.y = desiredYaw;
          gameState = "discovering";
          tintCatRed();
          playCatAction("DISCOVER", false);
        }
      } else if (gameState === "playing" && catRoot) {
        const direction = new THREE.Vector3(
          Number(movementKeys.has("d") || movementKeys.has("arrowright")) -
            Number(movementKeys.has("a") || movementKeys.has("arrowleft")) +
            movementVectorRef.current.x,
          0,
          Number(movementKeys.has("w") || movementKeys.has("arrowup")) -
            Number(movementKeys.has("s") || movementKeys.has("arrowdown")) +
            movementVectorRef.current.y
        );

        if (direction.lengthSq() > 0) {
          direction.normalize();
          const beforeMove = catRoot.position.clone();
          catRoot.position.addScaledVector(direction, catMoveSpeed * delta);
          catRoot.rotation.y = Math.atan2(direction.x, direction.z);

          if (townBounds) {
            const townSize = townBounds.getSize(new THREE.Vector3());
            const marginX = Math.min(2, townSize.x * 0.04);
            const marginZ = Math.min(2, townSize.z * 0.04);
            catRoot.position.x = THREE.MathUtils.clamp(
              catRoot.position.x,
              townBounds.min.x + marginX,
              townBounds.max.x - marginX
            );
            catRoot.position.z = THREE.MathUtils.clamp(
              catRoot.position.z,
              townBounds.min.z + marginZ,
              townBounds.max.z - marginZ
            );
          }

          walkedDistance += catRoot.position.distanceTo(beforeMove);
          if (walkedDistance >= catStepDistance) {
            walkedDistance -= catStepDistance;
            const stepsTaken = Math.round((catRoot.userData.stepsTaken ?? 0) + 1);
            catRoot.userData.stepsTaken = stepsTaken;
            if (stepsTaken % turnEverySteps === 0) {
              gameState = "turning";
              playCatAction("TURN", false);
            }
          }

          if (gameState === "playing" && currentCatAction?.getClip().name !== "WALK") {
            playCatAction("WALK");
          }
        } else if (currentCatAction?.getClip().name !== "IDOL") {
          playCatAction("IDOL");
        }

        if (gameState === "playing" && treasureChest) {
          const distance = Math.hypot(
            catRoot.position.x - treasureChest.position.x,
            catRoot.position.z - treasureChest.position.z
          );
          if (distance < 7.5) {
            gameState = "facing";
            faceElapsed = 0;
            movementKeys.clear();
            playCatAction("TURN", false);
          }
        }
      } else if (gameState === "flying" && catRoot) {
        flyElapsed += delta;
        catRoot.position.addScaledVector(flyDirection, delta * 7);
        catRoot.position.y += delta * 6;
        if (flyElapsed >= 3.5) {
          catRoot.visible = false;
          gameState = "gone";
          cameraFlightComplete = false;
          setCatGone(true);       //LAGYOU_ADD
        }
      }

      if (cameraFlight) {
        const pose = getFollowCameraPose();
        if (pose) {
          const elapsed = Math.max(0, time - cameraFlight.startedAt);

          if (elapsed < approachDuration) {
            const progress = smoothStep(elapsed / approachDuration);
            camera.position.lerpVectors(
              cameraFlight.fromPosition,
              pose.frontPosition,
              progress
            );
            controls.target.lerpVectors(
              cameraFlight.fromTarget,
              pose.frontTarget,
              progress
            );
          } else if (elapsed < approachDuration + frontHoldDuration) {
            // 猫の顔が見える正面で少し止めます。
            camera.position.copy(pose.frontPosition);
            controls.target.copy(pose.frontTarget);
          } else {
            const orbitProgress = smoothStep(
              THREE.MathUtils.clamp(
                (elapsed - approachDuration - frontHoldDuration) / orbitDuration,
                0,
                1
              )
            );
            camera.position.copy(pose.orbitPosition(orbitProgress));
            controls.target.lerpVectors(
              pose.frontTarget,
              pose.target,
              orbitProgress
            );
          }

          if (elapsed >= flightDuration) {
            camera.position.copy(pose.position);
            controls.target.copy(pose.target);
            lastFollowPosition = pose.target.clone();
            cameraFlight = null;
            cameraFlightComplete = true;
            controls.enabled = true;
          }
        }
      } else if (cameraFlightComplete &&
        followAnchor &&
        gameState !== "discovering" &&
        gameState !== "flying") {
      // } else if (cameraFlightComplete && followAnchor) {     //LAGYOU_EDIT
        const currentPosition = followAnchor.getWorldPosition(new THREE.Vector3());
        if (lastFollowPosition) {
          const movement = currentPosition.sub(lastFollowPosition);
          camera.position.add(movement);
          controls.target.add(movement);
          lastFollowPosition.add(movement);
        } else {
          lastFollowPosition = currentPosition;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    });

    // 後片付け
    return () => {
      disposed = true;

      resizeObserver.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      renderer.dispose();
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", clearMovementKeys);
      catMixer?.removeEventListener("finished", onCatAnimationFinished);

      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 表示
  return (
    <div
      style={{
        position: "relative",
        width: "min(90vw, 450px)",
        aspectRatio: "3 / 4",
        margin: "24px auto",
        overflow: "hidden",
        borderRadius: "12px",
        background: "#243747",
      }}
    >
      {/* 3Dワールド */}
      <div
        ref={mountRef}
        style={{
          width: "100%",
          height: "100%",
        }}
      />
      {!loading && !loadError && (
        <TipsTicker catGone={catGone} />
      )}   //LAGYOU_ADD
      {!loading && !loadError && (
        <div
          ref={movementPadRef}
          role="application"
          aria-label="猫の移動パッド"
          onPointerDown={(event) => {
            event.preventDefault();
            movementPointerIdRef.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            updateMovementPad(event);
          }}
          onPointerMove={(event) => {
            if (movementPointerIdRef.current === event.pointerId) {
              event.preventDefault();
              updateMovementPad(event);
            }
          }}
          onPointerUp={releaseMovementPad}
          onPointerCancel={releaseMovementPad}
          onLostPointerCapture={releaseMovementPad}
          style={{
            position: "absolute",
            left: "16px",
            bottom: "16px",
            width: "132px",
            height: "132px",
            borderRadius: "50%",
            border: "1px solid rgba(255,255,255,0.5)",
            background: "rgba(18, 28, 38, 0.42)",
            boxShadow: "inset 0 0 18px rgba(255,255,255,0.12)",
            touchAction: "none",
            userSelect: "none",
            zIndex: 3,
            cursor: "grab",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: `calc(50% + ${padStick.x}px)`,
              top: `calc(50% + ${padStick.y}px)`,
              width: "54px",
              height: "54px",
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.8)",
              background: "rgba(225, 235, 245, 0.62)",
              boxShadow: "0 2px 8px rgba(0,0,0,0.28)",
              transform: "translate(-50%, -50%)",
              pointerEvents: "none",
            }}
          />
        </div>
      )}

      {!loading && !loadError && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: "12px",
            transform: "translateX(-50%)",
            padding: "8px 12px",
            borderRadius: "8px",
            background: "rgba(12, 20, 28, 0.75)",
            color: "#ffffff",
            fontSize: "12px",
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          WASD / 矢印キーで移動も可能 · 宝箱を探しにGO
        </div>
      )}

      {/* ローディング画面 */}
      {loading && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "18px",
            background: "#243747",
            color: "#ffffff",
            zIndex: 10,
          }}
        >
          <img
            src="/images/ThinkingCat.png"
            alt="Loading cat"
            style={{
              width: "80%",
              maxWidth: "360px",
              objectFit: "contain",
            }}
          />

          <div
            style={{
              fontSize: "28px",
              fontWeight: "bold",
              letterSpacing: "5px",
            }}
          >
            LAGYOU TOWN
          </div>

          <div style={{ fontSize: "13px" }}>
            {loadError
              ? "街を読み込めませんでした"
              : "ラ行タウンを準備しています..."}
          </div>

          {!loadError && (
            <>
              <div
                style={{
                  width: "70%",
                  height: "5px",
                  background: "#526575",
                  borderRadius: "10px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${progress}%`,
                    height: "100%",
                    background: "#e8d8a6",
                    transition: "width 0.2s",
                  }}
                />
              </div>

              <div style={{ fontSize: "12px" }}>
                Loading... {progress}%
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}




