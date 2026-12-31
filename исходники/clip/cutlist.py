# собирает ролик-петлю из кусков клипа (шапка кейса hero.mp4, лестница story.mp4 и их легкие копии -s):
#   CLIP_SRC=путь/к/исходнику-клипа.mp4 python3 cutlist.py out.mp4 ШИРИНА CRF KEYINT "a-b a-b ..."
# без CLIP_SRC берет клип из кейса (img/clip/clip.mp4, 720p)
import os, subprocess, sys
V = os.environ.get('CLIP_SRC', 'img/clip/clip.mp4')
out, width, crf, keyint, segs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], [s.split('-') for s in sys.argv[5].split()]
parts=[]; labels=[]
for i,(a,b) in enumerate(segs):
    parts.append(f"[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS[v{i}]"); labels.append(f"[v{i}]")
fc=';'.join(parts)+';'+''.join(labels)+f"concat=n={len(segs)}:v=1:a=0,scale={width}:-2:flags=lanczos,format=yuv420p[o]"
cmd=['ffmpeg','-v','error','-y','-i',V,'-filter_complex',fc,'-map','[o]','-an','-c:v','libx264','-preset','slow','-crf',crf,'-g',keyint,'-keyint_min',keyint,'-sc_threshold','0','-movflags','+faststart',out]
subprocess.run(cmd,check=True)
t=0
for a,b in segs:
    print(f"{t:.2f}", end=' '); t+=float(b)-float(a)
print(f"| total {t:.2f}")
