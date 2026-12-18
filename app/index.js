// Core dependencies
const { join, parse } = require('node:path')

// External dependencies
const browserSync = require('browser-sync')
const compression = require('compression')
const express = require('express')
const helmet = require('helmet')
const { nunjucks } = require('nhsuk-frontend/lib')
const nhsukFrontendPkg = require('nhsuk-frontend/package.json')

// Local dependencies
const config = require('./config')
const locals = require('./locals')
const fileHelper = require('../lib/file-helper')
const filters = require('../lib/filters')
const macroOptions = require('../lib/macro-options')
const PageIndex = require('../lib/page-index')
const authentication = require('../middleware/authentication')
const checkRoutes = require('../middleware/check-routes')
const renderPageNotFound = require('../middleware/render-page-not-found')
const routing = require('../middleware/routing')

const { NODE_ENV } = process.env

const pageIndex = new PageIndex(config)

// Initialise applications
const app = express()

// Use case sensitive routes for consistency with `req.path`
app.set('case sensitive routing', true)

// Authentication middleware
app.use(authentication)

// Use local variables
app.use(locals(config))

// Use gzip compression to decrease the size of
// the response body and increase the speed of web app
app.use(compression())

// Use helmet to help secure the application
// by setting http headers
app.use(
  // @ts-expect-error - This expression is not callable
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: {
      policy: 'cross-origin'
    }
  })
)

// Check for unsafe paths before any routing
app.use(checkRoutes)

app.get('/assets/NHS_design_principles.pdf', (req, res) => {
  res.redirect('/assets/nhs-design-principles.pdf')
})

/**
 * Send different cache-control headers depending on the file path
 *
 * Asset filenames with fingerprint hashes (stylesheets, javascripts) are
 * given an 'infinite' max-age since the content never changes.
 *
 * Historically, an 'infinite' max-age is the 32-bit maximum 2,147,483,648.
 * https://datatracker.ietf.org/doc/html/rfc9111#section-1.2.2
 */

app.use(
  '/assets',
  express.static(join(config.publicPath, 'assets'), {
    setHeaders(res) {
      res.set('Cache-Control', 'public,max-age=0,must-revalidate')
    }
  }),
  renderPageNotFound
)

/**
 * Middleware to serve javascripts
 * (Redirects to latest hashed file on 404)
 */
app.use('/javascripts', [
  express.static(join(config.publicPath, 'javascripts'), {
    setHeaders(res) {
      res.set('Cache-Control', 'public,max-age=2147483648,immutable')
    }
  }),
  (req, res, next) => {
    const { name } = parse(req.path)
    const [basename] = name.split('.')

    let redirectTo

    // Redirect to latest javascript
    if (['main', 'preview', 'nhsuk-frontend'].includes(basename)) {
      for (const assetPath of [
        `javascripts/${basename}.min.js`,
        `javascripts/${basename}.js`
      ]) {
        if (fileHelper.hasAssetPath(assetPath)) {
          redirectTo = fileHelper.getAssetPath(assetPath)
          break
        }
      }
    }

    // Redirect or 404 page
    return redirectTo ? res.redirect(redirectTo) : next()
  },
  renderPageNotFound
])

/**
 * Middleware to serve javascripts
 * (Redirects to latest hashed file on 404)
 */
app.use('/stylesheets', [
  express.static(join(config.publicPath, 'stylesheets'), {
    setHeaders(res) {
      res.set('Cache-Control', 'public,max-age=2147483648,immutable')
    }
  }),
  (req, res, next) => {
    const { name } = parse(req.path)
    const [basename] = name.split('.')

    let redirectTo

    // Redirect to latest stylesheet
    if (['main', 'preview', 'nhsuk-frontend'].includes(basename)) {
      for (const assetPath of [
        `stylesheets/${basename}.min.css`,
        `stylesheets/${basename}.scss`
      ]) {
        if (fileHelper.hasAssetPath(assetPath)) {
          redirectTo = fileHelper.getAssetPath(assetPath)
          break
        }
      }
    }

    // Redirect or 404 page
    return redirectTo ? res.redirect(redirectTo) : next()
  },
  renderPageNotFound
])

// View engine (nunjucks)
app.set('view engine', 'njk')

// Nunjucks configuration
const env = nunjucks.configure(config.nunjucksPaths, {
  express: app,
  lstripBlocks: true, // Remove leading spaces from a block/tag
  trimBlocks: true, // Remove trailing newlines from a block/tag
  watch: true
})

