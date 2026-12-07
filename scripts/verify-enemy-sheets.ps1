$ErrorActionPreference = 'Stop'
$directory = Join-Path (Split-Path -Parent $PSScriptRoot) 'public/assets'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class EnemySheetVerifier {
  public static string Check(string path) {
    using (var image = new Bitmap(path)) {
      if (image.Width != 768 || image.Height != 512) return "SKIP";
      var bounds = new Rectangle(0, 0, image.Width, image.Height);
      var bitmap = image.LockBits(bounds, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      try {
        var pixels = new byte[Math.Abs(bitmap.Stride) * image.Height];
        Marshal.Copy(bitmap.Scan0, pixels, 0, pixels.Length);
        for (int row = 0; row < 2; row++) for (int column = 0; column < 3; column++) {
          int count = 0;
          for (int y = 0; y < 256; y++) for (int x = 0; x < 256; x++) {
            int alpha = pixels[(row * 256 + y) * bitmap.Stride + (column * 256 + x) * 4 + 3];
            if (alpha < 40) continue;
            count++;
            if (x < 2 || x > 253 || y < 2 || y > 253)
              return String.Format("CLIPPED frame {0} at ({1},{2})", row * 3 + column + 1, x, y);
          }
          if (count < 100) return "EMPTY frame " + (row * 3 + column + 1);
        }
        return "OK";
      } finally { image.UnlockBits(bitmap); }
    }
  }
}
'@
$files = foreach ($folder in 'chefes','inimigos') {
  Get-ChildItem -LiteralPath (Join-Path $directory $folder) -Filter '*.png' -File
}
$checked = 0
$errors = @()
foreach ($file in $files) {
  $result = [EnemySheetVerifier]::Check($file.FullName)
  if ($result -eq 'SKIP') { continue }
  $checked++
  if ($result -ne 'OK') { $errors += "$($file.Name): $result" }
}
if ($checked -ne 40) { $errors += "Expected 40 imported sheets, found $checked" }
if ($errors.Count) { $errors | ForEach-Object { Write-Error $_ }; exit 1 }
Write-Output "Verified $checked sheets: 6 nonempty frames each, no opaque pixels touching cell borders."
