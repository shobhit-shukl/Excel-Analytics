const jwt = require('jsonwebtoken');

/**
 * Sign a JWT for a user id.
 * @param {string} id - Mongo user id
 * @param {boolean} remember - long-lived token when "remember me" is checked
 */
function generateToken(id, remember = false) {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: remember ? '30d' : process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = generateToken;
