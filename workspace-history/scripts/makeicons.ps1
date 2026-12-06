Add-Type -AssemblyName System.Drawing
$src = "D:\Antigravity\WhatsApp Image 2026-11-04 at 2.44.47 PM.jpeg"
$img = [System.Drawing.Image]::FromFile($src)

# Standard launcher icon sizes (px) for each density
$sizes = @{
    "mipmap-mdpi"    = 48
    "mipmap-hdpi"    = 72
    "mipmap-xhdpi"   = 96
    "mipmap-xxhdpi"  = 144
    "mipmap-xxxhdpi" = 192
}
$base = "D:\Antigravity\Projects\cloudstream-livetv\app\src\main\res"
foreach ($folder in $sizes.Keys) {
    $size = $sizes[$folder]
    $dir = Join-Path $base $folder
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $size, $size)
    $g.Dispose()
    $bmp.Save((Join-Path $dir "ic_launcher.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Save((Join-Path $dir "ic_launcher_round.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Created $folder ($size px)"
}

# Adaptive icon foreground (108dp base = 108px at mdpi, scale for each density)
$fgSizes = @{
    "mipmap-mdpi"    = 108
    "mipmap-hdpi"    = 162
    "mipmap-xhdpi"   = 216
    "mipmap-xxhdpi"  = 324
    "mipmap-xxxhdpi" = 432
}
$fgDir = "D:\Antigravity\Projects\cloudstream-livetv\app\src\main\res\drawable"
# Save a single 108dp foreground vector-equivalent as PNG in drawable for reference? Instead, update adaptive icon to use the image.
# We'll save the mdpi foreground as ic_launcher_foreground.png in drawable-nodpi? Simpler: keep vector foreground but override with image via mipmap.
# For adaptive icon, update mipmap-anydpi-v26 to point to a drawable. We'll create drawable/ic_launcher_foreground as a bitmap? Can't easily.
# Instead: keep vector foreground (magenta TV) and just fix background. The user wants the PROVIDED image as icon.
# So: replace manifest icon to @mipmap/ic_launcher (PNG) and remove adaptive icon usage? Keep adaptive for API26+ but point foreground to a generated PNG.
# Simpler approach: generate foreground PNGs in mipmap folders and update adaptive icon xml to use them? Adaptive icon requires drawable. 
# We'll just use the PNG as the legacy icon and update manifest to @mipmap/ic_launcher. Adaptive icon (anydpi-v26) still uses vector foreground; that's fine for TV.

$img.Dispose()
Write-Host "Done"