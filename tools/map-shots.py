# マップ選びの写真 maps/*.webp を撮り直す。npm start しておいて、python3 tools/map-shots.py
from PIL import Image
import io
import os
from playwright.sync_api import sync_playwright
pw=sync_playwright().start();br=pw.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
A=br.new_page(viewport={'width':1280,'height':720});A.set_default_timeout(280000);A.goto(os.environ.get('URL','http://localhost:8080/'));A.wait_for_function("window.game")
A.evaluate("()=>{game.manual();show('none');for(const e of document.querySelectorAll('body>*'))if(e!==ren.domElement)e.style.visibility='hidden';for(const d of dummies)d.o.visible=false}")
V={'city':([330,95,400],[40,10,60],58),'towers':([-260,140,-120],[40,110,40],66),'shibuya':([20,34,40],[-70,52,-60],72),'wild':([170,120,330],[-10,20,-20],58),'jungle':([200,60,200],[0,25,0],58),'yama':([430,95,250],[60,46,0],50),'moon':([330,85,240],[0,10,0],58),'orbit':([-330,250,300],[60,130,60],60),'grave':([110,172,-190],[0,130,120],66),'fort':([-420,250,300],[0,150,100],60)}
import sys
for k,(p,t,f) in V.items():
    A.evaluate("""([k,p,t,f])=>{setMap(k);my.root.visible=op.root.visible=false;me.pos.set(...t);const n=scene.fog;sun.target.position.set(t[0],MP.zero?t[1]:0,t[2]);sun.position.copy(sun.target.position).addScaledVector(sunDir,420);sun.target.updateMatrixWorld();sky.position.set(...p);scene.fog.color.set(ENV.fog);scene.fog.near=ENV.near*1.3;scene.fog.far=ENV.far*1.4;cam.position.set(...p);cam.lookAt(...t);cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld();ren.render(scene,cam)}""",[k,p,t,f])
    im=Image.open(io.BytesIO(A.screenshot())).convert('RGB').resize((800,450),Image.LANCZOS);im.save(f'maps/{k}.webp',quality=62)
