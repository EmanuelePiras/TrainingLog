# Progetto TrainingLog

Repository pubblico con due app web per registrare gli allenamenti. Ogni app è un singolo file HTML con CSS e JavaScript incorporati, senza build né framework, pensato per l'uso da telefono. I file sono serviti da GitHub Pages dal ramo main: ogni push su main aggiorna subito le app online.

## File
- training_mobile.html: app principale a quattro schede (Lower A, Upper A, Lower B, Upper B).
- training_mobile_s.html: app compagna a due schede (Upper, Lower), pensata per principianti con allenamento a casa.
- I due file hanno codice in gran parte simile ma indipendente. Una modifica valida per entrambe va applicata in entrambi i file, adattandola alle differenze.

## Dati e archiviazione
- I dati stanno nel localStorage del browser. Chiavi: training_mobile.html usa tt_cfg, tt_sessions, tt_active; training_mobile_s.html usa ts_cfg, ts_sessions, ts_active. Le chiavi non vanno cambiate: i dati degli utenti andrebbero persi.
- Sincronizzazione cloud facoltativa con JSONBin (api.jsonbin.io/v3). La chiave API la inserisce l'utente nelle impostazioni e resta solo nel suo localStorage. Alla chiusura di una seduta parte una sincronizzazione automatica, se configurata, con indicatore di esito sull'icona cloud.
- Esportazione e importazione JSON dalle impostazioni.

## Riservatezza (il repository è pubblico)
Non inserire mai nei file, nei commit o nei messaggi: chiavi API, token, password, ID di bin, né dati personali o di salute di nessuno (età, peso corporeo, patologie, nomi di terzi). Per i test usare solo dati fittizi.

## Regole del programma: training_mobile.html
- Il ciclo conta le sedute completate, non i giorni: saltare giorni non cambia nulla. Rotazione: Lower A, Upper A, Lower B, Upper B.
- Macrociclo di 28 sedute (7 rotazioni): Accumulo base (2 rotazioni, range 6-8, 2 RIR), Accumulo+ (2 rotazioni, 5-7, 1-2 RIR), Intensificazione (2 rotazioni, 4-6, 1 RIR), Deload (1 rotazione, 60% del peso di riferimento, 2 serie). I range per fase valgono solo per le quattro alzate principali (squat low bar, panca piana, stacco da terra, military press, marcate main: true). Gli accessori hanno range fissi.
- Pendolo squat/stacco: a rotazioni alterne uno dei due è di spinta (4 serie, progressione piena) e l'altro di tecnica (3 serie, -10% di carico).
- Doppia progressione. Il riferimento è il peso della serie 1 dell'ultima seduta piena (si ignorano deload e settimane di tecnica, tranne una tecnica eseguita a un peso almeno pari all'ultima seduta piena). Si sale quando la serie 1 raggiunge il top del range in vigore in quella seduta e tutte le altre serie restano almeno al minimo del range. Incremento di circa 2,5% arrotondato ai passi di carico: bilanciere, macchine e corpo libero 1 kg; manubri 1 kg sotto i 20 kg, 2 kg da 20 a 35 kg, 1 kg da 36 kg in su.
- Cambio di fase: se il top non era chiuso, stesso peso con il nuovo range. Dopo il deload si riparte dall'accumulo base a -7% rispetto al peso dell'intensificazione.
- Tetto di 12 ripetizioni in ogni esercizio.
- Esercizi accoppiati con serie intercalate in un'unica sequenza: panca + rematore (serie alternate, recupero dopo ogni serie) e alzate laterali + face pull (superset, recupero solo dopo la seconda).
- Schema di riscaldamento sulle alzate principali, solo visuale e non registrato.

