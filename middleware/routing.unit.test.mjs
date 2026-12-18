import http from 'node:http'

import express from 'express'
import request from 'supertest'

import { matchRoutes } from './routing.js'

describe('matchRoutes', () => {
  let /** @type {Server} */ server
  let /** @type {Express} */ app

  beforeEach(() => {
    app = express()

    // Add the matchRoutes middleware
    app.use(matchRoutes)

    // Add a simple view engine
    jest.spyOn(app.response, 'render').mockImplementation(
      /**
       * @this {Response}
       */
      function (view) {
        this.send(view)
      }
    )

    // Add a simple catch all route
    app.use((req, res) => {
      res.render('route-skipped')
    })

    server = http.createServer(app)
  })

  it.each([
    ['/', 'views/index'],
    [
      '/design-system/components/character-count',
      'views/design-system/components/character-count'
    ],
    [
      '/design-system/components/character-count/',
      'views/design-system/components/character-count'
    ],
    [
      '/design-system/styles/use-frutiger-font/terms-of-licence',
      'views/design-system/styles/use-frutiger-font/terms-of-licence'
    ],
    [
      '/design-example/components/character-count/default',
      'views/design-example/components/character-count/default'
    ],
    [
      '/design-example/components/character-count',
      'views/design-example/components/character-count'
    ],
    [
      '/standards-and-technology/technology/nhs-login',
      'views/standards-and-technology/technology/nhs-login'
    ]
  ])('should render page %s', async (path, template) => {
    const response = await request(server).get(path)

    expect(response.status).toBe(200)
    expect(response.text).toBe(template)
  })

  it.each([
    // No Nunjucks paths
    '/includes/header',
    '/layouts/layout',
    '/macros/design-example/macro',
    '/index.njk',

    // No index paths
    '/design-example/components/character-count/default/index',
    '/design-example/components/character-count/index',
    '/index/',
    '/index'
  ])('should call next() for %s', async (path) => {
    const response = await request(server).get(path)

    expect(response.status).toBe(200)
    expect(response.text).toBe('route-skipped')
  })
})

/**
 * @import { Server } from 'node:http'
 * @import { Express, Response } from 'express'
 */
