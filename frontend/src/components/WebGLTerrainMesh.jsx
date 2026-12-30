import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
  attribute vec2 aPos;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAspect;
  uniform float uPointSize;
  varying float vElevation;
  varying float vDepth;
  varying float vRidge;

  void main() {
    vec2 p = aPos;

    // Dramatic layered topographic wave harmonics
    float w1 = sin(p.x * 2.6 + uTime * 0.42) * cos(p.y * 2.1 - uTime * 0.34) * 0.34;
    float w2 = sin(p.x * 5.2 - uTime * 0.28 + p.y * 3.1) * 0.13;
    float w3 = cos(p.x * 1.4 - p.y * 4.4 + uTime * 0.5) * 0.10;
    float crest = sin((p.x + p.y * 0.65) * 3.8 - uTime * 0.6);
    float elev = w1 + w2 + w3 + crest * 0.05;

    // Sweeping camera angle with mouse parallax
    float tilt = 0.58 + uMouse.y * 0.11;
    float z = p.y * 1.85 + 2.55;
    float y = (elev - 0.56) + p.y * tilt;
    float x = p.x * 2.55 + uMouse.x * 0.22 * (1.0 - smoothstep(0.0, 1.0, (p.y + 1.0) * 0.5));

    float fov = 1.62;
    float sx = (x * fov) / (z * max(uAspect * 0.58, 0.72));
    float sy = (y * fov) / z;
    gl_Position = vec4(sx, sy, z * 0.08, 1.0);
    gl_PointSize = uPointSize * (2.6 / z);

    vElevation = clamp((elev + 0.48) / 0.96, 0.0, 1.0);
    vRidge = pow(vElevation, 2.4);
    vDepth = clamp((z - 0.9) / 3.4, 0.0, 1.0);
  }
`;

const FRAGMENT_LINE_SHADER = `
  precision mediump float;
  uniform vec3 uColorLow;
  uniform vec3 uColorHigh;
  uniform vec3 uColorSpec;
  uniform float uAlphaScale;
  varying float vElevation;
  varying float vDepth;
  varying float vRidge;

  void main() {
    vec3 col = mix(uColorLow, uColorHigh, vElevation);
    col = mix(col, uColorSpec, vRidge * 0.85);
    float fade = (1.0 - smoothstep(0.22, 1.0, vDepth)) * (0.28 + vElevation * 0.72);
    gl_FragColor = vec4(col, fade * uAlphaScale);
  }
`;

const FRAGMENT_FILL_SHADER = `
  precision mediump float;
  uniform vec3 uColorLow;
  uniform vec3 uColorHigh;
  varying float vElevation;
  varying float vDepth;
  varying float vRidge;

  void main() {
    vec3 darkBase = vec3(0.03, 0.032, 0.04);
    vec3 tint = mix(uColorLow, uColorHigh, vRidge) * (0.14 + vRidge * 0.28);
    vec3 col = darkBase + tint;
    float alpha = (1.0 - smoothstep(0.32, 1.0, vDepth)) * (0.48 + vElevation * 0.28);
    gl_FragColor = vec4(col, alpha);
  }
`;

const FRAGMENT_POINT_SHADER = `
  precision mediump float;
  uniform vec3 uColorSpec;
  varying float vElevation;
  varying float vDepth;
  varying float vRidge;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.0, d);
    float alpha = glow * (1.0 - smoothstep(0.25, 0.95, vDepth)) * vRidge * 0.85;
    gl_FragColor = vec4(uColorSpec, alpha);
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

function getPalette(verdict, isDark) {
  const v = String(verdict || "").toLowerCase();
  if (v.includes("malicious")) {
    return {
      low: [0.32, 0.04, 0.1],
      high: [0.95, 0.24, 0.34],
      spec: [1.0, 0.72, 0.76],
    };
  }
  if (v.includes("benign")) {
    return {
      low: [0.03, 0.26, 0.2],
      high: [0.16, 0.85, 0.6],
      spec: [0.72, 1.0, 0.9],
    };
  }
  if (v.includes("insufficient")) {
    return {
      low: [0.3, 0.18, 0.03],
      high: [0.96, 0.68, 0.16],
      spec: [1.0, 0.88, 0.65],
    };
  }
  if (!isDark) {
    return {
      low: [0.49, 0.23, 0.93],
      high: [0.01, 0.52, 0.78],
      spec: [0.31, 0.27, 0.9],
    };
  }
  return {
    low: [0.28, 0.16, 0.56],
    high: [0.84, 0.26, 0.86],
    spec: [0.68, 0.92, 1.0],
  };
}

