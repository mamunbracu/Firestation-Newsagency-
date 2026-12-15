import json
t=open('src/template.html').read()
d=json.load(open('src/data.json'))
js=json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
a=open('src/assets.js').read().replace('const ASSETS=','window.ASSETS=',1)
m=open('src/parts/main_a.js').read()+'\n'+open('src/parts/chunk_icons.js').read()+'\n'+open('src/parts/art.js').read()+'\n'+open('src/parts/art2.js').read()+'\n'+open('src/parts/main_b.js').read()+'\n'+open('src/parts/main_c.js').read()
pass
t=t.replace('/*DATA*/',js).replace('/*ASSETS*/',a).replace('/*MAIN*/',m)
open('index.html','w').write(t)
print(len(t))
