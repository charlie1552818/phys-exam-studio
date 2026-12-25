import{c}from"./index-gkHgOQGL.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const A=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m15 9-6 6",key:"1uzhvr"}],["path",{d:"m9 9 6 6",key:"z0biqf"}]],b=c("circle-x",A);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const T=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]],w=c("history",T);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const O=[["path",{d:"m18 14 4 4-4 4",key:"10pe0f"}],["path",{d:"m18 2 4 4-4 4",key:"pucp1d"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22",key:"1ailkh"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2",key:"km57vx"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45",key:"os18l9"}]],C=c("shuffle",O),v=/以上|上述|其余|均正确|均不正确|都不正确|全对|全错|([A-D]\s*[、和与及或]\s*[A-D])|选项\s*[A-D]/,E=/^(正确|错误|对|错|T|F|True|False)$/i,d="phys-exam-studio-shuffle-salt-v1";function F(){try{const t=window.sessionStorage.getItem(d);if(t&&/^\d+$/.test(t))return Number(t);const e=Math.floor(Math.random()*899999)+1e5;return window.sessionStorage.setItem(d,String(e)),e}catch{return 135791}}function I(t){let e=2166136261;for(let n=0;n<t.length;n+=1)e^=t.charCodeAt(n),e=Math.imul(e,16777619)>>>0;return e>>>0}function $(t){let e=t>>>0;return()=>{e=e+1831565813>>>0;let n=Math.imul(e^e>>>15,1|e);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}function L(t,e){return!(t.length<2||e==="判断题"||t.length===2&&t.every(n=>E.test(n.trim()))||t.some(n=>v.test(n)))}const N=["A","B","C","D","E","F","G","H"];function H(t,e,n,p,y,S,m,g){const k=t.map(n),_=L(k,g);let r=[...t],h=!1;if(_){const a=I(`${p}|r=${y}|n=${S}|s=${m}`),l=$(a);for(let s=r.length-1;s>0;s-=1){const o=Math.floor(l()*(s+1)),M=r[s];r[s]=r[o],r[o]=M}if(r.every((s,o)=>e(s)===e(t[o]))&&r.length>=2){const s=1+a%(r.length-1);r=[...r.slice(s),...r.slice(0,s)]}h=!r.every((s,o)=>e(s)===e(t[o]))}const f={},u={};return{entries:r.map((a,l)=>{const i=e(a),s=N[l]??i;return f[i]=s,u[s]=i,{item:a,originalKey:i,displayKey:s}}),isShuffled:h,origToDisplay:f,displayToOrig:u}}export{b as C,w as H,C as S,H as b,F as g};
