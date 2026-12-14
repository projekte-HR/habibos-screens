/* Bewegtes Feuer am Rand, live berechnet (WebGL). Liegt HINTER den Karten, verdeckt also nie Text.
   ponytail: 640x360 bei 30 fps fuer schwache TV-Sticks; FIRE_W erhoehen, wenn die Geraete mehr schaffen. */
function startFire(canvas, animate) {
  var FIRE_W = 640, FIRE_H = 360;
  canvas.width = FIRE_W; canvas.height = FIRE_H;
  var gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return false;

  var vert = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var frag = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH", "precision highp float;", "#else", "precision mediump float;", "#endif",
    "uniform float t;",
    "float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    "  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){return (noise(p)+.5*noise(p*2.03)+.25*noise(p*4.01))/1.75;}",
    "float tongue(float d,float h,float n){return clamp(1.-d/(h*(.22+2.9*max(n-.32,0.))),0.,1.);}",
    "void main(){",
    "  vec2 p=gl_FragCoord.xy*3.;",                        // auf 1920x1080 rechnen
    "  float l=p.x, r=1920.-p.x, b=p.y, u=1080.-p.y;",
    "  if(min(min(l,r),min(b,u))>230.){gl_FragColor=vec4(0.);return;}",
    "  vec2 q=vec2(p.x/62., p.y/115.-t*1.9);",             // Flammen steigen nach oben
    "  float w=fbm(q*.7+vec2(3.1,-t*.7));",
    "  float n=fbm(q+vec2((w-.5)*1.8,w));",
    "  float i=tongue(b,125.,n);",
    "  i=max(i,tongue(min(l,r),68.,n));",
    "  i=max(i,tongue(u,36.,n));",
    "  i*=.55+.9*fbm(vec2(p.x/24.,p.y/44.-t*4.2));",       // feines Zuengeln
    "  i=clamp(i,0.,1.);",
    "  vec3 c=mix(vec3(.45,0.,0.),vec3(.92,.19,0.),smoothstep(.05,.32,i));",
    "  c=mix(c,vec3(1.,.48,.02),smoothstep(.28,.55,i));",
    "  c=mix(c,vec3(1.,.78,.18),smoothstep(.55,.82,i));",
    "  c=mix(c,vec3(1.,.95,.70),smoothstep(.82,1.,i));",
    "  float a=smoothstep(.02,.34,i);",
    "  vec2 g=vec2(p.x+sin(p.y/60.+t*2.)*9., p.y-t*95.)/64.;",   // Funken
    "  vec2 id=floor(g), o=fract(g)-.5-(vec2(hash(id+7.),hash(id+19.))-.5)*.7;",
    "  float s=step(.90,hash(id))*smoothstep(.09,.02,length(o))*(1.-smoothstep(50.,220.,min(min(l,r),b)));",
    "  gl_FragColor=vec4(c*a+vec3(1.,.62,.15)*s, max(a,s));",
    "}"].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
  }
  var prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  var t = gl.getUniformLocation(prog, "t");

  // Zeit aus der Systemuhr: alle TVs zeigen dasselbe Feuer
  function draw() { gl.uniform1f(t, (Date.now() % 600000) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  var last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 31) return;
    last = now; draw();
  }
  if (animate) requestAnimationFrame(loop); else draw();
  return true;
}
