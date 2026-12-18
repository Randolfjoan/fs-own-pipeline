// Proof that the production image of the backend works (3.21).
//
// It starts the image with a MongoDB, waits until it is healthy and probes
// the endpoints of the deployment. Nothing of this is mocked: it is the image
// that goes to production, running with NODE_ENV=production.
import { spawnSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const IMAGE = 'fullstack-open-part3-backend:1.0.0'
const CONTAINER = 'fso-part3-production-check'
const DB_CONTAINER = 'fso-part3-production-db'
const PORT = Number(process.env.PRODUCTION_PORT || 3015)
const DB_PORT = '27021'

const green = (s) => `\u001b[32m${s}\u001b[0m`
const red = (s) => `\u001b[31m${s}\u001b[0m`
const bold = (s) => `\u001b[1m${s}\u001b[0m`

function run(label, command, args) {
  process.stdout.write(`${bold('>')} ${label}\n`)
  const r = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' })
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
    // Thrown instead of process.exit, so the containers are always cleaned up.
    throw new Error(`${label} -> ${url} does not answer 200`)
  }
  console.log(green(`OK: ${label} -> ${url} (${res.status})`))
  return res
}

// 3.21 asks for the "full stack" version: the deployed backend serves the
// production build of the frontend too. A probe of the API alone would pass
// even if the image carried no frontend at all, so this one checks that the
// root really answers with the built application.
async function probeFrontend(url) {
  const res = await waitForHttp(url)
  if (!res) {
    throw new Error(`frontend -> ${url} does not answer 200`)
  }
  const body = await res.text()
  if (!/<div id="root">/.test(body)) {
    throw new Error(`frontend -> ${url} did not answer the built application`)
  }
  const asset = body.match(/src="([^"]*assets\/[^"]+\.js)"/)
  if (!asset) {
    throw new Error(`frontend -> ${url} did not reference the built bundle`)
  }
  // The build uses base './', so the reference can be relative: it is resolved
  // against the URL that answered, exactly as the browser would.
  const assetUrl = new URL(asset[1], url).toString()
  const assetRes = await waitForHttp(assetUrl)
  if (!assetRes) {
    throw new Error(`frontend asset -> ${assetUrl} does not answer 200`)
  }
  console.log(green(`OK: frontend -> ${url} (${res.status}) and bundle ${assetUrl}`))
}

function cleanup() {
  spawnSync('docker', ['rm', '-f', CONTAINER, DB_CONTAINER], { stdio: 'ignore' })
}

async function main() {
  cleanup()

  run('build the production image', 'docker', ['build', '-f', 'Dockerfile.backend', '-t', IMAGE, '.'])
  run('start MongoDB', 'docker', [
    'run', '-d', '--name', DB_CONTAINER, '-p', `${DB_PORT}:27017`, 'mongo:7',
  ])

  // The database needs a moment before it accepts connections.
  await sleep(8000)

  run('start the backend in production mode', 'docker', [
    'run', '-d', '--name', CONTAINER, '-p', `${PORT}:3001`,
    '-e', 'NODE_ENV=production',
    '-e', 'PORT=3001',
    '-e', `MONGODB_URI=mongodb://host.docker.internal:${DB_PORT}/fso-part3-prod`,
    '-e', 'SECRET=a-production-secret-for-the-check',
    '-e', 'TOKEN_TIME=1h',
    IMAGE,
  ])

  try {
    await probe('healthz', `http://127.0.0.1:${PORT}/healthz`)
    await probe('info', `http://127.0.0.1:${PORT}/info`)
    await probe('api persons', `http://127.0.0.1:${PORT}/api/persons`)
    await probeFrontend(`http://127.0.0.1:${PORT}/`)
  } finally {
    cleanup()
  }

  console.log(
    green(
      bold('\nPRODUCTION IMAGE VERIFIED: the backend image answers in production mode')
    )
  )
}

main().catch((err) => {
  console.error(red(`FAILED: ${err.message}`))
  cleanup()
  process.exit(1)
})
