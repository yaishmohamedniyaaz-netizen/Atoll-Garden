"""Render the Atoll Garden bank. Run from repo root with numpy, scipy and ffmpeg."""
import base64, json, subprocess, zlib
from pathlib import Path
import numpy as np
from scipy import signal

SR = 44100
TAU = 2*np.pi
catalog = []
bank = {}
def clock(seconds):
    return np.arange(round(SR*seconds))/SR

def start(method, name, detail, arg=None, level=.095, gap=.1, vary=True):
    global row, rng, mix
    key = method + ('' if arg is None else '-' + str(arg).lower())
    assert key not in bank
    row = dict(id=key, method=method, arg=arg, name=name, detail=detail,
               group=group, gap=gap, vary=vary, level=level)
    rng = np.random.default_rng(zlib.crc32(key.encode()))
    mix = np.zeros(20*SR)

def put(at, samples):
    a = round(at*SR)
    mix[a:a+len(samples)] += samples

def env(t, attack, decay):
    return (1-np.exp(-t/attack))*np.exp(-t/decay)*np.clip((t[-1]-t)/.009,0,1)

def bend(at, f, end, d, amp, attack=.003, decay=None, curve=4, vibrato=0):
    t = clock(d)
    freq = end+(f-end)*np.exp(-curve*t/d)+vibrato*np.sin(TAU*5*t)
    put(at, amp*env(t,attack,decay or d*.22)*np.sin(TAU*np.cumsum(freq)/SR))

def filtered(t, lo, hi):
    b = signal.butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos')
    x = signal.sosfilt(b,rng.normal(size=len(t)))
    return x/(np.std(x)+1e-9)

def air(at, lo, hi, d, amp, attack=.003, decay=None):
    t = clock(d)
    put(at,amp*env(t,attack,decay or d*.24)*filtered(t,lo,hi))

def rush(at,d,amp,up=False):
    t = clock(d)
    x = t/d
    w = np.sin(np.pi*x)**2
    p = x if up else 1-x
    put(at,amp*w*(filtered(t,100,510)*(1-p)+filtered(t,800,3400)*p**2))
    bend(at,120 if up else 520,510 if up else 76,d,amp*.75,d*.35,d*.49,1.4)

# Each resonator has a separate release. The highest partials damp first.
modes = dict(wood=[1,1.53,2.64,4.13,6.51], glass=[1,2.008,2.98,4.19,6.82],
             shell=[1,1.83,2.91,4.78,7.2], string=[1,2.001,3.004,4.01,5.02,6.03])
def note(at,f,amp=1,material='wood',d=.34):
    t = clock(d)
    x = np.zeros_like(t)
    for i,k in enumerate(modes[material]):
        if f*k>15500: break
        x += np.sin(TAU*f*k*(t+.00029*(1-np.exp(-t/.006))))*env(t,.0008,d/(4+2*i))/(1+i*.72)
    put(at,amp*x)
    air(at,1000,6100,.043,.105*amp,.0005)

def drum(at,f=89,amp=1,d=.65):
    bend(at,f*2.35,f,d,amp,.001,d*.21,33)
    for k,a in [(1.51,.46),(2.17,.27),(3.48,.16)]:
        bend(at,f*k*1.14,f*k,d*.67,amp*a,.001,d*.088,16)
    air(at,200,1700,.086,amp*.35,.001)
    note(at+.003,f*4,.13*amp,'shell',.11)

def scatter(at,d,n,lo,hi,amp,wet=False):
    for i in range(n):
        x = rng.uniform()**1.38
        f = rng.uniform(lo,hi)
        a = amp*rng.uniform(.35,1)*(1-x*.75)
        length = rng.uniform(.021,.093)
        if wet:
            bend(at+x*d,f,f*1.86,length,a,.0007,length*.27,1.6)
        else:
            air(at+x*d,.62*f,1.95*f,length,a,.0004,length*.14)

