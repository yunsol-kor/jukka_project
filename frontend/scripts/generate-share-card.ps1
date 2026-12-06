param([string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$shareRoot = $ProjectRoot
$shareTarget = Join-Path $shareRoot 'public\brand\share-card-v1.png'
$shareBitmap = New-Object Drawing.Bitmap(1200, 630)
$shareGraphics = [Drawing.Graphics]::FromImage($shareBitmap)
$shareGraphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$shareGraphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit

function ShareColor([string]$hex) { [Drawing.ColorTranslator]::FromHtml($hex) }
function ShareBrush([string]$hex) { New-Object Drawing.SolidBrush((ShareColor $hex)) }
function ShareRound([float]$x,[float]$y,[float]$w,[float]$h,[float]$radius,[string]$fill,[string]$border='') {
  $sharePath = New-Object Drawing.Drawing2D.GraphicsPath
  $shareDiameter = $radius * 2
  $sharePath.AddArc($x,$y,$shareDiameter,$shareDiameter,180,90)
  $sharePath.AddArc(($x+$w-$shareDiameter),$y,$shareDiameter,$shareDiameter,270,90)
  $sharePath.AddArc(($x+$w-$shareDiameter),($y+$h-$shareDiameter),$shareDiameter,$shareDiameter,0,90)
  $sharePath.AddArc($x,($y+$h-$shareDiameter),$shareDiameter,$shareDiameter,90,90)
  $sharePath.CloseFigure()
  $shareFill = ShareBrush $fill
  $shareGraphics.FillPath($shareFill,$sharePath)
  $shareFill.Dispose()
  if ($border) { $sharePen = New-Object Drawing.Pen((ShareColor $border),1); $shareGraphics.DrawPath($sharePen,$sharePath); $sharePen.Dispose() }
  $sharePath.Dispose()
}
function ShareText([string]$text,[float]$x,[float]$y,[float]$size,[string]$color,[bool]$bold=$false) {
  $shareFontStyle = [Drawing.FontStyle]::Regular
  if ($bold) { $shareFontStyle = [Drawing.FontStyle]::Bold }
  $shareFont = New-Object Drawing.Font('Malgun Gothic',$size,$shareFontStyle,[Drawing.GraphicsUnit]::Pixel)
  $shareTextBrush = ShareBrush $color
  $shareGraphics.DrawString($text,$shareFont,$shareTextBrush,$x,$y,[Drawing.StringFormat]::GenericTypographic)
  $shareTextBrush.Dispose()
  $shareFont.Dispose()
}

try {
  $shareBackground = New-Object Drawing.Drawing2D.LinearGradientBrush((New-Object Drawing.Point(0,0)),(New-Object Drawing.Point(1200,630)),(ShareColor '#f3f8f2'),(ShareColor '#e7f1e8'))
  $shareGraphics.FillRectangle($shareBackground,0,0,1200,630)
  $shareBackground.Dispose()
  $shareCirclePen = New-Object Drawing.Pen(([Drawing.Color]::FromArgb(55,255,255,255)),42)
  $shareGraphics.DrawEllipse($shareCirclePen,823,-171,540,540)
  $shareCirclePen.Dispose()

  $shareLogo = [Drawing.Image]::FromFile((Join-Path $shareRoot 'public\brand\symbol.png'))
  $shareGraphics.DrawImage($shareLogo,76,61,72,72)
  $shareLogo.Dispose()
  ShareText '주까.' 155 71 43 '#286a49' $true
  ShareText 'J U K K A   M A R K E T' 83 177 12 '#7b9a83'
  ShareText '시장의 흐름,' 78 227 52 '#294f38' $true
  ShareText '투자의 근거.' 78 303 52 '#6a9679' $true
  ShareText '주가 · 뉴스 · 커뮤니티' 83 415 19 '#5e7a66'
  ShareText '흩어진 정보를 하나의 흐름으로.' 83 449 19 '#5e7a66'
  ShareText 'jukka-project.vercel.app' 83 548 14 '#799080'

  ShareRound 667 138 438 390 24 '#dce8de'
  ShareRound 663 130 438 390 24 '#ffffff' '#dbe7dd'
  ShareText '국내 시장 한눈에' 697 160 18 '#3a6046' $true
  ShareRound 696 205 372 39 10 '#f0f5f0'
  ShareRound 700 209 112 31 7 '#ffffff'
  ShareText '주가' 735 216 13 '#32674a' $true
  ShareText '뉴스' 855 216 13 '#879b8c'
  ShareText 'AI 분석' 962 216 13 '#879b8c'
  ShareRound 696 263 372 142 12 '#f7faf7'
  ShareText '시장의 흐름' 715 278 12 '#83998a'
  $shareGridPen = New-Object Drawing.Pen((ShareColor '#e6eee7'),1)
  foreach($shareGridY in @(318,348,378)) { $shareGraphics.DrawLine($shareGridPen,716,$shareGridY,1048,$shareGridY) }
  $shareGridPen.Dispose()
  $shareLine = New-Object Drawing.Drawing2D.GraphicsPath
  $shareLine.AddBezier(716,367,748,363,766,336,792,345)
  $shareLine.AddBezier(792,345,818,354,828,321,852,329)
  $shareLine.AddBezier(852,329,878,336,885,310,909,319)
  $shareLine.AddBezier(909,319,939,331,956,299,979,307)
  $shareLine.AddBezier(979,307,1004,315,1020,295,1048,301)
  $sharePlotPen = New-Object Drawing.Pen((ShareColor '#6aa184'),3)
  $sharePlotPen.StartCap = [Drawing.Drawing2D.LineCap]::Round
  $sharePlotPen.EndCap = [Drawing.Drawing2D.LineCap]::Round
  $shareGraphics.DrawPath($sharePlotPen,$shareLine)
  $sharePlotPen.Dispose()
  $shareLine.Dispose()
  ShareText '뉴스와 실적을 함께' 698 430 18 '#41694f' $true
  ShareText '근거를 확인하며 종목을 살펴보세요.' 698 465 14 '#829487'

  $shareBitmap.Save($shareTarget,[Drawing.Imaging.ImageFormat]::Png)
  Write-Output $shareTarget
} finally {
  $shareGraphics.Dispose()
  $shareBitmap.Dispose()
}
