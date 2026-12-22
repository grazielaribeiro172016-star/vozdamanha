# Revisão — protótipo Voz reconstruído (22/12/2026)

Estado: **preview isolado, não pronto para produção, não fazer merge sem aprovação do Paulo.**

## O que foi preservado
Este PR adiciona apenas arquivos novos em `preview/reconstrucao-2026-12-22/`.
Não altera `index.html`, `arquivo.html`, `admin.html`, `api/`, scripts, ids, formulários, configurações, Supabase nem qualquer arquivo de produção.

## Riscos e pendências
1. **Confiança/fontes:** as notas de Brasil não trazem fonte individual, link nem data; Mundo em 3 é texto-modelo, sem notícia. Não publicar como jornal do dia sem fato conferido e fonte em cada nota.
2. **Fatos pendentes:** reforma tributária/STF, Congresso/IA, INSS, chuvas e Neymar precisam de fonte primária ou confiável conferida antes de qualquer uso público.
3. **Ouvir:** o botão “Ouvir o jornal de hoje” só rola para `#hoje`; não há áudio/síntese ligada.
4. **Cadastro:** “Cadastrar grátis” aponta para a home pública; não há formulário nome/e-mail ligado à engenharia existente.
5. **Arquivo:** promete “Comece por 3 manhãs”, mas lista só uma manhã e sem link de edição real.
6. **Estrutura HTML:** em `arquivo.html` e `como-funciona.html`, `<main>` está dentro de `<header>`; corrigir antes de integrar.
7. **SEO/compartilhamento:** faltam canonical, Open Graph/Twitter e imagem de prévia nas páginas novas.
8. **Acessibilidade/responsivo:** letra grande é boa, mas falta conferência renderizada em celular pequeno e foco de teclado.
9. **Apelo de clique:** promessa forte, porém “o que ninguém te contou” ainda é genérico; precisa de porém concreto, com fonte, para não virar promessa vazia.

## Próximo passo sugerido
Integrar o visual à engenharia existente em branch própria: reaproveitar APIs/admin/scripts/ids/formulários, ligar Ouvir e cadastro reais, preencher Brasil 5 + Mundo 3 com fontes e só então pedir aprovação para merge/deploy.
