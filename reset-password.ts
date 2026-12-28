import { createInterface } from 'node:readline/promises'
import { getPayload } from 'payload'
import config from './src/payload.config'

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'users', limit: 50, overrideAccess: true })
console.log('\nYour Elya accounts:')
docs.forEach((user) => console.log(' - ' + user.email))

const ask = createInterface({ input: process.stdin, output: process.stdout })
const email = (await ask.question('\nEmail to reset: ')).trim().toLowerCase()
const password = (await ask.question('New password (8 or more characters): ')).trim()
ask.close()

const user = docs.find((item) => item.email === email)
if (!user) console.log('No account has that email.')
else if (password.length < 8) console.log('Too short. Run it again.')
else {
  await payload.update({ collection: 'users', overrideAccess: true, id: user.id, data: { password, loginAttempts: 0, lockUntil: null } as any })
  console.log('Password changed. You can sign in now.')
}
process.exit(0)