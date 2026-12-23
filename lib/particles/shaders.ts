const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

export const NOTHING = `${HEAD}void main(){}`;

/** One step of time. Every particle is on a spring to its seat, which is somewhere between
 *  shape A and shape B depending on how far the page has scrolled between them. */
export const STEP = `${HEAD}
layout(location=0) in vec4 body;   // x, y, z, light
layout(location=1) in vec4 speed;  // x, y, z
layout(location=2) in vec4 paint;  // r, g, b
layout(location=3) in float seed;
layout(location=4) in vec4 seatA; layout(location=5) in vec4 tintA;
layout(location=6) in vec4 seatB; layout(location=7) in vec4 tintB;
uniform float time, dt, travel, snap, zoom, aspect;
uniform mat3 turnA, turnB, eye;
uniform vec4 placeA, placeB;       // x, y, kind, brightness
uniform vec3 cursor;               // x, y, strength
uniform vec2 frame;
uniform sampler2D film;
out vec4 bodyNext; out vec4 speedNext; out vec4 paintNext;

struct Seat { vec3 at; float light; vec3 tint; };

vec3 swirl(vec3 p) {
  return vec3(sin(p.y*5.+seed*40.+time), cos(p.x*4.+seed*31.+time*.6), sin(p.x*5.-seed*50.+time*.7));
}
float bar(float x, float z, float t) {
  float a = .5+.5*sin(x*3.1+t*1.1+z*1.3), b = .5+.5*sin(x*7.3-t*1.7+z*2.1), c = .5+.5*sin(x*15.-t*2.4+z*5.);
  return .06+1.15*a*(.35+.65*b)*(.45+.55*c);
}
Seat settle(vec4 seat, vec4 tint, mat3 turn, vec4 place, float lead) {
  vec3 p = seat.xyz, c = tint.rgb;
  float l = seat.w*place.w;
  int kind = int(place.z+.5);
  if (kind == 1) {
    vec2 q = clamp((p.xy*vec2(1.,-1.)+1.)*.5, .004, .996);
    c = pow(textureLod(film, (frame+q)/vec2(20.,15.), 0.).rgb, vec3(1.5))*1.25;
  } else if (kind == 2) {
    p.y = p.y*bar(p.x, p.z, time+lead)-.5;
  } else if (kind == 3) {
    p.y = .1*sin(p.x*1.7+time*.5+p.z)+.07*sin(p.z*2.6-time*.42+p.x*.8)+.04*sin(p.x*4.1-p.z*3.3+time*.7);
    l *= .45+3.2*max(0., p.y+.06);
  } else if (kind == 5) {
    if (tint.a > 0.) {
      p = eye*p;
      float w = max(0., 1.-(p.x/1.2)*(p.x/1.2));
      l *= step(p.y, .56*pow(w, .85))*step(-.44*pow(w, .95), p.y)*step(0., p.z);
    }
  }
  if (tint.a > 0. && kind != 5) {
    // Light travels along paths; a ridge is swept by one slow pass instead.
    float d = fract(time*(kind == 4 ? .16 : .3)-(tint.a*255.-1.)/254.+.5)-.5, w = exp(-d*d*(kind == 4 ? 900. : 130.));
    c = mix(c, vec3(1.), w*.9); l *= 1.+w*1.1;
  }
  p = turn*p;
  // Placed after perspective, so a shape at the side is seen straight on.
  p.xy += place.xy*vec2(aspect, 1.)*(4.-p.z)/(4.*zoom);
  return Seat(p, l, c);
}
void main() {
  float d = smoothstep(seed*.45, seed*.45+.55, travel), loose = d*(1.-d)*4.;
  // A spring trails a moving seat by 2/k seconds, so the fast ones are asked for that much early.
  float k = mix(4.2, 8.5, fract(seed*7.31)), lead = 2./(3.*k);
  Seat a = settle(seatA, tintA, turnA, placeA, lead), b = settle(seatB, tintB, turnB, placeB, lead);
  vec3 goal = mix(a.at, b.at, d)+loose*.42*swirl(a.at);
  float light = mix(a.light, b.light, d);
  vec3 tint = mix(a.tint, b.tint, d), gap = goal-body.xyz;
  // Far from home they wander; close to it the spring stiffens, so every shape comes out sharp.
  float far = length(gap);
  bool bars = int(placeB.z+.5) == 2;
  k *= mix(3., 1., smoothstep(bars ? .3 : .04, bars ? .7 : .3, far));
  vec3 push = swirl(body.xyz)*clamp(far-.12, 0., 1.)*k*k*.4;
  vec2 away = body.xy-cursor.xy;
  push.xy += away*exp(-dot(away, away)*26.)*cursor.z*1100.;
  // The exact motion of a critically damped spring, which holds at any frame rate.
  vec3 v = speed.xyz+push*dt, w = (v-gap*k)*dt;
  float settleBy = exp(-k*dt);
  vec3 p = goal+(w-gap)*settleBy;
  v = (v-k*w)*settleBy;
  float fade = 1.-exp(-dt*(int(placeB.z+.5) == 1 ? 24. : 9.));
  bodyNext = vec4(mix(p, goal, snap), mix(mix(body.w, light, fade), light, snap));
  speedNext = vec4(v*(1.-snap), 0.);
  paintNext = vec4(mix(mix(paint.rgb, tint, fade), tint, snap), 1.);
}`;

