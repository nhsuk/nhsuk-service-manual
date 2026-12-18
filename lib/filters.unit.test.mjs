import { nunjucks } from 'nhsuk-frontend/lib'

import config from '../app/config.js'
import { kebabCase, tojson } from './filters.js'

describe('Filters', () => {
  const env = nunjucks.configure(config.nunjucksPaths)
  const safe = env.getFilter('safe')

  describe('kebabCase', () => {
    it.each([
      {
        input: 'exampleErrorSummary',
        output: 'example-error-summary'
      },
      {
        input: 'example.errorSummary',
        output: 'example-error-summary'
      },
      {
        input: 'exampleERRORSummary',
        output: 'example-error-summary'
      },
      {
        input: 'not camel case example',
        output: 'not-camel-case-example'
      }
    ])("formats '$input' to '$output'", ({ input, output }) => {
      expect(kebabCase(input)).toEqual(output)
    })
  })

  describe('tojson', () => {
    it('formats a string', () => {
      const input = 'Hello world'
      const output = '"Hello world"'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })

    it('formats a boolean (true)', () => {
      const input = true
      const output = 'true'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })

    it('formats a boolean (false)', () => {
      const input = false
      const output = 'false'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })

    it('formats an array', () => {
      const input = ['apple', 'banana', 'cherry']
      const output = '["apple","banana","cherry"]'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })

    it('formats an object', () => {
      const input = {
        patient: {
          name: 'Karen Francis',
          nhsNumber: '999 123 4567',
          address: {
            postcode: 'LS2 5ZN'
          },
          allergies: ['Penicillin']
        }
      }

      const output =
        '{"patient":{"name":"Karen Francis","nhsNumber":"999 123 4567","address":{"postcode":"LS2 5ZN"},"allergies":["Penicillin"]}}'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })

    it('formats null', () => {
      const input = null
      const output = 'null'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })

    it('formats undefined as empty string', () => {
      const input = undefined
      const output = '""'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
    })

    it('escapes HTML characters and single quotes', () => {
      const input = `</script><script>alert('XSS & more')</script>`
      const output =
        '"\\u003c/script\\u003e\\u003cscript\\u003ealert(\\u0027XSS \\u0026 more\\u0027)\\u003c/script\\u003e"'

      expect(tojson.call({ env }, input)).toEqual(safe(output))
      expect(JSON.parse(output)).toEqual(input)
    })
  })
})
