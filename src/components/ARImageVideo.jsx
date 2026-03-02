import React, { useState, useRef, useEffect } from "react";
import * as THREE from "three";
import { ARButton } from "three/examples/jsm/webxr/ARButton";

export default function ARImageVideo() {
  const containerRef = useRef(null);
  const [mediaType, setMediaType] = useState("image"); // 'image' or 'video'

  // Refs to hold our ThreeJS objects so we can update them without recreating the whole scene
  const planeRef = useRef(null);
  const videoElementRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Scene setup
    const scene = new THREE.Scene();

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.01,
      20,
    );

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.xr.enabled = true; // Enable WebXR
    containerRef.current.appendChild(renderer.domElement);

    // 4. WebXR ARButton
    const arButton = ARButton.createButton(renderer, {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["dom-overlay"],
      domOverlay: { root: document.body },
    });
    document.body.appendChild(arButton);

    // 5. Light so plane is visible
    const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);
    light.position.set(0.5, 1, 0.25);
    scene.add(light);

    // 6. Plane geometry (1.5 x 1 meters)
    const geometry = new THREE.PlaneGeometry(1.5, 1);

    // We start with a placeholder material, updated when mediaType changes
    const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });

    // 8. Create Mesh
    const plane = new THREE.Mesh(geometry, material);

    // Place plane 1 meter in front of camera (Z = -1)
    plane.position.set(0, 0, -1);
    scene.add(plane);

    planeRef.current = plane;

    // 9. Animation loop
    renderer.setAnimationLoop(() => {
      renderer.render(scene, camera);
    });

    // Handle window resize
    const onWindowResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onWindowResize);

    // Cleanup function
    return () => {
      window.removeEventListener("resize", onWindowResize);
      renderer.setAnimationLoop(null);

      if (
        containerRef.current &&
        containerRef.current.contains(renderer.domElement)
      ) {
        containerRef.current.removeChild(renderer.domElement);
      }
      if (document.body.contains(arButton)) {
        document.body.removeChild(arButton);
      }

      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []); // Run only once

  // Update texture when mediaType changes
  useEffect(() => {
    if (!planeRef.current) return;

    const material = planeRef.current.material;

    // Cleanup previous texture
    if (material.map) {
      material.map.dispose();
    }
    if (videoElementRef.current) {
      videoElementRef.current.pause();
      videoElementRef.current.removeAttribute("src");
      videoElementRef.current.load();
      videoElementRef.current = null;
    }

    if (mediaType === "image") {
      const textureLoader = new THREE.TextureLoader();
      material.map = textureLoader.load("/poster.jpg");
      material.needsUpdate = true;
    } else if (mediaType === "video") {
      const videoElement = document.createElement("video");
      videoElement.src = "/video.mp4";
      videoElement.crossOrigin = "anonymous";
      videoElement.loop = true;
      videoElement.muted = true; // Must be muted to autoplay without user interaction
      videoElement.playsInline = true;
      videoElement.play();

      videoElementRef.current = videoElement;

      const videoTexture = new THREE.VideoTexture(videoElement);
      material.map = videoTexture;
      material.needsUpdate = true;
    }
  }, [mediaType]);

  return (
    <div
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
      }}>
      {/* Full screen canvas container */}
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {/* Controls Overlay */}
      <div style={{ position: "absolute", top: 20, left: 20, zIndex: 10 }}>
        <button
          onClick={() =>
            setMediaType(mediaType === "image" ? "video" : "image")
          }
          style={{
            padding: "12px 24px",
            fontSize: "16px",
            fontWeight: "bold",
            background: "white",
            color: "black",
            border: "none", // Removed CSS-in-JS complexities for clean code
            borderRadius: "8px",
            cursor: "pointer",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
          }}>
          Switch to {mediaType === "image" ? "Video" : "Image"} AR
        </button>
      </div>
    </div>
  );
}
