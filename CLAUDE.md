# Progetto TrainingLog

Repository pubblico con due app web per registrare gli allenamenti. Ogni app è un singolo file HTML con CSS e JavaScript incorporati, senza build né framework, pensato per l'uso da telefono. I file sono serviti da GitHub Pages dal ramo main: ogni push su main aggiorna subito le app online.

## File
- training_mobile.html: app principale a quattro schede (Lower A, Upper A, Lower B, Upper B).
- sw.js, manifest_mobile.webmanifest, manifest_mobile_s.webmanifest, icons/: file per l'installazione e l'uso offline delle due app.
- training_mobile_s.html: app compagna a due schede (Upper, Lower), pensata per principianti, con allenamento in palestra con macchine e manubri.
- I due file hanno codice in gran parte simile ma indipendente. Una modifica valida per entrambe va applicata in entrambi i file, adattandola alle differenze.

## Dati e archiviazione
- I dati stanno nel localStorage del browser. Chiavi: training_mobile.html usa tt_cfg, tt_sessions, tt_active; training_mobile_s.html usa ts_cfg, ts_sessions, ts_active. Le chiavi non vanno cambiate: i dati degli utenti andrebbero persi.
- Sincronizzazione cloud facoltativa con JSONBin (api.jsonbin.io/v3). La chiave API la inserisce l'utente nelle impostazioni e resta solo nel suo localStorage. Alla chiusura di una seduta parte una sincronizzazione automatica, se configurata, con indicatore di esito sull'icona cloud.
- Esportazione e importazione JSON dalle impostazioni.

## Riservatezza (il repository è pubblico)
Non inserire mai nei file, nei commit o nei messaggi: chiavi API, token, password, ID di bin, né dati personali o di salute di nessuno (età, peso corporeo, patologie, nomi di terzi). Per i test usare solo dati fittizi.

