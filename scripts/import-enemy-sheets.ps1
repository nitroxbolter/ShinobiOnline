param([string]$SourceDirectory = 'D:\Usuario\Downloads')

$ErrorActionPreference = 'Stop'
$assetDirectory = Join-Path (Split-Path -Parent $PSScriptRoot) 'public/assets'
function SheetPath([string]$id) {
  $folder = if ($id.StartsWith('boss-')) { 'chefes' } else { 'inimigos' }
  Join-Path $assetDirectory "$folder/$id.png"
}

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public static class EnemySheetImporter {
  const int Cell = 256;
  sealed class Component {
    public readonly List<int> Pixels = new List<int>();
    public int MinX = int.MaxValue, MaxX = -1, MinY = int.MaxValue, MaxY = -1;
    public long SumX;
    public void Add(int index, int width) {
      int px = index % width, py = index / width;
      Pixels.Add(index); SumX += px;
      MinX = Math.Min(MinX, px); MaxX = Math.Max(MaxX, px);
      MinY = Math.Min(MinY, py); MaxY = Math.Max(MaxY, py);
    }
  }

  static List<Component> Components(Color[] colors, int width, int height) {
    var visited = new bool[colors.Length]; var queue = new int[colors.Length];
    var result = new List<Component>();
    for (int start = 0; start < colors.Length; start++) {
      if (visited[start] || colors[start].A < 40) continue;
      var component = new Component();
      int read = 0, write = 0; queue[write++] = start; visited[start] = true;
      while (read < write) {
        int index = queue[read++]; component.Add(index, width);
        int px = index % width, py = index / width;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int nx = px + dx, ny = py + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          int next = ny * width + nx;
          if (!visited[next] && colors[next].A >= 40) { visited[next] = true; queue[write++] = next; }
        }
      }
      if (component.Pixels.Count >= 5) result.Add(component);
    }
    return result;
  }

  static int ClosestFrame(double x, int width) {
    int frame = 0; double distance = double.MaxValue;
    for (int column = 0; column < 3; column++) {
      double next = Math.Abs(x - (column + .5) * width / 3.0);
      if (next < distance) { distance = next; frame = column; }
    }
    return frame;
  }

  public static string Import(string input, string output, int x, int y, int width, int height, bool centered) {
    using (var source = new Bitmap(input)) {
      var rows = new Color[2][];
      var assigned = new List<int>[6];
      for (int i = 0; i < 6; i++) assigned[i] = new List<int>();
      for (int row = 0; row < 2; row++) {
        int rowTop = y + row * height / 2, rowBottom = y + (row + 1) * height / 2;
        int rowHeight = rowBottom - rowTop;
        var colors = new Color[width * rowHeight]; rows[row] = colors;
        for (int py = 0; py < rowHeight; py++) for (int px = 0; px < width; px++)
          colors[py * width + px] = source.GetPixel(x + px, rowTop + py);
        foreach (var component in Components(colors, width, rowHeight)) {
          if (component.MaxX - component.MinX > width / 3.0 * 1.8) {
            foreach (int pixel in component.Pixels)
              assigned[row * 3 + ClosestFrame(pixel % width, width)].Add(pixel);
          } else {
            double biasedCenter = centered ? (double)component.SumX / component.Pixels.Count
              : component.MinX + (component.MaxX - component.MinX) * .35;
            int column = ClosestFrame(biasedCenter, width);
            assigned[row * 3 + column].AddRange(component.Pixels);
          }
        }
      }

      int[] minX = new int[6], maxX = new int[6], minY = new int[6], maxY = new int[6];
      for (int i = 0; i < 6; i++) {
        minX[i] = width; minY[i] = height; maxX[i] = -1; maxY[i] = -1;
        foreach (int pixel in assigned[i]) {
          int px = pixel % width, py = pixel / width;
          minX[i] = Math.Min(minX[i], px); maxX[i] = Math.Max(maxX[i], px);
          minY[i] = Math.Min(minY[i], py); maxY[i] = Math.Max(maxY[i], py);
        }
        if (maxX[i] < minX[i]) throw new InvalidOperationException("Empty animation frame " + (i + 1) + " in " + output);
      }
      int[] baselines = new int[2];
      for (int row = 0; row < 2; row++) {
        int[] bottoms = { maxY[row * 3], maxY[row * 3 + 1], maxY[row * 3 + 2] };
        Array.Sort(bottoms); baselines[row] = bottoms[1];
      }
      double scale = 1;
      for (int i = 0; i < 6; i++) {
        double center = (i % 3 + .5) * width / 3.0;
        scale = Math.Min(scale, 116.0 / Math.Max(1, center - minX[i]));
        scale = Math.Min(scale, 116.0 / Math.Max(1, maxX[i] - center));
        scale = Math.Min(scale, 218.0 / Math.Max(1, baselines[i / 3] - minY[i]));
        scale = Math.Min(scale, 18.0 / Math.Max(1, maxY[i] - baselines[i / 3]));
      }
      using (var outputImage = new Bitmap(3 * Cell, 2 * Cell, PixelFormat.Format32bppArgb))
      using (var graphics = Graphics.FromImage(outputImage)) {
        graphics.Clear(Color.Transparent);
        graphics.InterpolationMode = InterpolationMode.NearestNeighbor;
        graphics.PixelOffsetMode = PixelOffsetMode.Half;
        for (int row = 0; row < 2; row++) {
          int rowHeight = rows[row].Length / width;
          for (int column = 0; column < 3; column++) {
            int i = row * 3 + column;
            using (var frame = new Bitmap(width, rowHeight, PixelFormat.Format32bppArgb)) {
              foreach (int pixel in assigned[i]) frame.SetPixel(pixel % width, pixel / width, rows[row][pixel]);
              double center = (column + .5) * width / 3.0;
              int dx = (int)Math.Round(column * Cell + Cell / 2.0 - center * scale);
              int dy = (int)Math.Round(row * Cell + 230 - baselines[row] * scale);
              graphics.SetClip(new Rectangle(column * Cell, row * Cell, Cell, Cell));
              graphics.DrawImage(frame, new Rectangle(dx, dy, (int)Math.Round(width * scale),
                (int)Math.Round(rowHeight * scale)), new Rectangle(0, 0, width, rowHeight), GraphicsUnit.Pixel);
              graphics.ResetClip();
            }
          }
        }
        outputImage.Save(output, ImageFormat.Png);
      }
      return String.Format("{0}: {1:0.00}x", System.IO.Path.GetFileName(output), scale);
    }
  }

  // A lâmina de vento do quadro central atravessa os quadros vizinhos no
  // original. Os dois quadros de preparação/recuo usam as poses limpas.
  public static void CleanStrawAttack(string path) {
    using (var sprite = new Bitmap(path)) {
      foreach (int column in new int[] { 0, 2 })
        for (int y = 0; y < Cell; y++) for (int x = 0; x < Cell; x++)
          sprite.SetPixel(column * Cell + x, Cell + y, sprite.GetPixel(column * Cell + x, y));
      sprite.Save(path + ".tmp", ImageFormat.Png);
    }
    System.IO.File.Delete(path);
    System.IO.File.Move(path + ".tmp", path);
  }
  // Remove pequenos pedaços de outro mestre que entram no quadro de ataque.
  // O efeito do corredor elétrico é separado do corpo, por isso fica intacto.
  public static void CleanMistAttack(string path) {
    using (var sprite = new Bitmap(path)) {
      for (int column = 0; column < 3; column++) {
        var pixels = new Color[Cell * Cell];
        for (int y = 0; y < Cell; y++) for (int x = 0; x < Cell; x++)
          pixels[y * Cell + x] = sprite.GetPixel(column * Cell + x, Cell + y);
        var groups = Components(pixels, Cell, Cell);
        groups.Sort((a,b) => b.Pixels.Count.CompareTo(a.Pixels.Count));
        if (groups.Count == 0) continue;
        var keep = new bool[Cell * Cell];
        foreach (int pixel in groups[0].Pixels) keep[pixel] = true;
        for (int y = 0; y < Cell; y++) for (int x = 0; x < Cell; x++) {
          if (keep[y * Cell + x]) continue;
          bool nearBody = false;
          for (int yy = Math.Max(0, y - 2); yy <= Math.Min(Cell - 1, y + 2) && !nearBody; yy++)
            for (int xx = Math.Max(0, x - 2); xx <= Math.Min(Cell - 1, x + 2); xx++)
              if (keep[yy * Cell + xx]) { nearBody = true; break; }
          if (!nearBody) sprite.SetPixel(column * Cell + x, Cell + y, Color.FromArgb(0, 0, 0, 0));
        }
      }
      sprite.Save(path + ".tmp", ImageFormat.Png);
    }
    System.IO.File.Delete(path);
    System.IO.File.Move(path + ".tmp", path);
  }
}
'@

