import { useEffect, useRef, useState } from "react";

// The portfolio name in liquid glass, animated like the iPhone "PRO" hero. The letter shapes come
// from design/lettering.py; a blurred copy of them is the bevel height the shader lights.
const VERT = "attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }";

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D mask, soft;
uniform vec2 texel, light, span;
uniform float time, intro;

// one period of the metal: bright silver, a wide soft shadow, then a thin hard dark line
float metal(float p){
  float f = fract(p);
  float m = mix(.97, .62, smoothstep(.0, .5, f));
  m = mix(m, .1, smoothstep(.46, .6, f) * (1. - smoothstep(.66, .86, f)));
  m = mix(m, .16, smoothstep(.9, .915, f) * (1. - smoothstep(.945, .96, f)));
  return mix(m, .97, smoothstep(.96, 1., f));
}
float band(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d); }
float height(vec2 p){ float h = clamp((texture2D(soft, p).r - .5) * 2.4, 0., 1.); return sqrt(1. - (1. - h) * (1. - h)); }

void main(){
  float a = texture2D(mask, v).r;
  float halo = texture2D(soft, v).r * (1. - a);
  if (a < .004) { gl_FragColor = vec4(vec3(.2, .42, 1.) * halo * .5, halo * .5) * smoothstep(0., .25, intro); return; }

  vec2 o = texel * 2.;
  vec2 g = vec2(height(v + vec2(o.x, 0.)) - height(v - vec2(o.x, 0.)), height(v + vec2(0., o.y)) - height(v - vec2(0., o.y)));
  vec3 n = normalize(vec3(-g * 3.2, 1.));

  // liquid metal: dark bands flowing diagonally, dragged along the edges by the bevel height,
  // sampled slightly apart per channel so each band leaves a warm and a cool fringe
  float y = clamp((v.y - span.x) / (span.y - span.x), 0., 1.);
  float h = clamp((texture2D(soft, v).r - .5) * 2., 0., 1.);
  vec2 q = vec2(v.x * 5.04, y);
  vec2 drag = vec2(light.x - .5, light.y - .5);
  float flow = q.x * .55 + q.y * .42 + (1. - h) * .5
    + .16 * sin(q.x * 2.1 - q.y * 3.4 + time * .55 + drag.x * 3.)
    + .09 * sin(q.x * 4.7 + q.y * 5.3 - time * .8 + drag.y * 3.)
    - time * .11;
  vec3 col = vec3(metal(flow + .015), metal(flow), metal(flow - .015)) * vec3(.97, .98, 1.02);
  col += vec3(.07) * (1. - y) - vec3(.05) * y;

  col *= 1. - .4 * smoothstep(.05, .55, 1. - n.z);
  col += vec3(.75) * smoothstep(.15, .75, -n.y);
  col += vec3(.6, .72, .95) * smoothstep(.25, .8, n.y) * .5;
  col += vec3(1., .6, .3) * smoothstep(.3, .85, -n.x) * .35;
  col += vec3(.25, .5, 1.) * smoothstep(.3, .85, n.x) * .45;
  vec3 ray = normalize(vec3((light - v) * vec2(1.6, .7), .45));
  col += vec3(1.) * pow(max(dot(n, ray), 0.), 28.) * (1. - n.z) * 2.;

  // entrance: arrives as plain bright silver, then the reflections flood in
  col = mix(vec3(.93, .95, 1.), col, smoothstep(.3, 1., intro));
  // a sheen that crosses once on entry and then every few seconds
  float pass = intro < 1. ? intro * 1.5 - .25 : fract(time / 7.) * 3. - .5;
  col += vec3(.9, .95, 1.) * band(v.x - v.y * .06, pass, .035) * .75;

  col = col / (1. + max(col - .75, 0.) * .8);
  float show = smoothstep(0., .25, intro);
  gl_FragColor = vec4(clamp(col, 0., 1.) * a + vec3(.2, .42, 1.) * halo * .5, a + halo * .5) * show;
}`;

// matches design/lettering.py: 26 units of padding around 100-unit capitals
const SPAN = [26 / 152, 126 / 152] as const;
const DELAY = 900, LENGTH = 1700; // ms: wait for the light beam, then reveal

export default function LiquidName() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl");
    if (!gl) { setFlat(true); return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { setFlat(true); return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uni = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1i(uni("mask"), 0);
    gl.uniform1i(uni("soft"), 1);
    const textures = [0, 1].map((unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      return t;
    });

    const shapes = new Image();
    const sharp = document.createElement("canvas"), blurred = document.createElement("canvas");
    const paint = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.min(Math.round(canvas.clientWidth * dpr), 2241), H = Math.round((W * shapes.height) / shapes.width);
      if (!W || !H) return;
      canvas.width = sharp.width = blurred.width = W;
      canvas.height = sharp.height = blurred.height = H;
      sharp.getContext("2d")!.drawImage(shapes, 0, 0, W, H);
      const b = blurred.getContext("2d")!;
      b.filter = `blur(${Math.max(2, H * 0.02)}px)`;
      b.drawImage(sharp, 0, 0);
      [sharp, blurred].forEach((img, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      });
      gl.viewport(0, 0, W, H);
      gl.uniform2f(uni("texel"), 1 / W, 1 / H);
      gl.uniform2f(uni("span"), SPAN[0], SPAN[1]);
      draw(performance.now());
    };

    const at = { x: 0.3, y: 0.4 }, to = { x: 0.3, y: 0.4 };
    let raf = 0, seen = true, start = 0;
    const draw = (now: number) => {
      at.x += (to.x - at.x) * 0.06;
      at.y += (to.y - at.y) * 0.06;
      gl.uniform2f(uni("light"), at.x, at.y);
      gl.uniform1f(uni("time"), now / 1000);
      gl.uniform1f(uni("intro"), still ? 1 : Math.max(0, Math.min(1, (now - start - DELAY) / LENGTH)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => { draw(now); raf = seen ? requestAnimationFrame(loop) : 0; };

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      to.x = (e.clientX - r.left) / r.width;
      to.y = (e.clientY - r.top) / r.height;
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !still) raf = requestAnimationFrame(loop); });
    const ro = new ResizeObserver(() => paint());
    let gone = false;
    shapes.onload = () => {
      if (gone) return;
      start = performance.now();
      paint();
      ro.observe(canvas);
      io.observe(canvas);
    };
    shapes.onerror = () => setFlat(true);
    shapes.src = "/portfolio/afthab-mask.png";
    if (!still) window.addEventListener("pointermove", move, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return flat ? (
    <img className="ch-name" src="/portfolio/afthab.webp" alt="" width={2241} height={445} />
  ) : (
    <canvas ref={ref} aria-hidden="true" className="ch-name" />
  );
}
