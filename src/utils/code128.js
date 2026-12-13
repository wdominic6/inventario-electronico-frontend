// Generador puro SVG para códigos de barras Code 128B (ISO/IEC 15417) sin dependencias externas.

const CODE128_PATTERNS = [
  '212222',
  '222122',
  '222221',
  '121223',
  '121322',
  '131222',
  '122213',
  '122312',
  '132212',
  '221213',
  '221312',
  '231212',
  '112232',
  '122132',
  '122231',
  '113222',
  '123122',
  '123221',
  '223211',
  '221132',
  '221231',
  '213212',
  '223112',
  '312131',
  '311222',
  '321122',
  '321221',
  '312212',
  '322112',
  '322211',
  '212123',
  '212321',
  '232121',
  '111323',
  '131123',
  '131321',
  '112313',
  '132113',
  '132311',
  '211313',
  '231113',
  '231311',
  '112133',
  '112331',
  '132131',
  '113123',
  '113321',
  '133121',
  '313121',
  '211331',
  '231131',
  '213113',
  '213311',
  '213131',
  '311123',
  '311321',
  '331121',
  '312113',
  '312311',
  '332111',
  '314111',
  '221411',
  '431111',
  '111224',
  '111422',
  '121124',
  '121421',
  '141122',
  '141221',
  '112214',
  '112412',
  '122114',
  '122411',
  '142112',
  '142211',
  '241211',
  '221114',
  '413111',
  '241112',
  '134111',
  '111242',
  '121142',
  '121241',
  '114212',
  '124112',
  '124211',
  '411212',
  '421112',
  '421211',
  '212141',
  '214121',
  '412121',
  '111143',
  '111341',
  '131141',
  '114113',
  '114311',
  '411113',
  '411311',
  '113141',
  '114131',
  '311141',
  '411131',
  '211412',
  '211214',
  '211232',
  '2331112',
]

const START_B = 104
const STOP_CODE = 106

export function sanitizeCode128Value(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^\x20-\x7e]/g, '-')
  return cleaned || 'SIN-CODIGO'
}

export function encodeCode128B(rawValue) {
  const encodedValue = sanitizeCode128Value(rawValue)
  const codes = [START_B]
  let checksum = START_B

  for (let i = 0; i < encodedValue.length; i += 1) {
    const code = encodedValue.charCodeAt(i) - 32
    codes.push(code)
    checksum += code * (i + 1)
  }

  codes.push(checksum % 103)
  codes.push(STOP_CODE)

  const patternString = codes.map((c) => CODE128_PATTERNS[c]).join('')
  const bars = []
  let x = 10 // Quiet zone inicial (10 módulos)

  for (let i = 0; i < patternString.length; i += 1) {
    const width = Number(patternString[i])
    if (i % 2 === 0) {
      bars.push({ x, width })
    }
    x += width
  }

  const totalModules = x + 10 // Quiet zone final (10 módulos)
  return { encodedValue, bars, totalModules }
}

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function generateCode128Svg(rawValue, options = {}) {
  const { height = 64, moduleWidth = 2, showText = true } = options
  const { encodedValue, bars, totalModules } = encodeCode128B(rawValue)
  const widthPx = totalModules * moduleWidth
  const textAreaHeight = showText ? 20 : 0
  const totalHeight = height + textAreaHeight

  const rects = bars
    .map(
      (b) =>
        `<rect x="${b.x * moduleWidth}" y="4" width="${b.width * moduleWidth}" height="${height - 4}" fill="#0f172a" />`,
    )
    .join('')

  const caption = showText
    ? `<text x="${widthPx / 2}" y="${height + 15}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" font-weight="600" fill="#0f172a">${escapeXml(encodedValue)}</text>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${widthPx} ${totalHeight}" width="100%" height="${totalHeight}" role="img" aria-label="Código de barras Code 128: ${escapeXml(encodedValue)}"><rect width="100%" height="100%" fill="#ffffff" />${rects}${caption}</svg>`
}