def tune(at,notes,step=.105,amp=.6,d=.73,material='string'):
    for i,n in enumerate(notes):
        if n is not None:
            note(at+i*step,196*2**(n/12),amp*(1-.09*(i%3)),material,d)

def growl(at,base,d,amp,profile=0):
    # A moving vowel tract driven by a jittered pulse train and breath.
    t = clock(d)
    x = t/d
    f = base*np.interp(x,[0,.16,.38,.85,1],[.75,1.19,1.04,.74,.61])
    f *= 1+.043*np.sin(TAU*t*(4.2+profile%4))+.026*np.sin(91*t)+rng.normal(0,.036,len(t))
    phase = TAU*np.cumsum(f)/SR
    src = signal.sawtooth(phase,.15)+.19*filtered(t,95,2400)+.25*np.sin(phase/2)
    def tract(formants):
        v = np.sin(phase)*.16
        for freq, weight in zip(formants,[1,.59,.27]):
            v += weight*signal.lfilter(*signal.iirpeak(freq,5,SR),src)
        return v
    vowels = [(540,920,2350),(310,1980,2880),(810,1290,2450),(340,680,2150)]
    w = np.sin(np.pi*x**.66)**2
    y = tract(vowels[profile%4])*w+tract(vowels[(profile+3)%4])*(1-w)
    put(at,amp*y*np.sin(np.pi*x**.68)**.86*(1+.12*np.sin(TAU*19*t)))
    air(at,210,1100,d,.09*amp,.04,d*.42)

def horn(at,f,d,amp):
    t = clock(d)
    p = TAU*f*(t+.006*np.exp(-t/.045)+.00034*np.sin(t*27))
    x = np.tanh(1.8*np.sin(p)+.45*np.sin(2*p)+.31*np.sin(3*p))
    put(at,amp*x*env(t,.046,d*.64)*np.clip((d-t)/.16,0,1))

def encode(x):
    proc = subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1',
        '-i','pipe:','-b:a','128k','-write_xing','0','-id3v2_version','0','-f','mp3','pipe:'],
        input=x.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
    return base64.b64encode(proc.stdout).decode()

