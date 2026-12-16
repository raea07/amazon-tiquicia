// The date forms of the product, read from the module the apps use
// (packages/core/src/dates.ts, design system §10.4), so a journey that checks
// a date asks this file for the form instead of writing it (rule 20.5).
//
// dates.ts imports "./promise" without an extension, as the apps' bundlers
// expect; plain node needs the ".ts". The hook below adds it for files inside
// packages/core/src only, and only when the bare name does not resolve.

const path = require("node:path");
const { registerHooks } = require("node:module");

const CORE_SRC = path.join(__dirname, "../../../packages/core/src");
const CORE_URL = `file://${CORE_SRC}/`;

let hooked = false;
function hook() {
  if (hooked) return;
  hooked = true;
  registerHooks({
    resolve(specifier, context, next) {
      try {
        return next(specifier, context);
      } catch (error) {
        if (specifier.startsWith(".") && context.parentURL?.startsWith(CORE_URL)) {
          return next(`${specifier}.ts`, context);
        }
        throw error;
      }
    },
  });
}

/**
 * A module of packages/core/src by its file name ("dates", "complaints"),
 * loaded once, with the hook above for its imports.
 */
function coreModule(name) {
  hook();
  return require(path.join(CORE_SRC, `${name}.ts`));
}

/** core's dates module, loaded once. */
const core = () => coreModule("dates");

/**
 * core `formatDay(value, options)`: «lunes 23 de noviembre de 2026». Spanish
 * unless `options.locale` names another language.
 */
const formatDay = (value, options) => core().formatDay(value, { locale: "es", ...options });

module.exports = { formatDay, coreModule };
