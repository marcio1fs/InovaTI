# InovaTI — auditoria pré-publicação

Data: 12/12/2026 · Base analisada: `ea7370a`.

## Atualização após correções — 12/12/2026

O texto abaixo desta atualização registra o diagnóstico **original**, não o estado atual de todos os itens.

Implementado nesta branch:
- Vite/React/TypeScript e Tailwind compilados, scripts, lockfile, Node 22, `.gitignore`, exemplo de ambiente e CI.
- Rota de contato compatível com `/api/contact` e `/`, validação de corpo/tipos/limites, e-mail em texto puro, TLS validado, timeouts, tratamento de erros, honeypot e rate limit local.
- Nodemailer atualizado; `npm audit` sem vulnerabilidades conhecidas na verificação realizada.
- Menu com estado acessível/Escape, live region, link de pular conteúdo, suporte a movimento reduzido, aviso de privacidade, favicon próprio, metadados e headers de produção.
- Removidos links/projetos fictícios, imagem externa genérica da abertura e serviço Gemini não utilizado. O portfólio apresenta estado honesto de preparação com link ao perfil GitHub.

Verificado: build com checagem TypeScript e seis testes automatizados da API, usando SMTP simulado, aprovados. Nenhum e-mail real foi enviado. Não houve publicação nem mudança em configurações remotas.

Ainda dependem de validação externa/responsável: SMTP real, runtime final da Vercel, domínio/HTTPS/acesso público, revisão visual em navegador/mobile, revisão do aviso de privacidade e da política operacional de retenção, projetos reais, monitoramento e rate limit distribuído/na borda para divulgação ampla. O limitador local não foi apresentado como proteção global serverless.

## Parecer original

**Não recomendado publicar esta versão como produção.** O conteúdo principal está estruturado, mas faltam um pipeline de build funcional e a validação/correção do contato. Esta auditoria não implementou correções nem realizou deploy.

## Escopo e limites

Revisão dos arquivos versionados, tentativa dos comandos de execução/build, instalação isolada das dependências em diretório temporário, `npm audit` e testes HTTP locais da API com SMTP simulado. Nenhuma mensagem real foi enviada. Não houve teste visual em navegador, Lighthouse, entrega SMTP, DNS ou certificado de um domínio publicado. Portanto, responsividade, contraste e desempenho reais permanecem pendentes.

Na Vercel, as buscas por nome `inovati` no escopo pessoal e na equipe acessível não retornaram projetos. Isso não prova ausência de um deploy com outro nome. Nenhuma configuração remota foi alterada e nenhum segredo foi consultado.

## P0 — bloqueios técnicos e de segurança

### 1. Frontend sem build ou execução reproduzível

- Evidência: `package.json` contém somente dependências da API; não tem scripts `dev`, `build` ou `preview`, nem React, React DOM, TypeScript ou bundler instaláveis para o frontend.
- `npm run build` e `npm run dev` falharam com `Missing script`.
- `index.html:37` carrega `/index.tsx` diretamente. Import maps não compilam TSX; servir esse arquivo como está não produz uma aplicação JavaScript utilizável em navegadores convencionais.
- Ação: configurar, por exemplo, Vite + React + TypeScript, scripts, compilação CSS e saída `dist`. Gerar e versionar lockfile. Fixar uma versão Node suportada pela hospedagem. Testar instalação limpa e build.
- Não é obrigatório ter `vercel.json` se a configuração equivalente estiver correta no painel; hoje não há uma configuração reproduzível de publicação no repositório.

### 2. TLS do SMTP com validação de certificado desativada

- Evidência: `api/contact.js:50–52`, `rejectUnauthorized: false`.
- Risco: aceitar certificados inválidos favorece interceptação da conexão SMTP e exposição das credenciais/conteúdo.
- Ação: remover a exceção, usar certificado válido e configurar porta/TLS conforme o provedor. Porta 587 com `secure: false` pode ser válida com STARTTLS; o problema confirmado é a validação desativada. Exigir TLS quando aplicável.

### 3. Dependência com alertas de segurança

- Evidência: instalação isolada do manifesto e `npm audit` retornaram **1 pacote vulnerável, severidade agregada alta: nodemailer** (com múltiplos advisories).
- O manifesto restringe Nodemailer à série 6 (`^6.9.14`). O audit indicou atualização major disponível; requer revisar compatibilidade e testar SMTP.
- Ação: atualizar para versão corrigida compatível, gerar lockfile e repetir auditoria. Não aplicar `npm audit fix --force` sem revisão.
- Os avisos da dependência não demonstram que todos os vetores sejam exploráveis neste formulário específico.

