$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationCore, WindowsBase
$brandRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../public/brand'))
function Draw-Brand($drawing, $file, [double]$x, [double]$y, [double]$size) {
  [xml]$asset = [System.IO.File]::ReadAllText((Join-Path $brandRoot $file))
  $drawing.PushTransform([System.Windows.Media.TranslateTransform]::new($x, $y))
  $drawing.PushTransform([System.Windows.Media.ScaleTransform]::new($size / 128, $size / 128))
  foreach ($rect in $asset.svg.rect) {
    if ($null -eq $rect) { continue }
    $brush = [System.Windows.Media.BrushConverter]::new().ConvertFromString($rect.fill)
    $drawing.DrawRoundedRectangle($brush, $null, [System.Windows.Rect]::new(0, 0, 128, 128), 29, 29)
  }
  foreach ($shape in $asset.svg.path) {
    $brush = [System.Windows.Media.BrushConverter]::new().ConvertFromString($shape.fill)
    $drawing.DrawGeometry($brush, $null, [System.Windows.Media.Geometry]::Parse($shape.d))
  }
  $drawing.Pop(); $drawing.Pop()
}
function Save-BrandImage($file, [int]$width, [int]$height, $paint) {
  $visual = [System.Windows.Media.DrawingVisual]::new()
  $drawing = $visual.RenderOpen()
  & $paint $drawing
  $drawing.Close()
  $bitmap = [System.Windows.Media.Imaging.RenderTargetBitmap]::new($width, $height, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
  $bitmap.Render($visual)
  $encoder = [System.Windows.Media.Imaging.PngBitmapEncoder]::new()
  $encoder.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bitmap))
  $stream = [System.IO.File]::Create((Join-Path $brandRoot $file))
  try { $encoder.Save($stream) } finally { $stream.Dispose() }
}
Save-BrandImage 'preview.png' 1200 600 {
  param($drawing)
  $drawing.DrawRectangle([System.Windows.Media.Brushes]::White, $null, [System.Windows.Rect]::new(0, 0, 600, 600))
  $drawing.DrawRectangle([System.Windows.Media.BrushConverter]::new().ConvertFromString('#173F32'), $null, [System.Windows.Rect]::new(600, 0, 600, 600))
  Draw-Brand $drawing 'symbol.svg' 125 60 350
  Draw-Brand $drawing 'symbol-on-dark.svg' 725 60 350
  foreach ($offset in @(0, 600)) {
    $variant = if ($offset -eq 0) { 'symbol.svg' } else { 'symbol-on-dark.svg' }
    Draw-Brand $drawing $variant ($offset + 205) 456 48
    Draw-Brand $drawing $variant ($offset + 287) 464 32
    Draw-Brand $drawing $variant ($offset + 353) 472 16
  }
}
Save-BrandImage 'symbol.png' 512 512 { param($drawing) Draw-Brand $drawing 'symbol.svg' 0 0 512 }
Save-BrandImage 'symbol-on-dark.png' 512 512 { param($drawing) Draw-Brand $drawing 'symbol-on-dark.svg' 0 0 512 }
Save-BrandImage 'app-icon-512.png' 512 512 { param($drawing) Draw-Brand $drawing 'app-icon.svg' 0 0 512 }
Save-BrandImage 'apple-touch-icon.png' 180 180 { param($drawing) Draw-Brand $drawing 'app-icon.svg' 0 0 180 }
Write-Output 'Rendered transparent symbols, app icons and light/dark preview.'
