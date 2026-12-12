# InovaTI

Portfólio React + TypeScript + Vite, CSS Tailwind compilado e endpoint de contato Node/Express para Vercel. Requer Node **22.x**.

## Desenvolvimento

```sh
npm ci
cp .env.example .env.local
```

Preencha `.env.local` somente na sua máquina (não envie credenciais por chat ou Git). Abra dois terminais:

```sh
npm run dev:api
```

```sh
npm run dev
```

O Vite mostra o endereço do frontend e encaminha `/api` para a API na porta 3001. Sem SMTP configurado, o formulário retorna uma mensagem de indisponibilidade; os links de contato continuam disponíveis. `npm run preview` serve apenas o frontend compilado, não inicia a API.

## Verificações

```sh
npm test
npm run build
npm audit --audit-level=high
```

Os testes usam SMTP simulado, sem envio de e-mails. `dist/` é gerado e não deve ser versionado. A CI executa testes, build/tipos e auditoria das dependências. Não há integração com Gemini ou chave de IA necessária para este portfólio; o serviço legado não utilizado foi removido.

## Publicação na Vercel

1. Importe o repositório no projeto correto, ou identifique um projeto existente conectado a ele. Não use um projeto de outro site.
2. Use o preset **Vite**, raiz do repositório, Node 22.x, instalação `npm ci`, build `npm run build` e saída `dist` (`vercel.json` já define build/saída e headers).
3. Configure as variáveis abaixo no painel seguro do projeto para os ambientes desejados. Não use prefixo `VITE_` para segredos.
4. Gere um preview da branch e valide a página, a política de privacidade e POST `/api/contact`. A função está em `api/contact.js`; não adicione um rewrite genérico que capture a API.
5. Teste entrega real com o provedor escolhido. Só depois promova a versão revisada para produção.
6. Valide acesso público sem login da Vercel em janela anônima. Domínio próprio é opcional. Após defini-lo, adicione URL canônica, `og:url`, imagem social com URL absoluta e sitemap conforme a estratégia de indexação.

### Variáveis do backend

| Variável | Uso |
| --- | --- |
| `EMAIL_HOST` | Host SMTP do provedor |
| `EMAIL_PORT` | `587` (padrão, exige STARTTLS) ou `465` (TLS direto) |
| `EMAIL_USER` | Usuário SMTP e endereço remetente autorizado |
| `EMAIL_PASS` | Senha de aplicativo/credencial SMTP |
| `RECIPIENT_EMAIL` | Destinatário das mensagens |
| `SITE_ORIGIN` | Opcional: origem pública exata, sem barra final, por exemplo `https://seu-dominio.example` |

`SITE_ORIGIN` rejeita origens de navegador diferentes quando configurado. Em previews, deixe vazio ou configure uma variável específica da branch para a origem do preview. Não é uma proteção contra bots (que podem omitir o header Origin). Não desative a validação de certificados para contornar falhas SMTP; corrija host, porta ou certificado do provedor. Para domínio próprio, configure SPF/DKIM/DMARC conforme o provedor.

### Segurança e limites

- Validação de tipos, campos até 100/254/5000 caracteres, corpo até 16 KB e rejeição de controles em nome/e-mail.
- Mensagens em texto puro: HTML digitado não se transforma em marcação no e-mail.
- TLS SMTP validado, timeouts e erros sem exposição das credenciais.
- Honeypot e limite local de 10 requisições/15 minutos. **O armazenamento é em memória por instância**, não é um limite global em serverless. Antes de uma divulgação ampla, configure rate limiting/WAF na borda da hospedagem ou um armazenamento compartilhado; caso haja abuso, acrescente desafio antispam com validação no servidor.
- A chave de IP usa `x-vercel-forwarded-for` somente no runtime Vercel. Fora dele, usa o IP do socket. Se migrar para outra hospedagem com proxy, revise essa política; não confie indiscriminadamente no `X-Forwarded-For` enviado pelo cliente.
- CSP de produção permite apenas scripts/conexões locais. Estilos inline continuam permitidos pelas animações React. O dev server precisa de HMR, portanto o CSP de produção só é aplicado pela Vercel.

## Pendências do responsável antes de liberar

- Configurar SMTP e verificar recebimento, Reply-To, erros e spam no preview real.
- Revisar os dados profissionais e incluir projetos reais; a seção atual informa que estão em preparação, sem prometer entregas fictícias.
- Revisar `public/privacidade.html`: confirmar texto, base legal, provedores efetivamente usados e estabelecer prazo/processo de retenção e eliminação na caixa de e-mail. O aviso é uma base informativa, não validação jurídica.
- Conferir mobile, teclado, contraste e navegador; realizar Lighthouse e verificar headers, HTTPS e DNS no deploy.
- Configurar observabilidade/alertas e testar rollback. Evitar registrar conteúdo das mensagens e credenciais.

Consulte `AUDITORIA-PRE-PUBLICACAO.md` para o diagnóstico original e a atualização das correções.
