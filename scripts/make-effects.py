"""Rebuild the arcade's short, non-musical effects with Python 3 and ffmpeg."""
import math
from pathlib import Path
import random
import subprocess
from array import array

DEST = Path(__file__).resolve().parents[1] / 'games' / 'effects'
DEST.mkdir(exist_ok=True)
RATE = 44100
noise = random.Random(27)
sin = math.sin


def voice(start, duration, pitch, end, gain, kind, decay=0):
    phase, air = 0, 0
    for n in range(int(duration * RATE)):
        t = n/RATE
        u = t/duration
        phase += math.tau/RATE * (pitch + (end-pitch)*u)
        air = .73*air + .27*noise.uniform(-1, 1)
        envelope = min(t/.004, 1) * (1-u)**.65 * math.exp(-u*decay)
        if kind == 'frog':
            wave = sin(phase + .68*sin(phase*2)) * (.65+.35*sin(phase*.135))
        elif kind == 'crab':
            wave = .53*sin(phase)+.3*sin(phase*2.74)+1.4*air
        elif kind == 'foam':
            wave = .4*sin(phase)+2*air
        elif kind == 'glass':
            wave = sin(phase)+.37*sin(2.04*phase)+.16*sin(3.75*phase)
        else:
            wave = sin(phase+.35*sin(phase))*(.89+.11*sin(t*158))
        samples[round(start*RATE)+n] += wave * envelope * gain


def write(name, level=.64):
    last = max(i for i, x in enumerate(samples) if x)
    peak = max(map(abs, samples))
    pcm = array('h', (round(x/peak*32767*level) for x in samples[:last+1]))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1',
                    '-i','pipe:0','-codec:a','libmp3lame','-b:a','96k','-map_metadata','-1',
                    str(DEST / (name+'.mp3'))], check=True, input=pcm.tobytes())


# Species order follows creature-sort/themes.mjs. A short call on the move,
# then a small group answering with flutter, water or scuttling sounds.
for family, pitches in [('bird',[1430,1110,1820,1300,435,1590,645]),
                        ('frog',[360,518,640,430,290,590,207]),
                        ('crab',[780,1110,920,610,1320,710,520])]:
    for variant, pitch in enumerate(pitches):
        for leaving in (False, True):
            samples = [0.0]*RATE
            for group in range(2 if leaving else 1):
                begin = group*.205
                f = pitch * (1-.12*group)
                if family == 'bird':
                    if variant == 4:
                        voice(begin,.19,f*1.16,f*.83,1,'bird')
                    else:
                        voice(begin,.073,f,f*1.42,1,'bird')
                        voice(begin+.076,.084,f*1.43,f*(.72+.09*variant),.85,'bird')
                elif family == 'frog':
                    voice(begin,.134,f*1.36,f*.82,1,'frog')
                    voice(begin+.097,.088,f*.7,f,.78,'frog')
                else:
                    for j in range(3+variant%2):
                        voice(begin+j*.045,.05,f*1.3,f*.64,1-j*.13,'crab',3)
            if leaving:
                if family == 'frog':
                    voice(.38,.23,860,240,.45,'foam',2)
                    voice(.43,.13,470,1250,.51,'bird',1)
                else:
                    for j in range(4):
                        voice(.34+j*.06,.08,300,175,.46-j*.08,'foam',1.8)
            write(f"{family}-{variant}-{'leave' if leaving else 'move'}", .60 if leaving else .49)

samples = [0.0]*RATE
for j, f in enumerate([790, 1340, 1690, 2280]):
    voice(.036*j,.32,f,f*.996,1-j*.16,'glass',3.2)
voice(0,.097,440,185,.68,'bird',1)
write('clear',.79)
samples = [0.0]*RATE
voice(0,.105,510,266,.9,'glass',2)
write('place',.39)
samples = [0.0]*RATE
voice(0,.21,315,84,.8,'foam',2.4)
write('shot',.56)
samples = [0.0]*RATE
voice(0,.24,168,91,.78,'foam',1.5)
voice(.052,.13,480,269,.55,'crab',2)
write('hit',.53)
