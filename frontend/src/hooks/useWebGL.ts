import { useRef, useEffect, useCallback } from 'react';
import { vertexShaderSource } from '../shaders/rain.vert';
import { fragmentShaderSource } from '../shaders/rain.frag';
import type { WeatherConfig } from '../types';

interface WebGLRefs {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  bgTexture: WebGLTexture | null;
  quadBuffer: WebGLBuffer;
}

function compileShader(
  gl: WebGLRenderingContext,
  source: string,
  type: number,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compilation error:\n${info}`);
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vert: string,
  frag: string,
): WebGLProgram {
  const vs = compileShader(gl, vert, gl.VERTEX_SHADER);
  const fs = compileShader(gl, frag, gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!program) throw new Error('Failed to create program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    throw new Error(`Program link error:\n${info}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

function createQuad(gl: WebGLRenderingContext): WebGLBuffer {
  const buf = gl.createBuffer();
  if (!buf) throw new Error('Failed to create buffer');
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  // Full-screen quad: two triangles
  const verts = new Float32Array([
    -1, -1,  1, -1, -1,  1,
    -1,  1,  1, -1,  1,  1,
  ]);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  return buf;
}

function createTexture(gl: WebGLRenderingContext): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error('Failed to create texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

export function useWebGL(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  weather: WeatherConfig,
  backgroundSrc: string | null,
) {
  const refsRef = useRef<WebGLRefs | null>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(performance.now());

  // ── Init ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
    }) as WebGLRenderingContext | null;

    if (!gl) {
      console.error('WebGL not supported');
      return;
    }

    let program: WebGLProgram;
    try {
      program = createProgram(gl, vertexShaderSource, fragmentShaderSource);
    } catch (e) {
      console.error(e);
      return;
    }

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const uniformNames = [
      'time', 'resolution', 'background', 'rainIntensity',
      'fogAmount', 'refraction', 'weatherType', 'hasBackground',
    ];
    uniformNames.forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name);
    });

    const bgTexture = createTexture(gl);
    const quadBuffer = createQuad(gl);

    refsRef.current = { gl, program, uniforms, bgTexture, quadBuffer };

    // Render loop
    const render = () => {
      if (!refsRef.current) return;
      const { gl, program, uniforms, bgTexture, quadBuffer } = refsRef.current;

      const w = canvas.clientWidth * window.devicePixelRatio;
      const h = canvas.clientHeight * window.devicePixelRatio;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);

      const elapsed = (performance.now() - startTimeRef.current) / 1000;

      gl.useProgram(program);

      // Uniforms — read from closure-captured weatherRef
      gl.uniform1f(uniforms.time ?? null, elapsed);
      gl.uniform2f(uniforms.resolution ?? null, canvas.width, canvas.height);
      gl.uniform1f(uniforms.rainIntensity ?? null, weatherRef.current.rainIntensity);
      gl.uniform1f(uniforms.fogAmount ?? null, weatherRef.current.fogAmount);
      gl.uniform1f(uniforms.refraction ?? null, weatherRef.current.refraction);
      gl.uniform1i(uniforms.weatherType ?? null, weatherRef.current.weatherType);
      gl.uniform1i(uniforms.hasBackground ?? null, hasBackgroundRef.current ? 1 : 0);

      // Bind background texture
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bgTexture);
      gl.uniform1i(uniforms.background ?? null, 0);

      // Draw quad
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      const posLoc = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafRef.current);
      gl.deleteProgram(program);
      gl.deleteTexture(bgTexture);
      gl.deleteBuffer(quadBuffer);
      refsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef]);

  // Use refs so render loop always has latest values without restart
  const weatherRef = useRef(weather);
  useEffect(() => { weatherRef.current = weather; }, [weather]);

  const hasBackgroundRef = useRef(false);

  // ── Background texture upload ─────────────────────────────────────────────
  const updateBackground = useCallback(
    (src: string | HTMLVideoElement | null) => {
      if (!refsRef.current) return;
      const { gl, bgTexture } = refsRef.current;
      gl.bindTexture(gl.TEXTURE_2D, bgTexture);

      if (!src) {
        hasBackgroundRef.current = false;
        // Upload 1×1 transparent pixel as placeholder
        gl.texImage2D(
          gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0,
          gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]),
        );
        return;
      }

      if (typeof src === 'string') {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (!refsRef.current) return;
          const { gl, bgTexture } = refsRef.current;
          gl.bindTexture(gl.TEXTURE_2D, bgTexture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          hasBackgroundRef.current = true;
        };
        img.src = src;
      } else {
        // HTMLVideoElement - caller handles repeated calls on video frames
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        hasBackgroundRef.current = true;
      }
    },
    [],
  );

  // Update background whenever src changes
  useEffect(() => {
    updateBackground(backgroundSrc);
  }, [backgroundSrc, updateBackground]);

  return { updateBackground };
}