export default function WebGLTerrainMesh({ verdict = "", isDark = true }) {
  const canvasRef = useRef(null);
  const paletteRef = useRef(getPalette(verdict, isDark));

  useEffect(() => {
    paletteRef.current = getPalette(verdict, isDark);
  }, [verdict, isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!gl) return undefined;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fsLine = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_LINE_SHADER);
    const fsFill = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_FILL_SHADER);
    const fsPt = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_POINT_SHADER);
    if (!vs || !fsLine || !fsFill || !fsPt) return undefined;

    const progLine = linkProgram(gl, vs, fsLine);
    const progFill = linkProgram(gl, vs, fsFill);
    const progPt = linkProgram(gl, vs, fsPt);
    if (!progLine || !progFill || !progPt) return undefined;

    const cols = 88;
    const rows = 46;

    // Surface triangles
    const triVerts = [];
    for (let r = 0; r < rows; r += 1) {
      const y1 = (r / rows) * 2.0 - 1.0;
      const y2 = ((r + 1) / rows) * 2.0 - 1.0;
      for (let c = 0; c < cols; c += 1) {
        const x1 = (c / cols) * 2.0 - 1.0;
        const x2 = ((c + 1) / cols) * 2.0 - 1.0;
        triVerts.push(x1, y1, x2, y1, x2, y2, x1, y1, x2, y2, x1, y2);
      }
    }

    // Wireframe grid lines
    const lineVerts = [];
    for (let r = 0; r <= rows; r += 1) {
      const y = (r / rows) * 2.0 - 1.0;
      for (let c = 0; c < cols; c += 1) {
        lineVerts.push((c / cols) * 2.0 - 1.0, y, ((c + 1) / cols) * 2.0 - 1.0, y);
      }
    }
    for (let c = 0; c <= cols; c += 2) {
      const x = (c / cols) * 2.0 - 1.0;
      for (let r = 0; r < rows; r += 1) {
        lineVerts.push(x, (r / rows) * 2.0 - 1.0, x, ((r + 1) / rows) * 2.0 - 1.0);
      }
    }

    // Crest vertex points (sparse for crisp starfield effect)
    const ptVerts = [];
    for (let r = 0; r <= rows; r += 2) {
      const y = (r / rows) * 2.0 - 1.0;
      for (let c = 0; c <= cols; c += 2) {
        ptVerts.push((c / cols) * 2.0 - 1.0, y);
      }
    }

    const triBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(triVerts), gl.STATIC_DRAW);

    const lineBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineVerts), gl.STATIC_DRAW);

    const ptBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ptVerts), gl.STATIC_DRAW);

    gl.enable(gl.BLEND);

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const curLow = [...paletteRef.current.low];
    const curHigh = [...paletteRef.current.high];
    const curSpec = [...paletteRef.current.spec];

    let aspect = 1.6;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      aspect = w / h;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const handleMove = (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handleMove, { passive: true });

    const loc = (prog, name) => gl.getUniformLocation(prog, name);
    let rafId;
    const start = performance.now();

    const render = (now) => {
      const t = prefersReduced ? 0.4 : (now - start) * 0.001;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      const tgt = paletteRef.current;
      for (let i = 0; i < 3; i += 1) {
        curLow[i] += (tgt.low[i] - curLow[i]) * 0.04;
        curHigh[i] += (tgt.high[i] - curHigh[i]) * 0.04;
        curSpec[i] += (tgt.spec[i] - curSpec[i]) * 0.04;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Pass 1: Dark translucent surface fill
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(progFill);
      gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
      const aFill = gl.getAttribLocation(progFill, "aPos");
      gl.enableVertexAttribArray(aFill);
      gl.vertexAttribPointer(aFill, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(loc(progFill, "uTime"), t);
      gl.uniform2f(loc(progFill, "uMouse"), mouse.x, mouse.y);
      gl.uniform1f(loc(progFill, "uAspect"), aspect);
      gl.uniform1f(loc(progFill, "uPointSize"), 1.0);
      gl.uniform3fv(loc(progFill, "uColorLow"), curLow);
      gl.uniform3fv(loc(progFill, "uColorHigh"), curHigh);
      gl.drawArrays(gl.TRIANGLES, 0, triVerts.length / 2);

      // Pass 2: Additive luminous contour lines
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(progLine);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      const aLine = gl.getAttribLocation(progLine, "aPos");
      gl.enableVertexAttribArray(aLine);
      gl.vertexAttribPointer(aLine, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(loc(progLine, "uTime"), t);
      gl.uniform2f(loc(progLine, "uMouse"), mouse.x, mouse.y);
      gl.uniform1f(loc(progLine, "uAspect"), aspect);
      gl.uniform1f(loc(progLine, "uPointSize"), 1.0);
      gl.uniform1f(loc(progLine, "uAlphaScale"), 0.72);
      gl.uniform3fv(loc(progLine, "uColorLow"), curLow);
      gl.uniform3fv(loc(progLine, "uColorHigh"), curHigh);
      gl.uniform3fv(loc(progLine, "uColorSpec"), curSpec);
      gl.drawArrays(gl.LINES, 0, lineVerts.length / 2);

      // Pass 3: Glowing peak vertex star points
      gl.useProgram(progPt);
      gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
      const aPt = gl.getAttribLocation(progPt, "aPos");
      gl.enableVertexAttribArray(aPt);
      gl.vertexAttribPointer(aPt, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(loc(progPt, "uTime"), t);
      gl.uniform2f(loc(progPt, "uMouse"), mouse.x, mouse.y);
      gl.uniform1f(loc(progPt, "uAspect"), aspect);
      gl.uniform1f(loc(progPt, "uPointSize"), 3.2);
      gl.uniform3fv(loc(progPt, "uColorSpec"), curSpec);
      gl.drawArrays(gl.POINTS, 0, ptVerts.length / 2);

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handleMove);
      gl.deleteBuffer(triBuf);
      gl.deleteBuffer(lineBuf);
      gl.deleteBuffer(ptBuf);
      gl.deleteProgram(progLine);
      gl.deleteProgram(progFill);
      gl.deleteProgram(progPt);
      gl.deleteShader(vs);
      gl.deleteShader(fsLine);
      gl.deleteShader(fsFill);
      gl.deleteShader(fsPt);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 h-full w-full transition-opacity duration-500 ${
        isDark ? "opacity-95" : "opacity-[0.18]"
      }`}
    />
  );
}
