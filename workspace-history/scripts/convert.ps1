Add-Type -AssemblyName System.Drawing
$src = "D:\Antigravity\WhatsApp Image 2026-11-04 at 2.44.47 PM.jpeg"
$img = [System.Drawing.Image]::FromFile($src)
Write-Host "Size: $($img.Width) x $($img.Height)"
$img.Dispose()