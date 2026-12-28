import { useEffect, useRef, useState } from "react";

// The portrait pours in as liquid metal from the bottom up, then a slow current keeps running
// through it, wrapped around its own shading. Only light and colour change; the shape never does.
const VERT = "attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }";

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D photo, soft;
uniform vec2 texel, light;
uniform float time, intro;

float band(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d); }
float metal(float p){
  float f = fract(p);
  float m = mix(.97, .62, smoothstep(.0, .5, f));
  m = mix(m, .1, smoothstep(.46, .6, f) * (1. - smoothstep(.66, .86, f)));
  m = mix(m, .16, smoothstep(.9, .915, f) * (1. - smoothstep(.945, .96, f)));
  return mix(m, .97, smoothstep(.96, 1., f));
}
float lum(vec2 p){ return texture2D(soft, p).r; }

void main(){
  vec4 me = texture2D(photo, v);
  if (me.a < .004) { gl_FragColor = vec4(0.); return; }
  vec3 base = me.rgb / me.a;

  // the level of the pour: a wavy line climbing from the bottom edge to above the head
  float level = 1. - v.y + .035 * sin(v.x * 17. + time * 4.) + .02 * sin(v.x * 39. - time * 5.5);
  float front = intro * 1.3 - .1;
  float filled = 1. - smoothstep(front - .006, front + .006, level);
  float fresh = 1. - smoothstep(0., .45, front - level);   // just poured, still settling

  vec2 o = texel * 3.;
  vec2 g = vec2(lum(v + vec2(o.x, 0.)) - lum(v - vec2(o.x, 0.)), lum(v + vec2(0., o.y)) - lum(v - vec2(0., o.y)));
  float flow = v.x * .9 + v.y * 1.5 + lum(v) * 1.1 - time * .09
    + .12 * sin(v.x * 7. - v.y * 5. + time * .5) + (light.x - .5) * .35;
  vec3 m = vec3(metal(flow + .015), metal(flow), metal(flow - .015));

  // strong on the clothes, a whisper on the face
  float body = smoothstep(.40, .62, v.y);
  float strength = max(mix(.16, .8, body), fresh);
  vec3 col = base * mix(vec3(1.), .25 + 1.05 * m, strength);
  col = mix(col, m, fresh * .65);

  // the pointer is a lamp held in front of the portrait
  vec3 n = normalize(vec3(-g * 5., 1.));
  vec3 ray = normalize(vec3(light - v, .5));
  col += vec3(.75, .84, 1.) * pow(max(dot(n, ray), 0.), 14.) * (1. - n.z) * 2.4;
  col += vec3(.16, .2, .3) * band(distance(v, light), 0., .2) * base;

  col += vec3(.95, .97, 1.) * band(level, front, .016) * step(intro, .999);   // bright lip of the pour
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.) * me.a * filled;
}`;

const DELAY = 1400, LENGTH = 2400; // ms: the name lands first, then the pour

export default function ChromePortrait({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl");
    if (!gl) { setFlat(true); return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const program = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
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
    gl.uniform1i(uni("photo"), 0);
    gl.uniform1i(uni("soft"), 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const at = { x: 0.3, y: 0.3 }, to = { x: 0.3, y: 0.3 };
    let raf = 0, seen = true, start = 0, gone = false, ready = false;
    const draw = (now: number) => {
      at.x += (to.x - at.x) * 0.05;
      at.y += (to.y - at.y) * 0.05;
      gl.uniform2f(uni("light"), at.x, at.y);
      gl.uniform1f(uni("time"), still ? 0 : now / 1000);
      gl.uniform1f(uni("intro"), still ? 1 : Math.max(0, Math.min(1, (now - start - DELAY) / LENGTH)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => { draw(now); raf = seen ? requestAnimationFrame(loop) : 0; };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      to.x = (e.clientX - r.left) / r.width;
      to.y = (e.clientY - r.top) / r.height;
    };

    const image = new Image();
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (ready && seen && !raf && !still) raf = requestAnimationFrame(loop);
    });
    image.onload = () => {
      if (gone) return;
      const W = canvas.width = image.width, H = canvas.height = image.height;
      const blurred = document.createElement("canvas");
      blurred.width = W;
      blurred.height = H;
      const b = blurred.getContext("2d")!;
      b.filter = "blur(5px) grayscale(1)";
      b.drawImage(image, 0, 0);
      [image, blurred].forEach((pixels, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      });
      gl.viewport(0, 0, W, H);
      gl.uniform2f(uni("texel"), 1 / W, 1 / H);
      start = performance.now();
      ready = true;
      draw(start);
      io.observe(canvas);
    };
    image.onerror = () => setFlat(true);
    image.src = src;
    if (!still) window.addEventListener("pointermove", move, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, [src]);

  return flat ? (
    <img src={src} alt={alt} width={864} height={1152} />
  ) : (
    <canvas ref={ref} role="img" aria-label={alt} />
  );
}
