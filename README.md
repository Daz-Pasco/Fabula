# Fabula

Applicazione web per scoprire libri, organizzare una libreria personale,
ricevere raccomandazioni e leggere, con un assistente che risponde senza
spoiler. Progetto universitario del Gruppo 15, pubblicato su
[joinfabula.it](https://joinfabula.it).

## Documenti

| Documento | Italiano | Inglese |
| --- | --- | --- |
| Literature Review | [PDF](docs/it/15_Literature-Review_Pacucci_Fabula.pdf) | [PDF](docs/en/15_Literature-Review_Pacucci_Fabula.pdf) |
| Architectural Design | [PDF](docs/it/15_Architectural-Design_Pacucci_Fabula.pdf) | [PDF](docs/en/15_Architectural-Design_Pacucci_Fabula.pdf) |
| Design Patterns | [PDF](docs/it/15_Design-Patterns_Pacucci_Fabula.pdf) | [PDF](docs/en/15_Design-Patterns_Pacucci_Fabula.pdf) |

## Struttura

| Percorso | Contenuto |
| --- | --- |
| `apps/web` | Applicazione TanStack Start |
| `apps/reader-worker` | Preparazione dei documenti personali |
| `packages/api` | Moduli applicativi ed endpoint HTTP |
| `packages/auth` | Autenticazione con Better Auth |
| `packages/contracts` | Schemi Zod e contratti oRPC |
| `packages/db` | Schema Drizzle e migrazione |
| `packages/env` | Variabili d'ambiente validate |
| `packages/epub`, `packages/prepare` | Conversione dei testi per il lettore |
| `packages/ui` | Design system |
| `services/recommender` | Raccomandazioni e valutazione offline, in Python |
| `services/speech` | Lettura ad alta voce con Kokoro, in Python |
| `tools/catalog-import` | Importazione del catalogo |
| `data` | Manifest del catalogo |

## Avvio

Servono Docker Engine 26 e Docker Compose 2.26, o versioni successive, e una
shell Bash.

```sh
mkdir -p .local/catalog
cp compose.env.example .local/compose.env
```

Compilare `.local/compose.env`. Per avviare i servizi servono questi valori:

- `FABULA_CATALOG_DIR`: percorso assoluto di `.local/catalog`. Dalla radice del
  progetto si ottiene con `(cd .local/catalog && pwd -P)`. La cartella deve
  esistere prima dell'avvio ed essere scrivibile dal servizio `catalog-download`;
- `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `RECOMMENDER_SECRET`: tre valori
  diversi, generati eseguendo `openssl rand -hex 32` tre volte.

Per usare l'applicazione:

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: necessari per accedere. L'URI di
  reindirizzamento da registrare in Google è
  `http://localhost:3000/api/auth/callback/google`. Se si imposta
  `FABULA_PORT`, usare la stessa porta anche nell'URI registrato;
- `FABULA_CHAT_ANTHROPIC_API_KEY`: facoltativa, abilita l'assistente e le risposte
  nel lettore. Le chiamate sono a consumo.

Prima della build, verificare la configurazione senza stampare le credenziali.
Se `config --quiet` segnala un valore mancante, correggere il file e ripetere
il controllo. La validazione non verifica l'accesso a Google o ad Anthropic.

```sh
export COMPOSE_ENV_FILES=.local/compose.env
docker compose --profile catalog config --quiet
```

Quando il controllo termina senza errori, nella stessa shell eseguire:

```sh
docker compose --profile catalog build
docker compose run --rm catalog-download
docker compose run --rm catalog
docker compose up -d
```

Fabula risponde su <http://localhost:3000>. `catalog-download` scarica gli EPUB,
ne estrae le copertine e importa il catalogo; `catalog` verifica i file e
prepara copertine ridotte e testi per il lettore. Entrambi si possono
riprendere.

`docker compose down` ferma l'ambiente e conserva i dati. In un nuovo terminale
va prima ripetuto l'`export`.

### Verifica dell'avvio

Eseguire `docker compose ps --all` per vedere anche i servizi già terminati.
Una volta pronto PostgreSQL (`db`), `setup` applica le migrazioni e inizializza
la coda dei documenti. È normale che termini con codice `0`. Se termina con
un errore, `web` e `worker` restano in attesa. Consultare
`docker compose logs --tail 50 db setup` prima di riprovare.

Il controllo di `web` verifica la pagina di accesso. I servizi `rank` e
`speech` verificano separatamente il proprio endpoint `/health`. Se la pagina
si apre ma mancano consigli personalizzati o lettura ad alta voce, controllare
lo stato del servizio interessato e i suoi log:

```sh
docker compose ps web rank speech
docker compose logs --tail 50 rank speech
```

In assenza della chiave Anthropic, la ricerca dei passaggi nel libro resta
disponibile. Un messaggio di testo insufficiente, da solo, non indica
un errore di configurazione. Prima di condividere i log, rimuovere eventuali
dati personali e credenziali.

## Sviluppo

Servono Node 26, pnpm 12 e [uv](https://docs.astral.sh/uv/).

| Comando | Effetto |
| --- | --- |
| `pnpm install --frozen-lockfile` | Installa le dipendenze |
| `pnpm build` | Compila l'applicazione |
| `pnpm lint` | Controlla formato e regole |
| `pnpm check-types` | Controlla i tipi |
| `pnpm test` | Esegue i test e i modelli TLA-ts |
| `pnpm db:migrate` | Crea lo schema nel database di `DATABASE_URL` |
| `pnpm recommender:contract` | Rigenera il contratto delle raccomandazioni e il suo client |

I test che usano PostgreSQL richiedono `FABULA_TEST_DATABASE_URL`, verso un
database sacrificabile di nome `fabula_test` già migrato, con un utente che
possa creare database. Senza, vengono saltati. I test delle raccomandazioni si
eseguono a parte:

```sh
cd services/recommender
uv run --locked python -B -m unittest discover -s tests
```

## Valutazione delle raccomandazioni

La Tabella 1 di Design Patterns confronta MostPopular, TF-IDF, ALS e RRF su 232
lettori con storico, da un campione di 384 dello UCSD Book Graph.
[Protocollo](services/recommender/evaluation/protocol.json) e
[risultati](services/recommender/evaluation/results) sono nel repository; i
risultati sono firmati con il codice del commit `85cbbcc`. Il dataset, riservato
all'uso accademico e non ridistribuibile, viene scaricato dal comando e occupa
circa 8 GB.

```sh
cd services/recommender
uv run --locked --group evaluation python -B evaluation/run.py
```

## Catalogo e licenze

Il catalogo contiene 932 edizioni inglesi di
[Standard Ebooks](https://standardebooks.org/about). Il
[manifest](data/catalog-editions.json) ne registra provenienza e impronte
SHA-256, verificate a ogni importazione. I file non sono nel repository.

Il lavoro editoriale di Standard Ebooks è dedicato al pubblico dominio con CC0.
I testi originali e le opere in copertina hanno diritti propri: gli autori
di cui si conosce il nome sono morti entro il 1955, le opere anonime sono state
pubblicate da più di 70 anni.

Le licenze dei componenti di terze parti sono in
[THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