# V2. Distinguish the repeated, close sounds from rare accents before mastering.
# Frequency cut, level in dB, tail time constant in seconds. No reference audio is used.
profiles = {
    'Combat': (145,-3,.36), 'Garden': (190,-3,.39), 'Spirits': (95,-2,.86),
    'Waves': (125,-2,.94), 'Controls': (218,-3,.24), 'Soundscape': (90,-1,0)
}
special = {
    'ReefPop': (69,-1,0), 'DhunburiPop': (74,-1,.84), 'ChiliBlast': (105,-1.5,1.16),
    'CoconutThrow': (201,-5,.115), 'CoconutHit': (89,-2,.14),
    'BreadfruitLob': (168,-4,.24), 'BreadfruitSmash': (116,-2,.29),
    'KashiSpit': (260,-5,.135), 'KashiHit': (175,-2,.14),
    'Chomp': (175,-3,.165), 'Plant': (236,-1,.24), 'Uproot': (215,-2,.21),
    'IruCollect': (220,1,0), 'IruFall': (280,-8,.25), 'IruBankPop': (250,-6,.13),
    'CardReady': (260,-6,.23), 'GaadiyaaRoll': (136,-3,0),
    'SpiritSpawn': (186,-7,.245), 'SpiritMoan': (107,-1,0),
    'SpiritDefeat': (175,-4,.27), 'BossRoar': (115,-2,0),
    'WitchCackle': (87,-1,0), 'WaveBanner': (165,-4,.38),
    'BigDrumEcho': (87,-3,.62), 'HugeWaveSiren': (179,-2,0),
    'FinalWave': (124,-2,0), 'Victory': (90,-1,0), 'Defeat': (105,-2,0),
    'Ambience': (125,-2,0), 'Groove': (114,-2,0),
}
def finish(loop=0):
    key = row['method']
    cutoff, trim, tau = special.get(key,profiles[row['group']])
    if row['arg']=='santhi_mariyambu':
        cutoff, trim, tau = 82, -1, 0
    if key=='CoconutHit' and row['arg']:
        cutoff,trim,tau=87,-2,.21
    if key=='Chomp' and row['arg']:
        cutoff,trim,tau=143,-2,.19
    if loop:
        n = round(loop*SR)
        tail = mix[n:2*n]
        mix[:len(tail)] += tail
        y = mix[:n]
    else:
        n = np.flatnonzero(abs(mix)>1e-5)[-1]+1
        y = mix[:n+round(.22*SR)].copy()
        for lag,vol in [(.014,.063),(.031,-.041),(.062,.026)]:
            i = round(lag*SR)
            y[i:i+n] += mix[:n]*vol
    if tau:
        y *= np.exp(-np.maximum(0,clock(len(y)/SR)-.045)/tau)
    y = signal.sosfilt(signal.butter(2,cutoff,'highpass',fs=SR,output='sos'),y)
    # Keep transients intact on repeated actions. Keep the V1 voice drive on Santhi.
    voice = key=='WitchCackle' or row['arg']=='santhi_mariyambu'
    y = np.tanh(y/np.percentile(abs(y),99.97)*(1.34 if voice else .79))
    if not loop:
        y = y[:np.flatnonzero(abs(y)>.0016)[-1]+882]
        y[-441:] *= np.linspace(1,0,441)
    else:
        y[:220] *= np.linspace(0,1,220)
        y[-220:] *= np.linspace(1,0,220)
    rms = np.sqrt(np.max(np.convolve(np.pad(np.square(y),(0,(-len(y))%441)).reshape(-1,441).mean(1),np.ones(5)/5)))
    y *= min(row.pop('level')*10**(trim/20)/rms,.59/max(abs(y)))
    # Raw MPEG frames with no Xing header. LAME encoder + decoder delay = 1105 samples.
    row.update(seconds=round(len(y)/SR,6),loop=bool(loop))
    bank[row['id']] = encode(y)
    catalog.append(row)

group = 'Combat'
start('ReefPop','Kattala · Reef Cap','A pressure thump, flying sand and two tiny cap bounces.',level=.184)
air(0,650,6400,.14,.79,.0003)
drum(.003,91,1.25,.51)
bend(.006,176,61,.77,1.44,.004,.19,20)
air(.01,81,580,.71,.98)
scatter(.07,.54,78,550,4800,.32)
for at,f,v in [(.61,1020,.46),(.65,1510,.28),(.84,1130,.34),(.865,1570,.16)]:
    note(at,f,v,'shell',.22)
finish()
start('ChiliBlast','Mirus · lane fire','A sharp ignition opens into rolling fire and dying embers.',level=.179,gap=.14)
scatter(.002,.115,21,1330,5050,.68)
air(0,780,6800,.189,.77,.0009)
bend(.01,164,78,.97,.55,.003,.41,15)
for i in range(6):
    a=i*.075
    air(a,110,680+210*i,.79,.73-i*.06,.019)
    air(a+.055,680,4600,1.1,.22,.09)
scatter(.072,1.56,118,400,5500,.39)
rush(.05,.71,.74)
finish()
start('DhunburiPop','Dhunburi · burst','A split husk, a double low hit and fragments raining down.',level=.16)
drum(0,86,1.6)
drum(.066,67,.93,.88)
air(.004,134,2250,.46,1.13,.0004)
for i in range(3): air(.16+i*.128,109,680,.65,.49/(i+1),.032)
scatter(.018,.83,49,280,3220,.5)
for i in range(9): note(.125+i*.053,rng.uniform(244,820),.38*(1-i/11),'wood',.132)
finish()
for heavy in [False,True]:
    scale = .69 if heavy else 1
    tag = 'heavy' if heavy else 'light'
    start('CoconutThrow','Coconut · '+tag+' throw','A flex of palm fibre and a descending rush.',heavy,.082,.14)
    note(0,378*scale,1,'wood',.145)
    bend(.01,242*scale,710*scale,.105,.24,.007,.051,1.1)
    rush(.01,.152/scale,.49)
    scatter(0,.06,9,950,4300,.16)
    finish()
    start('CoconutHit','Coconut · '+tag+' hit','A hollow shell knock with a dry, fibrous crack.',heavy,.132 if heavy else .107,.09)
    note(0,332*scale,.64,'shell',.29)
    bend(.002,245*scale,111*scale,.18,1.16,.001,.043,14)
    scatter(.001,.095,14,390,1170,.44,True)
    scatter(0,.104,15,340,3850,.47)
    if heavy: note(.04,181,.56,'wood')
    finish()
