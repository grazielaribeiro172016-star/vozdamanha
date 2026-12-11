# Voz da Manhã — ligar os fios

## 1. Supabase (login e dados)
1. Criar projeto novo no Supabase, por exemplo `voz-da-manha`.
2. Abrir SQL Editor, colar o conteúdo de `supabase.sql` e rodar.
3. Em Authentication, ligar login por e-mail com código/link mágico. Senha opcional.
4. Copiar Project URL e anon key para a Vercel como `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
   A anon key pode ir no HTML com as regras de acesso ligadas. A service_role nunca vai para o navegador nem para o GitHub.

## 2. Vercel (chaves secretas)
Em Settings > Environment Variables, cadastrar os nomes do `.env.example` com os valores reais:
`SENDER_API_KEY`, `BREVO_API_KEY`, `BREVO_LIST_ID`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
Depois fazer um novo deploy para valer.

## 3. Sender e Brevo (e-mail)
- Sender é o canal principal da edição diária.
- Brevo entra como apoio/transacional e reserva.
- A função `api/subscribe.js` cadastra o e-mail nos dois quando a pessoa assina.
- Nunca disparar newsletter por WhatsApp: custo de marketing alto. WhatsApp só para a pessoa chamar ajuda.

## 4. Ordem de ligação
1. Subir `index.html` + pasta `api/` no GitHub e ligar o repositório na Vercel.
2. Cadastrar as variáveis na Vercel e fazer deploy.
3. Rodar o SQL no Supabase.
4. Ligar o formulário do HTML em `POST /api/subscribe`.
5. Ligar o login por código no e-mail usando Supabase Auth.
6. Testar com um e-mail seu: cadastro, código, entrada, edição de teste.