## Regole del programma: training_mobile.html
- Il ciclo conta le sedute completate, non i giorni: fino a 6 giorni di assenza non cambia nulla, da 7 giorni in su l'app propone un rientro graduale (vedi sotto). Rotazione: Lower A, Upper A, Lower B, Upper B.
- Macrociclo di 28 sedute (7 rotazioni): Accumulo base (2 rotazioni, range 6-8, 2 RIR), Accumulo+ (2 rotazioni, 5-7, 1-2 RIR), Intensificazione (2 rotazioni, 4-6, 1 RIR), Deload (1 rotazione, due modalità). I range per fase valgono solo per le quattro alzate principali (squat low bar, panca piana, stacco da terra, military press, marcate main: true). Gli accessori hanno range fissi.
- Deload: la modalità si sceglie alla prima seduta della rotazione di deload, prima di spuntare serie, e vale per tutte e 4 le sedute (salvata in tt_cfg come deload: {macro, mode}, campo facoltativo; senza scelta vale A). A (predefinita): 85% del peso di riferimento, metà delle serie arrotondata per eccesso (4 e 3 diventano 2), ripetizioni al minimo del range, recupero massimo 120 s. B: 60% del peso di riferimento, 2 serie, recupero massimo 90 s. Nel deload non c'è pendolo né tecnica.
- Pendolo squat/stacco: a rotazioni alterne uno dei due è di spinta (4 serie, progressione piena) e l'altro di tecnica (3 serie, -10% di carico). Nella rotazione di tecnica dello squat è di tecnica anche l'RDL, in quella dello stacco anche il Bulgarian split squat: 2 serie, -10% sul riferimento, range e recuperi invariati, tech: true. Vale la rotazione, anche se squat o stacco sono nella scala del rientro; se però è l'RDL a essere nella scala, valgono le regole della scala. Nelle sedute di spinta RDL e split squat restano a 3 serie con progressione piena. Nessuna tecnica nel Deload e nel rientro.
- Doppia progressione. Il riferimento è il peso della serie 1 dell'ultima seduta piena (si ignorano deload e settimane di tecnica, tranne una tecnica eseguita a un peso almeno pari all'ultima seduta piena, eccezione che vale solo per squat e stacco). Per RDL e split squat le entry con tech: true non sono mai il riferimento, a qualunque peso; se ci sono solo quelle si propone l'ultimo peso usato, senza incremento né -10%. Si sale quando la serie 1 raggiunge il top del range in vigore in quella seduta e tutte le altre serie restano almeno al minimo del range. Incremento di circa 2,5%, sui pesi componibili con i dischi (vedi sotto) o, per gli altri esercizi, arrotondato ai passi di carico: macchine, cavi e corpo libero 1 kg; manubri 1 kg sotto i 20 kg, 2 kg da 20 a 35 kg, 1 kg da 36 kg in su.
- Dischi disponibili: grandi da 5, 10, 15, 20, 25 kg in quantità libera; piccoli da 1, 1,25, 2 e 2,5 kg, al massimo due per lato e diversi tra loro (nessun disco da 0,5 kg). Un lato vale 5k + s, con s in {0, 1, 1,25, 2, 2,25, 2,5, 3, 3,25, 3,5, 3,75, 4,5}.
- Tipo di carico (campo load del template): bar (squat, deadlift, rdl, bench, ohp), 20 kg di sbarra + 2 lati, minimo 20; two (hack, calfstand), 2 lati senza sbarra; one (dip, pullup, calfseat), un solo lato. Senza load (manubri, legcurlpron, crunchcable, facepull, dragonflag, esercizi non più nel template) valgono i passi di carico.
- Arrotondamento con load: peso componibile più vicino, a parità il più basso (tecnica, deload, rientro, ripresa protetta, ripresa dopo il rientro, nuovo ciclo a -7%). Incremento con load: tra i componibili superiori di almeno 1 kg al riferimento, il più vicino a riferimento x 1,025, a parità il più basso; la motivazione mostra l'aumento reale. Se si propone lo stesso peso del riferimento resta quello registrato, anche se non componibile. Zavorra a 0 kg: nessun incremento di peso.
- Manubri: il peso registrato è quello di un solo manubrio (indicato nella nota tecnica).
- Cambio di fase: se il top non era chiuso, stesso peso con il nuovo range. Dopo il deload si riparte dall'accumulo base a -7% rispetto al peso dell'intensificazione.
- Tetto di 12 ripetizioni in ogni esercizio.
- Volume di tirata: rematore manubrio e trazioni zavorrate a 4 serie; in Upper B, dopo l'inclinata 30° manubri, rematore con petto appoggiato su panca inclinata (3x8-10, 90 s, manubri).
- Esercizi accoppiati con serie intercalate in un'unica sequenza: panca + rematore (4 serie ciascuno, serie alternate, recupero di 120 s dopo ogni serie) e alzate laterali + face pull (superset, recupero solo dopo la seconda).
- Schema di riscaldamento sulle alzate principali, solo visuale e non registrato: multipli di 5 kg, minimo 20, senza passi ripetuti e sempre sotto il peso di lavoro.