## Regole del programma: training_mobile_s.html
- Rotazione a sedute di due schede: Upper, Lower. Nessuna fase, blocco, deload o RIR numerico. Indicazione di intensità: fermarsi 1-2 ripetizioni prima del cedimento.
- Doppia progressione con la stessa regola dell'altra app (serie 1 al top del range, le altre dentro il range). Incrementi: EZ-bar 1 kg, manubri 2 kg (il manubrio successivo).
- Esercizi a corpo libero: si progredisce a ripetizioni e poi di variante (per esempio push-up: ginocchia, standard, piedi rialzati). L'app non deve mai suggerire un aumento di kg.
- Tetto di 12 ripetizioni; push-up 8-12.
- Superset reverse fly + alzate laterali, con recupero dopo la coppia.
- Il core è "Crunch su fit ball" (non il plank, che è a tempo e non registrabile a ripetizioni).

## Comportamento dell'interfaccia (entrambe le app)
- Schermata seduta con elenco di esercizi e schermata esercizio con registrazione delle serie. Timer di recupero globale, che si sposta sopra la tastiera quando si digita. La vista si centra sulla prima serie non completata, evidenziata.
- Il peso della serie 1 si propaga alle serie successive non ancora completate. I pesi proposti sono suggerimenti: l'utente può scriverne altri.
- Durante la seduta non c'è il pulsante per eliminare una serie (solo nella modifica dallo Storico).
- Nessun recupero dopo l'ultima serie rimasta della seduta: a seduta completa il pulsante diventa "Completa seduta".
- Conferma su "Completa seduta" (poi si passa allo Storico, senza alert) e conferma quando si spunta una serie con peso superiore al proposto (una volta per esercizio, di nuovo solo se il peso sale ancora).
- Storico modificabile (peso, ripetizioni, aggiunta e rimozione di serie, aggiunta di un esercizio dimenticato) senza toccare il contatore del ciclo.
- Accanto al nome di ogni esercizio, icona YouTube rossa con ricerca in inglese: il canale di riferimento è configurabile nelle impostazioni, con valori predefiniti diversi per le due app.

## Stile
- Interfaccia in italiano. Nei testi non usare il trattino lungo: usare virgola, parentesi o trattino breve.
- Mantenere l'identità grafica esistente: tema chiaro predefinito e scuro opzionale, icone SVG, caratteri Big Shoulders Display e Spline Sans Mono.
- Non aggiungere librerie, font o servizi esterni senza chiedere. Non rimuovere funzioni esistenti senza richiesta.

## Controlli prima di ogni commit
1. Per ogni file modificato, estrai il contenuto del tag script in un file temporaneo e verificalo con node --check.
2. Esegui i test logici sulle regole toccate: rotazione, fasi, pendolo, calcolo del peso proposto (serie 1, cambio fase, post-deload, tecnica), passi di carico, timer di recupero (serie alternate, superset, ultima serie), conferme. Usa script con stub di DOM e localStorage. Se la cartella tests/ non esiste, segnalalo a Emanuele e proponi di crearla prima della prima modifica al codice.
3. Se node non è installato, avvisa Emanuele prima di procedere.
4. Se un controllo fallisce: nessun commit e nessun push, riferisci l'errore.

## Commit e pubblicazione
- Un commit per modifica logica, con due opzioni -m: messaggio sintetico (una riga, imperativo, in italiano) e descrizione estesa con elenco Aggiunto, Modificato, Corretto, Rimosso. Se cambiano entrambe le app, un solo messaggio sintetico e la distinzione tra le app nella descrizione estesa (per esempio "Modificato (training_mobile): ...").
- Nei messaggi di commit niente lettere accentate né trattino lungo: usare l'apostrofo (e', piu').
- Con i controlli superati, esegui git push su main. Mai push forzato, mai --amend su commit già pubblicati: eventuali correzioni con un nuovo commit.
- Se dopo la pubblicazione emerge un difetto: git revert del commit e git push, poi correggere con calma.
- Dopo ogni push riporta a Emanuele hash, messaggio e file modificati.

## Da chiedere a Emanuele prima di procedere
- Rinominare o spostare i file (cambia l'indirizzo pubblico: la seconda app è usata da un'altra persona tramite link).
- Cambiare le chiavi di storage, il formato dei dati salvati (serve una migrazione) o la gestione di JSONBin.
- Aggiungere librerie, font o servizi esterni, o rimuovere funzioni esistenti.
