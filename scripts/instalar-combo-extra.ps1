Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $root 'arte-fonte/personagem/combo-extra-gerado.png'
$basePath = Join-Path $root 'arte-fonte/personagem/body-antes-combo.png'
$targetPath = Join-Path $root 'public/assets/personagem/body.png'

$source = [System.Drawing.Bitmap]::new($sourcePath)
$output = [System.Drawing.Bitmap]::new($basePath)
$graphics = [System.Drawing.Graphics]::FromImage($output)
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy

# One generated attack pose in each quarter of the source strip.
$bounds = @(
  [System.Drawing.Rectangle]::new(150, 218, 266, 352),
  [System.Drawing.Rectangle]::new(653, 222, 318, 348),
  [System.Drawing.Rectangle]::new(1216, 200, 215, 370),
  [System.Drawing.Rectangle]::new(1677, 220, 427, 350)
)

try {
  for ($i = 0; $i -lt $bounds.Count; $i++) {
    $boundsBox = $bounds[$i]
    $scaledWidth = [int][Math]::Round($boundsBox.Width * 0.17)
    $scaledHeight = [int][Math]::Round($boundsBox.Height * 0.17)
    $cell = [System.Drawing.Bitmap]::new(96, 96)
    $cellGraphics = [System.Drawing.Graphics]::FromImage($cell)
    try {
      $cellGraphics.Clear([System.Drawing.Color]::Transparent)
      $cellGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $cellGraphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $cellGraphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
      $destination = [System.Drawing.Rectangle]::new([int][Math]::Round((96 - $scaledWidth) / 2), 84 - $scaledHeight, $scaledWidth, $scaledHeight)
      $cellGraphics.DrawImage($source, $destination, $boundsBox, [System.Drawing.GraphicsUnit]::Pixel)
      for ($y = 0; $y -lt 96; $y++) {
        for ($x = 0; $x -lt 96; $x++) {
          if ($cell.GetPixel($x, $y).A -lt 16) { $cell.SetPixel($x, $y, [System.Drawing.Color]::Transparent) }
        }
      }
      $graphics.DrawImageUnscaled($cell, (2 + $i) * 96, 0)
    } finally {
      $cellGraphics.Dispose()
      $cell.Dispose()
    }
  }
  $graphics.Dispose()
  $source.Dispose()
  $output.Save($targetPath, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $output.Dispose()
}
