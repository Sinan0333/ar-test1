import { useState } from "react";
import ARScene from "./components/ARScene";

export default function App() {
  const [imageUrl, setImageUrl] = useState("/sample-image.png");
  const [startAR, setStartAR] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setImageUrl(url);
    }
  };

  return (
    <div style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
      {!startAR && (
        <div
          style={{
            position: "absolute",
            zIndex: 10,
            top: 20,
            left: 20,
            background: "rgba(0,0,0,0.7)",
            color: "#fff",
            padding: 16,
            borderRadius: 12,
            width: 320,
          }}>
          <h2>Surface Image AR</h2>
          <input type="file" accept="image/*" onChange={handleFileChange} />
          <br />
          <br />
          <button onClick={() => setStartAR(true)}>Start AR</button>
          <p style={{ fontSize: 12, marginTop: 10 }}>
            Best tested on Android Chrome with WebXR support.
          </p>
        </div>
      )}

      {startAR && <ARScene imageUrl={imageUrl} />}
    </div>
  );
}