### Rientro graduale dopo un'assenza (training_mobile.html)
- Giorni di assenza: giorni di calendario tra l'ultima seduta in tt_sessions e oggi (data locale). Da 7 giorni, se nella seduta in corso non ci sono serie spuntate, renderToday() propone il livello, con possibilità di sceglierne un altro o di riprendere a carico pieno (in tal caso nessuna nuova proposta fino a una seduta nuova).
- Livelli, percentuali sul peso di riferimento: L1 (7-13 giorni) 1 rotazione al 90%, una serie in meno, ripresa 100%; L2 (14-27) 1 rotazione all'80%, 2 serie, ripresa 95%; L3 (28-55) 2 rotazioni al 70% e 85%, ripresa 90%; L4 (56 o più) 3 rotazioni al 60%, 75% e 90%, ripresa 85%. In L3 e L4: 2 serie nella prima rotazione, massimo 3 dopo. Mai più serie del template. Ripetizioni fisse al minimo (6 per le alzate principali, lo del template per gli accessori), recuperi invariati, nessun RIR, pendolo o tecnica.
- Durante il rientro cfg.done resta fermo e la scheda è ROT[(cfg.done + sedute di rientro completate) % 4]. Con L3, L4 o fase corrente Deload, all'avvio cfg.done passa al primo multiplo di 28 maggiore o uguale. La bozza in tt_active ha un idx diverso per ogni seduta di rientro (draftKey) e si rigenera con resetDraft() a ogni avvio, annullamento o termine.
- Nome visibile del tipo 'fastidio': "Ripresa protetta" (testata, posizione, Storico, motivazioni dei pesi, conferme; pulsanti "Annulla ripresa" e "Termina ripresa"). Il tipo pausa resta "Rientro". Il valore interno resta kind: 'fastidio' e la fase salvata resta 'Rientro': non vanno cambiati e la parola "fastidio" non deve comparire nei testi dell'app. Nello Storico il tipo si ricava da prev.ret.kind della seduta.
- "Annulla rientro" (zero sedute di rientro completate): torna allo stato prima del primo avvio, compresa un'eventuale scala già attiva. "Termina rientro" (dopo la prima): elimina cfg.ret, la scala resta.
- Nuova assenza di 7 o più giorni durante un rientro (dall'ultima seduta o dall'avvio): si può ripartire da capo con il livello più alto tra quello in corso e quello dovuto ai giorni, stesso tipo; nella Ripresa protetta la scala riparte dal 50%.
- Progressione: le entry con ret non sono mai il riferimento. Se ce ne sono dopo il riferimento, il primo peso pieno è riferimento x il ret più basso, senza incremento, -7% o regola "nuova fase"; in tecnica anche -10%; nel Deload vale la percentuale di deload sul riferimento. Con sole entry ret si propone l'ultimo peso usato.
- "Ripresa protetta" (valore interno kind: 'fastidio'; dalle Impostazioni, anche sotto i 7 giorni, che valgono L1): almeno 2 rotazioni (L1 90% e 90%, L2 80% e 90%, L3 e L4 invariati), 2 serie nella prima e massimo 3 dopo. Se un rientro è già in corso vale il livello più alto.
- Scala di squat, deadlift e rdl nella Ripresa protetta: dal 50% al 90% a passi di 10 punti. Dal giorno dopo una seduta con uno di questi esercizi l'app chiede "Il mattino dopo era tutto come prima?": sì +10 (al 90% esce dalla scala), no o nessuna risposta invariata. La scala prosegue dopo il rientro: massimo 3 serie, ripetizioni al minimo dell'accumulo base (6, RDL 8), nessuna tecnica. Con il Deload o con un rientro di tipo pausa vale la percentuale più bassa.
- Campi facoltativi, da non rendere obbligatori (i dati senza questi campi restano validi):
  - tt_cfg: ret {lv, kind: 'pausa' o 'fastidio', n, start, prev: {done, lad, ask}}; retNo (data dell'ultima seduta al rifiuto); lad {pct: {id: percentuale}, ret}; ask {date, ids}.
  - tt_sessions: phase 'Rientro'; prev {done, ret, lad, ask} per "Annulla ultima seduta" (senza prev si annulla riducendo cfg.done di 1); nelle entry ret (1, 0.95, 0.90 o 0.85).

## Regole del programma: training_mobile_s.html
- Allenamento in palestra con macchine e manubri. Nessun esercizio con bilanciere.
- Rotazione a sedute di due schede: Upper, Lower (4 sedute a settimana, riposo libero). Nessuna fase, blocco, deload o RIR numerico. Indicazione di intensità: fermarsi 1-2 ripetizioni prima del cedimento. Settimana leggera facoltativa ogni 8-10 settimane, solo come indicazione testuale.
- Upper, in ordine: Chest press (3x8-12, 90 s), Lat machine alla barra (3x8-12, 90 s), Shoulder press (3x8-12, 90 s), Rematore a un braccio con manubrio (3x8-12 per lato, 90 s dopo i due lati), Reverse fly su panca inclinata + Alzate laterali con manubri (superset, 3x8-12, 60 s dopo la coppia), Curl con manubri + Estensione tricipiti con manubrio sopra la testa (superset, 3x8-12, 60 s dopo la coppia).
- Lower, in ordine: Leg press (3x8-12, 90 s), Stacco rumeno con manubri (3x8-12, 90 s), Bulgarian split squat con manubri (3x8-12 per lato, 90 s dopo i due lati), Hip thrust con manubrio (3x8-12, 90 s), Calf raise in piedi con manubri (3x8-12, 60 s), Crunch a terra + Reverse crunch su panca (superset, 2x10-12, 60 s dopo la coppia).
- Range 8-12 per tutti gli esercizi, addominali 10-12. Tetto di 12 ripetizioni.
- Recuperi massimi di 90 secondi per tutti gli esercizi.
- Passo di carico per singolo esercizio (campo step), non per tipo di attrezzo: leg press 10 kg (min 10, max 200); chest press e lat machine 5 kg (min 5, max 90); shoulder press 5 kg (min 5, max 80); esercizi con manubri 2,5 kg.
- Doppia progressione: il riferimento è il peso della serie 1 dell'ultima seduta. Si sale quando la serie 1 raggiunge il top del range e tutte le altre serie restano almeno al minimo; altrimenti stesso peso. Alla prima esecuzione nessun peso proposto.
- Peso successivo: il primo multiplo del passo dell'esercizio superiore al peso attuale (alzate laterali 6 -> 7,5 -> 10; leg press 60 -> 70). Sulle macchine il peso proposto resta tra minimo e massimo: con il top chiuso al massimo il peso resta al massimo, con motivazione esplicita.
- Corpo libero (crunch a terra, reverse crunch): si progredisce a ripetizioni e poi di variante. L'app non deve mai suggerire un aumento di kg.
- Tre coppie in superset (reverse fly + alzate laterali, curl + estensione tricipiti, crunch a terra + reverse crunch), adiacenti e con sup diverso, recupero solo dopo il secondo esercizio della coppia.
- Negli esercizi con manubri la nota tecnica chiede di usare sempre lo stesso tipo di manubrio, fisso o componibile, per quell'esercizio.
- Addominali: crunch a terra e reverse crunch su panca. Niente fit ball. Niente plank (è a tempo e non registrabile a ripetizioni).

## Comportamento dell'interfaccia (entrambe le app)
- Installabili e utilizzabili offline: ogni app ha il suo manifest (manifest_mobile.webmanifest, manifest_mobile_s.webmanifest) e le sue icone in icons/. Un solo service worker, sw.js, condiviso: pagine e file dell'app prima dalla rete (con timeout di 4 s) e poi dalla cache, font Google prima dalla cache, nessuna cache per JSONBin e per le richieste non GET. Se si aggiunge un file servito dalle app, va aggiunto all'elenco CORE di sw.js.
- Schermata seduta con elenco di esercizi e schermata esercizio con registrazione delle serie. Timer di recupero globale, che si sposta sopra la tastiera quando si digita. La vista si centra sulla prima serie non completata, evidenziata.
- Il peso della serie 1 si propaga alle serie successive non ancora completate. I pesi proposti sono suggerimenti: l'utente può scriverne altri, con virgola o punto decimale (in training_mobile il peso è salvato come numero e le bozze con la virgola si correggono alla lettura).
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
2. Esegui "node tests/run.js" dalla radice del repository. Commit e push solo se tutti i test passano.
3. Se node non è installato, avvisa Emanuele prima di procedere.
4. Se un controllo fallisce: nessun commit e nessun push, riferisci l'errore.
5. Se un test fallisce, non modificarlo senza l'ok di Emanuele. Quando cambia una regola di programma, aggiorna nello stesso commit CLAUDE.md e i test.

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