start('SourSplash','Sour splash','A wet slap with pitched droplets falling away.',gap=.16)
air(0,140,2750,.31,.65)
drum(.003,174,.7,.23)
scatter(.005,.42,36,320,2130,.48,True)
air(.062,1800,6600,.45,.15)
finish()
start('BreadfruitLob','Breadfruit · lob','A taut branch springs back under a broad arc.',gap=.18)
bend(0,115,389,.24,1,.002,.071,3)
note(.032,282,.56)
rush(.02,.44,.46,True)
finish()
start('BreadfruitSmash','Breadfruit · smash','A weighty, soft landing with a wet scattering tail.',level=.14,gap=.12)
drum(0,128,.51,.28)
air(.004,170,1850,.23,.8)
scatter(.01,.214,33,260,1120,.69,True)
scatter(.052,.33,26,570,3800,.27)
finish()
start('KashikeyoThump','Kashikeyo · brace','Two woody plates lock into place.',gap=.18)
drum(0,116)
note(.002,340,.99)
note(.062,221,.74,'shell')
scatter(.005,.13,13,300,2200,.21)
finish()
start('KashiSpit','Kashi · launch','Short reed snap and a narrow air trail.')
bend(0,512,205,.173,.86)
air(.012,860,4980,.21,.49)
note(.002,850,.4,'shell',.078)
finish()
start('KashiHit','Kashi · strike','A bright splinter over a small wooden knock.',gap=.08)
scatter(0,.112,16,950,4400,.32)
note(0,540,.74,'wood',.16)
drum(0,211,.74,.2)
finish()
for h in [False,True]:
    start('Chomp','Heavy bite' if h else 'Bite','A jaw clack, then a short leafy crunch.',h,.086,.12)
    note(0,183 if h else 322,.9,'wood',.13)
    scatter(0,.16,33,425,3680,.51)
    scatter(.016,.14,13,170,570,.39,True)
    if h: note(.047,265,.64,'shell',.107)
    finish()
start('TetherWhip','Tether whip','The cord cuts through air and snaps taut.',gap=.2)
rush(0,.155,.81,True)
air(.081,510,6100,.161,1.04,.00045)
bend(.084,890,169,.128,.83)
note(.098,274,.58)
finish()
group = 'Garden'
start('Plant','Plant in soil','A soft soil thud, settling grit and unfurling leaves.',gap=.06)
note(.006,364,.36,'wood',.125)
scatter(0,.175,59,680,4200,.37)
air(.039,480,2850,.198,.42,.012)
air(0,390,1740,.213,.47)
scatter(.012,.24,33,390,3800,.33)
rush(.072,.187,.24,True)
note(.119,406,.24)
finish()
start('Uproot','Lift roots','Tearing roots and an upward suction pop.',gap=.06)
air(0,130,1140,.34,.7,.032)
scatter(0,.23,36,500,4300,.37)
bend(.066,145,385,.185,.94,.008,.045,1.7)
finish()
start('PlantLost','Plant lost','A stem breaks and the plucked motif falls out of tune.',level=.107,gap=.15)
scatter(0,.283,24,440,3000,.46)
note(0,230,.8)
bend(.075,392,123,.55,.6,.005,.19,1.7)
air(.075,230,1900,.53,.34)
finish()
for method,name,notes,detail in [
    ('IruCollect','Iru · collect',[19,24],'Two glassy rising notes on a fingertip tap.'),
    ('IruBankPop','Iru · deposit',[12,19],'A quiet wooden answer to the collection chime.'),
    ('CardReady','Card recharged',[16,19,24],'A quiet three-note refill.'),
    ('IruFall','Iru · falling',[31,28,24],'Light chimes drift down to the garden.')]:
    start(method,name,detail,level=.057,gap=.4 if method=='IruFall' else .06,vary=False)
    note(0,391,.26,'wood',.11)
    if method=='IruCollect':
        tune(.004,notes,.069,.72,.85,'glass')
        note(.15,1174.66,.19,'string',.74)
    elif method=='IruBankPop':
        note(.012,587,.5,'wood',.147)
    else:
        tune(.004,notes,.075,.52,.37,'glass')
    air(.009,3200,6950,.32,.063,.01)
    finish()
