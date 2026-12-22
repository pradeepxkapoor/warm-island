# Loudness and peak limiting: raw.wav -> master.wav. Needs ffmpeg on the PATH, or FFMPEG=/path/to/ffmpeg
import os,re,subprocess
H=os.path.dirname(os.path.abspath(__file__));FF=os.environ.get('FFMPEG','ffmpeg');raw,out=(os.path.join(H,f) for f in('raw.wav','master.wav'))
e=subprocess.run([FF,'-hide_banner','-i',raw,'-af','ebur128=framelog=quiet','-f','null','-'],capture_output=True,text=True).stderr
g=-14.6-float(re.findall(r'I:\s+(-[\d.]+)',e)[-1])
subprocess.run([FF,'-v','error','-y','-i',raw,'-af',f'volume={g:.2f}dB,aresample=192000,alimiter=limit=0.84:level=disabled:attack=4:release=140,aresample=48000','-c:a','pcm_s24le',out],check=True);print('master.wav, gain',round(g,2),'dB')
