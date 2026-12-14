#!/usr/bin/env python3
"""
Generate an Apple Cupertino Squircle AppIcon for VectorCraft.
Design: Frosted obsidian substrate with amber-orange/goldenrod precision
pen nib, Bézier vector curves, control handles, and specular liquid rim.
Outputs 1024x1024 PNG and compiles VectorCraft.icns via iconutil.
"""

import math
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

def create_squircle_mask(size, radius_ratio=0.224):
    """Generate an Apple superellipse/squircle mask at high resolution."""
    mask = Image.new("L", (size * 4, size * 4), 0)
    draw = ImageDraw.Draw(mask)
    r = int(size * 4 * radius_ratio)
    draw.rounded_rectangle([0, 0, size * 4, size * 4], radius=r, fill=255)
    return mask.resize((size, size), Image.Resampling.LANCZOS)

def generate_master_icon(size=1024):
    """Render the master 1024x1024 VectorCraft App Icon."""
    # 1. Base Gradient: Deep Obsidian Titanium (#121318 -> #090a0d)
    bg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    bg_draw = ImageDraw.Draw(bg)
    for y in range(size):
        ratio = y / size
        r = int(18 - ratio * 9)
        g = int(19 - ratio * 9)
        b = int(24 - ratio * 11)
        bg_draw.line([(0, y), (size, y)], fill=(r, g, b, 255))

    mask = create_squircle_mask(size)

    # Specular rim & subtle goldenrod outline
    rim = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rim_draw = ImageDraw.Draw(rim)
    r_val = int(size * 0.224)
    rim_draw.rounded_rectangle([3, 3, size - 4, size - 4], radius=r_val, outline=(245, 158, 11, 70), width=4)
    rim_draw.rounded_rectangle([7, 7, size - 8, size - 8], radius=r_val - 2, outline=(255, 255, 255, 30), width=2)

    final_icon = Image.composite(bg, Image.new("RGBA", (size, size), (0, 0, 0, 0)), mask)
    final_icon = Image.alpha_composite(final_icon, rim)

    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    o_draw = ImageDraw.Draw(overlay)

    cx, cy = size // 2, int(size * 0.48)

    # 2. Ambient Radiant Vector Glow (Warm Amber & Tangerine: #f59e0b -> #ea580c)
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    for rad in range(340, 20, -10):
        alpha = int(45 * (1.0 - rad / 340.0))
        g_draw.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(245, 158, 11, alpha))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=16))
    final_icon = Image.alpha_composite(final_icon, glow)

    # 3. Precision Bézier Curve with Tangent Handles in Background
    # Cubic Bézier arc representing vector geometry
    pts = []
    # P0 = (200, 720), P1 = (280, 260), P2 = (744, 260), P3 = (824, 720)
    p0 = (int(size * 0.18), int(size * 0.72))
    p1 = (int(size * 0.28), int(size * 0.26))
    p2 = (int(size * 0.72), int(size * 0.26))
    p3 = (int(size * 0.82), int(size * 0.72))
    for t_step in range(101):
        t = t_step / 100.0
        bx = (1-t)**3 * p0[0] + 3*(1-t)**2 * t * p1[0] + 3*(1-t) * t**2 * p2[0] + t**3 * p3[0]
        by = (1-t)**3 * p0[1] + 3*(1-t)**2 * t * p1[1] + 3*(1-t) * t**2 * p2[1] + t**3 * p3[1]
        pts.append((bx, by))

    # Draw Bézier vector path with glowing cyan/amber gradient
    for w, a in [(12, 40), (8, 90), (4, 220)]:
        o_draw.line(pts, fill=(56, 189, 248, a), width=w, joint="curve")

    # Draw Tangent Handles & Control Points
    o_draw.line([p0, p1], fill=(255, 255, 255, 80), width=2)
    o_draw.line([p3, p2], fill=(255, 255, 255, 80), width=2)
    for pt in [p1, p2]:
        o_draw.ellipse([pt[0]-10, pt[1]-10, pt[0]+10, pt[1]+10], fill=(56, 189, 248, 255), outline=(255, 255, 255, 240), width=3)
    for pt in [p0, p3]:
        o_draw.rectangle([pt[0]-10, pt[1]-10, pt[0]+10, pt[1]+10], fill=(245, 158, 11, 255), outline=(255, 255, 255, 240), width=3)

    # 4. Stylized Goldenrod Precision Pen Nib (Foreground Motif)
    # Pen Nib geometry centered at cx, cy + 20
    nib_scale = 3.4
    nx, ny = cx, cy + 30

    # Nib body contour
    nib_contour = [
        (nx, ny - 130 * nib_scale),                     # Top sharp tip
        (nx + 32 * nib_scale, ny - 60 * nib_scale),      # Right flare
        (nx + 40 * nib_scale, ny + 30 * nib_scale),      # Right waist
        (nx + 28 * nib_scale, ny + 90 * nib_scale),      # Right collar
        (nx - 28 * nib_scale, ny + 90 * nib_scale),      # Left collar
        (nx - 40 * nib_scale, ny + 30 * nib_scale),      # Left waist
        (nx - 32 * nib_scale, ny - 60 * nib_scale),      # Left flare
    ]

    # Nib Drop Shadow
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    s_draw = ImageDraw.Draw(shadow)
    s_draw.polygon(nib_contour, fill=(0, 0, 0, 140))
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=12))
    final_icon = Image.alpha_composite(final_icon, shadow)

    # Nib fill: Radiant Gold/Amber Gradient
    o_draw.polygon(nib_contour, fill=(245, 158, 11, 255), outline=(254, 243, 199, 230), width=int(2 * nib_scale))

    # Inner nib heart / breather hole & ink slit
    # Ink slit line from tip to breather hole
    o_draw.line([(nx, ny - 128 * nib_scale), (nx, ny - 15 * nib_scale)], fill=(15, 17, 23, 255), width=int(3 * nib_scale))
    # Breather hole (Apple squircle keyhole or circle)
    b_rad = 12 * nib_scale
    o_draw.ellipse([nx - b_rad, ny - 15 * nib_scale - b_rad, nx + b_rad, ny - 15 * nib_scale + b_rad], fill=(15, 17, 23, 255))

    # Nib decorative horizontal band
    o_draw.line([(nx - 36 * nib_scale, ny + 30 * nib_scale), (nx + 36 * nib_scale, ny + 30 * nib_scale)], fill=(254, 243, 199, 210), width=int(3 * nib_scale))

    # Pen holder shaft base
    shaft_rect = [nx - 26 * nib_scale, ny + 90 * nib_scale, nx + 26 * nib_scale, ny + 135 * nib_scale]
    o_draw.rounded_rectangle(shaft_rect, radius=5*nib_scale, fill=(30, 34, 46, 255), outline=(255, 255, 255, 60), width=int(1.5*nib_scale))

    final_icon = Image.alpha_composite(final_icon, overlay)
    return final_icon

