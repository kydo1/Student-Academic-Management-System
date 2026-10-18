const path = require('path');

const optionalRequire = (modulePath) => {
  try {
    return require(modulePath);
  } catch (error) {
    const missingSelf = error.code === 'MODULE_NOT_FOUND' && error.message.includes(path.basename(modulePath));
    if (missingSelf) return null;
    throw error;
  }
};

module.exports = optionalRequire;
