"""Exporta as folhas do arsenal para ícones e peças animadas. Requer Pillow e NumPy."""
from pathlib import Path
from collections import deque
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public/assets"
SOURCE = ROOT / "arte-fonte/arsenal-shinobi"
GEAR = ASSETS / "itens/equipados"
ICONS = ASSETS / "itens/icones"
HAIR = ASSETS / "personagem/cabelos"
POSES = json.loads((ASSETS / "personagem/poses.json").read_text())
SHEETS = {
  "vestes": [
    "colete-chunin",
    "colete-dunas",
    "couraca-kiri",
    "samurai-rubra",
    "armadura-bambu",
    "samurai-violeta",
    "couraca-solar",
    "manto-nuvens",
    "poncho-cascata",
    "haori-hokage",
    "kimono-serpente",
    "jaqueta-cientifica",
    "mascara-coruja",
    "mascara-espiral",
    "mascara-hannya",
    "visor-kara"
  ],
  "arsenal": [
    "cutelo-kiri",
    "espada-tubarao",
    "machado-pedreira",
    "machado-chakra",
    "tchaco-folha",
    "bastao-triplo",
    "bastao-peregrino",
    "foice-tripla",
    "kanabo-ferro",
    "clava-raiz",
    "gunbai-guerra",
    "rolo-bambu",
    "rolo-pacto",
    "rolo-cartografia",
    "rolo-interdito",
    "rolo-cartucho"
  ],
  "botas": [
    "bota-couro",
    "bota-nevoa",
    "geta-junco",
    "greva-lacada",
    "bota-relampago",
    "bota-propulsora"
  ],
  "cabelos": [
    "topknot",
    "braid",
    "bowl",
    "buns",
    "crest",
    "silver"
  ],
  "reliquias": [
    "kunai-sombra",
    "kunai-jade",
    "kunai-brasa",
    "kunai-geada",
    "kabuto-rubro",
    "elmo-ferro",
    "kabuto-marfim",
    "kabuto-dourado",
    "colete-noite",
    "colete-rubro",
    "samurai-ferro",
    "samurai-jade"
  ]
}
CLOAKS = {"manto-nuvens", "poncho-cascata", "haori-hokage"}
GARMENTS = set(SHEETS["vestes"][:12] + SHEETS["reliquias"][8:])
CELL = 96


def png(path):
    with Image.open(path) as image:
        return image.convert("RGBA")


def separators(occupancy, count):
    # Locate the clear gutter separating each pair of cells.
    step = len(occupancy) / count
    cuts = [0]
    for i in range(1, count):
        center = round(i * step)
        margin = round(step * .22)
        cut = min(range(center - margin, center + margin + 1),
                  key=lambda x: (occupancy[x], abs(x - center)))
        cuts.append(cut)
    return cuts + [len(occupancy)]


