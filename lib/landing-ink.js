// Adapted from the earlier portfolio: image-sampled glyphs and continuous particle transport.
const ABOUT = {
  particles: 5200,
  glyphs: ".,:;-~+!=itfrLJYVCUXZO0mwqpdbkhao*#MW8B%@",
  ink: "#252522",
  chapters: [
    {
      image: "/artworks/the-thinker-cutout-v2.webp",
      crop: [0, 0, 1, 1],
      contrast: 1.1,
      midpoint: 151,
    },
  ],
};
/* Pure geometry: one-to-one spatial matching and continuous character motion.
   No image blending, opacity interpolation, fixed-grid shuffle or teleport. */
const AsciiMath = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => {
    t = clamp(t);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const hash = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  };
  const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  class SpatialIndex {
    constructor(points) {
      this.points = points;
      this.parents = new Int32Array(points.length).fill(-1);
      this.nodes = new Array(points.length);
      this.root = this.build(
        points.map((_, i) => i),
        0,
        -1,
      );
    }
    build(ids, depth, parent) {
      if (!ids.length) return -1;
      const axis = depth % 2,
        key = axis ? "y" : "x";
      ids.sort((a, b) => this.points[a][key] - this.points[b][key]);
      const m = ids.length >> 1,
        id = ids[m];
      this.parents[id] = parent;
      const node = {
        id,
        axis,
        left: -1,
        right: -1,
        count: ids.length,
        used: false,
      };
      this.nodes[id] = node;
      node.left = this.build(ids.slice(0, m), depth + 1, id);
      node.right = this.build(ids.slice(m + 1), depth + 1, id);
      return id;
    }
    take(point) {
      let best = -1,
        bestD = Infinity;
      const visit = (id) => {
        if (id < 0) return;
        const node = this.nodes[id];
        if (!node.count) return;
        const q = this.points[id],
          delta = node.axis ? point.y - q.y : point.x - q.x;
        if (!node.used) {
          const distance = d2(point, q);
          if (distance < bestD) {
            bestD = distance;
            best = id;
          }
        }
        visit(delta < 0 ? node.left : node.right);
        if (delta * delta < bestD) visit(delta < 0 ? node.right : node.left);
      };
      visit(this.root);
      if (best < 0) throw new Error("The particle target set is exhausted");
      this.nodes[best].used = true;
      for (let id = best; id >= 0; id = this.parents[id])
        this.nodes[id].count--;
      return best;
    }
  }
  function match(source, destination) {
    if (source.length !== destination.length)
      throw new Error("Particle counts must match");
    const tree = new SpatialIndex(destination),
      assignment = new Int32Array(source.length);
    // Process neighbours together; the alternating strips preserve silhouettes.
    const order = source
      .map((_, i) => i)
      .sort((a, b) => {
        const stripA = Math.floor((source[a].x + 1) * 24),
          stripB = Math.floor((source[b].x + 1) * 24);
        return (
          stripA - stripB || (stripA % 2 ? -1 : 1) * (source[a].y - source[b].y)
        );
      });
    for (const i of order) assignment[i] = tree.take(source[i]);
    // Local transport refinement reduces long crossings left by greedy matches.
    for (let pass = 0; pass < 2; pass++)
      for (let k = 0; k < order.length; k++)
        for (
          let offset = 1;
          offset <= 5 && k + offset < order.length;
          offset++
        ) {
          const a = order[k],
            b = order[k + offset],
            ta = destination[assignment[a]],
            tb = destination[assignment[b]];
          if (
            d2(source[a], tb) + d2(source[b], ta) <
            d2(source[a], ta) + d2(source[b], tb)
          ) {
            const tmp = assignment[a];
            assignment[a] = assignment[b];
            assignment[b] = tmp;
          }
        }
    return assignment;
  }
  function sample(from, to, id, elapsed, duration = 3.5) {
    const seed = hash(id + 1),
      release = 0.34 * hash(id + 19) + 0.1 * clamp(Math.hypot(from.x, from.y)),
      arrival = 0.23 * hash(id + 91);
    const q = clamp((elapsed - release) / (duration - release - arrival)),
      u = ease(q),
      envelope = q === 0 || q === 1 ? 0 : Math.sin(Math.PI * q) ** 2;
    const dx = to.x - from.x,
      dy = to.y - from.y,
      length = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(from.y, from.x) + q * 2.6 + (seed - 0.5) * 0.55;
    const radius = 0.12 + 0.07 * Math.sin(from.y * 9 + from.x * 5 + q * 3);
    const arc = (seed > 0.5 ? 1 : -1) * (0.035 + 0.06 * hash(id + 32));
    const swirlX = Math.cos(angle) * radius - (dy / length) * arc;
    const swirlY = Math.sin(angle) * radius + (dx / length) * arc;
    const x =
      from.x +
      dx * u +
      envelope * (swirlX + Math.sin(from.y * 12 + q * 8) * 0.035);
    const y =
      from.y +
      dy * u +
      envelope * (swirlY + Math.cos(from.x * 10 + q * 7) * 0.025);
    const rotation =
      (from.angle || 0) * (1 - u) +
      envelope *
        (Math.sin(seed * 6.28 + q * 3) * 0.55 + Math.atan2(dy, dx) * 0.16);
    return {
      x,
      y,
      rotation,
      size: from.size + (to.size - from.size) * u,
      shade: (from.shade || 0) + ((to.shade || 0) - (from.shade || 0)) * u,
      glyph: q < 0.46 + seed * 0.16 ? from.glyph : to.glyph,
      progress: q,
    };
  }
  return { clamp, ease, hash, match, sample, SpatialIndex };
})();
const AsciiArt = (() => {
  "use strict";
  const { hash, match, sample } = AsciiMath,
    CELL_W = 16,
    CELL_H = 28;
  const FONT = '600 20px "SFMono-Regular", Menlo, Consolas, monospace';
  function image(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("The artwork could not load."));
      im.src = src;
    });
  }
  function cloud(im, crop, count, settings = {}) {
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d", { willReadFrequently: true });
    let points = [],
      columns = 96,
      rows = 0,
      dx = 0;
    for (; columns <= 256; columns += 8) {
      rows = Math.round((columns * 0.58) / 0.88);
      canvas.width = columns;
      canvas.height = rows;
      ctx.fillStyle = "#fbfbfb";
      ctx.fillRect(0, 0, columns, rows);
      const sx = crop[0] * im.naturalWidth,
        sy = crop[1] * im.naturalHeight,
        sw = crop[2] * im.naturalWidth,
        sh = crop[3] * im.naturalHeight;
      const fit = Math.min(1, columns / ((rows * (sw / sh)) / 0.58));
      const dw = ((rows * (sw / sh)) / 0.58) * fit,
        dh = rows * fit;
      ctx.save();
      if (settings.outline) {
        ctx.beginPath();
        settings.outline.forEach(([x, y], i) => {
          const px = (columns - dw) / 2 + x * dw;
          if (i) ctx.lineTo(px, y * dh);
          else ctx.moveTo(px, y * dh);
        });
        ctx.closePath();
        ctx.clip();
      }
      ctx.drawImage(
        im,
        sx,
        sy,
        sw,
        sh,
        (columns - dw) / 2,
        (rows - dh) / 2,
        dw,
        dh,
      );
      ctx.restore();
      const rgba = ctx.getImageData(0, 0, columns, rows).data;
      points = [];
      dx = 0.88 / columns;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < columns; x++) {
          const offset = (y * columns + x) * 4,
            lum =
              rgba[offset] * 0.2126 +
              rgba[offset + 1] * 0.7152 +
              rgba[offset + 2] * 0.0722;
          if (lum > 245) continue;
          const tone = Math.max(
            0,
            Math.min(
              255,
              (lum - 127.5) * (settings.contrast || 1.2) +
                (settings.midpoint || 137),
            ),
          );
          const ink = Math.pow(1 - tone / 255, 0.86),
            glyph = Math.max(
              0,
              Math.min(
                ABOUT.glyphs.length - 1,
                Math.floor(ink * (ABOUT.glyphs.length - 1)),
              ),
            );
          points.push({
            x: (x + 0.5 - columns / 2) * dx,
            y: (y + 0.5) / rows - 0.5,
            glyph,
            size: dx / 12,
            shade: Math.pow(tone / 255, 1.7) * 0.7,
            rank: hash(x * 313 + y * 191),
          });
        }
      if (points.length >= count) break;
    }
    if (points.length < count)
      throw new Error("Not enough image detail for the character field.");
    // Remove a small, evenly distributed excess while keeping every image at
    // the same particle count. Characters never need to appear or disappear.
    points.sort((a, b) => a.rank - b.rank);
    points.length = count;
    points.sort((a, b) => a.y - b.y || a.x - b.x);
    return { points, columns, rows };
  }
  function atlas() {
    const canvas = document.createElement("canvas");
    canvas.width = CELL_W * ABOUT.glyphs.length;
    canvas.height = CELL_H;
    const c = canvas.getContext("2d");
    c.font = FONT;
    c.fillStyle = "#fbfbfb";
    c.textBaseline = "alphabetic";
    Array.from(ABOUT.glyphs).forEach((glyph, i) =>
      c.fillText(glyph, i * CELL_W + 2, 21),
    );
    return canvas;
  }
  class GlyphRenderer {
    constructor(canvas, count, contained = false) {
      this.contained = contained;
      this.canvas = canvas;
      this.count = count;
      this.data = new Float32Array(count * 6);
      this.atlas = atlas();
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });
      this.gl = gl;
      if (!gl) {
        this.ctx = canvas.getContext("2d");
        return;
      }
      const shader = (kind, source) => {
        const s = gl.createShader(kind);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const vertex = `#version 300 es
        precision highp float;
        in vec2 aCorner; in vec2 aPosition; in float aAngle; in float aSize; in float aGlyph; in float aShade;
        uniform vec2 uViewport; uniform vec2 uCenter; uniform float uHeight; uniform float uGlyphs;
        out vec2 vUV; out float vShade;
        void main(){
          vec2 local=(aCorner-.5)*vec2(16.,28.)*aSize;
          float cs=cos(aAngle),sn=sin(aAngle);
          vec2 rotated=vec2(cs*local.x-sn*local.y,sn*local.x+cs*local.y);
          vec2 pixel=uCenter+(aPosition+rotated)*uHeight;
          gl_Position=vec4(pixel.x/uViewport.x*2.-1.,1.-pixel.y/uViewport.y*2.,0.,1.);
          vUV=vec2((aGlyph+aCorner.x)/uGlyphs,aCorner.y);
          vShade=aShade;
        }`;
      const fragment = `#version 300 es
        precision highp float; uniform sampler2D uAtlas; uniform vec3 uInk; in vec2 vUV; in float vShade; out vec4 color;
        void main(){float coverage=texture(uAtlas,vUV).a; if(coverage<.01)discard; color=vec4(mix(uInk,vec3(.82),vShade),coverage);}`;
      const program = gl.createProgram();
      const vertexShader = shader(gl.VERTEX_SHADER, vertex),
        fragmentShader = shader(gl.FRAGMENT_SHADER, fragment);
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(program));
      this.program = program;
      gl.useProgram(program);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      this.vao = vao;
      const corners = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
        gl.STATIC_DRAW,
      );
      const corner = gl.getAttribLocation(program, "aCorner");
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      this.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      for (const [name, size, offset] of [
        ["aPosition", 2, 0],
        ["aAngle", 1, 8],
        ["aSize", 1, 12],
        ["aGlyph", 1, 16],
        ["aShade", 1, 20],
      ]) {
        const loc = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 24, offset);
        gl.vertexAttribDivisor(loc, 1);
      }
      const texture = gl.createTexture();
      this.texture = texture;
      this.corners = corners;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        this.atlas,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.uniforms = Object.fromEntries(
        ["uViewport", "uCenter", "uHeight", "uGlyphs"].map((n) => [
          n,
          gl.getUniformLocation(program, n),
        ]),
      );
      gl.uniform1i(gl.getUniformLocation(program, "uAtlas"), 0);
      gl.uniform1f(this.uniforms.uGlyphs, ABOUT.glyphs.length);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA,
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA,
      );
      const rgb = [1, 3, 5].map(
        (i) => parseInt(ABOUT.ink.slice(i, i + 2), 16) / 255,
      );
      gl.uniform3f(gl.getUniformLocation(program, "uInk"), ...rgb);
    }
    resize(width, height) {
      this.width = width;
      this.height = height;
      this.dpr = Math.min(devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(width * this.dpr);
      this.canvas.height = Math.round(height * this.dpr);
      if (this.gl)
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
    layout() {
      if (this.contained)
        return {
          cx: this.width * 0.5,
          cy: this.height * 0.5,
          height: Math.min(this.height * 0.96, this.width * 1.4),
        };
      const mobile = this.width < 760;
      return {
        cx: this.width * (mobile ? 0.5 : 0.55),
        cy: this.height * (mobile ? 0.47 : 0.5),
        height: mobile
          ? Math.min(this.height * 0.33, this.width * 0.84)
          : Math.min(this.height * 0.68, this.width * 0.46),
      };
    }
    render(particles, exit = 0) {
      const layout = this.layout(),
        shift = exit * exit * 1.8;
      if (this.gl) {
        const gl = this.gl;
        gl.useProgram(this.program);
        gl.bindVertexArray(this.vao);
        gl.clearColor(1, 1, 1, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i],
            j = i * 6;
          this.data[j] = p.x + Math.sin(i * 0.15) * exit * 0.08;
          this.data[j + 1] = p.y - shift;
          this.data[j + 2] = p.angle;
          this.data[j + 3] = p.size;
          this.data[j + 4] = p.glyph;
          this.data[j + 5] = p.shade || 0;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
        gl.uniform2f(this.uniforms.uViewport, this.width, this.height);
        gl.uniform2f(this.uniforms.uCenter, layout.cx, layout.cy);
        gl.uniform1f(this.uniforms.uHeight, layout.height);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.count);
        return;
      }
      const c = this.ctx;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.clearRect(0, 0, this.width, this.height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i],
          s = p.size * layout.height;
        c.save();
        c.translate(
          layout.cx + (p.x + Math.sin(i * 0.15) * exit * 0.08) * layout.height,
          layout.cy + (p.y - shift) * layout.height,
        );
        c.rotate(p.angle);
        c.drawImage(
          this.atlas,
          p.glyph * CELL_W,
          0,
          CELL_W,
          CELL_H,
          (-CELL_W * s) / 2,
          (-CELL_H * s) / 2,
          CELL_W * s,
          CELL_H * s,
        );
        c.restore();
      }
      c.globalCompositeOperation = "source-in";
      c.fillStyle = ABOUT.ink;
      c.fillRect(0, 0, this.width, this.height);
      c.globalCompositeOperation = "source-over";
    }
  }
  class Morph {
    constructor(clouds) {
      this.clouds = clouds;
      this.particles = clouds[0].points.map((p, i) => ({
        ...p,
        homeIndex: i,
        angle: 0,
        vx: 0,
        vy: 0,
      }));
      this.index = 0;
      this.plan = null;
    }
    stable(index) {
      this.index = index;
      this.plan = null;
      this.particles = this.clouds[index].points.map((p, i) => ({
        ...p,
        homeIndex: i,
        angle: 0,
        vx: 0,
        vy: 0,
      }));
    }
    start(index, now, duration = 3.5, intro = false) {
      const source = this.particles.map((p) => ({ ...p })),
        target = this.clouds[index].points;
      const transport =
        !this.plan && index === (this.index + 1) % this.clouds.length
          ? this.clouds[this.index].next
          : null;
      const assignment = intro
        ? Int32Array.from(source, (_, i) => i)
        : transport
          ? Int32Array.from(source, (p) => transport[p.homeIndex])
          : match(source, target);
      if (intro)
        source.forEach((p, i) => {
          p.x += Math.sin(i * 1.7) * 0.12;
          p.y = 1 + hash(i + 7) * 0.75;
          p.angle = (hash(i + 90) - 0.5) * 0.9;
        });
      this.plan = { source, target, assignment, index, start: now, duration };
      return this.plan;
    }
    update(now, dt = 1 / 60) {
      if (!this.plan) return { formed: true, index: this.index, progress: 0 };
      const plan = this.plan,
        elapsed = Math.max(0, now - plan.start),
        progress = Math.min(1, elapsed / plan.duration);
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i],
          state = sample(
            plan.source[i],
            plan.target[plan.assignment[i]],
            i,
            elapsed,
            plan.duration,
          );
        p.vx = (state.x - p.x) / Math.max(dt, 0.001);
        p.vy = (state.y - p.y) / Math.max(dt, 0.001);
        p.x = state.x;
        p.y = state.y;
        p.angle = state.rotation;
        p.size = state.size;
        p.glyph = state.glyph;
        p.shade = state.shade;
        if (progress === 1) p.homeIndex = plan.assignment[i];
      }
      if (progress === 1) {
        this.index = plan.index;
        this.plan = null;
      }
      return {
        formed: !this.plan,
        index: progress > 0.51 ? plan.index : this.index,
        progress,
      };
    }
  }
  async function prepare(chapters = ABOUT.chapters) {
    // Sort characters by measured coverage in the actual monospaced font.
    const a = atlas(),
      ac = a.getContext("2d"),
      scores = Array.from(ABOUT.glyphs).map((g, i) => {
        const pixels = ac.getImageData(i * CELL_W, 0, CELL_W, CELL_H).data;
        let score = 0;
        for (let k = 3; k < pixels.length; k += 4) score += pixels[k];
        return { g, score };
      });
    ABOUT.glyphs = scores
      .sort((a, b) => a.score - b.score)
      .map((s) => s.g)
      .join("");
    const images = await Promise.all(chapters.map((c) => image(c.image))),
      clouds = images.map((im, i) =>
        cloud(im, chapters[i].crop, ABOUT.particles, chapters[i]),
      );
    // Prepare normal loop transports before the camera starts. No matching
    // work interrupts a moving character field. Mid-flight user retargeting
    // still matches its actual current positions.
    for (let i = 0; i < clouds.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      clouds[i].next = match(
        clouds[i].points,
        clouds[(i + 1) % clouds.length].points,
      );
    }
    return clouds;
  }
  return { prepare, cloud, GlyphRenderer, Morph };
})();

