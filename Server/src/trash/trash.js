const bcrypt = require('bcryptjs');


const salt = bcrypt.genSaltSync(10)
let hashedPassword = bcrypt.hashSync("123123123", salt)
console.log(hashedPassword);
console.log(bcrypt.compareSync("123123123", hashedPassword));