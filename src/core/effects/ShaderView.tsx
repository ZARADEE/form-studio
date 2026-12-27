import { Component, useLayoutEffect, useMemo, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Color, ShaderMaterial } from 'three';

const vertexShader = `varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const fragmentShader = `precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColor;
void main() {
  vec2 p = (vUv - 0.5) * vec2(1.6, 1.0);
  float t = uTime * 0.35;
  float wave = sin(p.x * 5.0 + t) * 0.13 + cos(p.y * 6.0 - t * 0.8) * 0.12;
  float d = length(p + vec2(sin(t) * 0.16, cos(t) * 0.12));
  float ring = pow(0.5 + 0.5 * sin((d + wave) * 18.0 - t * 2.0), 7.0);
  float glow = exp(-d * 2.3) * 0.52 + ring * 0.4;
  vec3 color = mix(vec3(0.055, 0.075, 0.048), uColor, clamp(glow * uIntensity, 0.0, 1.0));
  float grain = fract(sin(dot(vUv * 420.0, vec2(12.9898,78.233))) * 43758.5453) * 0.035;
  gl_FragColor = vec4(color + grain, 1.0);
}`;

function Field({ time, color, speed, intensity }: { time: number; color: string; speed: number; intensity: number }) {
  const { invalidate, gl } = useThree();
  const material = useMemo(() => new ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 1 }, uColor: { value: new Color(color) } },
  }), []);
  useLayoutEffect(() => {
    material.uniforms.uTime.value = time * speed;
    material.uniforms.uIntensity.value = intensity;
    material.uniforms.uColor.value.set(color);
    invalidate();
  }, [material, time, color, speed, intensity, invalidate]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  return <mesh material={material} onAfterRender={() => { gl.domElement.dataset.shaderTime = String(time); }}>
    <planeGeometry args={[2, 2]} />
  </mesh>;
}

class ShaderBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="shader-error">WebGL 不可用，请启用浏览器图形加速</div> : this.props.children; }
}

export function ShaderView(props: { time: number; color: string; speed: number; intensity: number }) {
  return <div className="form-shader" aria-label="流体光场 Shader" data-time={props.time}>
    <ShaderBoundary>
      <Canvas frameloop="demand" dpr={1} gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false }}
        fallback={<div className="shader-error">WebGL 不可用，请启用浏览器图形加速</div>}>
        <Field {...props} />
      </Canvas>
    </ShaderBoundary>
    <div className="shader-caption"><span>FLUID STUDY</span><span>↗</span></div>
  </div>;
}

