param([Parameter(Mandatory)][string]$SourcePath)
Add-Type -AssemblyName System.Drawing
$outputRoot = Join-Path $PSScriptRoot '..\public\assets\jutsu'
if (!(Test-Path -LiteralPath $sourcePath)) { throw "Folha de efeitos ausente: $sourcePath" }
[IO.Directory]::CreateDirectory($outputRoot) | Out-Null

$source = [Drawing.Bitmap]::new($sourcePath)
$rows = @{
  wind = 35
  fire = 205
  water = 370
  earth = 540
  lightning = 710
}
$series = [ordered]@{
  'wind-blade' = @('wind', 0)
  'wind-gust' = @('wind', 1)
  'wind-shears' = @('wind', 3)
  'wind-cyclone' = @('wind', 4)
  'fire-ball' = @('fire', 0)
  'fire-burst' = @('fire', 1)
  'fire-circle' = @('fire', 2)
  'fire-inferno' = @('fire', 4)
  'water-wave' = @('water', 1)
  'water-jet' = @('water', 0)
  'water-prison' = @('water', 2)
  'water-dragon' = @('water', 4)
  'earth-spike' = @('earth', 1)
  'earth-boulder' = @('earth', 0)
  'earth-quake' = @('earth', 2)
  'earth-mountain' = @('earth', 3)
  'lightning-spark' = @('lightning', 0)
  'lightning-spear' = @('lightning', 1)
  'lightning-field' = @('lightning', 2)
  'lightning-storm' = @('lightning', 3)
}

try {
  foreach ($entry in $series.GetEnumerator()) {
    $row = $rows[$entry.Value[0]]
    $group = [int]$entry.Value[1]
    $groupStart = if ($group -eq 4) { 1200 } else { $group * 300 }
    $frameWidth = if ($group -eq 4) { 84 } else { 75 }
    $destination = Join-Path $outputRoot $entry.Key
    [IO.Directory]::CreateDirectory($destination) | Out-Null

    for ($index = 0; $index -lt 4; $index++) {
      $left = $groupStart + $index * $frameWidth
      $top = $row
      $width = [Math]::Min($frameWidth, $source.Width - $left)
      $height = 155
      $cut = [Drawing.Bitmap]::new($width, $height, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $corners = @(
        $source.GetPixel($left + 1, $top + 1),
        $source.GetPixel($left + $width - 2, $top + 1),
        $source.GetPixel($left + 1, $top + $height - 2),
        $source.GetPixel($left + $width - 2, $top + $height - 2)
      )
      $bounds = [Drawing.Rectangle]::new($width, $height, 0, 0)
      for ($y = 0; $y -lt $height; $y++) {
        $fy = $y / ($height - 1)
        for ($x = 0; $x -lt $width; $x++) {
          $fx = $x / ($width - 1)
          $pixel = $source.GetPixel($left + $x, $top + $y)
          $red = (1-$fy) * ((1-$fx)*$corners[0].R + $fx*$corners[1].R) + $fy*((1-$fx)*$corners[2].R + $fx*$corners[3].R)
          $green = (1-$fy) * ((1-$fx)*$corners[0].G + $fx*$corners[1].G) + $fy*((1-$fx)*$corners[2].G + $fx*$corners[3].G)
          $blue = (1-$fy) * ((1-$fx)*$corners[0].B + $fx*$corners[1].B) + $fy*((1-$fx)*$corners[2].B + $fx*$corners[3].B)
          $distance = [Math]::Sqrt([Math]::Pow($pixel.R-$red,2) + [Math]::Pow($pixel.G-$green,2) + [Math]::Pow($pixel.B-$blue,2))
          $alpha = [int][Math]::Clamp(($distance-78)*4.2,0,255)
          if ($alpha -gt 30) {
            $bounds.X = [Math]::Min($bounds.X,$x)
            $bounds.Y = [Math]::Min($bounds.Y,$y)
            $bounds.Width = [Math]::Max($bounds.Width,$x)
            $bounds.Height = [Math]::Max($bounds.Height,$y)
          }
          $cut.SetPixel($x,$y,[Drawing.Color]::FromArgb($alpha,$pixel.R,$pixel.G,$pixel.B))
        }
      }
      $frame = [Drawing.Bitmap]::new(128,128,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
      if ($bounds.Width -ge $bounds.X -and $bounds.Height -ge $bounds.Y) {
        $rect = [Drawing.Rectangle]::new($bounds.X,$bounds.Y,$bounds.Width-$bounds.X+1,$bounds.Height-$bounds.Y+1)
        $scale = [Math]::Min(112/$rect.Width,112/$rect.Height)
        $drawWidth = [int][Math]::Round($rect.Width*$scale)
        $drawHeight = [int][Math]::Round($rect.Height*$scale)
        $target = [Drawing.Rectangle]::new([int]((128-$drawWidth)/2),[int]((128-$drawHeight)/2),$drawWidth,$drawHeight)
        $graphics = [Drawing.Graphics]::FromImage($frame)
        $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.DrawImage($cut,$target,$rect,[Drawing.GraphicsUnit]::Pixel)
        $graphics.Dispose()
      }
      $frame.Save((Join-Path $destination "$index.png"),[Drawing.Imaging.ImageFormat]::Png)
      $frame.Dispose()
      $cut.Dispose()
    }
  }
} finally {
  $source.Dispose()
}