/*
 * Add some global nunjucks helpers
 */
env.addGlobal('getHTMLCode', fileHelper.getHTMLCode)
env.addGlobal('getNunjucksCode', fileHelper.getNunjucksCode)
env.addGlobal('getAssetPath', fileHelper.getAssetPath)
env.addGlobal('getFrontendVersion', macroOptions.getFrontendVersion)
env.addGlobal('getMacroOptions', macroOptions.getMacroOptions)
env.addGlobal('getMacroPageName', macroOptions.getMacroPageName)
env.addGlobal('nhsukFrontendVersion', nhsukFrontendPkg.version)
env.addFilter('highlight', filters.highlight)
env.addFilter('kebabCase', filters.kebabCase)
env.addFilter('slugify', filters.slugify)
env.addFilter('tojson', filters.tojson)
env.addFilter('unindent', filters.unindent)

/**
 * Render standalone design examples
 */
app.get('/design-example/:group/:item/:type', (req, res) => {
  const { params, query } = req
  const { group, item, type } = params

  // Continue to 404 page
  if (!fileHelper.hasNunjucksPath({ group, item, type })) {
    return renderPageNotFound(req, res)
  }

  // Get the given example as HTML.
  const exampleHtml = fileHelper.getHTMLCode.call(
    { env },
    {
      group,
      item,
      type
    }
  )

  const { data } = fileHelper.getFrontmatter({
    group,
    item,
    type
  })

  // Wrap the example HTML in a basic html base template.
  const { previewLayout = 'design-example-wrapper' } = data

  const javascript = query.javascript
    ? query.javascript === 'on'
    : data.javascript !== false

  res.render(`layouts/${previewLayout}`, {
    ...data,
    exampleHtml,
    item,
    javascript
  })
})

/**
 * Skip standalone design examples routed via `/design-system`
 *
 * - ✅ /design-example/components/character-count/default
 * - ❌ /design-system/components/character-count/default
 */
app.get('/design-system/:group/:item/:type', (req, res, next) => {
  const { group, item, type } = req.params

  // Continue to 404 page
  if (fileHelper.hasNunjucksPath({ group, item, type })) {
    return renderPageNotFound(req, res)
  }

  next()
})

app.get('/search', (req, res) => {
  let query
  let currentPage = 1

  if (typeof req.query.q === 'string') {
    query = req.query.q
  }

  if (typeof req.query.page === 'string') {
    currentPage = parseInt(req.query.page, 10)
  }

  const resultsPerPage = 10
  const results = pageIndex.search(query)
  const maxPage = Math.ceil(results.length / resultsPerPage)

  if (!Number.isInteger(currentPage)) {
    currentPage = 1
  } else if (currentPage > maxPage || currentPage < 1) {
    currentPage = 1
  }

  const startingIndex = resultsPerPage * (currentPage - 1)
  const endingIndex = startingIndex + resultsPerPage

  res.render('layouts/search', {
    currentPage,
    maxPage,
    query,
    results: results.slice(startingIndex, endingIndex),
    resultsStart: startingIndex + 1,
    resultsEnd: Math.min(endingIndex, results.length),
    resultsTotal: results.length
  })
})

app.get('/suggestions', (req, res) => {
  const results =
    typeof req.query.search === 'string'
      ? pageIndex.search(req.query.search)
      : []

  const slicedResults = results.slice(0, 10)

  res.set({ 'Content-Type': 'application/json' })
  res.status(200).send(JSON.stringify(slicedResults))
})

app.get('/slack', (req, res) => {
  res.redirect(
    'https://join.slack.com/t/nhs-service-manual/shared_invite/enQtNTIyOTEyNjU3NDkyLTk4NDQ3YzkwYzk1Njk5YjAxYTI5YTVkZmUxMGQ0ZjA3NjMyM2ZkNjBlMWMxODVjZjYzNzg1ZmU4MWY1NmE2YzE'
  )
})

// Add the code redirects for community-and-contribution pages

app.get('/community/contribution-survey', (req, res) => {
  res.redirect(
    'https://nhsdigital.eu.qualtrics.com/jfe/form/SV_5szVfoxZIW7Kr1b'
  )
})

app.get('/community/backlog-of-components-and-patterns', (req, res) => {
  res.redirect('/community-and-contribution/backlog-of-components-and-patterns')
})