$sheets = @(
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(0,82,354,400); Id = 'moss-scout' },
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(354,82,356,400); Id = 'straw-wanderer' },
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(710,82,360,400); Id = 'fur-hunter' },
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(1070,82,378,400); Id = 'violet-oracle' },
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(0,580,470,445); Id = 'dune-wanderer' },
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(470,580,480,445); Id = 'crimson-exile' },
  @{ File = 'Folha de Sprites Ninja_ Sete Inimigos.png'; Bounds = @(950,580,498,445); Id = 'lunar-priestess' },

  @{ File = '295263da-61a9-46cf-8e79-618034fb3c1b.png'; Bounds = @(0,550,384,420); Id = 'dune-scout' },
  @{ File = '295263da-61a9-46cf-8e79-618034fb3c1b.png'; Bounds = @(384,550,384,420); Id = 'red-herald' },
  @{ File = '295263da-61a9-46cf-8e79-618034fb3c1b.png'; Bounds = @(768,550,384,420); Id = 'iron-samurai' },
  @{ File = '295263da-61a9-46cf-8e79-618034fb3c1b.png'; Bounds = @(1152,520,384,260); Id = 'pale-hunter' },

  @{ File = 'Sprite de Monstros Florestais e Des*.png'; Bounds = @(0,0,627,418); Id = 'forest-wolf' },
  @{ File = 'Sprite de Monstros Florestais e Des*.png'; Bounds = @(627,0,627,418); Id = 'root-ent' },
  @{ File = 'Sprite de Monstros Florestais e Des*.png'; Bounds = @(1254,0,627,418); Id = 'moss-golem' },
  @{ File = 'Sprite de Monstros Florestais e Des*.png'; Bounds = @(0,418,627,418); Id = 'dune-scorpion' },
  @{ File = 'Sprite de Monstros Florestais e Des*.png'; Bounds = @(627,418,627,418); Id = 'cursed-mummy' },
  @{ File = 'Sprite de Monstros Florestais e Des*.png'; Bounds = @(1254,418,627,418); Id = 'sand-lizard' },

  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(0,0,512,340); Id = 'boss-forest-colossus' },
  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(512,0,512,340); Id = 'boss-iron-titan' },
  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(1024,0,512,340); Id = 'boss-blade-shogun' },
  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(0,340,512,340); Id = 'boss-moon-empress' },
  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(512,340,512,340); Id = 'boss-six-path-prophet' },
  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(1024,340,512,340); Id = 'boss-serpent-lord' },
  @{ File = 'Chef* Pixel Art_ Golems e Ninjas.png'; Bounds = @(470,700,610,324); Id = 'boss-wandering-blade' },

  # O primeiro mestre já existe como boss-wandering-blade.
  @{ File = 'Sete Mestres da N* em Pixel Art.png'; Bounds = @(365,30,355,380); Id = 'mist-silver-blade' },
  @{ File = 'Sete Mestres da N* em Pixel Art.png'; Bounds = @(720,30,360,380); Id = 'mist-twin-fang' },
  @{ File = 'Sete Mestres da N* em Pixel Art.png'; Bounds = @(1080,30,368,380); Id = 'mist-great-blade' },
  @{ File = 'Sete Mestres da N* em Pixel Art.png'; Bounds = @(0,460,500,480); Id = 'mist-iron-reaver' },
  @{ File = 'Sete Mestres da N* em Pixel Art.png'; Bounds = @(480,460,510,480); Id = 'mist-tide-hunter' },
  @{ File = 'Sete Mestres da N* em Pixel Art.png'; Bounds = @(980,460,468,480); Id = 'mist-storm-runner' }
)

