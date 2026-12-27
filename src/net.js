import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pointDelay } from './replay.js'

// The tape is 1.55 m at each post and 1.524 m in the middle. Keep the
// bottom hem on the court and the tie points fixed as the mesh flexes.
const vertexShader = `
  varying vec2 cloth;
  varying float light;
  uniform vec4 impact;
  void main() {
    cloth = uv;
    float x = position.x;
    float v = uv.y;
    float tension = 4.0 * uv.x * (1.0-uv.x);
    float fold = sin(7.8*x + 1.1*v) + 0.48*sin(15.0*x - v);
    vec3 p = vec3(x, 1.55*v - tension*v*(0.026 + 0.005*fold*(1.0-v)), 0.0);
    float slack = tension*(1.0-v);
    p.z += slack * (0.024*fold + 0.10*v);
    p.x += 0.010*slack*sin(4.6*x + 5.1*v);
    light = 0.89 + 0.13*cos(5.4*x + v) + 0.12*fold*slack + 0.24*pow(abs(x)/3.08, 4.0);
    // The shuttle pushes a local pocket into the strings. Dampen the
    // travelling wave towards both bindings without moving the posts.
    if (impact.w != 0.0) {
      float r = length(p.xy-impact.xy);
      float t = max(0.0, impact.z-r*0.089);
      float wave = sin(t*32.0)*exp(-7.5*t-1.7*r);
      float flex = min(1.0, 5.0*tension)*min(1.0, 14.0*v*(1.0-v));
      p.z += impact.w * 0.30 * wave * flex;
      light += 0.35*wave;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
  }
`

// Integrate a thread across the footprint of a pixel. Blend to a coarser
// weave when individual strands get too small to resolve on the phone.
const fragmentShader = `
  varying vec2 cloth;
  varying float light;
  uniform vec3 dye;
  float weave(vec2 cells, vec2 footprint) {
    vec2 d = abs(fract(cells + 0.5)-0.5);
    vec2 radius = clamp(footprint*0.226, vec2(0.048), vec2(0.10));
    vec2 thread = clamp((radius+footprint*0.5-d)/footprint,0.0,1.0);
    thread = min(thread,2.0*radius/footprint);
    float knot = 1.0-smoothstep(0.054,0.095+footprint.x*0.45,length(d));
    return min(1.0,thread.x + thread.y - thread.x*thread.y + knot*0.33);
  }
  void main() {
    vec2 metres = cloth*vec2(6.16,1.55);
    vec2 px = max(fwidth(metres),vec2(0.0001));
    vec2 cells = cloth*vec2(144.0,36.0);
    vec2 footprint = max(fwidth(cells),vec2(0.001));
    float size = max(footprint.x,footprint.y);
    float mesh = mix(weave(cells,footprint),weave(cells*0.5,footprint*0.5),
                     smoothstep(0.22,0.47,size));
    if (size < 0.20)
      mesh = mix(weave(cells*2.0,footprint*2.0),mesh,smoothstep(0.10,0.20,size));

    // Rounded piping with a stitched inset on each of the four hems.
    float edge = min(metres.x,6.16-metres.x);
    bool top = cloth.y>0.5;
    float end = top ? 1.55-metres.y : metres.y;
    float width = top ? 0.072 : 0.035;
    bool side = edge-0.044 < end-width;
    if (side) width = 0.044;
    float dist = side ? edge : end;
    float pixel = side ? px.x : px.y;
    float along = side ? metres.y : metres.x;
    float binding = 1.0-smoothstep(width-0.5*pixel,width+0.5*pixel,dist);
    float u = clamp(dist/width,0.0,1.0);
    float roll = 0.57+0.43*sin(3.14159*u)+0.49*exp(-65.0*(u-0.16)*(u-0.16));
    float stitch = abs(dist-width+0.010);
    float dash = 0.6+0.4*cos(along*330.0);
    float seam = (1.0-smoothstep(0.001,0.002+pixel*0.55,stitch))*min(1.0,0.006/pixel);
    float sheen = max(0.0,1.0-u*6.0);
    vec3 tape = dye*roll*light + vec3(0.34*sheen + 0.18*seam*dash);
    vec3 strands = dye * (0.81*light + 0.24*mesh);
    gl_FragColor = vec4(mix(strands,tape,binding),mix(mesh*0.91,1.0,binding));
    #include <colorspace_fragment>
  }
`

// All the metal eyelets and cord loops share a single draw call.
function fasteners() {
  const parts = []
  const ring = new T.TorusGeometry(0.012, 0.0038, 5, 12)
  for (const sign of [-1, 1]) {
    const x = sign * 3.056
    for (const y of [0.11, 0.46, 0.81, 1.16, 1.51]) {
      parts.push(ring.clone().translate(x, y, 0))
      const path = new T.CatmullRomCurve3(
        [
          new T.Vector3(x, y, 0),
          new T.Vector3(sign * 3.095, y - 0.006, 0.024),
          new T.Vector3(sign * 3.14, y, 0.032),
          new T.Vector3(sign * 3.16, y + 0.006, 0),
          new T.Vector3(sign * 3.14, y, -0.032),
          new T.Vector3(sign * 3.095, y - 0.006, -0.024),
        ],
        true,
      )
      parts.push(new T.TubeGeometry(path, 18, 0.0043, 5, true))
    }
  }
  return new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ color: 0xe7d5a9 }))
}

export function courtNet(scene) {
  const dye = new T.Color()
  const impact = new T.Vector4(0, 0, 0, 0)
  const cloth = new T.Mesh(
    new T.PlaneGeometry(6.16, 1.55, 96, 24),
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { dye: { value: dye }, impact: { value: impact } },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    }),
  )
  cloth.renderOrder = 2
  const frame = new T.Group()
  frame.add(cloth, fasteners())
  scene.add(frame)
  let lastColor
  return (game, venue, color) => {
    frame.scale.x = venue === 3 ? 3.16 / 3.13 : 1
    if (color !== lastColor) {
      dye.setHex(color)
      lastColor = color
    }
    const t = pointDelay - game.timer
    if (game.phase === 'point' && game.reason === 'net' && t >= 0 && t < 0.7)
      impact.set(game.pos.x / frame.scale.x, game.pos.y, t, game.receiver ? -1 : 1)
    else impact.w = 0
  }
}
