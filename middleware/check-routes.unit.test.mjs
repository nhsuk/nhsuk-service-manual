import http from 'node:http'

import express from 'express'
import request from 'supertest'

import checkRoutes from './check-routes.js'

describe('checkRoutes', () => {
  let /** @type {Server} */ server
  let /** @type {Express} */ app

  beforeEach(() => {
    app = express()

    // Add the checkRoutes middleware
    app.use(checkRoutes)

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
    '/',
    '/design-system/components/character-count',
    '/design-system/components/character-count/',
    '/design-example/components/character-count/default',
    '/standards-and-technology/technology/NHS-login',
    '/assets/BSL-icon-01.svg',
    '/with%20spaces'
  ])('should call next() for %s', async (path) => {
    const response = await request(server).get(path)

    expect(response.status).toBe(200)
    expect(response.text).toBe('route-skipped')
  })

  it.each([
    '/design-system/../index',
    '/design-system/./components',
    '/design-system//components',
    '/assets/%2e%2e/%2e%2e/package.json',
    '/assets/%2E%2E/%2E%2E/package.json',
    '/assets/..%2f..%2fpackage.json',
    '/assets/..%5c..%5cpackage.json',
    '/design-example/components/..%2Fcomponents%2Fcharacter-count/default',
    '/design-example/..%2F..%2F..%2F..%2F/other-repo/docs',
    '/index.njk%00.html',
    '/%E0%A4%A'
  ])('should show page not found for %s', async (path) => {
    const response = await request(server).get(path)
    expect(response.status).toBe(404)
    expect(response.text).toBe('page-not-found')
  })
})

/**
 * @import { Server } from 'node:http'
 * @import { Express, Response } from 'express'
 */
