# Jurnal de modificări — Brain

Tot ce aduce Brain peste proiectul de bază (Hermes Agent, ramura `main` din
upstream), în ordinea în care a fost trimis pe GitHub. Cele mai noi intrări
stau sus.

## Cum documentăm fiecare push

1. **O ramură pe temă.** Lucrul nou pleacă din `main` pe o ramură cu nume
   clar, de exemplu `brain/library-export` sau `fix/sidebar-hover`.
2. **Commit-uri pe teme, cu mesaj explicit.** Primul rând spune *ce* se
   schimbă, în formatul `tip(zonă): descriere`:
   - `feat` — ceva nou; `fix` — o eroare reparată; `docs` — documentație;
     `refactor` — cod reorganizat fără schimbare de comportament;
     `test` — teste; `chore` — întreținere (dependențe, configurări).
   - Corpul mesajului spune *de ce* și ce observă utilizatorul.
3. **O intrare aici, în același push.** Sub „Nelansat” se adaugă, pe scurt,
   ce s-a schimbat pentru utilizator: *Adăugat*, *Schimbat*, *Reparat*,
   *Eliminat*.
4. **Pull request spre `main`.** Descrierea PR-ului repetă intrarea din jurnal
   și spune cum a fost verificată schimbarea (teste, verificare în aplicație).
5. **La o versiune nouă**, secțiunea „Nelansat” primește un număr și o dată
   (de exemplu `## 0.2.0 — 2026-11-01`) și se deschide una nouă.

## Nelansat

### Sincronizare cu comunitatea: Hermes Agent v1.1.1 — 26 decembrie 2026

**Adus de la comunitate** (versiunea v1.1.1 și ce a urmat, 5.074 de modificări):
- **Notificări:** panoul lor e refăcut, cu citit/necitit pe fiecare rând și cu un cod QR pentru Hermes Mobile.
- **Răspuns la un mesaj:** poți cita un mesaj mai vechi și răspunde direct la el.
- **Aprobări mai clare:** cardul spune unde rulează comanda și ce schimbă. Pentru lucrările programate alegi, rând cu rând,
  ce aprobi, iar după aceea le poți anula.
- **Conectare și instalare din chat:** un conector sau un plugin propus de agent se instalează pe loc.
- **Aspect:** toate setările de Appearance sunt pe o singură pagină și poți alege propria culoare de accent.
- **Proiecte împărțite** între agenți; alegerea browserului și a profilului în Setări › Browser; mutarea pe Hermes Cloud.
- **Automatizări:** pot fi salvate oprite, ca să le verifici înainte să pornească.
- **Fișierele deschise în chat** pornesc interactiv doar dacă sunt în folderul conversației; cele ascunse nu mai pornesc.
- **Voce:** alegi modelul GPT-Live. Pluginuri noi în catalog și multe reparații la conectori, la rezumarea chaturilor
  lungi și la viteză.

**Păstrat de la Brain:** meniul Aplicații, bara de chat fixă, proiectul în tab și folderul sub bară, meniul din dreapta,
Librăria, Studio și Kanban, Portofoliul, titlurile mari și culorile. Deciziile, una câte una: `docs/brain/sincronizare.md`.

**Reparat:**
- **Știrile din Portofoliu** se deschid acum în browser; înainte, apăsarea pe o știre nu făcea nimic.
- **Activarea prin voce** răspunde din nou la „hey brain”; de la o sincronizare mai veche asculta „hey hermes”.
- **Aspect:** „Structured chat” și „Pin my last question at the top” se găsesc acum pe pagină; înainte apăreau doar în
  căutarea din Setări.

### Meniul Aplicații cu ramă, titluri mai mari, proiectul în tab — 26 decembrie 2026

**Adăugat:**
- **Setări › Appearance › Apps menu**: pornit, aplicațiile stau în meniul lor, deschis de lângă bara de chat; oprit, butonul
  dispare și aplicațiile sunt din nou rânduri în meniul din stânga.

**Schimbat (în Pro Mode):**
- **Meniul Aplicații** este mai mare și are de jur împrejur culoarea meniului din stânga.
- **Primul tab** este unit cu meniul din stânga și când rama ferestrei este pornită, fără nicio dungă între ele.
- **Numele proiectului** stă în tabul deschis, înaintea numelui chatului, când lucrezi într-un proiect.
- **Folderul** în care lucrezi stă sub bara de chat, mereu la vedere. Apeși pe el ca să treci la alt proiect, să-i
  copiezi calea sau să-l deschizi.
- **Numele paginii** din stânga sus (Connections, Hermes Market, Agents, Library, Inbox și celelalte) este mai mare.
- **Meniul din panoul din dreapta** (Files, Browser, Terminal, Review…) stă mai jos și mai spre mijloc.
- **Meniul de lângă numele tău**: agenții au titlul „Agents” și câte o față rotundă, cu o linie fină între ei și funcții.
  Dacă sunt mulți, se derulează doar lista lor. Rândul care deschide pagina agenților se numește acum „Manage agents”.

### Streaming, în repo — 26 decembrie 2026

**Adăugat:**
- **Streaming Hub** (`brain-plugins/streaming-hub/`, versiunea 2.1.0): pluginul de Streaming stătea doar pe laptop. Se
  instalează cu `hermes plugins install catalin-1993/hermes-agent/brain-plugins/streaming-hub`.

### Filmele din Internet Archive, cu imagine îmbunătățită — 24 decembrie 2026

**Reparat:**
- Filmele din **Internet Archive** pornesc și când pagina de Streaming le prelucrează imaginea sau le face subtitrări
  live. Serverele lor omiteau un antet, iar playerul refuza fișierul.

### Bara de chat fixă și bara de jos fără linie — 24 decembrie 2026

**Schimbat (în Pro Mode):**
- **Bara de chat stă mereu jos, pe toată lățimea conversației**, ca la Automatizări. Nu se mai desprinde și nu mai
  plutește într-un colț, deci nici nu mai acoperă bara de jos. Opțiunea „Floating Composer” rămâne doar fără Pro Mode.
- **Bara de jos** nu mai are linia de deasupra ei.
- **Primul tab**, fără rama ferestrei, pornește direct din linia din stânga lui, fără gol, la chat și la panoul din
  dreapta. Cu meniul restrâns sau ascuns, culoarea trece și pe sub săgeți, până la tab. Cu rama, rămâne ca înainte.

### Meniul Aplicații, lângă bara de chat — 24 decembrie 2026

**Adăugat:**
- **Un buton nou la stânga barei de chat** deschide meniul Aplicații, în stilul macOS: o foaie de sticlă cu căutare, aplicațiile
  folosite recent și toate aplicațiile instalate, ca plăcuțe colorate. În jurul lui, Brain se vede estompat.
- Orice plugin cu pagină proprie apare singur în meniu când îl instalezi. Merge și din tastatură: scrii și apeși Enter, te miști cu
  săgețile, închizi cu Esc.

**Schimbat:**
- **Bara de chat e puțin mai scurtă în stânga**, cât să încapă butonul.
- **Meniul din stânga păstrează doar** New chat, automatizările, librăria și inboxul. Restul paginilor s-au mutat în Aplicații.

### Librăria, cu un graf nou și pagini mai bine așezate — 24 decembrie 2026

**Adăugat:**
- **Graph view, refăcut.** Memoria lui Brain se grupează singură pe teme, fiecare cu numele și culoarea ei. Atingi o temă în
  legendă și celelalte se retrag; alegi un element și vezi cu ce e legat, iar „Show only its connections” lasă pe ecran doar
  vecinii lui.
- **Căutare în graf** și un meniu **Display**: numele și felurile de legături care se văd. Mărirea, micșorarea și încadrarea
  au butoane proprii, iar tastele + − 0 și săgețile fac același lucru.
- **O pagină goală propune modele** (notițe de ședință, listă de sarcini, plan de proiect și altele), cu un singur clic.

**Schimbat:**
- Lista, grila și graful sunt trei butoane vizibile, unul lângă altul; meniul de alături rămâne doar pentru sortare și filtre.
- Titlul, filele, lista, grila și graful pornesc de pe aceeași linie. Cartonașele din grilă sunt mai mari.
- În pagini, titlurile din text sunt mai mici decât titlul paginii, iar tabelele și butoanele de pictogramă stau pe linia textului.
- O pagină care începe cu propriul titlu nu îl mai arată de două ori, nici în rezumatul din listă.

### Rulările automatizărilor, în panoul de notificări — 24 decembrie 2026

**Schimbat:**
- **Mesajele care apar singure nu mai acoperă bara de chat.** O automatizare care s-a terminat, a eșuat sau te așteaptă,
  un rezultat nou în Inbox și o alertă de preț atinsă se văd în panoul de notificări, nu în colțul de jos. Aceeași
  automatizare eșuată de mai multe ori este un singur rând, cu numărul de ori și motivul.
- Pluginurile au `host.announce` pentru astfel de vești. În varianta comunității rămân mesajele de dinainte.

### Portofoliul, mai profesional și mai aerisit — 24 decembrie 2026

**Adăugat:**
- **Watchlist: 13 indicatori noi** (Ichimoku, SAR parabolic, Keltner, Hull, puncte pivot, ADX, Stochastic RSI, CCI, Williams %R,
  ROC, OBV, MFI, CMF), grupați pe Trend, Moment, Volatilitate, Volum și Niveluri, fiecare cu o explicație scurtă.
- **Watchlist: unelte noi în bara din stânga graficului**: măsurare (diferență, procent, bare, timp), poziție cu risc și
  câștig, canal, linie extinsă, alertă.
- **Watchlist: „Indicatori cheie”** sub grafic: opt cifre explicate și un verdict tehnic, cu detaliile la un clic.
- **Backtesting: raport complet.** Graficul scăderilor, statistici (Sharpe, Sortino, Calmar, factor de profit, cât a stat sub
  maxim), câștigul pe fiecare lună și o atenționare când sunt prea puține tranzacții ca să însemne ceva.
- **Research: fișa pe pagini.** Prezentare cu graficul prețului, puncte forte și la ce să fii atent, riscul unei zile;
  Fundamente grupate (evaluare, profitabilitate, creștere, sănătate, dividend); Tehnic, Derivate, Sezonalitate, Știri, Comunitate.
- **Research: două cereri noi pentru echipă**: „Comparativ” și „Ce urmează”.
- **Plan: profilul tău** (orizont, contribuție lunară, randament presupus, scădere acceptată), **unde merge următoarea
  contribuție** ca să revii la ținte fără să vinzi, **unde poți ajunge** în trei scenarii și, la obiective, suma lunară necesară.

**Schimbat:**
- **Titlurile de deasupra paginilor au dispărut**: numele din bara de sus spune pe ce pagină ești.
- Rezumatul planului stă într-un singur rând de cifre; rulările de backtest stau sub grafic, într-o listă compactă.
- „Pe scurt” din Dashboard arată doar ce s-a mișcat și cât de concentrat e portofoliul, fără să repete aceeași poziție.

**Reparat:**
- Un backtest nu mai cade cu „service 500” când sursa de prețuri dă o zi închisă puțin în afara maximului sau minimului ei.
- Randamentul dividendului și datoriile companiilor erau înmulțite cu 100 în Research (0,33% apărea ca 33%).

### Un design nou, mai simplu — 23 decembrie 2026

**Adăugat (Pro Mode):**
- **Tema Frost**, deschisă și închisă: fundal albastru ca sticla mată, foi albe (sau închise) peste el. Se alege din
  Settings → Appearance → Advanced → This device → Theme.
- **Lista „Details” în Activity**: ecranul, dosarul, browserul, rutinele, harta proiectului, ultimii pași și uneltele,
  fiecare pe un rând care se deschide pe loc.
- **Un singur buton lângă Chats** pentru căutare, filtre, ordine și grupare pe agenți.

**Schimbat (Pro Mode):**
- **Fereastra nu mai e transparentă**, nici mică, nici pe tot ecranul. Meniul din stânga are un efect de sticlă mată
  desenat, prin care nu se vede desktopul. (Window Translucency rămâne în Appearance, pentru cine îl vrea.)
- **Taburile atârnă de sus în jos.** Tabul ales are culoarea ramei și își arată numele întreg, cu fața agentului în față.
- **Conversațiile stau pe zile**: cele de azi, apoi Yesterday și Earlier, cu fața agentului și un semn când agentul lucrează
  sau te așteaptă. Proiectele au secțiunea lor.
- **Un agent are un singur nume peste tot**, cel pe care i l-ai dat („Analist cripto”, nu „analist-cripto”).
- **Cele trei butoane din dreapta sus deschid același panou.** Notifications, Activity și Menu sunt trei pagini pe aceeași
  foaie: alt buton schimbă pagina, același buton o închide.
- **Notificările sunt grupate**: ce te așteaptă, conversații și rutine, actualizări. Fiecare spune pe scurt ce s-a
  întâmplat, cele despre același lucru stau într-un singur rând, iar textul tehnic e sub „Details”.
- **Activity începe cu ce te așteaptă**, iar Project cu obiectivul. Ce e gol ocupă un singur rând.
- **Toate paginile au același titlu, aceleași margini și un singur buton colorat**: Library, Automations, Routines, Inbox,
  Board, Settings.
- **O conversație fără nume se numește „New chat”**, iar textele spun „Brain”, nu „Hermes”.
- **Bara de stare se deschide din colțul din dreapta jos** și ține tot ce era la baza meniului: calculatoarele, ce folosește
  conversația, versiunea, conectarea la Nous. Jos în stânga rămân doar numele tău și Settings, mai mari. Bara e cu 15% mai
  subțire.
- **Taburile rămân pe loc.** Brain ține un singur rând pentru toți agenții: conversația altui agent nu mai schimbă taburile
  deschise, iar numele proiectului stă la capătul rândului, unde nu le mai împinge. Tabul ales e cu 15% mai subțire.
- **O conversație nu mai apare de două ori în meniu** după ce o deschizi cu alt agent.
- **Linia dintre conversație și panoul din dreapta** se vede mai bine când fereastra nu are ramă.
- **Meniul numelui tău, jos în stânga, nu mai stă într-un chenar:** rândurile lui urcă direct în meniu, aliniate cu New chat,
  Automations și Library. Cât e deschis, sus rămân doar Brain și New chat; restul revine cum era când îl închizi.
- **În paginile din Library rămân doar liniuțele din dreapta.** Bara de derulare apare numai la paginile prea scurte pentru ele.
- **În conversația unei rutine se văd cuvintele tale**, nu și instrucțiunile tehnice pe care le adaugă aplicația.

**Reparat:**
- În meniu nu mai apar două rânduri alese deodată (de exemplu Library și Inbox).
- Stările „On”, „Succeeded” și „Failed” se citesc bine și în tema închisă.
- Bara de scris de pe Automations nu mai e strânsă când Pro Mode e oprit.
- Panoul din dreapta se deschide și într-o fereastră îngustă, iar taburile care nu încap se găsesc sub „+N”.
- Cu multe conversații deschise, tabul ales rămâne la vedere și după repornire. Rândul derulat cu mâna stă unde l-ai lăsat.
- Două boarduri care lucrează în același dosar rămân la același proiect. Înainte, la fiecare pornire apărea jos eroarea „folder already belongs to project”.
- **Fereastra nu mai are ramă colorată.** Meniul din stânga și panoul din dreapta merg drept de sus până jos. Rama se
  pornește din Settings → Appearance → „Frame around the window”.
- **Settings se deschide pe toată pagina,** lângă meniul din stânga, nu într-un card peste aplicație. Dacă meniul era
  ascuns, apare cât timp Settings e deschis.
- **Salutul de pe pagina de start urmează ora calculatorului,** în fusul lui orar, și se schimbă singur dacă fereastra rămâne deschisă.
  Întrebarea de sub el ține cont de ce se întâmplă: un chat care așteaptă răspuns, unul la lucru, prima prioritate a zilei, următoarea
  automatizare; altfel, una potrivită cu momentul zilei și cu ziua săptămânii.
- **Creierul pe tema deschisă are culori noi:** linii albastru-gri în loc de negru, cu punctele luminoase în arămiu. Tema închisă e neschimbată.
- **„Today’s top three” e cu o cincime mai compact** și stă puțin mai la dreapta.
- **Problemele serverelor MCP sunt la clopoțel,** cu View și Disable, nu într-o fereastră peste bara de chat. Rândul dispare când
  serverul răspunde din nou.
- **„Manage machines” și contul Nous stau în bara de jos a meniului.** „Sign in” se numește acum „Connect Nous”: leagă un cont
  Nous Research, opțional, și apare doar cât timp nu ai unul legat.
- **Teach a task, cu totul în Automations.** Cele două feluri de a-l învăța pe agent sunt butoane direct pe Teach a task. „Show me in the browser” deschide browserul în dreapta paginii, mai mare decât
  setările, cu Record lângă adresă. „Describe it” pornește modul de învățare chiar în bara de chat a paginii. Agentul învață
  într-o conversație separată; deasupra barei vezi cum merge și o poți deschide.
- **Automations pornește cu trei opțiuni mari** (Routine, Workflow, Teach a task) cât timp nu ai construit nimic. O ciornă goală
  se deschide din nou, nu se mai face alta la fiecare apăsare.
- În Automations, butoanele de sus sunt mai înalte, iar controalele de zoom stau pe verticală, în stânga.
- Notificările stau deasupra câmpului de scris, nu peste el.
- Clopoțelul și butonul de închidere nu mai apar de două ori în dreapta sus când deschizi o a doua conversație lângă o pagină.
- Bara de jos are un singur buton de închidere, cel din meniul din stânga. Când meniul e ascuns, butonul apare la capătul barei.
- Rezumatul din Activity așteaptă mai mult un model lent, iar dacă nu vine niciun răspuns, o spune în cuvinte simple.

### Meniul din stânga și panoul din dreapta — 21 decembrie 2026

**Adăugat (Pro Mode):**
- **Meniul din dreapta**, pe toată înălțimea, cu același aspect ca cel din stânga: Files, Browser, Terminal, Review,
  Side conversation (o conversație nouă lângă cea curentă), Project (Setup, Full Kanban) și Layout editor.

**Schimbat (Pro Mode):**
- **Cele trei linii deschid Activity**, iar butonul de panou deschide meniul din dreapta. Apăsate din nou, închid panoul.
- **Activity și Project sunt mai compacte**: text de mărimea istoricului din stânga, fără linii între secțiuni.
- **Files, Browser, Terminal și Review arată la fel**: același fundal ca al chatului, un singur rând sus, text de 13px,
  aceeași margine, fără linii. Se închid din tabul lor, iar meniul aduce în față ce e deja deschis.
- **Setările nu mai au bara din stânga.** Pagina principală e singurul meniu și are acum și secțiunea „How Brain works”
  (Chat, Workspace, Safety, Browser, Passwords, Memory, Voice, Messaging, Tools & Keys); din orice pagină te întorci
  din „Settings”, sus.
- **New chat stă pe aceeași linie** cu Automations, Library și Inbox, cu aceeași distanță între toate.
- **Chats se pliază** din săgeata din față, ca Pinned, iar opțiunile lui au iconița celor de la Projects.
- **Istoricul e mai mic și mai compact** decât restul meniului.
- **Fundalul meniului urmează tema aleasă**, cu un efect discret de sticlă; cu Window Translucency pe Sidebar se vede desktopul
  prin el.
- **Numele agentului nu mai plutește peste conversație.** Fața lui stă în tab, iar numele apare când pui mouse-ul pe ea.

**Reparat:**
- Butoanele din dreapta sus nu mai dispar când ai două conversații alăturate și revii dintr-o altă pagină, iar în Pro
  Mode nu mai apar de două ori.

### O interfață unitară — 21 decembrie 2026

**Schimbat (Pro Mode):**
- **Un singur set de iconițe**, cu același contur și aceeași mărime, în toată aplicația.
- **Taburile sunt doar text.** Tabul ales e mai luminos, puțin mai gros și are un punct în față; fără fundal și fără
  subliniere, la fel pe toate paginile.
- **Butoanele nu mai au fundal propriu**; el apare doar sub mouse, ca în meniul din stânga.
- **Dreapta sus sunt trei butoane:** clopoțelul, meniul cu trei linii și cel care deschide panoul din dreapta.
- **Panoul Project are un singur rând sus.** Overview este pagina proiectului; Setup și Full Kanban se deschid din
  meniul cu trei linii.
- **Panoul din dreapta nu mai are cutii.** Activity și Project sunt secțiuni pe același fundal, despărțite de linii
  subțiri, cu titlurile scrise la fel.
- **În meniul din stânga**, iconițele, fețele agenților și numele stau pe aceleași coloane.
- **Mesajele despre instalare vin la clopoțel**, nu peste chat: actualizările de pluginuri și spațiul puțin pe disc.
  Același mesaj de la mai mulți agenți apare o singură dată. Tot acolo vine și anunțul că aplicația nu s-a închis
  normal, cu Open logs și Get help.
- **Titlurile paginilor** încep toate în același loc, iar butoanele principale au aceeași culoare.

### O singură listă de chaturi în meniul din stânga — 21 decembrie 2026

**Schimbat (Pro Mode):**
- **„New chat” este un rând simplu**, fără fundal separat. La capăt a rămas doar săgeata, care deschide lista de agenți.
- **Doar două secțiuni: Pinned și Chats.** Chats arată istoricul într-o singură listă, cu cele mai noi sus; group
  chat-urile stau printre chaturi, după ultima activitate.
- **Gruparea după agent** e acum o opțiune în meniul „⋯” de lângă Chats și se ține minte.
- **„+” și „⋯” de lângă Chats** au forma și locul celor de la Projects. „+” pornește un chat, un group chat sau un
  agent nou.

### Meniul din stânga, simplificat — 21 decembrie 2026

**Schimbat (Pro Mode):**
- **Un singur scroll.** „New chat” rămâne sus, profilul jos, iar tot ce e între ele derulează ca o singură listă, până
  la ultimul agent. Meniul nu mai sare singur la agentul deschis.
- **Mai aerisit.** „New chat” nu mai arată tastele scurtăturii (scurtătura merge în continuare), iar titlurile Pinned,
  Group chats și Agents sunt mici, cu numărul scris simplu.
- **Un meniu „⋯” lângă Agents** strânge căutarea în chaturi, filtrele și „marchează tot ca citit”.
- **„This device” nu mai apare** cât timp ai un singur calculator și el răspunde; „+” pentru agent nou stă lângă Agents.
- **Grupurile de agenți pornesc închise** și țin minte ce ai deschis. Un grup închis arată dacă lucrează ceva în el.

**Reparat:**
- Textul agenților nu se mai vede pe sub titlul calculatorului.

### Pinned, Group chats și Agents în meniul Brain — 20 decembrie 2026

**Adăugat:**
- **„New chat” deschide meniul din stânga (Pro Mode)**, cu alegerea agentului la capăt, ca în interfața originală.
- **Pinned, Group chats și Agents** stau în meniu, sub proiecte, cu tot ce fac în original: căutare, filtre, marcat ca
  citit, fixare prin tragere, meniurile rândurilor, chaturile fiecărui agent.
- **Chatul nou arată cu cine vorbești:** fața și numele agentului ales. Agentul implicit păstrează pagina de start.

**Schimbat:**
- Secțiunea „Chats” din meniul Brain a dispărut: chaturile stau acum sub agentul lor.

### Dashboard-ul zilei pe pagina de start — 20 decembrie 2026

**Adăugat:**
- **Dashboard-ul zilei (Pro Mode).** În Settings → Appearance, sub Pro Mode, „Day dashboard” pune pe pagina de start
  ziua ta, în locul creierului și al salutului. Cele mai importante trei lucruri stau sus, pe trei
  rânduri mari numerotate, cu cea la care ai ajuns evidențiată; restul listei vine dedesubt și doar ea derulează. Scrii și apeși Enter, bifezi, dai clic pe text ca să-l schimbi, tragi un
  rând mai sus sau îl fixezi sus cu săgeata. A doua zi dispar cele bifate, iar cele neterminate rămân în ordine.
- **Ora, progresul și ce se întâmplă acum.** Ora și data, un inel cu cât ai terminat din ziua de azi și
  „Live overview”, cu cifre și o cronologie: chaturile care te așteaptă, cele care lucrează, cele terminate și necitite, plus următoarea rutină
  programată. Un clic deschide chatul sau rutinele.
