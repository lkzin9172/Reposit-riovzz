# Guest Test API (Railway)

Backend simples de **teste para um aplicativo próprio**. Ele não é compatível com os servidores da Garena e não substitui autenticação, endpoints ou verificações do Free Fire.

## Arquivos

- `src/server.js`: API Express.
- `data/db.json`: arquivo inicial de dados.
- `package.json`: dependências e comando de inicialização.

## Publicar no GitHub

1. Crie um repositório vazio no GitHub.
2. Envie todos os arquivos e pastas deste projeto.
3. No Railway, crie um projeto e escolha **Deploy from GitHub Repo**.
4. Selecione o repositório. O Railway executará `npm start`.

## Persistência no Railway

O disco do container pode ser recriado em novos deploys. Para manter os dados:
1. Adicione um **Volume** ao serviço no Railway.
2. Defina o Mount Path como `/data`.
3. Nas variáveis do serviço, crie `DATA_DIR` com valor `/data`.
4. Faça um redeploy.

O `db.json` é criado automaticamente dentro do volume. Não coloque tokens, senhas ou dados pessoais no GitHub. O GitHub guarda o código; não funciona como banco de dados gravável pela API.

## Testar

Depois do deploy, copie o domínio público gerado pelo Railway.

### Verificar se está online

`GET https://SEU-DOMINIO/health`

### Criar uma conta Guest de teste

`POST https://SEU-DOMINIO/guest/register`

Não precisa enviar corpo. A resposta contém `guestId` e `token`.

### Validar uma sessão

`POST https://SEU-DOMINIO/guest/session`

JSON do corpo:

```json
{
  "token": "COLE_AQUI_O_TOKEN_RECEBIDO"
}
```

## Limites

Esta API é um exemplo didático. Antes de usar em produção, implemente limites de requisição, expiração e rotação de tokens, monitoramento, backups e controles de abuso. Não use este serviço para se passar por serviços de terceiros ou para contornar autenticação de outro aplicativo.
