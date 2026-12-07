using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public static class NinjaDoll
{
    private const int Cell = 96;
    private const int Anchor = 48;
    private const int Feet = 84;

    public static double[] ExportPose(Bitmap source, Rectangle crop, int headX, int headY, int waistX, int waistY,
        int handX, int handY, int weaponAngle, double scale, int row, int column, Bitmap bodyAtlas,
        Bitmap shirtAtlas, Bitmap pantsAtlas, Bitmap vestAtlas, Bitmap shinobiPantsAtlas,
        Bitmap samuraiAtlas, Bitmap bootsAtlas, int[] liftedFeet)
    {
        var pixels = new Color[crop.Width * crop.Height];
        for (int y = 0; y < crop.Height; y++)
        for (int x = 0; x < crop.Width; x++)
        {
            var color = source.GetPixel(crop.X + x, crop.Y + y);
            bool fringe = color.R > 145 && color.G < 67 && color.B < 53 && color.A < 235;
            bool frameLine = color.B > color.R + 12 && color.B > color.G + 18;
            if (color.A < 123 || fringe || frameLine) continue;
            pixels[y * crop.Width + x] = color;
        }
        KeepMainComponent(pixels, crop.Width, crop.Height);
        int bottom = -1;
        int left = crop.Width, right = -1;
        for (int y = 0; y < crop.Height; y++)
        for (int x = 0; x < crop.Width; x++)
        {
            Color color = pixels[y * crop.Width + x];
            if (color.A > 215) {
                left = Math.Min(x, left);
                right = Math.Max(x, right);
                bottom = Math.Max(y, bottom);
            }
        }
        if (bottom < 0) throw new ArgumentException("Empty pose at " + crop);

        using (var body = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        using (var shirt = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        using (var pants = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        using (var vest = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        using (var shinobiPants = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        using (var samurai = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        using (var boots = new Bitmap(crop.Width, crop.Height, PixelFormat.Format32bppArgb))
        {
            double dx = headX - waistX, dy = headY - waistY;
            double length = Math.Sqrt(dx * dx + dy * dy);
            double vx = dx / length, vy = dy / length;
            double neck = Math.Max(10, length - 16);
            double shirtWidth = 11 + .075 * length;
            int footMargin = row == 2 || row == 4 ? 3 : 7;
            for (int y = 0; y < crop.Height; y++)
            for (int x = 0; x < crop.Width; x++)
            {
                Color color = pixels[y * crop.Width + x];
                if (color.A == 0) continue;
                body.SetPixel(x, y, color);
                double rx = crop.X + x - waistX, ry = crop.Y + y - waistY;
                double up = rx * vx + ry * vy;
                double side = -rx * vy + ry * vx;
                double across = Math.Abs(side);
                bool underwear = color.R > 110 && color.G > 110 && color.B > 108
                    && color.R - color.B < 55 && Math.Abs(ry) < 14 && Math.Abs(rx) < 21;
                bool torso = up >= -2 && up <= neck && across < shirtWidth + (up / neck) * 4 &&
                    (up < neck - 4 || across < shirtWidth - 3) && !underwear;
                if (torso)
                {
                    shirt.SetPixel(x, y, Dye(color, 48, 134, 66));
                    vest.SetPixel(x, y, VestColor(color, up / neck, side / shirtWidth));
                }
                bool shoulderPlate = up > neck * .43 && up < neck * .85 &&
                    across < shirtWidth + 8 && (row <= 3 || row == 5);
                if (torso || shoulderPlate)
                    samurai.SetPixel(x, y, PlateColor(color, up, across / shirtWidth, neck));
                bool withinLegs = ry > 0 || across < shirtWidth + 4;
                // In the upright poses the hands sit lower than the belt,
                // outside the narrow upper part of the trousers.
                if (row <= 1 && ry < 15)
                    withinLegs = across < 12 + Math.Max(0, ry - 5) * .4;
                if ((row == 3 && column == 2) || (row == 8 && (column == 1 || column == 2)))
                    withinLegs = withinLegs && side < shirtWidth + 8;
                if (underwear || (up < 1 && y <= bottom - footMargin && withinLegs))
                {
                    pants.SetPixel(x, y, Dye(color, 52, 84, 155));
                    var wrap = bottom - footMargin - y;
                    Color shinobi = wrap >= 0 && wrap <= 5 && color.R >= 90
                        ? Dye(color, 151, 147, 121)
                        : Dye(color, 56, 65, 53);
                    shinobiPants.SetPixel(x, y, shinobi);
                }

                int fromFloor = bottom - y;
                int bootDepth = crop.Height >= 90 ? 17 : 14;
                bool nearFloor = fromFloor < bootDepth && ry > 8 && withinLegs;
                bool frontHandAtFloor = (row == 3 && column == 2) ||
                    (row == 8 && (column == 1 || column == 2));
                if (nearFloor && frontHandAtFloor && crop.X + x >= waistX + 9) nearFloor = false;
                int raisedDepth = LiftedBootDepth(crop.X + x, crop.Y + y, liftedFeet);
                if (!underwear && (nearFloor || raisedDepth >= 0))
                {
                    int sole = raisedDepth >= 0 ? raisedDepth : fromFloor;
                    boots.SetPixel(x, y, sole < 3 ? Dye(color, 31, 32, 28) :
                        sole >= bootDepth - 6 ? Dye(color, 146, 144, 123) : Dye(color, 76, 81, 71));
                }
            }
            int waist = waistX - crop.X;
            int reach = Math.Max(waist - left, right - waist);
            scale = Math.Min(scale, (Anchor - 3d) / Math.Max(reach, 1));
            int destX = (int)Math.Round(Anchor - waist * scale);
            int destY = (int)Math.Round(Feet - (bottom + 1) * scale);
            var dest = new Rectangle(column * Cell + destX, row * Cell + destY,
                (int)Math.Round(crop.Width * scale), (int)Math.Round(crop.Height * scale));
            var cell = new Rectangle(column * Cell, row * Cell, Cell, Cell);
            DrawLayer(bodyAtlas, body, dest, cell);
            DrawLayer(shirtAtlas, shirt, dest, cell);
            DrawLayer(pantsAtlas, pants, dest, cell);
            DrawLayer(vestAtlas, vest, dest, cell);
            DrawLayer(shinobiPantsAtlas, shinobiPants, dest, cell);
            DrawLayer(samuraiAtlas, samurai, dest, cell);
            DrawLayer(bootsAtlas, boots, dest, cell);
            return new double[] { row, column, Math.Round(destX + (headX - crop.X) * scale, 1),
                Math.Round(destY + (headY - crop.Y) * scale, 1), Math.Round(Math.Atan2(dx, -dy) * .38, 2),
                Math.Round(destX + (handX - crop.X) * scale, 1), Math.Round(destY + (handY - crop.Y) * scale, 1),
                weaponAngle };
        }
    }

    private static int LiftedBootDepth(int x, int y, int[] feet)
    {
        for (int i = 0; i < feet.Length; i += 2)
        {
            int dx = x - feet[i], dy = y - feet[i + 1];
            if (dx * dx * 100 + dy * dy * 169 <= 16900)
                return Math.Max(0, 10 - dy);
        }
        return -1;
    }

    private static Color PlateColor(Color color, double up, double side, double neck)
    {
        double band = (up / neck + .07) * (side > .9 ? 5 : 4);
        double seam = band - Math.Floor(band);
        if (side > 1.22 || seam < .16) return Dye(color, 29, 31, 36);
        if (seam < .29 || side < .12) return Dye(color, 198, 159, 70);
        return Dye(color, side > .9 ? 133 : 102, 105, 112);
    }

    private static Color VestColor(Color baseColor, double height, double side)
    {
        if (height < .1 || Math.Abs(side) > .84 || (side > .15 && side < .3))
            return Dye(baseColor, 48, 62, 38); // hem, arm opening and zipper
        if (height > .25 && height < .67 && side > -.58 && side < .76)
            return height > .55 ? Dye(baseColor, 158, 151, 90) : Dye(baseColor, 123, 130, 75);
        return Dye(baseColor, 85, 109, 62);
    }

    private static void KeepMainComponent(Color[] pixels, int width, int height)
    {
        var labels = new int[pixels.Length];
        var queue = new int[pixels.Length];
        int label = 0, main = 0, mainSize = 0;
        for (int start = 0; start < pixels.Length; start++)
        {
            if (labels[start] != 0 || pixels[start].A == 0) continue;
            int head = 0, tail = 1;
            labels[start] = ++label;
            queue[0] = start;
            while (head < tail)
            {
                int index = queue[head++];
                int x = index % width, y = index / width;
                for (int yy = Math.Max(0, y - 1); yy <= Math.Min(height - 1, y + 1); yy++)
                for (int xx = Math.Max(0, x - 1); xx <= Math.Min(width - 1, x + 1); xx++)
                {
                    int next = yy * width + xx;
                    if (labels[next] != 0 || pixels[next].A == 0) continue;
                    labels[next] = label;
                    queue[tail++] = next;
                }
            }
            if (tail > mainSize) { main = label; mainSize = tail; }
        }
        for (int i = 0; i < pixels.Length; i++)
            if (labels[i] != main) pixels[i] = Color.Transparent;
    }

    private static Color Dye(Color color, int red, int green, int blue)
    {
        double shade = (color.R * .24 + color.G * .55 + color.B * .21) / 162;
        return Color.FromArgb(color.A, Shade(red, shade), Shade(green, shade), Shade(blue, shade));
    }

    private static int Shade(int channel, double shade)
    {
        return Math.Min(255, (int)Math.Round(channel * shade + Math.Max(0, shade - 1) * 39));
    }

    private static void DrawLayer(Bitmap atlas, Bitmap image, Rectangle dest, Rectangle cell)
    {
        using (var g = Graphics.FromImage(atlas))
        {
            // The cell itself is the boundary, even if a crop includes empty gutters.
            g.SetClip(cell);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.DrawImage(image, dest);
        }
    }
}
