#!/usr/bin/env node
/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

// Change working directory to project root
process.chdir(require('path').resolve(__dirname, '../../'));

const fs = require('fs');

// Validate NodeJS version
const NODE_VERSION = parseInt(process.versions.node.match(/(\d+)/)[1], 10);
const NODE_VERSION_TARGET = parseInt(
  fs.readFileSync('dependencies.sh', 'utf-8').match(/NODE_VERSION=(\d+)/)[1],
  10,
);
if (NODE_VERSION < NODE_VERSION_TARGET) {
  console.error('Your current Node.js version is out of date.');
  console.error('You have two options:');
  console.error(
    '  a) Go to https://nodejs.org/ and install the latest LTS release of Node.js',
  );
  console.error(
    '  b) Uninstall Node.js (our build system automatically downloads one)',
  );
  process.exit(1);
}

const STANDARD_BUILD = 'Standard Build';
const TGS_BUILD = 'TGS Build';
const ALL_MAPS_BUILD = 'CI All Maps Build';
const TEST_RUN_BUILD = 'CI Integration Tests Build';
const NO_DM_BUILD = 'Except DM Build';

let BUILD_MODE = STANDARD_BUILD;
if (process.env.CBT_BUILD_MODE) {
  switch (process.env.CBT_BUILD_MODE) {
    case 'ALL_MAPS':
      BUILD_MODE = ALL_MAPS_BUILD;
      break;
    case 'TEST_RUN':
      BUILD_MODE = TEST_RUN_BUILD;
      break;
    case 'TGS':
      BUILD_MODE = TGS_BUILD;
      break;
    case 'NO_DM':
      BUILD_MODE = NO_DM_BUILD;
      break;
    default:
      BUILD_MODE = process.env.CBT_BUILD_MODE;
      break;
  }
}

const cliArgs = process.argv.slice(2);
const isCi = cliArgs.includes('--ci');
const cliDefines = cliArgs
  .filter((arg) => /^-D[A-Za-z_][A-Za-z0-9_]*(=.*)?$/.test(arg))
  .map((arg) => arg.slice(2));
const knownTaskNames = new Set(['yarn', 'tgfont', 'tgui', 'lint', 'dm']);
const requestedTasks = cliArgs.filter((arg) => knownTaskNames.has(arg));
const explicitFullBuild = cliArgs.includes('build');

console.log(`Starting CBT in ${BUILD_MODE} mode.`);

const DME_NAME = 'tgstation';

// Main
// --------------------------------------------------------

const { resolveGlob, stat } = require('./cbt/fs');
const { exec } = require('./cbt/process');
const { Task } = require('./cbt/task');
const { regQuery } = require('./cbt/winreg');