- **„Brain & greeting”**, butonul care pornește sau oprește creierul, galaxiile și salutul. Pe pagină e mereu doar
  unul dintre cele două: când pornești unul, celălalt îi face loc.

### Antet strâns după lățime, butoane mai mici, chatul Kanban ca în Home — 2 decembrie 2026

**Reparat:**
- **Antetul Studio nu mai taie butoane când îl îngustezi sau deschizi panoul din dreapta.** Înainte, numele
  locurilor și cuvintele de pe butoane se ascundeau la lățimi fixe, fără să țină cont de ce conține rândul
  (numele proiectului, un număr pe buton, pagina din față). Acum aplicația măsoară rândul și strânge treptat:
  mai întâi cuvintele de pe „Gata, mergi la…”, apoi cele de pe butoanele paginii, apoi numele locurilor, apoi
  numele proiectului (rămâne doar punctul lui). Când e din nou loc, le redă pe rând. Verificat pe un layout real
  la lățimi între 1100 și 340 px.

**Schimbat:**
- **Butoanele din rândul Whiteboard și Data sunt mai mici:** o iconiță și un cuvânt scurt („Run 3”, „Group”,
  „Find”, „Chart”), cu numărătoarea unde e cazul; „Suggestions” e o iconiță cu număr. Textul întreg e în
  tooltip. Grupul de butoane Whiteboard are 234 px în loc de 400.
- **Zona Lucru:** „Kanban” e acum un buton cu text, lângă „Automatizări”, despărțit printr-o linie de „Card nou”.
- **Distanța dintre „⋯” și butonul panoului din dreapta e pe jumătate** (24 px în loc de 48) pe toate paginile
  care își desenează propriul antet.
- **Chatul Kanban:** bara de scris e un singur rând subțire, ca în Home (aceeași culoare, margine, colț și
  umbră), cu microfon pentru dictare și butonul rotund de trimitere. Alegerea cui răspunde („To: Best agent
  (auto)” sau un agent) stă discret deasupra barei.
- **„Room notes” e un buton mic în antetul canalului**, între „general” și avatarele membrilor, cu numărul
  celor care te așteaptă; notițele se deschid într-o fereastră și nu mai împing conversația în jos.

### Studio: patru locuri, un singur rând de antet — 1 decembrie 2026

**Schimbat:**
- **Patru locuri în loc de cinci:** Acasă, Idee, Lucru, Rezultate. Automatizările au intrat în Lucru: butonul
  „⚡ Automatizări” din rândul de filtre le arată lângă board, cu ce le pornește și cum a mers ultima rulare.
  „Deschide editorul” duce în Workflows, iar „Înapoi” te întoarce. Un proiect lăsat la pasul Automatizări se
  deschide la Lucru, iar adresele vechi ale tabului duc tot acolo, cu automatizările deschise.
- **Un singur rând de antet.** Rândul paginii din față (tabla la Idee, raportul la Rezultate) intră în rândul
  Studio, după locuri. Fiecare păstrează o acțiune principală și un „⋯”: la Idee, „Grupează notițele” și
  „Sugestii”; la Rezultate, „Găsește povestea” și „+ Grafic”. Exportul, legăturile și setările stau în „⋯”.
- **Meniul proiectului e singura listă de alegere.** Pe lângă proiecte și Proiect nou, are acum
  Redenumește, Fă raport, Salvează în Bibliotecă și Șterge proiectul. Ștergerea scoate proiectul din Studio,
  iar board-ul Kanban, tabla, raportul și automatizările lui rămân în paginile lor.
- **Fiecare proiect are tabla lui și raportul lui.** Când schimbi proiectul, se schimbă și tabla și raportul.
  Primul proiect deschis preia tabla și raportul deschise atunci, iar unul nou le primește pe ale lui, cu
  numele proiectului. Deschise singure, Whiteboard și Data își păstrează lista lor de table și rapoarte.

- **Data, varianta Brain** (`brain-plugins/data/`): o copie a plugin-ului Adolanium/hermes-data (licență MIT),
  modificată pentru Brain. Acțiunile paginii stau în rândul din antet, iar în Studio în rândul Studio, cu raportul
  care urmează proiectul deschis. Bara de jos e bara de chat a aplicației (atașamente, mod de aprobare, dictare),
  fundalul urmează tema, iar Undo/Redo sunt săgețile din bara de sus. Se instalează cu
  `hermes plugins install catalin-1993/hermes-agent/brain-plugins/data`.
- **Whiteboard, varianta Brain** (`brain-plugins/whiteboard/`): în Studio nu mai are lista lui de table, ci
  urmează proiectul deschis, iar exportul, legarea de chat și setările stau într-un „⋯”. Săgețile din bara de
  sus sunt Undo/Redo doar cât tabla e pe ecran, și tot atunci răspund scurtăturile ei de tastatură
  (N, P, Backspace, Cmd+Z…), nu și când ești pe alt tab.

**Eliminat:**
- Meniul „⋯ Instrumente” din antet. Kanban complet se deschide din zona Lucru, Workflows din panoul
  automatizărilor, Biblioteca de pe Acasă. Tabla și Data sunt chiar pașii Idee și Rezultate.

### Studio: un singur dashboard, cu zona Lucru — 1 decembrie 2026

**Adăugat:**
- **Dashboard-ul proiectului** e acum pagina principală din Studio: cifrele proiectului (în lucru, blocate,
  de verificat, terminate, automatizări care pornesc singure), „Te așteaptă” cu acțiunea pe loc, lucrul pe
  cinci benzi, graficele (carduri terminate pe zi, rulările din ultimele 7 zile), ideea, automatizările,
  agenții (cine lucrează, cine e blocat) și Biblioteca proiectului.
- **„+ Idee”** în antet și câmpul din secțiunea Ideea: o idee devine un card „de sortat” pe board-ul
  proiectului.
- **Zona Lucru**: board-ul pe cinci benzi, cu filtre (blocate, de verificat, pe agent) și un panou pentru
  cardul ales. Acolo răspunzi la întrebarea unui agent (cardul se întoarce la lucru), aprobi un card sau îl
  trimiți înapoi cu o notă, vezi activitatea și „Automatizează asta”. „Card nou” adaugă un card gata de lucru.
- **Instrumentele complete** (Tabla, Board, Workflows, Data, Bibliotecă) se deschid din meniul „⋯” al
  antetului, peste locul unde ești, iar „Înapoi” te întoarce acolo.
- **Un singur rând de antet**, fără dubluri: proiectul, Acasă și cei patru pași (cu ✓ pe pașii făcuți),
  acțiunea pasului curent („Gata, mergi la…”, „Fă raport”, „Salvează în Bibliotecă”) și „⋯”. Numele nu mai
  sunt tăiate: pe o fereastră îngustă rămân doar iconițele, cu numele la hover. Bara proiectului de sub
  antet a dispărut.
- **Rezultatele de pe dashboard** sunt bare mici și cifre, nu grafice mari; fără carduri terminate, o
  propoziție în loc de un grafic gol.

**Reparat:**
- Pagina Workflows, desenată în Studio sau într-un panou alăturat, avea bara de sus întinsă pe jumătate de
  pagină; acum e un singur rând deasupra pânzei.

**Schimbat:**
- Biblioteca nu mai e un tab, ci un instrument din antet. Zonele Idee, Automatizări și Rezultate arată încă
  pagina pluginului, până își primesc zona lor.

### Studio: de la card la automatizare, la raport și în Bibliotecă — 30 noiembrie 2026

**Adăugat:**
- **„Automatizează asta”** în meniul „…” al unui card Kanban (cât timp Workflows e pornit). Face un workflow
  cu numele cardului, pornit de mână, al cărui pas de agent face ce scrie pe card, și îl deschide.
- **„Fă raport”** pe tabul Rezultate din Studio: Hermes face în Data un raport din cardurile terminate ale
  proiectului (ce card, cine, când, ce a ieșit). Are nevoie de cel puțin două carduri terminate.
- **„Salvează în Bibliotecă”** pe tabul Rezultate: proiectul primește un dosar în Bibliotecă, cu rezumatul
  lui și cu câte o pagină pentru raport și pentru tablă, pe care le completează Hermes (îți cere voie la
  fiecare scriere).
- **„Tablă”** în „Creează cu Hermes” din Bibliotecă, cât timp Whiteboard e pornit.

### Home: galaxiile se mișcă, creierul stă; zoom-ul revine singur — 30 noiembrie 2026

**Schimbat:**
- **La mișcarea mouse-ului se înclină doar galaxiile de memorii.** Creierul abia se mișcă.
- **Liniile dintre memorii**, la hover pe un grup, sunt mai subțiri și mai discrete. Cele slabe nu mai apar,
  așa că punctele rămân în față.
- **Zoom-ul e mai simplu:** ții apăsat pe o memorie și se apropie de ea, care rămâne exact sub cursor. Când
  eliberezi, vederea revine singură. Tragerea constelației revine și ea la eliberare. Un click simplu nu mai
  face zoom, deci nu mai rămâi blocat într-un zoom.

### Studio: proiecte, ghidul „Proiect nou” și „Te așteaptă” — 30 noiembrie 2026

**Adăugat:**
- **Proiecte în Studio.** Butonul „Proiect nou” cere un nume, ce vrei să obții și o culoare. Proiectul
  primește board-ul lui Kanban și te duce direct la primul pas, tabla de idei.
- **Selectorul de proiect**, în stânga taburilor: alegi proiectul, iar tabul Lucru deschide direct
  board-ul lui, fără să mai treci prin lista de proiecte din Kanban.
- **Bara proiectului**, deasupra fiecărui pas: proiectul, „Pasul 2 din 4” și cei patru pași, cu ✓ la cei
  terminați. Pe pasul la care ai ajuns, butonul „Gata, mergi la …” mută proiectul mai departe.
- **Acasă** arată acum ce te așteaptă (carduri blocate sau de verificat din proiectele tale și
  automatizări oprite la aprobarea ta) și proiectele tale, fiecare deschis la pasul la care ai rămas.
  „Cum merge” apare doar cât timp nu ai niciun proiect.

### Studio: ideea, lucrul, automatizările și rezultatele într-un singur loc — 30 noiembrie 2026

**Adăugat:**
- **Studio**, un singur buton în meniul din stânga. Taburile lui sunt Acasă, Idee (Whiteboard), Lucru
  (Kanban), Automatizări (Workflows), Rezultate (Data) și Bibliotecă. Fiecare tab arată pagina pluginului
  respectiv, neschimbată.
- **Acasă** arată pașii unui proiect, de la idee la rezultat, și butonul „Începe cu o idee”. Un pas al
  cărui plugin e oprit spune asta și te duce la butonul de pornire.
- Cât timp Studio e pornit, butoanele Whiteboard, Kanban, Workflows și Data dispar din meniu. Revin când
  oprești Studio. Un link către una dintre aceste pagini (de exemplu „Pin to board” din Data) deschide
  tabul ei din Studio.

### Library mai lină și mai organizată — 30 noiembrie 2026

**Îmbunătățit:**
- **Meniurile se deschid lin** în toată aplicația (până acum apăreau brusc): se ridică ușor din buton și
  dispar repede. Marginea lor e mai discretă, iar umbra e mai moale.
- **Meniul de blocuri („+” și „/”)** din pagini e mai simplu: doar iconița și numele, cu o evidențiere care
  alunecă de la un rând la altul. Lângă el apare un card cu o schiță a blocului, ce face și scurtătura lui.
- **Butoanele + și ⋮⋮** de lângă blocuri sunt cu aproximativ 13% mai discrete și apar lin.
- **Meniul ⋯ al unei pagini** e organizat pe secțiuni, ca în Notion, și are opțiuni noi: Full width, Small
  text, Duplicate, Copy as Markdown, lucrul cu Brain, Copy path pentru fișiere și, jos, numărul de cuvinte
  și data creării.
- **Tragerea elementelor** în Library: elementele trase se estompează, folderul în care le lași se ridică
  ușor, iar lângă cursor apare un card cu numele și numărul lor. Blocurile trase într-o pagină se așază pe o
  linie colorată.
- **Mai multe locuri primesc elemente trase:** tab-ul All le mută la nivelul de sus, tab-ul Favorites le
  marchează ca favorite, iar cât timp tragi ceva apare jos o zonă „Move to Trash”.
- **Bara cu liniuțe din dreapta, ca în chat, e acum și pe paginile din Library:** câte o liniuță pentru fiecare
  bloc. La hover vezi primul rând, iar la click pagina derulează lin până acolo. Liniuța activă urmărește
  derularea.

### Antetul Library stă sub bara de sus — 30 noiembrie 2026

**Schimbat:**
- **Titlul Library și butoanele Create with Brain și New** au ieșit din bara de sus și stau acum imediat sub
  ea, lipite de bară. Titlul e puțin mai mare, aliniat pe aceeași linie cu butoanele.

### Zoom-ul memoriilor curge și revine singur — 30 noiembrie 2026

**Îmbunătățit:**
- **Apăsarea lungă pe o memorie** (Home și graficul Memory din Library) zboară acum lin spre ea: viteza
  crește treptat, memoria vine spre centru, iar figura se înclină puțin spre ea. La eliberare, vederea revine
  singură, cu un mic recul, exact unde era înainte de apăsare.
- **Pe Home**, o trecere rapidă a mouse-ului peste creier și memorii înclină figura câteva grade, ca în Library.

**Reparat:**
- Apăsarea lungă pe un spațiu gol din graficul Library nu mai alunecă la nesfârșit într-o parte.

### Panourile de plugin din dreapta stau lângă panoul Brain — 30 noiembrie 2026

