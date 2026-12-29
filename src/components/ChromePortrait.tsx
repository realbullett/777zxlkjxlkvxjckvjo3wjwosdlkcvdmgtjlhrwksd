import { useEffect, useRef, useState } from "react";

// Liquid chrome pours up the portrait, then soaks into it until only the plain photo is left.
// The photo itself is never tinted or moved; only the chrome on top of it flows and ripples.
const VERT = "attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }";

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D photo, chrome;
uniform float time, intro, soak;

float band(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d); }
float metal(float p){
  float f = fract(p);
  float m = mix(.97, .62, smoothstep(.0, .5, f));
  m = mix(m, .1, smoothstep(.46, .6, f) * (1. - smoothstep(.66, .86, f)));
  m = mix(m, .16, smoothstep(.9, .915, f) * (1. - smoothstep(.945, .96, f)));
  return mix(m, .97, smoothstep(.96, 1., f));
}

void main(){
  // the level of the pour: a wavy line climbing from the bottom edge to above the head
  float level = 1. - v.y + .035 * sin(v.x * 17. + time * 4.) + .02 * sin(v.x * 39. - time * 5.5);
  float front = intro * 1.3 - .1;
  float filled = 1. - smoothstep(front - .006, front + .006, level);
  float fresh = 1. - smoothstep(0., .45, front - level);

  // ripples that live only while the chrome is sinking in
  float ring = sin(distance(v, vec2(.5, .55)) * 46. - time * 7.);
  float live = 4. * soak * (1. - soak);
  vec2 wob = vec2(sin(v.y * 31. + time * 5.), cos(v.x * 27. - time * 4.)) * .006 * live;

  vec4 me = texture2D(photo, v);
  vec4 skin = texture2D(chrome, v + wob);
  float grey = dot(me.rgb, vec3(.33)) / max(me.a, .001);
  vec3 base = mix(vec3(grey), skin.rgb / max(skin.a, .001), skin.a);
  float shade = dot(base, vec3(.33));

  float flow = v.x * .9 + v.y * 1.5 + shade * 1.1 - time * .09 + .12 * sin(v.x * 7. - v.y * 5. + time * .5);
  vec3 m = vec3(metal(flow + .015), metal(flow), metal(flow - .015));
  vec3 liquid = base * mix(vec3(1.), .35 + .95 * m, mix(.35, .9, fresh));
  liquid = mix(liquid, m, fresh * .5);

  // each spot gives up its chrome at its own moment: swirls first decide, shading tips it
  float depth = .5 + .22 * sin(v.x * 13. + 3. * sin(v.y * 9.)) + .16 * sin(v.y * 21. + 2. * sin(v.x * 17.)) + .1 * ring;
  float cover = 1. - smoothstep(depth - .25, depth + .25, soak * 1.5 - .25);

  vec4 col = mix(me, vec4(clamp(liquid, 0., 1.) * me.a, me.a), cover);
  float edge = 4. * cover * (1. - cover);                       // the wet rim around what has soaked in
  col.rgb += vec3(.8, .87, 1.) * edge * (.14 + .2 * max(ring, 0.)) * col.a;
  col.rgb += vec3(.95, .97, 1.) * band(level, front, .016) * step(intro, .999) * col.a;
  gl_FragColor = vec4(min(col.rgb, col.a), col.a) * filled;
}`;

const DELAY = 1400, POUR = 2400, SOAK = 2600; // ms: the name lands, the chrome pours, then sinks in

export default function ChromePortrait({ src, chrome, alt }: { src: string; chrome: string; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // the plain photo: after the effect, for reduced motion, and if WebGL fails
  const [done, setDone] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (done) return;
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl");
    if (!gl) { setDone(true); return; }

    const program = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { setDone(true); return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uni = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1i(uni("photo"), 0);
    gl.uniform1i(uni("chrome"), 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    let raf = 0, start = 0, gone = false;
    const part = (from: number, length: number, now: number) => Math.max(0, Math.min(1, (now - start - from) / length));
    const loop = (now: number) => {
      gl.uniform1f(uni("time"), now / 1000);
      gl.uniform1f(uni("intro"), part(DELAY, POUR, now));
      gl.uniform1f(uni("soak"), part(DELAY + POUR, SOAK, now));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (now - start >= DELAY + POUR + SOAK) setDone(true);
      else raf = requestAnimationFrame(loop);
    };

    const load = (url: string) => new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
    Promise.all([load(src), load(chrome)]).then((images) => {
      if (gone) return;
      canvas.width = images[0].width;
      canvas.height = images[0].height;
      images.forEach((pixels, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      });
      gl.viewport(0, 0, canvas.width, canvas.height);
      start = performance.now();
      raf = requestAnimationFrame(loop);
    }).catch(() => { if (!gone) setDone(true); });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
  }, [src, chrome, done]);

  return done ? (
    <img src={src} alt={alt} width={864} height={1152} />
  ) : (
    <canvas ref={ref} role="img" aria-label={alt} />
  );
}
