## 4.1 Revisão de código

**Pergunta:** Um colega abriu um pull request com o código abaixo. Liste os problemas que você encontra e como corrigiria cada um.

**R =** O primeiro problema que identifiquei foi a senha vazada no connectionString. Eu o resolveria movendo-a para uma variável de ambiente, usando process.env.DATABASE_URL, e mantendo-a fora do repositório. O segundo erro foi concatenar req.query.busca direto na string do ILIKE, tornando possível alguém injetar SQL. Outro problema é a falta de tratamento de erro também: caso o PostgreSQL dê timeout, a promise rejeita sem passar por um handler limpo o que pode derrubar o processo. Correção: envolver a rota em try/catch e retornar um status HTTP adequado exemplo: 500 com mensagem genérica, registrando o erro no servidor. Por fim, há o problema de porta fixa 3000 e ausência de verificação de inicialização. Correção: usar process.env.PORT || 3000 e se for o caso, validar DATABASE_URL na subida.

## 4.2 LGPD

**Pergunta:** Uma pessoa de outro setor pede que você exporte uma planilha com nome, CPF e telefone de todos os clientes para mandar por WhatsApp a uma empresa parceira de marketing. O que você faz?

Eu não exportaria nem enviaria a planilha. De acordo com LGPD, não se deve compartilhar dados pessoais especialmente CPF com terceiros sem base legal clara e sem um contrato/acordo de tratamento de dados com o parceiro. WhatsApp não é um canal seguro para trafegar dados em massa sem controle de acesso e rastreabilidade. Eu negaria o pedido com educação, registraria a solicitação e encaminharia para o responsável ou jurídico validar se a campanha é permitida.

## 4.3 Suporte

**Pergunta:** Um atendente relata que "o sistema parou". O que você faz?

1. Eu falaria com a atendente o relato exato (mensagem/código de erro, print, navegador/rede) e avisar que irei resolver.
2. Checar se o problema é só na máquina dela ou geral, verificando a API
3. Olhar logs da aplicação/servidor e status do banco para identificar a causa, vendo status e mensagens no console.
4. E depois eu informaria a equipe com o status real (ex.:"Identificamos falha na API/banco, já estamos atuando"), 
5. Aplicar a correção
6. E pedir para ela testar novamente.

## 4.4 Migração de dados

**Pergunta:** Você precisa trazer 20 mil clientes de um sistema antigo em MySQL para o PostgreSQL. No sistema antigo, o CPF aparece às vezes com pontuação e às vezes sem, e existem clientes duplicados. Como você faria a migração e como provaria que nada se perdeu?

Primeiro eu copiaria os 20 mil clientes do MySQL para uma tabela temporária no PostgreSQL, sem mexer no dado original ainda. Depois, eu limparia os CPFs deixando só os números sem ponto nem traço e salvaria como texto de 11 dígitos para não perder os zeros da frente. Em seguida, eu procuraria os CPFs repetidos, escolheria manter o cadastro mais novo ou o mais preenchido e guardaria em uma tabela separada quais IDs antigos viraram qual ID novo. Aí eu jogaria os clientes para a tabela oficial. E para provar que nada se perdeu, eu só somaria: o número de clientes salvos mais o número de repetidos que eu juntei e algum inválido, se tiver, tem que dar exatamente os 20 mil do começo, além de conferir alguns nomes e dados na mão para ter certeza que veio tudo certo.