foreach ($sheet in $sheets) {
  $matches = @(Get-ChildItem -LiteralPath $SourceDirectory -Filter $sheet.File -File)
  if ($matches.Count -ne 1) { throw "Expected one source for $($sheet.File), found $($matches.Count)." }
  $source = $matches[0].FullName
  $output = SheetPath $sheet.Id
  [EnemySheetImporter]::Import($source, $output, $sheet.Bounds[0], $sheet.Bounds[1], $sheet.Bounds[2], $sheet.Bounds[3], $sheet.Id.StartsWith('mist-'))
  if ($sheet.Id -eq 'straw-wanderer') { [EnemySheetImporter]::CleanStrawAttack($output) }
  if (@('mist-silver-blade','mist-great-blade','mist-iron-reaver','mist-tide-hunter') -contains $sheet.Id) {
    [EnemySheetImporter]::CleanMistAttack($output)
  }
}

$reviewDirectory = Join-Path (Split-Path -Parent $PSScriptRoot) 'tmp'
if (-not (Test-Path -LiteralPath $reviewDirectory)) { New-Item -ItemType Directory -Path $reviewDirectory | Out-Null }
$review = [System.Drawing.Bitmap]::new(1440, [int](270 * [math]::Ceiling($sheets.Count / 4)))
$graphics = [System.Drawing.Graphics]::FromImage($review)
$graphics.Clear([System.Drawing.Color]::FromArgb(16, 20, 23))
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$font = [System.Drawing.Font]::new('Consolas', 11)
$brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(234, 221, 200))
for ($i = 0; $i -lt $sheets.Count; $i++) {
  $column = $i % 4; $row = [math]::Floor($i / 4)
  $panelX = $column * 360; $panelY = $row * 270
  $graphics.DrawString($sheets[$i].Id, $font, $brush, $panelX + 8, $panelY + 4)
  $sprite = [System.Drawing.Bitmap]::new((SheetPath $sheets[$i].Id))
  $graphics.DrawImage($sprite, [System.Drawing.Rectangle]::new($panelX + 8, $panelY + 27, 345, 230))
  $sprite.Dispose()
}
$reviewPath = Join-Path $reviewDirectory 'enemy-import-review.png'
$review.Save($reviewPath, [System.Drawing.Imaging.ImageFormat]::Png)
$brush.Dispose(); $font.Dispose(); $graphics.Dispose(); $review.Dispose()
Write-Output "Review: $reviewPath"
