export function academyVideoValidation(file) {
  if (!file) return 'Selecciona un video MP4.';
  if (file.size > 150 * 1024 * 1024) return 'El video pesa ' + (file.size / (1024 * 1024)).toFixed(1) + ' MB. El máximo es 150 MB. Comprime el video o elige uno más corto.';
  if (!/\.mp4$/i.test(file.name) || file.type !== 'video/mp4') return 'El archivo no se reconoce como video MP4. Expórtalo en formato MP4 (preferible H.264) y vuelve a seleccionarlo.';
  return '';
}
