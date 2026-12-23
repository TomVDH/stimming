"""Cut a web print from the 30 fps master. Keep the source and fonts outside the toy."""
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont
import cv2
import numpy as np


def title(path):
    # Draw at twice the print resolution. Only the finished art goes in the film.
    sheet = Image.new('RGB', (2560, 1440), '#f9f4e7')
    d = ImageDraw.Draw(sheet)
    fonts = Path.home() / 'Library/Fonts/Google Fonts'
    ink, red, gold = '#201d17', '#922b1a', '#9e743c'

    def text(x, y, s, family, size, colour=ink, anchor='ls'):
        font = ImageFont.truetype(str(next(fonts.glob(f'*/{family}.ttf'))), size * 2)
        d.text((x*2, y*2), s, font=font, fill=colour, anchor=anchor)

    def line(points, colour, width=1):
        d.line([(x*2, y*2) for x,y in points], fill=colour, width=width*2, joint='curve')

    # The upside-down orb above the tavern, drawn as a printer's device.
    d.ellipse((1224, 242, 1336, 354), outline=red, width=5)
    d.ellipse((1233, 251, 1327, 345), outline=red, width=2)
    d.arc((1228, 252, 1332, 306), 0, 180, fill=red, width=5)
    d.arc((1228, 260, 1332, 314), 0, 180, fill=red, width=2)
    line([(638, 157), (638, 172)], red, 2)
    line([(642, 157), (642, 172)], red)
    line([(640, 177), (640, 201)], red, 3)
    line([(631, 188), (649, 188)], red, 3)
    for side in [-1, 1]:
        def point(x,y):
            return (640+side*x, y)
        line([point(46, 150), point(163, 150)], gold)
        for i in [46, 175]:
            d.polygon([(x*2, y*2) for x,y in [point(i-6, 150), point(i, 146),
                       point(i+6, 150), point(i, 154)]], fill=gold)
    text(640, 258, 'Pieter Bruegel de Oude', 'eb-garamond-italic', 39, ink, 'ms')
    for y, small, rest in [(391, 'De', 'aanzin'), (515, 'v/d', 'ereld')]:
        text(427, y-6, small, 'eb-garamond-500italic', 74, ink, 'rs')
        text(466, y, 'W', 'almendra-regular', 149, red)
        text(595, y, rest, 'eb-garamond-500', 138)
    text(640, 597, 'M  D  L  I  X', 'eb-garamond-500', 23, gold, 'ms')
    rng = np.random.default_rng(1559)
    grain = rng.normal(0, 3, (1440, 2560)).astype(np.float32)
    fibres = cv2.GaussianBlur(grain, (0,0), 7, sigmaY=2)*5
    Image.fromarray(np.clip(np.asarray(sheet)+(grain+fibres)[:,:,None],0,255).astype('uint8')).save(path)


def encode(master, work):
    card = work/'wordmark.png'
    title(card)
    # Replace the release date with a longer pullback. Keep the music in sync.
    filters = (
        '[0:v]scale=1280:720:flags=lanczos,split[film][pull];'
        '[film]trim=end_frame=1620,setpts=PTS-STARTPTS[a];'
        '[pull]trim=start_frame=1657:end_frame=1681,setpts=2.56*(PTS-STARTPTS),fps=30,'
        'tpad=stop_mode=clone:stop=2,trim=end_frame=61[b];'
        '[1:v]scale=1280:720:flags=lanczos,format=yuv420p,setsar=1,'
        'tpad=stop_mode=clone:stop=134,fade=t=out:st=4:d=0.5[c];'
        '[a][b][c]concat=n=3:v=1:a=0,format=yuv420p[v]'
    )
    for run in (1, 2):
        args = ['ffmpeg','-y','-v','error','-threads','4','-i',str(master),'-framerate','30',
                '-i',str(card),'-filter_complex',filters,'-map','[v]','-c:v','libx264',
                '-preset','slow','-threads','4','-b:v','1120k','-g','120','-r','30',
                '-pass',str(run),'-passlogfile',str(work/'intro-pass')]
        tail = ['-an','-f','null','-'] if run == 1 else [
            '-map','0:a','-af','atrim=end=60.53,afade=t=out:st=58.9:d=1.6','-c:a','aac',
            '-b:a','128k','-movflags','+faststart','-map_metadata','-1',str(work/'intro.mp4')]
        subprocess.run(args+tail, check=True)


if __name__ == '__main__':
    encode(Path(sys.argv[1]), Path(sys.argv[2]))
