// Rain: Heartfelt by Martijn Steinrucken aka BigWings (CC BY-NC-SA 3.0)
// Snow: inspired by Shadertoy 4dl3R4 by HeGu (cellular/Worley noise layers)

export const fragmentShaderSource = /* glsl */ `
  precision highp float;

  uniform float time;
  uniform vec2  resolution;
  uniform sampler2D background;
  uniform float rainIntensity;
  uniform float fogAmount;
  uniform float refraction;
  uniform int  weatherType;  // 0=rain 1=snow
  uniform bool hasBackground;

  varying vec2 vUv;

  #define S(a, b, t) smoothstep(a, b, t)

  // ═══════════════════════════════════════════════════════════════════════════
  //  SHARED UTILITIES
  // ═══════════════════════════════════════════════════════════════════════════

  vec3 N13(float p) {
    vec3 p3 = fract(vec3(p) * vec3(.1031, .11369, .13787));
    p3 += dot(p3, p3.yzx + 19.19);
    return fract(vec3(
      (p3.x + p3.y) * p3.z,
      (p3.x + p3.z) * p3.y,
      (p3.y + p3.z) * p3.x
    ));
  }

  float N(float t)              { return fract(sin(t * 12345.564) * 7658.76); }
  float Saw(float b, float t)   { return S(0., b, t) * S(1., b, t); }

  float N21(vec2 p) {
    p  = fract(p * vec2(233.34, 851.73));
    p += dot(p, p + 23.45);
    return fract(p.x * p.y);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  BACKGROUND SAMPLING
  // ═══════════════════════════════════════════════════════════════════════════

  vec3 GradientBg(vec2 uv, float t) {
    float h  = sin(t * 0.07) * 0.08;
    vec3 c1  = vec3(0.04 + h, 0.07, 0.20);
    vec3 c2  = vec3(0.14, 0.03 + h * 0.5, 0.22);
    vec3 c3  = vec3(0.02, 0.10 + h, 0.18);
    float w1 = sin(uv.x * 3.0 + t * 0.12) * 0.5 + 0.5;
    float w2 = sin(uv.y * 2.5 - t * 0.09 + 1.5) * 0.5 + 0.5;
    return mix(mix(c1, c2, w1), c3, w2 * 0.5);
  }

  vec3 sampleBg(vec2 uv) {
    uv = clamp(uv, 0.0, 1.0);
    if (hasBackground) return texture2D(background, uv).rgb;
    return GradientBg(uv, time);
  }

  vec3 sampleBgBlurred(vec2 uv, float r) {
    if (r < 0.0005) return sampleBg(uv);
    vec3 col = vec3(0.0);
    col += sampleBg(uv + vec2( r,     0.));
    col += sampleBg(uv + vec2(-r,     0.));
    col += sampleBg(uv + vec2( 0.,    r));
    col += sampleBg(uv + vec2( 0.,   -r));
    col += sampleBg(uv + vec2( r*.71, r*.71));
    col += sampleBg(uv + vec2(-r*.71, r*.71));
    col += sampleBg(uv + vec2( r*.71,-r*.71));
    col += sampleBg(uv + vec2(-r*.71,-r*.71));
    return col / 8.0;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  RAIN — Heartfelt (BigWings)
  // ═══════════════════════════════════════════════════════════════════════════

  // ── Per-cell hash (2-component, different seeds from N13) ──────────────────
  vec2 N2(vec2 p) {
    float a = N21(p);
    return vec2(a, N21(p + a + 3.71));
  }

  vec2 DropLayer2(vec2 uv, float t) {
    vec2 UV   = uv;
    uv.y     += t * 0.75;
    vec2 a    = vec2(6., 1.);
    vec2 grid = a * 2.;
    vec2 id   = floor(uv * grid);

    // Per-column vertical phase (original Heartfelt)
    uv.y += N(id.x);
    id    = floor(uv * grid);

    vec3 n  = N13(id.x * 35.2 + id.y * 2376.1);
    vec2 st = fract(uv * grid) - vec2(.5, 0.);

    // ── Irregularity 1: density mask — ~30 % of cells are empty ───────────
    float density = step(0.30, N21(id * vec2(17.3, 41.7)));

    // ── Irregularity 2: extra horizontal scatter per cell ──────────────────
    float xJitter = (N21(id * vec2(23.7, 89.1)) - 0.5) * 0.30;
    float x = clamp((n.x - .5) + xJitter, -0.45, 0.45);

    float y  = UV.y * 20.;
    float w  = sin(y + sin(y));
    x += w * (.5 - abs(x)) * (n.z - .5);
    x *= .7;

    // ── Irregularity 3: per-drop speed variation (±20 %) ──────────────────
    float speedVar = 0.85 + N21(id * vec2(57.1, 13.9)) * 0.30;
    float ti = fract(t * speedVar + n.z);
    y        = (Saw(.85, ti) - .5) * .9 + .5;

    float d  = length((st - vec2(x, y)) * a.yx);
    float m  = S(.4, .0, d) * density;
    float r  = sqrt(S(1., y, st.y));
    float cd = abs(st.x - x);
    float tr = S(.23*r, .15*r*r, cd) * S(-.02, .02, st.y-y) * r * r * density;
    y        = UV.y;
    y        = fract(y * 10.) + (st.y - .5);
    float dr = S(.3, 0., length(st - vec2(x, y)));
    m       += dr * r * S(-.02, .02, st.y - (Saw(.85,fract(t*speedVar+n.z))-.5)*.9+.5) * density;
    return vec2(m, tr);
  }

  float StaticDrops(vec2 uv, float t) {
    uv *= 40.;
    vec2 id = floor(uv); uv = fract(uv) - .5;
    vec3 n  = N13(id.x * 107.45 + id.y * 3543.654);
    float d = length(uv - (n.xy - .5) * .7);
    return S(.3, 0., d) * fract(n.z * 10.) * Saw(.025, fract(t + n.z));
  }

  vec2 RainDrops(vec2 uv, float t, float l0, float l1, float l2) {
    float s  = StaticDrops(uv, t) * l0;
    vec2  m1 = DropLayer2(uv,                              t       ) * l1;
    vec2  m2 = DropLayer2(uv * 1.85,                       t       ) * l2;
    // Third layer: prime-ratio scale + spatial offset breaks column alignment
    vec2  m3 = DropLayer2(uv * 1.31 + vec2(0.371, 0.851), t + 0.63) * l2 * 0.55;
    float c  = S(.3, 1., s + m1.x + m2.x + m3.x);
    return vec2(c, max(m1.y * l0, m2.y * l1));
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  SNOW — Worley / Cellular noise layers (based on Shadertoy 4dl3R4, HeGu)
  // ═══════════════════════════════════════════════════════════════════════════

  vec4 snowPerm(vec4 x) { return mod((34.0 * x + 1.0) * x, 289.0); }

  float worley2x2(vec2 P) {
    const float K  = 0.142857142857;
    const float K2 = 0.0714285714285;
    const float jitter = 0.8;
    vec2 Pi  = mod(floor(P), 289.0);
    vec2 Pf  = fract(P);
    vec4 Pfx = Pf.x + vec4(-0.5, -1.5, -0.5, -1.5);
    vec4 Pfy = Pf.y + vec4(-0.5, -0.5, -1.5, -1.5);
    vec4 p   = snowPerm(Pi.x + vec4(0.0, 1.0, 0.0, 1.0));
    p        = snowPerm(p + Pi.y + vec4(0.0, 0.0, 1.0, 1.0));
    vec4 ox  = mod(p, 7.0) * K + K2;
    vec4 oy  = mod(floor(p * K), 7.0) * K + K2;
    vec4 dx  = Pfx + jitter * ox;
    vec4 dy  = Pfy + jitter * oy;
    vec4 d   = dx*dx + dy*dy;
    d.xy     = min(d.xy, d.zw);
    return min(d.x, d.y);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  MAIN
  // ═══════════════════════════════════════════════════════════════════════════

  void main() {
    // Heartfelt-style aspect-correct centered UV for drop math
    vec2 uv = (vUv - 0.5) * vec2(resolution.x / resolution.y, 1.0);
    // 0-1 UV for background sampling
    vec2 UV = vUv;

    float T = time;
    float t = T * 0.2;

    // ── RAIN ────────────────────────────────────────────────────────────────
    if (weatherType == 0) {
      float ra       = rainIntensity;
      float maxBlur  = mix(2.5, 7.0, clamp(ra * 0.6 + fogAmount * 0.4, 0.0, 1.0));
      float staticD  = S(-.5, 1., ra) * 2.;
      float layer1   = S(.25, .75, ra);
      float layer2   = S(.0,  .5,  ra);

      vec2  c  = RainDrops(uv, t, staticD, layer1, layer2);
      vec2  e  = vec2(.001, 0.);
      float cx = RainDrops(uv + e,    t, staticD, layer1, layer2).x;
      float cy = RainDrops(uv + e.yx, t, staticD, layer1, layer2).x;
      vec2  n  = vec2(cx - c.x, cy - c.x);

      float focus = mix(maxBlur - c.y, 1.5, S(.1, .2, c.x));
      vec3  col   = sampleBgBlurred(UV + n * refraction * 0.07, focus * 0.0025);

      float vig = 1.0 - dot(UV - 0.5, UV - 0.5) * 0.7;
      col *= vig;

      vec3 glassTint = mix(vec3(0.48, 0.54, 0.66), col, 0.55);
      col = mix(col, glassTint, (1.0 - S(.1, .2, c.x)) * fogAmount * 0.55);

      gl_FragColor = vec4(col, 1.0);

    // ── SNOW (Worley cellular, 4dl3R4 style) ────────────────────────────────
    } else if (weatherType == 1) {
      float spd  = 0.5 + rainIntensity * 1.5;
      // Drift vector: slightly diagonal like real snowfall
      vec2  GA   = vec2(-T * 1.8 + sin(T * 0.3) * 0.4,
                         T * 0.9 + cos(T * 0.25) * 0.2) * spd;

      // Diagonal attenuation (matches original 4dl3R4 aesthetics)
      float A = clamp(UV.x - UV.y * 0.3, 0.0, 1.0);

      float F1 = 1.0 - worley2x2((UV + GA * 0.10) * 8.0);
      float F2 = 1.0 - worley2x2((UV + GA * 0.20) * 6.0);
      float F3 = 1.0 - worley2x2((UV + GA * 0.40) * 4.0);
      float F4 = 1.0 - worley2x2((UV + GA * 0.60) * 3.0);
      float F5 = 1.0 - worley2x2((UV + GA)        * 1.2);

      float N1 = S(0.998, 1.0, F1) * 1.00 * (1.0 - A);
      float N2 = S(0.995, 1.0, F2) * 0.85 * (1.0 - A * 0.8);
      float N3 = S(0.990, 1.0, F3) * 0.65 * (1.0 - A * 0.6);
      float N4 = S(0.980, 1.0, F4) * 0.40 * (1.0 - A);
      float N5 = S(0.980, 1.0, F5) * 0.25 * (1.0 - A);

      float snowAmt = clamp((N1 + N2 + N3 + N4 + N5) * rainIntensity, 0.0, 1.0);

      vec3 bg      = sampleBg(UV);
      vec3 snowTint = vec3(0.94, 0.97, 1.00);
      // Slight frost/fog on glass
      vec3 col = mix(
        mix(bg, vec3(0.82, 0.88, 0.96), fogAmount * 0.45),
        snowTint,
        snowAmt
      );
      // Faint blue atmosphere
      col = mix(col, vec3(0.72, 0.82, 0.98), fogAmount * snowAmt * 0.25);

      gl_FragColor = vec4(col, 1.0);

    // ── SNOW fallback (weatherType == 1, or anything else) ───────────────────
    } else {
      float spd = 0.5 + rainIntensity * 1.5;
      vec2  GA  = vec2(-T * 1.8 + sin(T * 0.3) * 0.4,
                        T * 0.9 + cos(T * 0.25) * 0.2) * spd;
      float A   = clamp(UV.x - UV.y * 0.3, 0.0, 1.0);

      float F1 = 1.0 - worley2x2((UV + GA * 0.10) * 8.0);
      float F2 = 1.0 - worley2x2((UV + GA * 0.20) * 6.0);
      float F3 = 1.0 - worley2x2((UV + GA * 0.40) * 4.0);
      float F4 = 1.0 - worley2x2((UV + GA * 0.60) * 3.0);
      float F5 = 1.0 - worley2x2((UV + GA)        * 1.2);

      float N1 = S(0.998, 1.0, F1) * 1.00 * (1.0 - A);
      float N2 = S(0.995, 1.0, F2) * 0.85 * (1.0 - A * 0.8);
      float N3 = S(0.990, 1.0, F3) * 0.65 * (1.0 - A * 0.6);
      float N4 = S(0.980, 1.0, F4) * 0.40 * (1.0 - A);
      float N5 = S(0.980, 1.0, F5) * 0.25 * (1.0 - A);

      float snowAmt = clamp((N1 + N2 + N3 + N4 + N5) * rainIntensity, 0.0, 1.0);

      vec3 bg = sampleBg(UV);
      vec3 col = mix(
        mix(bg, vec3(0.82, 0.88, 0.96), fogAmount * 0.45),
        vec3(0.94, 0.97, 1.00),
        snowAmt
      );
      col = mix(col, vec3(0.72, 0.82, 0.98), fogAmount * snowAmt * 0.25);

      gl_FragColor = vec4(col, 1.0);
    }
  }
`;