export const POINT_VERTEX = `${HEAD}
layout(location=0) in vec4 body;
layout(location=1) in vec4 speed;
layout(location=2) in vec4 paint;
layout(location=3) in float seed;
uniform float time, zoom, aspect, unit, size, back;
out vec3 tint; out float glow;
void main() {
  float near = 4./max(.6, 4.-body.z), spark = step(.985, seed)*pow(.5+.5*sin(time*1.4+seed*900.), 8.);
  vec2 q = body.xy*near*zoom;
  gl_Position = vec4(q.x/aspect, q.y, -body.z*.1, 1.);
  float front = smoothstep(-1., 1., body.z);
  glow = body.w*mix(back, 1., front)*.95+spark*min(1., body.w*2.);
  tint = paint.rgb+spark*.6;
  gl_PointSize = (mix(1.45+seed*1.2, size, smoothstep(2., 3.2, size))+spark*2.2)*unit*near;
}`;

export const POINT_FRAGMENT = `${HEAD}
in vec3 tint; in float glow; out vec4 colour;
void main() {
  vec2 q = gl_PointCoord-.5;
  float a = exp(-dot(q, q)*11.)*glow*.72;
  colour = vec4(tint*a, a);
}`;

export const SCREEN = `${HEAD}
void main() { vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1., 1., 1.); }`;

/** Slow smoke. Drawn small and stored as a square root, which keeps the dark end smooth. */
export const SMOKE = `${HEAD}
uniform vec2 size; uniform float time, drift; uniform vec3 hue; out vec4 colour;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y); }
float cloud(vec2 p) { float a = .5, v = 0.; for (int i = 0; i < 5; i++) { v += a*noise(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p; a *= .5; } return v; }
void main() {
  vec2 p = (gl_FragCoord.xy-.5*size)/size.y;
  vec2 q = vec2(cloud(p*1.4+time*.03), cloud(p*1.4+7.-time*.025));
  float v = cloud(p*1.7+q*2.2+vec2(0., drift));
  vec3 c = vec3(.010, .018, .042)+hue*pow(smoothstep(.36, .80, v), 1.7)*.95;
  c *= 1.-.5*smoothstep(.3, 1.2, length(p*vec2(.7, 1.)));
  colour = vec4(sqrt(c), 1.);
}`;

export const SMOKE_TO_SCREEN = `${HEAD}
uniform sampler2D smoke; uniform vec2 size; out vec4 colour;
void main() {
  vec3 c = texture(smoke, gl_FragCoord.xy/size).rgb;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453)-.5;
  colour = vec4(c*c+grain/200., 1.);
}`;
