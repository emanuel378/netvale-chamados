//Mascara do CPF para segurança, só devolve os digitos do meio "***.456.789-**"

function mascararCpf(cpf){
    return `***.${cpf.slice(3,6)}.${cpf.slice(6,9)}-**`
}

module.exports = mascararCpf