start('BroomSweep','Broom sweep','Two passes of bristles across coarse sand.',gap=.15)
for a in [0,.18]:
    rush(a,.28,.4)
    air(a,1050,6150,.28,.53,.072)
    scatter(a,.23,38,840,5000,.21)
finish()
start('GaadiyaaRoll','Gaadiyaa · roll','Wooden wheels gather speed over uneven ground.')
air(0,70,490,1.36,.6,.06,.6)
for i in range(13):
    a = i*.116-.003*i*i
    drum(a,104+i*3,.67,.21)
    note(a+.042,322+i*7,.38,'wood',.12)
    scatter(a,.08,8,340,2300,.24)
rush(.51,.56,.36)
finish()

group = 'Spirits'
spirits = [('kuda_fureytha','Kuda Fureytha',149),('santhi_mariyambu','Santhi Mariyambu',259),
           ('foolhu_dhigu_handi','Foolhu Dhigu Handi',81),('safaru_kaiydha','Safaru Kaiydha',112),
           ('kashi_handi','Kashi Handi',183),('vigani','Vigani',214),('bodu_fureytha','Bodu Fureytha',67)]
for i,(key,name,f) in enumerate(spirits):
    start('SpiritMoan',name+' · voice','A shifting vowel over a rough, breathing undertone.',key,.068,1.2)
    growl(0,f,1.13 if f<120 else (.71 if i==1 else .93),1,i)
    growl(.125,f*1.49,.82,.23,i+2)
    if i in [1,4,5]: growl(.53,f*.86,.395,.64,i+1)
    finish()
    start('SpiritSpawn',name+' · arrival','A passing breath with a quiet arrival accent.',key,.068,.5)
    rush(0,.415,.24,i%2==0)
    if i==1: growl(.043,f*1.23,.55,.76,i+1)
    else: air(.018,310+18*i,1150+92*i,.22,.24,.027)
    if f<120: note(.009,f*3,.25,'wood',.22)
    elif i%2: scatter(.035,.21,11,315,1400,.132,True)
    else: note(.068,f*2.1,.2,'shell',.37)
    finish()
    if i in [2,3]:
        start('BossRoar',name+' · boss','A low horn beneath a doubled, throaty roar.',key,.134,2)
        horn(0,73.42 if i==2 else 98,1.55,.36)
        growl(.13,f,1.59,1.32,i)
        growl(.18,f*.55,1.41,1.1,i+2)
        growl(.86,f*1.26,1.1,.6,i+1)
        air(.062,74,550,1.71,.31,.22,.67)
        finish()
for big in [False,True]:
    start('WitchCackle','Santhi · boss laugh' if big else 'Santhi · laugh','Uneven syllables and a trailing intake of breath.',big,.123 if big else .079,2.5)
    for i,f in enumerate(([298,385,348,273,199] if big else [394,315,289])):
        growl(.185*i,f,.35 if i==2 else .245,1,i%2+1)
        growl(.185*i+.07,f*.99,.29,.32,2)
    if big: growl(.11,123,1.34,.59,0)
    air(.15*i+.22,950,3880,.46,.083,.078)
    finish()
