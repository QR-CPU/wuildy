param([Parameter(Mandatory=$true)][string]$Destination)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$repoRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$source=[Drawing.Image]::FromFile((Join-Path $repoRoot 'static\logo.png'))
$sizes=@(16,24,32,48,64,128,256)
$frames=@()
try {
 foreach($size in $sizes) {
  # Render large, then downsample each frame. Keep the original wordmark ratio.
  $canvas=[Drawing.Bitmap]::new(1024,1024)
  $graphics=[Drawing.Graphics]::FromImage($canvas)
  $graphics.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.Clear([Drawing.Color]::Transparent)
  $tile=[Drawing.Drawing2D.GraphicsPath]::new()
  $bounds=[Drawing.RectangleF]::new(32,32,960,960)
  $radius=180
  $tile.AddArc($bounds.Left,$bounds.Top,$radius,$radius,180,90)
  $tile.AddArc($bounds.Right-$radius,$bounds.Top,$radius,$radius,270,90)
  $tile.AddArc($bounds.Right-$radius,$bounds.Bottom-$radius,$radius,$radius,0,90)
  $tile.AddArc($bounds.Left,$bounds.Bottom-$radius,$radius,$radius,90,90)
  $tile.CloseFigure()
  $brush=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(33,29,24))
  $graphics.FillPath($brush,$tile)
  $width=848.0
  $height=$width*$source.Height/$source.Width
  $graphics.DrawImage($source,[Drawing.RectangleF]::new((1024-$width)/2,(1024-$height)/2,$width,$height))
  $frame=[Drawing.Bitmap]::new($size,$size)
  $small=[Drawing.Graphics]::FromImage($frame)
  $small.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $small.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $small.DrawImage($canvas,0,0,$size,$size)
  $stream=[IO.MemoryStream]::new()
  $frame.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
  $frames+=,[pscustomobject]@{Size=$size;Bytes=$stream.ToArray()}
  $stream.Dispose();$small.Dispose();$frame.Dispose();$brush.Dispose();$tile.Dispose();$graphics.Dispose();$canvas.Dispose()
 }
 $iconPath=[IO.Path]::GetFullPath($Destination)
 $writer=[IO.BinaryWriter]::new([IO.File]::Create($iconPath))
 try {
  $writer.Write([uint16]0);$writer.Write([uint16]1);$writer.Write([uint16]$frames.Count)
  $offset=6+16*$frames.Count
  foreach($frame in $frames) {
   $dimension=if($frame.Size -eq 256){0}else{$frame.Size}
   $writer.Write([byte]$dimension);$writer.Write([byte]$dimension)
   $writer.Write([uint16]0);$writer.Write([uint16]1);$writer.Write([uint16]32)
   $writer.Write([uint32]$frame.Bytes.Length);$writer.Write([uint32]$offset)
   $offset+=$frame.Bytes.Length
  }
  foreach($frame in $frames){$writer.Write([byte[]]$frame.Bytes)}
 } finally {$writer.Dispose()}
} finally {$source.Dispose()}
