// utils/logger.js
// Lightweight, focused logger for dev/portfolio projects.
// Toggle verbose logs with DEBUG=true in your .env

const util = require('util');

const isDebug = process.env.DEBUG === 'true' || process.env.DEBUG === '1';

function time() {
  return new Date().toISOString();
}

function formatData(data) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  try {
    return util.inspect(data, { depth: 4, colors: false });
  } catch (e) {
    return JSON.stringify(data);
  }
}

function log(prefix, message, data = null) {
  if (!isDebug) return;
  console.log(`[${time()}] [${prefix}] ${message}`);
  if (data) console.log(formatData(data));
}

function info(prefix, message, data = null) {
  console.info(`[${time()}] [${prefix}] ${message}`);
  if (isDebug && data) console.info(formatData(data));
}

function warn(prefix, message, data = null) {
  console.warn(`[${time()}] [${prefix}] ${message}`);
  if (isDebug && data) console.warn(formatData(data));
}

function error(prefix, message, err = null) {
  console.error(`[${time()}] [${prefix}] ERROR: ${message}`);
  if (err) {
    if (err.stack) console.error(err.stack);
    else console.error(formatData(err));
  }
}

module.exports = {
  log,
  info,
  warn,
  error,
};
