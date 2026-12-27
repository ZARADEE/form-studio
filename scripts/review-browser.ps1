param(
  [ValidateSet('Snapshot','Invoke','Click','Scroll','Capture','Focus','Seek','CopyPrompt','CopyLink','Expand','VideoMenu','Menu','SaveDownload')][string]$Action = 'Snapshot',
  [string]$Name = '',
  [string]$OutputDirectory = '.research/browser',
  [ValidateSet('Down','Up')][string]$Direction = 'Down',
  [double]$Position = 0
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
if ($Action -eq 'SaveDownload') {
  $dialogCondition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty,'另存为')
  $dialog = [System.Windows.Automation.AutomationElement]::RootElement.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$dialogCondition)
  if (-not $dialog) { throw 'No browser Save As dialog' }
  Add-Type @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class SaveDownloadControl {
  public delegate bool Callback(IntPtr hwnd,IntPtr p);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr parent,Callback callback,IntPtr p);
  [DllImport("user32.dll")] public static extern int GetDlgCtrlID(IntPtr hwnd);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hwnd,StringBuilder text,int max);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr hwnd,uint message,IntPtr wParam,string lParam);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hwnd,uint message,IntPtr wParam,IntPtr lParam);
  public static IntPtr FilenameEdit(IntPtr parent) {
    IntPtr result=IntPtr.Zero;
    EnumChildWindows(parent,(hwnd,p)=>{var type=new StringBuilder(128);GetClassName(hwnd,type,128);if(type.ToString()=="Edit" && GetDlgCtrlID(hwnd)==1001) result=hwnd;return true;},IntPtr.Zero);
    return result;
  }
}
'@
  $edit = [SaveDownloadControl]::FilenameEdit([IntPtr]$dialog.Current.NativeWindowHandle)
  if ($edit -eq [IntPtr]::Zero) { throw 'Save As filename Edit 1001 not found' }
  New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
  $target = Join-Path (Resolve-Path $OutputDirectory) ([System.IO.Path]::GetFileName($Name))
  [SaveDownloadControl]::SendMessage($edit,12,[IntPtr]::Zero,$target) | Out-Null
  [SaveDownloadControl]::PostMessage([IntPtr]$dialog.Current.NativeWindowHandle,273,[IntPtr]1,[IntPtr]::Zero) | Out-Null
  Write-Output ('Saved browser download to ' + $target)
  exit
}
$edgeWindow = Get-Process -Name msedge -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -match 'OwnAI|前端提示词' } | Select-Object -First 1
if (-not $edgeWindow) { throw '没有找到已打开的 OwnAI Edge 窗口' }
if ($Action -eq 'Focus') {
  Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class BrowserFocus {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hwnd,int command);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
}
'@
  [BrowserFocus]::ShowWindow($edgeWindow.MainWindowHandle,9) | Out-Null
  [BrowserFocus]::SetForegroundWindow($edgeWindow.MainWindowHandle) | Out-Null
  Write-Output 'Restored the existing Edge window'
  exit
}
$browserRoot = [System.Windows.Automation.AutomationElement]::FromHandle($edgeWindow.MainWindowHandle)
$documentCondition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Document)
$documents = $browserRoot.FindAll([System.Windows.Automation.TreeScope]::Descendants,$documentCondition)
$document = @($documents | Where-Object { -not $_.Current.IsOffscreen -and $_.Current.Name -ne '下载' }) | Select-Object -Last 1
if (-not $document) { $document = $documents | Select-Object -Last 1 }
if (-not $document) { throw '浏览器没有暴露可读取的文档' }
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
if ($Action -eq 'VideoMenu') {
  $sliderCondition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty,'视频时间进度条')
  $slider = $document.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$sliderCondition)
  if (-not $slider) { throw 'Video slider not found' }
  $bounds = $slider.Current.BoundingRectangle
  Write-Output ('Video slider bounds: ' + $bounds)
  Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class BrowserPointer {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags,uint dx,uint dy,uint data,UIntPtr info);
}
'@
  [BrowserPointer]::SetForegroundWindow($edgeWindow.MainWindowHandle) | Out-Null
  $document.SetFocus()
  [BrowserPointer]::SetCursorPos([int]($bounds.Left+$bounds.Width/2),[int]($bounds.Top-180)) | Out-Null
  [BrowserPointer]::mouse_event(8,0,0,0,[UIntPtr]::Zero)
  [BrowserPointer]::mouse_event(16,0,0,0,[UIntPtr]::Zero)
  Write-Output 'Opened video context menu'
  exit
}
if ($Action -in @('Invoke','Click','Expand','CopyPrompt','CopyLink','Seek')) {
  if ($Action -eq 'CopyPrompt') { $Name = '复制完整提示词' }
  if ($Action -eq 'Seek') { $Name = '视频时间进度条' }
  $nameCondition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty,$Name)
  $element = $document.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$nameCondition)
  if (-not $element) { $element = $browserRoot.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$nameCondition) }
  if (-not $element) { throw "没有找到页面控件：$Name" }
  if ($Action -eq 'Click') {
    Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class BrowserClick {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags,uint dx,uint dy,uint data,UIntPtr info);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
'@
    [BrowserClick]::SetProcessDPIAware() | Out-Null
    [BrowserClick]::SetForegroundWindow($edgeWindow.MainWindowHandle) | Out-Null
    $point = $element.GetClickablePoint()
    [BrowserClick]::SetCursorPos([int]$point.X,[int]$point.Y) | Out-Null
    [BrowserClick]::mouse_event(2,0,0,0,[UIntPtr]::Zero)
    [BrowserClick]::mouse_event(4,0,0,0,[UIntPtr]::Zero)
    Write-Output ('Clicked ' + $Name + ' at ' + $point)
    exit
  }
  if ($Action -eq 'Seek') {
    $range = $element.GetCurrentPattern([System.Windows.Automation.RangeValuePattern]::Pattern)
    $range.SetValue([Math]::Max($range.Current.Minimum,[Math]::Min($range.Current.Maximum,$Position)))
    Write-Output ('Seek=' + $Position + ' Max=' + $range.Current.Maximum)
    exit
  }
  if ($Action -eq 'Expand') { $expand = $element.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern); $expand.Expand(); exit }
  $invoke = $null
  if (-not $element.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern,[ref]$invoke)) { throw "该元素不支持 Invoke：$Name" }
  $invoke.Invoke()
  if ($Action -in @('CopyPrompt','CopyLink')) {
    Start-Sleep -Milliseconds 500
    Add-Type -AssemblyName System.Windows.Forms
    $copied = [System.Windows.Forms.Clipboard]::GetText()
    $filename = if ($Action -eq 'CopyLink') { 'media-url.txt' } else { 'prompt.txt' }
    $copied | Set-Content -LiteralPath (Join-Path $OutputDirectory $filename) -Encoding UTF8
    if ($Action -eq 'CopyLink') { Write-Output 'Media URL copied and saved'; exit }
    Write-Output $copied
    exit
  }
  Write-Output "已调用页面控件：$Name"
  exit
}
if ($Action -eq 'Menu') {
  $menuCondition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::MenuItem)
  $browserRoot.FindAll([System.Windows.Automation.TreeScope]::Descendants,$menuCondition) | ForEach-Object { $_.Current.Name }
  $processCondition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ProcessIdProperty,$edgeWindow.Id)
  $combined = New-Object System.Windows.Automation.AndCondition($menuCondition,$processCondition)
  [System.Windows.Automation.AutomationElement]::RootElement.FindAll([System.Windows.Automation.TreeScope]::Descendants,$combined) | ForEach-Object { $_.Current.Name }
  exit
}
if ($Action -eq 'Scroll') {
  $scroll = $null
  if (-not $document.TryGetCurrentPattern([System.Windows.Automation.ScrollPattern]::Pattern,[ref]$scroll)) {
    $elements = $document.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition)
    foreach ($element in $elements) { if ($element.TryGetCurrentPattern([System.Windows.Automation.ScrollPattern]::Pattern,[ref]$scroll)) { break } }
  }
  if (-not $scroll) { throw '没有找到可滚动区域' }
  $amount = if ($Direction -eq 'Down') { [System.Windows.Automation.ScrollAmount]::LargeIncrement } else { [System.Windows.Automation.ScrollAmount]::LargeDecrement }
  $scroll.Scroll([System.Windows.Automation.ScrollAmount]::NoAmount,$amount)
  exit
}
if ($Action -eq 'Capture') {
  Add-Type -AssemblyName System.Drawing
  Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class BrowserCapture {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left,Top,Right,Bottom; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd,out RECT rect);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hwnd,IntPtr hdc,uint flags);
}
'@
  $rect = New-Object BrowserCapture+RECT
  [BrowserCapture]::GetWindowRect($edgeWindow.MainWindowHandle,[ref]$rect) | Out-Null
  $bitmap = New-Object System.Drawing.Bitmap(($rect.Right-$rect.Left),($rect.Bottom-$rect.Top))
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $dc = $graphics.GetHdc()
  try { $captured = [BrowserCapture]::PrintWindow($edgeWindow.MainWindowHandle,$dc,2) } finally { $graphics.ReleaseHdc($dc) }
  $capturePath = Join-Path (Resolve-Path $OutputDirectory) 'window.png'
  $bitmap.Save($capturePath,[System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose(); $bitmap.Dispose()
  Write-Output "Capture=$captured Path=$capturePath"
  exit
}
$textPattern = $null
$pageText = ''
if ($document.TryGetCurrentPattern([System.Windows.Automation.TextPattern]::Pattern,[ref]$textPattern)) { $pageText = $textPattern.DocumentRange.GetText(-1) }
$pageText | Set-Content -LiteralPath (Join-Path $OutputDirectory 'page.txt') -Encoding UTF8
$elements = $document.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition)
$controls = @()
foreach ($element in $elements) {
  if (-not $element.Current.Name) { continue }
  $type = $element.Current.ControlType.ProgrammaticName
  if ($type -in @('ControlType.Button','ControlType.Hyperlink','ControlType.Slider','ControlType.Edit','ControlType.Image')) {
    $value = ''; $valuePattern = $null; $rangePattern = $null; $rangeInfo = $null
    if ($element.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern,[ref]$valuePattern)) { $value = $valuePattern.Current.Value }
    if ($element.TryGetCurrentPattern([System.Windows.Automation.RangeValuePattern]::Pattern,[ref]$rangePattern)) { $rangeInfo = @{ minimum=$rangePattern.Current.Minimum; maximum=$rangePattern.Current.Maximum; value=$rangePattern.Current.Value } }
    $controls += [pscustomobject]@{ name=$element.Current.Name; type=$type; value=$value; range=$rangeInfo; offscreen=$element.Current.IsOffscreen; patterns=@($element.GetSupportedPatterns() | ForEach-Object { $_.ProgrammaticName }) }
  }
}
$controls | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $OutputDirectory 'controls.json') -Encoding UTF8
Write-Output $pageText
Write-Output ('Controls saved: ' + $controls.Count)
