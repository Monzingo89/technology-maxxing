from PIL import Image,ImageDraw,ImageFont
from motifs import metaphor
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json,subprocess as s,math,re,sys,bisect,os
W,H,FPS=720,1280,24
font_dir=Path('/System/Library/Fonts/Supplemental')
names={'h':'Arial Bold.ttf','p':'Arial.ttf','m':'Courier New Bold.ttf','serif':'Georgia Bold.ttf'}
font={(style,size):ImageFont.truetype(str(font_dir/names[style]),size) for style,sizes in {'h':[92,66,47,40,35,32,28,26], 'p':[25,22], 'm':[17,20,24], 'serif':[58,38]}.items() for size in sizes}
def run(*cmd): s.run(cmd,check=True)
def probe(p): return float(s.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)],text=True))
def fmt(t):
    ms=int(round(t*1000))
    return f"{ms//3600000:02}:{(ms//60000)%60:02}:{(ms//1000)%60:02}.{ms%1000:03}"
def partition(words):
    out=[]; key=[]
    for word in words:
        key.append(word)
        if (len(key)>=3 and key[-1].group()[-1] in '.,!?;:') or len(key)==6:
            out.append(key);key=[]
    if key and len(key)<=2 and out and len(out[-1])+len(key)<=7: out[-1]+=key
    elif key: out.append(key)
    return out
