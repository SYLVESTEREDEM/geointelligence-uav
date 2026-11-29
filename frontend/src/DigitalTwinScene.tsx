import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Line, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";

export type LayerKey = "terrain" | "aquifer" | "boreholes" | "water" | "flightPath";
export type Layers = Record<LayerKey, boolean>;
const RADIUS = 2.34;
type LatLon = [number, number];
const continents: LatLon[][] = [
  [[72,-140],[62,-128],[52,-125],[45,-116],[30,-107],[20,-100],[16,-88],[28,-82],[45,-82],[55,-60],[68,-62],[72,-86]],
  [[12,-80],[5,-74],[-3,-75],[-13,-72],[-23,-65],[-35,-67],[-54,-70],[-52,-58],[-35,-52],[-12,-45],[4,-52],[12,-63]],
  [[72,-10],[67,18],[58,28],[55,46],[44,58],[35,50],[26,42],[18,32],[12,42],[2,38],[-12,30],[-25,18],[-35,20],[-34,34],[-20,44],[-4,50],[11,62],[30,70],[48,66],[61,44],[68,25]],
  [[20,70],[28,82],[36,92],[49,105],[54,128],[43,142],[31,132],[23,117],[8,104],[2,88],[8,72]],
  [[-12,112],[-19,122],[-31,132],[-38,150],[-24,153],[-13,143],[-10,128]],
  [[-65,-180],[-68,-110],[-70,-25],[-64,45],[-69,130],[-63,180],[-78,130],[-80,0],[-75,-100]]
];
function point(lat: number, lon: number, radius = RADIUS) { const phi = THREE.MathUtils.degToRad(lat); const theta = THREE.MathUtils.degToRad(lon); return new THREE.Vector3(radius * Math.cos(phi) * Math.cos(theta), radius * Math.sin(phi), radius * Math.cos(phi) * Math.sin(theta)); }
function drawPolygon(context: CanvasRenderingContext2D, polygon: LatLon[], width: number, height: number, offsetX = 0, offsetY = 0) { polygon.forEach(([lat, lon], index) => { const x = ((lon + 180) / 360) * width + offsetX; const y = ((90 - lat) / 180) * height + offsetY; if (index === 0) context.moveTo(x, y); else context.lineTo(x, y); }); context.closePath(); }
function useEarthTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = 1400; canvas.height = 700; const context = canvas.getContext("2d");
    if (!context) return null;
    const ocean = context.createLinearGradient(0, 0, 0, canvas.height); ocean.addColorStop(0, "#176f91"); ocean.addColorStop(.5, "#1a87a3"); ocean.addColorStop(1, "#104d76"); context.fillStyle = ocean; context.fillRect(0, 0, canvas.width, canvas.height);
    const landColors = ["#5ca37f", "#b7a568", "#d08b62", "#76a26d", "#8baa68", "#9b9c72"];
    continents.forEach((polygon, index) => {
      context.beginPath(); drawPolygon(context, polygon, canvas.width, canvas.height); context.fillStyle = landColors[index]; context.globalAlpha = .95; context.fill();
      for (let stroke = 0; stroke < 4; stroke += 1) { context.beginPath(); drawPolygon(context, polygon, canvas.width, canvas.height, stroke * 3, (stroke % 2) * 2); context.strokeStyle = stroke % 2 ? "#d3b07e" : "#2d765f"; context.globalAlpha = .12; context.lineWidth = 13 - stroke * 2; context.stroke(); }
      context.save(); context.beginPath(); drawPolygon(context, polygon, canvas.width, canvas.height); context.clip();
      for (let brush = 0; brush < 28; brush += 1) { const y = ((index * 83 + brush * 23) % canvas.height); context.beginPath(); context.moveTo(0, y); context.bezierCurveTo(canvas.width * .22, y - 22, canvas.width * .68, y + 18, canvas.width, y - 8); context.strokeStyle = brush % 4 === 0 ? "#f0c77f" : brush % 3 === 0 ? "#387e62" : "#24534f"; context.globalAlpha = .13; context.lineWidth = 3 + (brush % 5); context.stroke(); }
      // Dense, deterministic brush dabs and contour-like marks create visible terrain grain at globe scale.
      for (let grain = 0; grain < 260; grain += 1) { const x = (grain * 61 + index * 97) % canvas.width; const y = (grain * 29 + index * 41) % canvas.height; context.fillStyle = grain % 5 === 0 ? "#f0c77f" : grain % 2 ? "#d6b875" : "#245f59"; context.globalAlpha = .18; context.beginPath(); context.ellipse(x, y, 3 + grain % 8, 1.5 + grain % 5, (grain % 7) * .4, 0, Math.PI * 2); context.fill(); }
      for (let contour = 0; contour < 9; contour += 1) { context.beginPath(); const y = ((index * 71 + contour * 47) % canvas.height); context.moveTo(0, y); context.quadraticCurveTo(canvas.width * .45, y - 28 + contour * 5, canvas.width, y + 12); context.strokeStyle = "#f3d18c"; context.globalAlpha = .16; context.lineWidth = 1.2; context.stroke(); }
      context.restore();
    });
    context.globalAlpha = 1; context.fillStyle = "rgba(173, 233, 218, .08)"; for (let i = 0; i < 130; i += 1) { const x = (i * 97) % canvas.width; const y = (i * 53) % canvas.height; context.fillRect(x, y, 2 + (i % 5), 2 + (i % 3)); }
    const nextTexture = new THREE.CanvasTexture(canvas); nextTexture.colorSpace = THREE.SRGBColorSpace; nextTexture.anisotropy = 4; return nextTexture;
  }, []);
  useEffect(() => () => { texture?.dispose(); }, [texture]);
  return texture;
}
function GlobeSurface({ layers }: { layers: Layers }) {
  const group = useRef<THREE.Group>(null); const [paused, setPaused] = useState(false); const earthTexture = useEarthTexture();
  useFrame((_, delta) => { if (group.current && !paused) group.current.rotation.y += delta * 0.045; });
  const graticule = useMemo(() => { const lines: [number, number, number][][] = []; for (let lat = -60; lat <= 60; lat += 30) { const path: [number, number, number][] = []; for (let lon = -180; lon <= 180; lon += 8) path.push(point(lat, lon, RADIUS + .012).toArray() as [number,number,number]); lines.push(path); } for (let lon = -150; lon <= 180; lon += 30) { const path: [number, number, number][] = []; for (let lat = -90; lat <= 90; lat += 8) path.push(point(lat, lon, RADIUS + .012).toArray() as [number,number,number]); lines.push(path); } return lines; }, []);
  const marks: LatLon[] = [[28,-95],[8,-60],[-17,33],[42,118]];
  return <group ref={group} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
    <mesh><sphereGeometry args={[RADIUS, 64, 40]} /><meshStandardMaterial map={layers.terrain ? earthTexture : undefined} color={layers.terrain ? "#ffffff" : "#187b9c"} roughness={.88} metalness={.04} /></mesh>
    <mesh scale={1.025}><sphereGeometry args={[RADIUS, 48, 32]} /><meshBasicMaterial color="#61d5df" transparent opacity={.07} side={THREE.BackSide} /></mesh>
    {graticule.map((path, index) => <Line key={index} points={path} color="#a5e8e2" transparent opacity={.022} lineWidth={.22} />)}
    <mesh scale={1.045}><sphereGeometry args={[RADIUS, 48, 32]} /><meshLambertMaterial color="#b6eef0" transparent opacity={.012} wireframe /></mesh>
    {layers.flightPath && <Line points={[[34,-150],[39,-118],[35,-82],[26,-43],[18,-8],[25,30],[34,68],[29,105]].map(([lat, lon]) => point(lat, lon, RADIUS + .075).toArray() as [number,number,number])} color="#f39b7f" lineWidth={1.25} dashed dashSize={.1} gapSize={.07} />}
    {layers.boreholes && marks.map(([lat, lon], index) => <group key={`${lat}-${lon}`} position={point(lat, lon, RADIUS + .09)}><mesh><sphereGeometry args={[.06, 12, 8]} /><meshBasicMaterial color={index === 2 ? "#f1b66d" : "#f39b7f"} /></mesh><mesh scale={2.7}><ringGeometry args={[.035,.045,20]} /><meshBasicMaterial color="#f39b7f" transparent opacity={.58} side={THREE.DoubleSide} /></mesh></group>)}
  </group>;
}
function SceneContents({ layers, exaggeration }: { layers: Layers; exaggeration: number }) { return <><GlobeSurface layers={layers} />{layers.aquifer && <mesh position={[0,-.46 * exaggeration,0]} scale={[1.25,.2,.78]}><sphereGeometry args={[1.55,32,16]} /><meshBasicMaterial color="#71d4c1" transparent opacity={.11} /></mesh>}{layers.water && <Line points={[[-2.2,-.02,1.2],[-1.3,.02,1.4],[0,.04,1.15],[1.2,.02,.8],[2.1,0,.3]]} color="#b9f8f2" transparent opacity={.65} lineWidth={1.5} />}</>; }
function ResponsiveCamera() { const { camera, size } = useThree(); useEffect(() => { camera.position.z = size.width < 500 ? 9.6 : 8.2; camera.updateProjectionMatrix(); }, [camera, size.width]); return null; }
function DigitalTwinScene({ layers, exaggeration }: { layers: Layers; exaggeration: number }) { return <Canvas dpr={[1, 1.5]} gl={{ antialias: true }}><PerspectiveCamera makeDefault position={[0, .15, 8.2]} fov={38} /><ResponsiveCamera /><color attach="background" args={["#06121f"]} /><ambientLight intensity={1.2} color="#bce7e0" /><directionalLight position={[-4,5,5]} intensity={2.6} color="#ffe0b0" /><pointLight position={[4,1,4]} intensity={10} distance={9} color="#49b9db" /><SceneContents layers={layers} exaggeration={exaggeration} /><OrbitControls enablePan={false} minDistance={5.2} maxDistance={11} minPolarAngle={.7} maxPolarAngle={2.4} /></Canvas>; }
export default DigitalTwinScene;
