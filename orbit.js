(()=>{
 const canvas=document.querySelector('#orbit'),hero=document.querySelector('.hero')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if(!canvas||!hero||reduced.matches||matchMedia('(max-width:800px), (pointer:coarse)').matches)return
 const g=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'})
 if(!g)return
 const ext=g.getExtension('WEBGL_debug_renderer_info')
 if(ext&&/swiftshader|llvmpipe|software/i.test(g.getParameter(ext.UNMASKED_RENDERER_WEBGL)))return
 const program=g.createProgram()
 function attach(type,src){
 const shader=g.createShader(type);g.shaderSource(shader,src);g.compileShader(shader)
 if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
 g.attachShader(program,shader)
 }
 attach(g.VERTEX_SHADER,'attribute vec2 pos;varying vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,0.,1.);}')
 attach(g.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;
 uniform sampler2D seed;
 uniform float time;
 uniform vec2 tilt;
 float noise(vec2 p){return texture2D(seed,(p+.5)/256.).r;}
 float detail(vec2 p){
 return .43*noise(p)+.26*noise(p*2.08)+.15*noise(p*4.12)+.096*noise(p*8.46)+.064*noise(p*17.62);
 }
 float stars(vec2 p,float zoom){
 vec2 cell=p*zoom, id=floor(cell);
 float h=noise(id*2.0);
 vec2 center=vec2(noise(id+89.),noise(id-12.));
 float d=distance(fract(cell),center);
 return step(.938,h)*pow(h,22.)*(.65*exp(-d*41.)+.12*exp(-d*11.));
 }
 vec3 fire(float a){
 return vec3(1.-exp(-a*1.6),1.-exp(-a*.57),1.-exp(-a*.24));
 }
 float layer(float v,float a,float speed){
 float rot=a*4.0+time*speed+v*.74;
 vec2 p=vec2(v*18.,rot);
 float f=detail(p+vec2(.65*noise(p*.23),0.));
 float fine=noise(vec2(v*196.+f*4.,rot*1.9));
 return .10+2.6*f*f*(.32+fine*1.4);
 }
 void main(){
 vec2 p=uv*vec2(4.05,3.04);
 float angle=.31+tilt.x*.094+.018*sin(time*.8);
 float c=cos(angle),s=sin(angle);
 p=mat2(c,-s,s,c)*p;
 float r=length(p),a=atan(p.y,p.x);
 vec2 bend=p*(1.-.53/max(.41,r*r));
 float clouds=detail(bend*vec2(2.,3.2)+vec2(19.,time*.025));
 vec3 base=vec3(.012,.017,.029);
 vec3 col=base+vec3(.09,.17,.29)*exp(-abs(p.y+.6+clouds*.65)*.94)*pow(clouds*1.45,3.);
 col+=vec3(.7,.82,1.)*(stars(bend+tilt*.031,14.)+stars(bend*1.1+tilt*.066,35.)*.78+stars(bend+tilt*.09,66.)*.45);
 col+=vec3(.26,.102,.045)*exp(-abs(p.y)*1.7)*clouds;
 float h=.125+.06*tilt.y+.014*sin(time*.54);
 float x=p.x,y=p.y;
 float Doppler=.94+.30*clamp(-x,-1.,1.);
 float front=length(vec2(x,y/h));
 float inner=1.57;
 float v=max(0.,front-inner);
 float f=layer(log(1.+v),atan(y/h,x),-.6);
 float disk=smoothstep(inner-.055,inner+.16,front)*exp(-.64*v)*smoothstep(.0,.08,-y);
 float innerGlow=exp(-abs(front-inner)*2.1)*smoothstep(.0,.1,-y);
 float mid=exp(-abs(y)*8.2)*smoothstep(1.,2.,abs(x));
 float arch=length(vec2(x,y/(mix(.93,1.14,smoothstep(-.19,.19,y)))));
 float offset=arch-1.0;
 float warp=layer(log(1.+abs(offset)*2.),a,.32);
 float arc=exp(-abs(offset)*5.5)*smoothstep(-.032,.04,offset);
 float back=arc*warp*(mix(.28,1.1,smoothstep(-.18,.18,y)));
 float photon=exp(-abs(r-.993)*115.);
 float rim=exp(-abs(r-.993)*10.);
 float bloom=exp(-abs(r-1.)*2.3);
 vec3 horizon=vec3(.006,.007,.012);
 col=mix(horizon,col,smoothstep(.988,1.15,r));
 float lum=(.58*back+1.6*photon+.32*rim+.17*bloom+mid*.9)*Doppler;
 lum+=disk*(f*1.7+.23)*Doppler+innerGlow*.26;
 lum+=.13*exp(-abs(y+.28)*4.)*exp(-abs(x)*.32);
 col+=fire(lum);
 col+=vec3(.11,.18,.27)*rim*smoothstep(-.3,.96,-y);
 col+=vec3(.13,.21,.38)*pow(clouds,3.)*smoothstep(.95,1.22,r);
 col*=1.-.65*smoothstep(.49,1.12,length(uv*vec2(.79,1.)));
 col+=.035*(noise(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,1.);
 }`)
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))return
 g.useProgram(program)
 const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b)
 g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW)
 const idx=g.getAttribLocation(program,'pos')
 g.enableVertexAttribArray(idx);g.vertexAttribPointer(idx,2,g.FLOAT,false,0,0)
 const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex)
 let h=95
 const pixels=Uint8Array.from({length:65536},()=>{h=(h*16807)%2147483647;return h%256})
 g.texImage2D(g.TEXTURE_2D,0,g.LUMINANCE,256,256,0,g.LUMINANCE,g.UNSIGNED_BYTE,pixels)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
 const tm=g.getUniformLocation(program,'time'),tilt=g.getUniformLocation(program,'tilt')
 let nx=0,ny=0,x=0,y=0,last=-100,frame,visible=true,start=performance.now()
 function resize(){
 let width=Math.min(innerWidth<760?760:1480,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.45)))
 canvas.width=width;canvas.height=Math.round(width*.75);g.viewport(0,0,width,canvas.height)
 }
 function render(t){
 if(scrollY>innerHeight*.34)return;
 if(t-last>=32){
 last=t;x+=(nx-x)*.095;y+=(ny+Math.min(1,scrollY/innerHeight)-y)*.10
 g.uniform1f(tm,(t-start)*.00072);g.uniform2f(tilt,x,y);g.drawArrays(g.TRIANGLES,0,3)
 canvas.style.opacity='1'
 }
 frame=requestAnimationFrame(render)
 }
 function update(){
 cancelAnimationFrame(frame)
 if(!reduced.matches&&visible&&!document.hidden)frame=requestAnimationFrame(render)
 }
 resize()
 addEventListener('scroll',()=>{if(scrollY<=innerHeight*.34&&last<performance.now()-90)update()},{passive:true})
 hero.addEventListener('pointermove',ev=>{nx=ev.clientX/innerWidth-.5;ny=ev.clientY/innerHeight-.5})
 hero.addEventListener('pointerleave',()=>{nx=ny=0})
 addEventListener('resize',resize)
 canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);canvas.style.opacity=0})
 document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(hero)
 update()
})()