start('SpiritDefeat','Spirit disperses','A slipping voice breaks into a fading shimmer.',level=.077)
growl(0,230,.34,.85,3)
rush(.021,.32,.245)
scatter(.06,.36,17,650,2900,.09,True)
air(.045,1150,3750,.216,.08)
finish()
start('SpurClack','Spur clack','A staggered pair of sharp shell clacks.',gap=.25)
for a,f in [(0,637),(.041,828),(.123,450)]: note(a,f,.76,'shell',.14)
finish()
start('SackRattle','Sack rattle','Loose seeds knock together inside a cloth sack.',gap=.25)
for i in range(18):
    note(rng.uniform(.001,.287),rng.uniform(270,910),rng.uniform(.19,.46),'wood',.071)
air(0,170,2150,.36,.21,.04)
finish()

group = 'Waves'
start('IntroSting','Island opening','A low conch-like call and plucked string harmonics.',level=.108,gap=1,vary=False)
drum(.002,98)
horn(.031,146.83,1.5,.54)
horn(.092,220,1.21,.34)
tune(.17,[7,14,19,21,26],.168,.39,1.15)
finish()
start('IntroWhoosh','Camera glide','A soft gust rises above a low swell.',level=.064,gap=.4)
rush(0,.78,.66)
air(0,140,700,.88,.69,.17,.33)
finish()
for step in [0,1]:
    start('ReadyCall',['Ready','Set'][step],'A tuned drum and matching wooden rim.',step,.114,.1,False)
    f = [98,123.47][step]
    drum(0,f*1.5,.58,.35)
    note(.018,f*4,.71,'wood',.41)
    finish()
start('PlantCall','Plant!','A three-drum pickup into an open chord.',level=.138,vary=False)
for i,f in enumerate([147,114,86]): drum(i*.064,f)
tune(.058,[7,12,16,19],.03,.49,.91,'glass')
scatter(.113,.31,21,2200,5300,.112)
finish()
for big in [False,True]:
    start('WaveBanner','Huge wave · banner' if big else 'Wave banner','A drum call with a rolling response.',big,.135 if big else .111,.3,False)
    for i,f in enumerate([196,245] if big else [147,196,131]):
        drum(i*.116,f)
        note(.007+i*.116,f*3,.24)
    if big: note(.09,392,.48,'shell',.176)
    finish()
start('BigDrumEcho','Boss · drum echo','A deep drum rebounds in the distance. The game adds its entry delay.',level=.151,gap=1.5)
for i in range(5):
    drum(i*.302,98,1.25*.44**i,.71)
    air(i*.302,80,370,.82,.48*.5**i,.017)
bend(.014,129,73,.79,.38)
finish()
start('HugeWaveSiren','Huge wave · warning','Two rising horn calls with a tense second voice.',level=.11,gap=2,vary=False)
for a in [.115,.82]:
    horn(a,196,.356,.71)
    horn(a+.214,293.66,.625,.8)
    horn(a+.222,311,.529,.23)
    air(a,300,1300,.32,.12,.04)
finish()
start('FinalWave','Final wave','Quickening drum strokes against a sustained horn.',level=.128,vary=False)
horn(0,146.83,1.65,.56)
horn(.43,220,1.23,.51)
for i in range(9): drum(i*.158-.007*i*i,[98,174,131][i%3],.84)
drum(.96,73,1.31,.93)
finish()
for method,name,notes,dt in [('WaveClear','Wave cleared',[7,12,16,19],.106),('Victory','Victory',[0,7,12,16,19,None,16,21,19,24],.146),('Defeat','Defeat',[12,10,7,3,0,-5],.245)]:
    start(method,name,'A resolution of the island melody on strings and skin drums.',level=.12,vary=False)
    tune(0,notes,dt,.73,1.23)
    tune(.025,[n+12 if n is not None else None for n in notes],dt,.255,.81,'glass')
    drum(0,98,.82)
    drum(dt*(len(notes)-1),73 if method=='Defeat' else 98,.96)
    if method=='Victory':
        for i in [2,3,5,7,8]: drum(dt*i,156,.6)
        horn(.79,196,1.29,.42)
        horn(1.31,293.66,1.06,.37)
    if method=='Defeat': horn(.2,146.83,1.86,.39)
    finish()