### 4. Validação da API permite falhas e HTML arbitrário no e-mail

- Evidência: `api/contact.js:25–28` chama `.trim()` sem conferir tipos. Objetos/números verdadeiros podem lançar exceções fora do `try`, que só começa na linha 72. No Express 4, rejeições em handlers async precisam ser encaminhadas/tratadas explicitamente.
- Evidência: linhas 64–67 interpolam os campos diretamente no HTML. Teste com SMTP simulado confirmou envio de `<b>HTML_TEST</b>` sem escape.
- Risco: erros por payload inválido e manipulação visual/links no e-mail recebido. Não foi demonstrado XSS no site.
- Ação: validar corpo e tipos, normalizar campos, limitar comprimentos, escapar HTML ou usar mensagem em texto puro e tratar erros com resposta JSON consistente.

### 5. Caminho do contato precisa de correção ou comprovação no runtime final

- Frontend: `components/Contact.tsx:22` faz POST em `/api/contact`.
- Backend: `api/contact.js:24` registra apenas `app.post('/')`.
- Teste executando o app Express exportado diretamente: POST `/api/contact` retornou **404**; POST `/` com corpo vazio retornou **400**.
- O roteamento de funções da hospedagem precisa ser validado: não assumir que o nome do arquivo removerá o caminho antes de chegar ao Express.
- Ação: usar handler serverless com tratamento explícito do método ou registrar/montar a rota correta. Testar POST `/api/contact` no preview final antes de liberar produção.

## P1 — necessários para lançar com confiança

### E-mail e operação

- Configurar no ambiente do backend: `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASS`, `RECIPIENT_EMAIL` (`api/contact.js:37`). Não colocar credenciais no frontend ou no Git.
- No ambiente local auditado, requisição válida retornou 500 por ausência dessas variáveis. Não foi possível confirmar configurações remotas de um projeto InovaTI.
- Incluir `.env.example` apenas com nomes/exemplos não sensíveis e `.gitignore` para `.env*` (com exceção do exemplo), `node_modules`, `dist` e arquivos locais.
- Validar recebimento real, Reply-To, pasta de spam e falhas do provedor. Configurar SPF/DKIM/DMARC quando usar domínio próprio para envio.
- Definir timeouts SMTP e da requisição do formulário; atualmente o frontend não cancela requisições demoradas.

### Abuso e segurança HTTP

- `cors()` está aberto (`api/contact.js:11`). Como a chamada é same-origin, avaliar removê-lo ou restringi-lo. CORS não impede bots ou chamadas diretas.
- Existe limite de 10 requisições/15 minutos, mas o armazenamento padrão é em memória e não é compartilhado entre instâncias serverless. Validar IP/proxy no runtime final e usar proteção persistente/na borda conforme necessidade.
- Adicionar honeypot e/ou desafio antispam se necessário, além de limites explícitos de tamanho dos campos. `express.json()` já possui limite padrão de corpo; falta uma política específica para o formulário.
- Definir e testar cabeçalhos de segurança na hospedagem (CSP compatível com os recursos utilizados, nosniff, Referrer-Policy e proteção contra embedding, conforme uso). Não foi feita verificação de headers de um site publicado.

### Conteúdo e credibilidade

- `components/Portfolio.tsx`: todos os links GitHub/Demo dos três projetos são `#` e as imagens vêm de `picsum.photos`.
- Substituir por projetos e capturas reais; se ainda não houver URL, remover o botão ou identificar explicitamente como demonstrativo. Não apresentar funcionalidades genéricas como entregas comprovadas sem revisão.
- Conferir descrição profissional, serviços, habilidades, telefone, e-mail e perfis com o responsável pelo site.
- `index.html:5` referencia `/vite.svg`, arquivo inexistente no repositório. Criar favicon próprio.

### Privacidade

- O formulário coleta nome, e-mail e mensagem, mas não apresenta aviso/política de privacidade.
- Documentar finalidade, responsável, contato para direitos, retenção e fornecedores que processam esses dados; definir base legal adequada ao uso. Revisar também carregamento de imagens e scripts externos.
- Não é automaticamente necessário instalar um banner de cookies: isso depende dos cookies/rastreadores efetivamente usados e da base legal aplicável. Não foi feita avaliação jurídica.

