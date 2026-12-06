param([string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$shareTarget = Join-Path $ProjectRoot 'public\brand\share-card-v4.png'
$shareBitmap = [Drawing.Bitmap]::new(2400,1260)
$shareGraphics = [Drawing.Graphics]::FromImage($shareBitmap)
$shareGraphics.ScaleTransform(2,2)
$shareGraphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$shareGraphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$shareFonts = [Drawing.Text.InstalledFontCollection]::new()
$shareFontFamily = 'Malgun Gothic'
if ($shareFonts.Families.Name -contains 'Noto Sans KR') { $shareFontFamily = 'Noto Sans KR' }
$shareFonts.Dispose()

function ShareWidth([string]$text,[Drawing.Font]$font) {
  return $shareGraphics.MeasureString($text,$font,10000,[Drawing.StringFormat]::GenericTypographic).Width
}
function ShareText([string]$text,[float]$x,[float]$baseline,[Drawing.Font]$font,[string]$color) {
  $brush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($color))
  try {
    $ascent = $font.FontFamily.GetCellAscent($font.Style)/$font.FontFamily.GetEmHeight($font.Style)*$font.Size
    $shareGraphics.DrawString($text,$font,$brush,$x,($baseline-$ascent),[Drawing.StringFormat]::GenericTypographic)
  } finally { $brush.Dispose() }
}

try {
  $background = [Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Point]::new(0,0),[Drawing.Point]::new(1200,630),[Drawing.ColorTranslator]::FromHtml('#123A2F'),[Drawing.ColorTranslator]::FromHtml('#1B4E3D'))
  try { $shareGraphics.FillRectangle($background,0,0,1200,630) } finally { $background.Dispose() }

  $brandFont = [Drawing.Font]::new($shareFontFamily,86,[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)
  $titleFont = [Drawing.Font]::new($shareFontFamily,40,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
  $captionFont = [Drawing.Font]::new($shareFontFamily,25,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
  try {
    $brand = '주까'
    $title = ': 주식 분석을 더 쉽게'
    $caption = '국내 주식 시세와 뉴스, AI 분석을 한눈에.'
    $brandWidth = ShareWidth $brand $brandFont
    $titleWidth = ShareWidth $title $titleFont
    $textLeft = (1200-($brandWidth+23+$titleWidth))/2

    # Typography only: no symbol, app icon, chart or decorative illustration.
    ShareText $brand $textLeft 318 $brandFont '#C4E9D2'
    ShareText $title ($textLeft+$brandWidth+23) 318 $titleFont '#F7FAF7'
    ShareText $caption $textLeft 380 $captionFont '#A0BDAE'
  } finally { $brandFont.Dispose(); $titleFont.Dispose(); $captionFont.Dispose() }

  $shareOutput = [Drawing.Bitmap]::new(1200,630)
  $shareOutputGraphics = [Drawing.Graphics]::FromImage($shareOutput)
  try {
    $shareOutputGraphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $shareOutputGraphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $shareOutputGraphics.DrawImage($shareBitmap,0,0,1200,630)
    $shareOutput.Save($shareTarget,[Drawing.Imaging.ImageFormat]::Png)
  } finally { $shareOutputGraphics.Dispose(); $shareOutput.Dispose() }
  Write-Output $shareTarget
  Write-Output ('Font: '+$shareFontFamily)
} finally { $shareGraphics.Dispose(); $shareBitmap.Dispose() }
