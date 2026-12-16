
const { conectarBD, sql } = require("./database");

const poolPromise = conectarBD();

module.exports = {
    sql,
    poolPromise
};