## P2 — melhorias importantes

### SEO e compartilhamento

- Há título e `lang="pt-BR"`, mas faltam meta description, Open Graph, imagem social e URL canônica definida.
- `metadata.json` não substitui meta tags no HTML.
- Após definir domínio: adicionar sitemap/robots conforme estratégia, validar indexação e cadastrar propriedade no Search Console. A ausência desses arquivos não impede tecnicamente a publicação.

### Performance e dependências externas

- Substituir Tailwind via CDN (`index.html:8`) por CSS compilado para produção.
- Empacotar dependências em vez de depender de import maps com intervalos de versão e CDN em tempo de execução.
- Otimizar imagem principal (URL solicita largura 2070 para exibição 160×160), definir dimensões e usar formatos/tamanhos adequados. Usar lazy loading nas imagens abaixo da primeira dobra.
- Não foram medidos Core Web Vitals; as recomendações vêm do código, não de uma pontuação Lighthouse.

### Acessibilidade

- `components/Header.tsx`: `aria-expanded="false"` é fixo mesmo com menu aberto. Vincular a `isOpen` e adequar o rótulo abrir/fechar.
- `components/Contact.tsx:82–85`: feedback sem live region. Usar `role="status"`/`aria-live` e tratamento acessível de erros.
- Adicionar link de pular para conteúdo, revisar foco, navegação por teclado, contraste e offset das âncoras em relação ao cabeçalho sticky.
- Respeitar `prefers-reduced-motion`, garantindo que as seções inicialmente com `opacity: 0` permaneçam visíveis ao desabilitar animações.
- Pontos positivos: campos possuem labels (visualmente ocultos), imagens principais têm alt e links externos usam `noopener noreferrer`.

### Limpeza e manutenção

- README é um template do AI Studio e orienta `npm run dev`, que não existe.
- `services/geminiService.ts` não é importado no fluxo de `App.tsx`. Usa `process.env.API_KEY`, enquanto README menciona `GEMINI_API_KEY`. Não é um bloqueio atual do portfólio, pois o serviço está desconectado.
- Remover o código de branding/IA não usado ou, se for ativado, mover acesso à chave para o backend. Nunca incorporar uma chave privada no bundle público.
- Não há testes, lint, configuração TypeScript ou workflow de CI versionados. Criar checagens de build/tipos e testes do contato.

## Plano de liberação recomendado

1. Configurar build e execução local; compilar React e Tailwind; gerar lockfile e documentação correta.
2. Corrigir segurança, validação e rota do contato; atualizar Nodemailer; criar testes automatizados sem envio real.
3. Substituir placeholders e favicon; revisar conteúdo e adicionar aviso de privacidade.
4. Criar ou identificar o projeto correto na hospedagem. Para Vite: build `npm run build`, saída `dist`, API Node em `/api/contact`. Não criar rewrite geral que capture a API.
5. Configurar segredos SMTP no painel seguro e gerar um preview.
6. Validar preview: home, navegação, menu mobile, teclado, links, imagens, formulário com sucesso e erro, payload inválido, limitação de abuso e recebimento real.
7. Liberar produção no endereço padrão da hospedagem ou domínio próprio; domínio próprio é opcional. Se houver domínio: validar DNS, HTTPS, redirecionamentos e URL canônica.
8. Testar em janela anônima se o público consegue acessar sem login da hospedagem. Ativar monitoramento de disponibilidade/erros e documentar rollback.

## Critérios mínimos de aprovação

- [ ] Instalação limpa e build passam.
- [ ] JavaScript/CSS compilados carregam sem erros.
- [ ] POST `/api/contact` funciona na hospedagem final.
- [ ] E-mail real recebido, sem certificado ignorado e sem segredo no cliente.
- [ ] Entradas inválidas não causam falhas não tratadas; HTML não é interpolado sem escape.
- [ ] Dependências revisadas e alertas altos tratados.
- [ ] Portfólio sem links fictícios; identidade e contatos conferidos.
- [ ] Aviso de privacidade publicado e tratamento de dados definido.
- [ ] Revisão visual, mobile e teclado concluída.
- [ ] Produção pública com HTTPS, logs e plano de rollback.