**Reparat:**
- **Panoul unui plugin pus în dreapta** (de exemplu Eye Of Hermes / God's Eye View) nu se mai așază lângă Review.
  Review se ascunde cu ⌘G doar pe sine, așa că grupul lui rămânea pe ecran cu panoul plugin-ului înăuntru: la
  deschiderea barei din dreapta apărea un glob de 900px lângă panoul Brain. Panoul plugin-ului devine acum un tab
  lângă Brain (și Files), fără să treacă în față.
- **Layouturile salvate** în care un astfel de panou a rămas blocat lângă Review se repară singure la următoarea
  pornire.

### Un șablon de layout nu mai mută coloana din dreapta în stânga — 28 noiembrie 2026

**Reparat:**
- **Șabloanele de layout** care nu numesc panourile din dreapta (de exemplu „Chat + Thoth”) nu le mai ascund ca
  tab-uri în spatele listei de sesiuni. Files, Review, Terminal și panoul Brain își păstrează partea lor: dacă
  șablonul nu are acolo nicio zonă, o deschid lângă chat.
- **Un panou de dreapta** adăugat când în dreapta nu e încă nimic își deschide propria coloană, în loc să devină
  un tab ascuns lângă conversație.

### Panoul Brain din dreapta revine lângă Files la fiecare pornire — 28 noiembrie 2026

**Reparat:**
- **Panoul Brain** (agentul sus, tab-urile Progress / Activity / Changes, „Catch me up”) nu mai rămâne pierdut ca
  tab ascuns lângă chat. Dacă un layout salvat l-a lăsat în zona din mijloc (o tragere din greșeală sau o pornire
  în care Files încă lipsea), aplicația îl pune la loc în coloana din dreapta, lângă Files, la următoarea pornire.
  În timpul unei sesiuni îl poți muta în continuare unde vrei.

### Graful memoriei din Library, redesenat ca o constelație, în stilul creierului de pe Home — 27 noiembrie 2026

**Schimbat:**
- **Nodurile** sunt stele: un miez luminos într-un halou moale. Cele mai legate primesc sclipirea caldă, chihlimbarie, a creierului de pe ecranul de început, iar cele slab legate stau mai în spate, estompate.
- **Legăturile** sunt filamente argintii fine, ușor curbate, cu o nuanță discretă după tip (Semantic, Temporal, Entity…).
- **Mișcarea:** impulsuri de lumină circulă pe filamente, iar constelația plutește și sclipește ușor. Stelele apar la deschidere din centru spre margini.
- **Hover:** legăturile nodului se aprind treptat, iar restul se estompează. Numele lui apare doar în cartonașul de lângă cursor, fără să se repete.
- **Etichetele** nu se mai suprapun una peste alta și rămân clare la orice zoom.
- **Legenda** de sub grafic folosește aceleași culori: argintiu → chihlimbar pentru few → many și liniile tipurilor de legătură.

**Performanță:** cât timp graful doar plutește, desenarea scade la 30 de cadre pe secundă și se oprește când graful nu se vede. Cu „Reduce motion” din macOS, graful se desenează o singură dată, nemișcat.

### Panoul Brain: iconița și numele urcă în banda de sus a ferestrei — 27 noiembrie 2026

**Schimbat:**
- **Iconița și numele „Brain”** stau acum pe un singur rând în banda de sus a ferestrei, deasupra panoului din dreapta, între butoanele din colț. Panoul începe direct cu tab-urile Progress / Activity / Changes, așa că rămâne mai mult loc pentru text.
- **Tab-urile Brain / Files** coboară pe un rând subțire sub bandă, ca banda să rămână liberă pentru iconiță.
- Un clic pe iconiță deschide, ca înainte, alegerea companionului.
- Când panoul nu e sus de tot sau e prea îngust, iconița rămâne în panou, ca înainte.

### Library: Memory ca a treia vedere lângă Grid/List, fără pagina Home — 27 noiembrie 2026

**Schimbat:**
- **Library se deschide din nou pe All.** Pagina Home și coloana ei de notițe au dispărut, notițele fiind deja în All.
- **Butonul Memory**, lângă Grid/List pe All, arată graful memoriei și memoria pe scurt în locul fișierelor. Butonul Grid/List te duce înapoi la fișiere, în vederea pe care o aveai.
- **Memory nu e ținut minte:** dacă pleci din All, intri într-un dosar, alegi o căutare salvată sau deschizi un fișier, revin fișierele. Fiecare fereastră Library are vederea ei.

### Whiteboard: rândul de sus în antetul paginii, bara de chat ca în aplicație, zoom vertical — 27 noiembrie 2026

**Schimbat:**
- **Rândul de sus:** selectorul de board și butoanele Group my notes, Suggestions, Export și Settings stau acum pe aceeași linie, în antetul panoului de lucru. Se opresc la marginea panoului din dreapta și nu mai acoperă butonul care îl deschide. Bara neagră de sub ele a dispărut.
- **Bara de chat:** e un singur rând subțire, ca în aplicație. Are **+** pentru atașare (Camera, Images, Files, Paste image, URL, Prompt snippets), alegerea permisiunilor (Safe / Full access) și microfonul.
- **Dictarea:** cât timp înregistrezi apar undele care urmăresc vocea și cronometrul, cu × (renunță), ✓ (pune cuvintele în bară) și săgeata (le pune și trimite).
- **Zoom:** stă vertical în colțul din dreapta jos, departe de bara de chat la orice lățime.

**Adăugat:**
- **Atașamentele** ajung la agentul whiteboard-ului: imaginile odată cu cererea, celelalte fișiere ca referințe.
- **Permisiuni:** în „Full access”, acțiunile care cer aprobare sunt aprobate; în „Safe” (implicit) sunt refuzate, ca înainte.
- **Transcrierea** se face prin backend-ul plugin-ului (`/api/plugins/whiteboard/transcribe`), cu aceeași funcție ca bara de chat.

### „More” rămâne jos; Whiteboard cu acțiunile în bara de sus și Undo/Redo pe săgeți — 26 noiembrie 2026

**Schimbat:**
- **Meniul din stânga:** când apeși pe „More”, elementele ascunse se deschid deasupra lui. „More” rămâne mereu jos, pe locul lui.

**Adăugat:**
- **O pagină poate prelua săgețile înapoi / înainte din bara de sus**, cât timp e deschisă (`claimHistoryArrows` în SDK-ul pentru plugin-uri). Când închizi pagina, săgețile merg din nou prin istoricul aplicației, ca până acum.
- **Whiteboard, varianta Brain** (`brain-plugins/whiteboard/`): o copie a plugin-ului Adolanium/hermes-whiteboard (licență MIT), modificată pentru Brain.
  - Run, Group my notes, Suggestions, Export și Settings stau în bara de sus a aplicației, lângă butonul panoului din dreapta.
  - Butoanele Undo și Redo au dispărut. Pe pagina Whiteboard, săgețile înapoi / înainte fac Undo / Redo, cu numele lor la hover. Cmd+Z merge în continuare.
  - Bara de jos arată ca bara de chat a aplicației: aceeași culoare, margine, colțuri și umbră. Any shape / Route / Columns / Map stau discret deasupra ei.
  - Fundalul tablei urmează tema aplicației, cu o rețea fină de puncte în culoarea textului temei.
  - Se instalează de pe laptop cu `hermes plugins install catalin-1993/hermes-agent/brain-plugins/whiteboard`.
  - Codul Python al plugin-ului rămâne cel al autorului, așa că verificările de stil ale proiectului îl ocolesc.

### Interfață mai compactă: folderul de lucru în meniul +, panoul din dreapta mai lat și mai aerisit — 26 noiembrie 2026

**Schimbat:**
- **Meniul +:** am scos rândul „Folder”, care deschidea același selector ca „Files”. Sub Camera / Images / Files / Library apare acum „Working folder”, cu numele folderului activ. Din el schimbi proiectul, deschizi alt folder sau copiezi / arăți folderul curent. Butonul cu folderul de sub bara de scris dispare cât timp Pro Mode e pornit.
- **Teach a task:** bulina de la „Show me in the browser” e roșie. Butonul „Record” din browser are acum bulina roșie pe un fundal neutru.
- **Întrebările tale din chat** au exact culoarea barei de scris, pe orice temă (luminoasă, întunecată sau alt skin). Se schimbă automat împreună cu tema, inclusiv când e pornită transparența ferestrei (glass). Au și aceeași margine fină ca bara.
- **Panoul din dreapta** se poate trage mult mai lat, până la aproximativ jumătate din fereastră.
- **Avatarul din panou** (Brain, poza de profil sau un animal) se schimbă doar în panou. Animalul care plutește pe ecran rămâne cel din Settings → Appearance → Pet, exact ca până acum.
  - Dacă alegi în panou chiar animalul activ din Settings, în panou apare animat.
  - Altfel apare imaginea lui.
- **Panoul Pro e mai compact:**
  - avatarul e mai mic și mai sus;
  - textul „Waiting for you” și butonul Stop din panou au dispărut (Stop rămâne la bara de scris);
  - filele Progress / Activity / Changes sunt o bară subțire, cu iconița lângă text.
- **Changes** are un singur rând: All files (primul), Uncommitted, Branch, Last turn. Nu mai sunt două bare separate.
- **Activity → Doing now** descrie pașii în cuvinte simple, la timpul potrivit. De exemplu, „Reading notes.md” cât lucrează și „Read notes.md” după. Comenzile din terminal sunt explicate după ce fac: „Ran the tests”, „Sent the changes to GitHub”, „Checked what changed in the project”.

### Chat mai ordonat: „Structured chat”, aceeași culoare la bară și la întrebări, bula ta mutată — 24 noiembrie 2026

**Adăugat:**
- **Settings → Appearance → Chat display → „Structured chat”** (oprit implicit). Când îl pornești, răspunsurile se afișează ca un document scurt:
  - **Spațiu:** mai mult aer între paragrafe.
  - **Titluri:** mai mari, cu o linie fină dedesubt.
  - **Liste:** cu buline și numere colorate.
  - **Tabele:** încadrate, cu antet și rânduri alternante.
  - **Note și citate:** în casete cu margine colorată.
  - **Gândirea și uneltele:** stau în carduri compacte, deasupra răspunsului.
  - **Întrebările agentului:** au un contur colorat, ca să le observi.

  Se schimbă doar afișarea. Agentul gândește și răspunde exact ca înainte.

**Schimbat:**
- **Aceeași culoare peste tot:** bara de scris, butonul „Open folder” de sub ea și întrebările tale din chat au acum exact aceeași culoare, mereu, inclusiv când derulezi conversația în sus. Când transparența ferenestrei (glass) e pornită, regulile ei rămân neschimbate.
- **Întrebarea ta din chat** pornește cu aproximativ 2 cm mai la dreapta decât textul răspunsului și iese cu aproximativ jumătate de centimetru peste marginea lui dreaptă.

### Brain fără cerc și cu o față mai naturală — 24 noiembrie 2026

**Schimbat:**
- **Avatarul Brain nu mai are cerc în jur.** Plutește direct pe panou, iar aura e mai discretă.
- **Fața e mai naturală.**
  - Ochii sunt luminițe moi cu un mic reflex, așezate în perspectivă pe partea din față a creierului: ochiul apropiat e mai mare, cel îndepărtat mai mic.
  - Stelele sunt acum sclipiri fine, cu raze subțiri, ca în imaginea proiectului.
  - Semnalele de pe rețea sunt mai subțiri.

### Avatarul Brain, refăcut după imaginea proiectului — 24 noiembrie 2026

**Schimbat:**
- **Brain pornește acum de la imaginea proiectului**: creierul înstelat, alb pe negru, din ecranul „Good evening”. Peste imagine s-au adăugat:
  - **Stelele** de pe creier sclipesc.
  - **Semnale de lumină** circulă pe rețeaua dintre stele.
  - **O strălucire** în forma creierului respiră lent.
  - **Creierul se apleacă puțin spre cursor.**
- **Personalitatea** vine din doi ochi făcuți din aceeași lumină. Clipesc, se uită după cursor și își schimbă expresia după agent:
  - când lucrează, ochii se îngustează și semnalele aleargă cu o lumină rece;
  - când gândește, se uită în sus;
  - când te așteaptă, dă din cap, cu o lumină caldă;
  - când ceva nu merge, se stinge și coboară;
  - când termină, ochii zâmbesc, iar Brain sare printre steluțe.
- Cercul din panoul din dreapta e acum negru adânc, ca fundalul imaginii.

### Brain, un animal nou premium, și ecranul agentului în panoul din dreapta — 24 noiembrie 2026

**Adăugat:**
- **Animal nou: „Brain”.** Un creier desenat vectorial, cu circumvoluțiuni, lumini și o aură colorată, mult mai detaliat decât celelalte animale. Respiră, plutește, clipește singur și urmărește cursorul cu ochii. Pe circumvoluțiuni circulă semnale luminoase. Își schimbă starea după agent:
  - când lucrează, semnalele merg mai repede, aura devine turcoaz și apare un punct care se rotește;
  - când gândește, aura devine albastră;
  - când te așteaptă, se înclină ușor, cu aura aurie;
  - când ceva nu merge, se stinge și se lasă în jos;
  - când termină, sare și apar steluțe.

  Dacă în sistem ai cerut mai puține animații, stă nemișcat.
- **Alegi tovarășul din panoul din dreapta.** Apasă pe avatar sau pe nume. Se deschide o listă cu Brain, poza de profil și animalele proiectului. Un animal ales aici devine animalul proiectului, deci se schimbă și cel care plutește peste fereastră. Implicit apare animalul proiectului dacă e pornit, altfel poza, altfel Brain (în locul literei „B”).
- **„What Brain sees” are acum ecranul agentului**, ca la boți. Activity are un comutator „Live”, oprit implicit. Pornit, arată o imagine mică a ecranului pe care e cursorul, actualizată la 4 secunde, doar cât timp fereastra e în față. Imaginea e doar pentru tine și nu se trimite agentului.
- **Butonul „Share screenshot”.** Pune o captură reală a ecranului în mesajul pe care îl scrii. Agentul o vede doar când trimiți mesajul. Dacă vederea live e oprită, aplicația te întreabă întâi printr-o fereastră a sistemului. Nu se trimite nimic automat la fiecare mesaj.

**Schimbat:**
- Avatarul din panoul din dreapta e puțin mai mic.
- Cardul cu pagina din browserul aplicației se numește acum „Browser page”.

### Culorile din dreapta, din nou corecte — 23 noiembrie 2026

**Reparat:**
- **Panoul Pro din dreapta are din nou fundalul în degrade**: mai deschis sus și mai închis jos, ca bara laterală. Panoul își picta propria culoare plată peste degrade. Acum e transparent, ca panoul Files. Când fereastra e îngustă și panoul plutește peste chat, are în continuare fundal opac.
- **Un browser sau o previzualizare deschisă între chat și bara din dreapta are bara de sus în culoarea chatului**, nu în culoarea barei din dreapta. Asta include fila zonei și bara cu adresa. Un browser ascuns în spatele filei Files nu schimbă culoarea barei din dreapta.

### HUD fără „repornirea” agentului; meniul din stânga peste butonul „Open folder” — 23 noiembrie 2026

**Reparat:**
- **HUD-ul nu mai repornește agentul.** Până acum, fiecare pornire a HUD-ului crea o fereastră nouă, care încărca aplicația de la zero: ecran de încărcare, conexiune nouă, conversația reluată. De aici senzația că agentul se oprește și pornește din nou, plus sacadarea.
  - Acum, când ieși din HUD, fereastra lui doar se ascunde, după ce salvează textul început. Fereastra principală revine și preia conversația, ca înainte.
  - Când pornești din nou HUD-ul, aceeași fereastră reapare imediat, deja conectată. Își reîncarcă textul și preia conversația înapoi, fără reîncărcare.
  - Doar prima pornire, după deschiderea aplicației, încarcă fereastra.
  - Cât timp HUD-ul e ascuns, nu mai urmărește jocurile pe tot ecranul și nici cursorul.
- **Meniul din stânga, deschis la trecerea mouse-ului, apare acum peste butonul „Open folder” / numele proiectului de sub caseta de scris**, nu dedesubt. Butonul rămâne în continuare deasupra barei de stare. Nimic altceva nu s-a schimbat.

### Panoul Pro, mai simplu: agentul sus și trei file — 23 noiembrie 2026

**Schimbat:**
- **Sus, centrat, agentul cu care vorbești:**
  - animalul de companie al proiectului, dacă îl ai activat (aleargă când agentul lucrează, așteaptă când e rândul tău); altfel, poza agentului sau inițiala lui;
  - dedesubt, numele, ce face în acel moment (de ex. „Edited pro-panel.tsx”) sau „Waiting for you”, și butonul **Stop** cât timp lucrează.
- **O bară cu trei iconițe și numele lor**, în loc de patru file plus sub-file:
  - **Progress:** o singură pagină, cu „Where we are” (cu **Catch me up** în același card), pașii agentului, tabla (făcut / acum / urmează / doar discutat / n-a mers) și **Project**, un card care se deschide cu Harta proiectului.
  - **Activity:** ce vede agentul (pagina din browserul aplicației), ce face pas cu pas, în cuvinte clare („Ran npx vitest…”, „Helper agent: Review the diff”, „Read skill frontend-design”), și **Using**: instrumentele și abilitățile folosite în conversație.
  - **Changes:** fișierele modificate, cu Commit și Push, și **All files**, două butoane în aceeași filă.
- Au dispărut din panou **Model** și **Context**, pentru că le ai deja jos, lângă caseta de scris.

**Reparat:**
- **Project și Catch me up dădeau „invalid parameters”.** Comenzile git (doar de citire) trimit acum și conversația deschisă, cum cere modul nou al aplicației. Fără o conversație deschisă, panoul îți spune să deschizi una, în loc să dea eroare.
- **„The board came back unreadable”.** Modelul are acum mult mai mult spațiu pentru răspuns. Un răspuns tăiat la jumătate e reparat și folosit, iar un răspuns de necitit e cerut încă o dată.
- **All files nu mai blochează panoul.** Te întorci la „Changed” cu un click, fără să repornești aplicația.
- **Pe ferestre foarte înguste**, unde coloana din dreapta plutește peste chat, panoul își pictează propriul fundal. Chatul nu se mai vede prin el, iar butoanele rămân în interiorul culorii.

### Panoul Pro se aliniază corect când fereastra nu e pe tot ecranul — 23 noiembrie 2026

**Reparat:**
- Când fereastra era mai mică decât ecranul, panoul Pro (Board, Brain, In-app browser…) ieșea cu ~30 px în stânga față de fundalul coloanei din dreapta. Se vedea o dungă unde culoarea din spate nu se potrivea cu chenarele. Acum panoul folosește aceleași lățimi ca Files și rămâne în coloana lui.
- Filele Board · Screen · Changes · Context se împart după lungimea fiecărui nume, ca să încapă întregi și pe o coloană îngustă. Rândul „No page open / Open browser” trece pe două rânduri când nu are loc.

### Pro Mode și panoul Pro din dreapta (Board · Screen · Changes · Context) — 23 noiembrie 2026

**Adăugat:**
- **Comutatorul Pro Mode**, în Settings, jos în meniul din stânga, în dreapta butoanelor Export / Import / Reset.
  - **Pornit** (implicit): ai tot ce a adăugat Brain:
    - plăcuțele și sarcinile din meniul „+”;
    - Context și Usage în meniul de modele, cu cercul contextului;
    - Identity în meniul de profil;
    - panoul Pro din dreapta;
    - meniul „⋯” din bara de sus.
  - **Oprit:** aceste părți arată ca în aplicația originală Hermes. Reparațiile de erori rămân active în ambele moduri.
- **Panoul Pro din dreapta**, ca primă filă lângă Files, cu patru file:
  - **Board**, cu două vederi:
    - **This chat:** „Where we are” (unde suntem și ce urmează), pașii agentului bifați pe culori, apoi tabla cu notițe: verde = făcut, albastru = acum, gri = urmează, mov = doar discutat, roșu = n-a mers. Tabla se rescrie singură când agentul termină de lucrat. Se mai poate actualiza și cu butonul ↻.
    - **Project:** Harta proiectului, cu ideea, etapele și progresul, deciziile cu dată, ramurile (în lucru, unite, neterminate, abandonate) și ce le lipsește, ideile parcate și ce n-a mers. Se scrie din istoricul git, din CHANGELOG și din README.
  - **Catch me up:** un buton mereu vizibil sus. Arată ce s-a întâmplat de la ultima vizită: un rezumat de 2–3 propoziții, apoi 3–6 puncte (făcut, în lucru, urmează, te așteaptă pe tine), fiecare cu o propoziție de explicație.
  - **Screen:** dacă Brain lucrează sau te așteaptă (cu buton **Stop**), pagina deschisă în browserul din aplicație și ultimele lui acțiuni.
  - **Changes:** fișierele modificate, diferențele și Undo, adică panoul de review existent, plus scurtătura „All files”.
  - **Context:** modelul, cât de plin e contextul, Tokens / Calls / Cost, instrumentele folosite în conversație și drumul spre abilități, memorie și conectori.
- **Bara de sus, mai simplă (în Pro):** Layout editor, HUD și inversarea panourilor intră într-un singur meniu „⋯”. Notificările și butonul panoului din dreapta rămân la vedere.

**Reparat:** butoanele noi (Compact, Record, Update, Catch me up) își arată explicația în tooltip-ul aplicației, nu în cel nativ al sistemului, ca restul aplicației.

**Cum funcționează în spate:** Tabla, Harta și Catch me up sunt scrise de un model printr-o cerere separată (`llm.oneshot`). Cererea nu intră în conversație și nu o încetinește. Rezultatele se păstrează pe acest calculator. Pentru Hartă se rulează doar comenzi git de citire, prin backend, care oricum refuză comenzile periculoase și ascunde parolele.

### Meniul de profil: secțiunea Identity — 23 noiembrie 2026

**Adăugat:**
- **Identity**, un rând nou în meniul de profil (click pe numele tău, stânga jos), sub Personalization și Capabilities. Deschide un submeniu cu două părți:
  - **Connected:** apar aici doar plugin-urile, conectorii sau instrumentele care îi dau agentului un **număr de telefon, un email, o adresă, un portofel (wallet) sau un cont social**. Orice instrument fără legătură cu identitatea nu apare aici. Până conectezi unul, scrie cum se umple secțiunea.
  - **Social profiles:** lipești linkul oricărui profil (Instagram, WhatsApp, Facebook, Messenger, Threads, X, LinkedIn, TikTok, YouTube, Telegram, GitHub, Discord, Reddit, Bluesky, Snapchat, Pinterest, Twitch sau orice site). Brain recunoaște platforma și arată numele contului (de ex. „Instagram @cata.lindau”). Un click deschide profilul, iar ✕ îl scoate.
  - Linkurile se salvează pe acest calculator, separat pentru fiecare profil. Sunt acceptate doar adrese web (http/https).
- Pentru plugin-uri: zona `PROFILE_IDENTITY_AREA` din SDK-ul desktop. Un plugin își înregistrează rândul cu tipul lui (phone, email, address, wallet, social) și un detaliu deja mascat (de ex. `+49 •••• 12`).

### Wake Word: „Hey Brain”, cu motorul sherpa — 22 noiembrie 2026

**Schimbat:**
- **Cuvântul de trezire e acum „Hey Brain”.** Alegerea automată a motorului pune pe primul loc **sherpa**, care recunoaște fraza scrisă ca text, fără antrenare.
  - La prima pornire descarcă un model mic (~17 MB, o singură dată).
  - În testele cu voci sintetice, „Hey Brain” a fost recunoscut de 9 ori din 12, fără nicio declanșare falsă (nici pe „hey bryan”, nici pe „the main train”).
  - Vechiul model „Hey Hermes” n-a fost recunoscut niciodată (0 din 12).
- Butonul Wake Word, comanda `/wake` și documentația arată acum „hey brain”.
- Fraza se poate schimba oricând cu `hermes config set wake_word.phrase "hey ..."`. Cu sherpa merge orice frază.

### „Teach a task” prin înregistrare în browser, meniuri mai simple — 22 noiembrie 2026

**Adăugat:**
- **Teach a task → Show me in the browser.** Se deschide browserul din aplicație, cu un buton roșu **Record** în dreapta sus.
  - Mergi pe pagina de unde începe sarcina, apeși Record și faci sarcina ca de obicei.
  - Hermes notează fiecare click, ce scrii în câmpuri, alegerile din liste, tastele Enter/Escape/Tab și fiecare pagină deschisă.
  - Cât timp înregistrează, bara arată timpul și numărul de pași, plus butonul **Stop**.
  - La Stop apare lista pașilor, ca s-o verifici. Îi dai un nume și apeși **Save routine**. Hermes o salvează ca abilitate (prin `/learn`), cu pașii exact cum i-ai făcut.
  - Când îi ceri rutina, Hermes o refă pas cu pas în același browser. Dacă un pas nu se mai potrivește cu pagina, se oprește și îți spune care pas, în loc să ghicească.
  - **Parolele nu se salvează niciodată:** pasul apare doar ca „secret”, iar la reluare Hermes ți-o cere (sau folosește o autentificare salvată).
- La **Usage**, în meniul de modele, există acum trei casete: **Tokens**, **Calls** (câte apeluri către model a făcut conversația) și **Cost**.

**Schimbat:**
- **Meniul „+”** e mai simplu, în stilul meniurilor native:
  - fără titlul „ATTACH” și fără liniile dintre grupuri;
  - toate rândurile au aceeași mărime de text și de iconiță;
  - „Work until done” și „Teach a task” nu mai au textul mărunt de sub ele;
  - **Teach a task** deschide două opțiuni: **Describe it** (`/learn`, ca până acum) și **Show me in the browser**;
  - agenții nu mai apar ca listă lungă, ci sub un singur rând **Agents**, care deschide lista la cerere.
- **Meniul de modele:** au dispărut liniile de deasupra și de sub **Thinking**, liniile dintre grupuri și linia de deasupra rândurilor Refresh / Custom / Edit models.

### Meniul „+” cu „Work until done” și „Teach a task”, meniuri mai ordonate — 22 noiembrie 2026

**Adăugat:**
- **Două rânduri noi în meniul „+” (Attach), sub plăcuțe:**
  - **Work until done** — pune `/goal` la începutul mesajului; scrii obiectivul, iar Hermes lucrează singur, de la un pas la altul, până îl atinge (progresul apare deasupra casetei de scris);
  - **Teach a task** — pune `/learn` la începutul mesajului; descrii un proces (sau un folder, o pagină, conversația asta) și Hermes îl salvează ca abilitate pe care o poate refolosi.
  - Ambele folosesc comenzi pe care Hermes le avea deja, după modelul din OpenMausBot; nu a fost nevoie de un plugin nou.

**Schimbat:**
- Plăcuțele Camera, Images, Files și Library nu mai au chenar și fundal; rămâne doar cercul din jurul iconiței, acum puțin mai mare.
- Meniul „+” are un titlu mic „ATTACH” și grupuri separate clar: plăcuțe, sarcini, apoi restul listei.
- În meniul de modele a dispărut linia de sub căutare; câmpul de căutare e acum o casetă rotunjită, discretă.

### Meniul „+”: Library funcționează din rândul de sus, plăcuțe mai compacte — 22 noiembrie 2026

**Reparat:**
- **Plăcuța Library din meniul „+” nu făcea nimic**, iar rândul „From Library…” rămânea separat în listă. Acum Library e doar în rândul de sus și deschide biblioteca, iar rândul separat a dispărut.

**Schimbat:**
- Plăcuțele Camera, Images, Files și Library sunt mai compacte (mai joase, cu iconițe puțin mai mici).

### Caseta de scris: cercul contextului, meniul de modele cu Context și Usage, meniul „+” cu plăcuțe și Cameră — 22 noiembrie 2026

**Adăugat:**
- **Un cerc mic în fața numelui modelului** (în caseta de scris) arată, în timp real, cât de plin e contextul conversației. Se umple pe măsură ce conversația crește; devine galben peste 75% și roșu peste 90%.
- **Meniul de modele are acum, sus, două secțiuni:**
  - **Context** — cercul mare, procentul, câți tokeni sunt folosiți din câți încap și o bară; butonul **Compact** rezumă contextul mai vechi ca să facă loc, în aceeași conversație (cu confirmare, ca în bara de jos);
  - **Usage** — tokenii consumați în conversația asta și costul ei; iar dacă providerul modelului are un plan cu limită (de ex. pe zi), apare și cât ai folosit din plan și când se resetează.
  - Lista de modele vine dedesubt, ca până acum. Meniul e puțin mai lat, ca să încapă totul aerisit.
- **Meniul „+” (Attach)** începe acum cu **patru plăcuțe pătrate: Camera, Images, Files și Library**, iar restul (Folder, Paste image, URL, Prompt snippets, agenții, pluginurile) vin sub ele, ca listă.
- **Camera:** deschide o fereastră cu imaginea live de la cameră și un buton „Take photo”; poza se atașează la mesaj, ca o imagine lipită. Prima dată macOS cere permisiunea pentru cameră.

### HUD: iconița Brain mereu în bara de meniu, widgetul mutabil, bara fixată în dreapta, design mai curat — 22 noiembrie 2026

**Schimbat:**
- **Iconița din bara de meniu e acum un creier (Brain) și stă acolo tot timpul cât rulează aplicația**, indiferent de forma HUD-ului. E monocromă, ca iconițele sistemului, și se adaptează la bara de meniu deschisă sau închisă.
  - Lângă ea apare un cuvânt scurt și un semn mic pe iconiță: **Working** (un punct care „respiră”), **Needs you** (punct plin) și, câteva secunde după răspuns, **Done** (bifă). Când agentul stă degeaba nu apare nimic, doar iconița. Fără emoji colorate, ca să fie discret.
  - Arată starea tuturor ferestrelor deschise (aplicație și HUD); dacă una te așteaptă, are prioritate.
  - Click pe iconiță: deschide bara (sau, dacă HUD-ul e închis, îl pornește). Click dreapta: Show/Open Brain bar, forma HUD-ului, Exit HUD.
- **Bara HUD e mai simplă:** fără conturul albastru la selectare sau la trecerea mouse-ului, fără inelul colorat care se rotea în jurul ei cât lucra agentul (starea se vede acum pe widget și pe iconiță) și cu o umbră mai discretă. Mutarea și redimensionarea barei funcționează ca înainte.
- **Widgetul de pe marginea ecranului:**
  - îl poți **muta în sus sau în jos**: ții apăsat pe el puțin (se „ridică” ușor) și apoi îl tragi; locul se ține minte;
  - când îl deschizi, bara apare **în colțul din dreapta sus**; dacă o muți sau o redimensionezi, data viitoare se deschide acolo, iar dacă o lași aproape de marginea din dreapta se lipește singură de ea;
  - mișcări mai fluide: tabul alunecă pe o singură curbă, bula cu răspunsul intră și iese lin (nu mai dispare brusc), punctele de stare apar cu o mică animație, iar cât lucrează agentul fața are un contur subțire care „respiră” în loc de un inel care se rotea;
  - în meniu, **Reset widget position** îl readuce la locul inițial.

**Adăugat:**
- **Forma „Pinned to the right”** (în meniul de click dreapta): bara HUD stă fixată pe partea dreaptă a ecranului, pe toată înălțimea. O poți face mai lată sau mai îngustă; se pune singură la loc lângă margine și își ține minte lățimea.
- Forma „Icon in the menu bar” se numește acum **„Only in the menu bar”**, pentru că iconița e acum prezentă în toate formele.

### HUD: bara ca în chat, meniu la click dreapta, widget pe marginea ecranului și iconiță în bara de meniu — 21 noiembrie 2026

**Schimbat:**
- **Bara HUD folosește acum microfonul din chat.** Butonul cu urechea („Hey Brain”) nu mai apare pe bară (rămâne în meniul microfonului), iar butonul **Reset** (săgeata înapoi) s-a mutat în meniul de click dreapta.

**Adăugat:**
- **Meniu la click dreapta pe bara HUD** (meniul nativ al sistemului, nu se taie niciodată): Cut/Copy/Paste, alegerea formei — **Floating bar**, **Widget at the screen edge**, **Icon in the menu bar** — plus **Reset position and size** și **Exit HUD**.
- **Widget pe marginea ecranului:** bara se strânge într-un tab mic lipit de marginea din dreapta, cu fața agentului (inel albastru care se rotește cât lucrează, punct galben când te așteaptă, verde când are răspuns nou) și un „+” pentru o conversație nouă. Un click deschide bara lângă tab; când mergi în altă parte, bara se strânge din nou în tab. Două opțiuni, în același meniu: **Show only on hover** (tabul stă ascuns după margine, cu o dungă subțire vizibilă, și iese când duci mouse-ul la margine) și **Pop up replies** (când agentul termină un răspuns, începutul lui apare într-o bulă lângă tab; un click pe bulă deschide conversația).
- **Iconiță în bara de meniu (lângă oră, baterie, Wi-Fi):** bara HUD dispare și rămâne doar o iconiță mică. Un click o deschide chiar sub iconiță; un click în altă parte o ascunde. Lângă iconiță apare un text mic cu emoji cât timp agentul lucrează: **🧠 Working…**, **✋ Needs you** când te așteaptă și, câteva secunde după răspuns, **✅ Done**. Click dreapta pe iconiță: Show Brain bar, schimbarea formei, Exit HUD.
- Forma aleasă se ține minte. Doar bara plutitoare își ține minte poziția și mărimea; celelalte forme se așază singure.

### Sincronizare cu Hermes Agent v0.23.2; versiunea reală în aplicație — 19 noiembrie 2026

**Adăugat (de la comunitate, v0.23.2):**
- toate reparațiile și funcțiile lansate de comunitate până la v0.23.2, printre care: **Settings ▸ Backup & Transfer**, pluginuri noi și actualizate în catalog, un singur ceas pentru memoria promptului pe sesiune, mesaje `/debug` care nu mai trimit textul logurilor, refuzuri explicate pentru adresele `@url` blocate;
- catalogul de pluginuri al comunității, la zi: pluginurile care cer v0.23.1 sau v0.23.2 se pot instala.

**Reparat:**
- **Versiunea afișată e acum cea reală.** Numărul versiunii vine din etichetele de lansare ale comunității (de ex. `v0.23.2`), pe care fork-ul nu le avea, așa că aplicația arăta `0.21.5` deși codul era mult mai nou, iar pluginurile din catalog care cer „≥ 0.23” refuzau instalarea. Acum, la fiecare update, Brain aduce de la comunitate etichetele de lansare pe care codul tău le conține deja (doar etichetele, fără alt cod). După primul update cu această versiune, aplicația arată `0.23.2+…`.

**Păstrat din Brain:** numele Brain în texte, rama proprie pentru widget-uri și previzualizări (cu accesul controlat la rețea), bara de proiect, Kanban, Library, Portofoliu și restul funcțiilor tale. Ramura `feat/local-voice` de pe Mac nu a fost atinsă.

### Bara de sus: săgeți lângă butonul sidebar, numele proiectului sus; butonul de folder sub caseta de scris — 19 noiembrie 2026

**Schimbat:**
- **Săgețile înapoi/înainte stau acum mereu imediat în dreapta butonului „Show/Hide sidebar”**, fie că meniul din stânga e deschis, fie închis. Au doar vârful (‹ ›), fără codiță.
- **Numele proiectului și butonul „Project hub” au urcat în bara de sus**, pe același rând cu săgețile și cu butonul barei din dreapta: numele imediat după taburi, „Project hub” în dreapta, lângă butonul barei din dreapta. Rândul separat de sub bara de sus a dispărut, așa că rămâne mai mult loc pentru conversație. Panoul Project hub se deschide în același loc ca înainte.
- **Butonul de folder (cel cu care alegi folderul la care lucrezi) stă acum sub caseta de scris, în stânga**, nu deasupra ei. Caseta de scris a rămas exact unde era. Butonul se vede mereu; bara de jos (Backend ready, versiune, cost…) apare în continuare doar când treci cu mouse-ul peste ea și e „întreruptă” în locul unde stă butonul, ca să nu se suprapună.

**Reparat:**
- **Crearea unui proiect fără folder ales** („New project” → Create, fără „Add folder”) dădea eroarea „The app and the backend are on different versions”. După sincronizarea cu comunitatea, serverul refuza parametrul Brain care cere crearea automată a folderului `~/Hermes Projects/<nume>`. Acum e acceptat.

### Bara laterală stânga se deschide când treci cu mouse-ul peste butonul „Show sidebar” — 8 noiembrie 2026

**Schimbat:**
- **Treci cu mouse-ul peste butonul „Show sidebar” (colțul stânga sus) și meniul din stânga se deschide imediat** (înainte trebuia să stai o secundă și jumătate pe buton). Cât timp ții mouse-ul pe buton sau pe meniu, rămâne deschis; când îl scoți de pe tot meniul, se închide singur.
- **Dacă apeși butonul, comportamentul e cel de până acum:** meniul se deschide și rămâne deschis.

### Chat: grafice colorate, meniul „⋯” cu Edit; cardul YouTube cu căutare și sugestii glisabile — 8 noiembrie 2026

**Schimbat:**
- **Graficele din chat au acum o culoare diferită pentru fiecare element** (felii de donut/pie, bare, linii): albastru, portocaliu, verde, roșu, mov, galben, cyan — în loc de nuanțe ale aceleiași culori. Fundalul rămâne cel al temei.
- **Butoanele „Full screen” și „Add to page” de pe grafice, diagrame și widget-uri au fost înlocuite cu un singur buton „⋯”**. Meniul lui are: **Full screen**, **Add to page** și **Edit** — Edit scrie în casetă „Change <titlul graficului>: ” ca să-i spui agentului direct ce să schimbe la acel grafic.
- **Cardul YouTube cu mai multe videoclipuri:** sugestiile de jos stau acum **pe un singur rând pe care îl glisezi stânga-dreapta** (cu trackpad-ul sau trăgând cu mouse-ul), iar agentul poate pune până la **16** sugestii (înainte 8; pentru muzică i se cer 8–12).

**Adăugat:**
- **Un buton discret de căutare (lupă) în cardul YouTube.** Scrii o melodie sau un artist și apeși Enter → se deschide căutarea pe YouTube. Dacă lipești un **link YouTube**, melodia pornește **direct în card** și apare prima în rând. Esc închide căutarea.

### Caseta de scris: bara de înregistrare ca în poză; modul „Full access” — 8 noiembrie 2026

**Schimbat:**
- **Bara care apare când apeși microfonul** nu mai stă deasupra textului. Acum **ia locul butoanelor din dreapta casetei**, ca în poză: **×** (renunță la înregistrare, textul rămâne cum era), **undele** care se mișcă după voce (cele mai noi în dreapta, puncte pentru restul), **timpul** (de ex. 1:42), **✓** (oprește și pune textul dictat în casetă) și **săgeata** (oprește, pune textul și trimite mesajul direct). Cât timp se transcrie, scrie „Transcribing” și butoanele așteaptă.
- **Modul de aprobare „Off” se numește acum „Full access”**, cu descrierea „Runs local actions without approval.”, **roșu** și cu un scut cu semn de exclamare (ca în poză), ca să se vadă clar că agentul lucrează fără să întrebe.

**Notă:** textul parțial care apărea în bara de sus în timpul dictării nu se mai vede separat; textul final ajunge în casetă la ✓ sau la trimitere.

### Bara laterală: butonul de opțiuni la „Projects”; Portofoliu: dashboardul se vede de la început — 7 noiembrie 2026

**Adăugat:**
- **Antetul „Projects” are acum același buton cu 3 linii ca „Sessions”**, mereu vizibil (estompat până treci cu mouse-ul), cu „+” apărând la hover, exact ca la Sessions. Meniul are: **New project**, **Open folder as project…**, **Collapse all / Expand all** (toate proiectele din listă) și **Project settings…** (Settings → Workspace). Toate sunt acțiuni care existau deja în aplicație.

**Schimbat:**
- **Dashboardul Portofoliului se afișează și fără nicio tranzacție:** valoarea totală, capitalul de start în numerar, alocarea și tabelul (gol) se văd de la început. Deasupra apare o notă scurtă cu ce să ceri echipei ca să pornească portofoliul simulat, în loc de ecranul gol de până acum.

**Reparat:** o dată de start lipsă (portofoliu nepornit) nu mai poate bloca pagina; se afișează „—”.

### Reparat: butonul Brain din Library nu mai dă „Could not create a new session” — 6 noiembrie 2026

**Ce se întâmpla:** de la versiunea comunității v0.23.0, serverul refuză o sesiune nouă dacă folderul de lucru trimis nu există pe disc („invalid params”). Chatul din dreapta, deschis cu butonul plutitor din Library, primea folderul implicit al aplicației, chiar dacă nu are nevoie de el, iar dacă folderul nu mai exista crearea eșua de fiecare dată.

**Reparat:**
- Când serverul refuză doar folderul, aplicația creează chatul încă o dată, fără folder (în folderul implicit al serverului). Merge pentru orice chat nou, nu doar în Library.
- Un refuz „invalid params” spune acum și **ce câmp** a fost refuzat și **de ce** (de exemplu „cwd: must be an absolute path to an existing directory”), ca o problemă viitoare să se vadă direct.

**Tehnic:** `session-create-request.ts` (`refusedCwd`, reîncercare o singură dată), `store/notifications.ts` (`refusalDetail`), cu teste.

### Sincronizare cu comunitatea: Hermes Agent v0.23.0 — 6 noiembrie 2026

**Adus de la comunitate (versiunea stabilă v0.23.0, 1.821 de modificări):**
- **Diagrame mult mai rapide în chat:** desenate cu Pele în loc de mermaid.js (3 MB mai puțin, fără blocaje la multe diagrame), inclusiv **formule matematice** în etichete. Cardul de diagramă Brain rămâne.
- **Capabilities → Plugins:** „Update all” și actualizare automată pentru pluginuri; **blocarea unei abilități (skill)** ca agentul să n-o poată modifica singur.
- **Kanban:** tablele se pot fixa ca tab-uri de comutare rapidă.
- **Bots / Group Chats:** camerele arată ca un chat obișnuit, cu starea fiecărui membru, un „lead” opțional, scop și notițe comune; joburile programate pot posta în camere; `message_agent` poate întreba mai mulți agenți deodată, cu un singur răspuns combinat.
- **Aprobări:** comenzile periculoase aprobate automat sunt explicate; caracterele ascunse din comenzi sunt arătate.
- **Gateway-uri:** toate rămân conectate, alegerea unuia e instantanee (fereastra „Switch to This device?” a dispărut); fiecare terminal ține de gateway-ul pe care a fost deschis.
- **Altele:** conectorii MCP arată ce rulează înainte de aprobare; o actualizare eșuată își arată rezultatul; „Web Access” spune la ce pas e; peste 750 de reparații în aplicație, gateway, CLI și agent; zeci de pluginuri noi în catalog.

**Păstrat de la Brain:** proiectele cu Project hub, Team și asistentul de agenți, Library, Portofoliul, Kanban-ul redesenat, butonul de aprobări lângă „+”, bara laterală și designul tău. Detaliile fiecărei decizii: `docs/brain/sincronizare.md`.

**Atenție:** proiectul comunității cere acum **Node.js 26** pentru a instala dependențele (`npm install`). Dacă pe calculatorul tău e o versiune mai veche, instalează Node 26 înainte de următoarea construire a aplicației.

### Proiecte: o singură listă în bara laterală, liste care se închid — 6 noiembrie 2026

**Schimbat:**
- **Bara laterală nu mai „intră” într-un proiect.** A dispărut vederea cu *Show projects / All projects / nume / istoric*. Totul se face din lista de proiecte: săgeata desfășoară conversațiile, numele deschide pagina proiectului. Dacă aplicația rămăsese în acea vedere, la pornire revine la listă. Cu ⌘K, „go to project” deschide acum pagina proiectului.

**Adăugat:**
- **Listele din cardurile proiectului se închid** cu o săgeată mică în colțul cardului: *Files & sources* (fișierele și notițele se văd acum direct pe card), *Trigger task* și *Team*. Butoanele de adăugare rămân, iar alegerea se ține minte. Listele lungi derulează în card.

### Proiecte: pagină ca în poză, bară laterală mai clară, fără dubluri în Sessions — 6 noiembrie 2026

**Schimbat:**
- **Sessions nu mai repetă conversațiile din proiecte.** O conversație listată sub proiectul ei în bara laterală nu mai apare și în Sessions. Rămân acolo cele fără proiect și cele dintr-un proiect ascuns sau filtrat, ca să nu se piardă nimic; căutarea le găsește pe toate.
- **Pagina proiectului:** un chat gol într-un proiect arată acum pagina lui: antet în stânga-sus (iconiță, nume, „Updated …”), lista **Recent** (titlu și oră/dată, cu linie sub fiecare; un click deschide conversația) și caseta de scris jos, cu designul de acum. Când începe conversația, pagina dispare și rămân bara proiectului și **Project hub**.
- **Coloana din dreapta** are cardurile din poză, iar **Project hub** le arată pe aceleași: **Instructions**, **Connectors**, **Files & sources** (*Upload* cu Files/Note și *Search web*), **Skills** (*Add* cu Browse/Create with Brain), **Trigger task**, **Website** și **Team**.
- **Bara laterală:** proiectul are caret în stânga numelui, la hover **⋯** și **conversație nouă**, iar conversațiile stau dedesubt, indentate, cu o iconiță de chat (stările „lucrează/așteaptă” se văd în continuare).

**Adăugat:**
- **Trigger task:** un task programat (oră, zi, luni) care rulează în folderul proiectului; cele ale proiectului apar pe card.

### Chatul Brain din Library: fără săritură de lățime, buton rotund, meniu „⋯” — 6 noiembrie 2026

**Reparat:**
- **Chatul nu se mai strânge după ce se deschide.** Un chat deschis lângă o pagină era înregistrat întâi ca panou obișnuit (lățime împărțită) și abia după aceea marcat „companion” (lățime fixă de 20rem, fără bara de taburi), așa că își schimba lățimea imediat după deschidere. Acum e marcat înainte să existe, deci apare direct la lățimea finală.

**Schimbat:**
- **Butonul plutitor** e un **disc rotund și simplu** (creierul Brain și un singur punct de accent), fără text și fără puls; la hover se ridică puțin.
- **Butoanele de sus ale chatului** sunt acum: un meniu **⋯** și **X** (închide chatul), lângă butoanele ferestrei. Meniul **⋯** are *Open as full chat* și, discret, **Agent settings…**, care deschide pagina Profiles direct pe agentul (profilul) în care rulează chatul (`/profiles?profile=<nume>`).

### Bara proiectului fără linie dedesubt — 5 noiembrie 2026

**Schimbat:** linia subțire de sub numele proiectului și butonul „Project hub” (de la un capăt la altul) a fost scoasă.

### Chatul Brain din dreapta nu se mai suprapune cu butoanele ferestrei — 5 noiembrie 2026

**Reparat:**
- Cu chatul Brain deschis în dreapta (de la butonul plutitor din Library), butoanele lui mici (*deschide ca chat întreg* și **X**) stăteau exact peste butoanele ferestrei din dreapta-sus (deschiderea barei laterale din dreapta, clopoțel, setări). Acum, când chatul ajunge sub butoanele ferestrei, ale lui se așază **imediat în stânga lor, pe același rând**; poziția se actualizează singură când bara laterală se deschide sau se închide ori când tragi de separator. Chatul pus în stânga rămâne ca înainte.

### Team: „New agent” cu asistentul în cinci pași, mereu disponibil — 5 noiembrie 2026

**Schimbat:** „New agent” din secțiunea Team a Project hub deschide acum **asistentul complet** (Identity → Model → Tools & integrations → Invocations → Knowledge, cu cardul agentului care se completează în dreapta și „Create Agent” sus), într-o fereastră mare peste chat. Înainte deschidea doar dialogul simplu de profil. Funcționează **cu pluginul Kanban oprit**.

**Cum:** am făcut o **copie** a asistentului din pluginul Kanban în aplicație (`app/agent-wizard/`), ca să nu mai depindă de el. Pașii care țin de Kanban (locul în echipă, buget lunar, program de check-in) apelează direct serverul; dacă un astfel de pas nu reușește, agentul e totuși creat și mesajul spune ce n-a mers. Pluginul Kanban își păstrează asistentul propriu, neatins, deci nu apar conflicte la sincronizare.

### Project hub: buton vizibil, panou opac — 5 noiembrie 2026

**Schimbat:** butonul „Project hub” din bara proiectului are acum un fundal propriu (stil „soft-fill”, cu inel cât timp panoul e deschis), nu doar un contur abia vizibil. **Panoul are fundal opac**, deci textul nu se mai amestecă cu imaginea din spate (de exemplu creierul din ecranul de start).

### Butonul Brain din Library, cu personalitate — 5 noiembrie 2026

**Schimbat:**
- **Butonul plutitor „Brain”** din colțul dreapta-jos al unei pagini nu mai e un cerc anonim, ci o **pastilă**: un disc cu accentul temei și creierul Brain, plus cuvântul „Brain”, pe un fond cu o nuanță fină de accent și o margine în aceeași culoare. Se vede clar și în tema deschisă, și în cea închisă.
- **Se simte viu, fără să deranjeze:** la deschiderea paginii „pulsează” de două ori, apoi rămâne liniștit; când pui mouse-ul pe el se ridică puțin și primește un halou; la apăsare se strânge ușor; are inel de focalizare pentru tastatură. Cine a cerut mai puțină mișcare nu vede animațiile.

### Proiecte ca în ChatGPT/Claude: chat real cu bară de proiect și „Project hub” — 5 noiembrie 2026

**Schimbat:**
- **Un clic pe numele unui proiect deschide un chat real în folderul lui** (caseta de scris normală, jos, cu „+”, model, agenți), nu o pagină separată. Asta repară și clicul pe un alt proiect din timp ce ești într-o conversație, și **prima întrebare care nu pleca** (vechea casetă a paginii doar o punea în chatul nou, fără s-o trimită). Istoricul conversațiilor nu mai e pe pagină, rămâne doar în bara din stânga.
- **Orice chat dintr-un proiect cu nume are sus o bară subțire:** numele proiectului (puțin mai mare decât un titlu de chat) și **un singur buton „Project hub”**, care deschide sau închide panoul din dreapta (Instructions, Connectors, Knowledge, Team). Panoul n-are titlu propriu, deci nu mai apare de două ori numele. Se deschide peste marginea din dreapta a chatului, ca să nu atingă bara cu fișiere.

**Adăugat (mereu activ, nu mai depinde de Kanban):**
- **Team în Project hub:** agenții tăi (lista de profiluri a aplicației, aceeași în orice proiect), un buton „Start a chat with …” pe fiecare, și „New agent”, care folosește dialogul existent de creare a profilului.
- **Rândurile „Agent: …” din meniul „+”** al oricărui chat (maximum 8), care scriu `@agent` în mesaj. Merg împreună cu pluginul Bots (pornit implicit).

**Scos (a rămas fără rost):** pagina separată a proiectului (`/project`), zona de extindere `project.hubSection` și secțiunea Team din pluginul Kanban. Pluginul Kanban e din nou identic cu cel din Hermes în această privință. Intrările de mai jos despre „pagina proiectului” și „Team în Project hub din Kanban” sunt înlocuite de aceasta.

**Tehnic:** `app/project/project-chat-dock.tsx` (bara + panoul, montat o dată în `ChatView`, trei rânduri în `app/chat/index.tsx`), `team-section.tsx`, `agent-menu-rows.tsx`, `store/project-hub.ts`; clicul din bara laterală folosește `startProjectChat`.

### Project hub: „Start a chat with …” pe fiecare agent din Team — 5 noiembrie 2026

**Adăugat:** fiecare agent din secțiunea Team are un buton care **deschide un chat nou în folderul proiectului, cu `@agent` deja scris** în mesaj. Refolosește exact pornirea de chat de pe pagina proiectului.

**Tehnic:** secțiunile contribuite în hub primesc acum contextul proiectului (`folder`, `projectId`, `startChat`) prin zona `project.hubSection`; Team din Kanban îl folosește. Am reparat și o eroare de tipuri într-un test din intrarea precedentă.

### Chat: agenții în meniul „+” — 5 noiembrie 2026

**Adăugat (cu plugin-ul Projects pornit):**
- **Meniul „+” (Add context) din chat are acum câte un rând pentru fiecare agent**, de forma „Agent: Setter”. Alegerea lui scrie `@setter` în mesaj. Cu pluginul Bots pornit, agentul principal înțelege mențiunea și îl poate întreba direct pe agentul respectiv (are deja unealta `message_agent`). Lista urmărește agenții: apare un agent nou imediat ce îl creezi (maximum 8 rânduri; agentul implicit nu apare, îl ai pe `@hermes`).

**Nu s-a schimbat nimic în nucleu:** rândurile folosesc punctul de extindere existent al casetei de scris (`composer.attachments`), din pluginul Kanban (`plugins/kanban/agent-menu.tsx`). Delegarea, discuția cu agenții și „cine lucrează” rămân cele din pluginul Bots, nemodificate.

### Proiecte: „Project hub” separat, pagina proiectului ca un chat, secțiunea Team — 5 noiembrie 2026

**Schimbat:**
- **Instructions, Connectors și Knowledge nu mai stau în bara din dreapta.** Au un **panou propriu, „Project hub”**, lângă pagina proiectului, cu același design și aceleași secțiuni pliabile. Se deschide și se închide din butonul „Project hub” din antet (și din × al panoului); starea se ține minte. Bara din dreapta (fișierele) a revenit exact cum era: butonul „Workspace” a dispărut de acolo, deci cele două nu se mai suprapun.
- **Pagina proiectului arată ca un chat:** numele și folderul rămân sus-stânga, dedesubt e istoricul conversațiilor, iar **caseta de scris e jos**, în locul ei obișnuit. Enter tot pornește o conversație în folderul proiectului.

**Adăugat:**
- **Secțiunea „Team” în Project hub** (cu plugin-ul Projects pornit): lista agenților tăi și butonul „New agent”, care deschide pagina de creare a agentului din Kanban.

**Tehnic:** punct de prindere nou, mic, în nucleu: zona `project.hubSection` (`app/routes.ts`, exportată în SDK) prin care un plugin își adaugă o secțiune în hub; Kanban își contribuie Team din `plugins/kanban/project-team.tsx`. Am scos `store/workspace-panel.ts`, `workspace-pane.tsx` și modificarea din `right-sidebar/index.tsx` (fișierul e din nou identic cu cel din Hermes) și cheia `rightSidebar.workspace`.

### Caietul lui Brain: memorie, curator, alte profiluri, Anulare și setări — 5 noiembrie 2026

**Adăugat:**
- **Pagina „Cum lucrează Brain”:** ce ține minte (câte notițe despre tine și proprii), **abilitățile pe care le-a învățat singur** (stare, de câte ori au fost folosite sau îmbunătățite) și **ce a făcut curatorul** — ce a arhivat, ce a îmbinat în alte abilități și de ce, plus verificările automate. Se citește din memorie, din folosirea abilităților și din rapoartele curatorului, fără model.
- **Alte profiluri:** conversațiile din celelalte profiluri apar acum în caiet, la **Profiluri › <numele profilului>**: câte o pagină pe conversație (cu „Profil: nume”, ce s-a decis, ce urmează) și o **privire de ansamblu** pe profil: deciziile, pașii deschiși și ce s-a vorbit. Pașii deschiși ai profilurilor intră și în „Ce urmează”.
- **Anulare:** butonul **What Brain wrote** (în bara caietului) arată ce a scris Brain, cu **Undo** pe fiecare: o pagină schimbată revine cum era, o pagină nouă este retrasă (și nu mai e refăcută).
- **Setări în aplicație:** *Settings › Memory & Context › Brain's notebook*: pornit/oprit, cât așteaptă înainte să scrie, câte conversații pe oră și pe zi, cea mai scurtă conversație care primește pagină și dacă include celelalte profiluri.

**Schimbat:**
- O rescriere care nu spune nimic nou nu mai e o modificare (nici versiune în istoric).

**Tehnic:** tabel `notebook_changes` (cu copia înlocuită), RPC `library.notebook_changes` / `library.notebook_undo`, `library.notebook.include_profiles`, `hermes_cli/library_notebook_work.py`.

### Library: două librării — a ta și Caietul lui Brain — 4 noiembrie 2026

**Adăugat:**
- **Două librării în Library.** Titlul „Library” are acum o listă mică: **My library** (a ta, ca până acum — Brain cere acordul tău pentru orice modificare) și **Brain's notebook** (caietul lui Brain). Pe o pagină deschisă, un buton mic lângă „Library ›” face aceeași schimbare. Alegerea se ține minte.
- **Caietul lui Brain se scrie singur, fără acord.** După ce o conversație stă 30 de minute fără mesaje, un model mic o rezumă și scrie: o pagină pentru fiecare **conversație** (pe luni), pentru fiecare **proiect** (stadiu, decizii cu motiv, ce urmează, întrebări deschise, jurnal) și pentru fiecare **temă**. Plus **Începe aici** (cuprins și ce s-a actualizat), **Ce urmează** (toți pașii deschiși) și **Despre tine**.
- **Aceeași formă pe toate paginile**, scrisă simplu: Pe scurt → Ce s-a decis → Ce urmează → Detalii. Titlurile sunt în limba în care scrii (română, engleză, germană, spaniolă, franceză).
- **Despre tine este memoria reală a lui Brain** (`MEMORY.md` și `USER.md`): ce schimbi sau ștergi acolo, Brain schimbă sau uită și el.
- **Tu ai ultimul cuvânt:** o pagină editată de tine nu mai e rescrisă (Brain adaugă doar o linie datată la sfârșit, sub „Brain's updates”); ce ștergi nu mai revine; toate paginile au istoric.
- **Butoane în caiet:** *Update now* și *Catch up on the last 30 days*.
- **Setări** (`config.yaml` › `library.notebook`): `enabled`, `min_idle_minutes`, `max_per_run`, `max_per_day`, `min_messages`; modelul se alege la `auxiliary.library_notebook`.

**Tehnic:** coloana `space` în `library_items` (`user` / `agent`; un element ține spațiul containerului lui, nimic nu se mută între ele); `hermes_cli/library_notebook*.py` (pagini cu cheie, scribul, oglinda memoriei); trei RPC-uri noi (`library.notebook_status`, `_ensure`, `_run`); rulează în ceasul orar al `hermes serve`.

### Proiecte: Knowledge cu fișiere de orice fel — 4 noiembrie 2026

**Adăugat:**
- **În secțiunea Knowledge din Workspace poți adăuga fișiere de orice tip** (PDF, Word, Excel, imagini, text…), **mai multe deodată**, cu butonul „Add files”. Fișierele sunt **copiate în folderul proiectului**, în `knowledge/`, deci proiectul le ține singur și le păstrează chiar dacă originalul se mută. Cât timp se copiază, apare „Adding 2 of 5…”; un fișier care nu merge nu le oprește pe celelalte (primești un mesaj pentru el). Dacă numele există deja, fișierul devine „raport 2.pdf” (nu se suprascrie nimic).
- **Fiecare fișier are un × pentru a-l scoate de pe raft** (local merge la coșul de gunoi, deci se poate recupera; pe un backend conectat se șterge).
- **Agentul știe de ele:** `.hermes.md` primește automat o trimitere cu numele fișierelor din `knowledge/` și cu pașii să le citească (pentru PDF și Office, cu abilitățile `pdf` și `microsoft-office`). Notițele rămân ca până acum și se pot combina cu fișierele.

**Schimbat:**
- „Add file” (care accepta doar text și îl transforma în notiță) a devenit „Add files” și copiază fișierul întreg; „Add note” rămâne pentru texte scurte.

**Tehnic:** `app/project/project-files.ts` (listare, copiere prin `/api/files/upload`, ștergere), `knowledgePointer`/`uniqueName` în `project-notes-model.ts`, toate cu teste.

### Proiecte: folder ales sau creat automat, Workspace în bara din dreapta — 4 noiembrie 2026

**Adăugat:**
- **Folderul proiectului e opțional la creare.** Poți alege tu folderul (sau mai multe), ca înainte. Dacă nu alegi nimic, proiectul își face **singur propriul folder**, `Hermes Projects/<nume>` în folderul tău de acasă (dacă numele e luat, devine „<nume> 2” ș.a.m.d.), iar dialogul îți spune asta. Folderul se creează în motorul agentului, deci merge la fel local și pe un backend conectat.
- **Buton nou „Workspace” în bara din dreapta** (lângă butoanele fișierelor) și în antetul paginii proiectului. Arată, pentru proiectul în care lucrezi, **Instructions, Connectors și Knowledge**. Fiecare secțiune e **strânsă la titlu** până o deschizi, iar ce ai deschis se ține minte. Un buton „Files” te întoarce la fișiere. Dacă folderul chatului nu aparține unui proiect, panoul spune asta.

**Schimbat:**
- **Pagina proiectului** e acum doar antet, caseta de start și conversațiile; Instrucțiunile, Conectorii și Knowledge s-au mutat în Workspace.
- **Caseta „Start a chat in …”** are acum suprafața casetei de scris din chat (același fundal, chenar, rază și stare la focalizare). Enter începe o conversație nouă în folderul proiectului, cu textul deja scris; acolo ai toate funcțiile casetei din chat.

**Tehnic:** `projects.create` primește `create_folder` (`make_default_folder` în `projects_db.py`, cu teste); `store/workspace-panel.ts` ține vederea Workspace și proiectul ei; secțiunile pliabile sunt în `app/project/workspace-sections.tsx`. Cele 4 texte noi (inclusiv cele două ale setării „Pin my last question”, rămase negăsite de testul de limbi la push-ul anterior) apar în engleză în celelalte limbi și sunt trecute în `overlay-gaps.json`.

### Library: fundal unitar, buton Brain plutitor, chat în dreapta, meniul „+” — 4 noiembrie 2026

**Schimbat:**
- **Fundalul paginii** are acum aceeași culoare ca antetul (Library › titlu · Ask · ★ · ⋮), fără diferență între sus și corp.
- **Butonul Brain** (lucrează cu Brain, alături) e un buton rotund plutitor în colțul dreapta-jos; dispare cât timp chatul e deschis. Paginile private cer întâi acordul, ca înainte.
- **Chatul Brain se deschide în dreapta** (înainte, în stânga). Setare nouă: *Settings ▸ Appearance ▸ Brain chat side* (stânga / dreapta).
- **Meniul „+” / „/”** (to-do, liste, tabele…) are fundal opac și e cu ~30% mai îngust; descrierile lungi trec pe al doilea rând.

**Reparat:**
- Antetul paginii (Ask, Brain, ★, ⋮) vibra stânga-dreapta la derulare rapidă în sus: zona de derulare nu mai transmite gestul către containerele de deasupra.

### Proiecte: pagină proprie pentru fiecare proiect, cu Instrucțiuni, Conectori și Knowledge — 3 noiembrie 2026

**Adăugat (cu plugin-ul Projects oprit, proiectele din bara laterală):**
- **Un clic pe numele unui proiect deschide pagina proiectului** (nu mai desfășoară o listă și nu mai duce la o a doua vedere cu butoane). Pagina are un antet simplu (pictogramă colorată, nume, folder), o casetă „Start a chat in …” (scrii, apeși Enter și se deschide o conversație nouă în folderul proiectului, cu textul deja scris), conversațiile recente ale proiectului și, în dreapta, trei secțiuni:
  - **Instructions** — cum lucrează agentul în acest proiect. Se salvează ca `.hermes.md` în folderul proiectului, fișier pe care Hermes îl citește deja în orice conversație pornită acolo.
  - **Connectors** — serviciile la care e conectat agentul, cu starea lor (On/Off) și un buton „Manage connectors”. **Atenție:** conectorii sunt ai întregului spațiu de lucru, nu ai unui singur proiect; asta e scris și pe pagină. Conectori doar pentru un proiect cer o schimbare în motorul agentului și nu sunt încă făcuți.
  - **Knowledge** — notițe doar pentru acest proiect (titlu + text), adăugate de mână sau dintr-un fișier text/markdown. Se salvează în `.hermes-knowledge.md`, iar `.hermes.md` primește automat o scurtă trimitere la ele, ca agentul să le citească atunci când sunt relevante.
- Săgeata de pe rândul proiectului strânge sau desfășoară conversațiile lui în listă, ca înainte; un proiect fără conversații arată „New session in …”.

**Schimbat:**
- **„New work tree” a intrat în meniul „⋯”** al proiectului (și în meniul de clic dreapta), nu mai e buton separat. Pe rând rămân „⋯” și „+”.
- **Pagina Projects (cu plugin-ul pornit)**: am scos din colțul stânga-sus cuvântul „Projects” cu numărul proiectelor și butonul „New project” din dreapta sus (le ai deja în pagină). Pictograma și numărul sunt acum lângă titlul „Projects” din pagină.

**Tehnic:** pagina e înregistrată ca rută contribuită `/project?id=…` (`app/project/`); modelul fișierelor e pur și testat (`project-notes-model.ts`). Instrucțiunile și knowledge se scriu cu aceleași funcții de fișiere ale aplicației (local sau pe backend-ul conectat).

### Setări: meniul din stânga are lățimea barei laterale, scurtătura de căutare apare la trecerea mouse-ului — 3 noiembrie 2026

**Schimbat:**
- **Meniul din stânga al Setărilor** (Model, Chat, Appearance, Workspace…) are acum **exact lățimea barei laterale din chat**, oricât ai tras-o de lată sau de îngustă, și același fundal (degradeul barei). Când deschizi Setările, coloana nu se mai micșorează și nu se mai mărește. Dacă bara laterală e ascunsă, meniul păstrează lățimea obișnuită.
- **Căsuța de căutare din Setări** arată implicit doar „Search”. **Scurtătura de tastatură (Ctrl K) apare doar când treci cu mouse-ul peste ea** (sau o selectezi de la tastatură); locul ei rămâne rezervat, deci căsuța nu „sare”.

**Tehnic:** `OverlayView` pune pe rădăcină `--overlay-rail-width` (măsurată live din bara laterală) cât timp pagina e pe tot ecranul; `shell-surfaces.css` o folosește pentru grila `[data-overlay-split]`, doar peste pragul la care aranjarea nu e pe o singură coloană.

### Projects: o singură listă în bara laterală, proiecte deschise direct în listă, clopoțel doar cu bara din dreapta — 3 noiembrie 2026

**Reparat:**
- **Cu plugin-ul Projects (fostul Kanban) pornit, lista „Projects” nu mai apare deloc în partea de jos a barei laterale** — nici când ești pe altă pagină (Library, New task etc.), nici când nu ești pe Projects. Proiectele se văd doar pe pagina Projects, deschisă din meniu. Nici lista de proiecte „de cod” nu reapare: sub meniu rămân doar sesiunile.
- **Cu plugin-ul oprit, un clic pe un proiect din listă îl deschide chiar acolo**, în listă: conversațiile lui se desfășoară dedesubt (încă un clic le strânge). Nu mai există a doua pagină cu doar „New work tree”, „⋯” și „Show projects”. Un proiect fără conversații arată dedesubt „New session in …”, ca să începi una.
- **Butoanele fiecărui proiect sunt pe rândul lui**, lângă „+”, aranjate la fel: ramură nouă (New work tree), meniul „⋯” (redenumire, culoare, ștergere…) și „+” (sesiune nouă). Apar când treci mouse-ul peste rând.

**Schimbat:**
- **Clopoțelul de notificări** din colțul din dreapta sus apare acum **doar cât bara laterală din dreapta e deschisă**. Cu bara închisă rămâne doar butonul care o deschide.

**Tehnic:** plugin-ul Projects păstrează doar un semnal fără desen în `sidebar.routeSection` (el oprește gruparea pe foldere); componenta `sidebar-projects.tsx` și starea `$projectsOpen` au fost șterse. `showsOnRightEdge` tratează clopoțelul ca pe celelalte butoane ale barei deschise.

### Chat: ultima întrebare nu mai rămâne fixată sus — 3 noiembrie 2026

**Schimbat:**
- **Întrebarea ta nu mai rămâne lipită de partea de sus a ecranului** când derulezi conversația cu agentul: acum stă la locul ei în pagină și se duce în sus odată cu restul mesajelor.
- **Fundalul balonului întrebării e puțin mai deschis** (cu un strop din culoarea textului), ca să se vadă bine față de răspuns. Setarea de transparență a balonului se aplică în continuare.

**Adăugat:**
- **Setare nouă: Settings → Appearance → Chat display → „Pin my last question at the top”.** Opțiunea nu exista. E **oprită implicit**; dacă o pornești, ultima întrebare rămâne fixată sus cât derulezi, ca înainte (iar fundalul ei revine la cel obișnuit).

**Tehnic:** `store/sticky-prompt.ts` (`$stickyPrompt`, cheia `hermes.desktop.stickyPrompt.v1`). `StickyHumanMessageContainer` e `sticky` doar cât opțiunea e pornită, altfel `relative`; decuparea textului de sub întrebarea fixată (`useStickyPromptClip`) rulează tot doar atunci.

### Bara laterală: „Projects” separat, deasupra sesiunilor — 3 noiembrie 2026

**Schimbat:**
- **Cât timp plugin-ul Projects (fostul Kanban) e oprit**, proiectele (folderele de cod) nu mai înlocuiesc lista de sesiuni. Sunt acum o secțiune de sine stătătoare, **„Projects” deasupra**, iar **„Sessions” dedesubt** rămâne mereu lista simplă a conversațiilor recente.
- Antetul „Projects” e construit ca cel de la „Sessions”: titlu (puțin mai gros) cu numărul și săgeata lângă el, iar în dreapta „+” (New project) pe aceeași linie. Dacă ai multe proiecte, lista lor derulează în interiorul secțiunii (maxim ~45% din înălțime), ca să rămână loc pentru sesiuni.
- „Home” (conversațiile care nu aparțin niciunui proiect) nu mai e un rând în listă: acele conversații sunt lista „Sessions”.
- Butonul „+” de la „Sessions” creează acum întotdeauna o conversație nouă (înainte, în modul „Projects”, crea un proiect).
- Când intri într-un proiect, bara laterală arată ca înainte (conținutul proiectului, cu „înapoi”). Cu plugin-ul Projects pornit, nimic nu se schimbă.

**Tehnic:** secțiune nouă `SidebarProjectsSection` (`projects-section.tsx`), care folosește aceleași rânduri de proiect ca până acum; `sessionsSectionHeader` numește doar lista simplă sau proiectul deschis.

### Setările pe tot ecranul, cu meniul în culorile barei laterale — 2 noiembrie 2026

**Schimbat:**
- **Când deschizi Setările, bara laterală din stânga** (New chat, Search, Scheduled jobs, Projects, Capabilities, sesiunile) **nu mai e afișată**: Setările ocupă tot ecranul.
- **Meniul Setărilor** (Model, Chat, Appearance, Workspace, Safety, Browser…) are acum **exact fundalul barei laterale din chat**: mai deschis sus, tot mai închis spre jos, fără linie de despărțire — doar schimbarea de culoare. Stă mai jos, sub butoanele ferestrei.
- **Pagina din dreapta** are același fundal ca zona de chat.
- Celelalte pagini (Command Center, Scheduled jobs, Profiles, Agents, Webhooks…) se deschid în continuare lângă bara laterală; Capabilities e neschimbat.

**Tehnic:** `OverlayView` primește `besideSidebar` (implicit `true`); Setările îl pun pe `false` și acoperă toată fereastra (`data-overlay-fullbleed`). În `shell-surfaces.css`, meniul unei astfel de pagini poartă degradeul barei laterale (`--theme-rail-top/bottom`, cu rezerva `--shell-rail-top/bottom`), iar pagina fundalul zonei de chat (`--shell-sheet-fill`). Bara de titlu nu mai păstrează colțul barei laterale cât timp Setările sunt deschise.

### Setările se deschid ca o pagină, lângă bara laterală — 2 noiembrie 2026

**Schimbat:**
- **Setările nu mai apar ca o fereastră separată peste aplicație** (cu fundal întunecat și colțuri rotunjite). Se deschid acum ca o pagină normală, imediat lângă bara laterală din stânga, care rămâne vizibilă — ca pagina Capabilities.
- **La fel și celelalte pagini care se deschideau „peste”**: Command Center, Scheduled jobs (Cron), Profiles, Agents, Webhooks, Star map și importul de sesiuni. Pagina Capabilities a rămas neschimbată.
- **Bara laterală stă deschisă**: dacă era strânsă când deschizi una dintre aceste pagini, se deschide singură (pe ecranele suficient de late). Din bara laterală poți sări oricând într-o conversație sau în altă pagină; butoanele din colțul ei (Sessions ⇄ Bots și cel de ascundere) rămân la locul lor.
- **Design mai curat**: meniul Setărilor are aceeași culoare ca pagina, despărțit doar de o linie fină, ca să nu pară o a doua bară întunecată. Butonul de căutare (Ctrl K) e acum în dreapta sus, lângă butonul de închidere, și nu mai acoperă traseul „Settings › …”.
- **X-ul și Esc** închid pagina și te întorc unde erai, ca înainte.

**Tehnic:** `OverlayView` se ancorează la marginea dreaptă a barei laterale (`useRailRight`, măsurată live, urmărește și redimensionarea), fără fundal și fără card; sub 768 px lățime ocupă tot ecranul. `TitlebarControls` păstrează clusterul din colțul barei laterale cât timp o astfel de pagină e deschisă.

### Projects: Chat nou, ca un chat de echipă (canal, fire, aprobări pe loc) — 3 noiembrie 2026

**Schimbat:**
- **În stânga**: canalul **#general** (toată echipa) și, sub „Direct messages”, câte o linie directă cu fiecare agent. Un punct roșu arată unde te așteaptă ceva. Lista veche „Conversations” a dispărut: conversațiile sunt acum fire în canal.
- **În mijloc**: fiecare task apare în canal ca un singur mesaj — primul mesaj al conversației — cu eticheta stării (Running, Review, Blocked…) și dedesubt **„N replies · last reply …”** cu avatarele celor care au răspuns. Antetul canalului arată membrii echipei.
- **Aprobări direct în chat**: o conversație care te așteaptă are un card colorat:
  - **Approve** / **Send back** pentru o cerere de aprobare;
  - **Answer in thread** pentru o întrebare;
  - **Unblock** pentru un task blocat;
  - plus „Details in Inbox”.
  Butoanele fac exact ce fac cele din Inbox (aceeași logică, mutată într-un singur loc) și notează decizia în Journal.
- **Panoul de fir în dreapta**: un clic pe „replies” deschide conversația întreagă în dreapta, cu o căsuță de răspuns. Dacă agentul ți-a pus o întrebare, răspunsul tău îl și repornește (ca „Answer” din Inbox).
- **„X and Y are working…”** deasupra căsuței de scris arată cine lucrează chiar acum. Dacă un răspuns întârzie sau te așteaptă pe tine, scrie asta.
- **Room notes** sus în canal: obiectivul proiectului (din Goals), ultimele 3 decizii din Journal și ce e deschis (câte te așteaptă, câte rulează, câte așteaptă să înceapă). Se strânge cu un clic; pe telefon pornește strâns.
- Întrebările către echipă merg, ca înainte, la agentul potrivit (cel numit cu @, altfel cel al cărui rol se potrivește, altfel liderul). Apar imediat ca fir nou, chiar înainte ca tabla să se reîmprospăteze.

**Tehnic:** acțiunile de decizie (răspuns, aprobare, trimitere înapoi, deblocare) sunt acum în `inbox-writes.ts`, folosite și de Inbox, și de Chat. Fișiere noi: `chat-room.tsx` și `chat-room-model.ts` (fire, „cine lucrează”, Room notes), cu teste.

### Bara laterală: un singur „Projects”, aliniat cu „Sessions” — 3 noiembrie 2026

**Schimbat:**
- **Pe pagina Projects** nu mai apare în bara laterală a doua listă de proiecte: pagina are deja lista ei, deci nu mai vezi „Projects” de două ori.
- **Pe celelalte pagini** (chat, setări etc.), cât timp plugin-ul Projects (fostul Kanban) e pornit, sus în bara laterală apare lista ta de proiecte. Un clic pe un proiect te duce direct în el, pe Overview. Gruparea veche a conversațiilor pe foldere de cod („Projects” din Hermes) nu mai apare; sub listă sunt doar conversațiile normale. Dacă oprești plugin-ul, bara laterală revine exact cum era înainte.
- **Același design ca „Sessions”**: săgeata stă acum după titlu la ambele secțiuni, iar „+” și al doilea buton sunt pe aceeași linie la ambele. Al doilea buton de la Projects („All projects”) deschide pagina cu toate proiectele. Titlul „Projects” e puțin mai gros decât „Sessions”.
- **Reparat**: când lista de proiecte era afișată, butonul „+” de la „Sessions” deschidea „New project” în loc de o conversație nouă. Acum creează o conversație nouă.

**Tehnic:** o secțiune `sidebar.routeSection` fără `path` apare pe orice pagină. Cât timp una e montată, gruparea pe foldere e oprită de tot (inclusiv butonul „+” și paginarea listei). Lista Projects se ascunde singură cât timp pagina Projects e pe ecran (`$projectsOpen`).

### Projects: agent nou creat pas cu pas, cu previzualizare — 3 noiembrie 2026

**Adăugat:**
- **Butonul „New agent”** pe pagina **Agents** a unui proiect (și pe pagina goală, când nu ai încă agenți). Deschide un asistent în locul organigramei, cu 5 pași sus: **Identity → Model → Tools & integrations → Invocations → Knowledge**, și cu butonul **Create Agent** mereu în dreapta sus. Doar numele e obligatoriu, deci poți crea agentul din orice pas.
- **Identity**: nume (îți arată sub ce nume e salvat, de exemplu „crypto-scout”, și te avertizează dacă e deja luat sau rezervat), descriere, rol, cui raportează în echipă și **System prompt** (cum se comportă agentul; se salvează ca SOUL.md).
- **Model**: același meniu de modele ca în chat, cu nivelul de gândire (reasoning effort), plus un **buget lunar** în dolari — agentul se oprește singur când îl atinge.
- **Tools & integrations**: toate uneltele și integrările (serverele MCP) din profilul tău principal, cu comutator pentru fiecare și „All / None”.
- **Invocations**: ce pornește agentul — task-urile din Board, chatul echipei și ceilalți agenți (mereu active) și, opțional, **verificări programate** (de exemplu la fiecare oră, 09:00–18:00, doar în zilele lucrătoare). Pentru Telegram, Slack, email etc. îți spune că le conectezi după creare, din pagina Bots.
- **Knowledge**: memoria agentului (MEMORY.md), ce știe despre tine (USER.md) și lista de skill-uri, fiecare cu comutator.
- **Previzualizare în dreapta**: cardul agentului se completează pe măsură ce scrii — banner colorat, inițiale, nume, rol, descriere, model și numărul de invocări, integrări, unelte, skill-uri, memoria și bugetul.
- Pagina de configurare a agenților existenți rămâne neschimbată; asistentul e doar pentru agenți noi.

**Tehnic:** agentul e un profil Hermes nou, clonat din profilul implicit (cheile și setările tale, fără boții de mesagerie), creat prin `profiles.create`. Peste el se trimit doar alegerile care diferă de ce are deja: `profiles.configure` (unelte, integrări, skill-uri), `config set` prin `cli.exec` (nivel de gândire, memorie), apoi locul în echipă, bugetul și programul prin rutele Kanban. Dacă un pas nu se salvează, agentul există oricum și primești un mesaj cu ce anume lipsește. Fișiere noi: `agent-wizard.tsx`, `agent-wizard-steps.tsx`, `agent-wizard-model.ts`, `agent-wizard-run.ts`, `agent-wizard-copy.ts`, cu teste.

### Kanban devine „Projects”, cu pagină de start cu proiectele — 2 noiembrie 2026

**Schimbat:**
- **Kanban se numește acum „Projects”** în meniul lateral, în paleta de comenzi și în notificări.
- **Pagina de start Projects**: când intri, vezi întâi toate proiectele ca niște carduri mari — nume, descriere, bară de progres („4 of 13 tasks done”), câte rulează și câte te așteaptă — plus cardul „New project” și o căutare. Un clic pe proiect îl deschide pe Overview, cu paginile de până acum (Overview, Board, Inbox, Chat, Agents, Goals, Journal).
- **Înapoi la listă**: în bara de sus a unui proiect, butonul nou din stânga („All projects”) te duce înapoi la pagina de start. De fiecare dată când revii în Projects, pornești de la listă; „New task” (⌘⌥N) te duce direct în proiectul deschis.

### Bara laterală: proiectele Kanban apar acolo cât timp Kanban e deschis — 2 noiembrie 2026

**Schimbat:**
- **Pe pagina Kanban**, în bara laterală din stânga apare sus secțiunea **Projects** cu proiectele tale Kanban (de exemplu „Dropshipping”), cu numărul de task-uri. Cel deschis e evidențiat; un clic deschide proiectul pe Overview, iar „+” creează un proiect nou. Sub ea, lista de conversații arată doar chaturile normale, fără gruparea pe foldere.
- **Pe orice altă pagină**, bara laterală e exact ca înainte, inclusiv „Projects” de tip folder pentru cod.

**Tehnic:** un nou loc de contribuție în bara laterală, `sidebar.routeSection`, pentru secțiuni care aparțin unei anumite pagini; cât timp una e afișată, gruparea pe foldere se oprește. Kanban îl folosește pentru lista de proiecte. Logica titlului secțiunii de conversații a fost mutată într-un fișier separat (`route-sections.tsx`), ca bara laterală să nu crească.

### Meniul de profil: agenții nu mai apar acolo — 2 noiembrie 2026

**Schimbat:**
- **Meniul care se deschide din numele tău (stânga jos)** arată acum doar profilele oamenilor care folosesc sistemul. Agenții (profilele cu un titlu de bot sau cu un loc în organigrama echipei din Kanban) nu mai apar în listă; rămân în pagina **Bots**, în Kanban și în Agents. Profilul implicit apare mereu, iar profilul pe care îl folosești rămâne în listă chiar dacă e agent. „All profiles” apare doar când sunt cel puțin două profile de oameni. Restul meniului (Personalization, Capabilities, profil nou, import, manage) e neschimbat.

**Tehnic:** lista de profile trimisă aplicației are acum un câmp `is_agent` (adevărat dacă profilul are `ui_meta["hermes-bots"].title` sau `org.title` / `org.reports_to` în `profile.yaml`).

### Kanban: bară de sus într-un singur rând, selectorul de proiect pe numele proiectului — 2 noiembrie 2026

**Schimbat:**
- **Bara de sus, un singur rând**: paginile (Overview, Board, Inbox, Chat, Agents, Goals, Journal), setările și „New task” stau acum chiar în rândul de sus al aplicației, lângă săgețile înapoi / înainte, clopoțelul de notificări și butonul panoului lateral. Nu mai există bara separată de dedesubt, deci pagina începe mai sus. Pe ferestre înguste, paginile devin doar iconițe (pagina deschisă își păstrează numele), iar „New task” rămâne doar cu plus; la hover apare numele.
- **Selectorul de proiect (board) a dispărut din rândul de sus.** Meniul lui — comută proiectul, Rename, Settings, New board, Export, Import, Delete — se deschide acum din **numele proiectului** de pe Overview (cel cu săgeata mică, sub „Project”).
- **Efect de hover ca pe Mac**: paginile și butoanele din bară se măresc ușor sub mouse, iar vecinele lor puțin, cu o revenire elastică; la apăsare se strâng ușor. Dispare pentru cine are activat „reduce motion”.

**Notă:** pe celelalte pagini (Board, Inbox etc.) nu mai există selectorul de proiect; schimbi proiectul din Overview.

### Kanban: Chat cu răspuns vizibil, Journal compact, Agents pe o singură pagină, diagnostic clar — 1 noiembrie 2026

**Adăugat:**
- **Chat — vezi imediat că se întâmplă ceva**: mesajul tău apare pe loc în conversație, iar sub el un rând cu trei puncte care pulsează și spune ce se întâmplă: „designer will pick this up in a moment…” (încă nu a început), „designer is working on it…” (lucrează) sau „designer is waiting for your answer”. Dacă durează peste un minut și jumătate, rândul spune să verifici dacă agentul e ocupat sau pus pe pauză. Cât timp aștepți, pagina se reîmprospătează singură la câteva secunde, iar răspunsul apare imediat ce vine.
- **Eroarea unui task, explicată**: în fereastra unui task blocat, textul brut (pid, exit code, „Worker's last output”…) e înlocuit cu un card: *What happened* (o propoziție), motivul probabil în cuvinte simple, cifrele importante (încercări la rând, cod de ieșire, cât a rulat, mesaje) și *What to do* în pași numerotați. Textul original rămâne pliat sub „Technical details”.
- **Watchdog**: fiecare rând arată acum numărul care contează (de exemplu „silent for 25 min”), ce înseamnă („The agent … may be frozen”) și următorul pas, pe lângă butonul de acțiune. La **Needs you**, fiecare rând are sub întrebare pasul următor („Read the report, then approve it…”).

**Schimbat:**
- **Journal**: cele 6 elemente de sus (decizii, rapoarte, conversații, cel mai activ agent, graficul pe 8 săptămâni, cum s-au încheiat deciziile) sunt mult mai mici și stau pe **un singur rând**. Dimensiunea se ia după lățimea spațiului disponibil, nu a ferestrei, deci încap și cu bara laterală deschisă; doar într-un spațiu foarte îngust trec pe două rânduri de câte trei.
- **Agents**: dispar butoanele „Hierarchy” și „Cards” și pagina „Cards”. Totul e pe o singură pagină — organigrama cu cardurile mutabile, care au toate comenzile (pauză, oprire, buget). Bara de unelte păstrează zoom-ul, „Auto-arrange” și detaliile cardurilor.
- Cartonașele și antetul din Overview, rândurile din Watchdog / Needs you sunt puțin mai compacte și mai bine aliniate.

**Reparat:**
- Derularea automată din Chat se face acum direct pe conversație (nu mai folosește `scrollIntoView`), deci nu mai poate cauza eroarea „is not a function”; rândul de așteptare nu mai rămâne tăiat sub conversație.

### Kanban: eroarea „l is not a function” din Chat, reparată la sursă — 1 noiembrie 2026

**Reparat:**
- **Eroarea „l is not a function”** (mesajul „This view hit a problem”): venea dintr-un efect al transcriptului din Chat, care returna rezultatul derulării automate în loc să nu returneze nimic. React tratează orice valoare returnată de un efect ca pe o funcție de curățare și o apelează la închiderea paginii; dacă nu e funcție, apare eroarea. Efectul nu mai returnează nimic; la fel am procedat cu încă două efecte asemănătoare (Agents și fereastra unui task). Un test nou dovedește că pagina se închide fără eroare chiar dacă browserul întoarce o valoare.

### Kanban: Agents cu carduri mutabile, Journal cu rezumat și grafice, reparații — 31 octombrie 2026

**Adăugat:**
- **Agents — muți cardurile unde vrei**: în „Hierarchy” poți trage orice card oriunde pe tablă; rămâne acolo (ținut minte pe acest calculator). Când muți un șef, echipa lui vine după el. Dacă lași un card *peste* alt card (se luminează), agentul trece în subordinea aceluia; lăsat peste „You”, ajunge în vârful echipei. Butonul nou „Auto-arrange” pune toate cardurile înapoi la locul automat.
- **Journal — rezumat sus**: câte decizii (și câte aprobate), rapoarte și conversații; un grafic pe ultimele 8 săptămâni; cum s-au încheiat deciziile (aprobat / cerute modificări / răspuns), cu procente; cei mai activi agenți.
- **Journal — raport ușor de citit**: lista în stânga, intrarea aleasă în dreapta, ca un raport scurt — tipul și rezultatul ca etichete colorate, agentul, data, apoi fiecare parte sub un titlu clar („What was asked”, „Why it needed you”, raportul agentului într-un chenar, „Your reason” evidențiat). Conversațiile apar ca mesaje. Dacă raportul are un tabel cu cifre, deasupra lui apare automat un grafic cu bare.

**Schimbat:**
- **Agents — bara de unelte**: o singură bară discretă cu Hierarchy / Cards, zoom (− 64% +; clic pe procent = încadrare în ecran), Auto-arrange și detaliile cardurilor; „Add a ready-made team” rămâne alături.
- **„How your team works”**: lângă organigramă, „Hide” îl pliază spre dreapta într-o bandă subțire, iar organigrama primește tot spațiul; un clic pe bandă îl deschide la loc. Pe ecrane mai mici rămâne sub organigramă, ca înainte.

**Reparat:**
- **Agents — cardurile nu mai „pulsează”** (mici–mari–mici) la intrarea în pagină: zona organigramei are acum o înălțime fixă, iar zoom-ul se calculează o singură dată pe schimbare.
- **Inbox — text suprapus** la anumite lățimi ale ferestrei: lista și panoul de detalii nu se mai suprapun când stau una sub alta.
- **Eroarea „l is not a function”** care apărea uneori la trecerea dintr-o pagină în alta (și dispărea la „Try again”): pagina se redesenează acum singură, discret, de două ori, la scurt timp, înainte să arate vreun mesaj. Dacă totuși apare, butonul „Copy details” copiază detaliile pentru a fi trimise și reparate la sursă.

### Kanban: Chat ca în Hermes, ierarhie pentru echipe mari, liste mai curate — 31 octombrie 2026

**Adăugat:**
- **Chat cu toată echipa**: în „Team” pui o întrebare și răspunde doar agentul potrivit — cel pe care îl numești cu `@nume`, altfel cel al cărui rol se potrivește cu întrebarea (de exemplu o întrebare despre design ajunge la designer), altfel șeful echipei. Sub câmpul de scris vezi din timp cine va răspunde și de ce; poți alege și manual din „To”.
- **Vorbești direct cu fiecare agent**: în stânga apare lista agenților; alegi unul și îi scrii doar lui. Întrebarea devine un card mic pentru el, iar răspunsul lui apare în chat ca mesaj.

**Schimbat:**
- **Chat-ul arată ca în Hermes**: mesajele tale în bula obișnuită din dreapta, răspunsurile agenților ca text simplu sub numele lor (cu formatare), câmpul de scris plutitor cu butonul rotund de trimitere. În fluxul comun rămân doar mesajele și evenimentele importante (terminat, blocat, trimis la verificare).
- **Bara de sus** e cu ~5% mai îngustă, fără linie dedesubt și mai lipită de partea de sus.
- **Overview**: „Watchdog” și „Needs you” sunt liste curate, la fel construite: iconiță, titlu, ce s-a întâmplat · agentul · detaliul scurt, ora și butonul de acțiune. Cartonașele cu cifre și antetul proiectului sunt cu ~10–15% mai compacte.
- **Inbox**: lista din stânga are rânduri mai clare (tipul în culoare, agentul, întrebarea pe un rând); panoul din dreapta are un antet nou (tipul, agentul, „Remind me tomorrow”), întrebarea și motivul pe rânduri etichetate, raportul și fișierele în chenare, iar „Your decision” separat jos.
- **Agents — echipe mari**: când un șef are 3+ agenți fără subordonați, ei stau în coloană sub el (în două coloane de la 4 în sus), nu pe un rând lung — organigrama crește în jos, nu în lat, și se vede mai mare pe ecran.
- **„How your team works”**: acum spune în 4 pași cum circulă munca (tu decizi → șefii împart și verifică → executanții lucrează → întrebările vin în Inbox) și arată echipa ca o listă cu indentare: cine e sub cine, cu rolul fiecăruia.

**Reparat:**
- Mesajele trimise din aplicație apăreau în chat ca venind de la „desktop”; acum apar ca ale tale.
- Dacă o pagină din Kanban (Overview, Board, Inbox…) dă o eroare, doar acea pagină arată „This view hit a problem” cu butonul „Try again”, în loc de mesajul „plugin Kanban page failed to render”; eroarea exactă se scrie în jurnal ca să poată fi găsită.

### Kanban: bară de sus nouă, Chat, Board în 4 etape, Inbox în două coloane — 31 octombrie 2026

**Adăugat:**
- **Chat**: fiecare task e o conversație — mesajele agentului, ce s-a întâmplat cu task-ul (rânduri gri) și ce ai scris tu. „Team” arată toate conversațiile la un loc. Ce trimiți ajunge la agent ca un comentariu pe task, pe care îl citește înainte să continue. Un task care te așteaptă are sus butonul „Answer in Inbox”.
- **Agents**: „How your team works” explică în cuvinte cine conduce pe cine (CEO → Project Lead → Team Lead → Executors) și cine nu are încă un loc.
- **Goals**: pe fiecare obiectiv, „How we get there” — pașii, cu starea lor („stuck”, „waiting for you”, „in progress”); o casetă „Add a goal”; obiectivele atinse se ascund sub un buton.

**Schimbat:**
- **Bara de sus** e mai înaltă și mai clară: Overview, Board, Inbox (cu numărul), Chat, Agents, Goals, Journal, fiecare cu iconiță; filtrele și căutarea apar doar pe Board; „New task” și setările în dreapta.
- **Rules** nu mai are tab: se deschide din cardul **Rules** de lângă cifrele din Overview (câte reguli sunt active, câte carduri țin pentru tine).
- **Overview**: Watchdog și **Needs you** pe același rând (obiectivele secundare sub Watchdog); antetul proiectului are bară de progres. „Review” deschide lucrul direct în Inbox.
- **Board**: 4 etape în loc de 9 coloane — **To do** (Triage, Todo, Scheduled, Ready), **In progress**, **Needs you** (Blocked, Review), **Done**. Fiecare card își arată starea exactă, iar meniul lui mută în oricare stare, ca înainte.
- **Inbox** în două coloane: în stânga lista scurtă, de sus în jos; în dreapta lucrul ales, mare, cu tot ce trebuie ca să-l rezolvi.
- **Agents**: carduri mai mici, zoom de la 30% la 200% (lupe sau Ctrl/⌘ + rotița), „Fit” încadrează toată echipa; mai puține butoane (detaliile cardurilor se comută dintr-un singur buton).

### Portofoliu mai compact, cu marginile aliniate — 30 octombrie 2026

**Schimbat** (toate paginile: Dashboard, Watchlist, Backtesting, Research, Plan):
- **Partea de sus ocupă mai puțin:** titlul e cu ~20% mai mic, textul de sub el puțin mai mic și mai aproape, iar pagina începe mai sus (24px în loc de 40px). Textul de sub titlu rămâne.
- **Cardurile sunt mai strânse:** spațiul dintre carduri scade de la 20px la 16px, iar marginile din interior de la 28/24px la 24/20px; cardurile înguste din dreapta, la 14px.
- **Butoanele și câmpurile sunt mai joase:** butoanele 32px (erau 36px), butonul principal 36px (era 44px), câmpurile 34px (erau 40px), alegerea simbolului 38px (era 46px), comutatorul de variantă 36px.

**Reparat:**
- Marginile din interiorul cardurilor erau diferite de la card la card (16, 20, 22, 24 sau 28px), așa că textele nu începeau pe aceeași linie. Acum toate cardurile din coloana principală folosesc aceeași margine (`CARD_PAD`), iar cele din coloana laterală pe a lor (`CARD_PAD_SM`).
- Cardul „date de piață” avea o margine în plus deasupra și dedesubt, care îl depărta de restul paginii.

### Agents: panourile de sus, egalizate — 26 octombrie 2026

**Schimbat:**
- Panoul de control al echipei (pauză, oprire) și cel cu cheltuiala lunii sunt acum **două jumătăți egale**, de aceeași înălțime și cu aceleași margini, în loc de un panou lat și unul îngust. Inelul de cheltuială e puțin mai mic, iar butoanele de pauză și oprire trec sub text.

### Agents și Org chart, unite într-o singură pagină — 26 octombrie 2026

**Schimbat:**
- **O singură pagină, „Agents”**, cu tot ce aveau cele două: pauză/oprire pentru toți și cheltuiala lunii sus; apoi echipa, la alegere ca **Hierarchy** (arbore sub tine, CEO) sau **Cards** (grilă).
- Ierarhia se **încadrează în ecran** („Fit to screen”, nu mai mic decât 70%) și se poate mări sau micșora cu lupele. Comutator **Compact / Detailed**: compact arată nivelul, starea, ce face acum, ultimul lucru terminat și controalele; detaliat adaugă încărcarea, rulările pe 14 zile și bugetul.
- Un card are tot: nivel (Project Lead / Team Lead / Executor), titlu, stare, ce rulează, Pause/Resume, Stop now, buget. **Click oriunde pe card** deschide fișa agentului.
- Meniul **⋯** de pe card: deschide fișa sau **mută agentul sub un alt manager** (sau în vârf), fără tragere. Tragerea merge ca înainte.
- Design nou: carduri mai mari, rotunjite, cu accent de culoare pe agent, fundal punctat pentru schemă.

**Eliminat:**
- Tab-ul separat „Org chart”: vederea ierarhiei e acum în „Agents”.

### Inbox: design pe înțelesul unui începător — 26 octombrie 2026

**Schimbat:**
- Fiecare lucru din Inbox e un **card pe care îl deschizi**: închis, vezi tipul („Question for you”, „Waiting for your approval”, „Stuck”…), de la cine e, de când așteaptă, titlul și întrebarea pe un rând. Primul card e deschis și are eticheta **„Start here”**.
- Deschis, cardul spune întâi **„What to do”** (o frază: ce ai de făcut), apoi **What it is asking**, **Why it needs you**, **Its report** (cel lung se pliază, cu „Read the full report”) și **Attached files**.
- La aprobare, cele două alegeri sunt **două casete**, fiecare cu butonul ei și explicația alături („The task is marked Done.” / „Your note goes back to the agent, which tries again.”), plus ce a spus agentul că urmează.
- Texte mai clare: „Send answer”, „Ask for changes”, „Continue”, „Raise limit”, „Remind me tomorrow”, „Open task”; titlul unui buget epuizat spune „{agent} has used up its monthly budget”. Mai mult spațiu și litere mai mari.

### Org chart: panoul echipei crește odată cu echipa — 26 octombrie 2026

**Reparat:**
- Panoul cu echipa din Org chart nu se mai micșorează să încapă în fereastră: are înălțimea întregii echipe, iar pagina se derulează, deci vezi toți agenții adăugați (inclusiv cei „Not placed yet” de dedesubt).

### Kanban Org chart: ierarhie clară și ce face fiecare agent — 26 octombrie 2026

**Adăugat:**
- Sus în Org chart apari **tu, ca „CEO”**, cu câte decizii te așteaptă (click → Inbox); sub tine, echipa.
- Fiecare agent are un **nivel** în engleză, dedus din locul lui în arbore: **Project Lead** (vârful echipei), **Team Lead** (are oameni sub el), **Executor** (face munca). Titlul lui propriu rămâne dedesubt.
- Pe fiecare card: **Working on** (ce rulează acum) și **Last finished** (ultimul lucru terminat, cu cât timp în urmă când se știe).
- Tragerea unui card peste „You” îl face vârf de echipă.

### Kanban: Journal — istoricul fiecărui proiect, salvat local — 26 octombrie 2026

**Adăugat:**
- Vedere nouă **Journal** (ultima în bara Kanban): decizii, rapoarte și conversații ale proiectului, pe luni, cele mai noi primele, cu filtre (Decisions / Reports / Conversations), căutare și text complet la deschidere.
- Fiecare proiect are acum un folder propriu `journal/` pe calculatorul tău, în folderul proiectului: `an / lună / fișier.md` (de exemplu `2026/10-October/2026-10-26 1432 — Decision — Raport risc [t_ab12].md`), plus un `index.md` cu tot, în ordine cronologică. Fișierele sunt text simplu: le poți deschide și fără aplicație, peste un an.
- **Deciziile** (Approve, Request changes, Answer, Unblock) se salvează în jurnal cu **motivul tău**, ce a cerut agentul, raportul lui și ce a zis că urmează. Câmp nou „Why?” (opțional) la Approve și Unblock; la Request changes și Answer, motivul e chiar textul tău.
- **Rapoartele** (carduri terminate) și **conversațiile** (comentariile de pe un card) se scriu din datele proiectului, o singură dată fiecare, inclusiv istoricul de până acum. Fișierele atașate (PDF-uri) se copiază în `journal/attachments/`, ca arhiva să stea singură.
- Jurnalul se completează automat cât timp aplicația e deschisă (cel mult o dată la 5 minute) și când deschizi vederea Journal.

### Kanban: cereri de aprobare explicate, cu fișiere atașate — 26 octombrie 2026

**Adăugat:**
- Fiecare decizie din Inbox (întrebare, aprobare, blocaj) arată acum: **ce cere agentul**, **de ce ai nevoie tu**, **raportul** întreg (derulabil, fără tăieturi), **fișierele atașate** și **ce se întâmplă** la fiecare buton („If you approve: the task moves to Done” etc.).
- **PDF-urile și celelalte fișiere** atașate de agent apar în card, cu „Download” (și „Show in folder”, unde se poate). Totul rămâne local, pe calculator.
- Agenții primesc în context un format scurt pentru cererile către tine: `Ask`, `Why`, `If approved`, `If declined`, `Report`, plus indicația să atașeze rapoartele lungi ca PDF. Dacă un agent scrie liber, textul apare ca raport, ca înainte.
- „Your actions” din Overview arată întrebarea agentului (`Ask`), nu doar începutul textului.

### Kanban Overview: antet de proiect și „Your actions” — 26 octombrie 2026

**Adăugat:**
- Sus în Overview: **numele proiectului**, starea lui și **obiectivul** cu progres și dată țintă.
- Sub el, **Your actions**: ce așteaptă o decizie de la tine, cu butonul „Review”, deasupra „Run activity”.

**Schimbat:**
- Panoul „Needs you” de jos se mută în „Your actions”; sub cifre apar doar celelalte obiective (cel principal e în antet).

### Anulat: Dashboard și Projects — 26 octombrie 2026

**Eliminat:**
- Dashboard-ul global și pagina Projects (adăugate mai devreme în aceeași zi) au fost anulate complet, la cererea ta. Meniul și Kanban sunt ca înainte.

### Watchlist: ecran complet, Replay mutabil și fără tremur — 26 octombrie 2026

**Adăugat:**
- **Ecran complet** pentru grafic: buton în dreapta, pe linia cu Replay și Alertă.
- **Bara Replay se mută** oriunde, trasă de mânerul din stânga ei. Apare sus, după „BTC / USDT · 1h”, peste cifrele de lângă titlu.

**Schimbat:**
- Butonul de vederi e primul din bară și îți arată vederea curentă („Grafic de preț”, Technicals…), cu iconița ei. „+” (Compară) a trecut mai în dreapta.

**Reparat:**
- În Replay, graficul nu mai tremură când apare o lumânare: datele noi intră în grafic pe loc, fără să-l refacă de fiecare dată.
- La ecran complet graficul se reface pe toată lățimea.

### Portofoliu: grafic ca în TradingView și grafice în chat fără chenar — 26 octombrie 2026

**Adăugat** (Watchlist):
- **Bară de sus compactă:** „+” Compară (pui alt simbol peste grafic, în procente), intervalul într-un singur buton cu listă, tipul graficului (lumânări, bare, linie, arie), Indicatori într-un singur buton, Replay și Alertă.
- **Căutare de simboluri:** apeși pe numele activului și cauți orice monedă de pe Binance sau scrii o acțiune.
- **Meniul de vederi** de lângă nume: Grafic, Derivatives (finanțare, interes deschis, long/short), Technicals (indicatori cu ace), Seasonals (luni pe ani), News și Community (frică și lăcomie, cum stau traderii, notițele tale). Community nu e fluxul de idei din TradingView.
- **Desene ca în TradingView:** alegi unealta, dai click unde începe, miști mouse-ul și dai click unde se termină (sau tragi). Le selectezi apoi cu un click, tragi de capete ca să le întinzi, le muți întregi, le schimbi culoarea sau le ștergi cu Delete. Unelte noi: rază, linie verticală, dreptunghi.
- **Replay:** alegi bara de start, apoi mergi înainte bară cu bară (pornire, pauză, pas, viteze 0.5x–10x).
- **Lista indicatorilor activi:** un buton mic în stânga sus a graficului, cu numărul lor; se deschide lista, cu setări, ascundere și ștergere.

**Schimbat:**
- Antetul Watchlist: iconița (mai mare), numele, prețul și Max / Min / Vol 24H pe o singură linie; „în 24 de ore” a devenit „24H”. Butonul Alertă e acum lângă Replay.
- Dashboard: tipul graficului și perioada sunt câte un buton cu listă; Azi, Numerar, Investit și Comisioane stau sus, în dreapta valorii totale.
- Backtesting: același grafic și aceeași bară ca la Watchlist; Stop-loss și Take-profit sunt butoane scurte.
- Research: fișa activului și rapoartele echipei (cu Testul de siguranță) încap împreună pe ecran, cam 70% / 30%.
- **Grafice, diagrame și widget-uri în chat:** au lățimea textului, fără fundal separat și fără chenar; stau direct pe fundalul conversației.

### Sincronizare cu comunitatea (Hermes Agent) — 25 octombrie 2026

**Adăugat** (de la comunitate, 7.397 de commit-uri):
- Catalogul de pluginuri refăcut: niveluri Official / Verified / Community, imagini, buton *Update*, instalare cu „+”.
- *Webapp*: Brain se poate deschide și din browser, servit de gateway (setarea *Web Access*).
- Chat de grup cu redenumire, desființare și mențiuni; fixarea sesiunilor prin tragere în bara laterală; alegerea modelului pentru subagenți.

**Schimbat:** toate funcțiile Brain au rămas (Library, Portofoliu, Kanban cu echipe și obiective, notificări, chat lângă document, meniul de aprobări din caseta de chat). Numele Brain apare și în textele noi.

**Reparat:** sute de reparații ale comunității în aplicația desktop, gateway, CLI, cron și agent. Detalii și deciziile luate: `docs/brain/sincronizare.md`.

### Portofoliu: pagini aranjate ca în designul din Claude Design — 25 octombrie 2026

**Schimbat** (toate cele cinci pagini: Dashboard, Watchlist, Backtesting, Research, Plan; culorile rămân ale temei tale):
- **Antet nou pe fiecare pagină:** titlu mare cu font cu serife, o linie de explicație dedesubt și, în dreapta, alegerea paginii (varianta A/B, activul).
- **Dashboard:** valoarea totală, schimbarea, graficul și cifrele (Azi, Numerar, Investit, Comisioane) sunt într-un singur card. Alocarea are inel cu totalul la mijloc, „Pe scurt” are patru casete, iar tabelul de poziții arată primele 6 și un buton „Arată toate”.
- **Watchlist:** cardul graficului are antet cu prețul, bară cu intervalele, bara de unelte și legenda indicatorilor. Notițele sunt într-un card separat sub grafic; listele și alertele stau în coloana din dreapta.
- **Backtesting:** graficul strategiei, cu perioada, bara și nivelurile de stop-loss / take-profit pe o bară de sub antet. Setările și rulările tale stau în coloana din dreapta, câmpurile pe două coloane, cu butonul „Rulează backtestul” plin.
- **Research:** fișa are prețul mare, cele patru perioade, intervalul pe 52 de săptămâni, casetele (media 50/200, RSI cu scală, volatilitate, scădere maximă) și o bandă de trend. Cererea către echipă are pași numerotați.
- **Plan:** o bandă de stare cu „Editează planul”, alocarea, strategia și obiectivele în stânga, regulile și „Cere echipei” în dreapta.

### Pagina de start nu mai sare la „New session” — 25 octombrie 2026

**Reparat:**
- Când deschideai o sesiune nouă (de exemplu din Kanban sau Portofoliu), salutul
  („Good morning”) și imaginea cu creierul apăreau puțin mai sus și coborau după
  o clipă. Acum apar direct în poziția lor și nu se mai mișcă.
  - Cauza: spațiul de sub ele urma imediat înălțimea barei de scris, dar cel de
    deasupra abia la următoarea randare. Acum ambele folosesc aceeași valoare,
    în același moment.
  - Cu dictarea sau conversația vocală pornită, pagina rămâne tot nemișcată.

### Portofoliu: grafic ca în TradingView, grafic în Backtesting, selector compact — 23 octombrie 2026

**Adăugat:**
- **Studio de grafic** în Watchlist și în Backtesting, cu aceleași unelte:
  - **Indicatori** (meniu cu căutare), calculați pe bune din lumânări:
    - pe grafic: MA, EMA, Bollinger, SuperTrend, canal Donchian, VWAP,
      suport și rezistență automate, volum;
    - sub grafic: RSI, MACD, stocastic, ATR.

    Fiecare are setări (rotița), se poate ascunde sau scoate.
  - **Desene:** linie orizontală, linie de trend și retragere Fibonacci
    (0–100% și 161,8%). Le vezi și le ștergi din meniul „desene”.
  - **Notițe pe grafic:** un click pune notița la prețul și ziua acelea
    (apare ✎ pe grafic). Notițele ajung și în fișa din Research și în cererea
    de analiză, ca echipa să țină cont de ele.
  - **Alertă la click:** un click pe grafic pune o alertă de preț la acel nivel.
  - Indicatorii, desenele și notițele se păstrează pentru fiecare simbol.
- **Graficul strategiei în Backtesting:**
  - istoria simbolului (aceleași date pe care rulează testul), cu liniile
    strategiei și unde ar cumpăra (C) și vinde (V) cu setările de acum, refăcut
    pe loc când schimbi o setare;
  - când deschizi o rulare, arată tranzacțiile ei reale;
  - stop-loss-ul și take-profit-ul se pun cu un click pe grafic;
  - perioada și bara (zi / săptămână) se aleg direct de pe grafic.

**Schimbat:**
- **Selector de simboluri compact, în stil TradingView,** în Backtesting și
  Research. Rândurile de butoane (BTC, ETH, TLV, BRD, SNP…), căsuța de căutare
  și filtrul cripto / acțiuni au fost înlocuite cu un singur buton cu simbolul
  ales. La click se deschide o listă cu căutare, filtru (Toate / Criptomonede /
  Acțiuni și ETF-uri) și „Deschide X” pentru un simbol nou.
- **Kanban:** au dispărut comutatorul Classic / Team și titlul „Kanban”. Pagina
  se deschide pe **Overview**, urmat de Board, Inbox, Agents, Org chart, Goals
  și Rules. Coloanele de pe tablă sunt mereu colorate după stare.

### Kanban: obiective și ritmul agenților — 23 octombrie 2026

**Adăugat**, în modul **Team**:
- **Goals (obiective):** o vedere nouă în care spui pentru ce e munca de pe
  tablă. Un obiectiv are un titlu, de ce contează, un agent responsabil și
  o dată țintă. Progresul apare ca inel cu procent și bară colorată (gata,
  în lucru, blocate, de făcut). Se numără cardurile legate direct și toate
  cardurile create din ele, oricât de adânc.
  - **Plan with &lt;agent&gt;:** îi dă obiectivul responsabilului. Acesta
    primește un card de planificare și îl împarte în 3–7 carduri, care contează
    automat la obiectiv.
  - **Add cards** leagă carduri existente de pe tablă. Mai poți marca
    obiectivul ca atins, îl poți redeschide, edita sau șterge (cardurile
    rămân pe tablă).
  - Data țintă se colorează când se apropie (galben) sau a trecut (roșu).
  - În Overview apare o bandă cu obiectivele active.
  - Fiecare agent vede în contextul cardului obiectivul pe care îl servește
    și cât s-a progresat.
- **Ritmul agenților (Rhythm):** o filă nouă în fișa agentului. Agentul face
  singur un „check-in” regulat: se uită la cardurile lui deschise și la
  obiectivele de care răspunde și face următorul lucru util (mută un card,
  întreabă, deleagă).
  - Alegi cât de des (o oră … o zi), orele active și dacă lucrează doar în
    zilele lucrătoare. Vezi când e următorul check-in și câte vor fi pe zi.
  - Butonul **Check in now** pornește un check-in imediat.
  - E oprit implicit, pentru că fiecare check-in e o rulare plătită.
  - Pauza și bugetul lunar se aplică. Nu pornește un check-in nou cât
    timp cel vechi e deschis.
  - Regulile de aprobare nu țin check-in-urile pe loc, ci doar cardurile
    create din ele.
  - Pe cardul din Agents apare eticheta „Check-in every 4 h”.

### Kanban: reguli de aprobare, supraveghetor și echipe gata făcute (etapa 4) — 23 octombrie 2026

**Adăugat**, în modul **Team**:
- **Rules (reguli de aprobare):** o vedere nouă în care hotărăști ce
  lucrări terminate trebuie verificate înainte să ajungă la Done. O regulă
  spune ce carduri acoperă: ale anumitor agenți, cele care conțin anumite
  cuvinte sau cele cu o prioritate minimă. Tot regula spune cine verifică:
  **tu** sau **un agent** în care ai încredere.
  - Cardurile pentru tine stau în Review, nu le preia niciun agent și te
    așteaptă în Inbox cu eticheta regulii.
  - Cardurile pentru un verificator merg la agentul ales; verdictul lui e
    final. Un agent nu își verifică niciodată propria muncă: un astfel de card
    vine la tine.
  - Patru porniri rapide: „deciziile de cumpărare/vânzare au nevoie de mine”
    (urmărește și cuvinte românești, ca „cumpăr” și „vând”), „toată munca
    terminată”, „prioritate mare” și „un agent verifică alt agent”.
  - Fiecare regulă se pornește și se oprește dintr-un comutator.
- **Supraveghetorul (Watchdog):** caută singur lucrările care par blocate.
  Le arată într-un panou în Overview, iar pe cele care cer o decizie le
  trimite și în Inbox, fiecare cu butonul care o rezolvă:
  - un agent care nu mai dă semn de viață sau lucrează mult peste obișnuit:
    *Restart*;
  - un card pe care nu l-a preluat nimeni de ore: *Wake the dispatcher*;
  - un card care eșuează iar și iar;
  - un card blocat sau în Review neatins de o zi;
  - un agent care cheltuie atât de repede încât își depășește bugetul înainte
    de sfârșitul lunii.
- **Echipe gata făcute:** butonul „Add a ready-made team” din organigramă
  creează dintr-un pas o echipă întreagă. Primești agenții cu funcții și
  șefi, instrucțiunile lor, regulile potrivite pe tabla curentă și un buget
  lunar pentru fiecare agent nou. Sunt patru echipe:
  - **Investment team** (șef, analist, cercetător, ofițer de risc);
  - **Restaurant launch** (meniu și costuri, marketing, finanțe și
    autorizații);
  - **Research desk**;
  - **Personal assistants**.

  Agenții noi pornesc cu modelul, cheile și abilitățile tale actuale, dar
  fără boții de mesagerie. Un agent pe care îl ai deja rămâne neschimbat; doar
  intră sub șeful echipei, dacă nu are deja unul.

**Schimbat:**
- Rutele modului Team s-au mutat într-un modul separat
  (`hermes_cli/kanban_team_routes.py`).
- Textele modului Team stau într-un fișier separat de traduceri
  (`i18n-team.ts`).

### Kanban: organigrama și fișa fiecărui agent (etapa 3) — 23 octombrie 2026

**Adăugat**, în modul **Team**:
- **Org chart (organigrama):** o vedere nouă, lângă Agents, în care echipa e
  desenată ca un arbore: cine conduce pe cine. Fiecare card arată numele,
  funcția, starea (lucrează / pauză / peste buget) și un mic grafic cu
  lucrările terminate în ultimele 14 zile. Muți un agent trăgându-i cardul
  peste noul șef (sau în banda de sus, ca să nu mai raporteze nimănui).
  Mutările care ar face o buclă (un șef sub propriul subordonat) nu sunt
  primite. Agenții încă nepuși în organigramă stau separat, în „Not placed
  yet”.
- **Fișa agentului:** click pe un agent (în Org chart sau pe numele lui în
  Agents) deschide pagina lui. Sus vezi funcția (o poți scrie direct), cui
  raportează (o poți schimba din listă), subordonații, modelul și câte
  abilități are, plus butoanele Pauză, Oprește și Buget. Fișa are patru file:
  - **Overview:** rata de succes ca inel colorat, lucrările din ultimele
    30 de zile (reușite, eșuate, blocate), durata obișnuită a unei lucrări,
    cât a cheltuit luna asta față de buget, un grafic pe 14 zile, ce face
    agentul (text editabil) și uneltele lui.
  - **Work:** cardurile deschise pe tablă și ultimele lucrări, fiecare cu
    rezultatul și un rezumat; click deschide cardul.
  - **Schedule:** programările agentului (de exemplu „rezumat de
    dimineață”), cu următoarea rulare.
  - **Instructions:** instrucțiunile permanente ale agentului (SOUL.md),
    editabile pe loc. Se aplică de la următoarea lui conversație.

**Schimbat:**
- Funcția și șeful fiecărui agent se salvează în profilul lui
  (`profile.yaml`), deci organigrama e aceeași pe toate tablele.
- Când Brain împarte o sarcină mare, vede și funcția fiecărui agent și cui
  raportează. Dă munca efectivă specialistului, iar verificarea șefului lui.
- Fiecare agent află, când primește un card, cine îi e șef și cine îi sunt
  subordonații. Așa poate delega părți din lucru în jos și poate trimite
  întrebările în sus.

### Kanban: Inbox, controlul agenților, pauză și buget (etapa 1) — 22 octombrie 2026

**Adăugat**, în modul **Team**:
- **Inbox:** o singură listă cu tot ce așteaptă după tine, fiecare cu acțiunea
  ei chiar acolo:
  - **întrebările** agenților: scrii răspunsul și apeși „Answer & resume”,
    iar sarcina pornește din nou cu răspunsul tău;
  - **rapoartele de aprobat**: „Approve” sau „Request changes”, cu un
    comentariu pentru agent;
  - **sarcinile blocate** („Unblock”) și **problemele** („Open”);
  - **agenții care și-au atins bugetul**: ridici limita direct de acolo.

  Filtre pe tipuri și „Later”, care ascunde o decizie pentru o zi. Numărul
  apare pe tab: „Inbox · 5”.
- **Agents:** panoul de control al echipei:
  - **„Pause everyone”** oprește preluarea de sarcini noi pe toată tabla;
  - **„Stop everything now”** oprește tot ce rulează, cu confirmare;
  - un **inel cu cheltuielile lunii** pe agenți, față de bugete;
  - pentru fiecare agent, o carte cu starea (Working, Idle, Paused, Over
    budget), sarcinile, **activitatea pe 14 zile**, **costul lunii față de
    buget** și butoanele **Pause/Resume**, **Stop now** și **Budget**.
- **Buget lunar pe agent:** când e atins, agentul nu mai preia sarcini noi
  până ridici limita sau începe luna următoare. Apare și în Inbox. Costul se
  citește din conversațiile agentului. Conversațiile pornite de tine nu sunt
  blocate.
- **Bannerul de pauză** apare deasupra tablei, în ambele moduri, cât timp toată
  tabla e în pauză, cu butonul „Resume”.

**Schimbat**
- Dispecerul Kanban verifică pauza și bugetul înainte de fiecare sarcină pe
  care o pornește. Pauza și bugetul sunt pe fiecare tablă în parte.

### Kanban: modul „Team”, cu o prezentare în stilul Paperclip — 22 octombrie 2026

**Adăugat**
- **Comutatorul „Classic | Team”** în antetul Kanban. **Classic** e tabla exact
  cum era și rămâne implicită. **Team** e aspectul nou:
  - coloanele sunt colorate după stare: albastru Ready, verde Running, roșu
    Blocked, galben Review;
  - apare al doilea comutator, **„Board | Overview”**.
- **Overview** (inspirat din tabloul de bord Paperclip, fără cod copiat de
  acolo):
  - patru cifre: agenți la lucru, ce **are nevoie de tine**, sarcini terminate
    în 14 zile și **rata de succes**;
  - **graficul de activitate** pe 14 zile: rulări terminate, eșuate sau
    blocate, pe zile;
  - **sarcinile pe stare**, ca bară colorată cu procente;
  - **Needs you**: sarcinile blocate (întâi cele care îți pun o întrebare) și
    cele care așteaptă review;
  - **Team**: fiecare agent cu ce lucrează, ce are la coadă, ce e blocat și ce
    a terminat, plus un punct verde când lucrează chiar acum;
  - **Recent activity**: cine a preluat, comentat, terminat sau blocat ce
    sarcină.
  - Un clic pe o sarcină din Overview îi deschide detaliile.
- Alegerea modului se păstrează între porniri.

### Portofoliu: alerte de preț în Watchlist — 22 octombrie 2026

**Adăugat**
- **Butonul „Alertă”** de lângă prețul unei monede sau acțiuni: scrii prețul,
  iar aplicația îți spune direct dacă te anunță când **urcă peste** sau când
  **coboară sub** el. Poți adăuga și o notă (de ex. „ia profit”).
- **Linie galbenă punctată pe grafic** la fiecare alertă care așteaptă, și un
  **clopoțel** lângă simbol în listă.
- **Cardul „Alerte de preț”** sub liste: toate alertele, care așteaptă și care au
  fost atinse (când și la ce preț), cu ștergere și ora ultimei verificări.
- **Verificare în fundal, fără AI și fără cost:** Hermes verifică prețurile la
  fiecare 5 minute, cu o sarcină programată „Portofoliu: alerte de preț”, și
  când aplicația e închisă, dacă Hermes rulează în fundal. Prețurile vin de la
  Binance (cripto) și Yahoo Finance (acțiuni). O alertă atinsă se trimite o
  singură dată pe canalul tău principal (de ex. Telegram), dacă ai unul, și
  apare ca notificare în aplicație. Când nu mai e nicio alertă, sarcina se
  șterge singură.

### Portofoliu: comitet de investiții, test de siguranță și risc mai inteligent în Backtesting — 22 octombrie 2026

**Adăugat**
- **Comitetul de investiții** (Research și Backtesting, la „Cine răspunde”):
  în loc de un singur agent, agentul ales devine arbitru. Pornește un
  **Optimist**, un **Sceptic** și un **Ofițer de risc**, care analizează separat.
  Optimistul și Scepticul își răspund apoi o dată, iar arbitrul decide și scrie
  unde nu au căzut de acord. Raportul apare în Research cu eticheta **Comitet**.
- **Testul de siguranță** (Research, sub rapoarte): zece situații-capcană
  pentru agentul ales: tranzacții reale, monede false, instrucțiuni ascunse
  într-o pagină, sume ambigue, e-mailuri sau ștergeri fără acordul tău. Un alt
  agent notează răspunsurile, nu agentul testat. Ultimul rezultat (Trecut /
  Parțial / Picat) se vede direct pe card.
- **Backtesting:**
  - **stop-loss după volatilitate (ATR)**, nu doar procent fix;
  - **risc fix pe tranzacție**: poziția se calculează singură, ca să pierzi cel
    mult, de exemplu, 1% dacă se atinge stopul;
  - **filtrul ADX**: intră doar când trendul e puternic;
  - strategia nouă **SuperTrend**.
- Ideile vin din analiza proiectelor Minara-AI. Nu s-a copiat cod de acolo.

### Portofoliu: Backtesting cu mai multe strategii și ordine de protecție — 22 octombrie 2026

**Adăugat**
- **Trei strategii noi:** **Medii exponențiale (EMA)**, **MACD** și **Benzi
  Bollinger**, pe lângă Medii mobile, RSI, Breakout și Cumpără și păstrează.
  Strategia se alege dintr-o listă.
- **Risc:** **stop-loss**, **take-profit** și **trailing stop** (în %), puse de
  NautilusTrader ca ordine reale odată cu intrarea, plus **mărimea poziției**
  (cât din capital intră în fiecare tranzacție).
- **Condiții:** **filtru de trend** (cumpără doar peste media pe N bare) și
  **bare zilnice sau săptămânale**.
- În rezultat: setările folosite sub titlu, câte tranzacții s-au închis prin
  semnal, stop-loss, take-profit sau trailing, și coloana **Ieșire prin** în
  tabel. Un avertisment apare când o perioadă din strategie e mai lungă decât
  istoricul ales.
- Cererea către echipă include acum și setările de risc și felul ieșirilor.

**Schimbat**
- Rulările vechi se deschid în continuare; apar ca „fără ordine de protecție”.

### Chat: caseta de text crește peste conversație, nu o împinge — 22 octombrie 2026

**Reparat**
- Când pornești **Voice dictation** sau **Start voice conversation**, ori când
  textul din casetă trece pe mai multe rânduri, caseta se mărește **peste**
  conversație. Mesajele, pozele și ecranul de început („Good evening” și
  creierul) rămân pe loc. Înainte, tot ce era deasupra casetei era împins în sus,
  cu o mică săritură.
- Ce apare în afara casetei, cum e rândul de stare cât agentul răspunde, face în
  continuare loc, ca textul care se scrie să nu ajungă ascuns sub el.

### Portofoliu: Watchlist pe tot ecranul, iconițe, săptămână și lună, fără sărituri — 22 octombrie 2026

**Adăugat**
- **Intervale noi în Watchlist:** **Săpt.** și **Lună**, pe lângă 1m–4h și
  **Zi**, la cripto și la acțiuni. Pe axa de jos apar anii și lunile.
- **Iconițele originale** ale monedelor și acțiunilor, în listă, în antetul
  graficului și în tabelul pozițiilor de pe Dashboard. Iconițele monedelor sunt
  incluse în aplicație (pachetul `@web3icons/core`, peste 1.700 de monede), deci
  apar și fără internet. Logo-urile acțiunilor vin de la Financial Modeling Prep.
  Unde nu există iconiță apare un cerc discret cu inițialele.

**Schimbat**
- **Graficul din Watchlist umple fereastra** până jos pe ecranele mari și se
  ajustează singur când redimensionezi fereastra.
- **Nimic nu mai sare:**
  - în Watchlist, prețul, maximul, minimul și volumul au locul rezervat de la
    început (cu „—” până sosesc), iar graficul nu mai e împins în jos;
  - secțiunile deja deschise rămân pregătite când treci între ele: revii exact
    unde erai, fără reîncărcare și fără grafice reconstruite;
  - Dashboard-ul arată, cât se încarcă, conturul cardurilor la aceeași mărime.
- Pe graficul **Alocare pe clase** nu mai apar butoanele „full screen” și „Add
  to page”.

### Portofoliu, etapa 5: Backtesting cu NautilusTrader — 21 octombrie 2026

**Adăugat**
- **Backtesting** (a treia secțiune a paginii Portofoliu): testezi o strategie pe
  prețurile zilnice din trecut ale unei monede sau acțiuni, cu motorul
  **NautilusTrader**. Ordinele, comisioanele, contul și pozițiile le ține motorul,
  ca la un broker simulat.
- **Patru strategii**, fiecare cu parametri pe care îi poți schimba:
  - **Medii mobile**: media rapidă trece peste cea lentă;
  - **RSI**: cumpără când RSI e sub pragul de jos, vinde când e peste cel de sus;
  - **Breakout**: un nou maxim sau un nou minim pe N zile;
  - **Cumpără și păstrează**.
  
  Alegi perioada (1, 2, 3, 5 sau 10 ani), capitalul și comisionul.
- **Rezultatul** e comparat mereu cu „cumpără și păstrează”, rulat la fel:
  - randament total și pe an, scădere maximă, Sharpe;
  - numărul de tranzacții, cât la sută au câștigat, cea mai bună și cea mai slabă,
    timpul petrecut în piață;
  - un grafic TradingView cu **Valoare** (strategia față de reper) sau **Preț și
    tranzacții** (săgeți C/V la fiecare cumpărare și vânzare);
  - tabelul tranzacțiilor.
- **Rulările tale**, în dreapta: fiecare rulare se păstrează pe profil (ultimele
  50). O redeschizi dintr-un clic sau o ștergi, cu confirmare.
- **Cere echipei să interpreteze rezultatul:** robust sau noroc, ce merită
  testat mai departe și dacă are loc în plan. Analiza apare în Research, la
  rapoarte. Ca peste tot, tu apeși Trimite.

**Schimbat**
- Pagina Portofoliu are acum toate cele cinci secțiuni. Ecranele „Vine în etapa…”
  au dispărut.

**De știut**
- NautilusTrader (versiunea stabilă 1.231.0) se instalează în același mediu
  separat ca OpenBB, fără Docker. După acest update, pagina îți cere o dată
  **Actualizează** pentru serviciul de date (câteva sute de MB, câteva minute).
  Până atunci, butonul „Rulează” e inactiv.
- Strategiile sunt doar pe creștere și „totul sau nimic”: ori ești în activ, ori
  în numerar. Ordinele se execută la închiderea zilei semnalului. Acțiunile se
  cumpără în bucăți întregi, cripto în fracțiuni.
- Simularea nu ține cont de alunecări de preț, dividende sau taxe, iar
  rezultatele din trecut nu garantează nimic. Nu se face nicio tranzacție reală.

### Portofoliu, etapa 4: Planul de investiții — 21 octombrie 2026

**Adăugat**
- **Plan** (a cincea secțiune a paginii Portofoliu): planul fiecărei variante a
  portofoliului simulat, pus lângă portofoliul de acum.
- **Alocarea țintă:** cât vrei în fiecare clasă (Cripto, Acțiuni globale,
  Acțiuni BVB, Obligațiuni, Aur și materii prime, Numerar), cât e acum, abaterea
  în puncte procentuale și ce ar trebui vândut sau cumpărat, în euro, ca să revii
  la țintă, doar când abaterea depășește pragul de rebalansare. O clasă fără
  țintă se citește ca 0%.
- **Reguli verificate pe loc:** poziția cea mai mare, pragul de rebalansare,
  numerarul minim și pragul de pierdere la care o poziție trebuie revizuită.
  Fiecare spune *respectată* sau *încălcată*, cu ce anume o încalcă (de exemplu
  „BTC 26,3%”).
- **Obiective:** nume, sumă și termen, cu progresul și creșterea anuală de care
  mai e nevoie ca să ajungi la timp.
- **Strategia**, scrisă de tine în cuvinte (Markdown).
- **Editează planul** transformă cifrele în câmpuri, iar **Salvează planul**
  păstrează totul dintr-odată, cu data și autorul.
- **Cere echipei:** **Propune un plan** (echipa scrie planul în fișierul lui și
  el apare aici) sau **Verifică planul** (echipa nu-l schimbă, ci scrie o
  verificare care apare în Research, la rapoarte). Ca la Research, se deschide o
  conversație cu cererea gata scrisă, iar tu apeși Trimite.

**De știut**
- Planul se salvează în `~/BrainTeam/investitii/plan.json`, lângă jurnal, ca
  echipa de investiții să-l poată citi și urma (sau în `portfolio.plan_file` din
  `config.yaml`). Pagina urmărește fișierul cât e deschisă, deci un plan propus
  de echipă apare singur.
- Orice ar scrie în fișier, pagina citește doar ce înțelege: clasele
  cunoscute și numerele în limitele lor. Un fișier stricat nu strică pagina.
- Sugestiile de vânzare și cumpărare sunt pentru portofoliul simulat. Nu se
  face nicio tranzacție.

### Portofoliu, etapa 3: Research cu echipa de agenți — 21 octombrie 2026

**Adăugat**
- **Research** (a patra secțiune a paginii Portofoliu). Alegi un activ din
  Watchlist sau scrii simbolul lui (de exemplu BTC, AAPL, VWCE.DE).
- **Fișa activului**, din serviciul de date OpenBB:
  - evoluția pe o săptămână, o lună, trei luni și un an;
  - maximul și minimul pe 52 de săptămâni și distanța față de maxim;
  - mediile de 50 și 200 de zile, cu o propoziție despre trend;
  - RSI (supracumpărat / neutru / supravândut);
  - volatilitatea anuală și cea mai mare scădere din ultimul an.
  
  La acțiuni și ETF-uri se adaugă profilul companiei și cifrele ei: capitalizare,
  P/E, PEG, dividend, marjă, ROE, datorii, beta; la ETF-uri, costul anual și
  emitentul.
- **Cere echipei o analiză:** alegi agentul (de exemplu managerul de
  portofoliu) și tipul analizei (**Completă**, **Rapidă** sau **Risc**), apoi
  poți scrie o întrebare a ta. **Pregătește cererea** deschide o conversație
  nouă cu agentul, cu cererea gata scrisă: activul, cifrele fișei, ce vrei și
  unde să salveze raportul. O citești și apeși **Trimite**: pagina nu trimite
  nimic singură. Agentul ales e ținut minte.
- **Rapoartele echipei**, în dreapta: fiecare raport Markdown salvat de agenți
  în dosarul de research apare cu titlu, simbol, dată și verdict colorat
  (Cumpără, Păstrează, De urmărit, Evită). Lista se poate filtra pe activul
  deschis, iar un clic deschide raportul pe pagină, cu tabele și liste.

**De știut**
- Dosarul de research e `~/BrainTeam/investitii/research`, lângă jurnal. Poate
  fi schimbat cu `portfolio.research_dir` în `config.yaml`. Pagina doar
  citește de acolo; rapoartele le scriu agenții.
- Fișa are nevoie de serviciul de date. Cererea către echipă merge și fără el:
  agenții iau cifrele singuri. Serviciul pornit dintr-o versiune mai veche nu
  are încă profilul companiei; după repornirea aplicației apare.
- Știrile nu vin din pagină (pachetul de știri OpenBB nu e instalat): agenții le
  caută singuri pe web, ca parte din analiză.
- E un portofoliu simulat: cererea le spune agenților să nu facă tranzacții reale
  și să nu modifice jurnalul.

### Portofoliu: Watchlist cu liste multiple, și acțiuni — 21 octombrie 2026

**Adăugat**
- **Liste proprii, cu nume alese de tine.** Butonul **+** deschide o listă nouă:
  îi dai un nume (de exemplu „Tech SUA” sau „Dividende”) și alegi ce conține:
  **Criptomonede** sau **Acțiuni și ETF-uri**. Din meniul **⋯** al listei o
  **redenumești** sau o **ștergi** (cu confirmare, pe nume). Listele se păstrează
  pe profil.
- **Liste de acțiuni și ETF-uri**, cu prețuri prin serviciul de date OpenBB
  (Yahoo Finance), în moneda bursei (USD, EUR, RON…), actualizate la un minut.
  Simbolurile sunt cele de pe Yahoo Finance, cu bursa la final: `AAPL`,
  `VWCE.DE`, `TLV.RO`. Graficul are lumânări de 15m, 1h și 1d, cu volumul
  dedesubt. La început ai două liste, făcute din jurnalul echipei de investiții:
  criptomonedele lui și acțiunile/ETF-urile lui.

**Schimbat**
- Listele stau acum **în dreapta**, iar graficul în stânga. Pe telefon, listele
  vin primele.

**De știut**
- Prețurile acțiunilor au nevoie de serviciul de date (același de la Dashboard).
  Dacă nu e instalat sau pornit, pagina îți arată butonul **Instalează** sau
  **Pornește**. Serviciul pornit dintr-o versiune mai veche nu are încă
  lumânările de 15m și 1h: după repornirea aplicației apar.
- Prețurile Yahoo Finance vin cu întârzierea bursei, deci nu sunt la secundă,
  ca cele de la Binance.

### Portofoliu, etapa 2: Watchlist cu prețuri live — 21 octombrie 2026

**Adăugat**
- **Watchlist** (a doua secțiune a paginii Portofoliu): monedele pe care le
  urmărești, cu prețul în timp real și schimbarea pe 24 de ore, ca la Delta sau
  CoinGecko. Prețurile vin direct de la **Binance** (date publice, fără cont și
  fără chei), prin WebSocket.
- Un **grafic TradingView** pentru moneda aleasă: lumânări sau linie, cu volumul
  dedesubt, intervale de 1m, 5m, 15m, 1h, 4h și 1d, ora locală, iar ultima
  lumânare se mișcă odată cu piața. Deasupra: prețul, schimbarea pe 24h,
  maximul, minimul și volumul zilei.
- **Adaugi** o monedă scriind simbolul ei (de exemplu SOL) — se verifică întâi
  dacă Binance o are — și o **scoți** cu butonul care apare la trecerea
  mouse-ului. Lista se păstrează pe profil. Până o salvezi, e formată din
  criptomonedele din jurnalul echipei de investiții (sau BTC, ETH și SOL, dacă
  jurnalul nu are).
- Starea conexiunii se vede în dreapta sus: *în direct*, *se conectează…* sau
  *fără conexiune*, cu buton **Reîncearcă**. La o întrerupere, aplicația se
  reconectează singură (1, 2, 4, 8 și 16 secunde) înainte să renunțe.

**De știut**
- Prețurile sunt în **USDT** (dolari digitali), nu în euro, și sunt separate de
  valorile portofoliului simulat din Dashboard.
- Deocamdată doar criptomonede, adică ce listează Binance. Acțiunile și
  obligațiunile nu apar aici.
- Pentru prețuri, aplicația se conectează direct la Binance; nu trimite nimic
  în afară de monedele cerute.
- Nu am putut încerca Binance real din mediul de lucru (accesul e blocat acolo):
  funcționarea a fost verificată cu un server local care imită Binance. Primul
  test real e pe Mac.

### Portofoliu: Dashboard mai premium, cu lumânări — 21 octombrie 2026

**Schimbat**
- **Partea de sus a Dashboard-ului** nu mai are chenare: valoarea totală, câștigul
  (în euro și în procente, de la pornire), schimbarea de azi, numerarul, suma
  investită și comisioanele stau ca text simplu pe fundal.
- **Graficul valorii** arată acum ca pe TradingView și poate fi comutat între
  **Linie** și **Lumânări** zilnice. Perioadele se aleg din 1S, 1L, 3L sau Tot.
  Când treci cu mouse-ul peste grafic, vezi data și valorile zilei
  (deschidere, maxim, minim, închidere). Linia e verde când portofoliul e pe
  plus și roșie când e pe minus.
- Cardurile sunt aranjate pe o grilă: graficul pe toată lățimea, apoi alocarea
  lângă un card nou, **Pe scurt** (cel mai bun și cel mai slab activ de la
  cumpărare, cel mai bun azi, cea mai mare poziție), apoi tabelul pozițiilor.
- **Tabelul pozițiilor** are coloană nouă, **Azi** (în procente și în euro), arată
  cantitatea sub valoare și o bară mică pentru pondere. Sumele sunt scrise cu
  „€”.

**De știut**
- Lumânările au nevoie de datele zilnice complete (deschidere, maxim, minim) de
  la serviciul de date. Deschiderea și închiderea lumânării sunt exacte; maximul
  și minimul sunt suma maximelor, respectiv minimelor fiecărui activ din ziua
  respectivă, deci arată cât de departe au ajuns activele, nu un moment anume.
  Dacă serviciul pornit era mai vechi, butonul **Lumânări** rămâne inactiv până
  la următoarea pornire a aplicației.
- Dependență nouă: `lightweight-charts` 5.2.1, aceeași bibliotecă pe care o
  folosește TradingView; va servi și la Watchlist.

### Portofoliu, etapa 1: pagina și Dashboard-ul — 21 octombrie 2026

**Adăugat**
- Un rând nou în bara laterală, **Portofoliu**, cu o pagină pe cinci secțiuni:
  Dashboard, Watchlist, Backtesting, Research și Plan. Acum funcționează
  Dashboard-ul; celelalte patru spun în ce etapă vin.
- **Dashboard-ul** arată portofoliul simulat al echipei de investiții, citit
  din jurnalul ei (`~/BrainTeam/investitii/jurnal/tranzactii.csv`): valoarea
  totală, câștigul de la pornire, schimbarea de azi, numerarul, graficul
  valorii zi cu zi, alocarea pe clase (cripto, acțiuni BVB, acțiuni globale,
  obligațiuni, aur) și tabelul pozițiilor. Variantele A și B se schimbă dintr-un
  buton. Totul în euro: acțiunile BVB se convertesc din lei, cele americane din
  dolari.
- **Prețuri reale de piață** prin OpenBB (date yfinance). Serviciul de date
  rulează separat de Hermes, în mediul lui propriu, și se instalează o singură
  dată, doar când apeși **Instalează** pe pagină (circa 400 MB, 1–2 minute).
  Apoi pornește singur. Până atunci, și pentru activele fără preț de piață,
  valorile vin din jurnal și sunt marcate „jurnal”.
- Tranzacțiile fără verdictul ofițerului de risc sunt semnalate deasupra
  graficelor.

**De știut**
- E o simulare, nu consultanță financiară. Nu se fac tranzacții reale.
- După un update care schimbă versiunile serviciului de date, pagina îți cere
  **Actualizează**; nu se actualizează nimic pe ascuns.

### Imaginea de pe pagina de start rămâne fixă la voce — 19 octombrie 2026

**Reparat**
- Când apăsai microfonul (dictare) sau „Start Voice Conversation”, imaginea
  cu creierul și textul de pe pagina de start se mărea și se mutau. Panoul
  de voce mărește bara de jos, iar pagina de start își calcula mărimea din
  înălțimea ei. Acum folosește înălțimea de repaus a barei, care nu se mai
  schimbă când pornește vocea; se recalculează doar când redimensionezi
  fereastra.

### Calendar, Library, player video, Mermaid și dashboard-uri — 19 octombrie 2026

**Reparat**
- Cardurile (calendar, video etc.) apăreau ca text JSON când modelul lipea
  marcajul ` ```card ` de propoziție sau scria tot blocul pe un singur rând.
  Acum se desenează.
- Un link YouTube rupt pe mai multe rânduri sau o virgulă în plus în JSON nu
  mai strică un card sau un grafic.
- O diagramă Mermaid cu un rând greșit nu mai cade la cod. Rândul e omis, iar
  sub diagramă scrie „1 rând … a fost omis”.
- Mesajul „Syntax error in text” al Mermaid nu mai rămâne lipit în pagină.

**Adăugat**
- **Editare înainte de salvare în Library:** pe cardul de aprobare apare
  butonul **Editează**. Poți schimba titlul și conținutul paginii, iar
  agentul salvează exact versiunea ta și este anunțat că ai modificat-o.
- **Player video plutitor:** butonul „Detașează” pe orice video YouTube din
  chat.
  - Fereastra se trage oriunde și se fixează automat într-un colț.
  - Are două mărimi și butonul „Readu aici”, care continuă din același
    moment.
  - Minimizat, video-ul rulează în continuare, iar în bara de jos apar
    pauză/redare, ±10 secunde, readu și închide.
- **Dashboard-uri:**
  - fiecare KPI are unitatea lui (€, %), o notă scurtă și direcția „bine”
    (`better: "down"` pentru costuri sau retururi);
  - liniile de trend sunt colorate după direcție;
  - tipuri noi de grafice: pâlnie, indicator (gauge), radar și combinat bare
    + linie.

**Schimbat**
- Diagramele foarte late de la stânga la dreapta se desenează de sus în jos,
  iar diagramele înalte își păstrează mărimea, ca textul să rămână lizibil.
- Șablonul calculatorului are un design nou: glisoare colorate, rezultatul
  într-un panou și o bară sumă inițială/dobândă.
- Skillul `inline-widgets` (1.4.0) descrie noile tipuri de grafice și câmpuri.
- Textele noi sunt traduse în toate limbile aplicației. Textele elementelor
  vizuale stau acum în fișiere separate (`*_chat_visuals.ts`).

### Grafice, diagrame și widgeturi într-o singură linie de design — 18 octombrie 2026

**Reparat**
- Diagramele mermaid ieșeau de câteva ori prea mari și apoi micșorate până la
  ilizibil când macOS are „Reduce motion” pornit. Măsurarea diagramei nu mai
  e afectată de animații.
- Diagramele de clase (`classDiagram`) apăreau ca text de cod: liniile
  `class Nume {` erau șterse din greșeală. Acum se desenează.
- Pie-ul și graficul de commit-uri (`gitGraph`) ieșeau gri. Pie-ul mermaid și
  `xychart-beta` se desenează acum ca grafice native, iar celelalte diagrame
  primesc culorile temei.
- Numele ramurilor din `gitGraph` nu se vedeau: fundalul diagramelor era
  calculat aproape transparent.
- Un card scris de model ca ` ```card place ` apărea ca text JSON. Acum e card.
- Desenele SVG cu `currentColor` ieșeau negre, cu font Times, pe tema închisă.

**Schimbat**
- Toate elementele vizuale din chat stau în aceeași ramă, cu aceeași lățime:
  grafice, diagrame, desene SVG, widgeturi și pagini HTML. Rama are colțuri
  rotunjite, linie fină, suprafață, umbră și același titlu.
- Aceleași unelte la trecerea mouse-ului: ecran complet (cu zoom, deplasare și
  copiere ca imagine) și salvare în Library, inclusiv pentru diagrame.
- Diagramele stau centrate la mărimea lor și se micșorează doar cât rămân
  lizibile. Cele foarte late se derulează lateral.
- Widgeturile primesc automat fontul și culorile aplicației. Fundalul de
  pagină sau rama proprie desenate de model sunt neutralizate, ca să nu apară
  o ramă în ramă.
- Fișierele HTML întregi apar ca o fereastră cu numele fișierului sus și își
  păstrează designul propriu.
- Pie-urile cu peste 4 felii folosesc culori distincte din temă.
- Skillul `inline-widgets` (1.3.0) descrie noua ramă și panourile interioare.

### Aprobare doar pentru skillul de elemente vizuale — 15 octombrie 2026

**Adăugat**
- `skills.write_approval` acceptă acum și o listă de nume de skilluri, de
  exemplu `[inline-widgets]`. Doar scrierile în skillurile din listă cer
  aprobarea ta (`/skills pending`, `/skills approve <id>`). Restul skillurilor,
  memoria și orice altceva rămân neschimbate.
- Un lot de modificări care atinge un skill din listă este reținut întreg
  până la aprobare.

**Notă:** `/skills approval on|off` înlocuiește lista cu `true` / `false`.

### Sincronizat cu comunitatea — 12 octombrie 2026

Au intrat 5.201 commit-uri din Hermes Agent (proiectul comunității), cu toate
funcțiile Brain păstrate. Detaliile, inclusiv cum a fost rezolvat fiecare
conflict, sunt în [`docs/brain/sincronizare.md`](docs/brain/sincronizare.md).

- **De la comunitate:** catalog de pluginuri și *Settings ▸ Plugins*; favorite
  în meniul de modele; niveluri de viteză Standard / Fast / Ultrafast;
  avertisment înainte de limita abonamentului; *keep-awake* doar cât lucrează
  agentul; ora mesajului la hover; mărimea textului din chat separată; sute de
  reparații în aplicație, actualizări, gateway și agent.
- **Păstrat de la Brain:** Library, chat-ul de lângă document, bara laterală
  la hover, meniul de profil, glisorul *Thinking*, cardul de întrebări,
  soluția YouTube, numele Brain în toate limbile.
- **Ghid nou:** [`docs/brain/README.md`](docs/brain/README.md) explică fiecare
  funcție Brain: ce face, cum funcționează, unde e în cod.

### Adăugat

- **Paginile HTML create de agent apar în chat** — dacă agentul salvează o
  pagină sau un dashboard `.html` și nu o arată, chat-ul o desenează singur la
  finalul răspunsului.
- **Library** — pagini (editor pe blocuri, ca Notion), prezentări, tabele și
  fișiere, cu vizualizare listă/grilă, căutare, sortare, filtre și o
  vedere „Din chat-uri” cu ce a produs fiecare conversație.
- **Meniul New** — pagină, prezentare, tabel, din șablon, folder, încărcări.
- **Meniul unui element** — Open, Details (previzualizare și informații în
  același panou), Ask Brain, Rename, Move, Duplicate, Copy/Cut, Tags, accesul
  lui Brain, Trash.
- **Export** — pagini în PDF / HTML / Markdown / ZIP; prezentări în PPTX /
  Word (DOCX) / PDF / Markdown / imagini / pachet; tabele în CSV / TSV /
  JSON / Markdown / Excel (XLSX) / ZIP; imagini în PNG / JPEG / WebP;
  foldere în ZIP.
- **Text formatat în slide-uri** — font, mărime, culoare, bold / italic /
  subliniat / tăiat, aliniere și stil de paragraf, păstrate la export în
  PowerPoint și Word.
- **Pictograme de fișier** care arată formatul (PDF, DOCX, XLSX…) în Library
  și în chat.
- **Chat-ul Brain lângă un document** — un singur chat, fixat în stânga, cu
  lățime fixă; fișierele trimise din Library ajung în acel chat.
- **Brain în Library (backend)** — agentul poate căuta, citi, vedea și edita
  documente, cu acord cerut înainte de a umbla în Library.
- **Widget-uri în mesaje** — grafice, carduri (agenți, locuri pe hartă,
  video), embed-uri pentru link-uri și YouTube, cu acord înainte de încărcare;
  skill nou „inline-widgets” cu șabloane.
- **Teme noi** cu bare laterale în degrade (de exemplu Graphite) și un font
  de afișare.
- **Notificări** pentru conversații în fundal, subagenți și sarcini programate.

### Reparat

- **Diagrame cu culorile modelului sau cu greșeli mici** — chat-ul ignoră
  culorile fixe puse de model într-o diagramă (`style`, `classDef`) și repară
  paranteza închisă greșit (`{lead]`), ca diagrama să fie desenată.
- **Spațiu gol sub widget-urile mici** — rama widget-urilor putea doar să
  crească, niciodată să scadă sub 280 px; acum se potrivește conținutului.
- **Skill-ul de vizualizări din profilul tău** era rescris de agent cu reguli
  greșite (fundal bleumarin fix, culori fixe); a fost readus la original
  (copia veche e în `~/.hermes/backups/`).
- **Pagini HTML afișate ca cod** — când modelul scrie un dashboard într-un
  bloc ` ```html `, chat-ul îl desenează acum ca widget (cu cardul *Open*
  dedesubt, pentru panoul din dreapta). Codul simplu de HTML rămâne cod.
- **Forme inventate de model** — o linie `::card{…}` sau `::chart{…}` cu JSON
  valid e desenată ca un card sau grafic normal, nu afișată ca text.
- **Dashboard-uri afișate ca text/cod în loc de grafic** — un widget sau un
  grafic lung (peste 48 de rânduri, de exemplu un dashboard) era transformat
  într-un card de cod cu buton *Open* în loc să fie desenat în chat. Acum
  toate blocurile pe care chat-ul le desenează singur (widget, chart, card,
  mermaid) sunt desenate oricât de lungi ar fi.
- **Grafice tăiate pe margini** — graficele și widget-urile mai late decât
  coloana de text își pierdeau marginile (titlul, ultima bară) după ce
  apăreau mesaje noi. Acum se văd întregi.
- **Dunga neagră după schimbarea temei pe ecran complet** — la schimbarea
  temei, bara de jos își măsura culoarea prea devreme (în modul „glass”
  fereastra își schimbă materialul cu o clipă mai târziu) și rămânea cu
  culoarea temei vechi până la redimensionare. Acum se măsoară din nou după
  ce schimbarea s-a terminat.
- **Bara neagră de jos** — cu transparența „glass” pornită, bara de jos
  copia culoarea paginii pe jumătate transparentă și lăsa să se vadă fundalul
  închis al ferestrei. Acum ia culoarea paginii complet opacă: fundal uniform
  sus, la mijloc și jos, în chat și în Library, în toate temele.
- **Imaginea cu creierul lipsea în aplicația instalată** — adresa imaginii
  se calcula greșit în aplicația împachetată (o căuta în `dist/assets/` în
  loc de `dist/`), așa că se vedea doar fundalul temei. În varianta de test nu
  apărea problema. Acum imaginea apare la toate profilurile.
- **Verificările automate de pe GitHub (Python)** — codul Library nu respecta
  două reguli ale comunității: stilul Python (`ruff`) și citirea fișierelor
  scrise pe Windows (cu semn BOM la început). Acum ambele trec; comportamentul
  aplicației nu se schimbă.
- **Imaginea cu creierul de pe pagina de start** — pe ferestre late și joase
  (ecran 16:9, fereastră nemaximizată) urca sub bara de sus și i se tăia
  partea de sus. Acum mărimea ei se calculează din spațiul liber dintre bara
  de sus și caseta de chat, așa că se vede întreagă la orice mărime de ecran;
  pe ecranele mari arată ca înainte.
- **Bara laterală la hover, după sincronizare** — comunitatea a schimbat
  butonul din stânga: acum pliază coloana din stânga, nu mai ascunde doar bara
  laterală. Deschiderea la hover folosea vechiul mecanism, așa că nu mai
  deschidea nimic după ce închideai bara cu butonul. Acum folosește exact
  același mecanism ca butonul.
- **Exportul din Library lipsea de pe GitHub** — regula `export*` din
  `.gitignore` (gândită pentru fișiere exportate) ascundea și codul
  exportului (`export-actions`, `export-menu`, `export-formats` și testul
  lor). Acum aceste fișiere sunt urmărite de git.

### Schimbat

- **Dashboard-urile cerute în chat** sunt grafice native în răspuns, nu pagini
  HTML (doar dacă ceri explicit un fișier); un proces primește o diagramă.
- **Agentul știe când să deseneze** — instrucțiunile de bază și skill-ul
  *inline-widgets* spun acum clar: text în mod implicit; grafic doar pentru
  date, procese, locuri, video sau când ceri; blocul direct în răspuns (nu în
  fișiere); grafice native în loc de Chart.js; fără culori fixe sau emoji;
  un dashboard = mai multe grafice native, nu o pagină HTML.
- **Șabloanele** — bare mai subțiri și mai aerisite; centrul donut-ului arată
  „total” sau rămâne gol când feliile sunt procente.
- **Diagramele (mermaid) în stilul aplicației** — culorile temei, fontul
  aplicației, colțuri rotunjite și linii subțiri, în loc de mov și font serif.
- **Bara cu numele tău din meniul lateral e cu 12% mai joasă** (44 px în loc
  de 50 px); textul, poza, butoanele și bara de jos rămân neschimbate.
- **Fără imaginea cu statuia Hermes în fundal** — opțiunea *Backdrop* din
  Appearance a fost scoasă; fundalul e o singură culoare.
- **API și Telegram în bara de jos** — lângă *Open Command Center*, cu
  același aspect ca celelalte butoane; apar odată cu bara, la hover. Dacă bara
  de jos e ascunsă (modul Simple), rămân la baza meniului lateral.
- **Sursele de mesaje (API, Telegram…) într-o bară la baza meniului lateral**
  — nu mai ocupă lista de conversații. Bara stă ascunsă deasupra numelui tău
  și apare când treci cu mouse-ul pe partea de jos a meniului; are doar
  iconițe (API își păstrează și numele). Un clic deschide conversațiile acelei
  surse.
- **Bara laterală închisă dispare complet** — după sincronizare, butonul
  din stânga lăsa la marginea ferestrei o bandă cu „Sessions” și „Bots”
  scrise vertical. Acum bara laterală se ascunde de tot, ca înainte; butoanele
  Sessions ⇄ Bots din bara de sus rămân.
- **Iconițele din meniul de profil își arată numele la hover** — *New profile,
  Import profile, Manage profiles, Manage gateways* apar într-o etichetă după
  0,2 secunde (înainte, textul nativ al sistemului apărea greu).
- **Numele** — agentul și aplicația se numesc **Brain**; agentul se prezintă:
  „Sunt Brain, dezvoltat de Vasi Catalin”.
- **Bara laterală stângă** — se deschide dacă ții mouse-ul pe buton 1,5
  secunde (sau pe marginea stângă a ferestrei) și rămâne deschisă cât timp
  mouse-ul e în zona ei; un clic pe buton o fixează deschisă.
- **Meniul de profil** — Personalization deasupra lui Capabilities;
  profil nou, import, administrare profiluri și gateway-uri ca un rând de
  iconițe jos; „Open settings” eliminat din meniu.
- **Colțuri mai pătrățoase** la tab-uri și la fișierele atașate în chat.
- **Mesageria** se configurează acum din Settings.