def episode(e):
    id=e['id']; d=Path('rendered')/id
    if not all((d/f'{i}.json').is_file() for i in (0,1)): return
    if (d/'complete').is_file(): return
    cues=[]; snaps=[]
    for h in (0,1):
        root=h*30; dur=30-h
        src=d/f'{h}.mp3'; info=json.loads((d/f'{h}.json').read_text()); a=info['timing']; txt=''.join(a['characters'])
        if re.sub(r'\s+',' ',txt.strip())!=re.sub(r'\s+',' ',info['text'].strip()): raise ValueError(f'{id}/{h}: alignment text differs')
        st=a['character_start_times_seconds']; ends=a['character_end_times_seconds']
        srcdur=probe(src)
        tempo=max(.9,srcdur/(dur-.33))
        if tempo>1.28: raise ValueError(f'{id}/{h}: narrator too fast {tempo:.2f}')
        pad=max(.09,min(.30,(dur-srcdur/tempo)/2))
        print(id,h,'source',round(srcdur,2),'tempo',round(tempo,2),flush=True)
        run('ffmpeg','-y','-loglevel','error','-i',str(src),'-af',f'atempo={tempo},adelay={round(pad*1000)},apad','-t',str(dur),'-ar','48000','-ac','1',str(d/f'part{h}.wav'))
        j=0
        for index,line in enumerate(e['scenes'][h*3:h*3+3]):
            if index==0: snaps.append(root)
            else: snaps.append(root+st[j]/tempo+pad)
            for part in partition(list(re.finditer(r'\S+',line))):
                begin=max(root,root+st[j+part[0].start()]/tempo+pad-.02)
                end=min(root+dur,root+ends[j+part[-1].end()-1]/tempo+pad+.12)
                if cues and cues[-1][1]>begin:cues[-1]=(cues[-1][0],begin,cues[-1][2])
                cues.append((begin,end,' '.join(w.group() for w in part)))
            j+=len(line)+1
    if len(cues)<18 or len(snaps)!=6 or snaps[3]!=30 or any(a>=b for a,b,_ in cues): raise ValueError(f'{id} bad timeline')
    (d/'captions.vtt').write_text('WEBVTT\n\n'+'\n\n'.join(f'{fmt(a)} --> {fmt(b)} line:50% align:center\n{tx}' for a,b,tx in cues)+'\n')
    (d/'concat.txt').write_text("file 'part0.wav'\nfile 'part1.wav'\n")
    run('ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(d/'concat.txt'),'-af','loudnorm=I=-16:LRA=7:TP=-1.5','-ar','48000',str(d/'voice.wav'))
    def frame(t,poster=False):
        k=max(0,bisect.bisect_right(snaps,t)-1); seq=k%3; stage=t-snaps[k]
        eyebrow,*labels=e['symbols'][k].split('|')
        tech=k<3
        accents=['#76f7de','#a3bbff','#83deff','#b3ed9e','#a497fc','#facc83','#95d9fe','#aeeec9','#79e6fa','#efaebb']
        if tech:
            palette=('#091522','#12243a','#294059',accents[ids.index(id)%len(accents)],'#f8fafc','#adbed2')
        else: palette=('#241913','#38281e','#6b493a','#f8c278','#fff7eb','#edcbb1')
        bg,card,stroke,accent,fg,muted=palette
        im=Image.new('RGB',(W,H),bg);dr=ImageDraw.Draw(im)
        def text(x,y,z,f='h',sz=35,col=None,anc='lt'):
            dr.text((x,y),z,fill=col or fg,font=font[f,sz],anchor=anc)
        def fit(x,y,z,f,sizes,width,col=None,anc='lt'):
            for sz in sizes:
                if dr.textlength(z,font=font[f,sz])<=width: break
            text(x,y,z,f,sz,col,anc)
        def line(a,b,fill=None,w=2):dr.line((a,b),fill=fill or stroke,width=w)
        def box(x,y,w,h,b=None,o=None,r=18):
            dr.rounded_rectangle((x,y,x+w,y+h),r,fill=b or card,outline=o or stroke,width=2)
        def dot(x,y,r,color):dr.ellipse((x-r,y-r,x+r,y+r),fill=color)
        def icon(kind,x,y,c):
            if kind==0:
                box(x-30,y-35,60,70,bg,c,7)
                for j in range(3):line((x-20,y-15+j*13),(x+17-j*4,y-15+j*13),c,3)
            elif kind==1:
                dr.rounded_rectangle((x-34,y-23,x+34,y+31),8,outline=c,width=3)
                line((x-34,y-8),(x+34,y-8),c,3)
                dot(x-24,y-15,2,c);dot(x-16,y-15,2,c)
                line((x-19,y+3),(x-10,y+12),c,3);line((x-10,y+12),(x-19,y+21),c,3)
                line((x-4,y+20),(x+15,y+20),c,3)
            elif kind==2:
                for j in range(3):dr.ellipse((x-31,y-30+19*j,x+31,y+1+19*j),outline=c,width=3)
            elif kind==3:
                dot(x,y-19,15,c)
                dr.arc((x-34,y-2,x+34,y+57),180,358,fill=c,width=6)
            elif kind==4:
                dr.polygon(((x-37,y-27),(x-8,y-23),(x,y-16),(x+8,y-23),(x+37,y-27),(x+37,y+24),(x+8,y+28),(x,y+33),(x-8,y+28),(x-37,y+24)),outline=c,width=3)
                line((x,y-16),(x,y+33),c,3)
            elif kind==5:
                dr.rounded_rectangle((x-33,y-31,x+33,y+31),12,outline=c,width=3)
                line((x-16,y),(x-4,y+14),c,5);line((x-4,y+14),(x+19,y-13),c,5)
        # Low-contrast grid, wide safe zones, phase intentionally visible at 0:30.
        for x in range(39,W,31):
            for y in range(169,1114,31):
                dot(x,y,1,stroke)
        text(46,107,'TECHNOLOGY MAXXING','m',24,accent)
        text(674,111,f'{k+1:02} / 06','m',20,muted,'rt')
        line((46,149),(674,149),stroke,2)
        text(46,185,'01 / TECHNICAL' if tech else '02 / THE METAPHOR','m',24,accent)
        if tech:
            name=e.get('display',e['name'])
            fit(46,248,name,'h',[92,66,47,40],620,fg)
            text(50,358,'IN 60 SECONDS','m',24,accent)
        else:
            fit(46,252,e['metaphor'],'serif',[58,38],620)
            text(50,340,'THE SAME IDEA, IN REAL LIFE','m',20,muted)
        line((46,426),(674,426),stroke,2)
        text(360,465,eyebrow,'m',24,accent,'mt')
        # Caption plate is centered vertically and horizontally, not below the fold.
        if not poster:
            rz=bisect.bisect_right(cue_starts,t)-1
            cap=cues[rz][2] if rz>=0 and t<cues[rz][1] else ''
            if cap:
                words=cap.split(); rows=['']
                for word in words:
                    new=(rows[-1]+' '+word).strip()
                    if rows[-1] and dr.textlength(new,font=font['h',40])>552: rows.append(word)
                    else: rows[-1]=new
                hh=len(rows)*49+30; yy=(H-hh)//2
                box(53,yy,614,hh,bg,stroke,17)
                for r,row in enumerate(rows): text(360,yy+15+r*49,row,'h',40,fg,'mt')
        else:
            text(360,620,'30s TECH  +  29s METAPHOR','m',20,muted,'mt')
        xlist=[52,266,480]; select=int(stage/1.22)%3
        legacy_types=[[0,2,0],[1,1,5],[2,1,2],[2,1,5],[0,1,0],[0,1,0],[0,5,2],[2,1,2],[1,2,1],[2,1,5]]
        new_types={'js':[0,1,5],'html':[0,4,1],'bash':[1,1,2],'ts':[0,5,1],'java':[0,1,2]}
        ix=ids.index(id)
        types=(new_types.get(id,legacy_types[ix%len(legacy_types)]) if tech else [3,4,5])
        if not tech:
            metaphor(dr,id,stage,seq,card,bg,stroke,accent,muted,box,line,dot,text,labels)
        else:
            for n,x in enumerate(xlist):
                active=n==select
                box(x,773,188,169,card,accent if active else stroke)
                icon((types[n]+seq)%6,x+94,831,accent if active else muted)
                fit(x+94,902,labels[n],'m',[20,17],162,fg,'mt')
                if n<2:
                    line((x+192,847),(x+211,847),stroke,4)
                    f=(stage*.9+n*.4)%1
                    dot(x+192+19*f,847,3,accent)
        text(52,987,'TECHNICAL','m',17,accent if tech else muted)
        text(668,987,'METAPHOR','m',17,accent if not tech else muted,'rt')
        box(52,1018,616,8,stroke,stroke,4)
        dr.rounded_rectangle((52,1018,52+max(5,616*t/59),1026),4,fill=accent)
        line((52+616*30/59,1014),(52+616*30/59,1030),fg,2)
        return im
    cue_starts=[a for a,_,_ in cues]
    still=frame(0,True);still.thumbnail((480,854));still.save(d/'poster.jpg',quality=91)
    sheet=Image.new('RGB',(960,854), '#091522')
    for i,t in enumerate((1.7,16.5,32,50)):
        sample=frame(t);sample.thumbnail((240,427));sheet.paste(sample,(i*240,0))
    sheet.crop((0,0,960,427)).save(d/'contact.jpg',quality=88)
    enc=s.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(d/'voice.wav'),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','4','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-t','59','-movflags','+faststart',str(d/'episode.mp4')],stdin=s.PIPE)
    for f in range(59*FPS):enc.stdin.write(frame(f/FPS).tobytes())
    enc.stdin.close()
    if enc.wait()!=0 or abs(probe(d/'episode.mp4')-59)>0.012: raise ValueError(f'{id} rendering failed')
    run('ffmpeg','-v','error','-xerror','-threads','2','-i',str(d/'episode.mp4'),'-f','null','-')
    (d/'complete').write_text('OK\n')
    print('COMPLETE',id,len(cues),flush=True)
catalog=json.loads(Path('episodes.json').read_text())
ids=[e['id'] for e in catalog]
if len(sys.argv)>1:catalog=[e for e in catalog if e['id'] in sys.argv[1:]]
with ThreadPoolExecutor(max_workers=3) as pool:
    result=list(pool.map(episode,catalog))
