# NPJ ESTÁCIO CURITIBA - SISTEMA DE AGENDAMENTOS (GOOGLE APPS SCRIPT WEB APP)

Este projeto transforma o sistema de agendamentos e triagem jurídica do **NPJ Estácio Curitiba** em uma **Aplicação Web real hospedada no Google Apps Script**, conectada diretamente à sua planilha Google Sheets.

---

## 📁 Estrutura do Projeto

```text
NPJ_ESTACIO_WEBAPP/
├── Code.gs         # Backend Google Apps Script (leitura da planilha, LockService, API)
├── Index.html      # Frontend HTML5 + Tailwind CSS completo (todas as abas e recursos)
└── README.md       # Guia passo a passo de instalação e implantação
```

---

## ⚙️ Dados da Planilha Configurada

- **Planilha Oficial:** [Google Sheets NPJ](https://docs.google.com/spreadsheets/d/1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw/edit?gid=807753066)
- **ID da Planilha:** `1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw`
- **Aba de Respostas (GID):** `807753066`

---

## 🚀 Passo a Passo de Instalação no Google Apps Script

Siga os passos abaixo para colocar o sistema no ar em menos de 2 minutos:

### 1. Abrir o Apps Script a partir da Planilha
1. Abra a sua planilha Google Sheets no navegador.
2. No menu superior da planilha, clique em **Extensões** → **Apps Script**.
3. Será aberta uma nova aba com o editor de código do Google Apps Script.

### 2. Configurar o arquivo `Code.gs`
1. No painel esquerdo do Apps Script, selecione o arquivo `Código.gs` (ou `Code.gs`).
2. Apague todo o conteúdo que estiver lá.
3. Copie todo o conteúdo do arquivo `Code.gs` desta pasta e cole no editor.
4. Clique no ícone de **Salvar** (ícone de disquete ou `Ctrl + S` / `Cmd + S`).

### 3. Criar e configurar o arquivo `Index.html`
1. No painel esquerdo, ao lado de **Arquivos**, clique no botão **`+`** (Adicionar um arquivo).
2. Escolha **HTML**.
3. Digite o nome exatamente como: `Index` (o Apps Script adicionará a extensão `.html` automaticamente).
4. Apague qualquer código padrão existente no arquivo `Index.html`.
5. Copie todo o conteúdo do arquivo `Index.html` desta pasta e cole nele.
6. Clique no ícone de **Salvar** (`Ctrl + S`).

### 4. Publicar como Aplicativo da Web (Web App)
1. No canto superior direito do Apps Script, clique no botão azul **Implantar** (Deploy) → **Nova implantação** (New deployment).
2. Na engrenagem ao lado de "Selecione o tipo", escolha **Aplicativo da Web** (Web app).
3. Preencha as configurações:
   - **Descrição:** `NPJ Estácio Curitiba - V1.0`
   - **Executar como:** **Eu (`seu-email@gmail.com`)** *(Importante: isso permite que o sistema acesse a planilha com suas permissões)*.
   - **Quem pode acessar:** Escolha **Qualquer pessoa** (ou *Qualquer pessoa com uma Conta do Google* / sua organização).
4. Clique no botão **Implantar**.
5. Na janela de autorização do Google:
   - Clique em **Revisar permissões**.
   - Escolha sua conta do Google.
   - Se aparecer "O Google não verificou este app", clique em **Avançado** (Advanced) e depois em **Acessar NPJ ESTÁCIO CURITIBA (não seguro)**.
   - Clique em **Permitir**.
6. Copie a **URL do aplicativo da Web** gerada (termina com `/exec`).

Pronto! Acesse o link `/exec` no seu navegador para utilizar o sistema completo.

---

## 🔄 Como Publicar Atualizações (Novas Versões)

Sempre que fizer alterações no código `Code.gs` ou `Index.html`:
1. Clique em **Implantar** → **Gerenciar implantações**.
2. Selecione a implantação ativa e clique no ícone de **Editar** (lápis).
3. No campo **Versão**, mude para **Nova versão**.
4. Clique em **Implantar**.

---

## 📋 Funcionalidades Integradas

- **Dashboard:** Visão geral, fila de prioridade, próximos agendamentos e contadores.
- **Fila de Espera:** Triagem por data, prioridades (Urgente, Alta, Normal), detecção de área jurídica e ações rápidas.
- **Agendamentos:** Controle de consultas ativas, confirmação, conclusão e cancelamento.
- **Realizados:** Histórico com data e visualização da ficha completa.
- **⏰ Disponibilidade:** Gestão total de slots e horários livres/ocupados com filtros por data e advogado, criação, exclusão e liberação de vagas.
- **Prévia do Formulário:** Leitura de todas as respostas do Google Forms com botão de impressão rápida.
- **Pessoas:** Cadastro manual e listagem unificada de assistidos.
- **Configurações:** Status da conexão, higienização de duplicatas, backup e restauração JSON.
- **Sincronização em Tempo Real:** Ciclo automático a cada 30 segundos usando `google.script.run`.
- **Concorrência Segura:** Uso de `LockService` no backend para evitar conflitos simultâneos de gravação.
