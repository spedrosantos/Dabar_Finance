# Dabar Finance

![.NET](https://img.shields.io/badge/.NET-10-512BD4?style=flat-square&logo=dotnet)
![Angular](https://img.shields.io/badge/Angular-21-DD0031?style=flat-square&logo=angular)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Status](https://img.shields.io/badge/Status-Em%20desenvolvimento-c8922a?style=flat-square)

## Visão geral

O Dabar Finance é uma aplicação web de gerenciamento financeiro pessoal, desenvolvida com Angular e ASP.NET Core.

O projeto tem como objetivo centralizar o controle de contas, movimentações e patrimônio, permitindo o acompanhamento da situação financeira do usuário.

Seu desenvolvimento prioriza organização de código, segurança, integridade dos dados e evolução incremental.

## Funcionalidades

| Módulo | Recursos implementados |
|---|---|
| Autenticação | Cadastro, login e gerenciamento de sessão |
| Contas | Cadastro, arquivamento e consulta de saldos |
| Categorias | Gerenciamento de categorias de receitas e despesas |
| Lançamentos | Registro, consulta e filtragem de movimentações |
| Transferências | Transferências entre contas do mesmo usuário |
| Dashboard | Indicadores, evolução financeira e distribuição de despesas |

## Stack tecnológica

### Backend

- C# / .NET 10
- ASP.NET Core Web API
- Entity Framework Core
- PostgreSQL

### Frontend

- Angular 21
- TypeScript
- SCSS
- RxJS
- Angular Signals
- Chart.js

## Arquitetura

A aplicação é organizada em três camadas principais:

```text
┌─────────────────────────────┐
│      Frontend — Angular     │
└──────────────┬──────────────┘
               │ HTTP / REST
┌──────────────▼──────────────┐
│    Backend — ASP.NET Core   │
└──────────────┬──────────────┘
               │ Entity Framework Core
┌──────────────▼──────────────┐
│         PostgreSQL          │
└─────────────────────────────┘
```

O frontend é responsável pela apresentação e interação com o usuário. O backend concentra as regras de negócio, validações e controle de acesso. A persistência é realizada em um banco de dados relacional.

## Segurança

O projeto adota práticas de segurança voltadas à proteção de informações financeiras, incluindo:

- Autenticação e autorização.
- Armazenamento seguro de credenciais.
- Isolamento de dados por usuário.
- Validação de requisições.
- Controle de tentativas de autenticação.
- Gerenciamento de segredos fora do código-fonte.
- Controle transacional das operações financeiras.

A implementação está sujeita a revisões periódicas de segurança.

## Status do projeto

A primeira fase de desenvolvimento foi concluída. Atualmente, o projeto está em processo de revisão técnica e de segurança antes da implementação dos próximos módulos.

## Autor

Pedro Oliveira Santos.