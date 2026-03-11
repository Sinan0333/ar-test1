import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function ARScene({ imageUrl }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let camera, scene, renderer;
    let controller;
    let reticle;
    let hitTestSource = null;
    let hitTestSourceRequested = false;
    const placedImages = [];

    const init = async () => {
      scene = new THREE.Scene();

      camera = new THREE.PerspectiveCamera(
        70,
        window.innerWidth / window.innerHeight,
        0.01,
        20,
      );

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
      });

      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.xr.enabled = true;

      containerRef.current.appendChild(renderer.domElement);

      // Light
      const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);
      scene.add(light);

      // Reticle
      const ringGeo = new THREE.RingGeometry(0.08, 0.1, 32).rotateX(
        -Math.PI / 2,
      );
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
      reticle = new THREE.Mesh(ringGeo, ringMat);
      reticle.matrixAutoUpdate = false;
      reticle.visible = false;
      scene.add(reticle);

      // Controller
      controller = renderer.xr.getController(0);
      controller.addEventListener("select", onSelect);
      scene.add(controller);

      // Start AR session
      if (!navigator.xr) {
        alert("WebXR not supported on this device/browser.");
        return;
      }

      const supported = await navigator.xr.isSessionSupported("immersive-ar");
      if (!supported) {
        alert("Immersive AR is not supported on this device/browser.");
        return;
      }

      const session = await navigator.xr.requestSession("immersive-ar", {
        requiredFeatures: ["hit-test"],
        optionalFeatures: ["dom-overlay", "local-floor"],
        domOverlay: { root: document.body },
      });

      renderer.xr.setReferenceSpaceType("local");
      await renderer.xr.setSession(session);

      renderer.setAnimationLoop(render);

      window.addEventListener("resize", onWindowResize);
    };

    const onSelect = () => {
      if (!reticle.visible) return;

      const textureLoader = new THREE.TextureLoader();
      const texture = textureLoader.load(imageUrl);

      const aspect = 1; // you can improve this by reading actual image dimensions
      const width = 0.4;
      const height = width / aspect;

      const geometry = new THREE.PlaneGeometry(width, height);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
      });

      const plane = new THREE.Mesh(geometry, material);

      // Place at reticle position
      plane.position.setFromMatrixPosition(reticle.matrix);

      // Match reticle orientation
      const tempMatrix = new THREE.Matrix4();
      tempMatrix.copy(reticle.matrix);
      plane.quaternion.setFromRotationMatrix(tempMatrix);

      scene.add(plane);
      placedImages.push(plane);
    };

    const render = (timestamp, frame) => {
      if (frame) {
        const referenceSpace = renderer.xr.getReferenceSpace();
        const session = renderer.xr.getSession();

        if (!hitTestSourceRequested) {
          session.requestReferenceSpace("viewer").then((viewerSpace) => {
            session
              .requestHitTestSource({ space: viewerSpace })
              .then((source) => {
                hitTestSource = source;
              });
          });

          session.addEventListener("end", () => {
            hitTestSourceRequested = false;
            hitTestSource = null;
          });

          hitTestSourceRequested = true;
        }

        if (hitTestSource) {
          const hitTestResults = frame.getHitTestResults(hitTestSource);

          if (hitTestResults.length) {
            const hit = hitTestResults[0];
            const pose = hit.getPose(referenceSpace);

            reticle.visible = true;
            reticle.matrix.fromArray(pose.transform.matrix);
          } else {
            reticle.visible = false;
          }
        }
      }

      renderer.render(scene, camera);
    };

    const onWindowResize = () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    init();

    return () => {
      window.removeEventListener("resize", onWindowResize);

      if (renderer) {
        renderer.setAnimationLoop(null);
        renderer.dispose();
      }

      if (containerRef.current && renderer?.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, [imageUrl]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}
