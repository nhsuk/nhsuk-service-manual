/**
 * Render page not found
 *
 * @param {Request} req
 * @param {Response} res
 */
module.exports = (req, res) => {
  res.status(404)
  res.locals.basePath = '/page-not-found'
  res.render('page-not-found')
}

/**
 * @import { Request, Response } from 'express'
 */
