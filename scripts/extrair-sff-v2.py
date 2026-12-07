"""Extrai sprites de um arquivo MUGEN SFF v2 para PNGs com transparência.

Uso: python scripts/extrair-sff-v2.py entrada.sff pasta-de-saida
Sem dependências externas. Formato: https://github.com/fakoli/FightersParadise/blob/main/docs/format-specs/sff-v2.md
"""

import argparse
import csv
from pathlib import Path
import struct
import zlib


PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


def chunk(kind, payload):
    return (struct.pack(">I", len(payload)) + kind + payload
            + struct.pack(">I", zlib.crc32(kind + payload) & 0xFFFFFFFF))


def png_chunks(png):
    if not png.startswith(PNG_MAGIC):
        raise ValueError("sprite não contém um PNG válido")
    pos = len(PNG_MAGIC)
    while pos + 12 <= len(png):
        size = struct.unpack_from(">I", png, pos)[0]
        end = pos + size + 12
        if end > len(png):
            raise ValueError("bloco PNG incompleto")
        kind = png[pos + 4:pos + 8]
        payload = png[pos + 8:pos + 8 + size]
        yield kind, payload
        pos = end
        if kind == b"IEND":
            return
    raise ValueError("PNG sem bloco IEND")


def lz5_pixels(blob, expected):
    size = struct.unpack_from("<I", blob)[0]
    if size != expected:
        raise ValueError(f"LZ5: tamanho {size}, esperado {expected}")
    stream = blob[4:]
    out = bytearray(size)
    pos = 0
    dest = 0
    recycled = 0
    recycled_bits = 0

    def take():
        nonlocal pos
        if pos >= len(stream):
            raise ValueError("LZ5 truncado")
        value = stream[pos]
        pos += 1
        return value

    while dest < size:
        control = take()
        for bit in range(8):
            if dest >= size:
                break
            token = take()
            if control & (1 << bit):
                if token & 0x3F:
                    recycled |= (token & 0xC0) >> recycled_bits
                    recycled_bits += 2
                    length = (token & 0x3F) + 1
                    if recycled_bits < 8:
                        distance = take() + 1
                    else:
                        distance = recycled + 1
                        recycled = 0
                        recycled_bits = 0
                else:
                    distance = ((token << 2) | take()) + 1
                    length = take() + 3
                if distance > dest:
                    raise ValueError("LZ5: referência anterior inválida")
                for _ in range(min(length, size - dest)):
                    out[dest] = out[dest - distance]
                    dest += 1
            elif token & 0xE0:
                length = token >> 5
                color = token & 0x1F
                count = min(length, size - dest)
                out[dest:dest + count] = bytes([color]) * count
                dest += count
            else:
                length = take() + 8
                dest += min(length, size - dest)
    return bytes(out)


def indexed_png(width, height, pixels, plte, alpha):
    rows = b"".join(b"\x00" + pixels[y * width:(y + 1) * width]
                    for y in range(height))
    return (PNG_MAGIC
            + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 3, 0, 0, 0))
            + chunk(b"PLTE", plte)
            + chunk(b"tRNS", alpha)
            + chunk(b"IDAT", zlib.compress(rows, 9))
            + chunk(b"IEND", b""))


def recolor_png(png, plte, alpha):
    output = bytearray(PNG_MAGIC)
    has_palette = False
    for kind, payload in png_chunks(png):
        if kind == b"PLTE":
            output += chunk(b"PLTE", plte)
            output += chunk(b"tRNS", alpha)
            has_palette = True
        elif kind != b"tRNS":
            output += chunk(kind, payload)
    if not has_palette:
        raise ValueError("PNG indexado sem paleta")
    return bytes(output)


def extract(source, output):
    data = source.read_bytes()
    if data[:12] != b"ElecbyteSpr\0" or data[15] != 2:
        raise ValueError("arquivo não é SFF v2")
    sprite_off, count, palette_off, palette_count, ldata, _, tdata, _ = struct.unpack_from(
        "<8I", data, 36)
    sprites = [struct.unpack_from("<4H2hHBBIIHH", data, sprite_off + i * 28)
               for i in range(count)]
    palettes = [struct.unpack_from("<4HII", data, palette_off + i * 16)
                for i in range(palette_count)]

    def palette(index):
        seen = set()
        while palettes[index][5] == 0:
            if index in seen:
                raise ValueError("ciclo de paletas vinculadas")
            seen.add(index)
            index = palettes[index][3]
        _, _, colors, _, offset, length = palettes[index]
        raw = data[ldata + offset:ldata + offset + length]
        if len(raw) < colors * 4 or colors > 256:
            raise ValueError(f"paleta {index} incompleta")
        rgb = bytearray(768)
        alpha = bytearray([255] * 256)
        alpha[0] = 0
        for i in range(colors):
            rgb[i * 3:i * 3 + 3] = raw[i * 4:i * 4 + 3]
            if i:
                alpha[i] = raw[i * 4 + 3]
        return bytes(rgb), bytes(alpha)

    def resolved_sprite(index):
        seen = set()
        while sprites[index][10] == 0:
            if index in seen:
                raise ValueError("ciclo de sprites vinculados")
            seen.add(index)
            index = sprites[index][6]
        return index, sprites[index]

    output.mkdir(parents=True, exist_ok=True)
    rows = []
    for index, entry in enumerate(sprites):
        group, image, width, height, axis_x, axis_y, link, _, _, _, _, palette_index, _ = entry
        source_index, actual = resolved_sprite(index)
        fmt = actual[7]
        base = tdata if actual[12] & 1 else ldata
        blob = data[base + actual[9]:base + actual[9] + actual[10]]
        if len(blob) != actual[10]:
            raise ValueError(f"sprite {index}: dados incompletos")
        if fmt in (10, 11, 12):
            png = blob[4:]
            if fmt == 10:
                plte, alpha = palette(palette_index)
                png = recolor_png(png, plte, alpha)
            else:
                list(png_chunks(png))  # confirma que há um PNG completo
        elif fmt == 4:
            plte, alpha = palette(palette_index)
            pixels = lz5_pixels(blob, actual[2] * actual[3])
            png = indexed_png(actual[2], actual[3], pixels, plte, alpha)
        else:
            raise ValueError(f"sprite {index}: formato {fmt} não suportado")
        name = f"{group}_{image:04d}.png"
        (output / name).write_bytes(png)
        rows.append((index, group, image, width, height, axis_x, axis_y,
                     palette_index, source_index if source_index != index else "", fmt, name))

    with (output / "sprites.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(("indice", "grupo", "quadro", "largura", "altura", "eixo_x",
                         "eixo_y", "paleta", "vinculado_ao_indice", "formato", "arquivo"))
        writer.writerows(rows)
    return len(rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("entrada", type=Path)
    parser.add_argument("saida", type=Path)
    args = parser.parse_args()
    total = extract(args.entrada, args.saida)
    print(f"Extraídos {total} sprites PNG em {args.saida}")
