using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class NinjaArmory
{
    private const PixelFormat Format = PixelFormat.Format32bppArgb;

    public static Bitmap Extract(Bitmap source, Rectangle bounds, bool clearMatte)
    {
        return Extract(source, bounds, clearMatte, false);
    }

    public static Bitmap Extract(Bitmap source, Rectangle bounds, bool clearMatte, bool darkMatte)
    {
        var tile = source.Clone(bounds, Format);
        try
        {
            Rectangle visible = Rectangle.Empty;
            Transform(tile, (pixels, stride) =>
            {
                if (clearMatte || darkMatte) RemoveExteriorMatte(pixels, stride, tile.Width, tile.Height, darkMatte);
                int left = tile.Width, right = -1, top = tile.Height, bottom = -1;
                for (int y = 0; y < tile.Height; y++)
                for (int x = 0; x < tile.Width; x++)
                {
                    if (pixels[y * stride + x * 4 + 3] < 45) continue;
                    left = Math.Min(left, x);
                    right = Math.Max(right, x);
                    top = Math.Min(top, y);
                    bottom = Math.Max(bottom, y);
                }
                if (right >= left) visible = Rectangle.FromLTRB(left, top, right + 1, bottom + 1);
            });
            if (visible.IsEmpty) throw new ArgumentException("Empty item crop: " + bounds);
            return tile.Clone(visible, Format);
        }
        finally { tile.Dispose(); }
    }

    public static Bitmap Tint(Bitmap source, Color dark, Color light, bool preserveGold)
    {
        var tile = source.Clone(new Rectangle(0, 0, source.Width, source.Height), Format);
        Transform(tile, (pixels, stride) =>
        {
            for (int y = 0; y < tile.Height; y++)
            for (int x = 0; x < tile.Width; x++)
            {
                int p = y * stride + x * 4;
                if (pixels[p + 3] == 0) continue;
                if (preserveGold && pixels[p + 2] - pixels[p] > 36 && pixels[p + 1] - pixels[p] > 24) continue;
                double luma = pixels[p] * .16 + pixels[p + 1] * .56 + pixels[p + 2] * .28;
                double highlight = Math.Min(1, Math.Max(0, (luma - 27) / 124));
                double outline = Math.Min(1, .44 + luma / 76);
                pixels[p] = Blend(dark.B, light.B, highlight, outline);
                pixels[p + 1] = Blend(dark.G, light.G, highlight, outline);
                pixels[p + 2] = Blend(dark.R, light.R, highlight, outline);
            }
        });
        return tile;
    }

    public static void OpenVisor(Bitmap helmet, double left, double top, double bottom)
    {
        Transform(helmet, (pixels, stride) =>
        {
            for (int y = (int)(helmet.Height * top); y < helmet.Height * bottom; y++)
            for (int x = (int)(helmet.Width * left); x < helmet.Width; x++)
            {
                int p = y * stride + x * 4;
                int max = Math.Max(pixels[p], Math.Max(pixels[p + 1], pixels[p + 2]));
                if (max < 69) pixels[p + 3] = 0;
            }
        });
    }

    public static Bitmap Rotate(Bitmap source, float degrees)
    {
        double angle = degrees * Math.PI / 180;
        int width = (int)Math.Ceiling(source.Width * Math.Abs(Math.Cos(angle)) + source.Height * Math.Abs(Math.Sin(angle))) + 4;
        int height = (int)Math.Ceiling(source.Width * Math.Abs(Math.Sin(angle)) + source.Height * Math.Abs(Math.Cos(angle))) + 4;
        using (var canvas = new Bitmap(width, height, Format))
        {
            using (var graphics = Graphics.FromImage(canvas))
            {
                graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
                graphics.TranslateTransform(width / 2f, height / 2f);
                graphics.RotateTransform(degrees);
                graphics.DrawImage(source, -source.Width / 2f, -source.Height / 2f, source.Width, source.Height);
            }
            return Extract(canvas, new Rectangle(0, 0, width, height), false);
        }
    }

    private static byte Blend(byte dark, byte light, double highlight, double shade)
    {
        return (byte)Math.Round((dark + (light - dark) * highlight) * shade);
    }

    public static void SaveFit(Bitmap source, string path, int limit, bool icon)
    {
        double scale = (double)limit / Math.Max(source.Width, source.Height);
        int w = Math.Max(1, (int)Math.Round(source.Width * scale));
        int h = Math.Max(1, (int)Math.Round(source.Height * scale));
        using (var canvas = new Bitmap(icon ? 64 : w, icon ? 64 : h, Format))
        using (var graphics = Graphics.FromImage(canvas))
        {
            if (icon) graphics.Clear(Color.FromArgb(24, 25, 34));
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            graphics.DrawImage(source, (canvas.Width - w) / 2, (canvas.Height - h) / 2, w, h);
            canvas.Save(path, ImageFormat.Png);
        }
    }

    private static void RemoveExteriorMatte(byte[] pixels, int stride, int w, int h, bool dark)
    {
        // The clothes reference has a pale matte. Keep bright trim enclosed
        // by the dark garment outline while discarding the exterior.
        var queue = new int[w * h];
        var visited = new bool[w * h];
        int read = 0, write = 0;
        Action<int, int> visit = (x, y) =>
        {
            int i = y * w + x;
            if (visited[i]) return;
            visited[i] = true;
            int p = y * stride + x * 4;
            int max = Math.Max(pixels[p], Math.Max(pixels[p + 1], pixels[p + 2]));
            int min = Math.Min(pixels[p], Math.Min(pixels[p + 1], pixels[p + 2]));
            // The dark catalog uses a blue-grey tile. Remove matching
            // pixels connected to its perimeter, leaving enclosed shadows.
            bool matte = dark
                ? Math.Abs(pixels[p + 2] - 19) <= 9 &&
                  Math.Abs(pixels[p + 1] - 21) <= 9 &&
                  Math.Abs(pixels[p] - 29) <= 10
                : min >= 112 && max - min <= 33;
            if (pixels[p + 3] >= 45 && !matte) return;
            pixels[p + 3] = 0;
            queue[write++] = i;
        };
        for (int x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
        for (int y = 0; y < h; y++) { visit(0, y); visit(w - 1, y); }
        while (read < write)
        {
            int i = queue[read++], x = i % w, y = i / w;
            if (x > 0) visit(x - 1, y);
            if (x + 1 < w) visit(x + 1, y);
            if (y > 0) visit(x, y - 1);
            if (y + 1 < h) visit(x, y + 1);
        }
    }

    private static void Transform(Bitmap bitmap, Action<byte[], int> edit)
    {
        var data = bitmap.LockBits(new Rectangle(0, 0, bitmap.Width, bitmap.Height), ImageLockMode.ReadWrite, Format);
        try
        {
            var pixels = new byte[data.Stride * bitmap.Height];
            Marshal.Copy(data.Scan0, pixels, 0, pixels.Length);
            edit(pixels, data.Stride);
            Marshal.Copy(pixels, 0, data.Scan0, pixels.Length);
        }
        finally { bitmap.UnlockBits(data); }
    }
}