const prepared = new Map();
export async function createLandingInk(canvas, options = {}) {
  const source = options.image || ABOUT.chapters[0].image;
  if (!prepared.has(source))
    prepared.set(
      source,
      AsciiArt.prepare(
        options.image
          ? [
              {
                image: source,
                crop: [0, 0, 1, 1],
                contrast: 1.1,
                midpoint: 151,
              },
            ]
          : ABOUT.chapters,
      ).catch((error) => {
        prepared.delete(source);
        throw error;
      }),
    );
  const clouds = await prepared.get(source);
  const renderer = new AsciiArt.GlyphRenderer(
    canvas,
    ABOUT.particles,
    options.contained,
  );
  const morph = new AsciiArt.Morph(clouds);
  let frame = 0,
    disposed = false,
    visible = false,
    clock = 0,
    previous = 0,
    scene = 0,
    entered = false;
  function draw(time) {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const dt = previous ? Math.min((time - previous) / 1000, 0.05) : 0;
    previous = time;
    const motionDt = dt * 1.5;
    clock += motionDt;
    morph.update(clock, motionDt || 1 / 60);
    renderer.render(morph.particles);
    if (morph.plan) frame = requestAnimationFrame(draw);
  }
  function request() {
    if (!disposed && visible && !document.hidden && !frame)
      frame = requestAnimationFrame(draw);
  }
  function visibility() {
    previous = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else request();
  }
  document.addEventListener("visibilitychange", visibility);
  return {
    resize(width, height) {
      renderer.resize(width, height);
      request();
    },
    setVisible(value, animate = true) {
      if (value && !entered) {
        entered = true;
        morph.stable(scene);
        if (animate) morph.start(scene, clock, 3.8, true);
      }
      visible = value;
      previous = 0;
      if (!visible) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else request();
    },
    setScene(index, animate = true) {
      if (disposed) return;
      if (index !== scene) {
        scene = index;
        if (animate) morph.start(index, clock, 2.6);
        else morph.stable(index);
      } else if (!animate) morph.stable(index);
      request();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
      const gl = renderer.gl;
      if (gl) {
        gl.deleteBuffer(renderer.buffer);
        gl.deleteBuffer(renderer.corners);
        gl.deleteTexture(renderer.texture);
        gl.deleteVertexArray(renderer.vao);
        gl.deleteProgram(renderer.program);
      }
    },
  };
}
