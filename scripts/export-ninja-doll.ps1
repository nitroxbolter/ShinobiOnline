param(
  [Parameter(Mandatory)][string]$Source,
  [string]$Model = (Join-Path $PSScriptRoot '..\arte-fonte\personagem\model-source.png'),
  [string]$Accent = (Join-Path $PSScriptRoot '..\arte-fonte\personagem\shinobi-source.png'),
  [string]$Output = (Join-Path $PSScriptRoot '..\public\assets'),
  [string]$MaskOutput = (Join-Path $PSScriptRoot '..\arte-fonte\itens\mascaras')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$references = @([Drawing.Bitmap].Assembly.Location, [Drawing.Rectangle].Assembly.Location)
foreach ($dependency in [Drawing.Bitmap].Assembly.GetReferencedAssemblies()) {
  if (!$dependency.Name.StartsWith('System.Private.Windows')) { continue }
  $path = Join-Path (Split-Path $references[0]) "$($dependency.Name).dll"
  if (Test-Path -LiteralPath $path) { $references += $path }
}
Add-Type -Path (Join-Path $PSScriptRoot 'NinjaDoll.cs') -ReferencedAssemblies $references
$outputPath = [IO.Path]::GetFullPath($Output)
[IO.Directory]::CreateDirectory($outputPath) | Out-Null
# Each pose gives the horizontal crop and the center of the head and waist.
$groups = @(
  @{Name='idle'; Y=100; End=210; Scale=.62; P=@(
    @(52,122,90,124,89,169), @(155,223,191,125,190,170)
  )},
  @{Name='walk'; Y=100; End=210; Scale=.62; P=@(
    @(298,377,345,124,335,169), @(377,451,420,124,415,169), @(451,514,492,125,484,170),
    @(514,588,561,125,552,170), @(589,658,636,125,628,170), @(661,725,704,125,695,170)
  )},
  @{Name='run'; Y=101; End=209; Scale=.62; P=@(
    @(753,877,856,125,819,159), @(867,974,953,125,919,160), @(973,1068,1043,124,1021,159),
    @(1067,1157,1137,125,1109,160), @(1158,1253,1225,125,1200,165)
  )},
  @{Name='crouch'; Y=100; End=210; Scale=.62; P=@(
    @(1294,1361,1331,125,1331,169), @(1368,1455,1436,141,1414,174),
    @(1461,1550,1527,157,1504,179), @(1565,1644,1614,125,1601,170)
  )},
  @{Name='jump'; Y=288; End=405; Scale=.62; P=@(
    @(47,127,102,354,87,379), @(140,219,195,329,180,363), @(234,311,283,312,271,342), @(330,405,381,346,367,376)
  )},
  @{Name='combo'; Y=298; End=406; Scale=.62; P=@(
    @(503,602,564,325,553,366), @(624,749,689,324,676,368), @(757,890,827,324,803,368), @(899,993,955,325,945,367),
    @(1038,1162,1092,320,1085,358), @(1183,1264,1232,320,1221,354), @(1277,1392,1364,319,1330,357), @(1430,1519,1481,320,1471,364)
  )},
  @{Name='seals'; Y=496; End=594; Scale=.67; P=@(
    @(74,150,111,518,110,559), @(192,272,232,516,229,558), @(299,391,343,517,335,559), @(425,499,463,515,460,557)
  )},
  @{Name='channel'; Y=496; End=594; Scale=.67; P=@(
    @(599,675,641,518,636,558), @(720,811,771,517,763,558), @(851,955,907,518,894,557), @(983,1099,1046,518,1028,558)
  )},
  @{Name='summon'; Y=493; End=594; Scale=.67; P=@(
    @(1180,1268,1240,535,1219,569), @(1298,1399,1370,540,1337,568), @(1415,1517,1484,542,1451,569), @(1539,1630,1600,516,1579,555)
  )},
  @{Name='water'; Y=675; End=753; Scale=.80; P=@(
    @(84,161,131,693,118,726), @(231,317,286,694,270,725), @(385,477,449,692,426,725), @(543,658,634,695,605,727)
  )},
  @{Name='fire'; Y=675; End=753; Scale=.80; P=@(
    @(891,971,947,690,930,724), @(1034,1126,1107,693,1081,723), @(1199,1283,1258,690,1238,724), @(1354,1487,1458,695,1428,725)
  )},
  @{Name='hand'; Y=822; End=902; Scale=.80; P=@(
    @(81,164,134,842,117,876), @(235,327,303,842,277,875), @(400,520,474,842,446,876), @(560,688,641,836,616,875)
  )}
)

$grips = @{
  idle = @(@(71,169,46), @(174,170,46))
  walk = @(@(320,171,42), @(401,164,28), @(476,168,42), @(534,171,45), @(651,166,-20), @(687,167,42))
  run = @(@(795,141,178), @(901,146,178), @(987,150,178), @(1076,148,178), @(1166,146,178))
  crouch = @(@(1318,169,45), @(1439,176,24), @(1530,200,0), @(1626,162,-22))
  jump = @(@(78,382,35), @(176,348,40), @(266,330,46), @(369,372,36))
  combo = @(@(581,350,16), @(732,342,0), @(868,343,0), @(971,352,16),
    @(1058,367,38), @(1206,346,34), @(1350,329,48), @(1496,348,16))
}

# Raised soles do not share the ground contact line.
$raisedFeet = @{
  run = @(@(773,184,824,183), @(877,198,931,184), @(989,196,1023,185), @(1074,197,1120,189), @(1168,195,1200,189))
  jump = @(@(), @(164,392,187,370), @(262,353,284,341), @())
  combo = @(@(), @(), @(), @(), @(1141,345), @(1246,365), @(1301,384), @())
}

$sourceImage = [Drawing.Bitmap]::new((Resolve-Path -LiteralPath $Source).Path)
$modelImage = [Drawing.Bitmap]::new((Resolve-Path -LiteralPath $Model).Path)
$accentImage = [Drawing.Bitmap]::new((Resolve-Path -LiteralPath $Accent).Path)
$layers = [ordered]@{}
foreach ($name in 'body','shirt','pants','vest','shinobi-pants','samurai','boots') { $layers[$name] = [Drawing.Bitmap]::new(768, 96 * $groups.Count) }
foreach ($folder in 'itens/icones','itens/equipados','personagem/cabelos') {
  [IO.Directory]::CreateDirectory((Join-Path $outputPath $folder)) | Out-Null
}
[IO.Directory]::CreateDirectory($MaskOutput) | Out-Null
$manifest = [ordered]@{}

function Save-Trimmed([Drawing.Bitmap]$Bitmap, [Drawing.Rectangle]$Crop, [string]$Name, [switch]$Icon) {
  $left = $Crop.Right; $top = $Crop.Bottom; $right = -1; $bottom = -1
  for ($y=$Crop.Top; $y -lt $Crop.Bottom; $y++) {
    for ($x=$Crop.Left; $x -lt $Crop.Right; $x++) {
      if ($Bitmap.GetPixel($x, $y).A -lt 48) { continue }
      $left = [Math]::Min($left, $x); $right = [Math]::Max($right, $x)
      $top = [Math]::Min($top, $y); $bottom = [Math]::Max($bottom, $y)
    }
  }
  if ($right -lt $left) { throw "Layer $Name is empty." }
  $bounds = [Drawing.Rectangle]::FromLTRB($left, $top, $right + 1, $bottom + 1)
  $trim = $Bitmap.Clone($bounds, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $file = Join-Path $outputPath "$Name.png"
  try {
    if (!$Icon) { $trim.Save($file, [Drawing.Imaging.ImageFormat]::Png); return }
    $tile = [Drawing.Bitmap]::new(64, 64)
    $graphics = [Drawing.Graphics]::FromImage($tile)
    try {
      $graphics.Clear([Drawing.Color]::FromArgb(255, 24, 25, 34))
      $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
      $scale = 48 / [Math]::Max($trim.Width, $trim.Height)
      $w = [int]($trim.Width * $scale); $h = [int]($trim.Height * $scale)
      $graphics.DrawImage($trim, [int]((64 - $w) / 2), [int]((64 - $h) / 2), $w, $h)
      $tile.Save($file, [Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $tile.Dispose() }
  } finally { $trim.Dispose() }
}

try {
  for ($row=0; $row -lt $groups.Count; $row++) {
    $group = $groups[$row]
    $poses = @()
    for ($col=0; $col -lt $group.P.Count; $col++) {
      $left,$right,$hx,$hy,$wx,$wy = $group.P[$col]
      # The hand is free for hand signs and jutsu. Tuck the kunai in the belt.
      $gripX,$gripY,$angle = if ($grips.ContainsKey($group.Name)) { $grips[$group.Name][$col] }
        else { @(($wx - 11), ($wy - 3), 125) }
      [int[]]$extraFeet = @()
      if ($raisedFeet.ContainsKey($group.Name)) { $extraFeet = $raisedFeet[$group.Name][$col] }
      $rect = [Drawing.Rectangle]::FromLTRB($left, $group.Y, $right, $group.End)
      $poses += ,([NinjaDoll]::ExportPose($sourceImage, $rect, $hx, $hy, $wx, $wy, $gripX, $gripY, $angle,
        $group.Scale, $row, $col, $layers.body, $layers.shirt, $layers.pants, $layers.vest, $layers['shinobi-pants'],
        $layers.samurai, $layers.boots, $extraFeet))
    }
    $manifest[$group.Name] = $poses
  }
  $shortsPath = Join-Path $PSScriptRoot '..\arte-fonte\personagem\short-rasgado-poses.png'
  $shorts = [Drawing.Bitmap]::new($shortsPath)
  try {
    if ($shorts.Size -ne $layers.body.Size) { throw 'O atlas do short precisa ter as mesmas dimensões do corpo.' }
    $ink = [Drawing.Graphics]::FromImage($layers.body)
    try { $ink.DrawImageUnscaled($shorts, 0, 0) } finally { $ink.Dispose() }
  } finally { $shorts.Dispose() }
  foreach ($entry in $layers.GetEnumerator()) {
    $folder = if ($entry.Key -in 'samurai','boots') { $MaskOutput }
      elseif ($entry.Key -eq 'body') { Join-Path $outputPath 'personagem' }
      else { Join-Path $outputPath 'itens/equipados' }
    $entry.Value.Save((Join-Path $folder "$($entry.Key).png"), [Drawing.Imaging.ImageFormat]::Png)
  }
  $size = [int]($modelImage.Width / 2)
  Save-Trimmed $modelImage ([Drawing.Rectangle]::new($size, 0, $size, $size)) 'personagem/cabelos/hair-short-side'
  Save-Trimmed $modelImage ([Drawing.Rectangle]::new(0, $size, $size, $size)) 'personagem/cabelos/hair-tied-side'
  $w = [int]($accentImage.Width / 2); $h = [int]($accentImage.Height / 2)
  Save-Trimmed $accentImage ([Drawing.Rectangle]::new(0, 0, $w, $h)) 'personagem/cabelos/hair-silver-side'
  Save-Trimmed $accentImage ([Drawing.Rectangle]::new($w, 0, $w, $h)) 'personagem/cabelos/hair-mohawk-side'
  Save-Trimmed $accentImage ([Drawing.Rectangle]::new(0, $h, $w, $h)) 'itens/equipados/kunai'
  Save-Trimmed $accentImage ([Drawing.Rectangle]::new(0, $h, $w, $h)) 'itens/icones/kunai' -Icon
  Save-Trimmed $accentImage ([Drawing.Rectangle]::new($w, $h, $w, $h)) 'itens/icones/shinobi-vest' -Icon
  $idleCell = [Drawing.Rectangle]::new(0, 0, 96, 96)
  Save-Trimmed $layers.shirt $idleCell 'itens/icones/ninja-shirt' -Icon
  Save-Trimmed $layers.pants $idleCell 'itens/icones/ninja-pants' -Icon
  Save-Trimmed $layers['shinobi-pants'] $idleCell 'itens/icones/shinobi-pants' -Icon
  $manifest | ConvertTo-Json -Depth 5 -Compress | Set-Content -LiteralPath (Join-Path $outputPath 'personagem/poses.json') -Encoding ascii
} finally {
  $sourceImage.Dispose()
  $modelImage.Dispose()
  $accentImage.Dispose()
  foreach ($layer in $layers.Values) { $layer.Dispose() }
}