def export_iconset(master_img, iconset_dir):
    """Generate all required Apple .iconset dimensions."""
    os.makedirs(iconset_dir, exist_ok=True)
    specs = [
        ("icon_16x16.png", 16),
        ("icon_16x16@2x.png", 32),
        ("icon_32x32.png", 32),
        ("icon_32x32@2x.png", 64),
        ("icon_128x128.png", 128),
        ("icon_128x128@2x.png", 256),
        ("icon_256x256.png", 256),
        ("icon_256x256@2x.png", 512),
        ("icon_512x512.png", 512),
        ("icon_512x512@2x.png", 1024),
    ]
    for filename, sz in specs:
        resized = master_img.resize((sz, sz), Image.Resampling.LANCZOS)
        resized.save(os.path.join(iconset_dir, filename), "PNG", optimize=True)

def main():
    root = Path(__file__).resolve().parent.parent
    iconset_dir = root / "AppIcon.iconset"
    icns_path = root / "VectorCraft.icns"
    png_path = root / "icon-512.png"
    
    print("[VectorCraft] Rendering new Apple Liquid Glass Master Icon...")
    master = generate_master_icon(1024)
    master.resize((512, 512), Image.Resampling.LANCZOS).save(png_path, "PNG")
    print(f"[VectorCraft] Icon PNG saved to {png_path}")

    print("[VectorCraft] Generating iconset...")
    export_iconset(master, str(iconset_dir))

    print(f"[VectorCraft] Compiling {icns_path} via iconutil...")
    subprocess.run(["iconutil", "-c", "icns", str(iconset_dir), "-o", str(icns_path)], check=True)
    subprocess.run(["rm", "-rf", str(iconset_dir)], check=True)
    print(f"[VectorCraft] Successfully compiled {icns_path}!")

if __name__ == "__main__":
    main()
