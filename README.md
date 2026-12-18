# Modem Studio · Sagemcom F@ST 3896

Estúdio de visualização do gateway DOCSIS 3.1 da Claro no navegador. A aplicação usa TypeScript, Vite, Three.js, WebGL 2, OrbitControls e GLTFExporter. As geometrias, inscrições, texturas, reflexos de estúdio e sombras são gerados localmente. Os arquivos de distribuição incluem as fontes e os ícones.

![Visão em perspectiva do modem e painel dos LEDs](docs/estudio.png)

## Testar sem instalar

1. [Baixe o ZIP portátil](https://github.com/777pedrolacerda/3d33d/raw/refs/heads/codex/estudio-fast-3896/docs/Modem-Studio.zip).
2. No Windows, clique com o botão direito no ZIP e escolha **Extrair Tudo**.
3. Abra **Modem-Studio.html** com Chrome ou Edge atualizado, com WebGL 2 habilitado.
4. Arraste o modem e clique em **Explodido**. Abra **Componentes** e escolha **Placa de circuito** para testar a seleção e ler a descrição.

O HTML inclui as fontes, os ícones, o renderizador e o exportador GLB. Ele funciona independentemente do portal de prévia e dispensa login e servidor local. Se aparecer uma mensagem sobre WebGL, verifique a aceleração gráfica nas configurações do navegador e reinicie-o. Em computadores gerenciados que bloqueiam HTML local, use a versão hospedada ou o servidor de desenvolvimento autorizado.

## Execução para desenvolvimento

Use Node.js 22.12 ou superior e um navegador com WebGL 2 e aceleração de hardware. O desenvolvimento foi verificado com Node.js 24 e Chromium.

```sh
npm ci
npm run dev
```

Abra o endereço que o Vite mostrar no terminal, normalmente `http://localhost:5173`.

Para conferir a versão de produção, execute os comandos abaixo e abra o endereço indicado pelo servidor de prévia.

```sh
npm run build
npm run preview
```

O build verifica os tipos e cria duas versões. Para hospedar, sirva `dist/` por HTTP ou HTTPS. Para abrir diretamente, use `dist-offline/index.html`. Execute `python scripts/offline.py` com Python 3 para atualizar o ZIP em `docs/` após o build. A base relativa permite usar uma subpasta do domínio.

## Uso

| Ação | Como fazer |
| --- | --- |
| Girar | Arraste com o botão esquerdo ou com um dedo. O botão de rotação automática alterna o giro contínuo. |
| Mover e aproximar | Arraste com o botão direito para mover. Use a roda, os botões + e − ou dois dedos para mudar a distância. |
| Orientar | Use a lista Perspectiva para acessar as seis vistas alinhadas aos eixos do modelo. Use Restaurar vista para recentralizar. |
| Explorar peças | Clique no objeto ou escolha uma das 27 peças e conjuntos na aba Componentes. Ao selecionar uma peça interna da lista, a carcaça fica transparente. |
| Desmontar | Alterne entre Montado, Explodido e Transparente. A animação respeita a preferência do sistema por movimento reduzido. |
| Ver os LEDs | Abra Informações e escolha um dos seis cenários. O interruptor apaga ou reativa o conjunto. |
| Capturar | Capturar PNG salva a vista atual sem a interface. |
| Exportar | Exportar GLB preserva a posição atual das peças, os materiais, as texturas, a transparência do modo e o estado instantâneo dos LEDs. O realce de seleção, o piso, as luzes de estúdio e as animações pertencem ao visualizador. |

No celular, use o ícone de painel no topo para abrir as informações. O botão **Focar na peça** libera a área do modelo.

## Fidelidade e limites

A referência externa é o [Manual do Usuário F@ST 3896 Claro, páginas 1 e 5 a 7](https://www.claro.com.br/files/104379/x/d420fd66ae/manual_fast3896.pdf). A variante possui nove indicadores frontais, botão WPS superior, três portas LAN de 1 Gb/s e uma de 2,5 Gb/s, reset, USB, duas portas RJ11, entrada coaxial e alimentação. A identificação de TEL 1, TEL 2 e CABLE segue a figura de instalação da página 7. Consulte também a [orientação da Claro sobre LEDs e entradas](https://configuraraparelhos.claro.com.br/sagemcom/f-st-3896/primeiros-passos/entenda-as-luzes-do-modem-wi-fi-e-para-que-serve-cada-entrada).

As proporções externas foram estimadas visualmente. O manual não documenta a disposição da placa, os circuitos, o número e a posição das antenas ou os dissipadores. **O interior e a separação das peças são ilustrativos.** O modelo serve para exploração visual. A escala e os encaixes não foram medidos em um aparelho físico. A simulação de LEDs é local e não acessa redes, contas ou equipamentos.

## Testes

O Playwright inicia uma prévia do build na porta 4174. Na primeira execução, instale o navegador de teste.

```sh
npm run build
npx playwright install chromium
npm test
```

No Linux, se o Chromium já estiver instalado, use `CHROMIUM_PATH=/usr/bin/chromium npm test`. Os testes exercitam a interação por mouse, o painel, o layout móvel, a simulação, a seleção, as transições e os downloads. O validador glTF verifica o arquivo binário exportado. Os downloads de teste ficam em `test-results/`.

Execute `npm run test:offline` para repetir a mesma suíte com a rede desativada. O Playwright responde à navegação inicial com o HTML portátil lido do disco e registra como falha qualquer tentativa de buscar recursos externos. Esse teste verifica o conteúdo do arquivo e independe das permissões de abertura de arquivos locais do sistema operacional.

## Organização

- `src/geometry.ts` cria primitivas e agrupa malhas por material e peça. A unidade local é o milímetro e a raiz converte a cena para metros no GLB.
- `src/shell.ts`, `src/ports.ts` e `src/board.ts` geram a carcaça, as interfaces e o interior.
- `src/parts.ts` reúne o catálogo técnico e os perfis de LED.
- `src/studio.ts` controla renderização, câmera, seleção espacial, animação e exportação.
- `src/main.ts`, `src/style.css` e `index.html` implementam a interface em português.
