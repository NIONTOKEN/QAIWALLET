Add-Type -AssemblyName System.Drawing
$src = "c:\Users\DMC BİLGİSAYAR\OneDrive\Desktop\QAI WALLET4\logo.png"
$dest = "c:\Users\DMC BİLGİSAYAR\OneDrive\Desktop\QAI WALLET4\qai_640x360_kesin.png"

$img = [System.Drawing.Image]::FromFile($src)
$bmp = New-Object System.Drawing.Bitmap(640, 360)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(255, 9, 9, 11)) # Cüzdanın koyu rengi

$ratio = [Math]::Min(640 / $img.Width, 360 / $img.Height)
$w = [int]($img.Width * $ratio)
$h = [int]($img.Height * $ratio)
$x = [int]((640 - $w) / 2)
$y = [int]((360 - $h) / 2)

$g.DrawImage($img, $x, $y, $w, $h)
$bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)

$g.Dispose()
$bmp.Dispose()
$img.Dispose()
Write-Host "Bitti kanka! Resim hazır."
