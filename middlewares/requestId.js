const crypto = require('crypto');

const REQUEST_ID_RE = /^[A-Za-z0-9._:-]{1,128}$/;

module.exports = (req, res, next) => {
  const incoming = String(req.get('X-Request-Id') || '');
  const requestId = REQUEST_ID_RE.test(incoming) ? incoming : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
};
