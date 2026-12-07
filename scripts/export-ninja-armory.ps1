param(
  [string]$Root = (Join-Path $PSScriptRoot '..\public\assets\itens'),
  [string]$ArtSource = (Join-Path $PSScriptRoot '..\arte-fonte\itens'),
  [switch]$CatalogOnly
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$references = @([Drawing.Bitmap].Assembly.Location, [Drawing.Rectangle].Assembly.Location, [Runtime.InteropServices.Marshal].Assembly.Location)
foreach ($dependency in [Drawing.Bitmap].Assembly.GetReferencedAssemblies()) {
  if (!$dependency.Name.StartsWith('System.Private.Windows')) { continue }
  $path = Join-Path (Split-Path $references[0]) "$($dependency.Name).dll"
  if (Test-Path -LiteralPath $path) { $references += $path }
}
Add-Type -Path (Join-Path $PSScriptRoot 'NinjaArmory.cs') -ReferencedAssemblies $references
$path = [IO.Path]::GetFullPath($Root)
$sheetPath = Join-Path $ArtSource 'folhas'
[IO.Directory]::CreateDirectory((Join-Path $path 'equipados')) | Out-Null
[IO.Directory]::CreateDirectory((Join-Path $path 'icones')) | Out-Null
$database = Join-Path $PSScriptRoot '..\public\js\catalogos\item-database.js'
$json = & node -e 'global.window = {}; require(process.argv[1]); console.log(JSON.stringify(window.ItemDatabase.items));' $database
if ($LASTEXITCODE -ne 0) { throw 'O catálogo não foi carregado.' }
$items = $json | ConvertFrom-Json

function Read-Color([string]$Value) {
  return [Drawing.Color]::FromArgb(
    [Convert]::ToInt32($Value.Substring(0,2), 16),
    [Convert]::ToInt32($Value.Substring(2,2), 16),
    [Convert]::ToInt32($Value.Substring(4,2), 16))
}

$sheets = @{}
$masks = @{}
$visors = @{
  'capuz-shinobi' = @(.71,.48,.74)
  'kabuto-rubro' = @(.64,.53,.79)
  'elmo-ferro' = @(.66,.52,.79)
  'kabuto-marfim' = @(.63,.51,.79)
  'kabuto-dourado' = @(.64,.51,.80)
}
$catalogLeft = @(413, 624, 818, 1009, 1201, 1392, 1569, 1749)
$catalogRight = @(563, 759, 954, 1148, 1340, 1527, 1702, 1883)
$catalogTop = @(24, 185, 343, 495, 651)
$catalogBottom = @(123, 284, 441, 593, 765)
$rotations = @{
  'katana-shinobi' = 211 # O cabo do catálogo está na extremidade direita.
  'lamina-chakra' = 28
  'foice-selada' = 59
  'espada-chidori' = 31
  'cajado-rinne' = 44
  'espada-hagoromo' = 36
  'bracadeira-chunin' = 57
  'manopla-kage' = 63
}
try {
  $sheetKeys = if ($CatalogOnly) { @('shinobi') } else { @('throwing','arms','clothes','shinobi') }
  foreach ($key in $sheetKeys) {
    $sheets[$key] = [Drawing.Bitmap]::new((Join-Path $sheetPath "armory-$key.png"))
  }
  foreach ($item in $items) {
    $art = $item.art
    if (!$art -or ($CatalogOnly -and $art.sheet -ne 'shinobi')) { continue }
    $sheet = $sheets[$art.sheet]
    $isCatalog = $art.sheet -eq 'shinobi'
    if ($isCatalog) {
      $left = $catalogLeft[$art.column] + 1
      $right = $catalogRight[$art.column] - 1
      $top = $catalogTop[$art.row] + 1
      $bottom = $catalogBottom[$art.row] - 1
    } else {
      $columns = if ($art.sheet -eq 'clothes') { 4 } else { 5 }
      $left = [int][Math]::Floor($art.column * $sheet.Width / $columns)
      $right = [int][Math]::Floor(($art.column + 1) * $sheet.Width / $columns)
      if ($art.sheet -eq 'arms' -and $art.column -eq 3) { $right = [int]($sheet.Width * .784) }
      if ($art.sheet -eq 'arms' -and $art.column -eq 4) { $left = [int]($sheet.Width * .784) }
      $top = [int][Math]::Floor($art.row * $sheet.Height / 2)
      $bottom = [int][Math]::Floor(($art.row + 1) * $sheet.Height / 2)
    }
    $crop = [Drawing.Rectangle]::FromLTRB($left, $top, $right, $bottom)
    $sprite = [NinjaArmory]::Extract($sheet, $crop, ($art.sheet -eq 'clothes'), $isCatalog)
    $gearFile = Join-Path $path "equipados/$($item.id).png"
    $iconFile = Join-Path $path "icones/$($item.id).png"
    try {
      if ($art.mask) {
        if (!$masks.ContainsKey($art.mask)) {
          $maskFolder = if ($art.mask -in 'boots','samurai') { Join-Path $ArtSource 'mascaras' } else { Join-Path $path 'equipados' }
          $masks[$art.mask] = [Drawing.Bitmap]::new((Join-Path $maskFolder "$($art.mask).png"))
        }
        $dark = Read-Color $art.dark
        $light = Read-Color $art.light
        $layer = [NinjaArmory]::Tint($masks[$art.mask], $dark, $light, (!$isCatalog -and $art.mask -eq 'samurai'))
        try {
          $layer.Save($gearFile, [Drawing.Imaging.ImageFormat]::Png)
          if ($isCatalog) {
            [NinjaArmory]::SaveFit($sprite, $iconFile, 52, $true)
            if ($item.family -eq 'cloaks') {
              [NinjaArmory]::SaveFit($sprite, (Join-Path $path "equipados/$($item.id)-cape.png"), 104, $false)
            }
          } else {
            $icon = [NinjaArmory]::Tint($sprite, $dark, $light, $false)
            try { [NinjaArmory]::SaveFit($icon, $iconFile, 52, $true) } finally { $icon.Dispose() }
          }
        } finally { $layer.Dispose() }
      } else {
        [NinjaArmory]::SaveFit($sprite, $iconFile, 52, $true)
        if ($item.category -in 'back','scroll' -or $item.id -eq 'amuleto-selo') { continue }
        if ($visors.ContainsKey($item.id)) {
          $face = $visors[$item.id]
          [NinjaArmory]::OpenVisor($sprite, $face[0], $face[1], $face[2])
        }
        $wearable = $sprite
        if ($item.category -eq 'gloves') {
          $half = [Drawing.Rectangle]::FromLTRB($left, $top, (($left + $right) / 2), $bottom)
          $wearable = [NinjaArmory]::Extract($sheet, $half, $false, $true)
        }
        try {
          if ($rotations.ContainsKey($item.id)) {
            $turned = [NinjaArmory]::Rotate($wearable, $rotations[$item.id])
            try { [NinjaArmory]::SaveFit($turned, $gearFile, 104, $false) } finally { $turned.Dispose() }
          } else {
            [NinjaArmory]::SaveFit($wearable, $gearFile, 104, $false)
          }
        } finally { if ($wearable -ne $sprite) { $wearable.Dispose() } }
      }
    } finally { $sprite.Dispose() }
  }
} finally {
  foreach ($bitmap in @($sheets.Values) + @($masks.Values)) { $bitmap.Dispose() }
}
