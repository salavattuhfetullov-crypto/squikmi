(()=>{
 const canvas=document.querySelector('#orbit'),hero=document.querySelector('.hero')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if(!canvas||!hero||reduced.matches)return
 const mobile=matchMedia('(max-width:800px), (pointer:coarse)').matches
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
 return .52*noise(p)+.29*noise(p*2.08)+.19*noise(p*4.12);
 }
 float stars(vec2 p,float zoom){
 vec2 cell=p*zoom, id=floor(cell);
 float h=noise(id*2.0);
 vec2 center=vec2(noise(id+89.),noise(id-12.));
 float d=distance(fract(cell),center);
 return step(.938,h)*pow(h,22.)*(.65*exp(-d*41.)+.12*exp(-d*11.));
 }
 vec3 fire(float a){
 return vec3(1.-exp(-a*1.72),1.-exp(-a*.79),1.-exp(-a*.25));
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
 vec3 col=vec3(.016,.022,.035);
 col+=vec3(.86,.85,.85)*(stars(bend+tilt*.031,14.)+stars(bend*1.1+tilt*.066,35.)*.78);
 float h=.125+.06*tilt.y+.014*sin(time*.54);
 float x=p.x,y=p.y;
 float Doppler=.94+.30*clamp(-x,-1.,1.);
 float front=length(vec2(x,y/h));
 float inner=1.57;
 float v=max(0.,front-inner);
 float f=layer(log(1.+v),atan(y/h,x),-1.6);
 float disk=smoothstep(inner-.055,inner+.16,front)*exp(-.64*v)*smoothstep(.0,.08,-y);
 float innerGlow=exp(-abs(front-inner)*2.1)*smoothstep(.0,.1,-y);
 float mid=exp(-abs(y)*8.2)*smoothstep(1.,2.,abs(x));
 float arch=length(vec2(x,y/(mix(.93,1.14,smoothstep(-.19,.19,y)))));
 float offset=arch-1.0;
 float warp=layer(log(1.+abs(offset)*2.),a,1.15);
 float arc=exp(-abs(offset)*5.5)*smoothstep(-.032,.04,offset);
 float back=arc*warp*(mix(.28,1.1,smoothstep(-.18,.18,y)));
 float photon=exp(-abs(r-.993)*115.);
 float rim=exp(-abs(r-.993)*10.);
 float bloom=exp(-abs(r-1.)*2.3);
 vec3 horizon=vec3(.006,.007,.012);
 col=mix(horizon,col,smoothstep(.988,1.15,r));
 // Unevenly spaced arcs travel at different speeds around the photon sphere.
 float ring1=exp(-abs(r-1.028)*138.)*pow(.5+.5*cos(3.*a+time*2.45),4.);
 float ring2=exp(-abs(r-1.079)*105.)*pow(.5+.5*cos(2.*a+time*1.3+.8),6.);
 float glint=pow(.5+.5*cos(2.*a+time*1.85),5.);
 float lum=(.65*back+(1.45+glint*1.55)*photon+.34*rim+.12*bloom+mid*.64)*Doppler;
 lum+=1.36*ring1+.78*ring2+glint*rim*.22;
 lum+=disk*(f*1.48+.18)*Doppler+innerGlow*.29;
 lum+=.13*exp(-abs(y+.28)*4.)*exp(-abs(x)*.32);
 col+=fire(lum);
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
 let width=Math.min(mobile?960:1480,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,mobile?1.6:1.45)))
 if(canvas.width===width&&canvas.height===Math.round(width*.75))return
 canvas.width=width;canvas.height=Math.round(width*.75);g.viewport(0,0,width,canvas.height)
 }
 function render(t){
 if(scrollY>innerHeight*.65)return
 if(t-last>=31){
 last=t;x+=(nx-x)*.095;y+=(ny+Math.min(1,scrollY/innerHeight)-y)*.10
 g.uniform1f(tm,(t-start)*.00072);g.uniform2f(tilt,x,y);g.drawArrays(g.TRIANGLES,0,3)
 if(!canvas.classList.contains('live'))canvas.classList.add('live')
 }
 frame=requestAnimationFrame(render)
 }
 function update(){
 cancelAnimationFrame(frame)
 if(!reduced.matches&&visible&&!document.hidden)frame=requestAnimationFrame(render)
 }
 resize()
 addEventListener('scroll',()=>{if(scrollY<=innerHeight*.65&&last<performance.now()-90)update()},{passive:true})
 hero.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'){nx=ev.clientX/innerWidth-.5;ny=ev.clientY/innerHeight-.5}})
 hero.addEventListener('pointerleave',()=>{nx=ny=0})
 addEventListener('resize',resize)
 canvas.addEventListener('webglcontextlost',()=>{visible=false;cancelAnimationFrame(frame);canvas.classList.remove('live')})
 document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(hero)
 update()
})()

