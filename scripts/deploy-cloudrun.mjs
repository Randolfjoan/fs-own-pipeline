// Deploys the backend of this part to Google Cloud Run (3.21).
//
//   node scripts/deploy-cloudrun.mjs --project <id> --env-file <path> [--dry-run]
//
// The env file holds MONGODB_URI and SECRET. It is read from disk and its
// values never reach the output: the manifest is always shown redacted.
//
// With --dry-run nothing is sent anywhere: the manifest is printed so the
// deployment can be reviewed before it happens.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const args = process.argv.slice(2)
const opt = (name) => {
  const i = args.indexOf(`--${name}`)
  return i === -1 ? undefined : args[i + 1]
}
const dryRun = args.includes('--dry-run')

const project = opt('project') || process.env.GCP_PROJECT
const region = opt('region') || 'us-central1'
const envFile = opt('env-file')
const service = opt('service') || 'fso-part3'
const image = opt('image') || `us-central1-docker.pkg.dev/${project}/fso/fso-part3-backend:1.0.1`

if (!project || !envFile) {
  console.error(
    'usage: node scripts/deploy-cloudrun.mjs --project <id> --env-file <path> [--region <region>] [--image <image>] [--service <name>] [--dry-run]'
  )
  process.exit(2)
}

// KEY=VALUE lines. The values stay inside this process.
const env = {}
for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}
const uri = env.MONGODB_URI
const secret = env.SECRET
if (!uri || !secret) {
  console.error('the env file must define MONGODB_URI and SECRET')
  process.exit(2)
}

// A database inside the deployment (the MongoDB sidecar of the same revision)
// only exists when the URI points at it. With a cloud database the sidecar is
// not deployed at all, and the service runs the backend alone.
const withSidecar = /localhost|127\.0\.0\.1/.test(uri)

const sidecar = `        - name: mongo
          image: mongo:7
          command:
            - sh
            - -c
          args:
            - mkdir -p /tmp/mongodb && exec mongod --bind_ip_all --port 27017 --dbpath /tmp/mongodb
          resources:
            limits:
              cpu: "1"
              memory: 512Mi
`

const yaml = `apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: ${service}
  annotations:
    run.googleapis.com/ingress: all
spec:
  template:
    metadata:
      annotations:
        run.googleapis.com/execution-environment: gen2
        autoscaling.knative.dev/maxScale: "1"
        autoscaling.knative.dev/minScale: "0"
    spec:
      containerConcurrency: 80
      containers:
        - name: backend
          image: ${image}
          ports:
            - containerPort: 8080
          env:
            - name: MONGODB_URI
              value: "${uri}"
            - name: SECRET
              value: "${secret}"
            - name: TOKEN_TIME
              value: "1h"
            # Cloud Run names a revision after the content of the spec: with an
            # unchanged manifest a redeploy reuses the previous revision, and a
            # failed one would be reported again without ever starting a new
            # container. This value makes every apply a new revision.
            - name: DEPLOYED_AT
              value: "${new Date().toISOString()}"
          resources:
            limits:
              cpu: "1"
              memory: 512Mi
${withSidecar ? sidecar : ''}`

console.log(yaml.replace(uri, '<MONGODB_URI>').replace(secret, '<SECRET>'))
console.log(`database: ${withSidecar ? 'MongoDB sidecar of the same revision (ephemeral)' : 'external database'}`)

if (dryRun) {
  console.log('\ndry run: nothing was sent')
  process.exit(0)
}

const dir = mkdtempSync(path.join(tmpdir(), 'fso-deploy-'))
const manifest = path.join(dir, 'service.yaml')
writeFileSync(manifest, yaml, 'utf8')

function gcloud(label, argv) {
  const r = spawnSync('gcloud', argv, { stdio: 'inherit', shell: process.platform === 'win32' })
  if (r.status !== 0) {
    console.error(`FAILED: ${label}`)
    rmSync(dir, { recursive: true, force: true })
    process.exit(1)
  }
}

try {
  gcloud('apply the service', ['run', 'services', 'replace', manifest, '--project', project, '--region', region, '--quiet'])
  gcloud('make it public', [
    'run', 'services', 'add-iam-policy-binding', service,
    '--project', project, '--region', region,
    '--member', 'allUsers', '--role', 'roles/run.invoker', '--quiet',
  ])
  const url = spawnSync(
    'gcloud',
    ['run', 'services', 'describe', service, '--project', project, '--region', region, '--format', 'value(status.url)', '--quiet'],
    { encoding: 'utf8', shell: process.platform === 'win32' }
  )
  console.log(`\ndeployed: ${(url.stdout || '').trim()}`)
} finally {
  // The manifest holds the values: it does not outlive the command.
  rmSync(dir, { recursive: true, force: true })
}
