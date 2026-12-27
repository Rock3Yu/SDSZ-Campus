/** a readable name for the graphics card the browser gave us */
export function gpuName(gl) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'), raw = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  return tidy(raw);
}
export function tidy(raw) {
  const m = raw.match(/^ANGLE \((.*)\)$/); let s = raw; if (m) { const p = m[1].split(', '); s = p.length > 1 ? p[1] : p[0]; }
  return s.replace(/^ANGLE Metal Renderer: /, '').replace(/^Mesa /, '').replace(/ ?(\(0x|Direct3D|vs_|OpenGL|\/PCIe|\(LLVM).*$/, '').replace(/\((R|TM)\)/gi, '').replace(/, or similar$/, '').replace(/\s+/g, ' ').trim();
}
/**
 * A page can only ask for the fast card (powerPreference); on two-card Windows and Linux laptops the browser often
 * ignores that, and the switch is in the system settings. Returns how to flip it, or '' when nothing is to be gained.
 */
export function gpuHint(name, ua = navigator.userAgent) {
  if (/swiftshader|llvmpipe|softpipe|basic render/i.test(name)) return '现在没有用到显卡，会很卡。请在浏览器设置里打开“图形加速”（也叫“硬件加速”），再重开浏览器。';
  const weak = /intel/i.test(name) && !/\barc\b/i.test(name) || /radeon( vega \d+)?( \d+m)?( graphics)?$/i.test(name) && !/ (rx|pro) /i.test(name);
  if (!weak || /android/i.test(ua)) return '';
  if (/windows/i.test(ua)) return '如果电脑还有 NVIDIA 或 AMD 独立显卡，可以在 Windows 设置 → 系统 → 屏幕 → 显示卡（图形）里把浏览器设成“高性能”，再重开浏览器。';
  if (/linux|x11/i.test(ua)) return '如果电脑还有 NVIDIA 独立显卡，可以试试用 prime-run 启动浏览器。';
  return '';
}
