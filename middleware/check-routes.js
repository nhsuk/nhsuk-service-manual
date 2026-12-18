const { posix } = require('node:path')

const renderPageNotFound = require('./render-page-not-found')

/**
 * Show page not found for unsafe paths
 *
 * @param {Request} req
 * @param {Response} res
 * @param {NextFunction} next
 */
module.exports = (req, res, next) => {
  let path

  try {
    path = decodeURIComponent(req.path)
  } catch {
    return renderPageNotFound(req, res)
  }

  if (
    // Handle paths with encoded null byte
    // e.g. `index.njk` via `index.njk%00.html`
    path.includes('\0') ||
    // Handle `/assets/..\..\`
    path.includes('\\') ||
    // Handle `/assets/../../` or `/assets/..%2F..%2F`
    posix.normalize(path) !== path
  ) {
    return renderPageNotFound(req, res)
  }

  next()
}

/**
 * @import { Request, Response, NextFunction } from 'express'
 */
