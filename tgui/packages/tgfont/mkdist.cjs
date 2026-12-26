/**
 * @file
 * @copyright 2021 AnturK https://github.com/AnturK
 * @license MIT
 */

// Change working directory to project root
process.chdir(__dirname);

// Silently make a static folder
try {
  require('fs').mkdirSync('static', { recursive: true });
} catch (err) {}
