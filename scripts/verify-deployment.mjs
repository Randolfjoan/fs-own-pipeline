// Proof that the DEPLOYED backend really works (3.21).
//
// This is the counterpart of `verify-production.mjs`: that one proves the image
// works on this machine, this one proves the public deployment answers. It
// runs the same battery, plus a write/read/delete cycle, so that the database
// is exercised the way a user exercises it.
//
//   node scripts/verify-deployment.mjs https://the-deployment
//
// It exits 0 only if every probe passes.
import { setTimeout as sleep } from 'node:timers/promises'

const base = (process.argv[2] || process.env.DEPLOYMENT_URL || '').replace(/\/+$/, '')
if (!base) {
  console.error('usage: node scripts/verify-deployment.mjs <deployment-url>')
  process.exit(2)
}

const green = (s) => `\u001b[32m${s}\u001b[0m`
const red = (s) => `\u001b[31m${s}\u001b[0m`
const bold = (s) => `\u001b[1m${s}\u001b[0m`

const results = []

async function request(path, init = {}) {
  // A path may be absolute (the URL of an asset) or relative to the base.
  const url = /^https?:\/\//.test(path) ? path : `${base}${path}`
  const res = await fetch(url, {
    ...init,
    headers: { 'User-Agent': 'ATLAS-deployment-verifier/1.0', ...(init.headers || {}) },
  })
  const text = await res.text()
  return { status: res.status, text, contentType: res.headers.get('content-type') || '' }
}

// A cold start takes a while: the deployment is scaled to zero, so the first
// request pays for the boot of the instance. The probe waits for it instead of
// failing on the first answer.
async function probe(label, path, check, attempts = 12) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const { status, text, contentType } = await request(path)
      if (check(status, text, contentType)) {
        console.log(green(`OK: ${label} -> ${path} (${status})`))
        results.push({ label, ok: true, status })
        return text
      }
      console.log(`   ${label} -> ${path} answered ${status}, waiting for the deployment (${attempt}/${attempts})`)
    } catch (err) {
      console.log(`   ${label} -> ${path} not reachable yet (${err.message}), attempt ${attempt}/${attempts}`)
    }
    await sleep(5000)
  }
  console.error(red(`FAILED: ${label} -> ${path}`))
  results.push({ label, ok: false, status: null })
  return null
}

async function main() {
  console.log(bold(`\nVerifying the deployment at ${base}\n`))

  // "/health" and not "/healthz": a managed platform answers "/healthz"
  // itself, before the request reaches the application, so the probe of the
  // deployment has to use the path that arrives.
  await probe('health check', '/health', (s, t) => s === 200 && t.includes('ok'))

  // /info counts the entries of the phonebook, so it only answers if the
  // database is really reachable.
  await probe('info (with the database)', '/info', (s, t) => s === 200 && t.includes('entries in the phonebook'))

  await probe('api persons', '/api/persons', (s, t) => s === 200)

  // The exercise asks for the "full stack" version: the deployed backend
  // serves the production build of the frontend too.
  const html = await probe('frontend', '/', (s, t) => s === 200 && t.includes('<div id="root">'))

  if (html) {
    const asset = html.match(/src="([^"]*assets\/[^"]+\.js)"/)
    if (!asset) {
      console.error(red('FAILED: the served HTML does not reference the built bundle'))
      results.push({ label: 'bundle reference', ok: false, status: null })
    } else {
      // The build uses base './', so the reference is relative: it is resolved
      // against the deployment URL, exactly as the browser would.
      const assetUrl = new URL(asset[1], `${base}/`).toString()
      await probe('frontend bundle', assetUrl, (s) => s === 200)
    }
  }

  // The write cycle: the database is not only reachable, it accepts and
  // returns what the application stores. The field is "number", the one the
  // model of the phonebook defines (3.1 to 3.8 and 3.13 to 3.20).
  const payload = { name: 'Verifier Probe', number: '09-1234556' }
  let createdId = null
  let createdStatus = null
  for (let attempt = 1; attempt <= 3 && !createdId; attempt += 1) {
    const res = await request('/api/persons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    createdStatus = res.status
    if (res.status === 200 || res.status === 201) {
      try {
        createdId = JSON.parse(res.text).id || null
      } catch {
        createdId = null
      }
    } else {
      console.log(`   the creation answered ${res.status}, retrying (${attempt}/3)`)
      await sleep(4000)
    }
  }
  if (createdId) {
    console.log(green(`OK: created a person -> ${createdId}`))
    results.push({ label: 'create a person', ok: true, status: createdStatus })

    await probe('read the persons back', '/api/persons', (s, t) => s === 200 && t.includes('Verifier Probe'))

    await request(`/api/persons/${createdId}`, { method: 'DELETE' })
    const after = await request('/api/persons')
    const cleaned = !after.text.includes('Verifier Probe')
    console.log(
      cleaned
        ? green('OK: the entry was deleted and the database is clean')
        : red('FAILED: the entry was not deleted')
    )
    results.push({ label: 'delete the entry', ok: cleaned, status: cleaned ? 200 : null })
  } else {
    console.error(red(`FAILED: could not create a person (last status ${createdStatus})`))
    results.push({ label: 'create a person', ok: false, status: createdStatus })
  }

  console.log(bold('\n=== SUMMARY ==='))
  for (const r of results) {
    console.log(`  ${r.ok ? green('PASS') : red('FAIL')}  ${r.label}${r.status ? ` (${r.status})` : ''}`)
  }
  const allOk = results.every((r) => r.ok)
  console.log(allOk ? green('\nDEPLOYMENT VERIFIED') : red('\nDEPLOYMENT NOT VERIFIED'))
  process.exit(allOk ? 0 : 1)
}

main().catch((err) => {
  console.error(red(`FAILED: ${err.message}`))
  process.exit(1)
})
