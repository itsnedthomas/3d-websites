import * as THREE from 'three';
import { drawTexture } from './materials';

/** What plays on the big screen: a painted sunrise that never repeats, or a slide. */
export const filmMaterial = () =>
  new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      on: { value: 0 },
      slide: { value: 0 },
      page: {
        value: drawTexture(1920, 804, (g, w, h) => {
          g.fillStyle = '#f6f1e7';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#5a6b46';
          g.fillRect(0, 0, 26, h);
          g.fillStyle = '#2e2b26';
          g.font = '500 118px "New York",Georgia,serif';
          g.fillText('What our guests', 150, 250);
          g.fillText('asked for this year', 150, 385);
          g.fillStyle = '#7a7368';
          g.font = '400 40px -apple-system,sans-serif';
          g.fillText('Annual Planning Day', 154, 480);
          [180, 260, 235, 340, 430].forEach((v, i) => {
            g.fillStyle = ['#c9d0b8', '#b3bd9c', '#97a47c', '#77875c', '#5a6b46'][i];
            g.beginPath();
            g.roundRect(1290 + i * 104, 640 - v, 76, v, 10);
            g.fill();
          });
        }),
      },
    },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
    varying vec2 u; uniform float time, on, slide; uniform sampler2D page;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float layers(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 6; i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
    void main(){
      vec2 p = vec2(u.x*2.39, u.y); float t = time*.035; vec2 sun = vec2(1.55 - sin(t)*.12, .56); float d = distance(p, sun);
      vec3 c = mix(vec3(.98,.60,.30), vec3(.13,.24,.42), smoothstep(.28, 1.02, u.y));
      c += vec3(1.3,.72,.32)*exp(-d*3.6)*.9 + smoothstep(.062, .052, d)*vec3(2.2,1.7,1.1);
      float cloud = layers(vec2(p.x*1.6 + t*2., u.y*5.)); c = mix(c, vec3(1.1,.62,.44), smoothstep(.48,.78,cloud)*smoothstep(.45,.8,u.y)*.7);
      for(int i = 0; i < 5; i++){ float k = float(i);
        float y = .52 - k*.095 + (layers(vec2(p.x*(1.1+k*.35) + k*9. + t*(1.+k*1.4), k)) - .5)*(.34 - k*.03);
        vec3 hill = mix(vec3(.80,.46,.32), vec3(.035,.05,.075), (k+.6)/4.6) + vec3(.6,.3,.1)*exp(-d*2.4)*(1.-k/5.)*.6;
        c = mix(c, hill, smoothstep(y+.004, y-.004, u.y)); }
      float bird = 0.; for(int i = 0; i < 5; i++){ float k = float(i); vec2 b = (p - vec2(mod(.3+k*.07+time*.025, 2.6), .74+sin(k*3.)*.03+sin(time*.4+k)*.008))*60.; bird += smoothstep(.25,.1,abs(b.y-abs(b.x)*(.4+.3*sin(time*7.+k*2.))))*step(abs(b.x),1.); }
      c = mix(c, vec3(.05), clamp(bird,0.,1.)*.8); c = mix(c*.95, texture2D(page, u).rgb*.92, slide);
      gl_FragColor = vec4(mix(vec3(.25), c, on)*mix(.6, 1.25, on), 1.);
    }`,
  });
