"""
Processes raw dark-background statue portraits into alpha-cutout RGBA textures,
relief depth maps, and Sobel normal maps for photorealistic 3D candlelight rendering.
"""
import os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(BASE_DIR, "raw_assets")
OUT_DIR = os.path.join(BASE_DIR, "public", "statues")


def flood_fill_background_mask(arr: np.ndarray, lum_thresh: float = 8.5, channel_thresh: float = 11.5) -> np.ndarray:
    """Returns boolean mask where True means exterior pure-black background connected to image border."""
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    max_ch = np.max(arr, axis=2)
    is_void = (lum <= lum_thresh) & (max_ch <= channel_thresh)
    h, w = lum.shape
    visited = np.zeros((h, w), dtype=bool)
    queue = deque()

    # Seed from all 4 image edges where pixels are near-black
    for x in range(w):
        if is_void[0, x]:
            visited[0, x] = True
            queue.append((0, x))
        if is_void[h - 1, x]:
            visited[h - 1, x] = True
            queue.append((h - 1, x))
    for y in range(h):
        if is_void[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            queue.append((y, 0))
        if is_void[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            queue.append((y, w - 1))

    while queue:
        cy, cx = queue.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if is_void[ny, nx]:
                    visited[ny, nx] = True
                    queue.append((ny, nx))

    return visited


def compute_distance_dome(fg_mask: np.ndarray) -> np.ndarray:
    """Fast separable 2D Euclidean-like silhouette distance falloff via iterative smoothing."""
    fg_img = Image.fromarray((fg_mask * 255).astype(np.uint8), mode="L")
    # Multi-radius blur gives clean volumetric dome depth inside silhouette
    b1 = np.array(fg_img.filter(ImageFilter.GaussianBlur(radius=18)), dtype=np.float32) / 255.0
    b2 = np.array(fg_img.filter(ImageFilter.GaussianBlur(radius=48)), dtype=np.float32) / 255.0
    dome = (0.45 * b1 + 0.55 * b2) * fg_mask
    if dome.max() > 0:
        dome = dome / dome.max()
    return dome


def process_statue(src_path: str, out_stem: str, size: int = 1024) -> None:
    img = Image.open(src_path).convert("RGB")
    # Pad/letterbox cleanly into square canvas preserving aspect ratio
    w, h = img.size
    side = max(w, h)
    square = Image.new("RGB", (side, side), (0, 0, 0))
    square.paste(img, ((side - w) // 2, (side - h) // 2))
    square = square.resize((size, size), Image.Resampling.LANCZOS)

    arr = np.array(square, dtype=np.float32)
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]

    bg_mask = flood_fill_background_mask(arr, lum_thresh=8.5, channel_thresh=11.5)
    fg_mask = (~bg_mask).astype(np.float32)

    # Anti-aliased clean cutout without dark edge fringe
    fg_pil = Image.fromarray((fg_mask * 255).astype(np.uint8), mode="L")
    eroded = np.array(fg_pil.filter(ImageFilter.MinFilter(3)), dtype=np.float32) / 255.0
    soft_alpha = np.array(
        Image.fromarray((eroded * 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(radius=1.1)),
        dtype=np.float32,
    )
    alpha = np.where(eroded > 0.5, 255.0, np.where(fg_mask > 0.5, soft_alpha * 0.9, 0.0))
    alpha = np.clip(alpha, 0, 255).astype(np.uint8)

    rgba = np.dstack([arr.astype(np.uint8), alpha])
    Image.fromarray(rgba, mode="RGBA").save(os.path.join(OUT_DIR, f"{out_stem}.png"), optimize=True)

    # Smooth volumetric relief depth map (dome + fine surface luminance relief)
    dome = compute_distance_dome(fg_mask)
    lum_norm = np.clip(lum / 255.0, 0.0, 1.0) * fg_mask
    lum_smooth = (
        np.array(
            Image.fromarray((lum_norm * 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(radius=3.5)),
            dtype=np.float32,
        )
        / 255.0
    )
    depth = np.clip((0.72 * dome + 0.28 * lum_smooth) * fg_mask, 0.0, 1.0)
    depth_u8 = (depth * 255).astype(np.uint8)
    Image.fromarray(depth_u8, mode="L").save(os.path.join(OUT_DIR, f"{out_stem}_depth.png"), optimize=True)

    # Compute tangent-space Sobel normal map from smoothed depth + fine detail
    detail = 0.55 * depth + 0.45 * lum_norm
    gy, gx = np.gradient(detail)
    strength = 4.2
    nx = -gx * strength
    ny = gy * strength
    nz = np.ones_like(detail)
    norm_len = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    nx /= norm_len
    ny /= norm_len
    nz /= norm_len

    normal_rgb = np.dstack([
        np.clip((nx * 0.5 + 0.5) * 255, 0, 255),
        np.clip((ny * 0.5 + 0.5) * 255, 0, 255),
        np.clip((nz * 0.5 + 0.5) * 255, 0, 255),
    ]).astype(np.uint8)
    Image.fromarray(normal_rgb, mode="RGB").save(os.path.join(OUT_DIR, f"{out_stem}_normal.png"), optimize=True)
    print(f"Processed {out_stem}: RGBA + depth + normal saved.")


def generate_medicine_buddha_variant(shakyamuni_path: str) -> None:
    """Creates Bhaisajyaguru (药师琉璃光如来) with luminous lapis-lazuli sapphire robe patina and glowing healing bowl."""
    if not os.path.exists(shakyamuni_path):
        return
    rgba = np.array(Image.open(shakyamuni_path).convert("RGBA"), dtype=np.float32)
    h, w, _ = rgba.shape
    yy, xx = np.mgrid[0:h, 0:w]

    # Subtle cool lapis-lazuli shadow tint on bronze folds while keeping warm gold skin highlights
    rgb = rgba[:, :, :3].copy()
    alpha = rgba[:, :, 3]
    lum = (0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]) / 255.0

    # Shift mid-dark shadow tones gently toward sapphire-lapis blue
    shadow_weight = np.clip((0.55 - lum) * 1.4, 0.0, 0.52)
    rgb[:, :, 0] = rgb[:, :, 0] * (1.0 - shadow_weight * 0.55)
    rgb[:, :, 1] = rgb[:, :, 1] * (1.0 - shadow_weight * 0.12) + shadow_weight * 32.0
    rgb[:, :, 2] = np.clip(rgb[:, :, 2] + shadow_weight * 125.0, 0, 255)

    # Radiant sapphire-cyan glaze on the held medicine bowl around center-lap (x~0.50, y~0.535)
    bx, by = w * 0.502, h * 0.532
    dist_bowl = np.sqrt(((xx - bx) / (w * 0.042)) ** 2 + ((yy - by) / (h * 0.032)) ** 2)
    bowl_mask = np.clip(1.0 - dist_bowl, 0.0, 1.0) ** 1.3
    rgb[:, :, 0] = rgb[:, :, 0] * (1 - bowl_mask * 0.72) + bowl_mask * 45.0
    rgb[:, :, 1] = rgb[:, :, 1] * (1 - bowl_mask * 0.35) + bowl_mask * 165.0
    rgb[:, :, 2] = np.clip(rgb[:, :, 2] * (1 - bowl_mask * 0.15) + bowl_mask * 235.0, 0, 255)

    # Soft radiant blue-turquoise aura behind the ushnisha/halo ring
    hx, hy = w * 0.50, h * 0.195
    dist_halo = np.sqrt(((xx - hx) / (w * 0.14)) ** 2 + ((yy - hy) / (h * 0.14)) ** 2)
    halo_mask = np.clip(1.0 - dist_halo, 0.0, 1.0) * (1.0 - np.clip(lum * 1.6, 0.0, 1.0)) * 0.45
    rgb[:, :, 1] = np.clip(rgb[:, :, 1] + halo_mask * 95.0, 0, 255)
    rgb[:, :, 2] = np.clip(rgb[:, :, 2] + halo_mask * 155.0, 0, 255)

    out_rgba = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), alpha.astype(np.uint8)])
    Image.fromarray(out_rgba, mode="RGBA").save(os.path.join(OUT_DIR, "medicine_buddha.png"), optimize=True)

    # Reuse matching depth & normal maps
    for suffix in ("_depth.png", "_normal.png"):
        src_map = os.path.join(OUT_DIR, f"shakyamuni{suffix}")
        dst_map = os.path.join(OUT_DIR, f"medicine_buddha{suffix}")
        if os.path.exists(src_map):
            Image.open(src_map).save(dst_map, optimize=True)
    print("Generated medicine_buddha variant RGBA + depth + normal.")


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    for fname in sorted(os.listdir(RAW_DIR)):
        stem, ext = os.path.splitext(fname)
        if ext.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
            continue
        process_statue(os.path.join(RAW_DIR, fname), stem)
    generate_medicine_buddha_variant(os.path.join(OUT_DIR, "shakyamuni.png"))


if __name__ == "__main__":
    main()