def extract_sheet(name, columns):
    source = png(SOURCE / (name + ".png"))
    alpha = np.array(source.getchannel("A"))
    alpha[alpha < 18] = 0
    source.putalpha(Image.fromarray(alpha))
    rows = len(SHEETS[name]) // columns
    ys = separators((alpha > 80).sum(axis=1), rows)
    for row,(top,bottom) in enumerate(zip(ys, ys[1:])):
        xs = separators((alpha[top:bottom] > 80).sum(axis=0), columns)
        for col,(left,right) in enumerate(zip(xs, xs[1:])):
            cell = source.crop((left, top, right, bottom))
            if name == "cabelos" and row == 0 and col < 2:
                # The braid tip crosses the topknot's rectangular cell.
                pair = source.crop((0, top, xs[2], bottom))
                silhouette = pair.getchannel("A").point(lambda a: 255 if a >= 60 else 0)
                yy, xx = np.nonzero(np.asarray(silhouette))
                nearest = np.argmin((xx - (left + right)//2)**2 + (yy - pair.height//2)**2)
                ImageDraw.floodfill(silhouette, (int(xx[nearest]), int(yy[nearest])), 128)
                selected = silhouette.point(lambda a: 255 if a == 128 else 0).filter(ImageFilter.MaxFilter(5))
                pair.putalpha(Image.fromarray(np.minimum(np.asarray(pair.getchannel("A")), np.asarray(selected))))
                cell = pair
            # Measure the visible ink, ignoring single low-alpha fringe pixels.
            box = cell.getchannel("A").point(lambda a: 255 if a >= 100 else 0).getbbox()
            if not box:
                raise ValueError(f"{name}: célula vazia {row}, {col}")
            yield SHEETS[name][row * columns + col], cell.crop(box)


def save_icon(sprite, item):
    icon = Image.new("RGBA",(64,64))
    tile = ImageOps.contain(sprite,(59,59),Image.Resampling.LANCZOS)
    icon.alpha_composite(tile, ((64-tile.width)//2,(64-tile.height)//2))
    icon.save(ICONS / (item+".png"))


def components(cell):
    mask = np.array(cell.getchannel("A")) > 90
    boxes = []
    for y,x in zip(*np.nonzero(mask)):
        if not mask[y,x]:
            continue
        points = [(x,y)]
        mask[y,x] = False
        for px,py in points:
            for nx,ny in ((px+1,py),(px-1,py),(px,py+1),(px,py-1)):
                if 0<=nx<CELL and 0<=ny<CELL and mask[ny,nx]:
                    points.append((nx,ny))
                    mask[ny,nx] = False
        if len(points) >= 4:
            xx,yy=zip(*points)
            boxes.append((min(xx),min(yy),max(xx)+1,max(yy)+1))
    return boxes


def posed_layer(sprite, item, mask, boots=False):
    sheet = Image.new("RGBA", mask.size)
    for frames in POSES.values():
        for row,col,hx,hy,tilt,*_ in frames:
            x,y=int(col)*CELL,int(row)*CELL
            frame=mask.crop((x,y,x+CELL,y+CELL))
            boxes=components(frame) if boots else [frame.getbbox()]
            out=Image.new("RGBA",(CELL,CELL))
            for box in boxes:
                if not box:
                    continue
                left,top,right,bottom=box
                if boots:
                    h=max(7,min(14,bottom-top+1))
                    w=min(max(10,right-left+2),round(h*1.85))
                    tile=sprite.resize((w,h),Image.Resampling.LANCZOS)
                    pos=(round((left+right-w)/2),bottom-h)
                else:
                    long=item in CLOAKS or item=="kimono-serpente"
                    h=min(36,max(17,bottom-top+(8 if long else 1)))
                    w=min(33,max(17,round(h*sprite.width/sprite.height)))
                    tile=sprite.resize((w,h),Image.Resampling.LANCZOS)
                    tile=tile.rotate(-tilt*50,Image.Resampling.BICUBIC,expand=True)
                    pos=(round((left+right-tile.width)/2),round(top+(h-tile.height)/2))
                out.alpha_composite(tile,pos)
            sheet.alpha_composite(out,(x,y))
    sheet.save(GEAR/(item+".png"))


def neutral(image):
    gray=ImageOps.grayscale(image)
    rgb=Image.merge("RGBA",(gray,gray,gray,image.getchannel("A")))
    return rgb


def old_attachments():
    # The earlier catalog used opaque 64px icon tiles. Strip the connected background.
    for item in ("bolsa-kunai","bolsa-tatica","amuleto-selo","pergaminho-basico",
                 "pergaminho-selo","pergaminho-sombras","pergaminho-invocacao","pergaminho-criacao"):
        rgba=np.array(png(ICONS/(item+".png")))
        bg=rgba[0,0,:3].astype(int)
        empty=np.max(np.abs(rgba[:,:,:3].astype(int)-bg),axis=2)<12
        queue=deque([(0,0)])
        while queue:
            x,y=queue.popleft()
            if x<0 or y<0 or x>=rgba.shape[1] or y>=rgba.shape[0] or not empty[y,x]:
                continue
            empty[y,x]=False
            rgba[y,x,3]=0
            queue.extend(((x-1,y),(x+1,y),(x,y-1),(x,y+1)))
        out=Image.fromarray(rgba)
        out.crop(out.getbbox()).save(GEAR/(item+".png"))


if __name__ == "__main__":
    vest=png(GEAR/"vest.png")
    boot_mask=png(ROOT/"arte-fonte/itens/mascaras/boots.png")
    for name,columns in (("vestes",4),("arsenal",4),("botas",3),("cabelos",3),("reliquias",4)):
        for item,sprite in extract_sheet(name,columns):
            if name=="cabelos":
                neutral(ImageOps.contain(sprite,(128,128))).save(HAIR/("hair-"+item+"-side.png"))
                continue
            save_icon(sprite,item)
            if item in GARMENTS:
                posed_layer(sprite,item,vest)
                if item in CLOAKS:
                    rear=sprite.crop((0,0,round(sprite.width*.55),sprite.height))
                    ImageOps.contain(rear,(100,100)).save(GEAR/(item+"-cape.png"))
            elif name=="botas":
                posed_layer(sprite,item,boot_mask,boots=True)
            else:
                angle={"bastao-peregrino":-43,"foice-tripla":-43,"gunbai-guerra":-17,
                       "tchaco-folha":-70,"kanabo-ferro":-14,"clava-raiz":-14}.get(item,0)
                cut=sprite.rotate(angle,Image.Resampling.BICUBIC,expand=True)
                cut=cut.crop(cut.getbbox())
                ImageOps.contain(cut,(140,140)).save(GEAR/(item+".png"))
    for path in HAIR.glob("hair-*-side.png"):
        image=png(path)
        neutral(image).save(path)
    old_attachments()