const yarn = (args) => {
  const matches = resolveGlob('./tgui/.yarn/releases/yarn-*.cjs');
  if (!matches.length) {
    throw new Error('Unable to find Yarn release under tgui/.yarn/releases/');
  }
  const yarnPath = matches[0].replace(/^\.?\/?tgui\//, './');
  return exec('node', [yarnPath, ...args], {
    cwd: './tgui',
  });
};

const formatDefineLine = (define) => {
  const eqIndex = define.indexOf('=');
  if (eqIndex !== -1) {
    return `#define ${define.slice(0, eqIndex)} ${define.slice(eqIndex + 1)}\n`;
  }
  return `#define ${define}\n`;
};

const uniqueDefines = (defines) => {
  const seen = new Set();
  const result = [];
  for (const define of defines) {
    if (define && !seen.has(define)) {
      seen.add(define);
      result.push(define);
    }
  }
  return result;
};

/** Installs all tgui dependencies */
const taskYarn = new Task('yarn')
  .depends('tgui/.yarn/+(cache|releases|plugins|sdks)/**/*')
  .depends('tgui/**/package.json')
  .depends('tgui/yarn.lock')
  .build(() => yarn(['install', '--immutable']));

if (!isCi) {
  // Phony target (automatically created at the end of the task)
  taskYarn.provides('tgui/.yarn/install-target');
}

/** Builds svg fonts */
const taskTgfont = new Task('tgfont')
  .depends('tgui/.yarn/install-target')
  .depends('tgui/packages/tgfont/icons/**/*.svg')
  .depends('tgui/packages/tgfont/*.cjs')
  .depends('tgui/packages/tgfont/package.json')
  .provides('tgui/packages/tgfont/static/tgfont.css')
  .provides('tgui/packages/tgfont/static/tgfont.eot')
  .provides('tgui/packages/tgfont/static/tgfont.woff2')
  .build(() => yarn(['workspace', 'tgfont', 'tgfont:build']));

/** Typechecks TGUI 5 workspace */
const taskLint = new Task('lint')
  .depends('tgui/.yarn/install-target')
  .depends('tgui/tsconfig.json')
  .depends('tgui/**/package.json')
  .depends('tgui/packages/**/*.+(js|jsx|cjs|ts|tsx)')
  .build(async () => {
    await yarn(['tgui:tsc']);
  });

/** Builds TGUI 5 bundles matching CI (tgui:tsc + tgui:build) */
const taskTgui = new Task('tgui')
  .depends('tgui/.yarn/install-target')
  .depends('tgui/webpack.config.js')
  .depends('tgui/tsconfig.json')
  .depends('tgui/**/package.json')
  .depends('tgui/packages/**/*.+(js|jsx|cjs|ts|tsx|scss)')
  .build(async () => {
    await yarn(['tgui:tsc']);
    await yarn(['tgui:build']);
  });

if (!isCi) {
  taskTgui
    .provides('tgui/public/tgui.bundle.css')
    .provides('tgui/public/tgui.bundle.js')
    .provides('tgui/public/tgui-panel.bundle.css')
    .provides('tgui/public/tgui-panel.bundle.js');
}

/**
 * Prepends the defines to the .dme.
 * Does not clean them up, as this is intended for TGS which
 * clones new copies anyway.
 */
const taskPrependDefines = (...defines) =>
  new Task('prepend-defines').build(async () => {
    const dmeContents = fs
      .readFileSync(`${DME_NAME}.dme`, 'utf-8')
      .replace(/^\uFEFF/, '');
    const textToWrite = uniqueDefines(defines).map(formatDefineLine).join('');
    fs.writeFileSync(`${DME_NAME}.dme`, `${textToWrite}\n${dmeContents}`, {
      encoding: 'utf-8',
    });
  });

const resolveDmPath = async () => {
  // Search in array of paths
  const paths = [
    ...((process.env.DM_EXE && process.env.DM_EXE.split(',')) || []),
    'C:\\Program Files\\BYOND\\bin\\dm.exe',
    'C:\\Program Files (x86)\\BYOND\\bin\\dm.exe',
    ['reg', 'HKLM\\Software\\Dantom\\BYOND', 'installpath'],
    ['reg', 'HKLM\\SOFTWARE\\WOW6432Node\\Dantom\\BYOND', 'installpath'],
  ];
  const isFile = (filePath) => {
    try {
      const fstat = stat(filePath);
      return fstat && fstat.isFile();
    } catch {}
    return false;
  };
  for (let candidate of paths) {
    // Resolve a registry key
    if (Array.isArray(candidate)) {
      const [, ...args] = candidate;
      candidate = await regQuery(...args);
    }
    if (!candidate) {
      continue;
    }
    if (isFile(candidate)) {
      return candidate;
    }
    if (isFile(`${candidate}/dm.exe`)) {
      return `${candidate}/dm.exe`;
    }
    if (isFile(`${candidate}/bin/dm.exe`)) {
      return `${candidate}/bin/dm.exe`;
    }
  }
  return process.platform === 'win32' ? 'dm.exe' : 'DreamMaker';
};

const taskDm = (...injectedDefines) => {
  const defines = uniqueDefines(injectedDefines);
  const task = new Task('dm')
    .depends('_maps/map_files/generic/**')
    .depends('code/**')
    .depends('core/**')
    .depends('goon/**')
    .depends('ModularBungalow/**')
    .depends('ModularTegustation/**')
    .depends('html/**')
    .depends('icons/**')
    .depends('interface/**')
    .depends('tgui/public/tgui.html')
    .depends('tgui/public/*.bundle.*')
    .depends(`${DME_NAME}.dme`)
    .build(async () => {
      const dmPath = await resolveDmPath();
      if (defines.length > 0) {
        const injectedContent = defines.map(formatDefineLine).join('');
        // Use a temporary UTF-8-no-BOM .dme wrapper (never .mdme, which fails
        // skin.dmf on BYOND 516) and always clean up in finally.
        const tmpBase = `${DME_NAME}.cbt`;
        const tmpDme = `${tmpBase}.dme`;
        const tmpDmb = `${tmpBase}.dmb`;
        const tmpRsc = `${tmpBase}.rsc`;
        const dmeContent = fs
          .readFileSync(`${DME_NAME}.dme`, 'utf-8')
          .replace(/^\uFEFF/, '');
        try {
          fs.writeFileSync(tmpDme, injectedContent + dmeContent, {
            encoding: 'utf-8',
          });
          await exec(dmPath, ['-max_errors', '0', tmpDme]);
          fs.renameSync(tmpDmb, `${DME_NAME}.dmb`);
          fs.renameSync(tmpRsc, `${DME_NAME}.rsc`);
        } finally {
          for (const artifact of [tmpDme, tmpDmb, tmpRsc]) {
            try {
              if (fs.existsSync(artifact)) {
                fs.unlinkSync(artifact);
              }
            } catch {}
          }
        }
      } else {
        await exec(dmPath, ['-max_errors', '0', `${DME_NAME}.dme`]);
      }
    });

  if (!isCi && cliDefines.length === 0) {
    task.provides(`${DME_NAME}.dmb`).provides(`${DME_NAME}.rsc`);
  }

  return task;
};

const dmTaskForMode = () => {
  switch (BUILD_MODE) {
    case STANDARD_BUILD:
      return taskDm('CBT', ...cliDefines);
    case TGS_BUILD:
      return taskPrependDefines('TGS', ...cliDefines);
    case ALL_MAPS_BUILD:
      return taskDm('CBT', 'CIBUILDING', 'CITESTING', 'ALL_MAPS', ...cliDefines);
    case TEST_RUN_BUILD:
      return taskDm('CBT', 'CIBUILDING', ...cliDefines);
    case NO_DM_BUILD:
      return null;
    default:
      console.error(`Unknown build mode : ${BUILD_MODE}`);
      return null;
  }
};

const selectTasks = () => {
  if (requestedTasks.length > 0 && !explicitFullBuild) {
    const selected = [];
    const needsYarn =
      requestedTasks.includes('yarn') ||
      requestedTasks.includes('tgfont') ||
      requestedTasks.includes('tgui') ||
      requestedTasks.includes('lint');
    if (needsYarn) {
      selected.push(taskYarn);
    }
    if (requestedTasks.includes('tgfont')) {
      selected.push(taskTgfont);
    }
    if (requestedTasks.includes('lint')) {
      selected.push(taskLint);
    }
    if (requestedTasks.includes('tgui')) {
      selected.push(taskTgui);
    }
    if (requestedTasks.includes('dm')) {
      const dm = dmTaskForMode();
      if (dm) {
        selected.push(dm);
      }
    }
    return selected;
  }

  const tasks = [taskYarn, taskTgfont, taskTgui];
  const dm = dmTaskForMode();
  if (dm) {
    tasks.push(dm);
  }
  return tasks;
};

(async () => {
  const startedAt = Date.now();
  const tasks = selectTasks();
  for (const task of tasks) {
    await task.run();
  }
  const time = `${(Date.now() - startedAt) / 1000}s`;
  console.log(` => Done in ${time}`);
  process.exit(0);
})();
