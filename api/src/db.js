//Conectando com o PostgreSQL, o Pool ele vai manter algumas conexões abertas e reaproveita.
const {Pool} = require('pg')

if(!process.env.DATABASE_URL){
    throw new Error("Defina DATABASE_URL no arquivo .env (veja o .env.example)")
}

const pool = new Pool({
    connectionString:process.env.DATABASE_URL
})




module.exports = pool