group = 'Controls'
for method,name,f,end in [('UiClick','Button',677,0),('Select','Select card',488,730),
    ('Pickup','Pick up',390,582),('SeedReturn','Return seed',485,326),
    ('Error','Cannot place',174,146),('Pause','Pause',392,294),('Pause','Resume',294,392)]:
    start(method,name,'A tactile wooden switch with a soft contact sound.',name=='Pause' if method=='Pause' else None,.053,.045,False)
    note(0,f,1,'wood',.129)
    air(0,1010,5300,.069,.19,.0008)
    if end: note(.079 if method in ['Pause','Error'] else .041,end,.8,'shell',.232)
    if method=='Error': air(.008,105,485,.19,.19)
    if method in ['SeedReturn','Pickup']: rush(.001,.12,.22,method=='Pickup')
    finish()
start('ChooserGo','Confirm lineup','A compact chord and a closing latch.',level=.078,gap=.3,vary=False)
tune(0,[7,12,19],.064,.95,.47)
note(.128,288,.9)
finish()
for slot,n in enumerate([0,2,4,7,9,12,14,16,19]):
    start('SeedPick','Seed slot '+str(slot+1),'One step in a rising pentatonic sequence.',slot,.054,0,False)
    note(0,276,.57,'wood',.103)
    note(.008,392*2**(n/12),.81,'string',.33)
    air(.003,760,3430,.073,.124)
    finish()

group = 'Soundscape'
start('Ambience','Lagoon shore','Layered surf, foam and distant shorebirds.',level=.016,vary=False)
t = clock(12)
for i,(lo,hi) in enumerate([(85,530),(510,1630),(1750,6100)]):
    waves = (.55+.32*np.sin(TAU*t/6-i*.71)+.13*np.sin(TAU*t/4+i))**1.55
    put(0,filtered(t,lo,hi)*(.08+waves)/(i+1))
for a in [3.48,3.74,10.77]:
    bend(a,1720,1080,.28,.179,.031,.083,2.4,52)
finish(12)
for rush_mode in [False,True]:
    start('Groove','Rush rhythm' if rush_mode else 'Garden rhythm','Eight bars of hand drums, seed shakers, bass and plucked strings.',rush_mode,.046 if rush_mode else .033,.1,False)
    step=.125
    for bar,root in enumerate([0,0,-2,-5,0,3,-2,-5]):
        for i in range(16):
            a = (16*bar+i)*step+(.011 if i%2 else 0)
            if i in [0,6,8] or (rush_mode and i in [3,10,14]): drum(a,131 if i%4==0 else 147,.64 if i%4==0 else .4,.29)
            if i in [4,12,15] or (rush_mode and i in [2,7,11,13]): drum(a,184,.53 if i%4==0 else .31,.26)
            if i%2 or rush_mode: air(a,3350,8150,.086,rng.uniform(.061,.134),.007)
            if i in [0,8]: note(a,98*2**(root/12),.32,'string',.59)
            if i in ([0,3,6,10,12] if rush_mode else [3,10]) and bar!=3:
                n = [0,7,10,12,14,17,19][(bar*3+i)%7]
                note(a,196*2**(n/12),.29,'string',.62)
            if bar in [3,7] and i>11: note(a,286+i*4,.31,'shell',.16)
    finish(16)
Path('src/sound-bank.js').write_text('// Generated with tools/sound/build.py. Original synthesized recordings.\nwindow.AtollBank='+json.dumps(dict(rows=catalog,clips=bank),separators=(',',':'))+';\n')
print(len(catalog),'sounds',sum(r['seconds'] for r in catalog),'seconds')
