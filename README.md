# Dados Personalizados de City of Mist

Conjuntos de dados animados para o **Dice So Nice**, feitos para City of Mist: um dado de **Logos** e um de **Mythos**, com animações de sucesso, falha e 6 e 6. O mestre escolhe o conjunto de cada jogador numa janela.

| Conjunto | Logos | Mythos |
|---|---|---|
| Flor de Lótus e Fenrir | A Kombi amarela rodando no morro, dentro do vidro | O espírito do Fenrir, coberto de correntes |

## Instalação

No Foundry, em **Instalar módulo**, cole o manifesto:

```
https://github.com/pedronaraujo/dados-personalizados-city-of-mist/releases/latest/download/module.json
```

Requer o Dice So Nice 6 ou mais recente.

## Distribuir os conjuntos

Como mestre, abra **Configurações → Configurar módulos → Dados Personalizados de City of Mist → Distribuir conjuntos** e escolha o conjunto de cada usuário. O conjunto passa por cima:

- dos dados, efeitos especiais e papéis que o usuário tinha no Dice So Nice;
- dos dados próprios do personagem dele;
- dos dados que o Mist HUD sorteia sozinho nos testes.

As preferências pessoais (volume, qualidade, velocidade) ficam como estavam. Se alguém mudar algo depois, use **Reaplicar**. A seta devolve o que o usuário tinha antes.

Os botões **Sucesso**, **Falha** e **6 e 6** jogam uma prévia só para você.

## Resultados

Nos testes de 2d6, o primeiro dado é o Logos e o segundo é o Mythos. O total é o do cartão do teste, já com o Poder.

| Resultado | Animação |
|---|---|
| 10 ou mais | O Fenrir ataca, ruge e arrebenta as correntes |
| 7 a 9 | Nenhuma |
| 6 ou menos | A corrente laça a Kombi e prende os dois dados |
| 6 e 6 | O Fenrir rasga a tela inteira, qualquer que seja o total |

Cada pessoa pode desligar as animações, a tela cheia do 6 e 6 e os sons, ou mudar o volume, em **Configurar módulos**.

## Criar um conjunto novo

1. Números em `assets/labels/<pasta>/` e sons em `assets/sounds/<pasta>/` (`sucesso.ogg`, `falha.ogg`, `critico.ogg`).
2. `scripts/glsl.mjs`: o visual de cada dado (`GLSL.<fx>`); biblioteca própria em `LIBS`, no `shader.mjs`.
3. `scripts/sets.mjs`: os dois dados em `SYSTEMS`, o conjunto em `KITS`, o acabamento em `FX_STYLE`.
4. Animações: hoje todos os conjuntos usam as de `scripts/fenrir.mjs`, chamadas pelo `palco.mjs`. Um conjunto com coreografia própria precisa de um arquivo como esse e da escolha dele no palco.
5. Cor do cartão em `styles/main.css` (`.com-kit-<id>`).

Para publicar, suba `version` e a versão na URL de `download` do `module.json`. Quando isso chega ao `main`, a versão sai sozinha.

Criado por Pedro Tostes. Módulo de fã, sem vínculo com a Son of Oak. Fontes dos números: Special Elite (Apache 2.0) e Pirata One (SIL OFL).
