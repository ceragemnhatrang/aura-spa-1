/* Переливающаяся сфера из частиц в нижней части сайта: реагирует на мышь и палец. */
(function () {
  "use strict";
  var canvas = document.getElementById("erosion");
  var box = document.getElementById("glow");
  var gl = canvas && canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) { if (canvas) canvas.remove(); return; }

  var VERT = [
    "attribute vec3 aPos; attribute float aSeed;",
    "uniform float uTime, uAspect, uRadius, uDpr;",
    "uniform vec2 uMouse, uRot;",
    "varying vec4 vColor;",
    "float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }",
    "float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);",
    "  float a=hash(i), b=hash(i+vec3(1,0,0)), c=hash(i+vec3(0,1,0)), d=hash(i+vec3(1,1,0));",
    "  float e=hash(i+vec3(0,0,1)), g=hash(i+vec3(1,0,1)), h=hash(i+vec3(0,1,1)), k=hash(i+vec3(1,1,1));",
    "  return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y), mix(mix(e,g,f.x),mix(h,k,f.x),f.y), f.z); }",
    "void main(){",
    "  float t = uTime;",
    "  float n = noise(aPos*2.1 + vec3(0.0, t*0.16, t*0.1));",
    "  float m = noise(aPos*4.6 - vec3(t*0.22, 0.0, t*0.13));",
    "  float er = smoothstep(0.52, 0.86, n*0.7 + m*0.3);",
    "  vec3 p = aPos * (1.0 + (n-0.5)*0.34 + er*(0.12 + aSeed*0.5));",
    "  float cy=cos(uRot.x), sy=sin(uRot.x), cx=cos(uRot.y), sx=sin(uRot.y);",
    "  p = vec3(cy*p.x + sy*p.z, p.y, -sy*p.x + cy*p.z);",
    "  p = vec3(p.x, cx*p.y - sx*p.z, sx*p.y + cx*p.z);",
    "  float persp = 1.0/(1.0 - p.z*0.22);",
    "  vec2 q = p.xy * uRadius * persp;",
    "  vec2 pos = vec2(q.x/uAspect, q.y);",
    "  vec2 d = (pos - uMouse) * vec2(uAspect, 1.0);",
    "  float near = smoothstep(0.6, 0.0, length(d));",
    "  pos += normalize(d + 0.0001) * near * near * 0.16 * vec2(1.0/uAspect, 1.0);",
    "  gl_Position = vec4(pos, 0.0, 1.0);",
    "  gl_PointSize = (1.7 + aSeed*2.2 + near*3.0) * persp * uDpr;",
    "  float wave = 0.5 + 0.5*sin(t*0.7 + aPos.y*3.0 + aPos.x*2.0 + n*5.0);",
    "  vec3 aqua = vec3(0.52,0.98,0.90), pearl = vec3(1.0,1.0,1.0), sky = vec3(0.55,0.83,1.0), rose = vec3(1.0,0.80,0.86);",
    "  vec3 col = mix(sky, aqua, smoothstep(0.15,0.6,wave));",
    "  col = mix(col, pearl, smoothstep(0.72,1.0,wave));",
    "  col = mix(col, rose, near*0.75);",
    "  float a = (0.22 + 0.5*smoothstep(-0.8,0.9,p.z)) * (1.0 - er*0.5);",
    "  vColor = vec4(col, min(1.0, a + near*0.45));",
    "}"
  ].join("\n");
  var FRAG = [
    "precision mediump float; varying vec4 vColor;",
    "void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.12, r) * vColor.a;",
    "  gl_FragColor = vec4(vColor.rgb * a, a); }"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }

  var u = {}, count;
  function init() {
    var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);

    count = window.innerWidth < 760 ? 6000 : 14000;
    var data = new Float32Array(count * 4), golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < count; i++) {
      var y = 1 - (i / (count - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
      data.set([Math.cos(th) * r, y, Math.sin(th) * r, (i * 0.7548776662) % 1], i * 4);
    }
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, "aPos"), aSeed = gl.getAttribLocation(prog, "aSeed");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 16, 12);
    ["uTime", "uAspect", "uRadius", "uDpr", "uMouse", "uRot"].forEach(function (n) {
      u[n] = gl.getUniformLocation(prog, n);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }
  if (!init()) { canvas.remove(); return; }

  var W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  var target = { x: -5, y: -5 }, mouse = { x: -5, y: -5 };
  function point(x, y) {
    var r = canvas.getBoundingClientRect();
    target.x = ((x - r.left) / W) * 2 - 1;
    target.y = 1 - ((y - r.top) / H) * 2;
  }
  function away() { target.x = target.y = -5; }
  box.addEventListener("pointermove", function (e) { point(e.clientX, e.clientY); }, { passive: true });
  box.addEventListener("pointerdown", function (e) { point(e.clientX, e.clientY); }, { passive: true });
  box.addEventListener("touchmove", function (e) { point(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  box.addEventListener("touchend", away, { passive: true });
  box.addEventListener("pointerleave", away);

  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var start = performance.now(), raf = 0, visible = !window.IntersectionObserver;

  function frame(now) {
    raf = 0;
    if (!visible) return;
    var t = still.matches ? 4 : (now - start) / 1000;
    mouse.x += (target.x - mouse.x) * 0.09;
    mouse.y += (target.y - mouse.y) * 0.09;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uAspect, W / H);
    gl.uniform1f(u.uRadius, Math.min(W, H) * 0.82 / H);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform2f(u.uMouse, mouse.x, mouse.y);
    var mx = mouse.x < -4 ? 0 : mouse.x, my = mouse.y < -4 ? 0 : mouse.y;
    gl.uniform2f(u.uRot, t * 0.09 + mx * 0.55, 0.25 - my * 0.4);
    gl.drawArrays(gl.POINTS, 0, count);
    if (!still.matches && !document.hidden) queue();
  }
  function queue() { if (!raf) raf = requestAnimationFrame(frame); }

  window.addEventListener("resize", function () { resize(); queue(); });
  document.addEventListener("visibilitychange", queue);
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
  canvas.addEventListener("webglcontextrestored", function () { init(); resize(); queue(); });
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; queue(); }).observe(box);
  }
  resize();
  queue();
})();
