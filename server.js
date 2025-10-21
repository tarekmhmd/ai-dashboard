import https from 'https'
import fs from 'fs'
import next from 'next'

const dev = process.env.NODE_ENV !== 'production'
const app = next({ dev })
const handle = app.getRequestHandler()

const httpsOptions = {
  key: fs.readFileSync('./certs/192.168.1.10+3-key.pem'),
  cert: fs.readFileSync('./certs/192.168.1.10+3.pem')
}

app.prepare().then(() => {
  https.createServer(httpsOptions, (req, res) => {
    handle(req, res)
  }).listen(3000, '0.0.0.0', err => {
    if (err) throw err
    console.log('> Server ready on https://192.168.1.10:3000')
  })
})
