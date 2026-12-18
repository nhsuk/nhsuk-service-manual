const filters = require('nhsuk-frontend/lib/nunjucks/filters/index.js')

/**
 * Format data as JSON
 *
 * @this {{ env: Environment }}
 * @param {unknown} data - Data to format
 * @param {number | string} [indent] - Indentation (spaces or string)
 * @returns {string} JSON string marked as safe
 */
function tojson(data, indent) {
  const { env } = this

  const safe = env.getFilter('safe')
  const dump = env.getFilter('dump')

  const output = dump(data === undefined ? '' : data, indent)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll("'", '\\u0027')

  return safe(output)
}

/**
 * Format strings into kebab case but also
 * handles `errorMessage` → `error-message`
 *
 * @param {string} string - String to format
 * @returns {string} Kebab case string
 */
function kebabCase(string) {
  return string
    .replaceAll(/\W+/g, '-')
    .replaceAll(/\B([A-Z])(?=[a-z])/g, '-$1')
    .replaceAll(/\B([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

module.exports = {
  highlight: filters.highlight,
  slugify: filters.slugify,
  unindent: filters.unindent,
  tojson,
  kebabCase
}

/**
 * @import { Environment } from 'nunjucks'
 */
