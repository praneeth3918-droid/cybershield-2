import { useEffect, useRef } from "react";

const VERT = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAG = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uFinalColor;

  void main() {
    vec2 uv = vUv;
    vec2 centered = (uv - vec2(0.5, 0.5)) * vec2(1.0, 1.45);
    float centerDist = length(centered);

    // Dual colliding plasma interference waves
    float leftWave = sin(uv.x * 16.0 - uTime * 4.2 + sin(uv.y * 8.0) * 0.6) * 0.5 + 0.5;
    float rightWave = sin((1.0 - uv.x) * 16.0 - uTime * 4.2 + cos(uv.y * 8.0) * 0.6) * 0.5 + 0.5;

    float leftMask = smoothstep(0.68, 0.05, uv.x) * exp(-abs(uv.y - 0.5) * 4.2);
    float rightMask = smoothstep(0.32, 0.95, uv.x) * exp(-abs(uv.y - 0.5) * 4.2);

    float shockRadius = mod(uTime * 0.65, 0.95);
    float shockRing = exp(-abs(centerDist - shockRadius) * 26.0) * (1.0 - shockRadius);
    float coreBloom = exp(-centerDist * 3.4) * (0.55 + 0.25 * sin(uTime * 4.5));

    vec3 leftCol = vec3(0.95, 0.24, 0.34) * leftMask * (0.35 + leftWave * 0.45);
    vec3 rightCol = vec3(0.08, 0.82, 0.54) * rightMask * (0.35 + rightWave * 0.45);
    vec3 coreCol = uFinalColor * (coreBloom + shockRing * 0.72);

    vec3 col = leftCol + rightCol + coreCol;
    float alpha = clamp(length(col) * 0.62, 0.0, 0.72);
    gl_FragColor = vec4(col, alpha);
  }
`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function verdictRgb(verdict) {
  const v = String(verdict || "").toLowerCase();
  if (v.includes("malicious")) return [0.95, 0.27, 0.27];
  if (v.includes("benign")) return [0.06, 0.78, 0.52];
  return [0.96, 0.62, 0.04];
}

export default function WebGLConvergenceField({ verdict = "Insufficient Evidence" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
    if (!gl) return undefined;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, "aPos");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uFinal = gl.getUniformLocation(prog, "uFinalColor");

    gl.useProgram(prog);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    const finalColor = verdictRgb(verdict);
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId;
    const start = performance.now();

    const draw = (now) => {
      const t = prefersReduced ? 0.6 : (now - start) * 0.001;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, t);
      gl.uniform3fv(uFinal, finalColor);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [verdict]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