app.get('/community/contribution-criteria', (req, res) => {
  res.redirect('/community-and-contribution/contribution-criteria')
})

app.get('/community/develop-component-pattern', (req, res) => {
  res.redirect('/community-and-contribution/develop-component-pattern')
})

app.get('/community', (req, res) => {
  res.redirect('/community-and-contribution')
})

app.get('/community/propose-component-pattern', (req, res) => {
  res.redirect('/community-and-contribution/propose-component-pattern')
})

app.get(
  '/community-and-contribution/feedback-or-share-insights',
  (req, res) => {
    res.redirect('/community-and-contribution/feed-back-or-share-insights')
  }
)

// Redirects for new service standards URLs

app.get('/service-standard', (req, res) => {
  res.redirect(301, '/standards-and-technology/service-standard')
})

app.get('/service-standard/about', (req, res) => {
  res.redirect(301, '/standards-and-technology/about-the-service-standard')
})

app.get('/service-standard/:page', (req, res) => {
  res.redirect(
    301,
    `/standards-and-technology/service-standard-points/${req.params.page}`
  )
})

// Redirects for lowercase technology URLs

app.get('/standards-and-technology/technology/NHS-login', (req, res) => {
  res.redirect(301, '/standards-and-technology/technology/nhs-login')
})

app.get(
  '/standards-and-technology/technology/personal-demographics-service-PDS',
  (req, res) => {
    res.redirect(
      301,
      '/standards-and-technology/technology/personal-demographics-service-pds'
    )
  }
)

// Redirects for index URLs

app.get('/design-system/index', (req, res) => {
  res.redirect(301, '/design-system')
})

app.get('/design-system/styles/use-frutiger-font/index', (req, res) => {
  res.redirect(301, '/design-system/styles/use-frutiger-font')
})

app.get('/content/how-to-write-good-questions-for-forms/index', (req, res) => {
  res.redirect(301, '/content/how-to-write-good-questions-for-forms')
})

// Redirects for accessibility URLs

app.get(
  '/accessibility/new-accessibility-requirements-wcag-2-2',
  (req, res) => {
    res.redirect('/accessibility/new-criteria-in-wcag-2-2')
  }
)

// Redirects for design system examples

app.get('/design-example/components/checkboxes/hint', (req, res) => {
  res.redirect('/design-example/components/checkboxes/hint-text')
})

// Redirects for design system components

app.get('/design-system/components/care-cards', (req, res) => {
  res.redirect(
    '/design-system/patterns/help-users-decide-when-and-where-to-get-care'
  )
})

// Redirects for design system patterns

app.get(
  '/design-system/patterns/ask-users-for-their-nhs-number',
  (req, res) => {
    res.redirect('/design-system/patterns/ask-for-nhs-numbers')
  }
)

app.get(
  '/design-system/patterns/reassure-users-that-a-page-is-up-to-date',
  (req, res) => {
    res.redirect('/design-system/patterns/know-that-a-page-is-up-to-date')
  }
)

app.get(
  '/content/health-literacy/use-a-readability-tool-to-prioritise-content',
  (req, res) => {
    res.redirect(302, '/page-not-found')
  }
)

app.get('/content/numbers-measurement-dates-time', (req, res) => {
  res.redirect('/content/numbers-measurements-dates-time')
})

// PDF page redirect
// https://github.com/nhsuk/nhsuk-service-manual/pull/965
app.get('/content/pdfs', (req, res) => {
  res.redirect('/content/pdfs-and-other-non-html-documents')
})

// REDIRECT STOPS HERE

// Render sitemap.xml in XML format
app.get('/sitemap.xml', (_, res) => {
  res.set({ 'Content-Type': 'application/xml' })
  res.render('sitemap.xml')
})

// Render robots.txt in text format
app.get('/robots.txt', (_, res) => {
  res.set('text/plain')
  res.render('robots.txt')
})

// Automatically route pages
app.use(routing.matchRoutes)

// Render 404 page
app.use(renderPageNotFound)

// Run application on configured port
if (NODE_ENV !== 'production') {
  app.listen(config.port + 1, () => {
    browserSync({
      files: [
        join(config.sourcePath, 'views/**'),
        join(config.publicPath, '**')
      ],
      notify: true,
      open: false,
      port: config.port,
      proxy: `localhost:${config.port + 1}`,
      ui: false
    })
  })
} else {
  app.listen(config.port)
}

setTimeout(() => {
  pageIndex.init()
}, 2000)

module.exports = app
