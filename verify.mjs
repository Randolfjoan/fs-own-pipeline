// Reproducible verification of the part 3 delivery, without depending on
// GitHub Actions.
//
//   node verify.mjs
//
// 1. npm test          (with a real MongoDB in a container)
// 2. npm run lint      (3.22: ESLint with no warnings)
// 3. npm run build     (production build of the frontend)
// 4. docker build      (multi-stage image)
// 5. docker compose up (with MongoDB)
// 6. HTTP probes       (/info, /api/persons and the served frontend)
//
// It exits with code 0 only if everything passes.
import { spawnSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const PORT = Number(process.env.VERIFY_PORT || 3012)
const IMAGE = 'fullstack-open-part3:1.0.0'
const PROJECT = 'fso-part3-verify'

const green = (s) => `\u001b[32m${s}\u001b[0m`
const red = (s) => `\u001b[31m${s}\u001b[0m`
const bold = (s) => `\u001b[1m${s}\u001b[0m`

function run(label, command, args, opts = {}) {
  process.stdout.write(`${bold('>')} ${label}\n`)
  const r = spawnSync(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    ...opts,
  })
  if (r.status !== 0) {
    console.error(red(`FAILED: ${label} (exit ${r.status})`))
    process.exit(1)
  }
  console.log(green(`OK: ${label}`))
}

async function waitForHttp(url, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url)
      if (res.ok) return res
    } catch {
      // the container is not listening yet
    }
    await sleep(1000)
  }
  return null
}

async function probe(label, url) {
  const res = await waitForHttp(url)
  if (!res) {
    console.error(red(`FAILED: ${label} -> ${url} does not answer 200`))
    process.exit(1)
  }
  console.log(green(`OK: ${label} -> ${url} (${res.status})`))
}

function cleanup() {
  spawnSync('docker', ['compose', '-p', PROJECT, 'down', '-v'], { stdio: 'ignore' })
}

async function main() {
  // 1. tests (levantan su propio MongoDB)
  run('tests (with real MongoDB)', 'npm', ['test'])

  // 2. lint (3.22)
  run('lint', 'npm', ['run', 'lint'])

  // 3. frontend build
  run('build', 'npm', ['run', 'build'])

  // 4. image
  run('docker build', 'docker', ['build', '-t', IMAGE, '.'])

  // 5. compose with MongoDB
  cleanup()
  run('docker compose up', 'docker', [
    'compose', '-p', PROJECT, 'up', '-d', '--build',
  ])

  try {
    await probe('info', `http://127.0.0.1:${PORT}/info`)
    await probe('api persons', `http://127.0.0.1:${PORT}/api/persons`)
    await probe('frontend', `http://127.0.0.1:${PORT}/`)
  } finally {
    cleanup()
  }

  console.log(
    green(
      bold('\nVERIFICATION COMPLETE: tests + lint + build + image + compose + HTTP probes')
    )
  )
}

main().catch((err) => {
  console.error(red(`FAILED: ${err.message}`))
  cleanup()
  process.exit(1)
})
