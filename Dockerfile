from node:20
workdir /app
copy package*.json /.
run npm ci
copy . .
expose 5000
cmd ["node","server.js"]